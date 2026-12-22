// What you carry: bait, hooks, chum and coins. Where bait comes from (the
// waterside, the shop, old fish), and what a fish is worth. No drawing here.
import { FISH } from '../data/dex.ts';
import type { Species } from '../data/species.ts';
import { GATHER, GOODS, SPOTS, TACKLE_BY, type Time } from '../data/tackle.ts';
import { count, isOpen, rarity, timeAt, waysOf, type Angler, type Caught } from './fishing.ts';
import { DEX } from './mon.ts';
import { Rng } from './rng.ts';

export const START_COINS = 60;
/** How many of a lure you get when you first get it. */
export const NEW_LURES = 3;
/** A new bag, or an old save that never had one: enough of everything to try it out. */
export function pack(a: Angler): void {
  a.coins ??= START_COINS;
  a.stock ??= { weedless: 5, circle: 5, wire: 3, ...Object.fromEntries(a.tackle.filter((t) => t !== 'worm' && TACKLE_BY[t].kind === 'BAIT').map((t) => [t, 12])) };
  for (const t of a.tackle) if (TACKLE_BY[t].kind === 'LURE') a.stock[t] ??= NEW_LURES; // new ones, and saves from when lures never got lost
}
export function add(a: Angler, id: string, n: number): void { pack(a); a.stock![id] = Math.min(99, (a.stock![id] ?? 0) + n); }
export const today = (a: Angler): number => Math.floor(a.clock / 1440);

// ---- the shop ----
/** On the shelf: hooks and chum always, bait and lures once you have been given some. */
export const goods = (a: Angler): typeof GOODS => GOODS.filter((g) => !TACKLE_BY[g.id] || a.tackle.includes(g.id));
export function buy(a: Angler, id: string): boolean {
  const g = GOODS.find((x) => x.id === id);
  if (!g || (a.coins ?? 0) < g.price || count(a, id) >= 99) return false;
  a.coins! -= g.price; add(a, id, g.n); return true;
}
/** The shop has a wish every day: a kind that lives in water you can reach. It pays three times as much for it. */
export function wanted(a: Angler): Species {
  const rng = new Rng(40507 + today(a) * 7919), open = SPOTS.filter((s) => isOpen(a, s.id)).slice(-4).map((s) => s.id);
  return rng.pick(FISH.filter((f) => rarity(f) <= 2 && !friend(f) && waysOf(f).at.some((s) => open.includes(s))));
}
/** Fish met with the dive mask, and ones kept as pets, are friends: never sold, never bait. */
export const friend = (s: Species): boolean => waysOf(s).bait[0] === 'dive';
/** What the shop pays: rare kinds and big ones are worth more. */
export function price(a: Angler, c: Caught): number { const s = DEX[c.sp], r = rarity(s); return friend(s) ? 0 : Math.max(1, Math.round((1 + r * r * 1.8) * (0.4 + (c.m / s.m) * 1.2))) * (wanted(a).id === s.id ? 3 : 1); }

// ---- old fish ----
/** What an old fish turns into: a tiny one is a live minnow, most are cut bait, and a really big one fills a chum bucket too. */
export function asBait(c: Caught): { id: string; n: number }[] {
  const s = DEX[c.sp];
  if (friend(s)) return [];
  if (c.m < 0.16) return [{ id: 'minnow', n: 1 }];
  const cut = { id: 'cut', n: Math.max(2, Math.min(12, Math.round(2 + c.kg * 1.6))) };
  return c.kg >= 5 ? [cut, { id: 'chum', n: c.kg >= 60 ? 2 : 1 }] : [cut];
}
/** Throw a bucket of chum. It works for three hours on the clock. */
export function chum(a: Angler): boolean { if (count(a, 'chum') < 1) return false; a.stock!.chum--; a.chum = { spot: a.spot, until: a.clock + 180 }; return true; }

// ---- gathering ----
/** What can be collected here now, and whether that was already done this time of day. */
export function toGather(a: Angler, time: Time = timeAt(a.clock)): { id: string; done: boolean } | null {
  const id = GATHER[a.spot]?.[time]; // the small hours still belong to the night before
  return id ? { id, done: a.picked?.[a.spot] === `${Math.floor((a.clock - 300) / 1440)}-${time}` } : null;
}
export function gathered(a: Angler, n: number): void { const g = toGather(a); if (!g) return; (a.picked ??= {})[a.spot] = `${Math.floor((a.clock - 300) / 1440)}-${timeAt(a.clock)}`; add(a, g.id, n); a.clock += 30; }

/** Small things that hop, dart or scuttle, and a few seconds to grab them. Positions run from 0 to 1. */
export interface Critter { x: number; y: number; vx: number; vy: number; rest: number; got: number; ph: number }
/** seconds, how far they jump, how long they sit, how close a tap must be */
const HABITS: Record<string, { jump: number; sit: number; n: number }> = { cricket: { jump: 0.75, sit: 0.85, n: 7 }, corn: { jump: 0, sit: 9, n: 9 }, minnow: { jump: 0.55, sit: 0.35, n: 8 }, shrimp: { jump: 0.6, sit: 0.7, n: 8 }, squid: { jump: 0.5, sit: 0.5, n: 6 }, crab: { jump: 0.4, sit: 0.5, n: 7 } };
export class Hunt {
  readonly id: string;
  time = 9;
  caught = 0;
  critters: Critter[];
  private rng: Rng;
  constructor(id: string, rng: Rng) { this.id = id; this.rng = rng; this.critters = Array.from({ length: HABITS[id].n }, (_, i) => ({ x: id === 'corn' ? 0.2 + ((i * 0.37 + rng.next() * 0.1) % 0.6) : 0.1 + ((i * 0.37 + rng.next() * 0.15) % 0.8), y: 0.12 + ((i * 0.23 + rng.next() * 0.2) % 0.76), vx: 0, vy: 0, rest: rng.next() * HABITS[id].sit, got: 0, ph: rng.next() * 6 })); }
  /** Bait in the bag for what was caught. */
  get worth(): number { return this.caught * 2; }
  get over(): boolean { return this.time <= 0 || this.critters.every((c) => c.got); }
  step(dt: number): void {
    const { rng } = this, h = HABITS[this.id];
    this.time = Math.max(0, this.time - dt);
    for (const c of this.critters) {
      if (c.got) { c.got += dt; continue; }
      if (c.rest > 0) { c.rest -= dt; if (c.rest <= 0 && h.jump) { const a = rng.next() * 6.283; c.vx = Math.cos(a) * h.jump; c.vy = Math.sin(a) * h.jump * (this.id === 'crab' ? 0.2 : 0.7); c.ph = 0.35 + rng.next() * 0.2; } continue; }
      c.x += c.vx * dt; c.y += c.vy * dt; c.ph -= dt;
      if (c.x < 0.06 || c.x > 0.94) { c.vx = -c.vx; c.x = Math.max(0.06, Math.min(0.94, c.x)); }
      if (c.y < 0.1 || c.y > 0.92) { c.vy = -c.vy; c.y = Math.max(0.1, Math.min(0.92, c.y)); }
      if (c.ph <= 0) { c.vx = c.vy = 0; c.rest = h.sit * (0.5 + rng.next()); }
    }
  }
  /** A tap at this place, with the size of the field in pixels. True if it caught something. */
  tap(x: number, y: number, w: number, h: number): boolean {
    const near = this.critters.filter((c) => !c.got).map((c) => ({ c, d: Math.hypot((c.x - x) * w, (c.y - y) * h) })).sort((a, b) => a.d - b.d)[0];
    if (!near || near.d > 20) return false;
    near.c.got = 0.01; this.caught++; return true;
  }
}
