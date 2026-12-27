// One save on its way to another phone. The old phone sends it as a small file to
// whoever runs the game, who puts it on the game's own site under a code word
// (scripts/parcel.ts). Typing that word on the new phone puts it in the first save
// there. Nothing on either phone is ever lost.
import { newAngler, type Angler } from './battle/fishing.ts';
import { DEX } from './battle/mon.ts';
import { OWN, SLOTS, begun, keyOf, slotNow, useSlot, type Rec } from './save.ts';

type Box = Record<string, unknown>;
const isBox = (v: unknown): v is Box => !!v && typeof v === 'object' && !Array.isArray(v);
/** What a wrapped save holds, for a look before it goes anywhere. `own` has the text of each key, as it lay on the old phone. */
export interface Parcel { own: Record<string, string>; day: number; caught: number; fish: number; coins: number; team: string[] }

/** Everything of one save, as text to send. */
export function wrapUp(n: number): string {
  const save: Box = {};
  for (const k of OWN) { const t = localStorage.getItem(keyOf(k, n)); if (t) save[k] = JSON.parse(t); }
  return JSON.stringify({ game: 'fishmon', v: 1, save });
}
/** Reads such a text. Null if it is something else, or if a part of it is missing or broken. */
export function unwrap(text: string): Parcel | null {
  let p: unknown; try { p = JSON.parse(text.trim()); } catch { return null; }
  if (!isBox(p) || p.game !== 'fishmon' || p.v !== 1 || !isBox(p.save)) return null;
  if (!OWN.some((k) => isBox((p.save as Box)[k]))) return null;
  const { angler: a = newAngler(), records: r = {} } = p.save as { angler?: unknown; records?: unknown }, num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  const mon = (m: unknown): boolean => isBox(m) && typeof m.sp === 'string' && num(m.lv) && Array.isArray(m.iv) && Array.isArray(m.moves) && m.moves.every((v) => isBox(v) && typeof v.id === 'string');
  if (!isBox(a) || !isBox(r) || !num(a.clock) || !isBox(a.beat) || !Array.isArray(a.team) || !Array.isArray(a.tank) || a.team.length > 6 || ![...a.team, ...a.tank].every(mon) || !Object.values(r).every(isBox)) return null;
  const own: Record<string, string> = {}, w = a as unknown as Angler, rec = r as unknown as Record<string, Rec>;
  for (const k of OWN) if (isBox(p.save[k])) own[k] = JSON.stringify(p.save[k]);
  return { own, day: Math.floor(w.clock / 1440) + 1, caught: Object.keys(rec).filter((id) => DEX[id] && rec[id].caught).length, fish: w.team.length + w.tank.length, coins: num(w.coins) ? w.coins : 0, team: w.team.map((m) => m.sp).filter((id) => DEX[id]) };
}

/** Which save takes over what is in save `n` now: `n` itself when it is empty, 0 when all of them are in use. */
export const roomFor = (n = 1): number => (begun(n) ? SLOTS.find((m) => m !== n && !begun(m)) ?? 0 : n);
/** Puts a parcel in save `n`. What was there moves to an empty save first; without one, or if the phone has no room, nothing changes and this says no. */
export function moveIn(p: Parcel, n = 1): boolean {
  const to = roomFor(n); if (!to) return false;
  const was = OWN.map((k) => localStorage.getItem(keyOf(k, n)));
  const put = (m: number, l: (string | null | undefined)[]): boolean => { try { OWN.forEach((k, i) => { const v = l[i]; if (v) localStorage.setItem(keyOf(k, m), v); else localStorage.removeItem(keyOf(k, m)); }); } catch { return false; } return OWN.every((k, i) => (localStorage.getItem(keyOf(k, m)) ?? null) === (l[i] || null)); };
  const good = (to === n || put(to, was)) && put(n, OWN.map((k) => p.own[k]));
  if (!good) { put(n, OWN.map(() => null)); put(n, was); if (to !== n) put(to, OWN.map(() => null)); }
  if (good) useSlot(n); else useSlot(slotNow());
  return good;
}

/** Looks up what is under a code word on the game's site. `none`: nothing, or nothing whole. */
export async function fetchCode(code: string): Promise<Parcel | 'none' | 'offline'> {
  try {
    const r = await fetch(`./codes/${code.toLowerCase()}.txt?v=${Date.now()}`, { cache: 'no-store' }); // ?v= goes past the offline copy (sw.js)
    return r.ok ? unwrap(await r.text()) ?? 'none' : r.status === 404 ? 'none' : 'offline';
  } catch { return 'offline'; }
}
