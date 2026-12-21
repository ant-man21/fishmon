// The computer player. Level 0 picks loosely. Level 1 weighs damage, status and
// switches. Level 2 plays each option out a few turns ahead and keeps the best.

import { ABILITIES } from '../data/abilities.ts';
import { MOVES, type Move } from '../data/moves.ts';
import { effectiveness } from '../data/types.ts';
import { Battle, type Answer, type Choice, type Side } from './engine.ts';
import { maxHp, spec, stats, type Mon } from './mon.ts';
import type { Rng } from './rng.ts';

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
  if (mv.st) return b.canInflict(f, mv.st) && !(mv.type === 'VENOM' && spec(foe).types.includes('ARMOR')) ? ({ slp: 0.75, tox: 0.55, par: b.speed(f) > b.speed(s) ? 0.6 : 0.35, brn: stats(foe)[1] > stats(foe)[3] ? 0.6 : 0.3, psn: 0.35, frz: 0.7 }[mv.st] * (foe.hp / maxHp(foe) > 0.4 ? 1 : 0.4) * (mv.acc || 100)) / 100 : 0;
  if (mv.conf) return fv.conf ? 0 : 0.35;
  if (mv.heal || mv.rest) return hp < 0.55 && danger < (mv.rest ? 0.4 : 0.5) + (1 - hp) * 0.2 ? 0.9 : hp < 0.4 ? 0.35 : 0;
  if (mv.self) {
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
  if (mv.phaze) return foes ? Object.values(fv.boosts).reduce((a, x) => a + Math.max(0, x), 0) * 0.3 : 0;
  return 0.05;
}

/** How things stand for side `s`: health and numbers left. */
function standing(b: Battle, s: Side): number {
  const side = (x: Side) => b.sides[x].team.reduce((t, m) => t + (m.hp > 0 ? 0.45 + m.hp / maxHp(m) - (m.st ? 0.12 : 0) : 0), 0);
  return side(s) - side((1 - s) as Side) + (b.over === s ? 3 : b.over !== null ? -3 : 0);
}
/** Tries a choice in copies of the battle, with both sides then playing at level 1. */
function lookAhead(b: Battle, s: Side, c: Choice, rng: Rng, runs: number, depth: number): number {
  let total = 0;
  for (let i = 0; i < runs; i++) {
    const x = b.clone(rng.int(0, 1e9)), g = x.run(true), stop = x.turn + depth;
    let r = g.next([null, null]), first = true;
    while (!r.done) {
      const e = r.value;
      if (e.t !== 'ask') { r = g.next([null, null]); continue; }
      if (e.kind === 'turn' && x.turn > stop) break;
      r = g.next(([0, 1] as Side[]).map((k) => (!e.who[k] ? null : e.kind === 'switch' ? { k: 'switch', i: bestSwitch(x, k, rng, 1) } : first && k === s ? c : chooseAI(x, k, 1, rng))) as Answer);
      first = false;
    }
    total += standing(x, s);
  }
  return total / runs;
}

export function chooseAI(b: Battle, s: Side, level: number, rng: Rng): Choice {
  if (level < 2) return quick(b, s, level, rng);
  const ok = b.usable(s), options: Choice[] = ok.map((i) => ({ k: 'move', i }));
  if (!b.trapped(s)) options.push(...b.bench(s).map((i): Choice => ({ k: 'switch', i })));
  if (options.length < 2) return options[0] ?? { k: 'move', i: 0 };
  // a rough pass over everything, then a closer look at the best three
  const rough = options.map((c) => ({ c, v: lookAhead(b, s, c, rng, 5, 3) })).sort((x, y) => y.v - x.v).slice(0, 3);
  return rough.map(({ c, v }) => ({ c, v: v * 0.3 + lookAhead(b, s, c, rng, 10, 4) * 0.7 })).sort((x, y) => y.v - x.v)[0].c;
}

function quick(b: Battle, s: Side, level: number, rng: Rng): Choice {
  const f = (1 - s) as Side, me = b.mon(s), foe = b.mon(f), ok = b.usable(s);
  if (!ok.length) return b.bench(s).length && !b.trapped(s) && level > 0 ? { k: 'switch', i: bestSwitch(b, s, rng, level) } : { k: 'move', i: 0 };
  const danger = Math.max(0, ...foe.moves.map((x) => hurt(b, f, MOVES[x.id]))); // share of my HP the foe can take
  const first = b.speed(s) > b.speed(f);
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
    return { i, v: Math.max(0.01, v) + rng.next() * [0.45, 0.18, 0.05][level] };
  }).sort((x, y) => y.v - x.v);

  // switch out of a bad spot
  if (level > 0 && !b.trapped(s) && b.bench(s).length) {
    const v = b.sides[s].v, best = scored[0].v, sunk = v.boosts.atk <= -2 || v.boosts.spa <= -2 || v.boosts.acc <= -2;
    const bad = (best < 0.22 && danger > 0.3) || (danger >= 1 && !first && best < 1 && me.hp / maxHp(me) > 0.5) || (sunk && best < 0.4);
    if (bad && rng.next() < (level === 2 ? 0.7 : 0.35)) {
      const i = bestSwitch(b, s, rng, level);
      if (matchup(b.sides[s].team[i], foe) > matchup(me, foe) + 0.25) return { k: 'switch', i };
    }
  }
  return { k: 'move', i: scored[0].i };
}
