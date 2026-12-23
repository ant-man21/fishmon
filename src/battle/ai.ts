// The computer player. Level 0 picks loosely. Level 1 weighs damage, status and
// switches. Level 2 plays each option out a few turns ahead and keeps the best.
// A style (data/styles.ts) leans it towards somebody's favourite trick. From
// level 1 on it also notices a move you use over and over, and does something about it.

import { ABILITIES } from '../data/abilities.ts';
import { MOVES, type Move } from '../data/moves.ts';
import { STYLES, type Lean } from '../data/styles.ts';
import { effectiveness } from '../data/types.ts';
import { Battle, type Answer, type Choice, type Side } from './engine.ts';
import { maxHp, spec, stats, type Mon } from './mon.ts';
import type { Rng } from './rng.ts';

/** Free to swap by choice? One swap for every fish it meets, then it stays and fights until the other side changes fish. Shoalmates may always trade: that is an attack. */
const maySwap = (b: Battle, s: Side): boolean => !b.trapped(s) && !b.sides[s].settled;

/** Expected damage as a share of the target's current HP. */
function hurt(b: Battle, s: Side, mv: Move): number {
  if (!mv.pow) return 0;
  const { dmg } = b.damage(s, mv), n = mv.hits ? 2.9 : 1;
  return (dmg * 0.925 * n * Math.min(100, b.accuracy(s, mv))) / 100 / Math.max(1, b.mon((1 - s) as Side).hp) * (mv.charge ? 0.55 : 1);
}
/** Rough threat of one fish against another: the best of its moves by type, power and stats. */
function threat(a: Mon, d: Mon): number {
  const as = stats(a), ds = stats(d);
  let best = 0;
  for (const { id, pp } of a.moves) {
    const m = MOVES[id];
    if (!m.pow || pp <= 0 || ABILITIES[d.abil].absorb === m.type) continue;
    const P = m.cat === 'P', stab = m.type && spec(a).types.includes(m.type) ? 1.5 : 1;
    best = Math.max(best, (((((2 * a.lv) / 5 + 2) * m.pow * as[P ? 1 : 3]) / ds[P ? 2 : 4] / 50 + 2) * stab * effectiveness(m.type, spec(d).types) * (m.hits ? 2.9 : 1) * (m.acc ? m.acc / 100 : 1)) / Math.max(1, d.hp));
  }
  return best;
}
/** Above 0 means `a` likes facing `d`. */
function matchup(a: Mon, d: Mon): number {
  const out = Math.min(1.2, threat(a, d)), inn = Math.min(1.2, threat(d, a));
  return out - inn + (stats(a)[5] > stats(d)[5] ? 0.12 : -0.12);
}
export function bestSwitch(b: Battle, s: Side, rng: Rng, level: number): number {
  const foe = b.mon((1 - s) as Side), list = b.bench(s);
  if (level === 0 || foe.hp <= 0) return rng.pick(list);
  return list.map((i) => ({ i, v: matchup(b.sides[s].team[i], foe) + rng.next() * (level === 1 ? 0.4 : 0.1) })).sort((x, y) => y.v - x.v)[0].i;
}

/** How good a status move looks right now, on the same scale as `hurt`. */
function statusValue(b: Battle, s: Side, mv: Move, danger: number): number {
  const f = (1 - s) as Side, me = b.mon(s), foe = b.mon(f), hp = me.hp / maxHp(me), v = b.sides[s].v, fv = b.sides[f].v, foes = b.bench(f).length;
  if (mv.st) return b.canInflict(f, mv.st) && !b.shrugs(f, mv) ? ({ slp: 0.75, tox: 0.55, par: b.speed(f) > b.speed(s) ? 0.6 : 0.35, brn: stats(foe)[1] > stats(foe)[3] ? 0.6 : 0.3, psn: 0.35, frz: 0.7 }[mv.st] * (foe.hp / maxHp(foe) > 0.4 ? 1 : 0.4) * (mv.acc || 100)) / 100 : 0;
  if (mv.conf) return fv.conf ? 0 : 0.35;
  if (mv.heal || mv.rest) return hp < 0.55 && danger < (mv.rest ? 0.4 : 0.5) + (1 - hp) * 0.2 ? 0.9 : hp < 0.4 ? 0.35 : 0;
  if (mv.self) {
    if (b.raised(s) >= 4) return 0.05; // enough is enough
    const n = Object.entries(mv.self).reduce((t, [k, x]) => t + (v.boosts[k as 'atk'] >= 2 ? 0 : x!), 0);
    return hp > 0.6 && danger < 0.5 ? 0.33 * n : danger < 0.3 ? 0.15 * n : 0;
  }
  if (mv.foe) return fv.boosts.atk > -2 ? 0.3 : 0;
  if (mv.hazard) return (mv.hazard === 'urchin' ? b.sides[f].urchin === 0 : !b.sides[f].toxin) && foes >= 2 ? 0.45 + foes * 0.05 : 0;
  if (mv.screen) return b.sides[s][mv.screen === 'P' ? 'wallP' : 'wallS'] ? 0 : (stats(foe)[1] > stats(foe)[3]) === (mv.screen === 'P') ? 0.45 : 0.15;
  if (mv.weather) return b.weather === mv.weather ? 0 : me.moves.some((x) => MOVES[x.id].type === { rain: 'TIDE', sun: 'VENT', silt: 'SILT', hail: 'FROST' }[mv.weather!] && MOVES[x.id].pow) ? 0.4 : 0.15;
  if (mv.seed) return fv.seed || spec(foe).types.includes('KELP') ? 0 : 0.45;
  if (mv.guard) return v.guardRun ? 0 : fv.charge !== null ? 0.9 : foe.st === 'tox' || fv.seed || fv.trap ? 0.4 : 0.08;
  if (mv.cure) return b.sides[s].team.filter((m) => m.hp > 0 && m.st).length * 0.3;
  if (mv.phaze) return foes ? b.raised(f) * 0.3 + b.sides[f].urchin * 0.2 + (b.sides[f].toxin ? 0.1 : 0) : 0;
  if (mv.clear) return Math.max(0, b.raised(f) - b.raised(s)) * 0.32;
  if (mv.goad) return fv.goad ? 0 : foe.moves.some((x) => { const y = MOVES[x.id]; return y.cat === '-' && (y.self || y.heal || y.rest || y.st); }) ? 0.4 : 0.05;
  if (mv.pass) return b.bench(s).length ? b.raised(s) * 0.25 : 0;
  return 0.05;
}

/** How things stand for side `s`: health, numbers left, and raised stats, which are worth something as long as the fish lives. */
function standing(b: Battle, s: Side): number {
  const side = (x: Side) => b.sides[x].team.reduce((t, m) => t + (m.hp > 0 ? 0.45 + (m.bars ?? 0) + m.hp / maxHp(m) - (m.st ? 0.12 : 0) : 0), 0);
  const up = (x: Side) => (b.mon(x).hp > 0 ? Object.entries(b.sides[x].v.boosts).reduce((t, [k, n]) => t + (k === 'acc' || k === 'eva' ? 0.06 : 0.09) * Math.max(-3, Math.min(4, n)), 0) * Math.min(1, 0.4 + b.mon(x).hp / maxHp(b.mon(x))) : 0);
  return side(s) - side((1 - s) as Side) + up(s) - up((1 - s) as Side) + (b.over === s ? 3 : b.over !== null ? -3 : 0);
}
/** The simplest way to play: raise stats while healthy, then the biggest hit, never a swap. Plenty of people do. */
function brute(b: Battle, s: Side): Choice {
  const m = b.mon(s), v = b.sides[s].v, ok = b.usable(s), mv = (i: number) => MOVES[m.moves[i].id];
  if (!ok.length) return { k: 'move', i: 0 };
  const up = m.hp > maxHp(m) * 0.55 ? ok.find((i) => { const x = mv(i); return x.cat === '-' && x.self && ((x.self.atk && v.boosts.atk < 2) || (x.self.spa && v.boosts.spa < 2)); }) : undefined;
  return { k: 'move', i: up ?? ok.map((i) => ({ i, v: hurt(b, s, mv(i)) })).sort((x, y) => y.v - x.v)[0].i };
}
/** Tries a choice in copies of the battle. Its own side then plays at level 1; the other one does that half of the time, and goes for brute force in the other half. */
function lookAhead(b: Battle, s: Side, c: Choice, rng: Rng, runs: number, depth: number, style?: string): number {
  const f = (1 - s) as Side, again = b.sides[f].v.run > 1 ? b.mon(f).moves.findIndex((x) => x.id === b.sides[f].v.last) : -1; // somebody who repeats a move will likely do it again
  let total = 0;
  for (let i = 0; i < runs; i++) {
    const x = b.clone(rng.int(0, 1e9)), g = x.run(true), stop = x.turn + depth;
    let r = g.next([null, null]), first = true;
    while (!r.done) {
      const e = r.value;
      if (e.t !== 'ask') { r = g.next([null, null]); continue; }
      if (e.kind === 'turn' && x.turn > stop) break;
      r = g.next(([0, 1] as Side[]).map((k) => (!e.who[k] ? null : e.kind === 'switch' ? { k: 'switch', i: bestSwitch(x, k, rng, 1) } : first && k === s ? c : first && again >= 0 && i % 3 ? { k: 'move', i: again } : k === f && i % 2 ? brute(x, k) : chooseAI(x, k, 1, rng, k === s ? style : undefined))) as Answer);
      first = false;
    }
    total += standing(x, s);
  }
  return total / runs;
}

/** What the fish in slot `i` would take from the foe if it traded places with this Shoalmate, as a share of the foe's HP. */
function together(b: Battle, s: Side, i: number): number {
  const x = b.sides[s], was = x.active, v = x.v, f = (1 - s) as Side, first = b.damage(s, MOVES['shoal-strike']).dmg;
  x.active = i; x.v = { ...v, boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, acc: 0, eva: 0 }, fresh: true };
  const second = b.damage(s, MOVES['shoal-strike']).dmg;
  x.active = was; x.v = v;
  return ((first + second) * 0.925) / Math.max(1, b.mon(f).hp);
}
/** The best trade between Shoalmates right now, and what it is worth. */
function flip(b: Battle, s: Side, rng: Rng, lean: number): { i: number; v: number } | null {
  if (b.trapped(s)) return null;
  const f = (1 - s) as Side, foe = b.mon(f), x = b.sides[s], me = b.mon(s);
  return b.bench(s).filter((i) => b.duo(s, i)).map((i) => {
    const m = x.team[i], hit = together(b, s, i), in_ = Math.min(1, threat(foe, m)), floor = spec(m).types.includes('GLIDE') ? 0 : [0, 0.125, 0.17, 0.25][x.urchin] * (maxHp(m) / Math.max(1, m.hp));
    return { i, v: Math.min(1.05, hit) + (hit * 0.92 >= 1 ? 0.5 : 0) + (hit > 0 ? lean * 0.3 : 0) + 0.25 * (Math.min(1, threat(foe, me)) - in_) - (in_ >= 1 ? 0.35 : 0) - floor + rng.next() * 0.1 };
  }).sort((p, q) => q.v - p.v)[0] ?? null;
}
/** You keep using the same attack: bring in a fish that shrugs it off, or hit back at it. */
function catchOut(b: Battle, s: Side, rng: Rng, odds: number): Choice | null {
  const f = (1 - s) as Side, fv = b.sides[f].v, mv = MOVES[fv.last], me = b.mon(s);
  if (!mv?.pow || fv.run < 2 || !b.usable(f).some((i) => b.mon(f).moves[i].id === mv.id)) return null;
  const now = b.damage(f, mv).dmg / Math.max(1, me.hp), foe = b.mon(f);
  if (now < 0.25 || rng.next() >= odds) return null;
  if (b.usable(s).some((i) => { const x = MOVES[me.moves[i].id]; return x.pow && b.damage(s, x).dmg * 0.88 >= foe.hp && (b.speed(s) > b.speed(f) || (x.pri ?? 0) > 0); })) return null; // or simply finish it
  if (maySwap(b, s)) {
    const safe = b.bench(s).map((i) => { const m = b.sides[s].team[i], e = ABILITIES[m.abil].absorb === mv.type ? 0 : effectiveness(mv.type, spec(m).types); return { i, e, v: matchup(m, foe) - e }; }).filter((x) => x.e <= 0.5).sort((x, y) => y.v - x.v)[0];
    if (safe && effectiveness(mv.type, spec(me).types) > safe.e && matchup(b.sides[s].team[safe.i], foe) > -0.5) return { k: 'switch', i: safe.i, read: true };
  }
  const back = b.usable(s).find((i) => { const x = MOVES[me.moves[i].id]; return x.counter && mv.cat === 'P' && now < 0.85; });
  return back !== undefined ? { k: 'move', i: back, read: true } : null;
}
/** Extra liking for a move, from somebody's style. */
function taste(b: Battle, s: Side, mv: Move, L: Lean, danger: number): number {
  const f = (1 - s) as Side, v = b.sides[s].v, fv = b.sides[f].v, me = b.mon(s), foe = b.mon(f), foes = b.bench(f).length, hp = me.hp / maxHp(me), up = mv.self && Object.values(mv.self).every((n) => n! > 0);
  let t = 0;
  if (L.boost && mv.cat === '-' && up && (mv.self!.atk || mv.self!.spa || mv.self!.spe) && b.raised(s) < 4 && danger < 0.6 && hp > 0.6) t += 0.35 * L.boost;
  if (L.trap) t += (foe.hp < maxHp(foe) * 0.35 ? 0 : mv.trap && !fv.trap ? 0.25 : mv.seed && !fv.seed && !spec(foe).types.includes('KELP') ? 0.25 : 0) * L.trap;
  if (L.ill) t += ((mv.st && b.canInflict(f, mv.st) && !b.shrugs(f, mv)) || (mv.conf && !fv.conf) ? (foe.hp > maxHp(foe) * 0.5 ? 0.2 : 0) : mv.foe && fv.boosts.atk > -1 ? 0.1 : mv.sec && (mv.sec.st ? !foe.st : mv.sec.conf || (mv.sec.foe?.acc && fv.boosts.acc > -2)) ? 0.08 : 0) * L.ill;
  if (L.floor && foes) t += (danger < 0.7 && mv.hazard === 'urchin' && b.sides[f].urchin < 2 ? 0.35 - b.sides[f].urchin * 0.2 : danger < 0.7 && mv.hazard === 'toxin' && !b.sides[f].toxin ? 0.3 : 0) * L.floor;
  if (L.shove && mv.phaze && foes) t += (b.sides[f].urchin ? 0.35 : 0.05) * L.shove;
  if (L.weather && mv.weather && b.weather !== mv.weather && danger < 0.65 && b.sides[s].team.filter((m) => m.hp > 0 && spec(m).types.includes(mv.type!)).length > 1) t += 0.45 * L.weather;
  if (L.last && mv.cat === '-') t += (mv.heal || mv.rest ? (hp < 0.6 && danger < 0.6 ? 0.3 : 0) : up && (mv.self!.def || mv.self!.spd) && b.raised(s) < 3 && danger < 0.5 ? 0.2 : mv.screen && !b.sides[s][mv.screen === 'P' ? 'wallP' : 'wallS'] ? 0.2 : 0) * L.last;
  if (L.hop && mv.pivot && b.bench(s).length) t += 0.3 * L.hop;
  if (L.first && (mv.pri ?? 0) > 0 && mv.pow) t += 0.18 * L.first;
  if (L.ambush && v.fresh && mv.pow) t += (mv.ambush ? 0.4 : mv.charge ? 0.15 : 0) * L.ambush;
  if (L.read) t += (mv.clear || mv.phaze ? b.raised(f) * 0.12 : mv.goad && !fv.goad ? 0.12 : 0) * L.read;
  if (L.big && mv.pow >= 100) t += 0.2 * L.big;
  return t;
}
/** How often it notices that you repeat yourself. */
const WATCH = [0, 0.3, 0.45];

export function chooseAI(b: Battle, s: Side, level: number, rng: Rng, style?: string): Choice {
  const L = style ? STYLES[style]?.lean ?? {} : {};
  if (level < 2) return quick(b, s, level, rng, L);
  const seen = catchOut(b, s, rng, Math.max(WATCH[2], 0.85 * (L.read ?? 0)));
  if (seen) return seen;
  const ok = b.usable(s), options: Choice[] = ok.map((i) => ({ k: 'move', i }));
  if (!b.trapped(s)) options.push(...b.bench(s).filter((i) => maySwap(b, s) || b.duo(s, i)).map((i): Choice => ({ k: 'switch', i })));
  if (options.length < 2) return options[0] ?? { k: 'move', i: 0 };
  // a rough pass over everything, then a closer look at the best three
  const f = (1 - s) as Side, danger = Math.max(0, ...b.mon(f).moves.map((x) => hurt(b, f, MOVES[x.id])));
  const like = (c: Choice): number => (c.k === 'move' ? taste(b, s, MOVES[b.mon(s).moves[c.i].id], L, danger) * 0.45 : c.k === 'switch' && b.duo(s, c.i) ? (L.flip ?? 0) * 0.15 : 0);
  const rough = options.map((c) => ({ c, v: lookAhead(b, s, c, rng, 5, 3, style) + like(c) })).sort((x, y) => y.v - x.v).slice(0, 3);
  return rough.map(({ c, v }) => ({ c, v: v * 0.3 + (lookAhead(b, s, c, rng, 10, 4, style) + like(c)) * 0.7 })).sort((x, y) => y.v - x.v)[0].c;
}

function quick(b: Battle, s: Side, level: number, rng: Rng, L: Lean): Choice {
  const f = (1 - s) as Side, me = b.mon(s), foe = b.mon(f), ok = b.usable(s);
  if (!ok.length) return b.bench(s).length && !b.trapped(s) && level > 0 ? { k: 'switch', i: bestSwitch(b, s, rng, level) } : { k: 'move', i: 0 };
  const danger = Math.max(0, ...foe.moves.map((x) => hurt(b, f, MOVES[x.id]))); // share of my HP the foe can take
  const first = b.speed(s) > b.speed(f), seen = level > 0 ? catchOut(b, s, rng, Math.max(WATCH[1], 0.75 * (L.read ?? 0))) : null;
  if (seen) return seen;
  const scored = ok.map((i) => {
    const mv = MOVES[me.moves[i].id];
    let v = mv.cat === '-' ? statusValue(b, s, mv, danger) : Math.min(1.05, hurt(b, s, mv));
    if (mv.pow) {
      const ko = b.damage(s, mv).dmg * 0.88 * (mv.hits ? 2.5 : 1) >= foe.hp;
      if (ko && level > 0) v += 0.5 * ((mv.acc || 100) / 100);
      if (ko && mv.pri && !mv.ambush && !first) v += 0.6;
      if (mv.ambush) v *= rng.next() < 0.6 ? 0.9 : 0.4;
      if (mv.recoil && level === 2) v -= 0.08;
      if (mv.self && Object.values(mv.self).some((x) => x! < 0) && !ko && level === 2) v *= 0.85;
      if (mv.drain) v += 0.12 * (1 - me.hp / maxHp(me));
      if (mv.counter) v = danger > 0.35 && danger < 0.95 && level > 0 ? 0.35 : 0.05;
    } else if (level === 0) v *= 0.7;
    v += taste(b, s, mv, L, danger);
    return { i, v: Math.max(0.01, v) + rng.next() * [0.45, 0.18, 0.05][level] };
  }).sort((x, y) => y.v - x.v);

  // a shoal turns: two bites for one turn
  if (level > 0 || L.flip) { const t = flip(b, s, rng, L.flip ?? 0); if (t && t.v > scored[0].v) return { k: 'switch', i: t.i }; }
  // switch out of a bad spot
  if (level > 0 && maySwap(b, s) && b.bench(s).length) {
    const v = b.sides[s].v, best = scored[0].v, sunk = v.boosts.atk <= -2 || v.boosts.spa <= -2 || v.boosts.acc <= -2;
    const grown = b.raised(f) >= 2 && danger > 0.4 && !me.moves.some((x) => x.pp > 0 && (MOVES[x.id].clear || MOVES[x.id].phaze || MOVES[x.id].punish)); // somebody has to stop it
    if (grown && rng.next() < 0.5) { const i = b.bench(s).find((k) => { const m = b.sides[s].team[k]; return m.moves.some((x) => x.pp > 0 && (MOVES[x.id].clear || MOVES[x.id].phaze || MOVES[x.id].punish)) && threat(foe, m) * (2 + b.raised(f)) / 2 < 1; }); if (i !== undefined) return { k: 'switch', i }; }
    if (L.match && rng.next() < 0.4 * L.match) { const i = bestSwitch(b, s, rng, 2); if (matchup(b.sides[s].team[i], foe) > matchup(me, foe) + 0.45) return { k: 'switch', i }; }
    const bad = (best < 0.22 && danger > 0.3) || (danger >= 1 && !first && best < 1 && me.hp / maxHp(me) > 0.5) || (sunk && best < 0.4);
    if (bad && rng.next() < (level === 2 ? 0.7 : 0.35)) {
      const i = bestSwitch(b, s, rng, level);
      if (matchup(b.sides[s].team[i], foe) > matchup(me, foe) + 0.25) return { k: 'switch', i };
    }
  }
  return { k: 'move', i: scored[0].i };
}
