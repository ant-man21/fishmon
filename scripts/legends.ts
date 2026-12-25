// How hard are the legends? The computer plays a team of six against each of
// them, at the legend's own level and some levels below and above it. The usual
// computer player should win about a third to a half at the same level, somebody
// who does what the legend's tip says clearly more than somebody who boosts and
// repeats the biggest move. All six at once take minutes, so name one or two
// and run them side by side:
//   node scripts/legends.ts [runs] [names], as in: 12 duchess old-iron
import { chooseAI, bestSwitch } from '../src/battle/ai.ts';
import { Battle, type Answer, type Choice } from '../src/battle/engine.ts';
import { climateAt, land, here, order } from '../src/battle/fishing.ts';
import { legendMon } from '../src/battle/legends.ts';
import { DEX, bst, maxHp, type Mon } from '../src/battle/mon.ts';
import { Rng } from '../src/battle/rng.ts';
import { rarity } from '../src/battle/fishing.ts';
import { LEGENDS, type Legend } from '../src/data/legends.ts';
import { MOVES } from '../src/data/moves.ts';
import { SPOTS } from '../src/data/tackle.ts';
import { effectiveness } from '../src/data/types.ts';

const args = process.argv.slice(2), runs = +(args[0] ?? 30), only = args.slice(1);
/** Six good fish a player could have by then: from the waters up to that rival, none of them the rarest. */
export function crew(l: Legend, lv: number, rng: Rng): Mon[] {
  const near = SPOTS.filter((s) => order(s.id) <= order(l.after) && order(s.id) >= order(l.after) - 4), out: Mon[] = [];
  const pool = rng.shuffle(near.flatMap((s) => here(s.id).filter((f) => !f.legend && rarity(f) < 5).map((f) => ({ f, s })))).sort((p, q) => bst(q.f) - bst(p.f) + (rng.next() - 0.5) * 160);
  for (const { f, s } of pool) { if (out.length === 6) break; if (out.some((m) => m.sp === f.id) || out.filter((m) => DEX[m.sp].types[0] === f.types[0]).length > 1) continue; out.push(land(f, { ...s, lv }, rng, 0.6)); }
  return out.map((m) => ({ ...m, lv, hp: 1e9 })).map((m) => ({ ...m, hp: maxHp(m) }));
}
type How = 'ai' | 'spam' | 'tip';
function spam(b: Battle): Choice {
  const m = b.mon(0), v = b.sides[0].v, ok = b.usable(0), mv = (i: number) => MOVES[m.moves[i].id], hit = (i: number) => mv(i).pow * (mv(i).hits ? 2.9 : 1) * (mv(i).type && DEX[m.sp].types.includes(mv(i).type!) ? 1.5 : 1) * effectiveness(mv(i).type, DEX[b.mon(1).sp].types);
  const up = m.hp / maxHp(m) > 0.55 ? ok.find((i) => { const x = mv(i).self; return mv(i).cat === '-' && x && ((x.atk && v.boosts.atk < 2) || (x.spa && v.boosts.spa < 2)); }) : undefined;
  return { k: 'move', i: up ?? [...ok].sort((x, y) => hit(y) - hit(x))[0] ?? 0 };
}
/** Somebody who has read the tip: no boosts, always the move that hurts most as things stand (so two in turn against the Duchess, special ones while the plates hold), a fresh fish that suits, and what the legend asks for. */
const best = (b: Battle): [number, number] => b.usable(0).map((i): [number, number] => { const v = MOVES[b.mon(0).moves[i].id]; return [i, b.damage(0, v).dmg * (v.hits ? 2.9 : 1) * b.accuracy(0, v) / 100]; }).sort((x, y) => y[1] - x[1])[0] ?? [0, 0];
function heed(b: Battle, l: Legend): Choice {
  const m = b.mon(0), ok = b.usable(0), has = (f: (v: typeof MOVES[string]) => unknown) => ok.find((i) => f(MOVES[m.moves[i].id]));
  if (l.id === 'old-winter' && !b.mon(1).st) { const i = has((v) => v.st === 'brn') ?? has((v) => v.sec?.st === 'brn' && v.sec.ch >= 30); if (i !== undefined) return { k: 'move', i }; }
  if (l.id === 'messenger' && b.turn % 3 === 2 && !DEX[m.sp].types.includes('GLIDE')) { const g = has((v) => v.guard), sw = b.bench(0).find((i) => DEX[b.sides[0].team[i].sp].types.includes('GLIDE')); if (g !== undefined) return { k: 'move', i: g }; if (sw !== undefined && !b.trapped(0)) return { k: 'switch', i: sw }; }
  return { k: 'move', i: best(b)[0] };
}
/** Won or lost, how many turns, and how many fish are left. */
function play(l: Legend, team: Mon[], seed: number, how: How): [boolean, number, number] {
  const ai = new Rng(seed), b = new Battle(team, [legendMon(l)], { seed, climate: climateAt(l.arena) }), g = b.run();
  for (let r = g.next(); !r.done;) r = r.value.t !== 'ask' ? g.next([null, null]) : g.next(([0, 1] as const).map((s) => { const e = r.value as { who: boolean[]; kind: string }; return !e.who[s] ? null : e.kind === 'switch' ? { k: 'switch', i: how === 'spam' ? b.bench(0)[0] : bestSwitch(b, s, ai, 1) } : s ? chooseAI(b, 1, 2, ai) : how === 'spam' ? spam(b) : how === 'tip' ? heed(b, l) : chooseAI(b, 0, 1, ai); }) as Answer);
  return [b.over === 0, b.turn, b.alive(0).length];
}
const pct = (n: number, of: number) => `${Math.round((n / of) * 100)}%`.padStart(5);
console.log('legend         lv   careful at -8    -4     0    +4    +8 | repeats at 0 +4 | heeds the tip at 0 +4 | turns, fish left when won');
for (const l of LEGENDS) {
  if (only.length && !only.includes(l.id)) continue;
  const at = (d: number, how: How) => { let won = 0, turns = 0, left = 0; for (let i = 0; i < runs; i++) { const [w, t, n] = play(l, crew(l, l.lv + d, new Rng(i * 977 + 13)), i * 31 + d, how); turns += t; if (w) { won++; left += n; } } return { won, turns: turns / runs, left: left / Math.max(1, won) }; };
  const c = [-8, -4, 0, 4, 8].map((d) => at(d, 'ai')), z = [0, 4].map((d) => at(d, 'spam')), y = [0, 4].map((d) => at(d, 'tip'));
  console.log(`${l.id.padEnd(14)} ${l.lv}             ${c.map((x) => pct(x.won, runs)).join(' ')} |     ${z.map((x) => pct(x.won, runs)).join(' ')}  |            ${y.map((x) => pct(x.won, runs)).join(' ')} | ${c[2].turns.toFixed(0)} turns, ${c[2].left.toFixed(1)} left`);
}
