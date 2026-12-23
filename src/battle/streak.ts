// Rules of a streak: who you start with, who turns up next, and the fish you may
// trade for after each win. No drawing, so the balance script can play it too.
import { FISH } from '../data/dex.ts';
import { MOVES } from '../data/moves.ts';
import type { Species } from '../data/species.ts';
import { STYLES } from '../data/styles.ts';
import { challenger, lineUp, train } from './crew.ts';
import { bst, learnset, restore, spec, type Mon } from './mon.ts';
import { climateAt, home } from './fishing.ts';
import { Rng } from './rng.ts';
import { randomMon } from './teams.ts';

export const START_LV = 13;
/** A trade is offered after every win; the team grows by one at these wins, and otherwise a new fish takes an old one's place. */
export const JOIN_AFTER = [1, 3, 6];
export const foeLevel = (wins: number): number => Math.min(90, Math.round(8 + wins * 1.8));
export const foeCount = (wins: number): number => Math.min(6, 2 + Math.floor((wins + 1) / 3));
export const foeSmarts = (wins: number): number => (wins < 4 ? 0 : wins < 12 ? 1 : 2);
export const roomFor = (team: Mon[], wins: number): boolean => team.length < 6 && team.length < 3 + JOIN_AFTER.filter((n) => wins >= n).length;

/** The strongest fish you could meet at this level. */
const most = (lv: number): number => 340 + lv * 5.5;
export const meets = (s: Species, lv: number): boolean => bst(s) <= most(lv) && (!s.legend || lv >= 45);
/** Strong enough to be worth bringing: nobody runs a guppy in a long streak. */
const worthy = (s: Species, lv: number): boolean => bst(s) >= Math.min(430, most(lv) - 130);
/** Take fish from a shuffled list, a new first type each time while that is possible. */
function varied(list: Species[], n: number): Species[] {
  const out: Species[] = [];
  for (const s of list) if (out.length < n && !out.some((x) => x.types[0] === s.types[0])) out.push(s);
  for (const s of list) if (out.length < n && !out.includes(s)) out.push(s);
  return out;
}

/** Six small fish to choose three from. */
export function draft(seed: number): Mon[] {
  const rng = new Rng(seed);
  return varied(rng.shuffle(FISH.filter((s) => !s.legend && bst(s) <= 400)), 6).map((s) => randomMon(s, START_LV, rng, { extras: false }));
}
/** Three fish on offer after a win: better ones the further you get. */
export function offers(team: Mon[], seed: number, wins: number): Mon[] {
  const rng = new Rng(seed ^ (wins * 7331 + 17)), lv = Math.round(team.reduce((n, m) => n + m.lv, 0) / team.length), have = new Set(team.map((m) => m.sp));
  return varied(rng.shuffle(FISH.filter((s) => meets(s, lv) && worthy(s, lv) && !have.has(s.id))), 3).map((s) => randomMon(s, lv, rng, { extras: false }));
}

/** The next opponent: somebody with a style of their own, and every tenth time a champion with something huge. */
export function foes(seed: number, wins: number): { name: string; team: Mon[]; arena: string; style: string; theme?: string; look: number } {
  const rng = new Rng(seed ^ (wins * 104729 + 3)), lv = foeLevel(wins), n = foeCount(wins), boss = wins % 10 === 9;
  const big = boss && lv >= 28 ? rng.pick(FISH.filter((s) => (lv >= 45 ? s.legend : bst(s) >= 480 && meets(s, lv + 12)))) : null, pool = FISH.filter((x) => meets(x, lv) && worthy(x, lv) && !x.legend && x !== big);
  const { p, team } = challenger(pool, n - (big ? 1 : 0), rng), order = [...lineUp(team), ...(big ? [big] : [])]; // the big one comes last
  const mons = train(order.map((s, i) => ({ s, lv: lv + (i === order.length - 1 ? 1 : 0) })), STYLES[p.style], rng, { extras: wins >= 8, items: wins >= 4, wary: wins >= 3, climate: climateAt(home(order[0])) });
  return { name: boss ? `Champion ${p.name.split(' ').at(-1)}` : p.name, team: mons, arena: home(spec(mons[0])), style: p.style, theme: p.theme, look: p.look };
}

/** Moves it should be offered after growing past level `from`. */
export function toLearn(m: Mon, from: number): string[] {
  return learnset(spec(m)).filter(([l, id]) => l > from && l <= m.lv && !m.moves.some((v) => v.id === id)).map(([, id]) => id);
}
export function learn(m: Mon, id: string, slot = m.moves.length): void { m.moves[slot] = { id, pp: MOVES[id].pp }; }
export function rest(team: Mon[]): void { team.forEach(restore); }
