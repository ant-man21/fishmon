// The battle engine. No drawing in here: run() is a generator that yields one
// event at a time (a message, a hit, a faint...) and asks for choices when it
// needs them. The battle screen animates the events; tests and the balance
// script just loop over them. Same seed + same choices = same battle.

import { ABILITIES, type Ability } from '../data/abilities.ts';
import { ITEMS, type Item } from '../data/items.ts';
import { MOVES, STAT_NAME, type Boosts, type Move, type Stat, type Status, type Weather } from '../data/moves.ts';
import { effectiveness, type Type } from '../data/types.ts';
import { bst, gauge, maxHp, spec, stats, xpFor, type Mon } from './mon.ts';
import { Rng } from './rng.ts';

export type Side = 0 | 1;
/** `read`: the computer guessed what you would do, and says so */
export type Choice = { k: 'move'; i: number; read?: boolean } | { k: 'switch'; i: number; read?: boolean } | { k: 'quit' };
export type Answer = [Choice | null, Choice | null];

export type Ev =
  | { t: 'turn'; n: number }
  /** quick: the animation follows straight away, so do not linger */
  | { t: 'msg'; text: string; quick?: boolean }
  | { t: 'send'; side: Side; i: number }
  | { t: 'recall'; side: Side }
  | { t: 'move'; side: Side; move: string; charging?: boolean }
  | { t: 'miss'; side: Side }
  | { t: 'hit'; side: Side; hp: number; eff: number; crit: boolean; type: Type | null }
  | { t: 'hurt'; side: Side; hp: number; why: string }
  | { t: 'heal'; side: Side; hp: number }
  | { t: 'faint'; side: Side }
  | { t: 'status'; side: Side; st: Status | null }
  | { t: 'boost'; side: Side; stat: Stat; n: number }
  | { t: 'weather'; w: Weather | null }
  | { t: 'fx'; side: Side; name: string }
  | { t: 'ability'; side: Side; name: string }
  | { t: 'xp'; i: number; lv: number; frac: number; up: boolean }
  | { t: 'end'; winner: Side }
  /** needs answers from the sides marked true: a full turn, or just who comes in next */
  | { t: 'ask'; kind: 'turn' | 'switch'; who: [boolean, boolean] };

/** What belongs to the fish in play and goes away when it leaves. */
interface Vol {
  boosts: Record<Stat, number>;
  conf: number;
  seed: boolean;
  trap: number;
  /** index of the two-turn move being charged */
  charge: number | null;
  guard: boolean;
  guardRun: number;
  flinch: boolean;
  lock: number | null;
  fresh: boolean;
  physTaken: number;
  moved: boolean;
  /** turns left in which it can only attack */
  goad: number;
  /** the move it used last, and how many times in a row */
  last: string;
  run: number;
}
export interface SideState {
  name: string;
  team: Mon[];
  active: number;
  v: Vol;
  urchin: number;
  toxin: boolean;
  wallP: number;
  wallS: number;
  /** It chose the fish in play knowing what it faces. The computer then fights on with it until the other side brings in another. */
  settled: boolean;
  /** For a legend: the last move that hit it, its plates are broken, it has come back once. */
  felt: string; cracked: boolean; risen: boolean; /** how often it lost its temper */ mad: number;
}
export interface Rules { seed: number; names?: [string, string]; xp?: boolean | 'road'; /** the weather that belongs to this place: a move can change it for a while, but it always comes back */ climate?: Weather | null }

const vol = (): Vol => ({ boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, acc: 0, eva: 0 }, conf: 0, seed: false, trap: 0, charge: null, guard: false, guardRun: 0, flinch: false, lock: null, fresh: true, physTaken: 0, moved: false, goad: 0, last: '', run: 0 });
const FLOP = MOVES.flop, STRIKE = MOVES['shoal-strike'];
/** the most a move can gain from a boosted target */
const PUNISH_MAX = 140;
const stage = (n: number) => (n >= 0 ? (2 + n) / 2 : 2 / (2 - n));
const accStage = (n: number) => (n >= 0 ? (3 + n) / 3 : 3 / (3 - n));
const IDX: Record<'atk' | 'def' | 'spa' | 'spd' | 'spe', number> = { atk: 1, def: 2, spa: 3, spd: 4, spe: 5 };
/** attack types that can still reach a fish in the middle of a two-turn move */
const REACH: Record<string, Type[]> = { under: ['SILT'], up: ['REEF', 'VOLT'], dark: ['LUMEN'] };
/** moves the weather makes certain to hit */
const SURE: Partial<Record<Weather, string[]>> = { rain: ['860-volt-jolt', 'spray-gale', 'tidal-cannon'], hail: ['polar-gale', 'floe-crash'], sun: ['vent-eruption'] };

/** On the way from water to water each level you are ahead of somebody leaves this share of what they teach you (a streak is kinder). So nobody outgrows the next rival without meaning to. Set with scripts/journey.ts. */
const ROAD = 0.72;
export class Battle {
  sides: [SideState, SideState];
  weather: Weather | null;
  /** turns left of what a move brought; the climate of a place never runs out */
  weatherT = 0;
  turn = 0;
  rng: Rng;
  rules: Rules;
  over: Side | null = null;
  private chosen: Answer = [null, null];

  constructor(a: Mon[], b: Mon[], rules: Rules) {
    const mk = (team: Mon[], name: string): SideState => ({ name, team, active: 0, v: vol(), urchin: 0, toxin: false, wallP: 0, wallS: 0, settled: false, felt: '', cracked: false, risen: false, mad: 0 });
    this.sides = [mk(a, rules.names?.[0] ?? 'You'), mk(b, rules.names?.[1] ?? 'Rival')];
    this.rules = rules; this.weather = rules.climate ?? null;
    this.rng = new Rng(rules.seed);
  }

  /** A copy to think ahead with, as things stand at the start of a turn. Carry on with run(true). */
  clone(seed: number): Battle {
    const c = new Battle([], [], { seed, climate: this.rules.climate });
    c.sides = this.sides.map((x) => ({ ...x, v: { ...x.v, boosts: { ...x.v.boosts } }, team: x.team.map((m) => ({ ...m, moves: m.moves.map((y) => ({ ...y })) })) })) as [SideState, SideState];
    c.weather = this.weather; c.weatherT = this.weatherT; c.turn = this.turn;
    return c;
  }

  // ---- lookups used by the engine, the AI and the screen ----
  mon(s: Side): Mon { const x = this.sides[s]; return x.team[x.active]; }
  name(s: Side): string { const f = spec(this.mon(s)); return (s && !f.giant ? 'Foe ' : '') + f.name; }
  abil(s: Side): Ability { return ABILITIES[this.mon(s).abil]; }
  item(s: Side): Item | null { const i = this.mon(s).item; return i ? ITEMS[i] : null; }
  alive(s: Side): number[] { return this.sides[s].team.flatMap((m, i) => (m.hp > 0 ? [i] : [])); }
  bench(s: Side): number[] { return this.alive(s).filter((i) => i !== this.sides[s].active); }
  trapped(s: Side): boolean { return this.sides[s].v.trap > 0 || this.sides[s].v.charge !== null; }
  /** Healthy fish on a side that fight as a shoal. */
  crew(s: Side): number { return this.sides[s].team.filter((m) => m.hp > 0 && ABILITIES[m.abil].shoal).length; }
  /** Would the fish in play and the one in slot `i` strike together if they traded places? */
  duo(s: Side, i: number): boolean { const t = this.sides[s].team; return !!ABILITIES[this.mon(s).abil].shoal && !!ABILITIES[t[i].abil].shoal && t[i].hp > 0 && this.mon(s).hp > 0; }
  /** How many stages a fish in play has gained. */
  raised(s: Side): number { return Object.values(this.sides[s].v.boosts).reduce((a, n) => a + Math.max(0, n), 0); }
  speed(s: Side): number {
    const m = this.mon(s);
    let v = stats(m)[5] * stage(this.sides[s].v.boosts.spe);
    if (m.st === 'par') v *= 0.5;
    if (this.abil(s).swiftRain && this.weather === 'rain') v *= 2;
    if (this.item(s)?.choice === 'spe') v *= 1.5;
    return v;
  }
  /** Which move slots can be picked. An empty list means it can only Flop. */
  usable(s: Side): number[] {
    const m = this.mon(s), v = this.sides[s].v;
    if (v.charge !== null) return [v.charge];
    const ok = m.moves.flatMap((x, i) => (x.pp > 0 && !(v.goad && MOVES[x.id].cat === '-') ? [i] : []));
    return v.lock !== null && ok.includes(v.lock) ? [v.lock] : v.lock !== null ? [] : ok;
  }
  /** Damage before the random roll. Pure: the AI uses it to think ahead. */
  damage(from: Side, move: Move, crit = false, def: { mon: Mon; v: Vol } = { mon: this.mon((1 - from) as Side), v: this.sides[1 - from].v }): { dmg: number; eff: number } {
    const to = (1 - from) as Side, a = this.mon(from), av = this.sides[from].v, d = def.mon, ab = ABILITIES[a.abil], db = ABILITIES[d.abil], it = a.item ? ITEMS[a.item] : null;
    const types = spec(d).types, eff = effectiveness(move.type, types);
    if (!move.pow || eff === 0 || (move.type && db.absorb === move.type)) return { dmg: 0, eff: move.pow ? 0 : 1 };
    const P = move.cat === 'P', as = P ? 'atk' : 'spa', ds = P ? 'def' : 'spd';
    let A = stats(a)[IDX[as]] * stage(crit ? Math.max(0, av.boosts[as]) : av.boosts[as]);
    let D = stats(d)[IDX[ds]] * stage(crit ? Math.min(0, def.v.boosts[ds]) : def.v.boosts[ds]);
    if (it?.choice === as) A *= 1.5;
    if (this.weather === 'silt' && !P && types.includes('SILT')) D *= 1.5;
    let pow = move.pow;
    if (move.mates) pow += move.mates * this.bench(from).length;
    if (move.crew) pow += move.crew * this.crew(from);
    if (move.punish) pow = Math.min(PUNISH_MAX, pow + move.punish * Object.values(def.v.boosts).reduce((n, x) => n + Math.max(0, x), 0));
    if (move.hex && d.st) pow *= 2;
    if (ab.technician && pow <= ab.technician) pow *= 1.5;
    if (ab.pinch && move.type === ab.pinch && a.hp <= stats(a)[0] / 3) pow *= 1.5;
    if (ab.ambusher && av.fresh) pow *= ab.ambusher;
    if (ab.pack) pow *= 1 + ab.pack * this.bench(from).length;
    let n = Math.floor((Math.floor((2 * a.lv) / 5 + 2) * pow * A) / D / 50) + 2;
    if (this.weather === 'rain') n *= move.type === 'TIDE' ? 1.5 : move.type === 'VENT' ? 0.5 : 1;
    if (this.weather === 'sun') n *= move.type === 'VENT' ? 1.5 : move.type === 'TIDE' ? 0.5 : 1;
    if (crit) n *= 1.5;
    if (move === STRIKE || (move.type && spec(a).types.includes(move.type))) n *= 1.5;
    n *= eff;
    if (P && a.st === 'brn') n *= 0.5;
    if (!crit && this.sides[to][P ? 'wallP' : 'wallS'] > 0) n *= 0.5;
    if (db.filter && eff > 1) n *= db.filter;
    if (db.resist && db.resist === move.type) n *= 0.5;
    if (db.wise && this.sides[to].felt === move.id) n *= db.wise;
    if (db.plates && P && !this.sides[to].cracked) n *= db.plates;
    if (ab.pounce && def.v.fresh) n *= ab.pounce;
    const top = stats(d)[0];
    if (db.calm && d.hp === top) n *= db.calm;
    if (db.schooling && d.hp > top / 2) n *= db.schooling;
    if (it?.rage && move !== STRIKE) n *= 1.3;
    if (it?.expert && eff > 1) n *= 1.2;
    return { dmg: Math.max(1, n), eff };
  }
  accuracy(from: Side, move: Move): number {
    const to = (1 - from) as Side;
    if (move.acc === 0 || this.abil(from).sureHit || (this.weather && SURE[this.weather]?.includes(move.id))) return 100;
    return move.acc * accStage(Math.max(-6, Math.min(6, this.sides[from].v.boosts.acc - this.sides[to].v.boosts.eva))) * (this.abil(to).elusive ?? 1);
  }

  // ---- the battle ----
  *run(resume = false): Generator<Ev, void, Answer> {
    if (!resume) {
      if (this.weather) yield { t: 'msg', text: { rain: 'It never stops raining here. TIDE moves are strong!', sun: 'The sun is burning hot here. VENT moves are strong!', silt: 'The water here is thick with silt.', hail: 'It is icy cold here. Hail hurts all but FROST fish!' }[this.weather] };
      yield* this.sendIn(1, this.sides[1].active);
      yield* this.sendIn(0, this.sides[0].active);
      yield* this.entered(0);
      yield* this.entered(1);
    }
    while (this.over === null) {
      this.turn++;
      yield { t: 'turn', n: this.turn };
      this.chosen = yield { t: 'ask', kind: 'turn', who: [true, true] };
      yield* this.playTurn(this.chosen);
      if (this.over === null) yield* this.replace();
    }
    yield { t: 'end', winner: this.over };
  }

  private *playTurn([c0, c1]: Answer): Generator<Ev, void, Answer> {
    if (c0?.k === 'quit' || c1?.k === 'quit') {
      const s: Side = c0?.k === 'quit' ? 0 : 1;
      this.over = (1 - s) as Side;
      yield { t: 'msg', text: s ? 'The rival gave up!' : 'You swam away...' };
      return;
    }
    for (const s of this.sides) { s.v.guard = false; s.v.flinch = false; s.v.physTaken = 0; s.v.moved = false; }
    const acts = ([0, 1] as Side[]).map((s) => {
      const c = [c0, c1][s] ?? { k: 'move' as const, i: 0 };
      const mv = c.k === 'move' ? this.moveOf(s, c.i) : null;
      return { s, c, pri: c.k === 'switch' ? 10 : mv!.pri ?? 0, spe: this.speed(s), tie: this.rng.next() };
    });
    acts.sort((a, b) => b.pri - a.pri || b.spe - a.spe || a.tie - b.tie);
    const started = acts.map((a) => this.mon(a.s));
    for (const [n, a] of acts.entries()) {
      if (this.over !== null) return;
      if (this.mon(a.s) !== started[n] || this.mon(a.s).hp <= 0) continue; // knocked out or dragged away first
      if (a.c.read) yield { t: 'msg', text: `${this.sides[a.s].name} saw that coming!` };
      if (a.c.k === 'switch') yield* this.trade(a.s, a.c.i);
      else if (a.c.k === 'move') yield* this.act(a.s, a.c.i);
      this.sides[a.s].v.moved = true;
    }
    if (acts.every((a) => a.c.k === 'switch')) for (const s of this.sides) s.settled = false; // neither knew what the other would bring
    if (this.over === null) yield* this.endOfTurn();
    for (const s of [0, 1] as Side[]) if (this.mon(s) === started[acts.findIndex((a) => a.s === s)]) this.sides[s].v.fresh = false;
  }

  private moveOf(s: Side, i: number): Move {
    const ok = this.usable(s);
    if (!ok.length) return FLOP;
    return MOVES[this.mon(s).moves[ok.includes(i) ? i : ok[0]].id];
  }

  private *sendIn(s: Side, i: number): Generator<Ev, void, Answer> {
    const x = this.sides[s];
    x.active = i;
    x.v = vol();
    this.sides[(1 - s) as Side].settled = false;
    yield { t: 'send', side: s, i };
  }
  /** Hazards and abilities, once a fish is in. */
  private *entered(s: Side): Generator<Ev, void, Answer> {
    const x = this.sides[s], m = this.mon(s), f = (1 - s) as Side;
    if (x.urchin && !spec(m).types.includes('GLIDE')) {
      yield* this.lose(s, gauge(m) / [0, 8, 6, 4][x.urchin], 'urchin');
      yield { t: 'msg', text: `${this.name(s)} landed on urchins!` };
      if (yield* this.fainted(s)) return;
    }
    if (x.toxin && !m.st) {
      if (spec(m).types.includes('VENOM')) { x.toxin = false; yield { t: 'msg', text: `${this.name(s)} soaked up the poison on the bottom!` }; }
      else if (!spec(m).types.includes('GLIDE')) yield* this.inflict(s, 'psn', true);
    }
    const e = this.abil(s).entry;
    if (e && this.mon(f).hp > 0) {
      yield { t: 'ability', side: s, name: this.abil(s).name };
      yield* this.boost(f, e, false);
    }
  }
  /** A swap that was chosen for the turn. Two Shoalmates strike as they trade places. */
  private *trade(s: Side, i: number): Generator<Ev, void, Answer> {
    const duo = this.duo(s, i);
    if (duo) { yield* this.strike(s, 'strikes on the way out'); if (this.over !== null) return; }
    yield* this.swap(s, i);
    if (duo) yield* this.strike(s, 'joins in');
  }
  /** One half of a trade between Shoalmates. */
  private *strike(s: Side, how: string): Generator<Ev, void, Answer> {
    if (this.over !== null || this.mon(s).hp <= 0 || this.mon((1 - s) as Side).hp <= 0) return;
    yield { t: 'msg', text: `${this.name(s)} ${how}!`, quick: true };
    yield* this.perform(s, STRIKE);
  }
  /** `boosts`: stat changes the next fish takes over. */
  private *swap(s: Side, i: number, boosts?: Vol['boosts']): Generator<Ev, void, Answer> {
    const m = this.mon(s), r = this.abil(s).regen;
    if (r && m.hp > 0) m.hp = Math.min(maxHp(m), m.hp + Math.floor(maxHp(m) * r));
    if (m.st === 'tox') m.stT = 0;
    yield { t: 'recall', side: s };
    yield* this.sendIn(s, i);
    this.sides[s].settled = true;
    if (boosts) {
      this.sides[s].v.boosts = { ...boosts };
      const up = (Object.keys(boosts) as Stat[]).find((k) => boosts[k] > 0);
      if (up) { yield { t: 'boost', side: s, stat: up, n: boosts[up] }; yield { t: 'msg', text: `${this.name(s)} took over the lead, boosts and all!` }; }
    }
    yield* this.entered(s);
  }
  /** Swap in the middle of a move: the player picks who comes in, and a Shoalmate strikes as it arrives. */
  private *hop(s: Side, boosts?: Vol['boosts']): Generator<Ev, void, Answer> {
    const who: [boolean, boolean] = [s === 0, s === 1], a = yield { t: 'ask', kind: 'switch', who }, c = a[s], b = this.bench(s), i = c?.k === 'switch' && b.includes(c.i) ? c.i : b[0], duo = this.duo(s, i);
    yield* this.swap(s, i, boosts);
    if (duo) yield* this.strike(s, 'joins in');
  }
  /** Force the fish in play out and pull in another. */
  private *drag(s: Side): Generator<Ev, void, Answer> {
    const other = this.sides[(1 - s) as Side], was = other.settled;
    yield { t: 'recall', side: s };
    yield* this.sendIn(s, this.rng.pick(this.bench(s)));
    this.sides[s].settled = false; other.settled = was; // dragging a fish out does not earn a swap
    yield { t: 'msg', text: `${this.name(s)} was dragged out!` };
    yield* this.entered(s);
  }
  /** Ask for a new fish wherever one has fainted. */
  private *replace(): Generator<Ev, void, Answer> {
    while (this.over === null) {
      const who: [boolean, boolean] = [this.mon(0).hp <= 0, this.mon(1).hp <= 0];
      if (!who[0] && !who[1]) return;
      const a = yield { t: 'ask', kind: 'switch', who };
      const come: Side[] = [];
      for (const s of [1, 0] as Side[]) {
        if (!who[s]) continue;
        const c = a[s], b = this.bench(s);
        yield* this.sendIn(s, c?.k === 'switch' && b.includes(c.i) ? c.i : b[0]);
        come.push(s);
      }
      if (come.length === 1) this.sides[come[0]].settled = true;
      for (const s of come) yield* this.entered(s);
    }
  }

  private *lose(s: Side, n: number, why: string): Generator<Ev, number, Answer> {
    const m = this.mon(s), d = Math.min(m.hp, Math.max(1, Math.floor(n)));
    m.hp -= d;
    yield { t: 'hurt', side: s, hp: m.hp, why };
    return d;
  }
  private *revive(s: Side, n: number): Generator<Ev, void, Answer> { const m = this.mon(s); m.hp = Math.max(1, Math.floor(n)); yield { t: 'heal', side: s, hp: m.hp }; }
  private *gain(s: Side, n: number): Generator<Ev, boolean, Answer> {
    const m = this.mon(s), top = maxHp(m);
    if (m.hp <= 0 || m.hp >= top) return false;
    m.hp = Math.min(top, m.hp + Math.max(1, Math.floor(n)));
    yield { t: 'heal', side: s, hp: m.hp };
    return true;
  }
  /** The sign of the oarfish: the floor shakes every third turn, and the turn before that you are told. */
  private *quake(s: Side): Generator<Ev, void, Answer> {
    const f = (1 - s) as Side, k = this.turn % 3, m = this.mon(f);
    if (k === 2) yield { t: 'msg', text: 'The water trembles. Something is coming!' };
    if (k || m.hp <= 0) return;
    yield { t: 'fx', side: f, name: 'quake' };
    if (spec(m).types.includes('GLIDE')) { yield { t: 'msg', text: `The sea floor shakes, far below ${this.name(f)}!` }; return; }
    if (this.sides[f].v.guard) { yield { t: 'msg', text: `The sea floor shakes, but ${this.name(f)} is sheltered!` }; return; }
    yield* this.lose(f, gauge(m) * this.abil(s).quake!, 'quake');
    yield { t: 'msg', text: `The sea floor shakes! ${this.name(f)} is thrown about!` };
    yield* this.fainted(f);
  }
  /** A legend that has lost a third of its health, and then two, loses its temper: nobody gets through a fight like this on what was built up at the start. And half-way down, the plates of an old sturgeon break. */
  private *crack(s: Side): Generator<Ev, void, Answer> {
    const x = this.sides[s], m = this.mon(s);
    if (spec(m).giant && m.hp > 0 && x.mad < 2 && m.hp <= (maxHp(m) * (2 - x.mad)) / 3) {
      while (x.mad < 2 && m.hp <= (maxHp(m) * (2 - x.mad)) / 3) x.mad++;
      const any = this.sides.some((z) => Object.values(z.v.boosts).some((n) => n));
      for (const z of this.sides) z.v.boosts = vol().boosts;
      yield { t: 'fx', side: s, name: 'temper' };
      yield { t: 'msg', text: `${this.name(s)} is furious!${any ? ' All stat changes are washed away!' : ''}` };
    }
    if (!this.abil(s).plates || x.cracked || m.hp <= 0 || m.hp > maxHp(m) / 2) return;
    x.cracked = true;
    yield { t: 'fx', side: s, name: 'crack' };
    yield { t: 'msg', text: `${this.name(s)}'s plates crack! Every hit counts now!` };
  }
  /** Handles a knockout. True if the fish in play is down. */
  private *fainted(s: Side): Generator<Ev, boolean, Answer> {
    const m = this.mon(s), back = this.abil(s).risen;
    if (m.hp > 0) return false;
    if (back && !this.sides[s].risen) {
      this.sides[s].risen = true; m.st = null; m.stT = 0;
      yield { t: 'fx', side: s, name: 'gone' };
      yield { t: 'msg', text: `${this.name(s)} is no more...` };
      for (const x of this.sides) x.v.boosts = vol().boosts;
      const v = this.sides[s].v; v.seed = false; v.trap = 0; v.conf = 0; v.goad = 0;
      yield { t: 'status', side: s, st: null };
      yield { t: 'fx', side: s, name: 'back' };
      yield* this.revive(s, maxHp(m) * back);
      yield { t: 'msg', text: `${this.name(s)} is back from the dead! All stat changes are gone!` };
      return false;
    }
    if (m.stT !== -1) {
      m.st = null; m.stT = -1; // counted
      yield { t: 'faint', side: s };
      yield { t: 'msg', text: `${this.name(s)} is out of the fight!` };
      if (s === 1 && this.rules.xp) yield* this.award(m);
      if (!this.alive(s).length) this.over = (1 - s) as Side;
    }
    return true;
  }
  private *award(foe: Mon): Generator<Ev, void, Answer> {
    const x = this.sides[0];
    for (const [i, m] of x.team.entries()) {
      if (m.hp <= 0 || m.lv >= 100) continue;
      const need = xpFor(m.lv + 1) - xpFor(m.lv), share = i === x.active ? 1 : 0.85;
      m.xp += Math.max(1, Math.floor(need * 1.15 * share * Math.min(2.5, foe.lv < m.lv && m.lv >= 25 && this.rules.xp === 'road' ? ROAD ** (m.lv - foe.lv) : (foe.lv / m.lv) ** (foe.lv >= m.lv ? 3 : m.lv < 25 ? 2 : 6)) * (bst(spec(foe)) / 400) * (spec(foe).giant ?? 1)));
      while (m.lv < 100 && m.xp >= xpFor(m.lv + 1)) {
        const was = maxHp(m);
        m.lv++;
        m.hp += maxHp(m) - was;
        yield { t: 'xp', i, lv: m.lv, frac: 1, up: true };
        yield { t: 'msg', text: `${spec(m).name} grew to Lv ${m.lv}!` };
      }
      if (i === x.active) yield { t: 'xp', i, lv: m.lv, frac: (m.xp - xpFor(m.lv)) / (xpFor(m.lv + 1) - xpFor(m.lv)), up: false };
    }
  }

  private *boost(s: Side, b: Boosts, own: boolean): Generator<Ev, boolean, Answer> {
    const v = this.sides[s].v;
    let any = false, dropped = false;
    if (this.mon(s).hp <= 0) return false;
    for (const [k, n] of Object.entries(b) as [Stat, number][]) {
      if (!own && n < 0 && this.abil(s).keep?.includes(k)) { yield { t: 'ability', side: s, name: this.abil(s).name }; yield { t: 'msg', text: `${this.name(s)} cannot be slowed!` }; continue; }
      const was = v.boosts[k], now = Math.max(-6, Math.min(6, was + n));
      if (now === was) { yield { t: 'msg', text: `${this.name(s)}'s ${STAT_NAME[k]} won't go any ${n > 0 ? 'higher' : 'lower'}!` }; continue; }
      v.boosts[k] = now;
      any = true;
      if (n < 0) dropped = true;
      yield { t: 'boost', side: s, stat: k, n: now - was };
      yield { t: 'msg', text: `${this.name(s)}'s ${STAT_NAME[k]} ${n > 1 ? 'rose sharply' : n > 0 ? 'rose' : n < -1 ? 'fell sharply' : 'fell'}!` };
    }
    if (dropped && this.item(s)?.restore) {
      for (const k of Object.keys(v.boosts) as Stat[]) v.boosts[k] = Math.max(0, v.boosts[k]);
      this.mon(s).item = null;
      yield { t: 'msg', text: `${this.name(s)}'s White Pearl restored its stats!` };
    }
    return any;
  }

  /** Types an attack cannot touch are safe from the same type's status moves too: no poison through plate, no shock through mud. */
  shrugs(s: Side, move: Move): boolean { return move.cat === '-' && effectiveness(move.type, spec(this.mon(s)).types) === 0; }
  canInflict(s: Side, st: Status): boolean {
    const m = this.mon(s), ty = spec(m).types;
    if (m.st || m.hp <= 0 || this.abil(s).immune?.includes(st)) return false;
    if ((st === 'psn' || st === 'tox') && (ty.includes('VENOM') || ty.includes('ARMOR'))) return false;
    if (st === 'brn' && ty.includes('VENT')) return false;
    if (st === 'frz' && (ty.includes('FROST') || this.weather === 'sun')) return false;
    if (st === 'par' && ty.includes('VOLT')) return false;
    return true;
  }
  private *inflict(s: Side, st: Status, loud: boolean): Generator<Ev, boolean, Answer> {
    const m = this.mon(s);
    if (!this.canInflict(s, st)) {
      if (loud && m.hp > 0) yield { t: 'msg', text: m.st === st ? `${this.name(s)} already has that problem!` : `It had no effect on ${this.name(s)}.` };
      return false;
    }
    m.st = st;
    m.stT = st === 'slp' ? this.rng.int(1, 3) : 0;
    yield { t: 'status', side: s, st };
    yield { t: 'msg', text: `${this.name(s)} ${{ brn: 'was burned', frz: 'was frozen solid', par: 'was paralyzed! It may not move', psn: 'was poisoned', tox: 'was badly poisoned', slp: 'fell asleep' }[st]}!` };
    if (this.item(s)?.cure) {
      m.item = null; m.st = null; m.stT = 0;
      yield { t: 'status', side: s, st: null };
      yield { t: 'msg', text: `${this.name(s)}'s Cleaner Shrimp fixed it right up!` };
    }
    return true;
  }
  private *confuse(s: Side, loud: boolean): Generator<Ev, void, Answer> {
    const v = this.sides[s].v;
    if (v.conf || this.abil(s).noFlinchOrConf || this.mon(s).hp <= 0) { if (loud) yield { t: 'msg', text: `It had no effect on ${this.name(s)}.` }; return; }
    v.conf = this.rng.int(2, 4);
    yield { t: 'fx', side: s, name: 'confuse' };
    yield { t: 'msg', text: `${this.name(s)} became confused!` };
  }

  /** One fish takes its action for the turn. */
  private *act(s: Side, i: number): Generator<Ev, void, Answer> {
    const m = this.mon(s), v = this.sides[s].v, f = (1 - s) as Side;
    if (m.st === 'slp') {
      if (m.stT > 0) { m.stT--; yield { t: 'fx', side: s, name: 'sleep' }; yield { t: 'msg', text: `${this.name(s)} is fast asleep.` }; return; }
      m.st = null;
      yield { t: 'status', side: s, st: null };
      yield { t: 'msg', text: `${this.name(s)} woke up!` };
    }
    if (m.st === 'frz') {
      if (!this.rng.pct(25)) { yield { t: 'fx', side: s, name: 'frozen' }; yield { t: 'msg', text: `${this.name(s)} is frozen solid!` }; return; }
      m.st = null;
      yield { t: 'status', side: s, st: null };
      yield { t: 'msg', text: `${this.name(s)} thawed out!` };
    }
    if (v.flinch) { v.charge = null; yield { t: 'msg', text: `${this.name(s)} flinched!` }; return; }
    if (v.conf) {
      if (--v.conf === 0) yield { t: 'msg', text: `${this.name(s)} snapped out of its confusion!` };
      else {
        yield { t: 'fx', side: s, name: 'confuse' };
        yield { t: 'msg', text: `${this.name(s)} is confused!` };
        if (this.rng.pct(33)) {
          const st = stats(m), d = Math.floor((Math.floor((2 * m.lv) / 5 + 2) * 40 * st[1]) / st[2] / 50) + 2;
          v.charge = null;
          yield* this.lose(s, d, 'self');
          yield { t: 'msg', text: 'It swam into something in its confusion!' };
          yield* this.fainted(s);
          return;
        }
      }
    }
    if (m.st === 'par' && this.rng.pct(25)) { v.charge = null; yield { t: 'fx', side: s, name: 'par' }; yield { t: 'msg', text: `${this.name(s)} is paralyzed! It can't move!` }; return; }

    const ok = this.usable(s), slot = ok.includes(i) ? i : ok[0], move = ok.length ? MOVES[m.moves[slot].id] : FLOP;
    if (v.goad && slot !== i && m.moves[i]?.pp && MOVES[m.moves[i].id].cat === '-') yield { t: 'msg', text: `${this.name(s)} is too angry for ${MOVES[m.moves[i].id].name}!` };
    v.run = v.last === move.id ? v.run + 1 : 1; v.last = move.id;
    const release = v.charge !== null;
    if (ok.length && !release) {
      m.moves[slot].pp = Math.max(0, m.moves[slot].pp - (this.abil(f).omen && this.mon(f).hp > 0 ? 2 : 1));
      if (this.item(s)?.choice) v.lock = slot;
    }
    if (move.charge && !release) {
      v.charge = slot;
      yield { t: 'move', side: s, move: move.id, charging: true };
      yield { t: 'msg', text: `${this.name(s)} ${{ under: 'dug into the sea floor', up: 'shot up out of the water', dark: 'faded into the dark' }[move.charge]}!` };
      return;
    }
    v.charge = null;
    yield { t: 'msg', text: `${this.name(s)} used ${move.name}!`, quick: true };
    yield* this.perform(s, move);
  }

  private *perform(s: Side, move: Move): Generator<Ev, void, Answer> {
    const f = (1 - s) as Side, m = this.mon(s), v = this.sides[s].v, foe = this.mon(f), fv = this.sides[f].v;
    const targets = move.pow > 0 || move.counter || !!(move.st || move.conf || move.foe || move.seed || move.phaze || move.goad);
    if (!move.guard) v.guardRun = 0;
    if (targets) {
      if (foe.hp <= 0) { yield { t: 'msg', text: 'But there was nothing to hit!' }; return; }
      if (move.ambush) {
        const c = this.chosen[f], hit = c?.k === 'move' && !fv.moved ? this.moveOf(f, c.i) : null;
        if (!hit || hit.cat === '-') { yield { t: 'msg', text: 'But the moment had passed!' }; return; }
      }
      if (move.counter && !v.physTaken) { yield { t: 'msg', text: 'But it had nothing to answer!' }; return; }
      if (fv.guard && move.charge !== 'dark') { yield { t: 'move', side: s, move: move.id }; yield { t: 'fx', side: f, name: 'guard' }; yield { t: 'msg', text: `${this.name(f)} was sheltered from it!` }; return; }
      const hid = fv.charge !== null ? MOVES[foe.moves[fv.charge].id].charge! : null;
      const out = hid !== null && !(move.type && REACH[hid].includes(move.type));
      if (out || !this.rng.pct(this.accuracy(s, move))) {
        yield { t: 'move', side: s, move: move.id };
        yield { t: 'miss', side: f };
        yield { t: 'msg', text: out ? `${this.name(f)} is out of reach!` : `${this.name(f)} slipped away from it!` };
        return;
      }
    }
    yield { t: 'move', side: s, move: move.id };

    if (move.cat === '-') { yield* this.statusMove(s, move); return; }

    // --- damage ---
    const db = this.abil(f);
    if (move.type && db.absorb === move.type) {
      yield { t: 'ability', side: f, name: db.name };
      if (!(yield* this.gain(f, gauge(foe) / 4))) yield { t: 'msg', text: `It had no effect on ${this.name(f)}.` };
      else yield { t: 'msg', text: `${this.name(f)} soaked it up!` };
      return;
    }
    const n = move.hits ? [2, 2, 2, 3, 3, 3, 4, 5][this.rng.int(0, 7)] : 1;
    let total = 0, hits = 0, eff = 1, sashed = false;
    for (let k = 0; k < n && foe.hp > 0 && m.hp > 0; k++) {
      const lines = 1 + (move.crit ? 1 : 0) + (this.item(s)?.crit ? 1 : 0);
      const crit = !db.noCrit && !move.counter && this.rng.next() < [0, 1 / 16, 1 / 6, 1 / 3][lines];
      let r = this.damage(s, move, crit);
      if (move.counter) r = { dmg: v.physTaken * 2, eff: effectiveness(move.type, spec(foe).types) };
      eff = r.eff;
      if (eff === 0) { yield { t: 'msg', text: `It doesn't affect ${this.name(f)}...` }; return; }
      let d = Math.max(1, Math.floor(r.dmg * (move.counter ? 1 : this.rng.int(85, 100) / 100)));
      if (d >= foe.hp && foe.hp === maxHp(foe) && this.item(f)?.sash) { d = foe.hp - 1; foe.item = null; sashed = true; }
      d = Math.min(d, foe.hp);
      foe.hp -= d;
      total += d;
      hits++;
      if (move.cat === 'P') fv.physTaken += d;
      yield { t: 'hit', side: f, hp: foe.hp, eff, crit, type: move.type };
      if (crit) yield { t: 'msg', text: 'A critical hit!' };
      if (db.wise && k === 0) { if (this.sides[f].felt === move.id) yield { t: 'msg', text: `${this.name(f)} has seen that one before!` }; }
      if (sashed) { yield { t: 'msg', text: `${this.name(f)} hung on by its Lucky Scale!` }; sashed = false; }
      if (move.cat === 'P' && !move.ranged && move.type !== null) yield* this.touched(s, f);
    }
    if (db.wise && move.id !== STRIKE.id) this.sides[f].felt = move.id;
    if (hits > 1) yield { t: 'msg', text: `Hit ${hits} times!` };
    if (eff > 1) yield { t: 'msg', text: "It's super effective!" };
    if (eff < 1) yield { t: 'msg', text: "It's not very effective..." };
    if (foe.st === 'frz' && move.type === 'VENT' && foe.hp > 0) { foe.st = null; yield { t: 'status', side: f, st: null }; yield { t: 'msg', text: `${this.name(f)} thawed out!` }; }

    if (move.drain && m.hp > 0 && (yield* this.gain(s, total * move.drain))) yield { t: 'msg', text: `${this.name(s)} drew strength from it!` };
    if (foe.hp > 0) yield* this.crack(f);
    const down = yield* this.fainted(f);
    if (!down) yield* this.snack(f);

    if (m.hp > 0 && move.recoil && !(this.abil(s).noRecoil && move.type)) {
      yield* this.lose(s, (move === FLOP ? gauge(m) : total) * move.recoil, 'recoil'); // Flop costs a quarter of full HP, so no battle goes on for ever
      yield { t: 'msg', text: `${this.name(s)} was hurt by the impact!` };
    }
    if (m.hp > 0 && this.item(s)?.rage && move !== STRIKE) yield* this.lose(s, gauge(m) / 10, 'rage');
    if (yield* this.fainted(s)) return;
    yield* this.snack(s);
    if (down && this.abil(s).frenzy && this.over === null) { yield { t: 'ability', side: s, name: this.abil(s).name }; yield* this.boost(s, { atk: 1 }, true); }

    if (move.self) yield* this.boost(s, move.self, true);
    if (!down) {
      const x = move.sec;
      if (x && this.rng.pct(x.ch)) {
        if (x.st) yield* this.inflict(f, x.st, false);
        if (x.conf) yield* this.confuse(f, false);
        if (x.foe && this.canDrop(f, x.foe)) yield* this.boost(f, x.foe, false);
        if (x.self) yield* this.boost(s, x.self, true);
      }
      if (move.flinch && !fv.moved && !this.abil(f).noFlinchOrConf && this.rng.pct(move.flinch)) fv.flinch = true;
      if (move.trap && !fv.trap) { fv.trap = this.rng.int(3, 5); yield { t: 'msg', text: `${this.name(f)} is trapped!` }; }
    }
    if (move.shake) yield* this.shake(s);
    if (move.phaze && foe.hp > 0 && this.bench(f).length) yield* this.drag(f);
    if (move.pivot && this.over === null && this.bench(s).length) yield* this.hop(s);
  }
  /** Side effects stay quiet when a stat is already at the floor. */
  private canDrop(s: Side, b: Boosts): boolean { return Object.keys(b).some((k) => this.sides[s].v.boosts[k as Stat] > -6); }

  private *touched(s: Side, f: Side): Generator<Ev, void, Answer> {
    const m = this.mon(s), a = this.abil(f), it = this.item(f);
    if (a.thorns && m.hp > 0) { yield { t: 'ability', side: f, name: a.name }; yield* this.lose(s, gauge(m) * a.thorns, 'thorns'); }
    if (it?.thorns && m.hp > 0) { yield* this.lose(s, gauge(m) * it.thorns, 'thorns'); yield { t: 'msg', text: `${this.name(s)} was pricked by the ${it.name}!` }; }
    if (a.touch && m.hp > 0 && this.canInflict(s, a.touch.st) && this.rng.pct(a.touch.ch)) { yield { t: 'ability', side: f, name: a.name }; yield* this.inflict(s, a.touch.st, false); }
  }
  private *snack(s: Side): Generator<Ev, void, Answer> {
    const m = this.mon(s), it = this.item(s);
    if (it?.snack && m.hp > 0 && m.hp <= maxHp(m) / 2) {
      m.item = null;
      yield* this.gain(s, gauge(m) * it.snack);
      yield { t: 'msg', text: `${this.name(s)} ate its ${it.name}!` };
    }
  }
  private *shake(s: Side): Generator<Ev, void, Answer> {
    const x = this.sides[s];
    if (x.v.trap || x.v.seed || x.urchin || x.toxin) {
      x.v.trap = 0; x.v.seed = false; x.urchin = 0; x.toxin = false;
      yield { t: 'msg', text: `${this.name(s)} shook everything loose!` };
    }
  }

  private *statusMove(s: Side, move: Move): Generator<Ev, void, Answer> {
    const f = (1 - s) as Side, m = this.mon(s), x = this.sides[s], y = this.sides[f], fail = { t: 'msg', text: 'But it failed!' } as const;
    if (move.guard) {
      if (this.rng.next() < 1 / 2 ** x.v.guardRun) { x.v.guard = true; x.v.guardRun++; yield { t: 'fx', side: s, name: 'guard' }; yield { t: 'msg', text: `${this.name(s)} took shelter!` }; }
      else { x.v.guardRun = 0; yield fail; }
    }
    if (move.self) yield* this.boost(s, move.self, true);
    if (move.foe) yield* this.boost(f, move.foe, false);
    if (move.st) {
      if (this.shrugs(f, move)) yield { t: 'msg', text: `It doesn't affect ${this.name(f)}...` };
      else yield* this.inflict(f, move.st, true);
    }
    if (move.conf) yield* this.confuse(f, true);
    if (move.heal) {
      const k = move.id === 'sun-soak' && this.weather ? (this.weather === 'sun' ? 2 / 3 : 1 / 3) : move.heal;
      if (yield* this.gain(s, gauge(m) * k)) yield { t: 'msg', text: `${this.name(s)} recovered!` };
      else yield { t: 'msg', text: `${this.name(s)} is already at full health!` };
    }
    if (move.rest) {
      if (m.hp >= maxHp(m) || this.abil(s).immune?.includes('slp')) { yield fail; return; }
      m.st = 'slp'; m.stT = 2;
      yield { t: 'status', side: s, st: 'slp' };
      yield* this.gain(s, maxHp(m));
      yield { t: 'msg', text: `${this.name(s)} slept inside its cocoon and healed!` };
    }
    if (move.weather) {
      if (this.weather === move.weather) { yield fail; return; }
      this.weather = move.weather; this.weatherT = move.weather === this.rules.climate ? 0 : 5;
      yield { t: 'weather', w: move.weather };
      yield { t: 'msg', text: { rain: 'Rain began to fall!', sun: 'Warm light poured down!', silt: 'Silt filled the water!', hail: 'Ice began to fall!' }[move.weather] };
    }
    if (move.hazard === 'urchin') { if (y.urchin >= 3) yield fail; else { y.urchin++; yield { t: 'fx', side: f, name: 'urchin' }; yield { t: 'msg', text: `Urchins cover the floor on ${f ? "the foe's" : 'your'} side!` }; } }
    if (move.hazard === 'toxin') { if (y.toxin) yield fail; else { y.toxin = true; yield { t: 'fx', side: f, name: 'toxin' }; yield { t: 'msg', text: `Poison settled on ${f ? "the foe's" : 'your'} side!` }; } }
    if (move.screen) {
      const k = move.screen === 'P' ? 'wallP' : 'wallS';
      if (x[k]) yield fail; else { x[k] = 5; yield { t: 'fx', side: s, name: 'wall' }; yield { t: 'msg', text: `${move.name} went up! ${move.screen === 'P' ? 'Physical' : 'Special'} hits will do half.` }; }
    }
    if (move.seed) {
      if (y.v.seed || spec(this.mon(f)).types.includes('KELP')) yield { t: 'msg', text: `It had no effect on ${this.name(f)}.` };
      else { y.v.seed = true; yield { t: 'msg', text: `${this.name(f)} was tangled in weeds!` }; }
    }
    if (move.cure) { for (const q of x.team) if (q.hp > 0) { q.st = null; q.stT = 0; } yield { t: 'status', side: s, st: null }; yield { t: 'msg', text: 'The whole team was cleaned up!' }; }
    if (move.goad) { if (y.v.goad) yield fail; else { y.v.goad = 3; yield { t: 'msg', text: `${this.name(f)} is furious! It can only attack for now.` }; } }
    if (move.clear) {
      const any = this.sides.some((z) => Object.values(z.v.boosts).some((n) => n));
      for (const z of this.sides) z.v.boosts = vol().boosts;
      if (any) yield { t: 'msg', text: 'The water went still. All stat changes are gone!' }; else yield fail;
    }
    if (move.phaze) { if (this.bench(f).length) yield* this.drag(f); else yield fail; }
    if (move.pass) { if (this.bench(s).length) yield* this.hop(s, x.v.boosts); else yield fail; }
  }

  private *endOfTurn(): Generator<Ev, void, Answer> {
    const order = ([0, 1] as Side[]).sort((a, b) => this.speed(b) - this.speed(a));
    const home = this.rules.climate ?? null;
    for (const s of [0, 1] as Side[]) if (this.abil(s).quake && this.mon(s).hp > 0) { yield* this.quake(s); if (this.over !== null) return; }
    if (this.weather && this.weather !== home && --this.weatherT <= 0) {
      yield { t: 'msg', text: { rain: 'The rain stopped.', sun: 'The light faded.', silt: 'The silt settled.', hail: 'The ice stopped falling.' }[this.weather] };
      this.weather = home;
      yield { t: 'weather', w: home };
      if (home) yield { t: 'msg', text: { rain: 'And here comes the rain again!', sun: 'The hot sun is back!', silt: 'The water clouds up again!', hail: 'The hail is back!' }[home] };
    }
    for (const s of order) {
      const m = this.mon(s), x = this.sides[s], ty = spec(m).types, ab = this.abil(s), f = (1 - s) as Side;
      if (m.hp <= 0) continue;
      if (this.weather === 'silt' && !ty.some((t) => t === 'SILT' || t === 'REEF' || t === 'ARMOR')) { yield* this.lose(s, gauge(m) / 16, 'silt'); yield { t: 'msg', text: `${this.name(s)} is choking on silt!` }; }
      if (this.weather === 'hail' && !ty.includes('FROST') && !ab.immune?.includes('frz')) { yield* this.lose(s, gauge(m) / 16, 'hail'); yield { t: 'msg', text: `${this.name(s)} is pelted by ice!` }; }
      if (yield* this.fainted(s)) { if (this.over !== null) return; continue; }
      if (ab.mend && m.st !== 'brn' && (yield* this.gain(s, gauge(m) * ab.mend))) yield { t: 'msg', text: `${this.name(s)} heals: it has all the time in the world.` };
      if (ab.graze) yield* this.gain(s, gauge(m) * ab.graze * (ab.name === 'Sunbasker' && this.weather === 'sun' ? 2 : 1));
      if (this.item(s)?.graze && (yield* this.gain(s, gauge(m) / 16))) yield { t: 'msg', text: `${this.name(s)} nibbled its Krill Ration.` };
      if (m.st && ab.shed && this.rng.next() < ab.shed) { m.st = null; m.stT = 0; yield { t: 'ability', side: s, name: ab.name }; yield { t: 'status', side: s, st: null }; }
      if (x.v.seed && this.mon(f).hp > 0) {
        const d = yield* this.lose(s, gauge(m) / 8, 'seed');
        yield* this.gain(f, d);
        yield { t: 'msg', text: `The weeds sap ${this.name(s)}!` };
        if (yield* this.fainted(s)) { if (this.over !== null) return; continue; }
      }
      if (m.st === 'brn' || m.st === 'psn' || m.st === 'tox') {
        if (m.st === 'tox') m.stT++;
        const why = m.st;
        yield* this.lose(s, m.st === 'brn' ? gauge(m) / 16 : m.st === 'psn' ? gauge(m) / 8 : (gauge(m) * m.stT) / 16, why);
        yield { t: 'msg', text: `${this.name(s)} is hurt by ${why === 'brn' ? 'its burn' : 'poison'}!` };
        if (yield* this.fainted(s)) { if (this.over !== null) return; continue; }
      }
      if (x.v.trap) {
        if (--x.v.trap === 0) yield { t: 'msg', text: `${this.name(s)} broke free!` };
        else { yield* this.lose(s, gauge(m) / 12, 'trap'); yield { t: 'msg', text: `${this.name(s)} is held fast!` }; if (yield* this.fainted(s)) { if (this.over !== null) return; continue; } }
      }
      if (x.v.goad && --x.v.goad === 0) yield { t: 'msg', text: `${this.name(s)} calmed down.` };
      yield* this.snack(s);
      if (ab.boostSpe && !x.v.fresh && x.v.boosts.spe < 6) { yield { t: 'ability', side: s, name: ab.name }; yield* this.boost(s, { spe: 1 }, true); }
    }
    for (const s of [0, 1] as Side[]) {
      const x = this.sides[s];
      if (x.wallP && --x.wallP === 0) yield { t: 'msg', text: `${s ? "The foe's" : 'Your'} Reef Wall crumbled.` };
      if (x.wallS && --x.wallS === 0) yield { t: 'msg', text: `${s ? "The foe's" : 'Your'} Kelp Curtain thinned out.` };
    }
  }
}
