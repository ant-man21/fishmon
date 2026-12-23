// How hard are the legends? Plays each of them against borrowed teams:
//   node scripts/legends.ts [runs] [ids]        a careful player, about 5 wins out of 10
//   node scripts/legends.ts spam [runs] [ids]   boosts, then repeats the biggest move: clearly worse
// `lv` in data/legends.ts makes one harder or easier.
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { bestSwitch, chooseAI } from '../src/battle/ai.ts';
import { Battle, type Answer, type Choice } from '../src/battle/engine.ts';
import { SMART, borrow, summon } from '../src/battle/legend.ts';
import { DEX, maxHp } from '../src/battle/mon.ts';
import { Rng } from '../src/battle/rng.ts';
import { LEGENDS, LEGEND_BY } from '../src/data/legends.ts';
import { MOVES } from '../src/data/moves.ts';
import { effectiveness } from '../src/data/types.ts';

/** Raises its stats while healthy, then the biggest move over and over. Sees what is super effective, never swaps by choice. */
function spam(b: Battle): Choice {
  const m = b.mon(0), v = b.sides[0].v, ok = b.usable(0), mv = (i: number) => MOVES[m.moves[i].id], hit = (i: number) => mv(i).pow * (mv(i).hits ? 2.9 : 1) * (mv(i).type && DEX[m.sp].types.includes(mv(i).type!) ? 1.5 : 1) * effectiveness(mv(i).type, DEX[b.mon(1).sp].types);
  const up = m.hp / maxHp(m) > 0.55 ? ok.find((i) => { const x = mv(i).self; return mv(i).cat === '-' && x && ((x.atk && v.boosts.atk < 2) || (x.spa && v.boosts.spa < 2)); }) : undefined;
  return { k: 'move', i: up ?? [...ok].sort((x, y) => hit(y) - hit(x))[0] ?? 0 };
}
interface Job { ids: string[]; from: number; runs: number; spams: boolean }
type Row = Record<string, { won: number; turns: number; left: number; bars: number; moves: Record<string, number> }>;
function play({ ids, from, runs, spams }: Job): Row {
  const out: Row = {};
  for (const id of ids) {
    const l = LEGEND_BY[id], r = (out[id] = { won: 0, turns: 0, left: 0, bars: 0, moves: {} as Record<string, number> });
    for (let k = from; k < from + runs; k++) {
      const ai = new Rng(k * 31 + 7), b = new Battle(borrow(l, k * 7919 + 3), [summon(l)], { seed: k }), g = b.run();
      let e = g.next();
      while (!e.done) {
        const v = e.value;
        if (v.t === 'move' && v.side) r.moves[v.move] = (r.moves[v.move] ?? 0) + 1;
        e = v.t !== 'ask' ? g.next([null, null]) : g.next([!v.who[0] ? null : v.kind === 'switch' ? { k: 'switch', i: spams ? b.bench(0)[0] : bestSwitch(b, 0, ai, 2) } : spams ? spam(b) : chooseAI(b, 0, 2, ai), v.who[1] ? chooseAI(b, 1, SMART, ai, l.style) : null] as Answer);
      }
      r.won += +(b.over === 0); r.turns += b.turn; r.left += b.alive(0).length; r.bars += (b.mon(1).bars ?? 0) + (b.over === 1 ? 1 : 0);
    }
  }
  return out;
}
if (!isMainThread) parentPort!.postMessage(play(workerData as Job));
else {
  const args = process.argv.slice(2), spams = args[0] === 'spam'; if (spams) args.shift();
  const runs = +(args[0] ?? 40), ids = args.length > 1 ? args.slice(1) : LEGENDS.map((l) => l.id), cores = Math.max(1, availableParallelism()), each = Math.ceil(runs / cores);
  const parts = await Promise.all(Array.from({ length: cores }, (_, i) => new Promise<Row>((ok, bad) => { const w = new Worker(new URL(import.meta.url), { workerData: { ids, from: i * each, runs: each, spams } satisfies Job }); w.once('message', ok); w.once('error', bad); })));
  console.log(`${spams ? 'spam' : 'careful'} player, ${each * cores} battles each\nlegend            lv  fit   won  turns  your fish left  its bars left   its moves`);
  for (const id of ids) {
    const l = LEGEND_BY[id], all = parts.map((p) => p[id]), sum = (f: (r: Row[string]) => number) => all.reduce((n, r) => n + f(r), 0) / (each * cores), mv: Record<string, number> = {};
    for (const r of all) for (const [k, n] of Object.entries(r.moves)) mv[k] = (mv[k] ?? 0) + n;
    const tot = Object.values(mv).reduce((a, b) => a + b, 0);
    console.log(`${id.padEnd(17)} ${l.lv}  ${l.fit}  ${`${Math.round(sum((r) => r.won) * 100)}%`.padStart(4)}   ${sum((r) => r.turns).toFixed(1)}   ${sum((r) => r.left).toFixed(1)}             ${sum((r) => r.bars).toFixed(1)}            ${Object.entries(mv).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${Math.round((n / tot) * 100)}%`).join(', ')}`);
  }
}
