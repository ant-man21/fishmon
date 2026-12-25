// One fish on a team: its level, nature, moves and current state.
import { FISH } from '../data/dex.ts';
import { MOVES, type Status } from '../data/moves.ts';
import { sizeBonus } from '../data/power.ts';
import { LEGENDS } from '../data/legends.ts';
import type { Species } from '../data/species.ts';
import type { Rng } from './rng.ts';

export interface Mon {
  sp: string;
  lv: number;
  /** index into NATURES */
  nat: number;
  iv: number[];
  moves: { id: string; pp: number }[];
  abil: string;
  item: string | null;
  hp: number;
  st: Status | null;
  /** sleep turns left, or how many turns of bad poison so far */
  stT: number;
  xp: number;
  /** length in metres and weight in kilograms, if anybody measured it */
  m?: number;
  kg?: number;
}

/** Every fish there is, and the six legends, which are in no water, on no list and on no random team. */
export const DEX: Record<string, Species> = Object.fromEntries([...FISH, ...LEGENDS.map((l) => l.fish)].map((f) => [f.id, f]));
export const spec = (m: Mon): Species => DEX[m.sp];
export const bst = (s: Species): number => s.base.reduce((a, b) => a + b, 0);

/** Hidden points of a middling fish, all six stats together. Two of them do as much as one point in the Fishdex. */
const MIDDLING = 117;
const points = (iv: number[]): number => iv.reduce((a, b) => a + b, 0);
/** The hidden points of a fish of this size, `k` of the record length. A bigger one of its kind always has more in all; luck only decides where they go. */
export function sizedIv(s: Species, k: number, rng: Rng): number[] {
  const all = MIDDLING + 2 * sizeBonus(bst(s), k), iv = Array.from({ length: 6 }, (_, i) => Math.floor((all + i) / 6)), l = rng.shuffle([0, 1, 2, 3, 4, 5]);
  for (let i = 0; i < 6; i += 2) { const d = rng.int(0, 5); iv[l[i]] += d; iv[l[i + 1]] -= d; }
  return iv;
}
/** What it is worth above (or below) a middling one of its kind, in Fishdex points. */
export const bonus = (m: Mon): number => Math.round((points(m.iv) - MIDDLING) / 2);
/** A fish from before size counted gets what its size deserves. One that was lucky keeps what it has. */
export function regrow(m: Mon): void {
  if (!m.m) return;
  const more = MIDDLING + 2 * sizeBonus(bst(spec(m)), m.m / spec(m).m) - points(m.iv);
  if (more > 0) m.iv = m.iv.map((v, i) => v + Math.floor((more + i) / 6));
}

/** name, raised stat, lowered stat (1 Attack .. 5 Speed) */
export const NATURES: [string, number, number][] = [
  ['Steady', 0, 0], ['Fierce', 1, 3], ['Reckless', 1, 2], ['Brutish', 1, 5], ['Snappy', 1, 4],
  ['Stubborn', 2, 3], ['Heavy', 2, 5], ['Thick-skinned', 2, 1], ['Watchful', 3, 1], ['Dreamy', 3, 5],
  ['Wild', 3, 2], ['Calm', 4, 1], ['Patient', 4, 3], ['Sleepy', 4, 5], ['Jumpy', 5, 1],
  ['Darting', 5, 3], ['Skittish', 5, 2], ['Restless', 5, 4],
];

export type Stats = [number, number, number, number, number, number];
export function stats(m: Mon): Stats {
  const s = spec(m), [, up, down] = NATURES[m.nat];
  return s.base.map((b, i) => {
    const v = Math.floor(((2 * b + m.iv[i] + 21) * m.lv) / 100);
    if (i === 0) return Math.floor((v + m.lv + 10) * (s.giant ?? 1));
    return Math.floor((v + 5) * (up === down ? 1 : i === up ? 1.1 : i === down ? 0.9 : 1));
  }) as Stats;
}
export const maxHp = (m: Mon): number => stats(m)[0];
/** What poison, thorns, healing and the like are measured by. For a legend it is not all of its health, or poison would do the work alone. */
export const gauge = (m: Mon): number => maxHp(m) / (spec(m).giant ?? 1);
export const xpFor = (lv: number): number => lv ** 3;

/** [level, move id] pairs, in order. Moves without a level: two to start with, the rest spread evenly up to LAST_MOVE. */
const LAST_MOVE = 52, sets = new Map<string, [number, string][]>();
export function learnset(s: Species): [number, string][] {
  let l = sets.get(s.id);
  if (!l) {
    const a = s.learn.trim().split(/\s+/);
    l = a.map((x, i) => { const [id, lv] = x.split('@'); return [lv ? +lv : i < 2 ? 1 : Math.round(1 + ((LAST_MOVE - 1) * (i - 1)) / (a.length - 2)), id]; });
    sets.set(s.id, l);
  }
  return l;
}
export const extraMoves = (s: Species): string[] => (s.extra ? s.extra.trim().split(/\s+/) : []);

export function makeMon(sp: string, lv: number, o: Partial<Mon> = {}): Mon {
  const s = DEX[sp];
  const known = learnset(s).filter(([l]) => l <= lv).map(([, id]) => id).slice(-4);
  const m: Mon = { sp, lv, nat: 0, iv: [15, 15, 15, 15, 15, 15], moves: known.map((id) => ({ id, pp: MOVES[id].pp })), abil: s.abil[0], item: null, hp: 1, st: null, stT: 0, xp: xpFor(lv), ...o };
  m.hp = o.hp ?? maxHp(m);
  return m;
}
export function restore(m: Mon): void {
  m.hp = maxHp(m); m.st = null; m.stT = 0;
  for (const v of m.moves) v.pp = MOVES[v.id].pp;
}
