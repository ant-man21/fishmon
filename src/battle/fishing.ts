// Rules of fishing: what bites where, on what and when; the fight on the line;
// what you caught; and the rival at every spot. No drawing here.
import { FISH } from '../data/dex.ts';
import type { Species, Water } from '../data/species.ts';
import { FIRST_TACKLE, SPOTS, SPOT_BY, TACKLE, TACKLE_BY, TIMES, type Size, type Spot, type Time } from '../data/tackle.ts';
import type { Walk } from '../data/world.ts';
import { DEX, bst, type Mon } from './mon.ts';
import { Rng } from './rng.ts';
import { randomMon } from './teams.ts';

/** A fish you caught: a battler with a size and a place it came from. */
export interface Caught extends Mon { m: number; kg: number; at: string }
export interface Grew { i: number; from: number; skip?: string[] }
/** Everything about one player's fishing. Saved as it is. */
export interface Angler {
  /** minutes since midnight of the first day */
  clock: number;
  spot: string;
  bait: string;
  /** of the lure; left out it is medium */
  size?: Size;
  tackle: string[];
  /** rivals beaten, by spot, and how often */
  beat: Record<string, number>;
  team: Caught[];
  /** fish at home */
  tank: Caught[];
  grew?: Grew[];
  /** where you stand on the map */
  walk?: Walk;
}
export const newAngler = (): Angler => ({ clock: 6 * 60, spot: 'pond', bait: 'worm', tackle: [...FIRST_TACKLE], beat: {}, team: [], tank: [] });
export const TANK = 200;

// ---- time ----
const STARTS: Record<Time, number> = { dawn: 5 * 60, day: 8 * 60, dusk: 17 * 60, night: 20 * 60 };
export const CAST_MINUTES = 30;
export function timeAt(clock: number): Time {
  const m = clock % 1440;
  return m >= STARTS.night || m < STARTS.dawn ? 'night' : m >= STARTS.dusk ? 'dusk' : m >= STARTS.day ? 'day' : 'dawn';
}
export const clockText = (clock: number): string => `${String(Math.floor((clock % 1440) / 60)).padStart(2, '0')}:${String(clock % 60).padStart(2, '0')}`;
/** The clock after resting until a time of day next begins. */
export function waitFor(clock: number, t: Time): number { const d = STARTS[t] - (clock % 1440); return clock + (d > 0 ? d : d + 1440); }

// ---- who lives where ----
const list = (s: string | undefined): string[] => (s ? s.trim().split(/\s+/) : []);
export interface Ways { at: string[]; bait: string[]; time: Time[] }
const ways = new Map<string, Ways>();
export function waysOf(s: Species): Ways {
  let w = ways.get(s.id);
  if (!w) ways.set(s.id, (w = { at: list(s.hook.at), bait: list(s.hook.bait), time: s.hook.time ? (list(s.hook.time) as Time[]) : TIMES }));
  return w;
}
/** The spot that stands for each kind of water. Battles saved before they were fought at a spot name the water. */
export const SPOT_OF: Record<Water, string> = { POND: 'pond', RIVER: 'creek', LAKE: 'lake', REEF: 'reef', COAST: 'kelp', OCEAN: 'blue', DEEP: 'deep', POLAR: 'ice' };
/** The spot where a fish is most at home. */
export function home(s: Species): string { const at = waysOf(s).at, usual = SPOT_OF[s.water]; return at.includes(usual) ? usual : at[0] ?? usual; }
export const here = (spot: string): Species[] => FISH.filter((f) => waysOf(f).at.includes(spot));
/** 1 common, 2 uncommon, 3 rare, 4 trophy */
export const rarity = (s: Species): 1 | 2 | 3 | 4 => s.hook.rare ?? (bst(s) <= 335 ? 1 : bst(s) <= 400 ? 2 : bst(s) <= 485 ? 3 : 4);
export const RARITY = ['', 'COMMON', 'UNCOMMON', 'RARE', 'TROPHY'];
const COUNT = [0, 10, 6, 3, 1.4];

/** How keen a fish is: 0 will not touch it, 1 its favourite at the right time. */
export function keen(s: Species, bait: string, time: Time): number {
  const w = waysOf(s), i = w.bait.indexOf(bait);
  return i < 0 ? 0 : (i === 0 ? 1 : 0.6) * (w.time.includes(time) ? 1 : 0.12);
}
/** Only lures come in sizes. */
export const sizeOf = (a: Angler): Size => (TACKLE_BY[a.bait].action ? a.size ?? 1 : 1);
/** By rarity, how much a small and a large lure changes the interest of a fish. */
const SMALL = [0, 1.3, 1, 0.6, 0.35], LARGE = [0, 0.3, 0.55, 0.9, 1.15];
/** A fish cannot swallow a lure as long as itself, and a big one hardly looks at a crumb. */
export function fits(s: Species, size: Size): number { return size === 0 ? SMALL[rarity(s)] : size === 2 ? (s.m < 0.35 ? 0 : LARGE[rarity(s)] * Math.min(1, s.m / 0.9)) : 1; }
/** The chance of a bite on this cast, and each fish's share of it. */
export function odds(spot: string, bait: string, time: Time, size: Size = 1): { bite: number; fish: [Species, number][] } {
  const all = here(spot), fish = all.map((s): [Species, number] => [s, COUNT[rarity(s)] * keen(s, bait, time) * fits(s, size)]).filter((x) => x[1] > 0);
  const sum = fish.reduce((n, x) => n + x[1], 0), total = all.reduce((n, s) => n + COUNT[rarity(s)], 0);
  return { bite: sum / (sum + total * [0.06, 0.1, 0.14][size]), fish: fish.map(([s, n]) => [s, n / (sum || 1)]) };
}
export function cast(spot: string, bait: string, time: Time, rng: Rng, size: Size = 1): Species | null {
  const o = odds(spot, bait, time, size);
  if (rng.next() >= o.bite) return null;
  let r = rng.next();
  for (const [s, p] of o.fish) if ((r -= p) <= 0) return s;
  return o.fish.at(-1)?.[0] ?? null;
}
/** The tackle you own that works best here and now. */
export function bestBait(a: Angler, time = timeAt(a.clock)): string {
  return a.tackle.map((t) => [t, odds(a.spot, t, time).bite] as const).reduce((x, y) => (y[1] > x[1] ? y : x))[0];
}
/** What to say when nothing took the bait. */
export function advice(a: Angler): string {
  const time = timeAt(a.clock), name = TACKLE_BY[a.bait].name, best = bestBait(a), fish = here(a.spot).filter((s) => waysOf(s).bait.includes(a.bait));
  if (!fish.length) return `Nothing here wants the ${name}. Try the ${TACKLE_BY[best].name}.`;
  if (sizeOf(a) === 2 && !fish.some((s) => fits(s, 2))) return `Nothing here can swallow a ${name} that big. Try a smaller one.`;
  if (!fish.some((s) => waysOf(s).time.includes(time))) return `Wrong time for the ${name}. Try the ${TACKLE_BY[best].name}, or wait for ${waysOf(fish[0]).time[0]}.`;
  if (best === a.bait && sizeOf(a) === 2) return 'Not even a nibble. Big lures take patience, a smaller one gets more bites.';
  return best !== a.bait ? `Not even a nibble. The ${TACKLE_BY[best].name} might do better.` : 'Not even a nibble. Try again!';
}

// ---- the catch ----
/** `skill` is how well the lure was worked, 0 to 1: a lively lure draws bigger fish, and so does a large one. */
export function land(s: Species, spot: Spot, rng: Rng, skill = 0, size: Size = 1): Caught {
  const low = [0.24, 0.3, 0.42][size], k = low + ([0.84, 0.92, 0.96][size] - low) * rng.next() ** (1.7 - 0.8 * skill), lv = Math.max(2, spot.lv + Math.round((k - 0.45) * 7)); // share of the record length: most are middling, a few are giants
  const m = randomMon(s, lv, rng, { extras: false }), round = (v: number) => +v.toPrecision(v < 10 ? 2 : 3);
  if (!rng.pct(spot.lv < 12 ? 15 : 40)) m.item = null;
  return { ...m, m: round(s.m * k), kg: round(s.kg * k ** 3), at: spot.id };
}
/** How hard it fights, 0 to 1. */
export const power = (s: Species, c: { m: number }): number => Math.max(0, Math.min(1, ((bst(s) - 280) / 300) * 0.75 + (c.m / s.m) * 0.25));

/** The fight: hold to reel in, let go when it runs. Too tight snaps the line; too loose and it spits the hook. */
export class Fight {
  tension = 0.35;
  /** how far out it is: 1 to start with, 0 is landed */
  line = 1;
  running = false;
  private slack = 0;
  private left: number;
  private p: number;
  private rng: Rng;
  constructor(p: number, rng: Rng, line = 1) { this.p = p; this.rng = rng; this.line = line; this.left = 0.7 + rng.next() * 0.8; }
  step(dt: number, hold: boolean): 'on' | 'in' | 'snap' | 'slack' {
    const { p, rng } = this;
    if ((this.left -= dt) <= 0) {
      this.running = !this.running;
      this.left = this.running ? 0.55 + p * 0.5 + rng.next() * 0.5 : 1.3 - p * 0.3 + rng.next() * 1.2;
    }
    if (hold) { this.tension += dt * (this.running ? 0.65 + p * 0.55 : 0.12 + p * 0.1); this.line -= dt * (this.running ? 0.03 : 0.36 - p * 0.22); }
    else { this.tension -= dt * (this.running ? 0.45 : 0.7); this.line += dt * (this.running ? 0.05 + p * 0.07 : 0.01); }
    this.line = Math.min(1, this.line);
    this.tension = Math.max(0, this.tension);
    this.slack = this.tension > 0 ? 0 : this.slack + dt;
    return this.line <= 0 ? 'in' : this.tension >= 1 ? 'snap' : this.slack > 2.2 ? 'slack' : 'on';
  }
}

// ---- rivals ----
export const order = (spot: string): number => SPOTS.findIndex((s) => s.id === spot);
export const isOpen = (a: Angler, spot: string): boolean => { const i = order(spot); return i === 0 || !!SPOTS[i].walk || !!a.beat[SPOTS[i - 1].id]; };
/** The rival's own team, lead first and ace last. Beaten rivals come back with higher levels. */
export function rivalTeam(a: Angler, spot: string): { team: Mon[]; level: number } {
  const s = SPOT_BY[spot], i = order(spot), won = a.beat[spot] ?? 0, rng = new Rng(977 + i * 7919 + won * 104729), ids = list(s.team);
  const avg = a.team.length ? Math.round(a.team.reduce((t, m) => t + m.lv, 0) / a.team.length) : 0, lv = won ? Math.max(s.lv + 1, Math.min(avg, s.lv + 20)) : s.lv - (i === 0 ? 1 : i > 8 ? 3 : 0); // the first and the last few are tough enough by their fish
  return { team: ids.map((id, k) => randomMon(DEX[id], lv + (k === ids.length - 1 ? 2 : 0), rng, { extras: i >= 7, items: i >= 3 })), level: i < 3 ? 0 : i < 9 ? 1 : 2 };
}
/** The tackle a player should have by now: an update may add some to a spot already won. */
export const owned = (a: Angler): string[] => { const got = new Set([...a.tackle, ...FIRST_TACKLE, ...SPOTS.flatMap((s) => (a.beat[s.id] ? s.gift : []))]); return TACKLE.map((t) => t.id).filter((t) => got.has(t)); };
/** Beating a rival opens the next spot. Returns the new tackle and the new spot, if any. */
export function beatRival(a: Angler, spot: string): { gift: string[]; next: Spot | null } {
  const first = !a.beat[spot], s = SPOT_BY[spot], after = SPOTS[order(spot) + 1], next = after && !isOpen(a, after.id) ? after : null, gift = first ? s.gift.filter((g) => !a.tackle.includes(g)) : [];
  a.beat[spot] = (a.beat[spot] ?? 0) + 1;
  a.tackle = TACKLE.map((t) => t.id).filter((t) => a.tackle.includes(t) || gift.includes(t));
  return { gift, next };
}

/** Which fish grew in a battle, and from what level. */
export function grown(before: Mon[], after: Mon[]): Grew[] {
  return after.flatMap((m, i) => { const old = before.find((x) => x.sp === m.sp && x.iv.join() === m.iv.join()); return old && m.lv > old.lv ? [{ i, from: old.lv }] : []; });
}
export const sizeText = (m: number): string => (m < 1 ? `${+(m * 100).toPrecision(2)} CM` : `${m} M`);
export const weightText = (kg: number): string => (kg < 1 ? `${+(kg * 1000).toPrecision(2)} G` : `${kg.toLocaleString('en')} KG`);
