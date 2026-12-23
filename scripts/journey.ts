// Whole playthroughs, from the pond to the deep, with one pond of fish and no
// extra training: a few casts at each water, the anglers of the day once, then
// the rival until they are beaten (with another day of anglers after each loss).
//   node scripts/journey.ts [north | south | mixed] [players] [days of anglers at each water]
// `came` and `ready` are the mean level of the team on arrival and at the rival.
// From the pier on it should be a little below the ace, and take two or three
// tries. The players are split over four processes; that takes about a minute.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { bestSwitch, chooseAI } from '../src/battle/ai.ts';
import { duels } from '../src/battle/anglers.ts';
import { pack } from '../src/battle/bag.ts';
import { Battle, type Answer } from '../src/battle/engine.ts';
import { beatRival, bestBait, cast, land, lvAt, newAngler, rigged, rivalTeam, spotFor, timeAt, type Caught } from '../src/battle/fishing.ts';
import { DEX, bst, type Mon } from '../src/battle/mon.ts';
import { Rng } from '../src/battle/rng.ts';
import { rest, toLearn } from '../src/battle/streak.ts';
import { pickMoves } from '../src/battle/teams.ts';
import { MOVES, type Weather } from '../src/data/moves.ts';
import { PLACES } from '../src/data/places.ts';
import { SPOTS, SPOT_BY, TACKLE_BY } from '../src/data/tackle.ts';

const road = (r: string): string[] => SPOTS.filter((s) => s.road === r).map((s) => s.id), north = road('north'), south = road('south');
const [way = 'north', players = '8', days = '1', only] = process.argv.slice(2), cut = SPOTS.findIndex((s) => s.road), plain = SPOTS.filter((s) => !s.road).map((s) => s.id);
const roads = way === 'south' ? [...south, ...north] : way === 'mixed' ? north.flatMap((s, i) => [s, ...south.slice(i, i + 1)]) : [...north, ...south], WAY = [...plain.slice(0, cut), ...roads, ...plain.slice(cut)];

function battle(team: Mon[], foe: Mon[], lv: number, style: string, seed: number, climate?: Weather): boolean {
  const ai = new Rng(seed), b = new Battle(team, foe, { seed, xp: 'road', climate }), g = b.run();
  for (let r = g.next(); !r.done;) r = r.value.t === 'ask' ? g.next(([0, 1] as const).map((s) => { const e = r.value as { who: boolean[]; kind: string }, k = s ? lv : 1; return !e.who[s] ? null : e.kind === 'turn' ? chooseAI(b, s, k, ai, s ? style : undefined) : { k: 'switch', i: bestSwitch(b, s, ai, k) }; }) as Answer) : g.next();
  return b.over === 0;
}
/** One player's way. For each water: the level on arrival, of the wild fish, at the rival, of the ace, whether the first try won, and the tries. */
function play(seed: number): number[][] {
  const rng = new Rng(seed * 7919 + 5), a = newAngler(), mean = (): number => (a.team.length ? a.team.reduce((t, m) => t + m.lv, 0) / a.team.length : 0); a.clock = 1440; let n = 0;
  const fight = (foe: Mon[], lv: number, style: string, climate?: Weather): boolean => { const was = a.team.map((m) => m.lv), won = battle(a.team, structuredClone(foe), lv, style, seed * 97 + ++n, climate); a.team.forEach((m, i) => { if (toLearn(m, was[i]).length) m.moves = pickMoves(DEX[m.sp], m.lv, rng, false).map((id) => ({ id, pp: MOVES[id].pp })); }); rest(a.team); return won; };
  return WAY.map((id) => {
    const s = SPOT_BY[id], came = mean(); a.spot = id; a.rod = s.rod; pack(a); for (const t of a.tackle) if (TACKLE_BY[t].kind !== 'GEAR') a.stock![t] = 99;
    for (let i = 0; i < 9; i++) { a.clock += 40; a.place = { [id]: rng.pick(PLACES[id]).id }; a.bait = bestBait(a); const f = cast(id, a.bait, timeAt(a.clock), rng, rigged(a)); if (f) a.tank.push(land(f, spotFor(a, id), rng, 0.6)); }
    const all = [...a.team, ...a.tank].sort((x, y) => bst(DEX[y.sp]) * y.lv - bst(DEX[x.sp]) * x.lv), six: Caught[] = []; for (const c of all) if (six.length < 6 && !six.some((o) => o.sp === c.sp)) six.push(c); // the strongest six, one of each kind
    a.team = six; a.tank = all.filter((c) => !six.includes(c)); rest(six);
    const day = (): void => { for (const q of duels(a, id)) fight(q.team, q.level, q.style, s.climate); a.clock += 1440; }, wild = lvAt(a, id); for (let d = 0; d < +days; d++) day();
    const ready = mean(), ace = Math.max(...rivalTeam(a, id).team.map((m) => m.lv)); let tries = 0, first = 0;
    for (let won = false; !won && tries < 6;) { if (tries) day(); const r = rivalTeam(a, id); won = fight(r.team, r.level, r.style, s.climate); if (!tries++) first = +won; }
    beatRival(a, id); return [came, wild, ready, ace, first * 100, tries];
  });
}
if (only) console.log(JSON.stringify(only.split(',').map((s) => play(+s))));
else {
  const part = (k: number): Promise<number[][][]> => new Promise((ok, no) => { const l = Array.from({ length: +players }, (_, i) => i + 1).filter((i) => i % 4 === k); if (!l.length) { ok([]); return; } const c = spawn(process.execPath, [fileURLToPath(import.meta.url), way, players, days, l.join()], { stdio: ['ignore', 'pipe', 'inherit'] }); let out = ''; c.stdout.on('data', (d) => { out += d; }); c.on('close', (e) => (e ? no(new Error('a playthrough failed')) : ok(JSON.parse(out)))); });
  const all = (await Promise.all([0, 1, 2, 3].map(part))).flat(); console.log(`water      came   wild  ready    ace  first try  tries      (${way} first, ${all.length} players)`);
  WAY.forEach((id, i) => { const m = [0, 1, 2, 3, 4, 5].map((k) => all.reduce((t, p) => t + p[i][k], 0) / all.length); console.log(`${id.padEnd(8)} ${m[0].toFixed(1).padStart(6)} ${m[1].toFixed(0).padStart(6)} ${m[2].toFixed(1).padStart(6)} ${m[3].toFixed(0).padStart(6)} ${`${m[4].toFixed(0)}%`.padStart(9)} ${m[5].toFixed(1).padStart(7)}`); });
}
