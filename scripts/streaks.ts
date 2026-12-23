// How far does a streak go? The computer plays both sides: node scripts/streaks.ts [runs] [player level 0-2]
import { bestSwitch, chooseAI } from '../src/battle/ai.ts';
import { Battle, type Answer } from '../src/battle/engine.ts';
import { bst, spec, type Mon } from '../src/battle/mon.ts';
import { climateAt } from '../src/battle/fishing.ts';
import { Rng } from '../src/battle/rng.ts';
import { draft, foeLevel, foeSmarts, foes, learn, offers, rest, roomFor, toLearn } from '../src/battle/streak.ts';
import { MOVES } from '../src/data/moves.ts';

const runs = +(process.argv[2] ?? 60), smarts = +(process.argv[3] ?? 1), reached: number[] = [], gap: Record<number, number[]> = {};
const worth = (m: Mon, id: string) => { const v = MOVES[id], [, a, , s] = spec(m).base; return v.pow * (v.hits ? 2.9 : 1) * (v.acc ? v.acc / 100 : 1) * (v.charge ? 0.6 : 1) * (v.type && spec(m).types.includes(v.type) ? 1.5 : 1) * (v.cat === 'P' ? a : s) / Math.max(a, s) + (v.cat === '-' ? 45 : 0); };
for (let n = 0; n < runs; n++) {
  const seed = n * 7919 + 11, ai = new Rng(seed), team = draft(seed).sort((a, b) => bst(spec(b)) - bst(spec(a))).slice(0, 3);
  let wins = 0;
  for (;;) {
    const f = foes(seed, wins), from = team.map((m) => m.lv);
    (gap[wins] ??= []).push(team.reduce((t, m) => t + m.lv, 0) / team.length - foeLevel(wins));
    const b = new Battle(team, f.team, { seed: seed + wins, xp: true, climate: climateAt(f.arena) }), g = b.run();
    for (let r = g.next(); !r.done;) r = r.value.t === 'ask' ? g.next(([0, 1] as const).map((s) => { const e = r.value as { who: boolean[]; kind: string }, lv = s ? foeSmarts(wins) : smarts; return !e.who[s] ? null : e.kind === 'turn' ? chooseAI(b, s, lv, ai, s ? f.style : undefined) : { k: 'switch', i: bestSwitch(b, s, ai, lv) }; }) as Answer) : g.next([null, null]);
    if (b.over !== 0) break;
    wins++;
    rest(team);
    team.forEach((m, i) => {
      for (const id of toLearn(m, from[i])) { if (m.moves.length < 4) learn(m, id); else { const w = m.moves.map((v) => worth(m, v.id)), k = w.indexOf(Math.min(...w)); if (worth(m, id) > w[k]) learn(m, id, k); } }
      rest([m]);
    });
    const best = offers(team, seed, wins).sort((a, b) => bst(spec(b)) - bst(spec(a)))[0], low = team.reduce((a, b) => (bst(spec(b)) < bst(spec(a)) ? b : a));
    if (roomFor(team, wins)) team.push(best); else if (bst(spec(best)) > bst(spec(low))) team[team.indexOf(low)] = best;
    if (wins >= 25) break; // far enough
  }
  reached.push(wins);
}
reached.sort((a, b) => a - b);
console.log(`wins: half of runs reach ${reached[runs >> 1]}, best tenth ${reached[Math.floor(runs * 0.9)]}, worst tenth ${reached[Math.floor(runs * 0.1)]}, average ${(reached.reduce((a, b) => a + b) / runs).toFixed(1)}`);
console.log('team level minus foe level, by wins:', Object.entries(gap).filter(([w]) => +w % 3 === 0).map(([w, l]) => `${w}: ${(l.reduce((a, b) => a + b) / l.length).toFixed(1)} (${l.length})`).join('  '));
