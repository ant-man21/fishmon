// The things scenery is painted from: hills, trees and houses above the water;
// stones, logs, corals and swaying plants below it; and the wildlife.
// The recipes that put them together are in looks.ts and places.ts.
import { mix } from '../art/color.ts';
import { cobble, pebbles, deadTree, mossy, rock, stoneFloor, timber, type RockKind } from './stone.ts';
import type { Time } from '../data/tackle.ts';
import { blend, C, dither, hash, noise, Pix, stamp, T, type Grade, type Tones } from './pix.ts';

export const SKY: Record<Time, string[]> = { dawn: ['#6484d0', '#b8a8d8', '#fcc4b0', '#fff0bc'], day: ['#3484dc', '#68b4f0', '#b0e0f8', '#e4f8fc'], dusk: ['#382c74', '#8c4488', '#e86c74', '#fcc068'], night: ['#060a24', '#101c48', '#203468', '#3c5c94'] };
/** The colour of the light on everything above the water, and below it. */
export const AIR: Record<Time, Grade> = { dawn: [0.98, 0.88, 0.86, 14, 6, 8], day: [1, 1, 1, 0, 0, 0], dusk: [0.9, 0.7, 0.76, 16, 6, 18], night: [0.3, 0.38, 0.62, 4, 10, 30] };
/** The angler sits in lantern light, so they never get lost in the dark. */
export const LIT_AIR: Grade = [0.66, 0.62, 0.74, 12, 8, 22];
export const SEA: Record<Time, Grade> = { dawn: [0.96, 0.9, 0.9, 14, 6, 6], day: [1, 1, 1, 0, 0, 0], dusk: [0.64, 0.6, 0.84, 18, 8, 30], night: [0.24, 0.34, 0.56, 4, 10, 28] };
export const CLOUD: Record<Time, string[]> = { dawn: ['#a888b8', '#a888b8', '#d8a0b4', '#f8c8b8', '#fce4c8', '#fff8e4'], day: ['#98bce0', '#98bce0', '#b8d4ec', '#e0f0f8', '#f8fcfc', '#ffffff'], dusk: ['#583878', '#583878', '#8c4880', '#d06c80', '#f49c78', '#fcd898'], night: ['#101a40', '#101a40', '#182450', '#24346a', '#3c5088', '#587098'] };
export const SUN: Record<Time, [number, number, number, string, string]> = { dawn: [0.74, 0.74, 9, '#fff8d0', '#fce0a0'], day: [0.8, 0.24, 8, '#fffff0', '#fff4b0'], dusk: [0.72, 0.78, 11, '#fff0a8', '#fca060'], night: [0.78, 0.26, 8, '#f8fcff', '#b8ccec'] };

export type Ground = 'mud' | 'sand' | 'stones' | 'none';
export type Stand = 'dock' | 'bank' | 'boat' | 'ice';
export type PlantKind = 'grass' | 'broad' | 'feather' | 'kelp' | 'arms' | 'stem';
/** All frames of its sway side by side in `c`, each `w` wide. */
export interface Plant { c: HTMLCanvasElement; w: number; h: number; x: number; y: number; ph: number }
export interface Life { kind: 'fly' | 'float' | 'shoal' | 'drift' | 'leap'; art: string[]; col: Record<string, string>; /** share of the height it is in, and pixels per second */ y: number; v: number; n?: number; every?: number }
export interface Look {
  water: [string, string, string]; floor: string; ground: Ground; /** which of the beds of stones in stone.ts */ lay?: number; stand: Stand;
  /** how high the waves go */
  swell: number; rays: number; clouds?: number; grey?: number;
  far: (f: Far) => void; under: (u: Under) => void; life: Life[]; motes: string;
  /** what stands in the water close by and sticks out of it; here `f.y` is the cut edge of the water */
  near?: (f: Far) => void;
  /** grass and soil of the bank */
  earth?: [string, string];
  /** floating leaves, as shares of the width, with flowers of this colour; a frog sits on the second */
  lily?: number[]; petal?: string; frog?: true;
  /** white water, as shares of the width, and how fast the current runs */
  foam?: number[]; flow?: number;
  /** what the wind carries */
  air?: 'leaves' | 'snow' | 'petals' | 'rain'; mist?: number;
  /** a lid of ice with snow on it instead of waves; you sit on it */
  iced?: true;
  /** the sun burns */
  hot?: true;
  aurora?: true; fireflies?: true;
  /** less water over the floor: 1 is normal */
  shallow?: number;
  /** smoking vents: share of the width, height */
  vents?: [number, number][];
  /** specks sink instead of rise, and glow */
  dark?: true;
}

// ---- above the water ----
export interface Far { /** the floor of the water and its depth, for what stands in it and reaches up here */ foot: (x: number) => number; deep: number; p: Pix; lit: Pix; w: number; /** the waterline */ y: number; /** 1 for a tall sky, less for a low one */ k: number; air: string; /** room above the water */ rise: number; night: boolean; mark: Record<string, [number, number]> }
export const span = (f: Far, seed: number, step: number, each: (x: number, i: number) => void): void => { for (let i = -1; i * step < f.w + step; i++) each((i + hash(i, seed) * 0.8) * step, i); };

/** Rolling land; the slopes that face left catch the light. */
export function hills(f: Far, col: string, base: number, amp: number, freq: number, seed: number, fog = 0, snow = 0): void {
  const t = T(col, f.air, fog), s = T('#eef6fc', f.air, fog * 0.7), h = (x: number) => (base + amp * (noise(x * freq, seed) * 0.75 + noise(x * freq * 3.1, seed + 5) * 0.25)) * f.k;
  for (let x = 0; x < f.w; x++) {
    const y = h(x), sl = h(x + 1.5) - h(x - 1.5);
    for (let j = 0; j < y; j++) { const up = j < 1, l = sl * 0.5 + (dither(x, j) - 0.5) * 0.35 + (up ? 0.5 : 0), top = snow && y - j > snow * f.k + (noise(x * 0.5, seed) - 0.5) * 5, c = top ? s : t; f.p.dot(x, f.y - y + j, c[l > 0.35 ? 4 : l < -0.25 ? 2 : 3]); }
  }
}
/** Sharp mountains: each has a lit and a shaded face, and snow that runs down the gullies. */
export function peaks(f: Far, col: string, h: number, step: number, seed: number, fog = 0, snow = 0.45): void {
  const t = T(col, f.air, fog), s = T('#e8f2fc', f.air, fog * 0.6);
  span(f, seed, step, (x0, i) => {
    const H = h * f.k * (0.65 + hash(i, seed + 1) * 0.35), lean = (hash(i, seed + 2) - 0.5) * 0.3;
    for (let j = 0; j < H; j++) {
      const l = j * (0.85 + lean) + noise(j * 0.5, i + seed) * 3, r = j * (0.95 - lean) + noise(j * 0.5, i + seed + 9) * 3, mid = noise(j * 0.35, i + seed + 4) * 7 - 3 + j * 0.12;
      for (let x = -l; x <= r; x++) { const dark = x > mid, cap = j < H * snow * (0.7 + noise(x * 0.45, i + seed) * 0.9); f.p.dot(x0 + x, f.y - H + j, (cap ? s : t)[dark ? 2 : x < mid - 3 && dither(Math.round(x0 + x), j) > 0.6 ? 4 : 3]); }
    }
  });
}
/** A round-headed tree built from clumps of leaves, the lowest and darkest first. */
export function tree(p: Pix, x: number, y: number, h: number, t: Tones, wood: Tones, seed: number, wide = 1): void {
  const r = h * 0.3 * wide, cy = y - h * 0.62;
  p.limb(x, y, x + (hash(seed) - 0.5) * 3, cy, Math.max(2, h * 0.1), 1, wood);
  for (let i = 0; i < 8; i++) { const a = [2.6, 0.5, 1.5, 3.3, -0.2, 4.0, 5.4, 4.7][i], d = i < 3 ? 0.7 : 0.62; p.blob(x + Math.cos(a) * r * d * (1 + hash(seed, i) * 0.25), cy + Math.sin(a) * h * 0.28 * d, r * 0.62, h * 0.17, t, { seed: seed + i, rough: 0.28, tex: 0.4, lit: i < 3 ? -0.22 : i > 5 ? 0.1 : 0 }); }
}
export function pine(p: Pix, x: number, y: number, h: number, t: Tones, snow?: Tones): void {
  for (let j = 0; j < h; j++) { const tier = (j % 5) / 5, w = (0.16 + (j / h) * 0.84) * h * 0.24 * (0.55 + tier * 0.6); for (let i = -w; i <= w; i++) p.dot(x + i, y - h + j, snow && tier < 0.3 && i < w * 0.3 ? snow[4] : t[i > w * 0.25 ? 1 : i < -w * 0.35 ? 4 : tier < 0.25 ? 2 : 3]); }
  p.rect(x, y - 1, 1, 2, t[0]);
}
export function palm(p: Pix, x: number, y: number, h: number, lean: number, t: Tones, wood: Tones): void {
  p.limb(x, y, x + lean, y - h, 2.4, 1.6, wood, lean * 0.3);
  const X = x + lean, Y = y - h, L = h * 0.5 + 4;
  for (const [i, a] of [[0, 0.5], [1, 2.64], [2, -0.05], [3, 3.2], [4, -0.7], [5, 3.85], [6, -1.5]] as const) for (let j = 0; j < L; j++) {
    const k = j / L, px = X + Math.cos(a) * j, py = Y + Math.sin(a) * j * 0.7 + k * k * L * 0.62;
    p.dot(px, py, t[i < 2 ? 2 : 4]); if (j % 2) { p.dot(px, py + 1, t[i < 2 ? 1 : 3]); p.dot(px, py + 2, t[2]); }
  }
  p.dot(X - 1, Y + 1, wood[1]); p.dot(X + 1, Y + 1, wood[1]);
}
/** A flat-topped tree of dry grassland. */
export function acacia(p: Pix, x: number, y: number, h: number, t: Tones, wood: Tones): void {
  p.limb(x, y, x, y - h * 0.5, 2, 1.5, wood); p.limb(x, y - h * 0.5, x - h * 0.4, y - h * 0.85, 1.4, 1, wood); p.limb(x, y - h * 0.5, x + h * 0.38, y - h * 0.8, 1.4, 1, wood);
  p.blob(x - h * 0.36, y - h * 0.86, h * 0.42, h * 0.11, t, { rough: 0.25, tex: 0.4 }); p.blob(x + h * 0.36, y - h * 0.82, h * 0.4, h * 0.1, t, { rough: 0.25, tex: 0.4 }); p.blob(x, y - h * 0.95, h * 0.45, h * 0.12, t, { rough: 0.25, tex: 0.4, lit: 0.1 });
}
/** A line of trees or bushes along the water. */
export function thicket(f: Far, col: string, h: number, step: number, seed: number, fog = 0): void {
  const t = T(col, f.air, fog), low = h * f.k * 0.42;
  for (let x = 0; x < f.w; x++) for (let j = 0; j < low; j++) f.p.dot(x, f.y - low + j, t[j > low * 0.55 ? 1 : 2]);
  span(f, seed, step, (x, i) => { const H = h * f.k * (0.6 + hash(i, seed + 3) * 0.4); f.p.blob(x, f.y - H * 0.55, step * 0.75, H * 0.5, t, { seed: i + seed, rough: 0.24, tex: 0.42, floor: f.y - 1 }); });
}
export function reeds(f: Far, x0: number, n: number, h: number, seed: number, heads = true): void {
  const t = T('#7ca048', f.air, 0.08);
  for (let i = 0; i < n; i++) { const x = x0 + i * 2.3 + hash(i, seed) * 2, H = h * (0.6 + hash(i, seed + 1) * 0.4), l = (hash(i, seed + 2) - 0.5) * 5; f.p.limb(x, f.y + 1, x + l, f.y - H, 1, 1, i % 2 ? t : t.map((_, j) => t[Math.max(1, j - 1)])); if (heads && i % 3 === 0) f.p.rect(x + l * 0.8 - 0.5, f.y - H, 2, 4, C('#6c4428')); }
}
export const LIT = '#fce078';
export function house(f: Far, x: number, w: number, h: number, wall: string, roof: string, gable: boolean): void {
  const a = T(wall, f.air, 0.12), r = T(roof, f.air, 0.12), y = f.y - h, rh = gable ? Math.round(w * 0.36) : 3;
  f.p.rect(x, y, w, h, a[3]); f.p.rect(x + w - 2, y, 2, h, a[2]); f.p.rect(x, y, 1, h, a[4]); f.p.rect(x, y, w, 1, a[2]);
  for (let j = 0; j < rh; j++) { const o = gable ? (w / 2 + 1) * (1 - (j + 1) / rh) : 0; f.p.rect(x - 1 + o, y - rh + j, w + 2 - o * 2, 1, r[j === rh - 1 ? 2 : j % 2 ? 3 : 4]); }
  for (let j = y + 3; j < f.y - 3; j += 5) for (let i = x + 2; i < x + w - 3; i += 4) { const on = f.night && hash(i, j) > 0.35; (on ? f.lit : f.p).rect(i, j, 2, 2, C(on ? LIT : mix('#5878a0', f.air, 0.15))); f.p.rect(i, j + 2, 2, 1, a[2]); }
}
export function lighthouse(f: Far, x: number, h: number): void {
  const w = T('#f4f0e8', f.air, 0.06), r = T('#d84c40', f.air, 0.06), y = f.y - h;
  for (let j = 6; j < h; j++) { const ww = 2 + (j / h) * 2.4, c = Math.floor((j - 6) / 5) % 2 ? r : w; for (let i = -ww; i <= ww; i++) f.p.dot(x + i, y + j, c[i > ww * 0.3 ? 2 : i < -ww * 0.4 ? 4 : 3]); }
  f.p.rect(x - 3, y + 5, 7, 1, C('#3c4058')); f.p.rect(x - 1, y + 2, 3, 3, C('#fff0a0')); if (f.night) f.lit.rect(x - 1, y + 2, 3, 3, C('#fffcd0')); f.p.rect(x - 2, y + 1, 5, 1, r[2]); f.p.rect(x - 1, y, 3, 1, r[3]);
  f.mark.beam = [x, y + 3];
}
export function rocks(f: Far, x: number, n: number, r: number, col: string): void { const c = mix(col, f.air, 0.05), L: [RockKind, number, number, number, boolean][] = [['block', 0, 1.25, 1.5, false], ['round', 1.7, 0.85, 0.8, true], ['wedge', -1.5, 0.9, 0.95, false], ['round', 2.9, 0.5, 0.45, false], ['slab', 4, 1.1, 0.8, true], ['round', 5.4, 0.7, 0.7, false], ['block', 6.4, 1, 1.2, true], ['round', 7.6, 0.6, 0.5, false], ['round', -2.6, 0.5, 0.4, true]]; for (const [k, dx, a, b, flip] of L.slice(0, n)) rock(f.p, k, x + (dx + 0.6) * r, f.y + 1, a * r, b * r, c, { flip }); }

/** A wall of rock, with grass on top if it has a colour for it. */
const RIBS = [9, 14, 7, 12, 17, 8, 11, 15, 6, 13];
/** Short cracks in a pillar: where it starts across and up, and how long it is. */
const NICKS: [number, number, number][][] = [[[0.2, 0.62, 0.4]], [[0.45, 0.8, 0.4], [0.1, 0.34, 0.3]], [], [[0.3, 0.45, 0.5]], [[0.15, 0.72, 0.3], [0.5, 0.26, 0.35]]];
/** A cliff of worn pillars side by side, each round, lit from the left and cut across by a few cracks. `top` says how high it is. */
export function bluff(f: Far, col: string, top: (x: number) => number, seed: number, grass = '', fog = 0.12): void {
  const t = T(col, f.air, fog), g = grass ? T(grass, f.air, fog * 0.7) : t, S = 0.55 + f.k * 0.45;
  for (let x = -(seed * 5) % 11, n = seed; x < f.w; n++) {
    const W = Math.max(5, RIBS[n % 10] * S), mid = x + W / 2, up = [0, 2, -1, 1, 3, 0, 2, -1, 1, 0][(n * 3) % 10] * S;
    for (let i = 0; i < W; i++) {
      const X = Math.round(x + i), u = i / W, near = top(X) > 0 ? top(X) * 0.5 + Math.min(top(X) * 1.2, top(mid)) * 0.5 : 0, round = Math.max(0, Math.abs(u - 0.45) - 0.3) * 7, h = Math.round(near * f.k + (near > 5 ? up - round : 0)); if (h < 1 || X < 0) continue;
      for (let j = 0; j < h; j++) {
        const y = h - j, wob = noise(y * 0.16, n) * 0.22 - 0.11, v = u + wob, low = y < h * 0.24 ? 1 : 0, nick = NICKS[n % 5].find(([a, b, L]) => u >= a && u < a + L && Math.abs(y - b * h - (u - a) * W * 0.4) < 1);
        let c = v < 0.16 ? 4 : v < 0.56 ? 3 : v < 0.6 && dither(X, j) < 0.5 ? 3 : 2; if (u > 1 - 1.2 / W) c = 1; else if (nick) c = Math.max(1, c - 1); if (low && c > 1 && dither(X, j) < 0.4) c--;
        const deep = grass ? [2, 3, 2, 4, 3, 2, 1, 3][Math.floor(X / 2) % 8] * S : 0; f.p.dot(X, f.y - y, j < deep ? g[j < 1 ? 5 : j < deep - 1 ? 3 : 2] : j < 1 ? t[5] : t[c]);
      }
    }
    x += W;
  }
}
/** Bare branches: a tree that drowned long ago. */
export const bare = (p: Pix, x: number, y: number, h: number, t: Tones, kind: 'oak' | 'birch' = 'oak', flip = false, lean = 0): void => deadTree(p, kind, x, y, h, t, flip, lean);
/** A trunk that widens at the foot. */
export function bole(p: Pix, x: number, y: number, h: number, w: number, foot: number, t: Tones): void { for (let j = 0; j <= h; j++) { const k = 1 - j / h, ww = w / 2 + foot * k ** 4 + noise(j * 0.3, x) * 1.2; for (let i = -ww; i <= ww; i++) p.dot(x + i, y - j, t[i > ww * 0.35 ? (hash(Math.round(x + i), j >> 2) > 0.7 ? 1 : 2) : i < -ww * 0.5 ? 4 : hash(Math.round(i), j >> 3) > 0.8 ? 2 : 3]); } }
/** Leaves, moss or vines that hang down from `y`. */
export function hanging(p: Pix, x0: number, x1: number, y: number, long: number, t: Tones, seed: number, step = 2): void { for (let x = x0; x < x1; x += step) { const L = long * (0.35 + hash(Math.round(x), seed) * 0.65); for (let j = 0; j < L; j++) { const X = x + Math.sin(j * 0.3 + x) * 0.8; p.dot(X, y + j, t[j < 2 ? 2 : (j + Math.round(x)) % 3 ? 3 : 4]); if (step > 2 && j % 3 === 0) p.dot(X + (j % 2 ? 1 : -1), y + j, t[4]); } } }
/** A roof of leaves over your head. */
export function canopy(f: Far, y: number, h: number, col: string, seed: number, from = 0, to = 1): void { const t = T(col, f.air, 0.02); for (let i = 0; i < 16; i++) { const x = (from + ((i + hash(i, seed)) / 16) * (to - from)) * f.w; f.p.blob(x, y + hash(i, seed + 1) * h * 0.4, f.w * 0.055 + 5, h * (0.4 + hash(i, seed + 2) * 0.4), t, { rough: 0.3, tex: 0.45, seed: i + seed, lit: -0.12 }); } }
/** A heap of sticks: a beaver lodge or dam. */
export function sticks(p: Pix, x: number, y: number, w: number, h: number, seed: number, fog = '#ffffff', k = 0): void { const t = T('#8c6c48', fog, k); p.blob(x, y, w, h, T('#6c5038', fog, k), { rough: 0.15, tex: 0.4, floor: y }); for (let i = 0; i < w * 1.4; i++) { const a = hash(i, seed) * 2 - 1, X = x + a * w * 0.9, Y = y - Math.sqrt(1 - a * a) * h * hash(i, seed + 1), L = 3 + hash(i, seed + 2) * 5; p.limb(X, Y, X + (hash(i, seed + 3) - 0.5) * L * 2, Math.min(y, Y + (hash(i, seed + 4) - 0.3) * L), 1, 1, t.map((_, z) => t[Math.max(1, z - (i % 3))])); } }
/** Water that falls over an edge; shore.ts moves it. */
/** Falling water: a bright lip, strands that part and join on the way down, a rock in the middle of a wide one, and spray at the foot. */
export function falls(f: Far, x: number, h: number, w: number, name = 'falls'): void {
  const H = Math.round(h), c = ['#ffffff', '#e8f8fc', '#c4e8f4', '#94cce4', '#6ca8cc'].map(C), wide = (j: number) => w * (0.86 + (j / H) * 0.3) + (j < 2 ? -1 : 0);
  for (let j = 0; j < H; j++) { const W = wide(j); for (let i = -Math.round(W); i <= W; i++) {
    const e = i / W, s = Math.round((e + 1) * w * 0.5 + 0.5), run = (j + s * 17) % (22 + (s % 3) * 7); // strands, each with a few long glints
    f.p.dot(x + i, f.y - H + j, c[j < 2 ? 0 : e < -0.86 ? 0 : e > 0.82 ? 4 : run < 9 ? Math.max(0, (s % 3) - 1) : [1, 3, 2, 1, 2][s % 5]]);
  } }
  if (w > 8 && H > 24) { const y = f.y - H * 0.42, r = T('#74706c', f.air, 0.1); f.p.blob(x + w * 0.2, y, w * 0.34, 4 * f.k + 1, r, { rough: 0.1, tex: 0.1 }); for (let i = -2; i < 3; i++) f.p.dot(x + w * 0.2 + i, y - 4 * f.k - 1, c[0]); } // it splits on a rock
  const m = T('#e4f4f8'); for (const [a, r] of [[-1.1, 0.34], [-0.5, 0.46], [0.15, 0.4], [0.7, 0.5], [1.2, 0.3]]) f.p.blob(x + a * w, f.y - r * w * 0.35, Math.max(2, r * w), Math.max(1.4, r * w * 0.62), m, { rough: 0.16, tex: 0.06, lit: 0.22, floor: f.y });
  f.mark[name] = [x, f.y]; f.mark[`${name}Size`] = [w, H];
}

// ---- below the water ----
export interface Under { p: Pix; w: number; /** depth of the water on screen, and of the floor */ h: number; bed: number; deep: number; foot: (x: number) => number; /** room above the water */ rise: number; k: number; look: Look; grade: Grade; floor: (x: number) => number; plants: Plant[]; front: Plant[]; lit: Pix; /** a floor that comes all the way towards you, for battles */ wide?: boolean }
/** A piece of the scene painted on its own and set back into the haze. */
export function back(u: Under, fog: number, paint: (p: Pix) => void): void { const p = new Pix(u.w, u.h); paint(p); u.p.put(p, 0, 0, fog); }
/** A boulder with a couple of small stones that came to rest against it. */
export function boulder(u: Under, x: number, r: number, col: string, moss = '', p = u.p): void {
  const at = (v: number) => u.floor(Math.max(0, Math.min(u.w - 1, Math.round(v)))) + 3, kind = (['block', 'round', 'slab', 'wedge'] as const)[(Math.round((x / u.w) * 10) + Math.round((r / u.k) * 0.5)) % 4], h = { block: 1.5, round: 1.15, slab: 0.95, wedge: 1.35 }[kind] * r, sea = u.look.water[1], flip = x < u.w * 0.5;
  rock(p, kind, x, at(x), r * 1.3, h, col, { moss, flip, sea, fade: 0.14 }); const s = flip ? 1 : -1;
  if (r > 5) for (const [dx, q, k] of [[1.35, 0.34, 0.1], [1.95, 0.2, 0.25], [-1.25, 0.24, 0.2]]) cobble(p, x + dx * r * s, at(x + dx * r * s) + r * 0.12 + 1, Math.max(1.6, r * q), Math.max(1.3, r * q * 0.7), T(mix(col, '#e0c8a0', k)));
}
/** Rocks in the haze behind: two groups, with open water between them. */
export function farRocks(u: Under, col: string, fog = 0.45): void { back(u, fog, (p) => { for (const [x, k, hw, h, flip] of [[0.3, 'block', 17, 27, true], [0.22, 'wedge', 15, 17, false], [0.39, 'slab', 15, 12, false], [0.71, 'tower', 16, 50, false], [0.8, 'block', 22, 36, true], [0.62, 'wedge', 15, 20, false], [0.9, 'slab', 19, 19, false]] as const) rock(p, k, x * u.w, u.bed + 5, hw * u.k, h * u.k, col, { flip }); }); }
export function log(u: Under, x: number, len: number, r: number, tilt: number): void {
  const y = u.floor(Math.max(0, Math.min(u.w - 1, Math.round(x)))) - r * 0.5; timber(u.p, x, y, x + len, y - len * tilt, r * 2, T('#7c5838'), 0, len > r * 7 ? [0.36, 0.72] : [0.55]); mossy(u.p, x + r * 2, x + len * 0.9, (X) => y - (X - x) * tilt - r, '#6c9c48');
}
/** Branches that split and split again: sunken trees, roots, staghorn coral. */
export function branch(p: Pix, x: number, y: number, a: number, len: number, w: number, t: Tones, seed: number, depth = 3, spread = 0.55): void {
  const X = x + Math.cos(a) * len, Y = y + Math.sin(a) * len;
  p.limb(x, y, X, Y, w, Math.max(1, w * 0.7), t, (hash(seed) - 0.5) * 2);
  if (depth) for (let i = 0; i < 2; i++) branch(p, X, Y, a + (i ? 1 : -1) * spread * (0.6 + hash(seed, i) * 0.8), len * (0.62 + hash(seed, i + 3) * 0.24), Math.max(1, w * 0.7), t, seed * 2 + i + 1, depth - 1, spread);
}
export type CoralKind = 'horn' | 'brain' | 'table' | 'tubes' | 'fan' | 'knobs';
export function coral(u: Under, x: number, kind: CoralKind, s: number, col: string, p = u.p, y = u.floor(x)): void {
  const t = T(col);
  if (kind === 'horn') for (let i = -2; i <= 2; i++) branch(p, x + i * s * 0.16, y + 1, -1.57 + i * 0.32, s * 0.4, 2.4, t, x + i * 7, 2, 0.5);
  if (kind === 'brain') { p.blob(x, y - s * 0.28, s * 0.62, s * 0.46, t, { rough: 0.05, tex: 0, floor: y + 2 }); for (let j = -s * 0.7; j < 2; j++) for (let i = -s * 0.6; i < s * 0.6; i++) { const c = p.at(Math.round(x + i), Math.round(y + j)), k = t.indexOf(c); if (k > 1 && Math.sin(i * 1.15 + Math.sin(j * 0.9 + x) * 1.7) > 0.45) p.dot(x + i, y + j, t[k - 1]); } }
  if (kind === 'table') { p.limb(x, y, x, y - s * 0.55, s * 0.24, s * 0.16, t); p.blob(x, y - s * 0.62, s * 0.95, s * 0.17, t, { rough: 0.12, tex: 0.35 }); for (let i = -s * 0.85; i < s * 0.85; i += 2) p.dot(x + i, y - s * 0.62 - s * 0.17 * Math.sqrt(1 - (i / s) ** 2) - 1, t[4]); }
  if (kind === 'tubes') for (let i = -2; i <= 2; i++) { const h = s * (0.55 + hash(x, i) * 0.6), X = x + i * s * 0.22; p.limb(X, y + 1, X + i * 0.8, y - h, 4, 4.4, t); p.rect(X + i * 0.8 - 1, y - h, 3, 1, t[1]); p.rect(X + i * 0.8 - 2, y - h, 1, 1, t[5]); }
  if (kind === 'fan') for (let r = 1; r < s; r++) for (let a = -2.6; a < -0.55; a += 0.7 / r) { const e = noise(a * 5, x) * 0.25 + 0.8; if (r < s * e && (Math.sin(a * 17) > 0.2 || r % 4 === 0 || r > s * e - 2)) p.dot(x + Math.cos(a) * r, y + Math.sin(a) * r, t[r % 4 ? 3 : 4]); }
  if (kind === 'knobs') for (let i = 0; i < 9; i++) p.blob(x + (hash(i, x) - 0.5) * s * 1.2, y - hash(i, x + 1) * s * 0.55, s * 0.2, s * 0.22, t, { rough: 0.1, tex: 0.1, floor: y + 2 });
}
export const WEED: Record<PlantKind, (p: Pix, x: number, y: number, h: number, t: Tones, ph: number, seed: number) => void> = {
  grass: (p, x, y, h, t, ph, seed) => { for (let b = 0; b < 7; b++) { const H = h * (0.5 + hash(b, seed) * 0.5), X = x + (b - 3) * 1.7, lean = (b - 3) * 0.14, tn = b % 3; for (let j = 0; j < H; j++) { const k = j / H, dx = Math.sin(k * 2.4 + ph + b * 0.5) * k * 2.6 + lean * j * k; p.dot(X + dx, y - j, t[4 - tn]); if (k < 0.55) p.dot(X + dx + 1, y - j, t[tn === 2 ? 1 : 2]); } } },
  broad: (p, x, y, h, t, ph, seed) => { for (let j = 0; j < h; j++) { const k = j / h, dx = Math.sin(k * 2.6 + ph) * k * 4; p.dot(x + dx, y - j, t[2]); if (j > 3 && j % 6 === 0) for (const s of [-1, 1]) { const L = 4 + (1 - k) * 6 * (0.7 + hash(j, seed) * 0.5); for (let i = 1; i < L; i++) { const c = i / L, w = c < 0.2 || c > 0.85 ? 1 : c < 0.35 || c > 0.65 ? 2 : 3, Y = y - j - i * 0.5 + c * c * 3 + (s > 0 ? 2 : 0); for (let q = 0; q < w; q++) p.dot(x + dx + s * i, Y + q - (w > 2 ? 1 : 0), t[q === 0 ? (s < 0 ? 5 : 4) : q === w - 1 && w > 1 ? 2 : 3]); } } } },
  feather: (p, x, y, h, t, ph) => { for (let j = 0; j < h; j++) { const k = j / h, dx = Math.sin(k * 3 + ph) * k * 3.4, w = j % 3 === 0 ? (1 - k * k) * 4.2 + 0.6 : 0; p.dot(x + dx, y - j, t[2]); for (let i = 1; i <= w; i++) { p.dot(x + dx - i, y - j - (i >> 1), t[i > 2 ? 4 : 3]); p.dot(x + dx + i, y - j - (i >> 1), t[i > 2 ? 3 : 2]); } } },
  kelp: (p, x, y, h, t, ph, seed) => { for (let j = 0; j < h; j++) { const k = j / h, dx = Math.sin(k * 3.4 + ph) * k * 6; p.dot(x + dx, y - j, t[2]); p.dot(x + dx + 1, y - j, t[1]); if (j > 5 && j % 8 === 0) { const s = (j / 8) % 2 ? 1 : -1, L = 11 + hash(j, seed) * 4; p.rect(x + dx + s, y - j - 1, 2, 2, t[5]); for (let i = 2; i < L; i++) { const c = i / L, Y = y - j + Math.sin(c * 2.6 + ph + j) * 1.6 - i * 0.25, w = c > 0.85 ? 1 : c > 0.65 || c < 0.2 ? 2 : 3 + (i % 3 ? 0 : 1); for (let q = 0; q < w; q++) p.dot(x + dx + s * i, Y + q - (w >> 1), t[q === 0 ? 4 : q === w - 1 ? 2 : 3]); } } } },
  arms: (p, x, y, h, t, ph, seed) => { p.blob(x, y - h * 0.18, h * 0.62, h * 0.3, T('#c86878'), { rough: 0.05, tex: 0.1, floor: y + 1 }); for (let b = 0; b < 13; b++) { const a = (b - 6) / 6, H = h * (0.75 + hash(b, seed) * 0.35) * (1 - Math.abs(a) * 0.35); for (let j = 0; j < H; j++) { const k = j / H, X = x + a * h * 0.55 + a * k * 3 + Math.sin(ph + b * 0.8 + k * 2) * k * 1.8; p.dot(X, y - h * 0.3 - j, t[b % 2 ? 3 : 4]); p.dot(X + 1, y - h * 0.3 - j, t[2]); if (j > H - 2) { p.dot(X, y - h * 0.3 - j, t[5]); p.dot(X + 1, y - h * 0.3 - j, t[5]); } } } },
  stem: (p, x, y, h, t, ph) => { for (let j = 0; j < h; j++) { const k = j / h; p.dot(x + Math.sin(k * 3.1416) * Math.sin(ph + k) * 3, y - j, t[2]); } },
};
/** frames in one sway */
export const SWAY = 8;
/** A plant that sways, drawn frame by frame. */
export function plant(u: Under, kind: PlantKind, x: number, h: number, col: string, dark = 0, list = u.plants, y = u.floor(x) + 2): void {
  h = Math.max(6, Math.round(h)); const w = kind === 'kelp' ? 44 : kind === 'arms' ? h * 2 + 8 : 32, t = T(col, mix(u.look.water[2], '#081020', 0.4), dark), seed = Math.round(x * 7 + h);
  const p = new Pix(w * SWAY, h + 4);
  for (let i = 0; i < SWAY; i++) WEED[kind](p, w * (i + 0.5), h + 3, h, t, (i / SWAY) * 6.2832, seed);
  list.push({ c: p.canvas(u.grade), w, h: h + 4, x: Math.round(x - w / 2), y: Math.round(y - h - 3), ph: hash(seed) * SWAY });
}
/** Plants all along the floor. */
export function meadow(u: Under, kind: PlantKind, n: number, h: number, cols: string[], seed: number, from = 0, to = 1): void { for (let i = 0; i < n; i++) plant(u, kind, (from + ((i + hash(i, seed) * 0.9) / n) * (to - from)) * u.w, h * u.k * (0.55 + hash(i, seed + 1) * 0.6), cols[i % cols.length]); }
/** Big dark leaves close to the eye, in the lower corners. */
export function frame(u: Under, kind: PlantKind, h: number, col: string): void { [0.0, 0.05, 0.95, 1.0].forEach((x, i) => plant(u, kind, x * u.w + (i % 2 ? 4 : -2), h * u.k * (i % 2 ? 0.7 : 1), col, 0.72, u.front, u.h + 5)); }
/** A hot vent in the deep: a chimney with a glowing mouth, `H` high. */
export function chimney(p: Pix, x: number, y: number, H: number, wide = 1, seed = x): void { const t = T('#343c58'); for (let j = 0; j < H + 3; j++) { const w = (3 + (j / H) * 4 + noise(j * (H > 60 ? 0.13 : 0.5), seed) * 3) * wide; for (let i = -w; i <= w; i++) p.dot(x + i, y - H + j, t[i > w * 0.3 ? 1 : i < -w * 0.5 ? 4 : 3]); } p.rect(x - 2, y - H, 5, 1, C('#f88838')); }
/** Hazy plants or rocks far behind, to give the water depth. */
export function backweeds(u: Under, kind: PlantKind, n: number, h: number, col: string, seed: number, fog = 0.62): void { back(u, fog, (p) => { for (let i = 0; i < n; i++) { const x = ((i + hash(i, seed)) / n) * u.w; WEED[kind](p, x, u.floor(x) + 1, h * u.k * (0.5 + hash(i, seed + 1) * 0.6), T(col), hash(i) * 6, i + seed); } }); }
export function backhills(u: Under, h: number, freq: number, seed: number, fog: number): void { back(u, fog, (p) => { const t = T(u.look.water[2]); for (let x = 0; x < u.w; x++) { const y = u.bed - h * u.k * (0.35 + noise(x * freq, seed) * 0.65); for (let j = Math.round(y); j < u.bed + 8; j++) p.dot(x, j, t[j < y + 1.5 ? 3 : 2]); } }); }
export const SHELLS: [string, Record<string, string>][] = [['.o.o./oooo./ooooo/.ooo.', { o: '#e88c58' }], ['..s../.sws./swsws/.sss.', { s: '#d8b08c', w: '#f8ece0' }], ['.kpk./kpPpk/.kkk.', { k: '#3c2848', p: '#6c4880', P: '#a878b8' }], ['kk../kwwk/.kk.', { k: '#8c7860', w: '#e8dcc8' }]];
export function litter(u: Under, which: number[], n: number, seed: number): void { for (let i = 0; i < n; i++) { const [m, c] = SHELLS[which[i % which.length]], x = hash(i, seed) * u.w; stamp(u.p, m, c, x, u.floor(x) + 4 + hash(i, seed + 1) * (u.h - u.bed - 12)); } }

/** The floor of a battle: flat bands that grow towards you, a few short strokes in even rows, and nothing else, so the fish stand out. */
export function calmFloor(u: Under): void {
  const { p, look } = u, H = u.h - u.bed, sand = look.ground === 'sand', near = sand ? '#c08048' : '#30283c', band = [mix(look.floor, look.water[1], 0.42), mix(look.floor, look.water[1], 0.2), mix(look.floor, '#ffffff', sand ? 0.16 : 0.1), look.floor, mix(look.floor, near, sand ? 0.12 : 0.09), mix(look.floor, near, sand ? 0.24 : 0.18)].map(C), ends = [0.035, 0.1, 0.34, 0.64, 0.88, 9];
  const lo = C(mix(look.floor, near, sand ? 0.4 : 0.3)), hi = C(mix(look.floor, '#ffffff', sand ? 0.5 : 0.26));
  for (let x = 0; x < u.w; x++) { const y0 = u.floor(x); for (let y = y0; y < u.h; y++) { const k = (y - y0) / H + (dither(x, y) - 0.5) * 0.035; p.dot(x, y, y === y0 ? C(mix(look.floor, look.water[0], 0.5)) : band[ends.findIndex((e) => k < e)]); } }
  for (let j = 0, y = 7; y < H; j++) { // ripples: a shadow with a light lip
    const k = y / H, L = Math.round((sand ? 6 : 4) + k * (sand ? 13 : 8)), gap = L * (sand ? 3.4 : 5);
    for (let i = -1; i * gap < u.w; i++) { const x = Math.round((i + (j % 2) * 0.5 + (hash(i, j) - 0.5) * 0.3) * gap); if (hash(i, j + 50) > 0.75) continue; for (let q = 0; q < L; q++) { const e = Math.round(Math.sin((q / (L - 1)) * 3.1416) * (0.7 + k * 1.3)), Y = u.floor(x) + Math.round(y) - e; p.dot(x + q, Y, lo); if (q > 0 && q < L - 1) p.dot(x + q, Y - 1, hi); if (k > 0.5 && q > 1 && q < L - 2) p.dot(x + q, Y + 1, lo); } }
    y += 5 + k * 13;
  }
}
export function paintFloor(u: Under): void {
  const { p, look } = u, t = T(look.floor), H = u.h - u.bed;
  if (look.ground === 'none') return;
  if (u.wide) { calmFloor(u); return; }
  if (look.ground === 'stones') { stoneFloor(p, u.w, u.h, u.bed, u.floor, look.floor, look.water[1], look.lay); return; }
  for (let x = 0; x < u.w; x++) { const y0 = u.floor(x); for (let y = y0; y < u.h; y++) {
    const k = (y - y0) / H, top = y - y0;
    let c = top < 1 ? 5 : top < 2 ? 4 : 3;
    if (look.ground === 'sand' && top > 2) { const r = (y + noise(x * 0.09, 3) * 7 + Math.sin(x * 0.16 + y * 0.3)) / (3 + k * 3.4), f = r - Math.floor(r); c = f < 0.24 ? 4 : f > 0.76 ? 2 : 3; if (hash(x, y) > 0.985) c = 1; }
    if (look.ground === 'mud' && top > 1) { const e = 2.5 + noise(x * 0.12, 5) * 4, m = 9 + noise(x * 0.06, 8) * 7; c = top < e ? 4 : top < m ? 3 : dither(x, y) < (top - m) / (H * 1.1) ? 2 : 3; }
    p.dot(x, y, k > 0.72 + dither(x, y) * 0.3 ? t[Math.max(1, c - 1)] : t[c]);
  } }
  if (look.ground === 'mud') { // lumps, dents and small stones, bigger towards you
    const n = Math.round((u.w * H) / 95), own = C(look.water[2]) % 89;
    for (let i = 0; i < n; i++) { const k = hash(i, 31 + own), x = hash(i, 32 + own) * u.w, y = u.floor(x) + 4 + k * (H - 5), L = 2 + k * 6 + hash(i, 33) * 4, up = i % 3; for (let q = -L; q <= L; q++) { const e = 1 - (q / L) ** 2, yy = y - e * (0.8 + k); if (up) { p.dot(x + q, yy, t[4]); p.dot(x + q, yy + 1 + e * k, t[2]); } else if (e > 0.3) p.dot(x + q, y, t[2]); } }
    pebbles(p, u.w, H, u.floor, [mix(look.floor, '#a8a49c', 0.45), mix(look.floor, '#584c40', 0.4), mix(look.floor, '#a8a49c', 0.2)], look.lay ?? own % 5);
  }
  // the floor sinks into the colour of the water away from you
  const deep = C(look.water[1]); for (let x = 0; x < u.w; x++) for (let i = 0; i < 9; i++) { const y = u.floor(x) + i; p.dot(x, y, blend(p.at(x, y), deep, 0.5 * (1 - i / 9))); }
}

/** A trunk or post that stands in the water, from the surface to the floor. */
export function post(u: Under, x: number, w: number, col: string, crust: string[] = [], foot = 0): void {
  const t = T(col), y = u.floor(Math.max(0, Math.min(u.w - 1, Math.round(x)))) + 3; if (foot) bole(u.p, x, y, y, w, foot, t); else u.p.limb(x, 0, x, y, w, w, t);
  if (crust.length) for (let j = 2; j < y - 2; j++) for (let q = 0; q < w / 3; q++) if (hash(j, x + q * 9) > 0.45) u.p.dot(x - w / 2 + hash(j, x + 1 + q) * w, j, C(crust[Math.floor(hash(j, x + 2 + q) * crust.length)]));
}
/** The arching roots of a mangrove. */
export function props(p: Pix, x: number, y: number, down: number, n: number, wide: number, t: Tones, seed: number): void { for (let i = 0; i < n; i++) { const a = (i / (n - 1)) * 2 - 1, X = x + a * wide * (0.8 + hash(i, seed) * 0.4), y0 = y - (1 - Math.abs(a)) * 6 - hash(i, seed + 1) * 5; let px = x, py = y0; for (let k = 1; k <= 12; k++) { const q = k / 12, nx = x + (X - x) * Math.sin(q * 1.5708), ny = y0 + (down - y0) * (1 - Math.cos(q * 1.5708)) ; p.limb(px, py, nx, ny, 2.4, 2, t); px = nx; py = ny; } } }

// ---- wildlife ----
export const GULL = ['w.....w/.ww.ww./..gwg../...y...', '......./..gwg../.wwyww./w.....w'], CGULL = { w: '#ffffff', g: '#b8c4d4', y: '#f0b040' };
export const BIRD = ['k...k/.k.k./..k..', '...../kk.kk/..k..'], CB = { k: '#3c4468' };
export const DUCK = ['...gg.../..gkgyy./b..g..../bbwbbb../.bbbbbb.'], CDUCK = { g: '#2c7c54', k: '#101820', y: '#f0b838', b: '#94785c', w: '#d8c8b0' };
export const DUCKLING = ['..yy../..yko./yyyy../.yyy..'], CDL = { y: '#f8dc68', k: '#282028', o: '#f08c38' };
export const SAIL = ['.....w....../....ww....../....wwr...../...wwwrr..../...wwwrrr.../..wwwwrrrr../..wwwwrrrr../.wwwww....../......k...../bbbbbbbbbbbb/.bbbbbbbbbb.'], CSAIL = { w: '#fcfcf4', r: '#e85c48', k: '#6c5038', b: '#3c5c8c' };
export const SHIP = ['..........r...../......ww..r...../......wwwwww..../.k.k..wkwkww..../oooooooooooooooo/.kkkkkkkkkkkkkk./..kkkkkkkkkkkk..'], CSHIP = { r: '#d84840', w: '#f0f0e8', k: '#38445c', o: '#c86840' };
export const FRY = ['.ss./sSSs.s/.ssss./', '.ss.s/sSSss./.ss.s/'], FLASH = ['.wo./wwoow.w/.wwww./', '.wo.w/wwooww./.ww.w/'], BLUE = ['.bb./bybb.y/.bbby./', '.bb.y/bybbb./.bb.y/'];
export const TURTLE = ['....kkkk......./..kGgGgGk....../.kGgGgGgGksss../.kgGgGgGgkskss./..kkkkkkkk.ss../.ssss...ss...../ss.......ss..../', '....kkkk......./..kGgGgGk....../.kGgGgGgGksss../.kgGgGgGgkskss./..kkkkkkkk.ss../...sss.ss....../....ss..s....../'], CT = { k: '#3c3c28', g: '#6c7c3c', G: '#a0a050', s: '#98b068' };
export const JELLY = ['...pppp.../..pPPPPp../.pPPPPPPp./.pppppppp./..p.p.p.p./..p.p..p../...p.p.p../..p...p...', '...pppp.../..pPPPPp../..pPPPPp../..pppppp../...p.pp.../..p..p.p../..p.p..p../...p...p..'];
export const SEAL = ['..............kk../..kkkkkkkkkkkkgk./kkggggggggggggkgk/k.kkggggggggggggk/k...kkkkk.kkkkkk./......kk........./', '..............kk../k.kkkkkkkkkkkkgk./kkggggggggggggkgk/..kkggggggggggggk/....kkkkkk.kkkkk./.......kk......../'], CSEAL = { k: '#4c5868', g: '#8c98a8' };
export const HERON = ['..www.../.wkwyyy./..w...../..ww..../...ww.../..wwww../.wwwwww./wwwwww../...k.k../...k.k../...k.k..'], CH = { w: '#f8f8fc', k: '#38405c', y: '#f0b838' };
export const LEAF = ['.r./rRr/.r.', 'rr./.Rr/...'], CL = { r: '#c87038', R: '#e8a048' };
export const MACAW = ['r......b/.rr..bb./..rrrby./.....rwk/....b..../...bb', '......../..rrrby./.rr..rwk/r...bb../...bb...'], CM = { r: '#e03c34', b: '#3c74d8', y: '#f8d040', w: '#f8f8f8', k: '#282830' };
export const DRAGON = ['w...w./.w.w../bbbbbk/......', '....../wwwww./bbbbbk/......'], CDRAGON = { w: '#d8f0fc', b: '#3c8cd8', k: '#183058' };
export const BEAVER = ['.......kkk./.....kkbbwk/kk.kkbbbbbo/okkbbbbbbb.'], CBEAVER = { k: '#4c3020', b: '#8c5c38', w: '#f8f0e0', o: '#583828' };
export const OTTER = ['k.........../ob..bbb..kk./obbbllbbbkwk/.bbbbbbbbbbo/..bbbbbbbb..'], COTTER = { k: '#2c1c18', o: '#4c3428', b: '#7c5840', l: '#d8a878', w: '#f0e0c8' };
export const EAGLE = ['kkk.......kkk/..kkkk.kkkk../....kkkkk..../.....wko...../......k......', '............./...kkkkkkk.../.kkk.kkk.kkk./kk...wko...kk/......k......'], CEAGLE = { k: '#4c3830', w: '#f8f8f0', o: '#f0b030' };
export const PELICAN = ['..kkw...wkk./.....www..../oooywwwwww../...oo.ww....', '............/....wwwww.../oooywwwwwww./...ookk.kk..'], CPELICAN = { k: '#5c5460', w: '#c8b8a8', o: '#f0a858', y: '#f8e8a0' };
export const GATOR = ['...gg........gg..../.ggkggggggggggggg../gggggGgGgGgGgGgGggg'], CGATOR = { g: '#4c5c38', G: '#6c7c48', k: '#f0d040' };
export const FLYER = ['....ww..../...ww...../bbbbbbbb.b/.bssssbbb./...ww....b', '........../.wwww...../bbbbbbbb.b/.bssssbbb./.ww......b'], CFLYER = { w: '#d8ecfc', b: '#3c6cc0', s: '#d8e4f0' };
export const SPERM = ['.........................kk/kkkkkkkkkkkkkkk.........kkk/kkkkkkkkkkkkkkkkkkkk...kkk./kwkkkkkkkkkkkkkkkkkkkkkkk../kkkkkkkkkkkkkkkkkkkkkk...../..wwwwww..kkkkkkkk......../............kk............'];
export const HAMMER = ['.........k.........../k.......kkk.........k/kk..kkkkkkkkkkk....kk/kkkkkkkkkkkkkkkkkkkk./kk....kkkkkkkkk....kk./k......kk...........k'];
export const SAMPAN = ['.......yyyyy........../......yyyyyyy........./k.....y..k..y......../.kkbbbbbbbbbbbbbbbkkk./..kkbbbbbbbbbbbbbkkk..'], CSAMPAN = { y: '#d8b060', k: '#4c3428', b: '#8c5c3c' };
export const PENGUIN = 'kk../kwk./kyk./kwwk/kwwk/kwwk/.oo.', CPENGUIN = { k: '#38405c', w: '#f8f8f8', y: '#f8b838', o: '#f0a030' };
export const DIVER_P = ['......kk..../yokkkkkkkk../..wwwwwwwkk./...kk......k', '....kk....../yokkkkkkkk../..wwwwwwwkk./......kk...k'], CDIVER_P = { k: '#38405c', w: '#f0f4f8', y: '#f8b838', o: '#f8d868' };
export const MOOSE = 'h.h.h.h............./.hhhhh............../..hhkk............../.kkkkbbbbbbbbbbb..../kkkkbbbbbbbbbbbbb.../.k..bbbbbbbbbbbbbb../....bbbbbbbbbbbbb.b./....bb.bb...bb.bb..../....b...b...b...b..../....b...b...b...b..../....k...k...k...k....', CMOOSE = { h: '#d8bc8c', k: '#3c2c28', b: '#6c4c38' };
export const ROO = '..k......./.kbk....../.bbb....../..bb....../..bbb...../.kbbbb..../...bbbb.../...bbbb.../..kbkbbb../..kk..bbbk', CROO = { k: '#4c3028', b: '#b87c50' };
export const BUTTERFLY = ['bb.bb/bbkbb/.bkb.', '.b.b./.bkb./..k..'], CBUTTER = { b: '#48a8f8', k: '#182848' };
export const fly = (art: string[], col: Record<string, string>, y: number, v: number, n = 1, every = 0): Life => ({ kind: 'fly', art, col, y, v, n, every });
export const float = (art: string[], col: Record<string, string>, y: number, v: number, n = 1): Life => ({ kind: 'float', art, col, y, v, n });
export const shoal = (art: string[], col: Record<string, string>, y: number, v: number, n: number): Life => ({ kind: 'shoal', art, col, y, v, n });
export const drift = (art: string[], col: Record<string, string>, y: number, v: number, n = 1): Life => ({ kind: 'drift', art, col, y, v, n });
export const SILVER = { s: '#88a4b4', S: '#dcecf0' };
