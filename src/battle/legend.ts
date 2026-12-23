// Battles with the named legends (data/legends.ts): the legend itself, fish to
// borrow, and how it keeps up with you once it has been beaten. No drawing here.
import { FISH } from '../data/dex.ts';
import type { Legend } from '../data/legends.ts';
import { MOVES } from '../data/moves.ts';
import { makeMon, type Mon } from './mon.ts';
import { Rng } from './rng.ts';
import { fairLevel, randomMon } from './teams.ts';

/** How cleverly a legend plays: 0 to 2, see ai.ts. */
export const SMART = 2;
const mean = (team: Mon[]): number => (team.length ? team.reduce((n, m) => n + m.lv, 0) / team.length : 0);
/** Its level. One you have beaten before has grown along with your own fish, so it stays a fight. */
export const levelOf = (l: Legend, own: Mon[] = [], beaten = false): number => (beaten ? Math.max(l.lv, Math.min(100, Math.round(mean(own)) + l.lv - l.fit)) : l.lv);
/** Alone against a team, so it has twice the PP. */
export const summon = (l: Legend, lv = l.lv): Mon => makeMon(l.id, lv, { abil: l.abil, bars: l.bars - 1, iv: [31, 31, 31, 31, 31, 31], moves: l.moves.map((id) => ({ id, pp: MOVES[id].pp * 2 })) });

/** Six fish to borrow, all of them different, at levels that make it a fair fight. */
export function borrow(l: Legend, seed: number, n = 6): Mon[] {
  const rng = new Rng(seed), out: Mon[] = [], types = new Map<string, number>();
  for (const s of rng.shuffle(FISH)) {
    if (out.length === n) break;
    if (s.legend || s.id === l.of.id || s.types.some((t) => (types.get(t) ?? 0) >= 2)) continue;
    for (const t of s.types) types.set(t, (types.get(t) ?? 0) + 1);
    out.push(randomMon(s, Math.max(5, Math.min(100, Math.round((fairLevel(s) * l.fit) / 50))), rng, { items: l.fit >= 25 }));
  }
  return out;
}
/** Is a team up to it? Below 0 it is in for a hard time. */
export const chance = (l: Legend, team: Mon[]): number => mean(team) - l.fit + (team.length - 6) * 2;
