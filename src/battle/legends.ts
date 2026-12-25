// The legends as a player finds them: which ones show themselves, the fish that
// fights, and what is hung up at the pond when it is beaten.
import { LEGENDS, LEGEND_BY, type Legend } from '../data/legends.ts';
import { MOVES } from '../data/moves.ts';
import { SPOT_BY } from '../data/tackle.ts';
import { free, wins, type Angler } from './fishing.ts';
import { makeMon, type Mon } from './mon.ts';

/** It shows itself once the rival of its water is beaten. */
export const shows = (a: Angler, l: Legend): boolean => free(a) || wins(a, l.after) > 0;
/** Whose rival has to be beaten first. */
export const keeper = (l: Legend): string => SPOT_BY[l.after].rival;
/** How often you beat it. */
export const beaten = (a: Angler, id: string): number => (a.legends?.[id] ?? 0) + (free(a) ? a.legendsAhead?.[id] ?? 0 : 0);
export const trophies = (a: Angler): Legend[] => LEGENDS.filter((l) => beaten(a, l.id));
/** The legend itself: as strong as its kind gets, and it knows its four moves by heart. */
export const legendMon = (l: Legend): Mon => makeMon(l.id, l.lv, { iv: [31, 31, 31, 31, 31, 31], moves: l.moves.map((id) => ({ id, pp: MOVES[id].pp * 3 })), m: l.fish.m, kg: l.fish.kg });
/** You won. The first time there is something to hang up and coins to take home. */
export function beat(a: Angler, id: string): { first: boolean; coins: number } {
  const first = !beaten(a, id), coins = free(a) ? 0 : first ? LEGEND_BY[id].coins : Math.round(LEGEND_BY[id].coins / 8), l = free(a) ? (a.legendsAhead ??= {}) : (a.legends ??= {}); // nothing done in open water changes your own trip
  l[id] = (l[id] ?? 0) + 1; a.coins = (a.coins ?? 0) + coins;
  return { first, coins };
}
