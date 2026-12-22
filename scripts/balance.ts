// Auto-plays random battles and reports who wins:
//   npm run balance              6000 battles, 3 a side
//   npm run balance -- 9000 6    9000 battles, 6 a side
//   npm run balance -- --tune    also adjusts the level each fish has in random battles
//                                (src/battle/levels.ts) until all of them win about half the time
// Aim for every fish between roughly 42% and 58%.
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { FISH } from '../src/data/dex.ts';
import { TYPES, eff1 } from '../src/data/types.ts';
import { bestSwitch, chooseAI } from '../src/battle/ai.ts';
import { Battle, type Answer } from '../src/battle/engine.ts';
import { LEVELS } from '../src/battle/levels.ts';
import { Rng } from '../src/battle/rng.ts';
import { fairLevel, randomTeam } from '../src/battle/teams.ts';

type Tally = Record<string, [number, number]>;
interface Job { n: number; size: number; seed: number; ai: [number, number]; levels: Record<string, number> }
interface Report { fish: Tally; type: Tally; move: Tally; first: number; turns: number }

function fight(b: Battle, lv: [number, number], rng: Rng): number {
  const g = b.run();
  let r = g.next([null, null]);
  while (!r.done) {
    const e = r.value;
    r = g.next(e.t !== 'ask' ? [null, null] : (([0, 1] as const).map((s) => (!e.who[s] ? null : e.kind === 'turn' ? chooseAI(b, s, lv[s], rng) : { k: 'switch', i: bestSwitch(b, s, rng, lv[s]) })) as Answer));
  }
  return b.over!;
}
const DEX = new Map(FISH.map((f) => [f.id, f]));
function play(j: Job): Report {
  Object.assign(LEVELS, j.levels);
  const rng = new Rng(j.seed), out: Report = { fish: {}, type: {}, move: {}, first: 0, turns: 0 }, add = (t: Tally, k: string, won: boolean) => { const x = (t[k] ??= [0, 0]); x[0] += won ? 1 : 0; x[1]++; };
  for (let i = 0; i < j.n; i++) {
    const t = [randomTeam(j.size, rng), randomTeam(j.size, rng)], b = new Battle(t[0], t[1], { seed: j.seed + i }), w = fight(b, j.ai, rng);
    out.turns += b.turn; out.first += w === 0 ? 1 : 0;
    t.forEach((team, s) => team.forEach((m) => { add(out.fish, m.sp, w === s); for (const x of DEX.get(m.sp)!.types) add(out.type, x, w === s); for (const x of m.moves) add(out.move, x.id, w === s); }));
  }
  return out;
}
if (!isMainThread) parentPort!.postMessage(play(workerData as Job));
else {
  const CORES = Math.max(1, availableParallelism());
  let seed = 20261221;
  /** Shares the battles out over the processor cores. */
  async function run(n: number, size: number, ai: [number, number] = [1, 1]): Promise<Report> {
    const parts = await Promise.all(Array.from({ length: CORES }, () => new Promise<Report>((ok, bad) => {
      const w = new Worker(new URL(import.meta.url), { workerData: { n: Math.ceil(n / CORES), size, seed: (seed += 1e6), ai, levels: { ...LEVELS } } satisfies Job });
      w.once('message', ok); w.once('error', bad);
    })));
    const sum = (k: 'fish' | 'type' | 'move') => { const o: Tally = {}; for (const p of parts) for (const [id, [w, m]] of Object.entries(p[k])) { const x = (o[id] ??= [0, 0]); x[0] += w; x[1] += m; } return o; };
    return { fish: sum('fish'), type: sum('type'), move: sum('move'), first: parts.reduce((a, p) => a + p.first, 0), turns: parts.reduce((a, p) => a + p.turns, 0) };
  }
  const args = process.argv.slice(2).filter((a) => !a.startsWith('-')), N = +(args[0] ?? 6000), SIZE = +(args[1] ?? 3), tune = process.argv.includes('--tune');
  if (tune) {
    const exact = new Map(FISH.map((f) => [f.id, fairLevel(f)]));
    for (let k = 0; k < 9; k++) {
      const r = await run(N, SIZE), step = 26 * 0.8 ** k; // smaller steps as it settles
      let off = 0;
      for (const f of FISH) { const [w, n] = r.fish[f.id] ?? [0, 0], miss = (w + 3) / (n + 6) - 0.5; off += Math.abs(miss); exact.set(f.id, Math.max(25, Math.min(100, exact.get(f.id)! - miss * step))); }
      const mean = [...exact.values()].reduce((a, b) => a + b) / FISH.length, drift = mean > 62 ? mean - 62 : 0; // levels only matter compared to each other: keep them from creeping up
      for (const [id, v] of exact) LEVELS[id] = Math.round(v - drift);
      console.log(`round ${k + 1}: fish are ${((off / FISH.length) * 100).toFixed(1)} points from even on average`);
    }
    writeFileSync('src/battle/levels.ts', `// Levels for random battles, found by playing: npm run balance -- --tune\n// A fish that is not listed yet gets a level worked out from its stats.\nexport const LEVELS: Record<string, number> = {\n${FISH.map((f) => `  '${f.id}': ${LEVELS[f.id]},`).join('\n')}\n};\n`);
  }
  const r = await run(N, SIZE), pct = ([w, n]: [number, number]) => ((w / n) * 100).toFixed(0) + '%';
  const rank = (t: Tally) => Object.entries(t).filter((x) => x[1][1] > 60).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]);
  console.log(`${N} battles, ${(r.turns / N).toFixed(1)} turns each`);
  console.log('FISH ', rank(r.fish).map(([k, v]) => `${k} Lv${fairLevel(DEX.get(k)!)} ${pct(v)}`).join(', '));
  console.log('TYPES', rank(r.type).map(([k, v]) => `${k} ${pct(v)}`).join(', '));
  const mv = rank(r.move);
  console.log('MOVES best ', mv.slice(0, 12).map(([k, v]) => `${k} ${pct(v)}`).join(', '));
  console.log('MOVES worst', mv.slice(-14).map(([k, v]) => `${k} ${pct(v)}`).join(', '));
  console.log('CHART (attack score / defence score; higher is better)', TYPES.map((t) => `${t} ${TYPES.reduce((a, d) => a + eff1(t, d), 0)}/${(32 - TYPES.reduce((a, d) => a + eff1(d, t), 0)).toFixed(1)}`).join(', '));
  for (const ai of [[2, 1], [1, 0], [2, 0]] as [number, number][]) { const x = await run(200, SIZE, ai); console.log(`AI ${['easy', 'normal', 'hard'][ai[0]]} beats ${['easy', 'normal', 'hard'][ai[1]]} ${(x.first / 2).toFixed(0)}%`); }
}
