// How hard is Pinchy? The computer plays six good fish a player could have at the
// end of the way against the lobster's team. The last rival is at level 80: a team
// from there should hardly ever win, careful play at 90 about a third to a half of
// the time, and boosting and repeating the biggest move clearly less.
//   node scripts/pinchy.ts [runs] [levels], as in: 12 85 100
import { bestSwitch, chooseAI } from '../src/battle/ai.ts';
import { Battle, type Answer, type Choice } from '../src/battle/engine.ts';
import { climateAt, here, land, rarity } from '../src/battle/fishing.ts';
import { DEX, bst, maxHp, type Mon } from '../src/battle/mon.ts';
import { pinchyTeam } from '../src/battle/pinchy.ts';
import { Rng } from '../src/battle/rng.ts';
import { MOVES } from '../src/data/moves.ts';
import { PINCHY } from '../src/data/pinchy.ts';
import { SPOTS } from '../src/data/tackle.ts';
import { effectiveness } from '../src/data/types.ts';

const [runs = 16, ...levels] = process.argv.slice(2).map(Number);
function crew(lv: number, rng: Rng): Mon[] {
  const out: Mon[] = [], pool = SPOTS.slice(-10).flatMap((s) => here(s.id).filter((f) => !f.legend && rarity(f) < 5).map((f) => ({ f, s, k: bst(f) + (rng.next() - 0.5) * 160 }))).sort((p, q) => q.k - p.k);
  for (const { f, s } of pool) { if (out.length === 6) break; if (out.some((m) => m.sp === f.id) || out.filter((m) => DEX[m.sp].types[0] === f.types[0]).length > 1) continue; out.push(land(f, { ...s, lv }, rng, 0.6)); }
  return out.map((m) => ({ ...m, lv, hp: 1e9 })).map((m) => ({ ...m, hp: maxHp(m) }));
}
function spam(b: Battle): Choice {
  const m = b.mon(0), v = b.sides[0].v, ok = b.usable(0), mv = (i: number) => MOVES[m.moves[i].id], hit = (i: number) => mv(i).pow * (mv(i).hits ? 2.9 : 1) * (mv(i).type && DEX[m.sp].types.includes(mv(i).type!) ? 1.5 : 1) * effectiveness(mv(i).type, DEX[b.mon(1).sp].types);
  const up = m.hp / maxHp(m) > 0.55 ? ok.find((i) => { const x = mv(i).self; return mv(i).cat === '-' && x && ((x.atk && v.boosts.atk < 2) || (x.spa && v.boosts.spa < 2)); }) : undefined;
  return { k: 'move', i: up ?? [...ok].sort((x, y) => hit(y) - hit(x))[0] ?? 0 };
}
/** Won or lost, how many turns, how many of Pinchy's fish fell. */
function game(team: Mon[], seed: number, careful: boolean): [boolean, number, number] {
  const ai = new Rng(seed), b = new Battle(team, pinchyTeam(), { seed, climate: climateAt(PINCHY.arena) }), g = b.run();
  for (let r = g.next(); !r.done;) {
    if (r.value.t !== 'ask') { r = g.next([null, null]); continue; }
    const e = r.value; r = g.next(([0, 1] as const).map((s) => (!e.who[s] ? null : e.kind === 'switch' ? { k: 'switch', i: s || careful ? bestSwitch(b, s, ai, 2) : b.bench(0)[0] } : s ? chooseAI(b, 1, 2, ai, PINCHY.style) : careful ? chooseAI(b, 0, 2, ai) : spam(b))) as unknown as Answer);
  }
  return [b.over === 0, b.turn, 6 - b.alive(1).length];
}
for (const lv of levels.length ? levels : [80, 90, 100]) for (const careful of [true, false]) {
  let won = 0, turns = 0, fell = 0; for (let i = 0; i < runs; i++) { const [w, t, n] = game(crew(lv, new Rng(i * 977 + 13)), i * 31 + lv, careful); won += +w; turns += t; fell += n; }
  console.log(`level ${lv}, ${careful ? 'careful' : 'repeats'}: wins ${Math.round((won / runs) * 100)}%, ${(turns / runs).toFixed(0)} turns, ${(fell / runs).toFixed(1)} of 6 beaten`);
}
