// Rules of fishing: what bites where, on what and when; the fight on the line;
// what you caught; and the rival at every spot. No drawing here.
import { FISH } from '../data/dex.ts';
import type { Species, Water } from '../data/species.ts';
import type { Weather } from '../data/moves.ts';
import { COVER, PLACES, placeOf, type Place, type Cover } from '../data/places.ts';
import { FIRST_BAG, FIRST_COINS, FIRST_TACKLE, HOOKS, RODS, SPOTS, SPOT_BY, TACKLE, TACKLE_BY, TIMES, shelfOf, type HookId, type Size, type Spot, type Time } from '../data/tackle.ts';
import { STYLES } from '../data/styles.ts';
import type { Walk } from '../data/world.ts';
import { train } from './crew.ts';
import { DEX, bst, maxHp, sizedIv, type Mon } from './mon.ts';
import { Rng } from './rng.ts';
import { randomMon } from './teams.ts';

/** A fish you caught: a battler with a size and the water it came from; since the pond also which place there, and when by the clock. `keep` is what you said about keeping it (pond.ts). */
export interface Caught extends Mon { m: number; kg: number; at: string; place?: string; on?: number; keep?: boolean; /** waiting to be sold or made into bait */ sell?: boolean; /** looked at while sorting, and left to stay */ seen?: boolean }
/** Somebody took a picture: which fish, how big, where and when. */
export interface Photo { sp: string; m: number; kg: number; spot: string; /** the look of the place */ look: string; /** on the clock; nobody knows for the ones from before there was a camera */ at?: number; dive?: boolean }
export interface Grew { i: number; from: number; skip?: string[] }
/** Everything about one player's fishing. Saved as it is. */
/** How somebody plays: with every bit of help, finding it all out alone, or with everything open and nothing that runs out. */
export type Mode = 'guided' | 'discovery' | 'open';
/** What stands in the logbook about one kind of fish (battle/log.ts): what it took, when and where, how often each, and what somebody told you. */
export interface Page { bait?: Record<string, number>; time?: Record<string, number>; /** as water/place */ at?: Record<string, number>; tip?: { who: string; spot: string; bait: string; time?: Time; place: string }; /** caught before there was a logbook: all of it is known */ old?: boolean }
export interface Angler {
  /** minutes since midnight of the first day */
  clock: number;
  spot: string;
  bait: string;
  /** of the lure; left out it is medium */
  size?: Size;
  tackle: string[];
  /** how good the rod is: 1 is the first in RODS */
  rod?: number;
  /** rivals beaten, by spot, and how often */
  beat: Record<string, number>;
  team: Caught[];
  /** fish at home */
  tank: Caught[];
  grew?: Grew[];
  /** where you stand on the map */
  walk?: Walk;
  /** where you cast, by spot; left out it is the first place there */
  place?: Record<string, string>;
  hook?: HookId;
  wire?: boolean;
  /** what gets used up: bait, special hooks, wire leaders and chum (battle/bag.ts) */
  stock?: Record<string, number>;
  coins?: number;
  /** chum in the water: where, and until when on the clock */
  chum?: { spot: string; until: number };
  /** when bait was last gathered, by spot: the day and the time of day */
  picked?: Record<string, string>;
  /** strands of weed on the hook right now */
  weed?: number;
  /** the places on the ice where you have drilled your hole */
  holes?: string[];
  /** waters that were open before the road split in two: they stay open */
  known?: string[];
  /** what always stays of every kind when you sort your fish; left out it is both */
  safe?: { big: boolean; top: boolean };
  /** anglers beaten today, as spot and number */
  duels?: { day: number; won: string[] };
  /** left out it is a guided trip */
  mode?: Mode;
  log?: Record<string, Page>;
  /** rivals beaten in open water before the way led to them: they count there and nowhere else */
  ahead?: Record<string, number>;
  /** pictures of your best catches (battle/photos.ts) */
  photos?: Photo[];
  /** legends beaten, and how often (battle/legends.ts); those beaten in open water count there and nowhere else */
  legends?: Record<string, number>; legendsAhead?: Record<string, number>;
  /** how often you beat the lobster behind the secret code (battle/pinchy.ts) */
  pinchy?: number;
  /** where you stood and what was on the line before you went to open water */
  left?: Pick<Angler, 'spot' | 'bait' | 'walk' | 'hook' | 'size'>;
}
/** Is everything open, with tackle that never runs out? Nothing of this is saved, so it ends with the mode. */
export const free = (a: Angler): boolean => a.mode === 'open';
/** Is it up to the player to find things out? */
export const alone = (a: Angler): boolean => a.mode === 'discovery';
/** Tackle you were given, or that the shop sells you. */
export const has = (a: Angler, id: string): boolean => free(a) || a.tackle.includes(id);
/** How often a rival was beaten. */
export const wins = (a: Angler, spot: string): number => (a.beat[spot] ?? 0) + (free(a) ? a.ahead?.[spot] ?? 0 : 0);
export const newAngler = (): Angler => ({ clock: 6 * 60, spot: 'pond', bait: 'worm', tackle: [...FIRST_TACKLE], beat: {}, team: [], tank: [], stock: { ...FIRST_BAG }, coins: FIRST_COINS, rod: 1, known: [] });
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
export interface Ways { at: string[]; cover: Cover[]; bait: string[]; time: Time[] }
const ways = new Map<string, Ways>();
export function waysOf(s: Species): Ways {
  let w = ways.get(s.id);
  if (!w) ways.set(s.id, (w = { at: list(s.hook.at), cover: list(s.hook.cover) as Cover[], bait: list(s.hook.bait), time: s.hook.time ? (list(s.hook.time) as Time[]) : TIMES }));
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
/** Is it scooped up or met on a dive, instead of hooked? */
export const byHand = (s: Species): boolean => TACKLE_BY[waysOf(s).bait[0]].kind === 'GEAR';
/** The rod a fish asks for. Common ones take any. A rare one needs the rod of the first water it lives in, a trophy one step more, and keeping to the deep counts like being a step rarer. */
export function needs(s: Species): number {
  const w = waysOf(s), k = rarity(s) + (w.cover[0] === 'deep' ? 1 : 0);
  return byHand(s) || k < 3 ? 1 : Math.min(RODS.length, Math.min(...w.at.map((x) => SPOT_BY[x].rod)) + (k > 3 ? 1 : 0));
}
export const rodOf = (a: Angler): number => (free(a) ? RODS.length : Math.max(1, Math.min(RODS.length, a.rod ?? 1)));

/** Small fish get to a small bait first, so a big one hardly ever finds it, unless it is just what that one was looking for. */
const SMALL_BAIT = ['worm', 'cricket', 'corn', 'shrimp'], LEFT = [0, 1, 1, 0.6, 0.4];
/** A crumb of a lure is mostly for small ones; what looks like a whole school is for those that hunt schools. */
const CRUMB = [0, 1.1, 1, 0.65, 0.4], FEAST = [0, 0.5, 0.9, 1.3, 1.5];
/** How keen a fish is: 0 will not touch it, 1 its favourite at the right time. The first lure on its list is nearly as good, and so is the first bait. */
export function keen(s: Species, bait: string, time: Time): number {
  const w = waysOf(s), i = w.bait.indexOf(bait), kind = TACKLE_BY[bait].kind;
  const { calm, many } = TACKLE_BY[bait];
  return i < 0 ? 0 : (i === 0 ? 1 : (w.bait.find((b) => TACKLE_BY[b].kind === kind) === bait ? 0.85 : 0.6) * (SMALL_BAIT.includes(bait) ? LEFT[rarity(s)] : calm ? CRUMB[rarity(s)] : many ? FEAST[rarity(s)] : 1)) * (w.time.includes(time) ? 1 : calm ?? 0.12);
}
/** Only lures come in sizes. */
export const sizeOf = (a: Angler): Size => (TACKLE_BY[a.bait].action ? a.size ?? 1 : 1);
/** By rarity, how much a small and a large lure changes the interest of a fish. */
const SMALL = [0, 1.3, 1, 0.6, 0.35], LARGE = [0, 0.3, 0.55, 0.9, 1.15];
/** A fish cannot swallow a lure as long as itself, and a big one hardly looks at a crumb. */
export function fits(s: Species, size: Size): number { return size === 0 ? SMALL[rarity(s)] : size === 2 ? (s.m < 0.35 ? 0 : LARGE[rarity(s)] * Math.min(1, s.m / 0.9)) : 1; }
/** How much of a fish's time is spent at a place: 1 is its favourite cover, 0.12 just passing by. */
export function stays(s: Species, p: Place): number { if (p.who) return list(p.who).includes(s.id) ? 1 : 0; const i = waysOf(s).cover.indexOf(p.cover); return i < 0 ? 0.12 : i ? 0.6 : 1; }
/** On the hard road rare fish and trophies are this much more common. */
const RICH = 1.8;
/** Somebody who finds it all out alone meets rare fish and trophies more often. */
const WILD = [0, 1, 1, 1.6, 2.2];
/** What is known about a cast besides the spot, the bait and the time. */
export interface Rigged { /** found without help */ wild?: boolean; place?: string; size?: Size; wire?: boolean; chum?: boolean; /** strands of weed on the hook */ weed?: number; /** the number of the rod; left out, everything is within reach */ rod?: number }
/** Smelling chum brings the hunters first. */
const HUNTS = ['cut', 'squid', 'minnow', 'skirt', 'glow', 'jig', 'dive'];
/** Bait, jigs, spoons and soft lures hang straight down a hole in the ice. Whatever has to be cast and pulled through the water, or floats on top, is no use there. */
export const castOnly = (spot: string, bait: string): boolean => { const { action, soft } = TACKLE_BY[bait]; return !!SPOT_BY[spot].iced && !!action && action.style !== 'hop' && action.style !== 'flutter' && soft !== 'hides'; };
/** The chance of a bite on this cast, and each fish's share of it. Fish out of reach of the rod still swim there, so a better rod means more bites too. */
export function odds(spot: string, bait: string, time: Time, o: Rigged = {}): { bite: number; fish: [Species, number][] } {
  if (castOnly(spot, bait)) return { bite: 0, fish: [] };
  const p = placeOf(spot, o.place), size = o.size ?? 1, all = here(spot), line = TACKLE_BY[bait].kind === 'GEAR' ? undefined : o.rod, tight = COVER[p.cover].foul > 0; // thick cover hides better fish
  const n = (s: Species): number => COUNT[rarity(s)] * stays(s, p) * (tight && rarity(s) > 2 ? 1.3 : 1) * (SPOT_BY[spot].hard && rarity(s) > 2 ? RICH : 1) * (o.wild ? WILD[rarity(s)] : 1);
  const fish = all.map((s): [Species, number] => [s, n(s) * keen(s, bait, time) * fits(s, size) * (o.chum && waysOf(s).bait.some((b) => HUNTS.includes(b)) ? 1.5 : 1)]).filter((x) => x[1] > 0 && (line === undefined || needs(x[0]) <= line));
  const sum = fish.reduce((t, x) => t + x[1], 0), total = all.reduce((t, s) => t + n(s), 0) * (tight ? 0.8 : 1) * (o.chum ? 0.5 : 1);
  return { bite: (sum ? Math.min(0.97, sum / (sum + total * [0.06, 0.1, 0.17][size]) + ((line ?? 1) - 1) * 0.01) : 0) * (o.wire ? 0.8 : 1) * weedy(o.weed), fish: fish.map(([s, k]) => [s, k / (sum || 1)]) };
}
/** Hardly anything bites on a hook in a ball of weed: each strand halves what is left. */
export const weedy = (n = 0): number => 0.5 ** n;
export const WEEDS = 5;
/** The fish within reach of a net, or in sight on a dive: up to three, and always one if any are here now. */
export function school(a: Angler, rng: Rng, bait = 'net'): Species[] {
  const time = timeAt(a.clock), o = rigged(a), out: Species[] = [];
  if (!odds(a.spot, bait, time, o).fish.length) return out;
  for (let i = 0; i < 3 || !out.length; i++) { const s = cast(a.spot, bait, time, rng, o); if (s) out.push(s); }
  return out;
}
export function cast(spot: string, bait: string, time: Time, rng: Rng, o: Rigged = {}): Species | null {
  const q = odds(spot, bait, time, o);
  if (rng.next() >= q.bite) return null;
  let r = rng.next();
  for (const [s, p] of q.fish) if ((r -= p) <= 0) return s;
  return q.fish.at(-1)?.[0] ?? null;
}

// ---- your rig ----
/** How many you have. Only a net and a mask never wear out. */
export const count = (a: Angler, id: string): number => (free(a) ? Infinity : TACKLE_BY[id]?.kind === 'GEAR' ? (a.tackle.includes(id) ? Infinity : 0) : a.stock?.[id] ?? 0);
/** Everything you could tie on right now. */
export const usable = (a: Angler): string[] => TACKLE.map((t) => t.id).filter((t) => count(a, t) > 0);
/** May this hook go with this bait or lure? */
export const takes = (bait: string, h: HookId): boolean => { const t = TACKLE_BY[bait]; return t.kind === 'BAIT' || (t.soft === 'hides' && h !== 'circle'); };
/** The hooks to choose from. None for a lure that comes with its own. */
export const hooksFor = (bait: string): HookId[] => HOOKS.map((h) => h.id).filter((h) => takes(bait, h));
/** The hook really on the line: the chosen one if it fits and there is one left. */
export function hookOf(a: Angler): HookId { const h = a.hook ?? 'plain'; return TACKLE_BY[a.bait].soft === 'guarded' ? 'weedless' : h !== 'plain' && takes(a.bait, h) && count(a, h) > 0 ? h : 'plain'; }
export const wired = (a: Angler): boolean => !!a.wire && TACKLE_BY[a.bait].kind !== 'GEAR' && count(a, 'wire') > 0;
export const chummed = (a: Angler): boolean => a.chum?.spot === a.spot && a.clock < a.chum.until;
export const rigged = (a: Angler): Rigged => ({ place: a.place?.[a.spot], size: sizeOf(a), wire: wired(a), chum: chummed(a), weed: a.weed, rod: rodOf(a), wild: alone(a) });
/** What there is to catch on where you stand, and how likely that is on one cast. */
export function risk(a: Angler): { how: '' | 'gunk' | 'snag'; p: number } {
  const c = COVER[placeOf(a.spot, a.place?.[a.spot]).cover], t = TACKLE_BY[a.bait];
  if (!c.how || t.kind === 'GEAR') return { how: '', p: 0 };
  return { how: c.how, p: (hookOf(a) === 'weedless' ? c.guarded : c.foul) * (t.action && t.action.deep < 0.1 && c.how === 'snag' ? 0.3 : 1) * (t.many ? 1.6 : 1) }; // on top it passes over rocks and wood; with five hooks it catches on all of them
}
/** Does this cast catch on something before a fish finds it? */
export function fouls(a: Angler, rng: Rng): '' | 'gunk' | 'snag' { const { how, p } = risk(a); return rng.next() < p ? how : ''; }
/** The line broke: what was on the end of it is gone. */
export function lost(a: Angler): string {
  const h = hookOf(a), t = TACKLE_BY[a.bait], out: string[] = [], use = (id: string) => { a.stock![id] = Math.max(0, count(a, id) - 1); };
  a.stock ??= {}; a.weed = 0;
  if (free(a)) return '';
  if (h !== 'plain' && t.soft !== 'guarded') { use(h); out.push(`a ${h} hook`); }
  if (wired(a)) { use('wire'); out.push('a wire leader'); }
  if (t.kind === 'LURE') { use(a.bait); const left = count(a, a.bait); out.unshift(left ? `a ${t.name}` : `your last ${t.name}`); }
  const next = count(a, a.bait) ? '' : ` ${instead(a)}`;
  return out.length ? `That cost you ${out.join(' and ')}.${next}` : '';
}
/** Is one gone with every fish? Bait is eaten and plastics are torn; the rest lasts until the line breaks. */
export const wears = (id: string): boolean => shelfOf(id) === 'BAIT' || shelfOf(id) === 'PLASTIC';
/** A fish had it in its mouth. Says so when it was the last one. */
export function eaten(a: Angler): string {
  if (!wears(a.bait) || free(a)) return '';
  const n = Math.max(0, count(a, a.bait) - 1), name = TACKLE_BY[a.bait].name; (a.stock ??= {})[a.bait] = n;
  return n ? '' : `That was your last ${name}. ${instead(a)}`;
}
/** Nothing left of what was on the line: ties on the bait that works best here, or takes up the net, which is always there. So nobody is ever stuck. */
export function instead(a: Angler): string {
  const time = timeAt(a.clock), o = rigged(a), l = usable(a).filter((t) => TACKLE_BY[t].kind === 'BAIT').map((t) => [t, odds(a.spot, t, time, { ...o, size: 1 }).bite] as const).filter((x) => x[1] > 0.1).sort((x, y) => y[1] - x[1]);
  a.bait = l[0]?.[0] ?? 'net';
  return l.length ? `${TACKLE_BY[a.bait].name} is on the hook now.` : 'You have the net. Gather some bait, or buy it in the shop.';
}
/** On the ice with something that has to be cast: puts on what works best through a hole, and says so. */
export function throughIce(a: Angler): string {
  if (!castOnly(a.spot, a.bait)) return '';
  const was = TACKLE_BY[a.bait].name, o = { ...rigged(a), size: 1 as Size, weed: 0 }, l = usable(a).filter((t) => TACKLE_BY[t].kind !== 'GEAR').map((t) => [t, odds(a.spot, t, timeAt(a.clock), o).bite] as const).filter((x) => x[1] > 0.1).sort((x, y) => y[1] - x[1]);
  a.bait = l[0]?.[0] ?? 'net'; a.weed = 0;
  return `You cannot cast a ${was} here, it is all ice. ${l.length ? `The ${TACKLE_BY[a.bait].name} is on the line now.` : 'You have the net. Gather some bait, or buy a jig or a spoon in the shop.'}`;
}
/** The tackle you own that works best here and now. */
export function bestBait(a: Angler, time = timeAt(a.clock)): string {
  const o = { ...rigged(a), size: 1 as Size }; return usable(a).map((t) => [t, odds(a.spot, t, time, o).bite] as const).reduce((x, y) => (y[1] > x[1] ? y : x))[0];
}
/** What to say when nothing took the bait. */
export function advice(a: Angler): string {
  const time = timeAt(a.clock), p = placeOf(a.spot, a.place?.[a.spot]), name = TACKLE_BY[a.bait].name, best = bestBait(a), any = here(a.spot).filter((s) => waysOf(s).bait.includes(a.bait)), hand = TACKLE_BY[a.bait].kind === 'GEAR', all = any.filter((s) => hand || needs(s) <= rodOf(a)), fish = all.filter((s) => stays(s, p) >= 0.6), far = hand ? [] : any.filter((s) => needs(s) > rodOf(a) && stays(s, p) >= 0.6), better = far.length ? RODS[Math.min(...far.map(needs)) - 1].name : '';
  if (a.weed) return 'No fish wants a mouthful of weeds. Pick the hook clean first.';
  if (alone(a)) { // what you would notice yourself, not what to do about it
    if (castOnly(a.spot, a.bait)) return `The ${name} has to be cast, and here is only a hole in the ice.`;
    if (!all.length && any.length) return 'Something rolled far out, past the end of your cast. A better rod would reach it.';
    if (!all.length) return `Nothing even looked at the ${name}. The fish of this water may not care for it.`;
    if (!fish.length) return `Not a touch. Whoever likes the ${name} must be somewhere else in this water.`;
    if (sizeOf(a) === 2 && !fish.some((s) => fits(s, 2))) return `A few small ones scattered. The ${name} is too big a mouthful for them.`;
    if (!fish.some((s) => waysOf(s).time.includes(time))) return `Something nosed at the ${name} and left it. Perhaps it feeds at another hour.`;
    return 'Not even a nibble. Try again!';
  }
  if (castOnly(a.spot, a.bait)) return `The ${name} has to be cast, and here is only a hole in the ice. Try the ${TACKLE_BY[best].name}.`;
  if (!all.length && any.length) return `What likes the ${name} here is out of your reach. A ${RODS[Math.min(...any.map(needs)) - 1].name} would get to it. Try the ${TACKLE_BY[best].name}.`;
  if (!all.length) return `Nothing here wants the ${name}. Try the ${TACKLE_BY[best].name}.`;
  if (!fish.length) return `The fish at the ${p.name.replace(/^The /, '')} do not care for the ${name}. Try another place, or the ${TACKLE_BY[best].name}.`;
  if (sizeOf(a) === 2 && !fish.some((s) => fits(s, 2))) return `Nothing here can swallow a ${name} that big. Try a smaller one.`;
  if (!fish.some((s) => waysOf(s).time.includes(time))) return `Wrong time for the ${name}. Try the ${TACKLE_BY[best].name}, or wait for ${waysOf(fish[0]).time[0]}.`;
  if (best === a.bait && sizeOf(a) === 2) return 'Not even a nibble. Big lures take patience, a smaller one gets more bites.';
  return best !== a.bait ? `Not even a nibble. The ${TACKLE_BY[best].name} might do better.` : better ? `Something big rolled far out, past the end of your cast. A ${better} would reach it.` : 'Not even a nibble. Try again!';
}

// ---- the catch ----
const round = (v: number): number => +v.toPrecision(v < 10 ? 2 : 3);
/** Makes it `k` of the record length. Its size makes it stronger or weaker than others of its kind. */
export function sized<T extends Mon>(f: T, k: number, rng: Rng): T & { m: number; kg: number } {
  const s = DEX[f.sp], m = round(s.m * k), out = { ...f, m, kg: round(s.kg * k ** 3), iv: sizedIv(s, m / s.m, rng) };
  out.hp = maxHp(out);
  return out;
}
/** `skill` is how well the lure was worked, 0 to 1: a lively lure draws bigger and stronger fish, and so does a large one.
 *  `luck` decides its length: pass the same number again for the same fish. It is never longer than `most` metres. */
export function land(s: Species, spot: Spot, rng: Rng, skill = 0, size: Size = 1, luck = rng.next(), most = Infinity): Caught {
  const low = [0.24, 0.3, 0.42][size], k = Math.min(most / s.m, low + ([0.84, 0.92, 0.96][size] - low) * luck ** (1.7 - 0.8 * skill)) * (list(s.hook.small).includes(spot.id) ? 0.74 : 1), lv = Math.max(2, spot.lv + Math.round((k - 0.45) * 7 + skill * 2)); // share of the record length: most are middling, a few are giants
  const m = randomMon(s, lv, rng, { extras: false, abil: rng.pick(s.abil) });
  if (!rng.pct(spot.lv < 12 ? 15 : 40)) m.item = null;
  return sized({ ...m, at: spot.id }, k, rng);
}
/** The chance that a second one of its kind hangs on a rig with many lures: they rush in together if they hunt together. */
export const twice = (s: Species, bait: string, skill: number): number => (TACKLE_BY[bait].many ? (s.abil.includes('shoalmate') ? 0.25 + 0.3 * skill : 0.12 * skill) : 0);
/** How hard it fights, 0 to 1. */
export const power = (s: Species, c: { m: number }): number => Math.max(0, Math.min(1, ((bst(s) - 280) / 300) * 0.75 + (c.m / s.m) * 0.25));

/** Where it was hooked. A fish that took something on `top` fights up there: short, sharp bursts, one after the other, and leaps if it can. One
 *  hooked `deep` digs for the bottom: heavy and slow until it is off it, and it dives once more when it sees you. */
export type Fought = 'top' | 'mid' | 'deep';
export const foughtOn = (bait: string): Fought => { const d = TACKLE_BY[bait].action?.deep ?? 0.5; return d < 0.12 ? 'top' : d > 0.7 ? 'deep' : 'mid'; };
/** How long it runs and rests, how fast the line tightens meanwhile, how fast it comes in and how much line it takes. */
const TEMPER: Record<Fought, { run: number; rest: number; pull: number; weight: number; reel: number; take: number }> = {
  top: { run: 0.62, rest: 0.72, pull: 1.25, weight: 1, reel: 1.12, take: 1.2 },
  mid: { run: 1, rest: 1, pull: 1, weight: 1, reel: 1, take: 1 },
  deep: { run: 1.3, rest: 1.4, pull: 0.8, weight: 1.35, reel: 1, take: 0.9 },
};
/** The fight: hold to reel in, let go when it runs. Too tight snaps the line; too loose and it spits the hook. */
export class Fight {
  tension = 0.35;
  /** how far out it is: 1 to start with, 0 is landed */
  line = 1;
  running = false;
  readonly on: Fought;
  /** hooked deep: it has yet to see you and dive */
  private shy: boolean;
  private slack = 0;
  private left: number;
  private p: number;
  private rng: Rng;
  private o: { teeth?: boolean; circle?: boolean; on?: Fought };
  /** `teeth` bite through the line when it runs, unless there is wire; a `circle` hook stays put when the line goes slack. */
  constructor(p: number, rng: Rng, line = 1, o: { teeth?: boolean; circle?: boolean; on?: Fought } = {}) { this.p = p; this.rng = rng; this.line = line; this.o = o; this.on = o.on ?? 'mid'; this.shy = this.on === 'deep'; this.left = this.on === 'top' ? 0.35 : 0.7 + rng.next() * 0.8; }
  step(dt: number, hold: boolean): 'on' | 'in' | 'snap' | 'slack' | 'cut' {
    const { p, rng } = this, q = TEMPER[this.on];
    if (this.shy && this.line < 0.24) { this.shy = false; if (!this.running) this.left = 0; }
    if ((this.left -= dt) <= 0) {
      this.running = !this.running;
      if (this.running && this.o.teeth && rng.next() < 0.12) return 'cut';
      this.left = this.running ? (0.55 + p * 0.5 + rng.next() * 0.5) * q.run : (1.3 - p * 0.3 + rng.next() * 1.2) * q.rest;
    }
    if (hold) { this.tension += dt * (this.running ? (0.65 + p * 0.55) * q.pull : (0.12 + p * 0.1) * q.weight); this.line -= dt * (this.running ? 0.03 : (0.36 - p * 0.22) * q.reel * (this.on === 'deep' ? 1.25 - 0.75 * this.line : 1)); }
    else { this.tension -= dt * (this.running ? 0.45 : 0.7); this.line += dt * (this.running ? (0.05 + p * 0.07) * q.take : 0.01); }
    this.line = Math.min(1, this.line);
    this.tension = Math.max(0, this.tension);
    this.slack = this.tension > 0 ? 0 : this.slack + dt;
    return this.line <= 0 ? 'in' : this.tension >= 1 ? 'snap' : this.slack > (this.o.circle ? 5 : 2.2) ? 'slack' : 'on';
  }
}

// ---- rivals ----
/** How far along the way a water is: how many rivals stand before it on the longest road there. */
export const order = (spot: string): number => { const { after } = SPOT_BY[spot]; return after.length ? 1 + Math.max(...after.map(order)) : 0; };
/** A number of its own for every water, for the dice. */
const seat = (spot: string): number => SPOTS.findIndex((s) => s.id === spot);
/** Does the way to `to` lead through `from`? */
export const leadsOver = (to: string, from: string): boolean => to === from || SPOT_BY[to].after.some((s) => leadsOver(s, from));
/** The first water is open; rivals keep the others shut. Whoever has beaten a later rival has been here before. */
export const isOpen = (a: Angler, spot: string): boolean => free(a) || reached(a, spot);
/** The same by what you have done, whatever the mode lets you do. */
export const reached = (a: Angler, spot: string): boolean => SPOT_BY[spot].after.every((s) => !!a.beat[s]) || !!a.known?.includes(spot) || SPOTS.some((s) => !!a.beat[s.id] && leadsOver(s.id, spot));
/** The rivals still to beat before a water opens. */
export const shutBy = (a: Angler, spot: string): Spot[] => (isOpen(a, spot) ? [] : SPOT_BY[spot].after.filter((s) => !a.beat[s]).map((s) => SPOT_BY[s]));
/** Up to the pier and beyond the jungle there is one way, and so there was between them once. An angler from that time keeps every water that was open, and whoever had come through it all finds the new ones open too. */
const ONCE = ['pond', 'creek', 'lake', 'pier', 'trout', 'river', 'flats', 'jungle', 'reef', 'far', 'kelp', 'ice', 'blue', 'deep'];
export function before(a: Angler): string[] { const l = ONCE.slice(0, ONCE.reduce((n, s, i) => (a.beat[s] ? i + 2 : n), 0)); return l.includes('jungle') ? [...l, 'rainy', 'north', 'frozen', 'swamp'] : l; }
/** How much the second road has grown by the time the first one is behind you. */
const SECOND = 13;
/** The level of the fish at a water. It never follows your team, so training pays. Only the two roads after the pier depend on the way you take: each rival beaten on one makes the other stronger, so that the second is not a stroll. */
export function lvAt(a: Angler, spot: string): number {
  const s = SPOT_BY[spot]; if (!s.road) return s.lv;
  const other = SPOTS.filter((q) => q.road && q.road !== s.road), k = reached(a, 'jungle') ? 1 : other.filter((q) => a.beat[q.id]).length / other.length;
  return s.lv + Math.round(SECOND * k);
}
/** A water as this player finds it. */
export const spotFor = (a: Angler, spot: string): Spot => ({ ...SPOT_BY[spot], lv: lvAt(a, spot) });
/** The weather that never changes at a water, or behind a battle: a spot, one of its places, or a kind of water. */
export const climateAt = (arena: string): Weather | null => (SPOT_BY[arena] ?? SPOTS.find((s) => PLACES[s.id].some((p) => p.look === arena)))?.climate ?? null;
/** The rival's own team, lead first and ace last. The ace is a giant of its kind. Beaten rivals come back with higher levels, and an ace that has grown. */
export function rivalTeam(a: Angler, spot: string): { team: Mon[]; level: number; style: string } {
  const s = spotFor(a, spot), i = order(spot), won = wins(a, spot), rng = new Rng(977 + seat(spot) * 7919 + won * 104729), ids = list(s.team);
  const avg = a.team.length ? Math.round(a.team.reduce((t, m) => t + m.lv, 0) / a.team.length) : 0, lv = Math.max(s.lv + s.up, won ? Math.min(avg, s.lv + 20) : 0); // set by scripts/journey.ts: a little out of reach when you get there
  const team = train(ids.map((id, k) => ({ s: DEX[id], lv: lv + (k === ids.length - 1 ? Math.max(2, Math.round(lv / 20)) : 0) })), STYLES[s.style], rng, { extras: i >= 5, items: i >= 1, wary: i >= 1, climate: s.climate });
  return { team: team.map((m, k) => (k === ids.length - 1 ? sized(m, Math.min(0.96, 0.84 + won * 0.03), rng) : m)), level: i ? 2 : 1, style: s.style };
}
/** The tackle a player should have by now: an update may add some to a spot already won. */
export const owned = (a: Angler): string[] => { const got = new Set([...a.tackle, ...FIRST_TACKLE, ...SPOTS.flatMap((s) => (a.beat[s.id] ? s.gift : []))]); return TACKLE.map((t) => t.id).filter((t) => got.has(t)); };
/** Beating a rival opens the way on. Returns the new tackle, the waters that are open now, and one that still waits for somebody else to be beaten. */
export function beatRival(a: Angler, spot: string): { gift: string[]; next: Spot[]; waits: Spot | null } {
  if (!reached(a, spot)) { (a.ahead ??= {})[spot] = (a.ahead[spot] ?? 0) + 1; return { gift: [], next: [], waits: null }; }
  const first = !a.beat[spot], s = SPOT_BY[spot], shut = SPOTS.filter((q) => q.after.includes(spot) && !reached(a, q.id)), gift = first ? s.gift.filter((g) => !a.tackle.includes(g)) : [];
  a.beat[spot] = (a.beat[spot] ?? 0) + 1;
  a.tackle = TACKLE.map((t) => t.id).filter((t) => a.tackle.includes(t) || gift.includes(t));
  const next = shut.filter((q) => reached(a, q.id));
  return { gift, next, waits: shut.find((q) => !next.includes(q)) ?? null };
}

/** Play another way from now on. What you earned stays as it was under open water, and so does the place you left for it. */
export function setMode(a: Angler, m: Mode): void {
  if (m === (a.mode ?? 'guided')) return;
  if (m === 'open') a.left = { spot: a.spot, bait: a.bait, walk: a.walk, hook: a.hook, size: a.size };
  else if (free(a)) { if (a.left) Object.assign(a, a.left); delete a.left; a.weed = 0; }
  a.mode = m;
  if (!isOpen(a, a.spot)) a.spot = 'pond';
  if (a.walk?.area && !isOpen(a, a.walk.area)) delete a.walk;
  if (count(a, a.bait) < 1) instead(a);
}
/** Which fish grew in a battle, and from what level. */
export function grown(before: Mon[], after: Mon[]): Grew[] {
  return after.flatMap((m, i) => { const old = before.find((x) => x.sp === m.sp && x.iv.join() === m.iv.join()); return old && m.lv > old.lv ? [{ i, from: old.lv }] : []; });
}
/** Pounds and inches, or kilograms and centimetres: the options say which (save.ts). */
export const units = { lb: false };
const few = (v: number): string => (+v.toPrecision(v < 10 ? 2 : 3)).toLocaleString('en');
export function sizeText(m: number): string {
  if (!units.lb) return m < 1 ? `${+(m * 100).toPrecision(2)} CM` : `${m} M`;
  const i = m / 0.0254, n = Math.round(i); return i < 10 ? `${few(i)} IN` : n < 48 ? `${n} IN` : n % 12 && n < 240 ? `${Math.floor(n / 12)} FT ${n % 12} IN` : `${Math.round(n / 12)} FT`;
}
export function weightText(kg: number): string {
  if (!units.lb) return kg < 1 ? `${+(kg * 1000).toPrecision(2)} G` : `${kg.toLocaleString('en')} KG`;
  const lb = kg / 0.45359237; return lb < 1 ? `${few(lb * 16)} OZ` : lb < 100 ? `${+lb.toFixed(1)} LB` : `${(+lb.toPrecision(3)).toLocaleString('en')} LB`;
}
const FEET: [string, number, number] = ['ft', 3.28084, 0], WORDS: Record<string, [string, number, number]> = {
  km: ['miles', 0.621371, 0], m: FEET, metre: ['feet', FEET[1], 0], metres: ['feet', FEET[1], 0], cm: ['inches', 1 / 2.54, 0], kg: ['lb', 1 / 0.45359237, 0], tonnes: ['tons', 1.10231, 0], degrees: ['degrees', 1.8, 32],
};
/** Two figures are plenty, and nearly 10, 100 or 2,000 is just that. */
function about(v: number): string { const one = +v.toPrecision(1); return (Math.abs(v - one) < 0.03 * v ? one : v < 10 && v > 6 ? Math.round(v * 2) / 2 : +v.toPrecision(2)).toLocaleString('en'); }
/** A fact in the units of the reader. Facts are written in metres, kilograms and Celsius, with the numbers in digits: "600 to 800 m down". */
export function local(s: string): string {
  if (!units.lb) return s;
  return s.replace(/(-?\d[\d,]*(?:\.\d+)?)((?: to | or |-| and )(?:over )?)?(\d[\d,]*(?:\.\d+)?)? (km|metres?|cm|kg|tonnes|degrees|m)\b/g, (_, a: string, mid = '', b = '', u: string) => {
    const n = (x: string): number => +x.replace(/,/g, ''), short = u === 'km' && !b && n(a) < 1.6, [name, by, plus] = short ? FEET : WORDS[u], to = (x: string): string => (plus ? String(+(n(x) * by + plus).toFixed(1)) : about(n(x) * (short ? 1000 : 1) * by));
    return `${to(a)}${mid}${b && to(b)} ${name}`;
  });
}
