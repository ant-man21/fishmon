// How hard is a single water for fish caught there? The computer plays both
// sides. The anglers should mostly fall, the rival not: scripts/journey.ts sets
// `up`, with a team that comes all the way. node scripts/ladder.ts [runs] [spots]
// With `spam` in front the player only boosts and repeats its biggest move, and
// should do clearly worse: node scripts/ladder.ts spam [runs] [spots]
// With `+12` in front the player comes with fish trained 12 levels further.
import { chooseAI, bestSwitch } from '../src/battle/ai.ts';
import { duels } from '../src/battle/anglers.ts';
import { Battle, type Answer, type Choice } from '../src/battle/engine.ts';
import { bestBait, cast, land, leadsOver, newAngler, order, rigged, rivalTeam, timeAt, type Caught } from '../src/battle/fishing.ts';
import { pack } from '../src/battle/bag.ts';
import { DEX, bst, maxHp, type Mon } from '../src/battle/mon.ts';
import { Rng } from '../src/battle/rng.ts';
import { rest, toLearn } from '../src/battle/streak.ts';
import { pickMoves } from '../src/battle/teams.ts';
import { MOVES, type Weather } from '../src/data/moves.ts';
import { PLACES } from '../src/data/places.ts';
import { SPOTS, TACKLE_BY } from '../src/data/tackle.ts';
import { effectiveness } from '../src/data/types.ts';

const args = process.argv.slice(2), spams = args[0] === 'spam'; if (spams) args.shift();
const extra = args[0]?.startsWith('+') ? +args.shift()! : 0;
const runs = +(args[0] ?? 40), only = args.slice(1), pct = (l: boolean[]) => `${Math.round((l.filter(Boolean).length / Math.max(1, l.length)) * 100)}%`.padStart(5);
/** Raises its stats while healthy, then the biggest move over and over. Sees what is super effective, never swaps by choice. */
function spam(b: Battle): Choice {
  const m = b.mon(0), v = b.sides[0].v, ok = b.usable(0), mv = (i: number) => MOVES[m.moves[i].id], hit = (i: number) => mv(i).pow * (mv(i).hits ? 2.9 : 1) * (mv(i).type && DEX[m.sp].types.includes(mv(i).type!) ? 1.5 : 1) * effectiveness(mv(i).type, DEX[b.mon(1).sp].types);
  const up = m.hp / maxHp(m) > 0.55 ? ok.find((i) => { const x = mv(i).self; return mv(i).cat === '-' && x && ((x.atk && v.boosts.atk < 2) || (x.spa && v.boosts.spa < 2)); }) : undefined;
  return { k: 'move', i: up ?? [...ok].sort((x, y) => hit(y) - hit(x))[0] ?? 0 };
}
function battle(team: Mon[], foe: Mon[], lv: number, style: string, seed: number, climate?: Weather): boolean {
  const ai = new Rng(seed), b = new Battle(team, foe, { seed, xp: 'road', climate }), g = b.run();
  for (let r = g.next(); !r.done;) r = r.value.t === 'ask' ? g.next(([0, 1] as const).map((s) => { const e = r.value as { who: boolean[]; kind: string }, k = s ? lv : 1; return !e.who[s] ? null : spams && !s ? (e.kind === 'turn' ? spam(b) : { k: 'switch', i: b.bench(0)[0] }) : e.kind === 'turn' ? chooseAI(b, s, k, ai, s ? style : undefined) : { k: 'switch', i: bestSwitch(b, s, ai, k) }; }) as Answer) : g.next();
  return b.over === 0;
}
/** The tank after `n` casts at a spot, moving between its places (`more`: it was the second road, whose level had grown). In the last two waters every second player has the best rod. */
function tank(spot: number, n: number, rng: Rng, last = false, more = 0): Caught[] {
  const a = newAngler(), s = SPOTS[spot], out: Caught[] = []; a.spot = s.id; a.rod = spot ? s.rod + +last : 1; for (const x of SPOTS) if (x !== s && leadsOver(s.id, x.id)) a.beat[x.id] = 1; // a player of average luck has it by then: scripts/economy.ts
  for (const x of SPOTS) if (a.beat[x.id]) a.tackle.push(...x.gift);
  pack(a); for (const t of a.tackle) if (TACKLE_BY[t].kind !== 'GEAR') a.stock![t] = 99;
  for (let i = 0; i < n; i++) { a.clock += 60; a.place = { [s.id]: rng.pick(PLACES[s.id]).id }; a.bait = bestBait(a); const f = cast(a.spot, a.bait, timeAt(a.clock), rng, rigged(a)); if (f) out.push(land(f, { ...s, lv: s.lv + extra + more }, rng, 0.6)); }
  return out;
}
const best = (l: Caught[], n: number): Caught[] => { const out: Caught[] = []; for (const c of [...l].sort((x, y) => bst(DEX[y.sp]) * y.lv ** 0.5 - bst(DEX[x.sp]) * x.lv ** 0.5)) if (!out.some((o) => o.sp === c.sp) && out.length < n) out.push(c); return out; };
console.log('spot      anglers 1-3        rival fresh  after 3 anglers  after 6   your levels: fresh, 3, 6 / the rival then');
SPOTS.forEach((s, i) => {
  if (only.length && !only.includes(s.id)) return;
  const won: boolean[][] = [[], [], []], riv: boolean[][] = [[], [], []], lv = [0, 0, 0];
  const foe = [0, 0, 0];
  for (let k = 0; k < runs; k++) {
    const rng = new Rng(k * 7919 + i * 101 + 5), a = newAngler(); a.spot = s.id; a.clock = 1440 * (k + 1);
    const old = i ? tank(SPOTS.findIndex((q) => q.id === s.after[0]), 14, rng, false, s.after.length > 1 ? 13 : 0).map((c) => { return { ...c }; }) : [], team = best([...tank(i, 10, rng, order(s.id) > 12 && k % 2 > 0), ...old], Math.min(6, 4 + order(s.id)));
    if (!team.length) continue;
    a.team = team;
    const mean = () => a.team.reduce((t, m) => t + m.lv, 0) / a.team.length / runs, fight = (j: number) => { const r = rivalTeam(a, s.id); foe[j] += r.team.reduce((t, m) => t + m.lv, 0) / r.team.length / runs; lv[j] += mean(); const copy = structuredClone(a.team); riv[j].push(battle(copy, structuredClone(r.team), r.level, r.style, k * 31 + j, s.climate)); };
    fight(0);
    for (let d = 0; d < 2; d++) { for (const q of duels({ ...a, clock: a.clock + d * 1440 }, s.id)) { const was = a.team.map((m) => m.lv); won[q.n].push(battle(a.team, q.team, q.level, q.style, k * 17 + q.n + d * 5, s.climate)); a.team.forEach((m, x) => { if (toLearn(m, was[x]).length) m.moves = pickMoves(DEX[m.sp], m.lv, rng, false).map((id) => ({ id, pp: MOVES[id].pp })); }); rest(a.team); } fight(d + 1); }
  }
  console.log(`${s.id.padEnd(8)} ${won.map(pct).join(' ')}     ${pct(riv[0])}      ${pct(riv[1])}          ${pct(riv[2])}     ${lv.map((x) => x.toFixed(1)).join(' ')} / ${foe.map((x) => x.toFixed(1)).join(' ')}`);
});
