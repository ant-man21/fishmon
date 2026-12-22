// Scenery for the fishing view, painted once per spot, time of day and screen
// size: sky, far shore, the water cut open, and what grows and lies in it.
// Each spot is a recipe at the bottom of this file. shore.ts moves it all.
import { mix } from '../art/color.ts';
import type { Time } from '../data/tackle.ts';
import { C, Pix, T, bandsTo, blend, dither, graded, hash, noise, stamp, type Grade, type Tones } from './pix.ts';

export const SKY: Record<Time, string[]> = { dawn: ['#6484d0', '#b8a8d8', '#fcc4b0', '#fff0bc'], day: ['#3484dc', '#68b4f0', '#b0e0f8', '#e4f8fc'], dusk: ['#382c74', '#8c4488', '#e86c74', '#fcc068'], night: ['#060a24', '#101c48', '#203468', '#3c5c94'] };
/** The colour of the light on everything above the water, and below it. */
export const AIR: Record<Time, Grade> = { dawn: [0.98, 0.88, 0.86, 14, 6, 8], day: [1, 1, 1, 0, 0, 0], dusk: [0.9, 0.7, 0.76, 16, 6, 18], night: [0.3, 0.38, 0.62, 4, 10, 30] };
/** The angler sits in lantern light, so they never get lost in the dark. */
export const LIT_AIR: Grade = [0.66, 0.62, 0.74, 12, 8, 22];
export const SEA: Record<Time, Grade> = { dawn: [0.96, 0.9, 0.9, 14, 6, 6], day: [1, 1, 1, 0, 0, 0], dusk: [0.64, 0.6, 0.84, 18, 8, 30], night: [0.24, 0.34, 0.56, 4, 10, 28] };
const CLOUD: Record<Time, string[]> = { dawn: ['#a888b8', '#a888b8', '#d8a0b4', '#f8c8b8', '#fce4c8', '#fff8e4'], day: ['#98bce0', '#98bce0', '#b8d4ec', '#e0f0f8', '#f8fcfc', '#ffffff'], dusk: ['#583878', '#583878', '#8c4880', '#d06c80', '#f49c78', '#fcd898'], night: ['#101a40', '#101a40', '#182450', '#24346a', '#3c5088', '#587098'] };
export const SUN: Record<Time, [number, number, number, string, string]> = { dawn: [0.74, 0.74, 9, '#fff8d0', '#fce0a0'], day: [0.8, 0.24, 8, '#fffff0', '#fff4b0'], dusk: [0.72, 0.78, 11, '#fff0a8', '#fca060'], night: [0.78, 0.26, 8, '#f8fcff', '#b8ccec'] };

type Ground = 'mud' | 'sand' | 'stones' | 'none';
export type Stand = 'dock' | 'bank' | 'boat' | 'ice';
export type PlantKind = 'grass' | 'broad' | 'feather' | 'kelp' | 'arms' | 'stem';
/** All frames of its sway side by side in `c`, each `w` wide. */
export interface Plant { c: HTMLCanvasElement; w: number; h: number; x: number; y: number; ph: number }
export interface Life { kind: 'fly' | 'float' | 'shoal' | 'drift'; art: string[]; col: Record<string, string>; /** share of the height it is in, and pixels per second */ y: number; v: number; n?: number; every?: number }
interface Look { water: [string, string, string]; floor: string; ground: Ground; stand: Stand; /** how high the waves go */ swell: number; rays: number; clouds?: number; grey?: number; far: (f: Far) => void; under: (u: Under) => void; life: Life[]; motes: string }

/** A piece of water with what lives in it: under the fishing view, and around a battle. */
export interface Water {
  id: string; time: Time; w: number; h: number; top: number;
  /** the cut edge of the water, the far edge of its surface, and the sea floor */
  surf: number; hz: number; bed: number;
  water: HTMLCanvasElement; shaft: HTMLCanvasElement; plants: Plant[]; front: Plant[]; glints: HTMLCanvasElement[]; net: HTMLCanvasElement[]; look: Look;
}
/** Everything a spot needs to be drawn. */
export interface Painted extends Water {
  key: string; left: number;
  sky: HTMLCanvasElement; far: HTMLCanvasElement; lights: HTMLCanvasElement; strip: HTMLCanvasElement; stand: HTMLCanvasElement;
  clouds: { c: HTMLCanvasElement; x: number; y: number; v: number }[]; anchor: Record<string, [number, number]>; sun: [number, number]; /** crest, light, water just under the surface, deep water */ edge: string[];
}

// ---- above the water ----
interface Far { p: Pix; lit: Pix; w: number; /** the waterline */ y: number; /** 1 for a tall sky, less for a low one */ k: number; air: string; night: boolean; mark: Record<string, [number, number]> }
const span = (f: Far, seed: number, step: number, each: (x: number, i: number) => void): void => { for (let i = -1; i * step < f.w + step; i++) each((i + hash(i, seed) * 0.8) * step, i); };

/** Rolling land; the slopes that face left catch the light. */
function hills(f: Far, col: string, base: number, amp: number, freq: number, seed: number, fog = 0, snow = 0): void {
  const t = T(col, f.air, fog), s = T('#eef6fc', f.air, fog * 0.7), h = (x: number) => (base + amp * (noise(x * freq, seed) * 0.75 + noise(x * freq * 3.1, seed + 5) * 0.25)) * f.k;
  for (let x = 0; x < f.w; x++) {
    const y = h(x), sl = h(x + 1.5) - h(x - 1.5);
    for (let j = 0; j < y; j++) { const up = j < 1, l = sl * 0.5 + (dither(x, j) - 0.5) * 0.35 + (up ? 0.5 : 0), top = snow && y - j > snow * f.k + (noise(x * 0.5, seed) - 0.5) * 5, c = top ? s : t; f.p.dot(x, f.y - y + j, c[l > 0.35 ? 4 : l < -0.25 ? 2 : 3]); }
  }
}
/** Sharp mountains: each has a lit and a shaded face, and snow that runs down the gullies. */
function peaks(f: Far, col: string, h: number, step: number, seed: number, fog = 0, snow = 0.45): void {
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
function palm(p: Pix, x: number, y: number, h: number, lean: number, t: Tones, wood: Tones): void {
  p.limb(x, y, x + lean, y - h, 2.4, 1.6, wood, lean * 0.3);
  const X = x + lean, Y = y - h, L = h * 0.5 + 4;
  for (const [i, a] of [[0, 0.5], [1, 2.64], [2, -0.05], [3, 3.2], [4, -0.7], [5, 3.85], [6, -1.5]] as const) for (let j = 0; j < L; j++) {
    const k = j / L, px = X + Math.cos(a) * j, py = Y + Math.sin(a) * j * 0.7 + k * k * L * 0.62;
    p.dot(px, py, t[i < 2 ? 2 : 4]); if (j % 2) { p.dot(px, py + 1, t[i < 2 ? 1 : 3]); p.dot(px, py + 2, t[2]); }
  }
  p.dot(X - 1, Y + 1, wood[1]); p.dot(X + 1, Y + 1, wood[1]);
}
/** A flat-topped tree of dry grassland. */
function acacia(p: Pix, x: number, y: number, h: number, t: Tones, wood: Tones): void {
  p.limb(x, y, x, y - h * 0.5, 2, 1.5, wood); p.limb(x, y - h * 0.5, x - h * 0.4, y - h * 0.85, 1.4, 1, wood); p.limb(x, y - h * 0.5, x + h * 0.38, y - h * 0.8, 1.4, 1, wood);
  p.blob(x - h * 0.36, y - h * 0.86, h * 0.42, h * 0.11, t, { rough: 0.25, tex: 0.4 }); p.blob(x + h * 0.36, y - h * 0.82, h * 0.4, h * 0.1, t, { rough: 0.25, tex: 0.4 }); p.blob(x, y - h * 0.95, h * 0.45, h * 0.12, t, { rough: 0.25, tex: 0.4, lit: 0.1 });
}
/** A line of trees or bushes along the water. */
function thicket(f: Far, col: string, h: number, step: number, seed: number, fog = 0): void {
  const t = T(col, f.air, fog), low = h * f.k * 0.42;
  for (let x = 0; x < f.w; x++) for (let j = 0; j < low; j++) f.p.dot(x, f.y - low + j, t[j > low * 0.55 ? 1 : 2]);
  span(f, seed, step, (x, i) => { const H = h * f.k * (0.6 + hash(i, seed + 3) * 0.4); f.p.blob(x, f.y - H * 0.55, step * 0.75, H * 0.5, t, { seed: i + seed, rough: 0.24, tex: 0.42, floor: f.y - 1 }); });
}
function reeds(f: Far, x0: number, n: number, h: number, seed: number, heads = true): void {
  const t = T('#7ca048', f.air, 0.08);
  for (let i = 0; i < n; i++) { const x = x0 + i * 2.3 + hash(i, seed) * 2, H = h * (0.6 + hash(i, seed + 1) * 0.4), l = (hash(i, seed + 2) - 0.5) * 5; f.p.limb(x, f.y + 1, x + l, f.y - H, 1, 1, i % 2 ? t : t.map((_, j) => t[Math.max(1, j - 1)])); if (heads && i % 3 === 0) f.p.rect(x + l * 0.8 - 0.5, f.y - H, 2, 4, C('#6c4428')); }
}
const LIT = '#fce078';
function house(f: Far, x: number, w: number, h: number, wall: string, roof: string, gable: boolean): void {
  const a = T(wall, f.air, 0.12), r = T(roof, f.air, 0.12), y = f.y - h, rh = gable ? Math.round(w * 0.36) : 3;
  f.p.rect(x, y, w, h, a[3]); f.p.rect(x + w - 2, y, 2, h, a[2]); f.p.rect(x, y, 1, h, a[4]); f.p.rect(x, y, w, 1, a[2]);
  for (let j = 0; j < rh; j++) { const o = gable ? (w / 2 + 1) * (1 - (j + 1) / rh) : 0; f.p.rect(x - 1 + o, y - rh + j, w + 2 - o * 2, 1, r[j === rh - 1 ? 2 : j % 2 ? 3 : 4]); }
  for (let j = y + 3; j < f.y - 3; j += 5) for (let i = x + 2; i < x + w - 3; i += 4) { const on = f.night && hash(i, j) > 0.35; (on ? f.lit : f.p).rect(i, j, 2, 2, C(on ? LIT : mix('#5878a0', f.air, 0.15))); f.p.rect(i, j + 2, 2, 1, a[2]); }
}
function lighthouse(f: Far, x: number, h: number): void {
  const w = T('#f4f0e8', f.air, 0.06), r = T('#d84c40', f.air, 0.06), y = f.y - h;
  for (let j = 6; j < h; j++) { const ww = 2 + (j / h) * 2.4, c = Math.floor((j - 6) / 5) % 2 ? r : w; for (let i = -ww; i <= ww; i++) f.p.dot(x + i, y + j, c[i > ww * 0.3 ? 2 : i < -ww * 0.4 ? 4 : 3]); }
  f.p.rect(x - 3, y + 5, 7, 1, C('#3c4058')); f.p.rect(x - 1, y + 2, 3, 3, C('#fff0a0')); if (f.night) f.lit.rect(x - 1, y + 2, 3, 3, C('#fffcd0')); f.p.rect(x - 2, y + 1, 5, 1, r[2]); f.p.rect(x - 1, y, 3, 1, r[3]);
  f.mark.beam = [x, y + 3];
}
function rocks(f: Far, x: number, n: number, r: number, col: string): void { const t = T(col, f.air, 0.05); for (let i = 0; i < n; i++) f.p.blob(x + i * r * 1.3 + hash(i, x) * 3, f.y + 1, r * (0.7 + hash(i, x + 1) * 0.7), r * (0.6 + hash(i, x + 2) * 0.8), t, { rough: 0.2, tex: 0.2, floor: f.y }); }

// ---- below the water ----
interface Under { p: Pix; w: number; /** depth of the water on screen, and of the floor */ h: number; bed: number; k: number; look: Look; grade: Grade; floor: (x: number) => number; plants: Plant[]; front: Plant[]; lit: Pix; /** a floor that comes all the way towards you, for battles */ wide?: boolean }
/** A piece of the scene painted on its own and set back into the haze. */
function back(u: Under, fog: number, paint: (p: Pix) => void): void { const p = new Pix(u.w, u.h); paint(p); u.p.put(p, 0, 0, fog); }
function boulder(u: Under, x: number, r: number, col: string, moss = '', p = u.p, sink = 0.35): void {
  const y = u.floor(x) + r * sink, t = T(col);
  p.blob(x, y - r * 0.5, r * 1.35, r, t, { rough: 0.18, tex: 0.16, grain: 2, floor: u.floor(x) + 3 });
  if (moss) { const m = T(moss); for (let i = -r * 1.1; i < r * 0.9; i++) { const d = Math.round(1.5 + noise(i * 0.6, x) * 3); for (let j = 0; j < d; j++) { const yy = Math.round(y - r * 0.5 - Math.sqrt(Math.max(0, 1 - (i / (r * 1.3)) ** 2)) * r) + j; if (p.at(Math.round(x + i), yy)) p.dot(x + i, yy, m[j === 0 ? 4 : 3]); } } }
}
function log(u: Under, x: number, len: number, r: number, tilt: number): void {
  const t = T('#7c5838'), y = u.floor(x) - r * 0.6;
  u.p.limb(x, y, x + len, y - len * tilt, r * 2, r * 1.7, t); u.p.limb(x + len * 0.35, y - len * tilt * 0.35 - r, x + len * 0.28, y - r - 11 * u.k, 2.4, 1, t); u.p.limb(x + len * 0.7, y - len * tilt * 0.7 - r, x + len * 0.82, y - r - len * tilt - 9 * u.k, 2.4, 1, t);
  for (let i = 0; i < len * 0.8; i++) if (hash(i, x) > 0.72) u.p.rect(x + i, y - i * tilt + (hash(i, 3) - 0.5) * r, 3, 1, t[2]); else if (hash(i, x + 5) > 0.75) u.p.dot(x + i, y - i * tilt - r, C('#6c9c48'));
  u.p.blob(x, y, r * 0.8, r * 1.05, T('#c09060'), { rough: 0.05, tex: 0 }); u.p.blob(x, y, r * 0.4, r * 0.6, T('#7c5838'), { rough: 0.05, tex: 0 });
}
/** Branches that split and split again: sunken trees, roots, staghorn coral. */
function branch(p: Pix, x: number, y: number, a: number, len: number, w: number, t: Tones, seed: number, depth = 3, spread = 0.55): void {
  const X = x + Math.cos(a) * len, Y = y + Math.sin(a) * len;
  p.limb(x, y, X, Y, w, Math.max(1, w * 0.7), t, (hash(seed) - 0.5) * 2);
  if (depth) for (let i = 0; i < 2; i++) branch(p, X, Y, a + (i ? 1 : -1) * spread * (0.6 + hash(seed, i) * 0.8), len * (0.62 + hash(seed, i + 3) * 0.24), Math.max(1, w * 0.7), t, seed * 2 + i + 1, depth - 1, spread);
}
type CoralKind = 'horn' | 'brain' | 'table' | 'tubes' | 'fan' | 'knobs';
function coral(u: Under, x: number, kind: CoralKind, s: number, col: string, p = u.p, y = u.floor(x)): void {
  const t = T(col);
  if (kind === 'horn') for (let i = -2; i <= 2; i++) branch(p, x + i * s * 0.16, y + 1, -1.57 + i * 0.32, s * 0.4, 2.4, t, x + i * 7, 2, 0.5);
  if (kind === 'brain') { p.blob(x, y - s * 0.28, s * 0.62, s * 0.46, t, { rough: 0.05, tex: 0, floor: y + 2 }); for (let j = -s * 0.7; j < 2; j++) for (let i = -s * 0.6; i < s * 0.6; i++) { const c = p.at(Math.round(x + i), Math.round(y + j)), k = t.indexOf(c); if (k > 1 && Math.sin(i * 1.15 + Math.sin(j * 0.9 + x) * 1.7) > 0.45) p.dot(x + i, y + j, t[k - 1]); } }
  if (kind === 'table') { p.limb(x, y, x, y - s * 0.55, s * 0.24, s * 0.16, t); p.blob(x, y - s * 0.62, s * 0.95, s * 0.17, t, { rough: 0.12, tex: 0.35 }); for (let i = -s * 0.85; i < s * 0.85; i += 2) p.dot(x + i, y - s * 0.62 - s * 0.17 * Math.sqrt(1 - (i / s) ** 2) - 1, t[4]); }
  if (kind === 'tubes') for (let i = -2; i <= 2; i++) { const h = s * (0.55 + hash(x, i) * 0.6), X = x + i * s * 0.22; p.limb(X, y + 1, X + i * 0.8, y - h, 4, 4.4, t); p.rect(X + i * 0.8 - 1, y - h, 3, 1, t[1]); p.rect(X + i * 0.8 - 2, y - h, 1, 1, t[5]); }
  if (kind === 'fan') for (let r = 1; r < s; r++) for (let a = -2.6; a < -0.55; a += 0.7 / r) { const e = noise(a * 5, x) * 0.25 + 0.8; if (r < s * e && (Math.sin(a * 17) > 0.2 || r % 4 === 0 || r > s * e - 2)) p.dot(x + Math.cos(a) * r, y + Math.sin(a) * r, t[r % 4 ? 3 : 4]); }
  if (kind === 'knobs') for (let i = 0; i < 9; i++) p.blob(x + (hash(i, x) - 0.5) * s * 1.2, y - hash(i, x + 1) * s * 0.55, s * 0.2, s * 0.22, t, { rough: 0.1, tex: 0.1, floor: y + 2 });
}
const WEED: Record<PlantKind, (p: Pix, x: number, y: number, h: number, t: Tones, ph: number, seed: number) => void> = {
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
function plant(u: Under, kind: PlantKind, x: number, h: number, col: string, dark = 0, list = u.plants, y = u.floor(x) + 2): void {
  h = Math.max(6, Math.round(h)); const w = kind === 'kelp' ? 44 : kind === 'arms' ? h * 2 + 8 : 32, t = T(col, mix(u.look.water[2], '#081020', 0.4), dark), seed = Math.round(x * 7 + h);
  const p = new Pix(w * SWAY, h + 4);
  for (let i = 0; i < SWAY; i++) WEED[kind](p, w * (i + 0.5), h + 3, h, t, (i / SWAY) * 6.2832, seed);
  list.push({ c: p.canvas(u.grade), w, h: h + 4, x: Math.round(x - w / 2), y: Math.round(y - h - 3), ph: hash(seed) * SWAY });
}
/** Plants all along the floor. */
function meadow(u: Under, kind: PlantKind, n: number, h: number, cols: string[], seed: number, from = 0, to = 1): void { for (let i = 0; i < n; i++) plant(u, kind, (from + ((i + hash(i, seed) * 0.9) / n) * (to - from)) * u.w, h * u.k * (0.55 + hash(i, seed + 1) * 0.6), cols[i % cols.length]); }
/** Big dark leaves close to the eye, in the lower corners. */
function frame(u: Under, kind: PlantKind, h: number, col: string): void { [0.0, 0.05, 0.95, 1.0].forEach((x, i) => plant(u, kind, x * u.w + (i % 2 ? 4 : -2), h * u.k * (i % 2 ? 0.7 : 1), col, 0.72, u.front, u.h + 5)); }
/** Hazy plants or rocks far behind, to give the water depth. */
function backweeds(u: Under, kind: PlantKind, n: number, h: number, col: string, seed: number, fog = 0.62): void { back(u, fog, (p) => { for (let i = 0; i < n; i++) { const x = ((i + hash(i, seed)) / n) * u.w; WEED[kind](p, x, u.floor(x) + 1, h * u.k * (0.5 + hash(i, seed + 1) * 0.6), T(col), hash(i) * 6, i + seed); } }); }
function backhills(u: Under, h: number, freq: number, seed: number, fog: number): void { back(u, fog, (p) => { const t = T(u.look.water[2]); for (let x = 0; x < u.w; x++) { const y = u.bed - h * u.k * (0.35 + noise(x * freq, seed) * 0.65); for (let j = Math.round(y); j < u.bed + 8; j++) p.dot(x, j, t[j < y + 1.5 ? 3 : 2]); } }); }
const SHELLS: [string, Record<string, string>][] = [['.o.o./oooo./ooooo/.ooo.', { o: '#e88c58' }], ['..s../.sws./swsws/.sss.', { s: '#d8b08c', w: '#f8ece0' }], ['.kpk./kpPpk/.kkk.', { k: '#3c2848', p: '#6c4880', P: '#a878b8' }], ['kk../kwwk/.kk.', { k: '#8c7860', w: '#e8dcc8' }]];
function litter(u: Under, which: number[], n: number, seed: number): void { for (let i = 0; i < n; i++) { const [m, c] = SHELLS[which[i % which.length]], x = hash(i, seed) * u.w; stamp(u.p, m, c, x, u.floor(x) + 4 + hash(i, seed + 1) * (u.h - u.bed - 12)); } }

/** The floor of a battle: flat bands that grow towards you, a few short strokes in even rows, and nothing else, so the fish stand out. */
function calmFloor(u: Under): void {
  const { p, look } = u, H = u.h - u.bed, sand = look.ground === 'sand', near = sand ? '#c08048' : '#30283c', band = [mix(look.floor, look.water[1], 0.42), mix(look.floor, look.water[1], 0.2), mix(look.floor, '#ffffff', sand ? 0.16 : 0.1), look.floor, mix(look.floor, near, sand ? 0.12 : 0.09), mix(look.floor, near, sand ? 0.24 : 0.18)].map(C), ends = [0.035, 0.1, 0.34, 0.64, 0.88, 9];
  const lo = C(mix(look.floor, near, sand ? 0.4 : 0.3)), hi = C(mix(look.floor, '#ffffff', sand ? 0.5 : 0.26));
  for (let x = 0; x < u.w; x++) { const y0 = u.floor(x); for (let y = y0; y < u.h; y++) { const k = (y - y0) / H + (dither(x, y) - 0.5) * 0.035; p.dot(x, y, y === y0 ? C(mix(look.floor, look.water[0], 0.5)) : band[ends.findIndex((e) => k < e)]); } }
  for (let j = 0, y = 7; y < H; j++) { // ripples: a shadow with a light lip
    const k = y / H, L = Math.round((sand ? 6 : 4) + k * (sand ? 13 : 8)), gap = L * (sand ? 3.4 : 5);
    for (let i = -1; i * gap < u.w; i++) { const x = Math.round((i + (j % 2) * 0.5 + (hash(i, j) - 0.5) * 0.3) * gap); if (hash(i, j + 50) > 0.75) continue; for (let q = 0; q < L; q++) { const e = Math.round(Math.sin((q / (L - 1)) * 3.1416) * (0.7 + k * 1.3)), Y = u.floor(x) + Math.round(y) - e; p.dot(x + q, Y, lo); if (q > 0 && q < L - 1) p.dot(x + q, Y - 1, hi); if (k > 0.5 && q > 1 && q < L - 2) p.dot(x + q, Y + 1, lo); } }
    y += 5 + k * 13;
  }
}
function paintFloor(u: Under): void {
  const { p, look } = u, t = T(look.floor), H = u.h - u.bed;
  if (look.ground === 'none') return;
  if (u.wide) { calmFloor(u); return; }
  for (let x = 0; x < u.w; x++) { const y0 = u.floor(x); for (let y = y0; y < u.h; y++) {
    const k = (y - y0) / H, top = y - y0;
    let c = top < 1 ? 5 : top < 2 ? 4 : 3;
    if (look.ground === 'sand' && top > 2) { const r = (y + noise(x * 0.09, 3) * 7 + Math.sin(x * 0.16 + y * 0.3)) / (3 + k * 3.4), f = r - Math.floor(r); c = f < 0.24 ? 4 : f > 0.76 ? 2 : 3; if (hash(x, y) > 0.985) c = 1; }
    if (look.ground === 'mud' && top > 1) { const e = 2.5 + noise(x * 0.12, 5) * 4, m = 9 + noise(x * 0.06, 8) * 7; c = top < e ? 4 : top < m ? 3 : dither(x, y) < (top - m) / (H * 1.1) ? 2 : 3; }
    if (look.ground === 'stones' && top > 1) c = 1;
    p.dot(x, y, k > 0.72 + dither(x, y) * 0.3 ? t[Math.max(1, c - 1)] : t[c]);
  } }
  if (look.ground === 'mud') { // lumps, dents and small stones, bigger towards you
    const n = Math.round((u.w * H) / 95);
    for (let i = 0; i < n; i++) { const k = hash(i, 31), x = hash(i, 32) * u.w, y = u.floor(x) + 4 + k * (H - 5), L = 2 + k * 6 + hash(i, 33) * 4, up = i % 3; for (let q = -L; q <= L; q++) { const e = 1 - (q / L) ** 2, yy = y - e * (0.8 + k); if (up) { p.dot(x + q, yy, t[4]); p.dot(x + q, yy + 1 + e * k, t[2]); } else if (e > 0.3) p.dot(x + q, y, t[2]); } }
    for (let i = 0; i < n * 0.3; i++) { const k = hash(i, 41), x = hash(i, 42) * u.w; p.blob(x, u.floor(x) + 4 + k * (H - 6), 1.2 + k * 2, 0.9 + k * 1.2, T(mix(look.floor, i % 2 ? '#a8a49c' : '#584c40', 0.45)), { rough: 0.1, tex: 0.1 }); }
  }
  const rows = H < 70 ? 9 : Math.round(H / 8); // a deep floor needs more and bigger ones
  if (look.ground === 'stones') for (let j = 0; j < rows; j++) { const k = (j / (rows - 1)) ** (H < 70 ? 1 : 1.2), r = 2.6 + k * (4.4 + Math.max(0, H - 70) * 0.05); for (let i = -1; i * r * 1.9 < u.w + 9; i++) { const x = (i + (j % 2) * 0.5) * r * 1.9 + hash(i, j) * r, y = u.bed + 1 + k * (H - 2) + hash(i, j + 9) * 3, c = ['#a8a090', '#8c8c8c', '#b89c78', '#74808c', '#98a08c'][Math.floor(hash(i, j + 20) * 5)]; p.blob(x, Math.max(y, u.floor(x) + r * 0.5), r * (0.85 + hash(i, j + 4) * 0.5), r * 0.72, T(mix(c, look.floor, 0.35)), { rough: 0.1, tex: 0.12 }); } }
  // the floor sinks into the colour of the water away from you
  const deep = C(look.water[1]); for (let x = 0; x < u.w; x++) for (let i = 0; i < 9; i++) { const y = u.floor(x) + i; p.dot(x, y, blend(p.at(x, y), deep, 0.5 * (1 - i / 9))); }
}

// ---- wildlife ----
const GULL = ['w.....w/.ww.ww./..gwg../...y...', '......./..gwg../.wwyww./w.....w'], CGULL = { w: '#ffffff', g: '#b8c4d4', y: '#f0b040' };
export const BIRD = ['k...k/.k.k./..k..', '...../kk.kk/..k..'], CB = { k: '#3c4468' };
const DUCK = ['...gg.../..gkgyy./b..g..../bbwbbb../.bbbbbb.'], CDUCK = { g: '#2c7c54', k: '#101820', y: '#f0b838', b: '#94785c', w: '#d8c8b0' };
export const DUCKLING = ['..yy../..yko./yyyy../.yyy..'], CDL = { y: '#f8dc68', k: '#282028', o: '#f08c38' };
const SAIL = ['.....w....../....ww....../....wwr...../...wwwrr..../...wwwrrr.../..wwwwrrrr../..wwwwrrrr../.wwwww....../......k...../bbbbbbbbbbbb/.bbbbbbbbbb.'], CSAIL = { w: '#fcfcf4', r: '#e85c48', k: '#6c5038', b: '#3c5c8c' };
const SHIP = ['..........r...../......ww..r...../......wwwwww..../.k.k..wkwkww..../oooooooooooooooo/.kkkkkkkkkkkkkk./..kkkkkkkkkkkk..'], CSHIP = { r: '#d84840', w: '#f0f0e8', k: '#38445c', o: '#c86840' };
const FRY = ['.ss./sSSs.s/.ssss./', '.ss.s/sSSss./.ss.s/'], FLASH = ['.wo./wwoow.w/.wwww./', '.wo.w/wwooww./.ww.w/'], BLUE = ['.bb./bybb.y/.bbby./', '.bb.y/bybbb./.bb.y/'];
const TURTLE = ['....kkkk......./..kGgGgGk....../.kGgGgGgGksss../.kgGgGgGgkskss./..kkkkkkkk.ss../.ssss...ss...../ss.......ss..../', '....kkkk......./..kGgGgGk....../.kGgGgGgGksss../.kgGgGgGgkskss./..kkkkkkkk.ss../...sss.ss....../....ss..s....../'], CT = { k: '#3c3c28', g: '#6c7c3c', G: '#a0a050', s: '#98b068' };
const JELLY = ['...pppp.../..pPPPPp../.pPPPPPPp./.pppppppp./..p.p.p.p./..p.p..p../...p.p.p../..p...p...', '...pppp.../..pPPPPp../..pPPPPp../..pppppp../...p.pp.../..p..p.p../..p.p..p../...p...p..'];
const SEAL = ['..............kk../..kkkkkkkkkkkkgk./kkggggggggggggkgk/k.kkggggggggggggk/k...kkkkk.kkkkkk./......kk........./', '..............kk../k.kkkkkkkkkkkkgk./kkggggggggggggkgk/..kkggggggggggggk/....kkkkkk.kkkkk./.......kk......../'], CSEAL = { k: '#4c5868', g: '#8c98a8' };
const HERON = ['..www.../.wkwyyy./..w...../..ww..../...ww.../..wwww../.wwwwww./wwwwww../...k.k../...k.k../...k.k..'], CH = { w: '#f8f8fc', k: '#38405c', y: '#f0b838' };
const LEAF = ['.r./rRr/.r.', 'rr./.Rr/...'], CL = { r: '#c87038', R: '#e8a048' };
const MACAW = ['r......b/.rr..bb./..rrrby./.....rwk/....b..../...bb', '......../..rrrby./.rr..rwk/r...bb../...bb...'], CM = { r: '#e03c34', b: '#3c74d8', y: '#f8d040', w: '#f8f8f8', k: '#282830' };
const fly = (art: string[], col: Record<string, string>, y: number, v: number, n = 1, every = 0): Life => ({ kind: 'fly', art, col, y, v, n, every });
const float = (art: string[], col: Record<string, string>, y: number, v: number, n = 1): Life => ({ kind: 'float', art, col, y, v, n });
const shoal = (art: string[], col: Record<string, string>, y: number, v: number, n: number): Life => ({ kind: 'shoal', art, col, y, v, n });
const drift = (art: string[], col: Record<string, string>, y: number, v: number, n = 1): Life => ({ kind: 'drift', art, col, y, v, n });
const SILVER = { s: '#88a4b4', S: '#dcecf0' };

// ---- the spots ----
export const LOOKS: Record<string, Look> = {
  pond: {
    water: ['#98d0a0', '#4c9880', '#1c5c5c'], floor: '#847848', ground: 'mud', stand: 'dock', swell: 0.7, rays: 0.8, motes: '#d8f0b0',
    far: (f) => {
      hills(f, '#7cb868', 17, 9, 0.018, 3, 0.42); hills(f, '#94bc50', 10, 8, 0.022, 8, 0.2);
      for (let i = 0; i < 4; i++) for (let x = 0; x < f.w; x++) { const y = f.y - 4 - i * 2.6 * f.k - noise(x * 0.022, 8) * 3; if ((x + i * 9) % 46 < 26) f.p.dot(x, y, T('#c8b850', f.air, 0.2)[i % 2 ? 3 : 4]); }
      const x = Math.round(f.w * 0.44), y = f.y - 5, r = T('#c84438', f.air, 0.08), g = T('#8c98a4', f.air, 0.08);
      f.p.rect(x, y - 11, 17, 11, r[3]); f.p.rect(x + 13, y - 11, 4, 11, r[2]); for (let i = 1; i < 17; i += 3) f.p.rect(x + i, y - 11, 1, 11, r[2]);
      for (let j = 0; j < 7; j++) { const o = j < 3 ? 5 - j * 1.5 : (6 - j) * 0.6; f.p.rect(x - 1 + o, y - 17 + j, 19 - o * 2, 1, g[j % 2 ? 3 : 4]); }
      f.p.rect(x + 5, y - 7, 6, 7, C('#f4ece0')); f.p.rect(x + 6, y - 6, 4, 6, r[1]); f.p.rect(x + 7, y - 14, 2, 2, C(f.night ? LIT : '#4c2430')); if (f.night) f.lit.rect(x + 7, y - 14, 2, 2, C(LIT));
      f.p.limb(x + 21, y, x + 21, y - 15, 5, 5, g); f.p.blob(x + 21, y - 15, 3, 2.4, g, { rough: 0, tex: 0 });
      const m = x - 17; f.p.limb(m - 3, y, m, y - 17, 1, 1, g); f.p.limb(m + 3, y, m, y - 17, 1, 1, g); f.p.limb(m - 2, y - 6, m + 2, y - 6, 1, 1, g); f.mark.mill = [m, y - 18];
      for (let i = 0; i < f.w; i += 7) if (i < x - 3 || i > x + 26) { f.p.rect(i, f.y - 7, 1, 4, C('#f0e8d8')); f.p.rect(i, f.y - 6, 7, 1, C('#d8ccb8')); }
      tree(f.p, f.w * 0.79, f.y - 1, 27 * f.k, T('#5c9c3c', f.air, 0.05), T('#7c5838'), 5, 1.25); tree(f.p, f.w * 0.94, f.y, 21 * f.k, T('#488c44', f.air, 0.05), T('#7c5838'), 9, 1.2); tree(f.p, f.w * 0.27, f.y - 1, 17 * f.k, T('#6ca444', f.air, 0.1), T('#7c5838'), 2, 1.2);
      thicket(f, '#5c9844', 7, 9, 4); reeds(f, f.w * 0.9, 9, 17 * f.k, 4); reeds(f, f.w * 0.62, 5, 11 * f.k, 6);
    },
    under: (u) => {
      backhills(u, 26, 0.03, 4, 0.5); backweeds(u, 'broad', 11, 58, '#3c8858', 3); backweeds(u, 'feather', 9, 38, '#4c9c58', 7, 0.45); paintFloor(u);
      log(u, u.w * 0.5, 46 * u.k + 14, 4.4 * u.k + 1, 0.12); boulder(u, u.w * 0.27, 6 * u.k + 2, '#808868', '#5c9850'); litter(u, [3, 3], 4, 5);
      meadow(u, 'feather', 9, 34, ['#5cac50', '#489c54', '#78b84c'], 1); meadow(u, 'broad', 6, 48, ['#4c9c50', '#68a848'], 8, 0.42, 1); meadow(u, 'grass', 8, 15, ['#7cb850', '#58a04c'], 6);
      for (const x of [0.66, 0.74, 0.85, 0.93]) plant(u, 'stem', x * u.w, u.floor(x * u.w), '#5c9850'); frame(u, 'broad', 44, '#3c8048');
    },
    life: [float(DUCK, CDUCK, 0, -5), float(DUCKLING, CDL, 0.05, -5, 3), fly(BIRD, CB, 0.35, 9, 3), shoal(FRY, { s: '#7c9468', S: '#c8dc98' }, 0.3, 9, 9)],
  },
  creek: {
    water: ['#b4ecd8', '#5cb4b0', '#2c7888'], floor: '#98907c', ground: 'stones', stand: 'bank', swell: 1.2, rays: 1, motes: '#e0f8f0',
    far: (f) => {
      hills(f, '#68a878', 28, 10, 0.02, 2, 0.45); thicket(f, '#4c9450', 27, 13, 7, 0.22);
      for (let i = 0; i < 9; i++) { const x = hash(i, 4) * f.w; f.p.limb(x, f.y, x + 1, f.y - 21 * f.k, 2, 1.4, T('#e8e4d8', f.air, 0.1)); for (let j = 0; j < 5; j++) f.p.rect(x - 0.5, f.y - 3 - j * 4 * f.k, 2, 1, C('#4c4848')); }
      span(f, 12, 21, (x, i) => tree(f.p, x, f.y, (22 + hash(i, 3) * 8) * f.k, T(['#5ca444', '#78b040', '#48944c'][(i + 9) % 3], f.air, 0.06), T('#70543c'), i * 3 + 1, 1.15));
      const a = T('#a8a098', f.air, 0.05), x = f.w * 0.5, w = 19; // a stone footbridge
      for (let i = -w; i <= w; i++) { const y = f.y - 11 + (i * i) / 60; for (let j = 0; j < 5; j++) f.p.dot(x + i, y + j, a[j === 0 ? 4 : (i + (j >> 1) * 3) % 5 === 0 ? 1 : 3]); if (Math.abs(i) > w - 7) f.p.rect(x + i, y + 4, 1, f.y - y - 4, a[(i + 40) % 4 ? 3 : 2]); if (i % 6 === 0) f.p.rect(x + i, y - 4, 1, 4, C('#70543c')); f.p.dot(x + i, y - 4, C('#8c6c4c')); }
      rocks(f, f.w * 0.72, 4, 4, '#98a098'); rocks(f, f.w * 0.3, 2, 3, '#8c9490'); thicket({ ...f, w: f.w * 0.2 }, '#5c9c40', 8, 8, 3);
    },
    under: (u) => {
      backhills(u, 30, 0.05, 9, 0.5); back(u, 0.5, (p) => { for (let i = 0; i < 6; i++) boulder(u, ((i + hash(i, 2)) / 6) * u.w, (9 + hash(i, 3) * 13) * u.k, '#788890', '', p); }); paintFloor(u);
      boulder(u, u.w * 0.9, 25 * u.k, '#8c948c', '#6ca050'); boulder(u, u.w * 0.75, 12 * u.k, '#a09c90', '#6ca050'); boulder(u, u.w * 0.38, 9 * u.k, '#98988c', '#78a854'); litter(u, [1, 3], 5, 8);
      meadow(u, 'grass', 7, 17, ['#6cac50', '#509c58'], 5, 0.15, 0.95); meadow(u, 'feather', 3, 24, ['#5ca45c'], 2, 0.45, 0.72); frame(u, 'grass', 34, '#3c7c50');
    },
    life: [fly(BIRD, CB, 0.25, 12, 2), drift(LEAF, CL, 0.2, 13, 3), shoal(FRY, SILVER, 0.45, -14, 11)],
  },
  lake: {
    water: ['#9cdcec', '#3c8cc0', '#184c88'], floor: '#808c58', ground: 'mud', stand: 'dock', swell: 1.2, rays: 1, motes: '#d0ecf8',
    far: (f) => {
      hills(f, '#7098b8', 25, 15, 0.014, 6, 0.5); hills(f, '#5c9484', 16, 11, 0.02, 11, 0.32); thicket(f, '#44845c', 12, 8, 3, 0.15);
      span(f, 4, 6.5, (x, i) => { if (hash(i, 8) > 0.25) pine(f.p, x, f.y, (9 + hash(i, 5) * 11) * f.k, T(i % 2 ? '#2c6c50' : '#3c7c50', f.air, 0.1)); });
      const x = Math.round(f.w * 0.57), w = T('#a87048', f.air, 0.05); // a log cabin with its own small dock
      f.p.rect(x, f.y - 9, 15, 9, w[3]); for (let j = 1; j < 9; j += 2) f.p.rect(x, f.y - j, 15, 1, w[2]); for (let j = 0; j < 6; j++) f.p.rect(x - 2 + j * 1.3, f.y - 9 - j, 19 - j * 2.6, 1, T('#486c54')[j % 2 ? 3 : 4]); f.p.rect(x + 11, f.y - 17, 2, 5, C('#887068'));
      (f.night ? f.lit : f.p).rect(x + 3, f.y - 7, 3, 3, C(f.night ? LIT : '#a8d0e0')); f.p.rect(x + 9, f.y - 7, 3, 7, w[1]); f.p.rect(x + 15, f.y - 2, 9, 1, w[4]); f.mark.smoke = [x + 12, f.y - 18]; rocks(f, f.w * 0.86, 3, 3, '#8c98a0');
    },
    under: (u) => {
      backhills(u, 34, 0.025, 2, 0.45); backweeds(u, 'broad', 12, 66, '#3c8464', 5); paintFloor(u);
      const t = T('#8c7454'), x = u.w * 0.93; branch(u.p, x, u.floor(x) + 2, -1.95, 27 * u.k, 5, t, 6, 4, 0.5); // a drowned tree
      boulder(u, u.w * 0.2, 13 * u.k, '#8c9490', '#6c9c50'); boulder(u, u.w * 0.31, 7 * u.k, '#a09c90'); boulder(u, u.w * 0.7, 9 * u.k, '#808c90', '#6c9c50'); litter(u, [3, 1], 5, 2);
      meadow(u, 'broad', 9, 62, ['#5ca448', '#44944c', '#78ac40'], 4, 0.05, 0.98); meadow(u, 'feather', 7, 32, ['#4c9c58', '#68ac50'], 9); meadow(u, 'grass', 7, 13, ['#7cb04c'], 3); frame(u, 'broad', 46, '#2c7050');
    },
    life: [float(SAIL, CSAIL, 0, 3.5), fly(BIRD, CB, 0.25, -10, 5), shoal(FRY, SILVER, 0.3, 12, 13)],
  },
  pier: {
    water: ['#98e4dc', '#3c9cbc', '#185c8c'], floor: '#dcc08c', ground: 'sand', stand: 'dock', swell: 1.8, rays: 1, motes: '#e8fcf8',
    far: (f) => {
      hills(f, '#88a898', 14, 10, 0.02, 4, 0.5);
      for (let x = -4, i = 0; x < f.w * 0.74; i++) { const w = 10 + Math.floor(hash(i, 2) * 8); house(f, x, w, Math.round((9 + hash(i, 40) * 13) * f.k), ['#e8b8a0', '#a8c8d8', '#f0dca8', '#d8a0a0', '#b8d0a8', '#e8e0d8'][i % 6], ['#c05848', '#7c5c78', '#50789c'][i % 3], hash(i, 7) > 0.35); x += w + 1; }
      f.p.rect(0, f.y - 3, f.w * 0.78, 3, C('#b0a498')); f.p.rect(0, f.y - 3, f.w * 0.78, 1, C('#dcd4c4')); rocks(f, f.w * 0.78, 7, 3.4, '#8c9098'); lighthouse(f, Math.round(f.w * 0.88), 32 * f.k);
    },
    under: (u) => {
      backhills(u, 20, 0.03, 5, 0.5); const post = (p: Pix, x: number, w: number) => { const t = T('#6c5444'), y = u.floor(x) + 3; p.limb(x, 0, x, y, w, w, t); for (let j = 3; j < y - 3; j++) if (hash(j, x) > 0.35) p.dot(x - w / 2 + hash(j, x + 1) * w, j, C(['#3c3450', '#5c5070', '#c8c0a8', '#5c9450'][Math.floor(hash(j, x + 2) * 4)])); };
      back(u, 0.62, (p) => { for (let i = 0; i < 5; i++) post(p, (0.32 + i * 0.16) * u.w, 5); }); paintFloor(u); post(u.p, Math.round(u.w * 0.95), 8);
      const y = u.floor(u.w * 0.7) + 2, x = u.w * 0.7, t = T('#4c4c58'); u.p.blob(x, y - 5 * u.k - 2, 9 * u.k + 2, 7 * u.k + 2, t, { rough: 0.02, tex: 0.1 }); u.p.blob(x, y - 5 * u.k - 2, 4.6 * u.k + 1, 3.6 * u.k + 1, T(u.look.water[2]), { rough: 0, tex: 0 }); // an old tyre
      boulder(u, u.w * 0.3, 8 * u.k, '#8c8c88', '#5c8c60'); litter(u, [0, 1, 1, 0], 9, 6); meadow(u, 'grass', 8, 16, ['#5ca058', '#74ac50'], 2); meadow(u, 'kelp', 2, 40, ['#8c8c3c'], 7, 0.84, 1); frame(u, 'grass', 28, '#3c7058');
    },
    life: [fly(GULL, CGULL, 0.3, -15, 3), float(SAIL, CSAIL, 0, -4), shoal(FRY, SILVER, 0.28, -16, 16)],
  },
  trout: {
    water: ['#bcf4f0', '#5cbcd0', '#28789c'], floor: '#a49c90', ground: 'stones', stand: 'bank', swell: 1.6, rays: 1.1, motes: '#f0ffff',
    far: (f) => {
      peaks(f, '#7c94c4', 48, 52, 3, 0.4, 0.55); peaks(f, '#6480a8', 34, 40, 8, 0.2, 0.4); hills(f, '#4c8464', 12, 7, 0.03, 4, 0.12);
      span(f, 9, 7, (x, i) => { pine(f.p, x, f.y - hash(i, 2) * 3, (13 + hash(i, 5) * 15) * f.k, T(i % 3 ? '#2c6450' : '#3c7854', f.air, 0.06)); });
      const x = f.w * 0.52; for (let j = 0; j < 17 * f.k; j++) for (let i = -2; i <= 2; i++) f.p.dot(x + i + Math.sin(j) * 0.4, f.y - 17 * f.k + j, C((i + j) % 3 ? '#e4f8fc' : '#a0d4ec')); f.mark.falls = [x, f.y]; rocks(f, x - 11, 2, 4, '#7c8898'); rocks(f, x + 5, 2, 4, '#7c8898'); rocks(f, f.w * 0.78, 4, 3.6, '#8c98a4');
    },
    under: (u) => {
      backhills(u, 34, 0.06, 7, 0.5); back(u, 0.45, (p) => { for (let i = 0; i < 6; i++) boulder(u, ((i + hash(i, 6)) / 6) * u.w, (10 + hash(i, 7) * 14) * u.k, '#6c8898', '', p); }); paintFloor(u);
      boulder(u, u.w * 0.84, 22 * u.k, '#7c8c98', '#5c9464'); boulder(u, u.w * 0.98, 30 * u.k, '#8898a0', '#6ca068'); boulder(u, u.w * 0.42, 11 * u.k, '#a0a4a4'); boulder(u, u.w * 0.26, 8 * u.k, '#889498', '#6ca068');
      meadow(u, 'grass', 6, 13, ['#58a468', '#74b05c'], 4, 0.2, 0.9); frame(u, 'grass', 26, '#34706c');
    },
    life: [fly(BIRD, CB, 0.18, 11, 1), drift(LEAF, { r: '#5c9c48', R: '#98c860' }, 0.16, 17, 2), shoal(FRY, SILVER, 0.5, 13, 7)],
  },
  river: {
    water: ['#bcac74', '#887c54', '#444434'], floor: '#745c3c', ground: 'mud', stand: 'bank', swell: 1, rays: 0.5, motes: '#e8dcb0',
    far: (f) => {
      hills(f, '#80a478', 16, 7, 0.015, 3, 0.45); thicket(f, '#5c8c4c', 17, 12, 5, 0.25);
      const t = T('#70788c', f.air, 0.12), y = f.y - 15 * f.k; // a railway bridge
      for (let x = 0; x < f.w; x++) { f.p.rect(x, y, 1, 2, t[x % 2 ? 3 : 4]); f.p.dot(x, y - 7, t[3]); const z = x % 14; f.p.dot(x, y - 7 + Math.abs(z - 7), t[2]); if (z === 0) f.p.rect(x, y - 7, 1, 7, t[3]); if (x % 56 === 40) f.p.rect(x - 2, y + 2, 5, f.y - y - 2, T('#a49c90', f.air, 0.1)[3]); if (x % 56 === 43) f.p.rect(x - 1, y + 2, 1, f.y - y - 2, T('#a49c90', f.air, 0.1)[2]); }
      f.mark.train = [0, y - 1]; thicket(f, '#4c7c3c', 7, 9, 2, 0.05);
      for (const x of [0.67, 0.9]) { tree(f.p, f.w * x, f.y, 25 * f.k, T('#789c40', f.air, 0.04), T('#6c5440'), x * 50, 1.4); for (let i = -9; i < 10; i++) { const L = (7 + hash(i, x * 9) * 9) * f.k; for (let j = 0; j < L; j++) f.p.dot(f.w * x + i * 1.3 * f.k, f.y - 15 * f.k + j, T('#8cac48', f.air, 0.04)[i % 3 ? 2 : 4]); } }
    },
    under: (u) => {
      backhills(u, 30, 0.025, 6, 0.55); back(u, 0.6, (p) => { for (let i = 0; i < 4; i++) branch(p, (0.3 + i * 0.22) * u.w, u.bed + 3, -1.4 - i * 0.12, 22 * u.k, 4, T('#5c4c34'), i + 3, 3); }); paintFloor(u);
      log(u, u.w * 0.42, 64 * u.k + 10, 6 * u.k + 1, 0.09); const x = u.w * 0.97; branch(u.p, x, u.floor(x) + 3, -2.1, 25 * u.k, 5, T('#745838'), 11, 4, 0.45); boulder(u, u.w * 0.24, 9 * u.k, '#807460', '#708048'); litter(u, [3, 3, 3], 7, 3);
      meadow(u, 'grass', 7, 20, ['#80984c', '#68883c'], 9); meadow(u, 'feather', 3, 26, ['#748c40'], 6, 0.1, 0.4); frame(u, 'broad', 34, '#4c5c30');
    },
    life: [fly(BIRD, CB, 0.22, -9, 4), float(DUCK, CDUCK, 0, 6, 2), drift(LEAF, CL, 0.12, 8, 2), shoal(FRY, { s: '#8c8054', S: '#c8bc84' }, 0.4, 8, 7)],
  },
  flats: {
    water: ['#c8fce8', '#74e0cc', '#3cacb4'], floor: '#f0e0ac', ground: 'sand', stand: 'boat', swell: 0.8, rays: 1.2, motes: '#ffffff',
    far: (f) => {
      hills(f, '#74b494', 9, 5, 0.03, 2, 0.45); thicket(f, '#3c8c64', 15, 11, 3, 0.12); const t = T('#7c5c48', f.air, 0.1);
      span(f, 5, 10, (x, i) => { for (const s of [-1, 0, 1]) f.p.limb(x + s, f.y - 6, x + s * (3 + hash(i, s) * 2), f.y, 1, 1, t); }); thicket({ ...f, y: f.y - 4 }, '#58a45c', 12, 9, 8, 0.03);
      stamp(f.p, HERON[0], CH, f.w * 0.72, f.y - 10); stamp(f.p, HERON[0], { w: '#f8a0b0', k: '#c85870', y: '#382830' }, f.w * 0.79, f.y - 10); stamp(f.p, HERON[0], { w: '#f8a0b0', k: '#c85870', y: '#382830' }, f.w * 0.84, f.y - 10, true);
    },
    under: (u) => {
      backhills(u, 14, 0.03, 4, 0.55); backweeds(u, 'grass', 16, 24, '#58b088', 4, 0.5); paintFloor(u);
      const t = T('#8c6448'); for (let i = 0; i < 7; i++) { const x = u.w * (0.86 + i * 0.03), e = x - 16 + i * 5; u.p.limb(x, 0, e, u.floor(Math.min(u.w - 1, Math.max(0, e))) + 3, 3, 2, t, -5 + i); } // mangrove roots
      litter(u, [1, 0, 1, 1], 9, 9); boulder(u, u.w * 0.45, 6 * u.k, '#c8b490'); meadow(u, 'grass', 15, 22, ['#58b058', '#74c060', '#48a064'], 3, 0.1, 0.92); frame(u, 'grass', 30, '#3c8c78');
    },
    life: [fly(GULL, { w: '#fcfcfc', g: '#d0d8e0', y: '#383848' }, 0.3, 12, 2), shoal(FLASH, { w: '#a8d0d8', o: '#f0fcfc' }, 0.35, 15, 14)],
  },
  jungle: {
    water: ['#ccac60', '#887840', '#38402c'], floor: '#745634', ground: 'mud', stand: 'boat', swell: 0.8, rays: 0.7, motes: '#f0dca0',
    far: (f) => {
      hills(f, '#5c9c78', 35, 13, 0.02, 7, 0.5); thicket(f, '#3c8450', 38, 17, 4, 0.3); const w = T('#8c7454', f.air, 0.12);
      span(f, 3, 29, (x, i) => { f.p.limb(x, f.y, x + 2, f.y - 34 * f.k, 3, 2, w); for (let q = 0; q < 4; q++) f.p.blob(x + (q - 1.5) * 7 * f.k, f.y - (33 + hash(i, q) * 6) * f.k, 7 * f.k, 4 * f.k, T('#48944c', f.air, 0.12), { rough: 0.3, tex: 0.4, seed: i + q }); });
      thicket(f, '#2c7440', 19, 12, 9, 0.08); span(f, 6, 24, (x, i) => palm(f.p, x, f.y, (15 + hash(i, 2) * 9) * f.k, (hash(i, 3) - 0.5) * 9, T('#5cac44', f.air, 0.03), w));
      for (let i = 0; i < 17; i++) { const x = hash(i, 14) * f.w, L = (8 + hash(i, 15) * 13) * f.k; f.p.limb(x, f.y - 31 * f.k, x + 1, f.y - 31 * f.k + L, 1, 1, T('#58984c', f.air, 0.1), 2); }
      thicket(f, '#4c9440', 7, 8, 1); for (let i = 0; i < 7; i++) f.p.blob(hash(i, 30) * f.w, f.y - 4 - hash(i, 31) * 9, 1.6, 1.4, T(i % 2 ? '#e85878' : '#f8c040'), { rough: 0.2, tex: 0.1 });
    },
    under: (u) => {
      backhills(u, 26, 0.03, 1, 0.5); back(u, 0.55, (p) => { for (let i = 0; i < 6; i++) p.limb((0.25 + i * 0.15) * u.w, 0, (0.22 + i * 0.16) * u.w, u.bed + 4, 5, 3, T('#5c4830'), 6 - i * 2); }); backweeds(u, 'broad', 8, 48, '#587c40', 2); paintFloor(u);
      const t = T('#80603c'); for (let i = 0; i < 6; i++) { const x = u.w * (0.88 + i * 0.03); u.p.limb(x, 0, x - 22 + i * 7, u.bed + 5, 4, 2, t, 7 - i * 3); } branch(u.p, u.w * 0.2, u.floor(u.w * 0.2) + 3, -1.1, 19 * u.k, 4, t, 8, 3);
      log(u, u.w * 0.48, 42 * u.k + 10, 5 * u.k + 1, -0.02); for (let i = 0; i < 17; i++) { const x = hash(i, 8) * u.w; stamp(u.p, LEAF[i % 2], i % 3 ? CL : { r: '#6c5434', R: '#947044' }, x, u.floor(x) + 2 + hash(i, 9) * (u.h - u.bed - 7)); }
      meadow(u, 'broad', 7, 50, ['#5c9c40', '#789c38'], 6, 0.12, 0.96); meadow(u, 'grass', 9, 25, ['#6cac44', '#8cac40'], 2); frame(u, 'broad', 48, '#3c5c2c');
    },
    life: [fly(MACAW, CM, 0.36, 17, 2), drift(LEAF, CL, 0.14, 7, 3), shoal(['.no./nnbn.r/.rrr./', '.no.r/nnbnr./.rr.r/'], { n: '#3868d8', o: '#70c0f8', b: '#58c8f8', r: '#f04838' }, 0.42, 9, 14)],
  },
  reef: {
    water: ['#a4fcf0', '#38c0e4', '#1870bc'], floor: '#f4e0b0', ground: 'sand', stand: 'boat', swell: 1.5, rays: 1.3, motes: '#f0ffff',
    far: (f) => {
      const s = T('#f4dca4', f.air, 0.05), x0 = f.w * 0.42; hills({ ...f }, '#74bca8', 8, 4, 0.03, 2, 0.6);
      for (let x = 0; x < f.w; x++) { const k = Math.min(1, Math.max(0, (x - x0) / 30)) * Math.min(1, Math.max(0.35, (f.w + 40 - x) / 50)), h = k * (6 + noise(x * 0.05, 2) * 3); for (let j = 0; j < h; j++) f.p.dot(x, f.y - h + j, s[j < 1 ? 5 : j < 3 ? 4 : 3]); }
      for (let i = 0; i < 6; i++) f.p.blob(x0 + 26 + i * 13, f.y - 8, 8, 4 + hash(i) * 3, T('#54a854', f.air, 0.05), { rough: 0.3, tex: 0.4, floor: f.y - 6 });
      const h = Math.round(f.w * 0.75), w = T('#b8885c'); f.p.rect(h, f.y - 13, 13, 6, w[3]); f.p.rect(h + 5, f.y - 12, 3, 5, w[1]); for (let j = 0; j < 7; j++) f.p.rect(h - 3 + j * 1.2, f.y - 13 - j, 19 - j * 2.4, 1, T('#e0b868')[j % 2 ? 3 : 4]); f.p.rect(h + 1, f.y - 7, 1, 4, w[2]); f.p.rect(h + 11, f.y - 7, 1, 4, w[2]); if (f.night) f.lit.rect(h + 5, f.y - 12, 3, 4, C(LIT));
      for (const [x, H, l] of [[0.56, 23, -7], [0.63, 29, 6], [0.71, 20, -5], [0.9, 27, 8], [0.96, 21, -6]] as const) palm(f.p, f.w * x, f.y - 5, H * f.k, l, T('#50b04c', f.air, 0.03), T('#a47c54', f.air, 0.05));
    },
    under: (u) => {
      const K: CoralKind[] = ['horn', 'brain', 'table', 'tubes', 'fan', 'knobs'], H = ['#f07c98', '#f4a848', '#b878dc', '#f0dc68', '#58c8a8', '#f0685c', '#78a8f0'];
      backhills(u, 34, 0.04, 3, 0.5); back(u, 0.56, (p) => { for (let i = 0; i < 9; i++) { const x = ((i + hash(i, 5)) / 9) * u.w; coral(u, x, K[(i * 5) % 6], (20 + hash(i, 6) * 15) * u.k, H[(i * 3) % 7], p); } }); paintFloor(u);
      for (let j = 0; j < 7; j++) { const y = u.floor(u.w - 1) - j * 13 * u.k, x = u.w + 4 - j * 1.4 + hash(j, 2) * 7; u.p.blob(x, y, (22 - j * 1.6) * u.k, 11 * u.k, T('#a88494'), { rough: 0.2, tex: 0.3 }); } // the reef wall
      for (let j = 0; j < 6; j++) { const y = u.floor(u.w - 1) + 3 - j * 14 * u.k; coral(u, u.w - (13 - j * 1.3) * u.k - hash(j, 4) * 3, K[(j * 5 + 3) % 6], (12 - j * 0.6) * u.k + 3, H[(j * 2 + 1) % 7], u.p, y); }
      for (const [x, k, s, c] of [[0.13, 4, 21, 2], [0.23, 1, 17, 3], [0.33, 0, 22, 0], [0.45, 5, 15, 5], [0.55, 2, 21, 1], [0.66, 3, 18, 2], [0.75, 1, 13, 4]] as const) coral(u, x * u.w, K[k], s * u.k + 3, H[c]);
      litter(u, [0, 1, 2, 0], 8, 4); plant(u, 'arms', u.w * 0.4, 13 * u.k + 2, '#b8e088', 0, u.plants, u.floor(u.w * 0.4) + 9 * u.k); plant(u, 'arms', u.w * 0.84, 11 * u.k + 2, '#f0b8d8', 0, u.plants, u.floor(u.w * 0.84) + 12 * u.k); meadow(u, 'grass', 4, 12, ['#68c070'], 3); frame(u, 'feather', 38, '#a84c78');
    },
    life: [fly(GULL, CGULL, 0.24, 13, 2), shoal(FLASH, { w: '#f8f8f0', o: '#f88830' }, 0.55, 9, 9), shoal(BLUE, { b: '#3870f0', y: '#f8e040' }, 0.33, -11, 12), drift(TURTLE, CT, 0.24, 7)],
  },
  far: {
    water: ['#b4dcac', '#60a498', '#286068'], floor: '#b48454', ground: 'mud', stand: 'bank', swell: 0.9, rays: 0.8, motes: '#f0e8c0',
    far: (f) => {
      hills(f, '#c88c70', 25, 11, 0.012, 9, 0.5); hills(f, '#d8b068', 12, 7, 0.02, 4, 0.22);
      for (let x = 0; x < f.w; x++) if (hash(x, 2) > 0.5) f.p.rect(x, f.y - 5 - hash(x, 3) * 7, 1, 2, T('#b89048', f.air, 0.2)[x % 2 ? 2 : 4]);
      const e = '....kkkkk...../..kkkkkkkkkk../.kkkkkkkkkkkk./.kkkkkkkkkkkkk/kkkkkkkkkkkk.k/k.kkkkkkkkk..k/..kk.kk.kk..k/..kk.kk.kk..k/..kk.kk.kk...', c = { k: mix('#7c6c78', f.air, 0.18) }; stamp(f.p, e, c, f.w * 0.47, f.y - 15); stamp(f.p, '..kkkk.../.kkkkkkk./.kkkkkkkk/k.kkkkk.k/..k.k.k.k/..k.k.k..', c, f.w * 0.47 - 11, f.y - 12);
      acacia(f.p, f.w * 0.66, f.y - 3, 27 * f.k, T('#7c9c3c', f.air, 0.05), T('#6c4c3c')); acacia(f.p, f.w * 0.88, f.y - 2, 21 * f.k, T('#8ca444', f.air, 0.08), T('#6c4c3c')); acacia(f.p, f.w * 0.3, f.y - 6, 14 * f.k, T('#94a45c', f.air, 0.25), T('#8c6c58', f.air, 0.2));
      thicket(f, '#98a048', 5, 8, 4, 0.05); reeds(f, f.w * 0.76, 8, 15 * f.k, 3); reeds(f, f.w * 0.96, 5, 19 * f.k, 8); reeds(f, f.w * 0.55, 4, 10 * f.k, 9);
    },
    under: (u) => {
      backhills(u, 32, 0.03, 8, 0.5); backweeds(u, 'broad', 9, 52, '#4c8c60', 6); paintFloor(u);
      for (const [x, r] of [[0.62, 13], [0.72, 18], [0.81, 11], [0.68, 9], [0.77, 8], [0.25, 9]] as const) boulder(u, x * u.w, r * u.k, r > 12 ? '#a88468' : '#b8967c', r > 12 ? '#789c50' : '', u.p, r === 9 || r === 8 ? 0.1 : 0.35);
      log(u, u.w * 0.36, 34 * u.k + 8, 4 * u.k + 1, 0.16); litter(u, [3, 1], 6, 7); meadow(u, 'broad', 6, 48, ['#5c9c4c', '#80a444'], 3, 0.1, 0.98); meadow(u, 'grass', 10, 28, ['#78b04c', '#5c9c54', '#98b04c'], 7); frame(u, 'grass', 46, '#3c7050');
    },
    life: [fly(BIRD, CB, 0.2, 10, 6), shoal(FLASH, { w: '#d8d8b8', o: '#f0a040' }, 0.4, 10, 10), drift(LEAF, { r: '#7c9c48', R: '#b0c868' }, 0.12, 6, 2)],
  },
  kelp: {
    water: ['#88d0c4', '#348c98', '#104458'], floor: '#8c8470', ground: 'stones', stand: 'bank', swell: 3, rays: 0.8, clouds: 1.6, grey: 0.34, motes: '#e0f0e8',
    far: (f) => {
      const a = T('#8c8c94', f.air, 0.15), g = T('#74a070', f.air, 0.1), top = (x: number) => (13 + noise(x * 0.045, 6) * 11 + Math.floor(noise(x * 0.13, 2) * 3) * 2) * f.k * (x < f.w * 0.5 ? 0.55 + (x / f.w) * 0.6 : 1);
      hills(f, '#7c94a4', 15, 9, 0.02, 3, 0.5);
      for (let x = 0; x < f.w; x++) { const h = top(x); for (let j = 0; j < h; j++) f.p.dot(x, f.y - h + j, j < 2 ? g[j ? 3 : 4] : a[noise(x * 0.6, Math.floor(j / 6)) > 0.62 ? 2 : noise(x * 0.35, 9) < 0.3 ? 1 : (j + Math.floor(noise(x * 0.1) * 4)) % 6 === 0 ? 4 : 3]); }
      span(f, 4, 17, (x, i) => { if (hash(i, 6) > 0.35) pine(f.p, x, f.y - top(x) + 1, (7 + hash(i) * 6) * f.k, T('#3c6c5c', f.air, 0.12)); }); lighthouse({ ...f, y: f.y - Math.round(top(f.w * 0.83)) }, Math.round(f.w * 0.83), 23 * f.k); rocks(f, f.w * 0.62, 3, 5, '#70747c'); rocks(f, f.w * 0.36, 2, 4, '#70747c'); f.mark.surge = [f.w * 0.66, f.y];
    },
    under: (u) => {
      backhills(u, 34, 0.045, 5, 0.45); back(u, 0.6, (p) => { for (let i = 0; i < 8; i++) { const x = ((i + hash(i, 4)) / 8) * u.w; WEED.kelp(p, x, u.bed + 4, u.bed + 4, T('#7c8c3c'), i, i); } }); paintFloor(u);
      boulder(u, u.w * 0.9, 24 * u.k, '#7c7c80', '#8c5c74'); boulder(u, u.w * 0.72, 12 * u.k, '#8c8880', '#a8646c'); boulder(u, u.w * 0.3, 11 * u.k, '#84848c', '#8c5c74'); litter(u, [2, 0, 2, 2, 0], 13, 5);
      for (const [x, c] of [[0.53, '#b8cc3c'], [0.67, '#a8a430'], [0.8, '#98983c'], [0.97, '#a8a430'], [0.88, '#8c9438']] as const) plant(u, 'kelp', x * u.w, u.floor(x * u.w) - (x === 0.53 ? u.bed * 0.35 : 4), c);
      plant(u, 'arms', u.w * 0.44, 12 * u.k + 2, '#8cdc98', 0, u.plants, u.floor(u.w * 0.44) + 7 * u.k); meadow(u, 'grass', 7, 17, ['#a85c64', '#7c9c4c'], 4); frame(u, 'kelp', 62, '#5c6c34');
    },
    life: [fly(GULL, CGULL, 0.34, -13, 4), shoal(FRY, SILVER, 0.3, 14, 14), drift(JELLY, { p: '#e8a858', P: '#fcdcb0' }, 0.42, 3)],
  },
  ice: {
    water: ['#b8f0fc', '#58b8e0', '#1c609c'], floor: '#98b0c0', ground: 'stones', stand: 'ice', swell: 1, rays: 1, motes: '#ffffff',
    far: (f) => {
      peaks(f, '#90acd0', 31, 47, 5, 0.35, 0.95); hills(f, '#d4e8f4', 6, 4, 0.03, 2, 0.1); const s = T('#d8f0fc', f.air, 0.03), b = T('#8cc8ec', f.air, 0.05);
      const berg = (x: number, w: number, h: number) => { for (let j = 0; j < h; j++) { const k = j / h, l = w * (0.25 + k * 0.75) + noise(j * 0.5, x) * 3, r = w * (0.12 + k * 0.88) + noise(j * 0.4, x + 2) * 4; for (let i = -l; i <= r; i++) f.p.dot(x + i, f.y - h + j, i > r * 0.25 ? b[(i + j) % 7 === 0 ? 4 : 3] : s[i < -l * 0.3 ? 5 : 4]); } };
      berg(f.w * 0.47, 14, 13 * f.k); berg(f.w * 0.74, 11, 25 * f.k); berg(f.w * 0.92, 19, 32 * f.k); for (let x = 0; x < f.w; x++) if (noise(x * 0.12, 4) > 0.45) f.p.rect(x, f.y - 1, 1, 1, C('#f8fcff'));
      const g = 'kk../kwk./kyk./kwwk/kwwk/kwwk/.oo.'; for (const [i, x] of [0.55, 0.59, 0.62, 0.65].entries()) stamp(f.p, g, { k: '#38405c', w: '#f8f8f8', y: '#f8b838', o: '#f0a030' }, f.w * x, f.y - 8, i % 2 === 0);
    },
    under: (u) => {
      backhills(u, 32, 0.04, 6, 0.5); back(u, 0.4, (p) => { for (let i = 0; i < 7; i++) p.blob(((i + hash(i, 3)) / 7) * u.w, -2, 15, (10 + hash(i, 4) * 17) * u.k, T('#c4ecf8'), { rough: 0.2, tex: 0.12 }); }); paintFloor(u);
      const s = T('#c8f0fc'), h = u.bed * 0.68; for (let j = 0; j < h; j++) { const k = j / h, l = (30 + Math.sin(k * 7) * 4) * u.k * (1 - k * k) + 2 + noise(j * 0.3, 4) * 4; for (let i = 0; i < l; i++) u.p.dot(u.w - i, j, blend(s[i > l - 3 ? 5 : noise(i * 0.3 + j * 0.2, 5) > 0.6 ? 4 : i < l * 0.4 ? 2 : 3], C(u.look.water[1]), 0.15 + k * 0.35)); } // the berg goes on below
      boulder(u, u.w * 0.68, 13 * u.k, '#8ca0b0'); boulder(u, u.w * 0.3, 9 * u.k, '#98a8b4'); for (const x of [0.4, 0.56, 0.83]) coral(u, x * u.w, x > 0.8 ? 'knobs' : 'tubes', 13 * u.k + 2, x > 0.5 ? '#f0d890' : '#f0a8b0'); litter(u, [0, 2, 0], 9, 3);
      plant(u, 'arms', u.w * 0.24, 10 * u.k + 2, '#f8d0b8', 0, u.plants, u.floor(u.w * 0.24) + 9 * u.k); meadow(u, 'grass', 5, 12, ['#a86c7c', '#c08890'], 5); frame(u, 'feather', 26, '#58708c');
    },
    life: [fly(GULL, { w: '#f0f4f8', g: '#98a4b8', y: '#58606c' }, 0.3, 11, 2), drift(SEAL, CSEAL, 0.3, 15), shoal(FRY, SILVER, 0.48, 11, 12)],
  },
  blue: {
    water: ['#60ccf8', '#1c70d0', '#082464'], floor: '#0c2c74', ground: 'none', stand: 'boat', swell: 3.4, rays: 1.2, clouds: 1.5, motes: '#c8e8ff',
    far: () => {},
    under: (u) => {
      back(u, 0.72, (p) => { for (let x = 0; x < u.w; x++) { const y = u.h * 0.8 - noise(x * 0.02, 5) * 26 * u.k; for (let j = Math.round(y); j < u.h; j++) p.dot(x, j, C('#081c54')); } });
      const t = T('#c8a040'); for (let i = 0; i < 26; i++) u.p.blob(u.w * 0.64 + i * 2.6 + hash(i) * 3, 1 + hash(i, 2) * 5, 2.4, 1.8, t, { rough: 0.4, tex: 0.5 }); for (let i = 0; i < 12; i++) { const x = u.w * 0.65 + i * 6; u.p.limb(x, 4, x + hash(i, 3) * 4 - 2, 9 + hash(i, 4) * 9, 1, 1, t); } // drifting sargassum
    },
    life: [float(SHIP, CSHIP, 0, 3), fly(GULL, { w: '#e8ecf4', g: '#5c6884', y: '#f0b040' }, 0.3, 16, 2), shoal(FLASH, { w: '#5c94d8', o: '#d8f0fc' }, 0.3, -17, 24), drift(JELLY, { p: '#a8b8f8', P: '#e0e8fc' }, 0.55, 3, 2)],
  },
  deep: {
    water: ['#3c9ce4', '#103c84', '#02050f'], floor: '#28304c', ground: 'mud', stand: 'boat', swell: 3.2, rays: 0.7, clouds: 1.4, grey: 0.12, motes: '#7cd8e8',
    far: () => {},
    under: (u) => {
      backhills(u, 46, 0.03, 7, 0.2); paintFloor(u); const t = T('#343c58'), hot = C('#f88838');
      for (const [x, h] of [[0.36, 24], [0.42, 15], [0.82, 32], [0.89, 20]] as const) { const X = x * u.w, y = u.floor(X), H = h * u.k; for (let j = 0; j < H + 3; j++) { const w = 3 + (j / H) * 4 + noise(j * 0.5, x * 9) * 3; for (let i = -w; i <= w; i++) u.p.dot(X + i, y - H + j, t[i > w * 0.3 ? 1 : i < -w * 0.5 ? 4 : 3]); } u.p.rect(X - 2, y - H, 5, 1, hot); u.lit.rect(X - 2, y - H, 5, 1, hot); }
      for (let i = 0; i < 15; i++) { const x = u.w * (0.3 + hash(i, 5) * 0.62), y = u.floor(x) + 2; u.p.limb(x, y, x + hash(i, 6) * 3 - 1.5, y - 4 - hash(i, 7) * 7, 1.6, 1.6, T('#d8d4d0')); u.p.dot(x + hash(i, 6) * 3 - 1.5, y - 5 - hash(i, 7) * 7, C('#e84848')); } // tube worms
      litter(u, [2, 0], 5, 2); frame(u, 'feather', 26, '#203048');
    },
    life: [float(SHIP, CSHIP, 0, -3), fly(GULL, CGULL, 0.3, -14, 1), drift(JELLY, { p: '#58d8f0', P: '#c0f8fc' }, 0.6, 3, 3), shoal(['.c.', '.C.'], { c: '#4cc8f0', C: '#b8f8ff' }, 0.7, 5, 14)],
  },
};

/** Light that dances on the floor and under the surface, a few frames in a loop. */
const waves = new Map<string, HTMLCanvasElement[]>();
function ripples(w: number, h: number, up: boolean, strong: number): HTMLCanvasElement[] {
  const key = [w, h, up, strong].join(), had = waves.get(key);
  if (had) return had;
  const made = Array.from({ length: 8 }, (_, f) => {
    const p = new Pix(w, h), ph = (f / 8) * 6.2832;
    for (let y = 0; y < h; y++) { const k = up ? 1 - y / h : y / h, z = 0.8 + k * 0.9, yy = y / z * 1.7; for (let x = 0; x < w; x++) { const X = x / z, v = Math.sin(X * 0.2 + Math.sin(yy * 0.24 + ph) * 1.5 + ph) + Math.sin(X * 0.13 - yy * 0.3 - ph + Math.sin(X * 0.09 - ph) * 1.2); if (Math.abs(v) < 0.14 + k * 0.06 && (!up || k > dither(x, y) * 0.9)) p.dot(x, y, ((Math.round(255 * strong * (0.45 + k * 0.55)) << 24) | 0xffffff) >>> 0); } }
    return p.canvas();
  });
  if (waves.size > 5) waves.delete(waves.keys().next().value!);
  waves.set(key, made);
  return made;
}
function paintSky(p: Pix, look: Look, time: Time, top: number, hz: number): [number, number] {
  const st = look.grey ? SKY[time].map((c) => mix(c, time === 'night' ? '#202c48' : time === 'day' ? '#b8c8d4' : '#988ca4', look.grey!)) : SKY[time];
  bandsTo(p, 0, hz + 1, st, 13); bandsTo(p, hz + 1, p.h, [st[3], st[3]], 2);
  if (time === 'night') for (let i = 0; i < 70; i++) { const x = hash(i, 1) * p.w, y = hash(i, 2) * hz * 0.85; p.dot(x, y, C(['#8098c8', '#5870a8', '#c8d8f8', '#f8f0d0'][i % 4])); if (i % 17 === 0) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.dot(x + a, y + b, C('#5870a8')); }
  if (time === 'night' && look === LOOKS.ice) for (let i = 0; i < p.w; i++) { const a = top + (hz - top) * (0.3 + 0.16 * Math.sin(i * 0.035) + 0.07 * Math.sin(i * 0.11 + 1)), H = 15 + noise(i * 0.3, 3) * 15; for (let j = 0; j < H; j++) { const y2 = Math.round(a - j); if (y2 > 0) p.dot(i, y2, blend(p.at(i, y2), C(j > H * 0.6 ? '#8c5cd8' : '#48f0a0'), (1 - j / H) * (0.3 + noise(i * 0.5, 7) * 0.35))); } } // northern lights
  const [sx, sy, r, core, rim] = SUN[time], x = Math.round(p.w * sx), y = Math.round(top + (hz - top) * sy), glow = C(rim);
  if (!look.grey || time === 'night') for (let j = -r * 4; j <= r * 4; j++) for (let i = -r * 4; i <= r * 4; i++) { const d = Math.hypot(i, j) / r, c = p.at(x + i, y + j); if (c && d < 4) p.dot(x + i, y + j, d < 0.86 ? C(core) : d < 1.04 ? glow : blend(c, glow, Math.max(0, Math.floor((4 - d) * 1.6 + dither(x + i, y + j) * 0.9) * (time === 'night' ? 0.05 : 0.085)))); }
  if (time === 'night') for (const [a, b, q] of [[-3, -2, 2], [2, 2, 1.6], [3, -3, 1.1], [-1, 4, 1]]) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j <= q * q) p.dot(x + a + i, y + b + j, C('#c8d4ec'));
  if (time === 'dawn' || time === 'dusk') for (let i = 0; i < 9; i++) { const X = hash(i, 5) * p.w, Y = top + (hz - top) * (0.42 + hash(i, 6) * 0.5), L = 14 + hash(i, 7) * 30, c = C(CLOUD[time][i % 2 ? 3 : 4]), d = C(CLOUD[time][2]); for (let q = -L; q < L; q++) { const h = (1 - (q / L) ** 2) * 1.6; if (h > 0.4) p.dot(X + q, Y, c); if (h > 1) p.dot(X + q, Y + 1, d); } }
  return [x, y];
}
function cloud(w: number, h: number, seed: number, time: Time, grey: number): HTMLCanvasElement {
  const p = new Pix(w + 8, h + 6), t = CLOUD[time].map((c) => C(grey ? mix(c, time === 'night' ? '#141c30' : '#8898a8', grey) : c)), n = Math.round(w / 7);
  for (const row of [0, 1]) for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, r = (Math.sin(k * 3.1416) * 0.62 + 0.24 + (hash(i, seed + row) - 0.5) * 0.3) * h * (row ? 0.42 : 0.58); p.blob(4 + k * w, h + 2 - r * (row ? 0.75 : 1.05), Math.max(3, r * 1.25), Math.max(2, r), t, { seed: seed + i, rough: 0.1, tex: 0.05, floor: h + 2, lit: row ? -0.02 : 0.14 }); }
  return p.canvas();
}

/** Under the angler: planks, earth, a boat or ice, with the part below the water in its haze. */
function paintStand(look: Look, id: string, left: number, deep: number, bed: number): { p: Pix; y: number } {
  const over = 34, p = new Pix(left + 92, over + bed + 5), y = over, haze = (from: number, k: number) => { const c = C(look.water[1]); for (let j = from; j < p.h; j++) for (let x = 0; x < p.w; x++) { const v = p.at(x, j); if (v) p.dot(x, j, blend(v, c, Math.min(0.72, k + ((j - from) / deep) * 0.5))); } };
  if (look.stand === 'dock') {
    const w = T(id === 'pier' ? '#98887c' : '#a87c50'), d = T(id === 'pier' ? '#70645c' : '#7c5838');
    for (const [x, h] of [[left + 7, p.h - 1], [left + 28, p.h - 3]]) { p.limb(x, y - 8, x, h, 5, 5, d); for (let j = y + 1; j < h; j++) if (hash(j, x) > 0.55) p.dot(x - 2 + hash(j, x + 3) * 5, j, C(j < y + 6 ? '#4c7844' : ['#58884c', '#48403c'][j % 2])); }
    p.limb(left + 7, y + 2, left + 28, y - 7, 2, 2, d); haze(y + 1, 0.12);
    p.rect(0, y - 11, left + 35, 3, w[4]); p.rect(0, y - 9, left + 35, 1, w[3]); p.rect(0, y - 8, left + 35, 2, w[1]); for (let x = left - 65; x < left + 35; x += 6) { p.rect(x, y - 11, 1, 3, w[2]); p.dot(x + 2, y - 11, w[5]); p.dot(x + 4, y - 9, w[2]); } p.rect(left + 34, y - 11, 1, 5, w[2]);
  }
  if (look.stand === 'bank') {
    const [g, e] = id === 'kelp' ? ['#8c9490', '#6c6c78'] : id === 'far' ? ['#b8a850', '#b07048'] : id === 'trout' ? ['#80ac60', '#8c8478'] : ['#78b04c', '#94704c'], a = T(g), b = T(e), H = p.h - y + 8;
    for (let j = 0; j < H; j++) { const k = j / H, ww = left + 36 - Math.sin(Math.min(1, k * 1.25) * 3.1416) * 11 - k * 8 + Math.max(0, k - 0.8) ** 2 * 420 + noise(j * 0.4, 2) * 4 - (j < 2 ? 2 - j : 0); for (let x = 0; x < ww; x++) { const n = noise(x * 0.16 + j * 0.05, Math.floor(j / 4)) + (dither(x, j) - 0.5) * 0.3, lip = j < 3 + noise(x * 0.5, 7) * 3; p.dot(x, y - 8 + j, lip ? a[j < 1 ? 5 : j < 2 ? 4 : 3] : b[x > ww - 2 ? 1 : n > 0.7 ? 4 : n < 0.32 ? 2 : 3]); } }
    for (let i = 0; i < 16; i++) { const j = 8 + hash(i, 4) * H * 0.88; p.blob(hash(i, 3) * (left + 16), y - 8 + j, 2.4 + hash(i) * 2.6, 1.8 + hash(i, 1) * 1.6, T(id === 'kelp' ? '#8c8c98' : '#a49880'), { rough: 0.15, tex: 0.1 }); } haze(y + 1, 0.14);
    if (id !== 'kelp') for (let i = 0; i < 11; i++) { const x = left - 22 + i * 5 + hash(i, 8) * 3, s = (hash(i, 9) - 0.5) * 4; if (x < left + 2 || x > left + 31) for (let q = 0; q < 3; q++) p.limb(x + q, y - 7, x + q * 1.5 + s, y - 11 - hash(i, q) * 5, 1, 1, q % 2 ? a : a.map((_, z) => a[Math.max(1, z - 1)])); }
    else for (let i = 0; i < 5; i++) p.blob(left - 14 + i * 9, y - 7, 5, 3, T('#7c808c'), { rough: 0.2 });
  }
  if (look.stand === 'ice') {
    const s = T('#d4ecf8'), H = 21; for (let j = 0; j < H; j++) { const ww = left + 43 - (j > 8 ? (j - 8) * 1.4 : 0) + noise(j * 0.5, 3) * 3; for (let x = 0; x < ww; x++) p.dot(x, y - 8 + j, j < 2 ? C('#ffffff') : s[x > ww - 3 ? 5 : j < 4 ? 4 : noise(x * 0.2 + j * 0.3, 4) > 0.66 ? 4 : noise(x * 0.12, j >> 2) < 0.28 ? 2 : 3]); } haze(y + 1, 0.12);
    const t = T('#e85c40'); for (let j = 0; j < 17; j++) for (let i = -j * 0.62; i <= j * 0.62; i++) p.dot(left - 7 + i, y - 25 + j, Math.abs(i - 1) < j * 0.2 ? C('#38405c') : t[i > j * 0.25 ? 2 : i < -j * 0.35 ? 4 : 3]); // a small tent
  }
  if (look.stand === 'boat') {
    const kind = id === 'jungle' ? 'canoe' : id === 'flats' ? 'skiff' : 'cruiser', x0 = kind === 'canoe' ? left - 6 : left - 14, x1 = left + (kind === 'cruiser' ? 58 : 50), H = kind === 'canoe' ? 10 : 13, hull = T(kind === 'canoe' ? '#a06c40' : kind === 'skiff' ? '#e8f0e8' : '#f0f0ec'), band = T(kind === 'canoe' ? '#7c4c30' : kind === 'skiff' ? '#48a898' : id === 'deep' ? '#c84438' : id === 'reef' ? '#e88838' : '#3464b0');
    if (kind === 'cruiser') { const c = T('#e8ece8'), g = T('#486c94'); p.rect(0, y - 20, left + 3, 13, c[3]); p.rect(0, y - 27, left - 1, 7, c[4]); p.rect(0, y - 25, left - 3, 4, g[3]); p.rect(0, y - 25, left - 3, 1, g[5]); p.rect(0, y - 28, left + 1, 1, band[3]); p.rect(left + 2, y - 20, 1, 13, c[2]); for (const x of [left + 40, left + 47, left + 54]) p.rect(x, y - 12, 1, 6, C('#a8b4c0')); p.rect(left + 40, y - 13, 16, 1, C('#d0d8e0')); }
    for (let j = 0; j < H; j++) { const k = j / H, a = x0 + k * k * 9, b = x1 - k * k * 15 + (j < 2 ? 1 : 0); for (let x = Math.max(0, a); x < b; x++) p.dot(x, y - 7 + j - (x > x1 - 18 ? Math.round(((x - x1 + 18) / 18) ** 2 * 3) : 0), j === 0 ? hull[5] : j === 1 ? hull[2] : j < 5 ? band[j === 2 ? 4 : 3] : hull[k > 0.75 ? 1 : 2]); } haze(y + 1, 0.2);
  }
  return { p, y: over };
}

/** A beam of sunlight, wider and weaker further down. */
function beam(bed: number): HTMLCanvasElement {
  const shaft = new Pix(58, bed);
  for (let y = 0; y < bed; y++) { const x0 = 44 - y * (44 / bed) * 0.92, ww = 7 + (y / bed) * 7, f = 1 - y / bed; for (let i = -2; i < ww + 2; i++) { const e = i < 0 || i >= ww; if (!e || dither(Math.round(x0 + i), y) > 0.55) shaft.dot(x0 + i, y, ((Math.round((e ? 26 : 44) * (0.25 + f * 0.75)) << 24) | 0xf0ffff) >>> 0); } }
  return shaft.canvas();
}

// ---- battles ----
/** Where a spot looks different from down there: the open sea gets a seamount to fight on, the deep has no daylight. */
const DOWN: Record<string, Partial<Look>> = {
  creek: { ground: 'mud', floor: '#b8a880' }, trout: { ground: 'mud', floor: '#bcb494' }, kelp: { ground: 'mud', floor: '#7c8468' }, ice: { ground: 'mud', floor: '#b4d0e0' },
  blue: { ground: 'mud', floor: '#5484b4' }, deep: { water: ['#2c4c88', '#14285c', '#080e24'], rays: 0, floor: '#343e60' },
};
const TUFT: Record<string, string[]> = { pond: ['#6cac48', '#8cbc50'], creek: ['#6cac50', '#509c58'], lake: ['#5ca448', '#7cb04c'], pier: ['#5ca058', '#74ac50'], trout: ['#58a468', '#74b05c'], river: ['#80984c', '#68883c'], flats: ['#58b058', '#74c060'], jungle: ['#6cac44', '#8cac40'], reef: ['#68c070', '#e87c98'], far: ['#78b04c', '#98b04c'], kelp: ['#a85c64', '#7c9c4c'], ice: ['#a86c7c', '#c08890'] };
/** The round of brighter ground a fish fights on, in clean rings like the platforms of handheld games. */
function pad(u: Under, x: number, y: number, rx: number, ry: number): void {
  const { p, look } = u, sand = look.ground === 'sand', base = mix(look.floor, sand ? '#ffffff' : mix(look.water[0], '#ffffff', 0.6), sand ? 0.18 : 0.26), under = mix(look.floor, '#28304c', 0.34), side = C(under), foot = C(mix(under, '#28304c', 0.4)), rim = C(mix(base, '#ffffff', 0.55)), dark = C('#28304c'), ring = [mix(base, look.floor, 0.55), base, mix(base, '#ffffff', 0.16), mix(base, '#ffffff', 0.3)].map(C), high = 4;
  const r = (i: number, j: number) => (i / rx) ** 2 + (j / ry) ** 2;
  for (let j = -ry - 1; j <= ry + high + 4; j++) for (let i = -rx - 4; i <= rx + 4; i++) {
    const X = x + i, Y = y + j, q = r(i, j);
    if (q < 1) p.dot(X, Y, r(i, j - 1.5) >= 1 && j < 0 ? rim : q > 0.8 ? ring[0] : q > 0.5 ? ring[1] : q > 0.2 ? ring[2] : ring[3]);
    else if (j > 0 && r(i, j - high) < 1) p.dot(X, Y, r(i, j - high + 1.2) >= 1 ? foot : side);
    else if (((i - 1) / (rx + 3)) ** 2 + ((j - high) / (ry + 2)) ** 2 < 1) p.dot(X, Y, blend(p.at(X, Y), dark, 0.24));
  }
}
/** The water of a spot with the floor stretching towards you. `pads` is where the two fish fight: middle, half width, half height. */
export function arena(id: string, w: number, h: number, bed: number, pads: [number, number, number, number][] = []): Water {
  const look = { ...(LOOKS[id] ?? LOOKS.pond), ...DOWN[id] }, k = Math.max(0.5, Math.min(1.35, bed / 126)), p = new Pix(w, h), W = look.water, big = pads.length > 0;
  // things behind the fight fade into the water, so that the fish stand out
  const f = big ? 0.3 : 0.14, c = parseInt(W[1].slice(1), 16), fog: Grade = [1 - f, 1 - f, 1 - f, (c >> 16) * f, ((c >> 8) & 255) * f, (c & 255) * f];
  const u: Under = { p, w, h, bed, k, look, grade: fog, floor: (x) => Math.round(bed + (noise(x * 0.045, id.length + 2) - 0.5) * 7 * k), plants: [], front: [], lit: new Pix(1, 1), wide: true };
  bandsTo(p, 0, bed + 8, id === 'deep' ? [W[0], W[1], W[1], mix(W[1], W[2], 0.5)] : [mix(W[0], '#ffffff', 0.14), W[0], mix(W[0], W[1], 0.6), W[1], mix(W[1], W[2], 0.4)], 13); bandsTo(p, bed + 8, h, [W[1], W[2]], 4);
  look.under(u);
  if (id === 'blue') { backhills(u, 30, 0.04, 4, 0.5); paintFloor(u); boulder(u, w * 0.9, 17 * k, '#5078a0', '#7898b0'); boulder(u, w * 0.42, 9 * k, '#5078a0'); coral(u, w * 0.62, 'fan', 17 * k + 2, '#8c84c8'); coral(u, w * 0.2, 'fan', 14 * k + 2, '#a07cb8'); }
  if (id === 'pond' || id === 'jungle' || id === 'far') for (const x of [0.2, 0.52, 0.66, 0.74, 0.85, 0.93]) { p.blob(x * w, 0, 8 + hash(x) * 5, 3.4, T('#48884c'), { rough: 0.1, tex: 0.1, lit: -0.12 }); p.rect(x * w - 6, 0, 12, 1, C('#8cc870')); } // lily pads from below
  if (id !== 'deep' && id !== 'blue') { boulder(u, w * 0.04, 15 * k, mix(look.floor, '#8c9498', 0.6), look.ground === 'sand' ? '' : '#6c9c50'); meadow(u, 'grass', 4, 17, TUFT[id] ?? TUFT.pond, 12, 0, 0.24); }
  for (let y = 0; y < bed + 2; y++) for (let x = 0; x < w; x++) { const at = y * p.w + x; p.d[at] = blend(p.d[at], C(W[1]), f); }
  u.grade = [1, 1, 1, 0, 0, 0];
  if (big) {
    const clear = (x: number, y: number, m: number) => pads.every(([a, b, rx, ry]) => ((x - a) / (rx + m)) ** 2 + ((y - b) / (ry + m)) ** 2 > 1), H = h - bed;
    for (let i = 0; i < 7; i++) { const q = 0.08 + hash(i, 61) * 0.86, x = hash(i, 62) * w, y = bed + q * H, r = 1.6 + q * 5 * hash(i, 63); if (clear(x, y, r + 5)) p.blob(x, y, r * 1.4, r, T(mix(look.floor, i % 3 ? '#8c9090' : W[2], 0.35)), { rough: 0.16, tex: 0.14 }); }
    for (const [x, y, rx, ry] of pads) pad(u, x, y, rx, ry);
    if (TUFT[id]) {
      for (let i = 0; i < 9; i++) { const q = 0.12 + (i / 9) * 0.8, x = hash(i, 71) * w, y = bed + q * H; if (clear(x, y, 12) && clear(x, y - 12, 8)) plant(u, 'grass', x, (7 + q * 11) * (0.8 + hash(i, 72) * 0.5), TUFT[id][i % 2], 0, u.plants, Math.round(y)); }
      for (const [x, y, rx, ry] of pads) for (const [a, s] of [[-0.98, 1], [-0.84, 0.7], [0.93, 0.85]] as const) plant(u, 'grass', x + rx * a, (9 + ry * 0.4) * s, TUFT[id][s === 1 ? 0 : 1], 0, u.plants, Math.round(y + ry * 0.35 * s + 2));
    }
  }
  return {
    id, time: 'day', w, h, top: 0, surf: 0, hz: 0, bed, water: p.canvas(), shaft: beam(bed), plants: u.plants, front: u.front, look,
    glints: look.rays ? ripples(w, Math.round(18 * k), true, 0.3 * look.rays) : [], net: look.rays > 0.6 ? ripples(w, h - bed, false, 0.2 * look.rays) : [],
  };
}

let last: Painted[] = [];
/** Paint a spot, or hand back the painting from before. */
export function paint(id: string, time: Time, w: number, h: number, top: number, left: number, surf: number, lite = false): Painted {
  const key = `${id}|${time}|${w}|${h}|${top}|${left}|${lite}`, hit = last.find((q) => q.key === key);
  if (hit) return hit;
  const look = LOOKS[id] ?? LOOKS.pond, night = time === 'night', hz = surf - 8, deep = h - surf, bed = Math.round(deep * 0.74), k = Math.max(0.5, Math.min(1.05, deep / 170)), G = SEA[time], air = mix(SKY.day[3], SKY.day[2], 0.4);
  const sky = new Pix(w, surf + 4), sun = paintSky(sky, look, time, top, hz), far = new Pix(w, surf + 2), lit = new Pix(w, h), mark: Record<string, [number, number]> = {};
  look.far({ p: far, lit, w, y: hz, k: Math.max(0.4, Math.min(1.15, (hz - top) / 62)), air, night: night || time === 'dusk', mark });
  const wp = new Pix(w, deep), gw = new Pix(w, deep), u: Under = { p: wp, w, h: deep, bed, k, look, grade: G, floor: (x) => Math.round(bed + (noise(x * 0.045, id.length + 2) - 0.5) * 7 * k), plants: [], front: [], lit: gw };
  bandsTo(wp, 0, deep, [mix(look.water[0], '#ffffff', 0.12), look.water[0], look.water[1], mix(look.water[1], look.water[2], 0.6), look.water[2]], 15);
  look.under(u); lit.put(gw, 0, surf);
  // the surface seen from just above: sky far away, water near by
  const top3 = graded(look.water[0], G), strip = new Pix(w, surf - hz + 1), s3 = SKY[time][3]; const mid = graded(look.water[1], G); bandsTo(strip, 0, strip.h, [mix(s3, mid, 0.55), mix(top3, mid, 0.35), top3], 5);
  const st = paintStand(look, id, left, deep, bed), n = Math.round(w * 0.024 * (look.clouds ?? 1)) + 1, sc = Math.max(0.55, Math.min(1, (surf - top) / 90)), own = [...id].reduce((a, c) => a * 3 + c.charCodeAt(0), 0) % 97;
  const out: Painted = {
    key, id, time, w, h, top, left, surf, hz, bed: surf + bed, sky: sky.canvas(), far: far.canvas(AIR[time]), lights: lit.canvas(), water: wp.canvas(G), strip: strip.canvas(), stand: st.p.canvas(AIR[time]), shaft: beam(bed),
    clouds: Array.from({ length: n }, (_, i) => { const big = i % 2 === 0, cw = (big ? 44 + hash(i, own) * 34 : 22 + hash(i, own + 1) * 16) * sc; return { c: cloud(cw, cw * (big ? 0.34 : 0.3), i * 7 + own, time, look.grey ?? 0), x: hash(i, own + 9) * (w + 90), y: top + (surf - top) * (big ? 0.28 + hash(i, own + 2) * 0.26 : 0.04 + hash(i, own + 3) * 0.26), v: big ? 1.6 + hash(i) : 3 + hash(i) * 1.5 }; }).sort((a, b) => a.v - b.v),
    plants: u.plants, front: u.front, glints: !lite && look.rays && time !== 'night' ? ripples(w, Math.round(20 * k), true, 0.3 * look.rays) : [], net: !lite && look.ground !== 'none' && look.rays > 0.6 && id !== 'deep' && !night ? ripples(w, deep - bed, false, 0.24 * look.rays) : [],
    look, anchor: mark, sun, edge: [night ? '#a8c8f0' : time === 'dusk' ? '#ffd8b8' : '#ffffff', mix(top3, night ? '#7898d0' : '#ffffff', 0.5), top3, graded(mix(look.water[2], '#081028', 0.25), G)],
  };
  if (!lite) { for (const q of [...out.plants, ...out.front]) q.y += surf; last = [out, ...last].slice(0, 2); }
  return out;
}
