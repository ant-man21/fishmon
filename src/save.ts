// Everything kept on the phone: settings, and three saves side by side, each with
// its Fishdex records, fishing, streak and battle in progress. Plain JSON in
// localStorage, under one key each.
import type { Answer } from './battle/engine.ts';
import type { Stake } from './battle/anglers.ts';
import { pack } from './battle/bag.ts';
import { count, instead, newAngler, owned, units, type Angler, type Grew } from './battle/fishing.ts';
import { DEX, regrow, restore, type Mon } from './battle/mon.ts';
import { ABILITIES } from './data/abilities.ts';
import { ITEMS } from './data/items.ts';
import { MOVES } from './data/moves.ts';
import { SPOTS, SPOT_BY, TACKLE_BY } from './data/tackle.ts';

export const SLOTS = [1, 2, 3];
/** What each save has of its own. The first one goes by the names from when there was only one, so nothing had to move. */
export const OWN = ['records', 'totals', 'battle', 'streak', 'angler'];
let slot = 1;
export const keyOf = (key: string, n: number): string => `fishmon.${n > 1 && OWN.includes(key) ? `${n}.` : ''}${key}.v1`;
function load<T>(key: string, fallback: T, n = slot): T {
  try {
    const s = localStorage.getItem(keyOf(key, n));
    if (!s) return fallback;
    const v = JSON.parse(s);
    return fallback && typeof fallback === 'object' && !Array.isArray(fallback) ? { ...fallback, ...v } : v;
  } catch { return fallback; }
}
function store(key: string, v: unknown, n = slot): void {
  try { if (v === null) localStorage.removeItem(keyOf(key, n)); else localStorage.setItem(keyOf(key, n), JSON.stringify(v)); } catch { /* storage full or blocked: play on */ }
}

/** Weights in pounds where people use them, unless the options say otherwise. */
const pounds = (): boolean => /-(US|LR|MM)$/.test(globalThis.navigator?.language ?? '');
/** The same for every save, with the one that was played last. */
export const settings = load('settings', { sound: true, music: true, speed: 1, hints: true, size: 3, level: 1, lb: pounds(), slot: 1 });
units.lb = settings.lb;
export const saveSettings = (): void => { units.lb = settings.lb; store('settings', settings); };
if (SLOTS.includes(settings.slot)) slot = settings.slot;

/** Per fish: battles used in, times beaten, times caught and the biggest of those. */
export interface Rec { used: number; beat: number; caught?: number; m?: number; kg?: number }
export const records = load<Record<string, Rec>>('records', {});
const none = () => ({ won: 0, lost: 0, best: 0 });
export const totals = load('totals', none());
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
export interface BattleSave { mode: 'quick' | 'streak' | 'rival' | 'angler' | 'legend' | 'secret'; teams: [Mon[], Mon[]]; seed: number; level: number; arena: string; foe: string; /** how the foe battles: an id in styles.ts */ style?: string; log: Answer[]; /** fishing spot, for a rival or an angler */ spot?: string; /** what an angler pays */ stake?: Stake; rules?: string }
/** An update may drop or rename a fish or move; a save that mentions one is let go rather than crashing. */
const known = (team: Mon[]): boolean => team.length > 0 && team.every((m) => DEX[m.sp] && m.moves.every((v) => MOVES[v.id]));
/** Changes whenever an update changes what fish, moves, abilities or items do. */
export const RULES = ((): string => {
  const text = JSON.stringify(['a big one is stronger', 'xp fades when you are ahead', Object.values(DEX).map((f) => [f.id, f.types, f.base, f.giant]), MOVES, ABILITIES, ITEMS, SPOTS.map((s) => [s.id, s.climate])]);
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
export function loadAngler(n = slot): Angler {
  const a = load<Angler>('angler', { ...newAngler(), known: undefined }, n), ok = (m: Mon) => known([m]); // the waters it knows are left open, so that pack can tell who has walked the old road
  a.team = a.team.filter(ok); a.tank = a.tank.filter(ok); [...a.team, ...a.tank].forEach(regrow); rested(a.team); rested(a.tank); a.tackle = owned(a);
  if (!SPOT_BY[a.spot]) a.spot = 'pond';
  pack(a);
  if (!a.log) { const r = n === slot ? records : load<Record<string, Rec>>('records', {}, n); a.log = Object.fromEntries(Object.keys(r).filter((id) => DEX[id] && r[id].caught).map((id) => [id, { old: true }])); } // from before there was a logbook
  if (!TACKLE_BY[a.bait] || count(a, a.bait) < 1) instead(a);
  return a;
}
export const saveAngler = (a: Angler | null): void => store('angler', a);

// ---- the three saves ----
export const slotNow = (): number => slot;
/** Has anything been played in this save? */
export function begun(n: number): boolean { try { return OWN.some((k) => localStorage.getItem(keyOf(k, n)) !== null); } catch { return false; } }
/** Play on in another save. */
export function useSlot(n: number): void {
  slot = settings.slot = n; saveSettings();
  for (const k of Object.keys(records)) delete records[k];
  Object.assign(records, load('records', {})); Object.assign(totals, load('totals', none()));
}
/** Empties a save for good. */
export function erase(n: number): void { for (const k of OWN) store(k, null, n); if (n === slot) useSlot(n); }
/** What is in a save, without opening it. */
export function peek(n: number): { a: Angler; caught: number } {
  const r = n === slot ? records : load<Record<string, Rec>>('records', {}, n);
  return { a: loadAngler(n), caught: Object.keys(r).filter((id) => DEX[id] && r[id].caught).length };
}
