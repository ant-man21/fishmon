// The logbook: what you found out about each kind of fish by catching it, and what
// the people at the water told you. It is kept in every mode; in Discovery it is
// all there is to go by. No drawing here.
import { SPOT_BY, TACKLE_BY, TIMES, type Time } from '../data/tackle.ts';
import { PLACES, placeOf, type Place } from '../data/places.ts';
import { alone, has, here, stays, waysOf, type Angler, type Page } from './fishing.ts';
import { DEX } from './mon.ts';
import { FISH } from '../data/dex.ts';
import type { Species } from '../data/species.ts';

/** This many of a kind, and there is nothing left to find out about it. */
export const BY_HEART = 5;
/** What the Fishdex counts for a kind. */
interface Seen { used?: number; beat?: number; caught?: number }
/** How well you know a fish: 0 not at all, 1 by its looks (from a battle, or somebody told you), 2 you caught it, 3 by heart. With help, you know them all. */
export function known(a: Angler, id: string, r?: Seen): 0 | 1 | 2 | 3 {
  if (!alone(a)) return 3;
  const p = a.log?.[id];
  return r?.caught ? (p?.old || r.caught >= BY_HEART ? 3 : 2) : p?.tip || r?.beat || r?.used ? 1 : 0;
}
/** For the Fishdex: every fish of a water, or of all fresh or salt water, or all there are, and which of them you caught and still miss. */
export function tally(at: string, r: Record<string, Seen>): { all: Species[]; got: Species[]; left: Species[] } {
  const all = at === 'FRESH' || at === 'SALT' ? FISH.filter((f) => f.salt === at || f.salt === 'BOTH') : at ? here(at) : FISH, has = (f: Species): boolean => !!r[f.id]?.caught;
  return { all, got: all.filter(has), left: all.filter((f) => !has(f)) };
}
/** Is there anything on the page about how to catch it? Then nobody needs to tell you about it. */
export const heard = (a: Angler, id: string, r?: Seen): boolean => !!r?.caught || !!a.log?.[id]?.tip;

const plus = (l: Record<string, number> | undefined, k: string): Record<string, number> => ({ ...l, [k]: (l?.[k] ?? 0) + 1 });
/** A catch goes in the book. */
export function jot(a: Angler, id: string, o: { bait: string; time: Time; spot: string; place: string }): void {
  const p = ((a.log ??= {})[id] ??= {});
  p.bait = plus(p.bait, o.bait); p.time = plus(p.time, o.time); p.at = plus(p.at, `${o.spot}/${o.place}`);
}
/** Somebody at the water tells you how they catch one: with what, when and where. True, and something you can do yourself if there is a way. */
export function told(a: Angler, id: string, who: string, spot: string): void {
  const s = DEX[id], w = waysOf(s), at = w.at.includes(spot) ? spot : w.at[0], place = [...PLACES[at]].sort((x, y) => stays(s, y) - stays(s, x))[0];
  ((a.log ??= {})[id] ??= {}).tip = { who, spot: at, bait: w.bait.find((b) => has(a, b)) ?? w.bait[0], place: place.id, ...(w.time.length < TIMES.length && { time: w.time[0] }) };
}

/** All that can be read about a fish: how often, or 0 for something you were only told. */
export interface Facts { bait: [string, number][]; time: [Time, number][]; at: { spot: string; place: Place; n: number }[]; tip?: Page['tip']; /** nothing left to find out */ whole: boolean }
export function facts(a: Angler, id: string, r?: Seen): Facts {
  const p = a.log?.[id] ?? {}, { tip } = p, most = (x: [unknown, number], y: [unknown, number]): number => y[1] - x[1];
  const list = (l: Record<string, number> | undefined, extra?: string): [string, number][] => { const q = Object.entries(l ?? {}).sort(most); return extra && !l?.[extra] ? [...q, [extra, 0]] : q; };
  return {
    bait: list(p.bait, tip?.bait).filter(([b]) => TACKLE_BY[b]), time: list(p.time, tip?.time).filter(([t]) => TIMES.includes(t as Time)) as [Time, number][],
    at: list(p.at, tip && `${tip.spot}/${tip.place}`).map(([k, n]) => { const [spot, place] = k.split('/'); return { spot, place, n }; }).filter((q) => SPOT_BY[q.spot]).map((q) => ({ ...q, place: placeOf(q.spot, q.place) })),
    tip, whole: known(a, id, r) === 3,
  };
}
/** Do you know how a lure wants to be worked? Once a fish has taken it, you do. */
export const mastered = (a: Angler, bait: string): boolean => !alone(a) || Object.entries(a.log ?? {}).some(([id, p]) => p.bait?.[bait] || (p.old && DEX[id] && waysOf(DEX[id]).bait.includes(bait)));
/** The kinds at a water that, by your book, take this bait. */
export const noted = (a: Angler, spot: string, bait: string, r: Record<string, Seen>): string[] => here(spot).map((f) => f.id).filter((id) => (known(a, id, r[id]) === 3 ? waysOf(DEX[id]).bait.includes(bait) : facts(a, id, r[id]).bait.some((q) => q[0] === bait)));
/** And those that feed at a time of day. */
export const awake = (a: Angler, spot: string, t: Time, r: Record<string, Seen>): string[] => here(spot).map((f) => f.id).filter((id) => (known(a, id, r[id]) === 3 ? waysOf(DEX[id]).time.includes(t) : facts(a, id, r[id]).time.some((q) => q[0] === t)));
