// Everything kept on the phone: settings, Fishdex records, your fishing, the
// streak and a battle in progress. Plain JSON in localStorage, under one key each.
import type { Answer } from './battle/engine.ts';
import { newAngler, type Angler, type Grew } from './battle/fishing.ts';
import { DEX, type Mon } from './battle/mon.ts';
import { MOVES } from './data/moves.ts';
import { SPOT_BY, TACKLE_BY } from './data/tackle.ts';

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

/** Per fish: battles used in, times beaten, times caught and the biggest of those. */
export interface Rec { used: number; beat: number; caught?: number; m?: number; kg?: number }
export const records = load<Record<string, Rec>>('records', {});
export const totals = load('totals', { won: 0, lost: 0, best: 0 });
export function saveRecords(): void { store('records', records); store('totals', totals); }
export function record(id: string, k: 'used' | 'beat'): void { (records[id] ??= { used: 0, beat: 0 })[k]++; }
/** Note a catch. Says whether it is the first of its kind, or the biggest so far. */
export function recordCatch(id: string, m: number, kg: number): 'new' | 'best' | '' {
  const r = (records[id] ??= { used: 0, beat: 0 }), first = !r.caught, best = m > (r.m ?? 0);
  r.caught = (r.caught ?? 0) + 1;
  if (best) { r.m = m; r.kg = kg; }
  saveRecords();
  return first ? 'new' : best ? 'best' : '';
}

/** A battle can be rebuilt by replaying its choices, so closing the app never loses one. */
export interface BattleSave { mode: 'quick' | 'streak' | 'rival'; teams: [Mon[], Mon[]]; seed: number; level: number; arena: string; foe: string; log: Answer[]; /** fishing spot, for a rival */ spot?: string }
/** An update may drop or rename a fish or move; a save that mentions one is let go rather than crashing. */
const known = (team: Mon[]): boolean => team.length > 0 && team.every((m) => DEX[m.sp] && m.moves.every((v) => MOVES[v.id]));
export function loadBattle(): BattleSave | null { const b = load<BattleSave | null>('battle', null); return b && b.teams.every(known) ? b : null; }
export const saveBattle = (b: BattleSave | null): void => store('battle', b);

export interface Streak { team: Mon[]; wins: number; seed: number; /** a trade is on offer before the next battle */ picks: number; done?: boolean;
  /** fish that gained levels last battle and may still have a new move coming */
  grew?: Grew[] }
export function loadStreak(): Streak | null { const s = load<Streak | null>('streak', null); return s && known(s.team) ? s : null; }
export const saveStreak = (s: Streak | null): void => store('streak', s);

/** Fishing progress. Fish or tackle that no longer exist are left out. */
export function loadAngler(): Angler {
  const a = load<Angler>('angler', newAngler()), ok = (m: Mon) => known([m]);
  a.team = a.team.filter(ok); a.tank = a.tank.filter(ok); a.tackle = a.tackle.filter((t) => TACKLE_BY[t]);
  if (!SPOT_BY[a.spot]) a.spot = 'pond';
  if (!a.tackle.includes(a.bait)) a.bait = a.tackle[0];
  return a;
}
export const saveAngler = (a: Angler | null): void => store('angler', a);
