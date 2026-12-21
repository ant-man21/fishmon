// Auto-plays random battles and reports who wins:
//   npm run balance            5000 battles, 3 a side
//   npm run balance -- 8000 6  8000 battles, 6 a side
// Aim for every fish between roughly 42% and 58%.
import { FISH } from '../src/data/dex.ts';
import { TYPES, eff1 } from '../src/data/types.ts';
import { bestSwitch, chooseAI } from '../src/battle/ai.ts';
import { Battle, type Answer } from '../src/battle/engine.ts';
import { Rng } from '../src/battle/rng.ts';
import { randomTeam } from '../src/battle/teams.ts';

const N = +(process.argv[2] ?? 5000), SIZE = +(process.argv[3] ?? 3), rng = new Rng(20261221);
function fight(b: Battle, lv: [number, number]): number {
  const g = b.run();
  let r = g.next([null, null]);
  while (!r.done) {
    const e = r.value;
    r = g.next(e.t !== 'ask' ? [null, null] : (([0, 1] as const).map((s) => (!e.who[s] ? null : e.kind === 'turn' ? chooseAI(b, s, lv[s], rng) : { k: 'switch', i: bestSwitch(b, s, rng, lv[s]) })) as Answer));
  }
  return b.over!;
}
const fish = new Map<string, [number, number]>(), type = new Map<string, [number, number]>(), move = new Map<string, [number, number]>();
const add = (m: Map<string, [number, number]>, k: string, won: boolean) => { const x = m.get(k) ?? [0, 0]; x[0] += won ? 1 : 0; x[1]++; m.set(k, x); };
let turns = 0;
for (let i = 0; i < N; i++) {
  const t = [randomTeam(SIZE, rng), randomTeam(SIZE, rng)], b = new Battle(t[0], t[1], { seed: i });
  const w = fight(b, [1, 1]);
  turns += b.turn;
  t.forEach((team, s) => team.forEach((m) => { add(fish, m.sp, w === s); for (const x of FISH.find((f) => f.id === m.sp)!.types) add(type, x, w === s); for (const x of m.moves) add(move, x.id, w === s); }));
}
const pct = ([w, n]: [number, number]) => ((w / n) * 100).toFixed(0) + '%';
const rank = (m: Map<string, [number, number]>) => [...m].filter((x) => x[1][1] > 60).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]);
console.log(`${N} battles, ${(turns / N).toFixed(1)} turns each`);
console.log('FISH ', rank(fish).map(([k, v]) => `${k} ${pct(v)}`).join(', '));
console.log('TYPES', rank(type).map(([k, v]) => `${k} ${pct(v)}`).join(', '));
const mv = rank(move);
console.log('MOVES best ', mv.slice(0, 12).map(([k, v]) => `${k} ${pct(v)}`).join(', '));
console.log('MOVES worst', mv.slice(-14).map(([k, v]) => `${k} ${pct(v)}`).join(', '));
console.log('CHART (attack score / defence score; higher is better)', TYPES.map((t) => `${t} ${TYPES.reduce((a, d) => a + eff1(t, d), 0)}/${(32 - TYPES.reduce((a, d) => a + eff1(d, t), 0)).toFixed(1)}`).join(', '));

for (const [a, b] of [[2, 1], [1, 0], [2, 0]] as [number, number][]) {
  let w = 0;
  for (let i = 0; i < 100; i++) w += fight(new Battle(randomTeam(SIZE, rng), randomTeam(SIZE, rng), { seed: 9000 + i }), [a, b]) === 0 ? 1 : 0;
  console.log(`AI ${['easy', 'normal', 'hard'][a]} beats ${['easy', 'normal', 'hard'][b]} ${w.toFixed(0)}%`);
}
