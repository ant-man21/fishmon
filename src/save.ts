// Everything kept on the phone: settings, Fishdex records, the streak and a
// battle in progress. Plain JSON in localStorage, under one key each.
import type { Answer } from './battle/engine.ts';
import { DEX, type Mon } from './battle/mon.ts';
import { MOVES } from './data/moves.ts';

function load<T>(key: string, fallback: T): T {
  try {
    const s = localStorage.getItem(`fishmon.${key}.v1`);
    if (!s) return fallback;
    const v = JSON.parse(s);
    return fallback && typeof fallback === 'object' && !Array.isArray(fallback) ? { ...fallback, ...v } : v;
  } catch { return fallback; }
}
function store(key: string, v: unknown): void {
  try { if (v === null) localStorage.removeItem(`fishmon.${key}.v1`); else localStorage.setItem(`fishmon.${key}.v1`, JSON.stringify(v)); } catch { /* storage full or blocked: play on */ }
}

export const settings = load('settings', { sound: true, music: true, speed: 1, hints: true, size: 3, level: 1 });
export const saveSettings = (): void => store('settings', settings);

/** Per fish: battles used in, times beaten. */
export const records = load<Record<string, { used: number; beat: number }>>('records', {});
export const totals = load('totals', { won: 0, lost: 0, best: 0 });
export function saveRecords(): void { store('records', records); store('totals', totals); }
export function record(id: string, k: 'used' | 'beat'): void { (records[id] ??= { used: 0, beat: 0 })[k]++; }

/** A battle can be rebuilt by replaying its choices, so closing the app never loses one. */
export interface BattleSave { mode: 'quick' | 'streak'; teams: [Mon[], Mon[]]; seed: number; level: number; arena: string; foe: string; log: Answer[] }
/** An update may drop or rename a fish or move; a save that mentions one is let go rather than crashing. */
const known = (team: Mon[]): boolean => team.length > 0 && team.every((m) => DEX[m.sp] && m.moves.every((v) => MOVES[v.id]));
export function loadBattle(): BattleSave | null { const b = load<BattleSave | null>('battle', null); return b && b.teams.every(known) ? b : null; }
export const saveBattle = (b: BattleSave | null): void => store('battle', b);

export interface Streak { team: Mon[]; wins: number; seed: number; /** fish owed: picks to make before the next battle */ picks: number; done?: boolean;
  /** fish that gained levels last battle and still have an evolution or a new move coming */
  grew?: { i: number; from: number; kept?: boolean; skip?: string[] }[] }
export function loadStreak(): Streak | null { const s = load<Streak | null>('streak', null); return s && known(s.team) ? s : null; }
export const saveStreak = (s: Streak | null): void => store('streak', s);
