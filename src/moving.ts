// One save on its way to another phone. The old phone puts it in a mailbox on the
// internet under a code word; typing the same word on the new phone puts it in the
// first save there. Nothing on either phone is ever lost. docs/CODES.md says how the
// mailbox is set up and who may do what with it.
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

// ---- the mailbox: one page of text for each code word, in a Firestore of the owner's ----
/** Which project it is in. As long as this is empty, nobody sees anything of it in the game. */
export const mailbox = { project: '' };
const page = (code: string): string => `https://firestore.googleapis.com/v1/projects/${mailbox.project}/databases/(default)/documents/saves/${code}`;
/** The key a word was first used with. Whoever has it may put a newer save under that word; everybody else has to pick another one. */
const KEYS = 'fishmon.codes.v1';
const keys = (): Record<string, string> => { try { const l: unknown = JSON.parse(localStorage.getItem(KEYS) ?? '{}'); return isBox(l) ? l as Record<string, string> : {}; } catch { return {}; } };
function keep(code: string, key: string): void { try { localStorage.setItem(KEYS, JSON.stringify({ ...keys(), [code]: key })); } catch { /* storage blocked: the next time takes a new word */ } }

/** `none`: nothing is there. `shut`: the mailbox does not work. */
export type Trouble = 'none' | 'taken' | 'offline' | 'shut';
/** Looks up what is under a code word. */
export async function fetchCode(code: string): Promise<{ p: Parcel; key: string } | Trouble> {
  let r: Response; try { r = await fetch(page(code), { cache: 'no-store' }); } catch { return 'offline'; }
  if (r.status === 404) return 'none'; if (!r.ok) return 'shut';
  try { const { fields: f } = await r.json() as { fields: Record<string, { stringValue: string }> }, p = unwrap(f.save.stringValue); return p ? { p, key: f.key.stringValue } : 'none'; } catch { return 'none'; }
}
/** Puts a save under a code word, over an older one if that came from here. */
export async function sendCode(code: string, n: number): Promise<'sent' | Trouble> {
  const key = keys()[code] ?? [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
  let r: Response; try { r = await fetch(page(code), { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fields: { save: { stringValue: wrapUp(n) }, key: { stringValue: key } } }) }); } catch { return 'offline'; }
  if (r.ok) { keep(code, key); return 'sent'; }
  const there = await fetchCode(code); return typeof there === 'object' ? 'taken' : there === 'offline' ? 'offline' : 'shut'; // it says no for a word of somebody else's
}
/** What came along moves in, and this phone may use the word from now on. */
export function settleIn(code: string, l: { p: Parcel; key: string }): boolean { if (!moveIn(l.p)) return false; keep(code, l.key); return true; }
