// Everything kept on the phone: settings, Fishdex records, your fishing, the
// streak and a battle in progress. Plain JSON in localStorage, under one key each.
import type { Answer } from './battle/engine.ts';
import type { Stake } from './battle/anglers.ts';
import { pack } from './battle/bag.ts';
import { count, instead, newAngler, owned, units, type Angler, type Grew } from './battle/fishing.ts';
import { DEX, restore, type Mon } from './battle/mon.ts';
import { ABILITIES } from './data/abilities.ts';
import { ITEMS } from './data/items.ts';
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

/** Weights in pounds where people use them, unless the options say otherwise. */
const pounds = (): boolean => /-(US|LR|MM)$/.test(globalThis.navigator?.language ?? '');
export const settings = load('settings', { sound: true, music: true, speed: 1, hints: true, size: 3, level: 1, lb: pounds() });
units.lb = settings.lb;
export const saveSettings = (): void => { units.lb = settings.lb; store('settings', settings); };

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
export interface BattleSave { mode: 'quick' | 'streak' | 'rival' | 'angler' | 'legend'; /** borrowed fish, against a legend: they learn nothing */ loan?: boolean; teams: [Mon[], Mon[]]; seed: number; level: number; arena: string; foe: string; /** how the foe battles: an id in styles.ts */ style?: string; log: Answer[]; /** fishing spot, for a rival or an angler */ spot?: string; /** what an angler pays */ stake?: Stake; rules?: string }
/** An update may drop or rename a fish or move; a save that mentions one is let go rather than crashing. */
const known = (team: Mon[]): boolean => team.length > 0 && team.every((m) => DEX[m.sp] && m.moves.every((v) => MOVES[v.id]));
/** Changes whenever an update changes what fish, moves, abilities or items do. */
export const RULES = ((): string => {
  const text = JSON.stringify([Object.values(DEX).map((f) => [f.id, f.types, f.base]), MOVES, ABILITIES, ITEMS]);
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
})();
/** Replaying old choices under new rules would give a different battle, so one from before such an update is dropped. */
export function loadBattle(): BattleSave | null { const b = load<BattleSave | null>('battle', null); return b && b.rules === RULES && b.teams.every(known) ? b : null; }
export const saveBattle = (b: BattleSave | null): void => store('battle', b && { ...b, rules: RULES });
/** Fish rest between battles, so a saved team starts at full health, also when an update changed its stats. */
const rested = <T extends Mon>(team: T[]): T[] => { team.forEach(restore); return team; };

export interface Streak { team: Mon[]; wins: number; seed: number; /** a trade is on offer before the next battle */ picks: number; done?: boolean;
  /** fish that gained levels last battle and may still have a new move coming */
  grew?: Grew[] }
export function loadStreak(): Streak | null { const s = load<Streak | null>('streak', null); if (!s || !known(s.team)) return null; rested(s.team); return s; }
export const saveStreak = (s: Streak | null): void => store('streak', s);

/** Fishing progress. Fish or tackle that no longer exist are left out. */
export function loadAngler(): Angler {
  const a = load<Angler>('angler', newAngler()), ok = (m: Mon) => known([m]);
  a.team = rested(a.team.filter(ok)); a.tank = rested(a.tank.filter(ok)); a.tackle = owned(a);
  if (!SPOT_BY[a.spot]) a.spot = 'pond';
  pack(a);
  if (!TACKLE_BY[a.bait] || count(a, a.bait) < 1) instead(a);
  return a;
}
export const saveAngler = (a: Angler | null): void => store('angler', a);
