// Scenery for the fishing view, painted once per place, time of day and screen
// size: sky, far shore, the water cut open, and what grows and lies in it.
// The recipes are in looks.ts and places.ts. shore.ts moves it all.
import { mix } from '../art/color.ts';
import type { Time } from '../data/tackle.ts';
import { LOOKS } from './looks.ts';
import { CLIME_LOOKS } from './climes.ts';
import { PLACE_LOOKS } from './places.ts';
import { AIR, backhills, boulder, CLOUD, coral, meadow, paintFloor, plant, SEA, SKY, SUN, type Look, type Plant, type Under } from './nature.ts';
import { bandsTo, blend, C, dither, graded, hash, noise, Pix, T, type Grade } from './pix.ts';
import { cobble } from './stone.ts';

/** A spot whose own name is not one of its places: the one to show. */
const HOME: Record<string, string> = { swamp: 'swamp-bayou' };
/** The recipe of a spot, or of a place at one: `lake` or `lake-timber`. */
export const lookOf = (id: string): Look => { const k = HOME[id] ?? id; return PLACE_LOOKS[k] ?? CLIME_LOOKS[k] ?? LOOKS[k] ?? LOOKS[k.split('-')[0]] ?? LOOKS.pond; };
/** A piece of water with what lives in it: under the fishing view, and around a battle. */
export interface Water {
  id: string; time: Time; w: number; h: number; top: number;
  /** the cut edge of the water, the far edge of its surface, and the sea floor */
  surf: number; hz: number; bed: number;
  water: HTMLCanvasElement; shaft: HTMLCanvasElement; plants: Plant[]; front: Plant[]; glints: HTMLCanvasElement[]; net: HTMLCanvasElement[]; look: Look;
}
/** Everything a spot needs to be drawn. */
export interface Painted extends Water {
  key: string; left: number; /** the sea floor at x, as a depth below the surface */ foot: (x: number) => number;
  sky: HTMLCanvasElement; far: HTMLCanvasElement; lights: HTMLCanvasElement; strip: HTMLCanvasElement; near: HTMLCanvasElement | null; stand: HTMLCanvasElement; /** the ice on a frozen lake, drawn from 3 above `hz` */ lid: HTMLCanvasElement | null;
  clouds: { c: HTMLCanvasElement; x: number; y: number; v: number }[]; anchor: Record<string, [number, number]>; sun: [number, number]; /** crest, light, water just under the surface, deep water */ edge: string[];
}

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
  if (time === 'night' && look.aurora) for (let i = 0; i < p.w; i++) { const a = top + (hz - top) * (0.3 + 0.16 * Math.sin(i * 0.035) + 0.07 * Math.sin(i * 0.11 + 1)), H = 15 + noise(i * 0.3, 3) * 15; for (let j = 0; j < H; j++) { const y2 = Math.round(a - j); if (y2 > 0) p.dot(i, y2, blend(p.at(i, y2), C(j > H * 0.6 ? '#8c5cd8' : '#48f0a0'), (1 - j / H) * (0.3 + noise(i * 0.5, 7) * 0.35))); } } // northern lights
  const [sx, sy, r0, core, rim] = SUN[time], r = look.hot && time !== 'night' ? Math.round(r0 * 1.45) : r0, x = Math.round(p.w * sx), y = Math.round(top + (hz - top) * sy), glow = C(rim);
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
function paintStand(look: Look, look0: string, left: number, deep: number, bed: number): { p: Pix; y: number } {
  const id = look0.split('-')[0], over = 34, p = new Pix(left + 92, over + bed + 5), y = over, haze = (from: number, k: number) => { const c = C(look.water[1]); for (let j = from; j < p.h; j++) for (let x = 0; x < p.w; x++) { const v = p.at(x, j); if (v) p.dot(x, j, blend(v, c, Math.min(0.72, k + ((j - from) / deep) * 0.5))); } };
  if (look.stand === 'dock') {
    const w = T(id === 'pier' ? '#98887c' : '#a87c50'), d = T(id === 'pier' ? '#70645c' : '#7c5838');
    for (const [x, h] of [[left + 7, p.h - 1], [left + 28, p.h - 3]]) { p.limb(x, y - 8, x, h, 5, 5, d); for (let j = y + 1; j < h; j++) if (hash(j, x) > 0.55) p.dot(x - 2 + hash(j, x + 3) * 5, j, C(j < y + 6 ? '#4c7844' : ['#58884c', '#48403c'][j % 2])); }
    p.limb(left + 7, y + 2, left + 28, y - 7, 2, 2, d); haze(y + 1, 0.12);
    p.rect(0, y - 11, left + 35, 3, w[4]); p.rect(0, y - 9, left + 35, 1, w[3]); p.rect(0, y - 8, left + 35, 2, w[1]); for (let x = left - 65; x < left + 35; x += 6) { p.rect(x, y - 11, 1, 3, w[2]); p.dot(x + 2, y - 11, w[5]); p.dot(x + 4, y - 9, w[2]); } p.rect(left + 34, y - 11, 1, 5, w[2]);
  }
  if (look.stand === 'bank') {
    const [g, e] = look.earth ?? (id === 'kelp' ? ['#8c9490', '#6c6c78'] : id === 'far' ? ['#b8a850', '#b07048'] : id === 'trout' ? ['#80ac60', '#8c8478'] : ['#78b04c', '#94704c']), bald = id === 'kelp' && !look.earth, a = T(g), b = T(e), H = p.h - y + 8;
    for (let j = 0; j < H; j++) { const k = j / H, ww = left + 36 - Math.sin(Math.min(1, k * 1.25) * 3.1416) * 11 - k * 8 + Math.max(0, k - 0.8) ** 2 * 420 + noise(j * 0.4, 2) * 4 - (j < 2 ? 2 - j : 0); for (let x = 0; x < ww; x++) { const n = noise(x * 0.16 + j * 0.05, Math.floor(j / 4)) + (dither(x, j) - 0.5) * 0.3, lip = j < 3 + noise(x * 0.5, 7) * 3; p.dot(x, y - 8 + j, lip ? a[j < 1 ? 5 : j < 2 ? 4 : 3] : b[x > ww - 2 ? 1 : n > 0.7 ? 4 : n < 0.32 ? 2 : 3]); } }
    for (const [dx, j, r, c] of [[21, 0.13, 4, 0], [12, 0.16, 2.4, 1], [4, 0.24, 3.4, 1], [18, 0.33, 2.2, 0], [9, 0.41, 5, 0], [16, 0.45, 2.8, 1], [2, 0.55, 2.4, 0], [12, 0.63, 3.4, 1], [6, 0.74, 5, 1], [15, 0.78, 3, 0], [20, 0.9, 4, 0], [1, 0.9, 3, 0]]) for (const back of left > 30 ? [0, 26] : [0]) cobble(p, left + dx - back - 4, y - 5 + j * H, r, r * 0.68, T(bald ? ['#8c8c98', '#9c98a0'][c] : mix(e, ['#c8c4b8', '#a8a8a4'][c], 0.45))); haze(y + 1, 0.14);
    if (!bald) for (let i = 0; i < 11; i++) { const x = left - 22 + i * 5 + hash(i, 8) * 3, s = (hash(i, 9) - 0.5) * 4; if (x < left + 2 || x > left + 31) for (let q = 0; q < 3; q++) p.limb(x + q, y - 7, x + q * 1.5 + s, y - 11 - hash(i, q) * 5, 1, 1, q % 2 ? a : a.map((_, z) => a[Math.max(1, z - 1)])); }
    else for (const [x, r] of [[-15, 5], [-7, 3], [3, 6], [11, 3.4], [21, 5]]) cobble(p, left + x, y - 4, r, r * 0.6, T('#7c808c'));
  }
  if (look.iced) { const t = T('#5878c8'), x = left - 4; p.rect(x - 9, y - 10, 11, 7, t[3]); p.rect(x - 9, y - 10, 11, 1, t[5]); p.rect(x + 1, y - 10, 1, 7, t[1]); p.rect(x - 9, y - 12, 11, 2, C('#f4f8fc')); p.rect(x - 11, y - 3, 15, 1, C('#8c5c38')); p.dot(x + 4, y - 4, C('#8c5c38')); } // the tackle on a sledge; the ice itself is in `lid`
  else if (look.stand === 'ice') {
    const s = T('#d4ecf8'), H = 21; for (let j = 0; j < H; j++) { const ww = left + 43 - (j > 8 ? (j - 8) * 1.4 : 0) + noise(j * 0.5, 3) * 3; for (let x = 0; x < ww; x++) p.dot(x, y - 8 + j, j < 2 ? C('#ffffff') : s[x > ww - 3 ? 5 : j < 4 ? 4 : noise(x * 0.2 + j * 0.3, 4) > 0.66 ? 4 : noise(x * 0.12, j >> 2) < 0.28 ? 2 : 3]); } haze(y + 1, 0.12);
    const t = T('#e85c40'); for (let j = 0; j < 17; j++) for (let i = -j * 0.62; i <= j * 0.62; i++) p.dot(left - 7 + i, y - 25 + j, Math.abs(i - 1) < j * 0.2 ? C('#38405c') : t[i > j * 0.25 ? 2 : i < -j * 0.35 ? 4 : 3]); // a small tent
  }
  if (look.stand === 'boat') {
    const kind = ['jungle', 'far', 'river', 'swamp', 'north'].includes(id) ? 'canoe' : id === 'flats' || id === 'lake' ? 'skiff' : 'cruiser', x0 = kind === 'canoe' ? left - 6 : left - 14, x1 = left + (kind === 'cruiser' ? 58 : 50), H = kind === 'canoe' ? 10 : 13, hull = T(kind === 'canoe' ? '#a06c40' : kind === 'skiff' ? '#e8f0e8' : '#f0f0ec'), band = T(kind === 'canoe' ? '#7c4c30' : id === 'lake' ? '#c84c3c' : kind === 'skiff' ? '#48a898' : id === 'deep' ? '#c84438' : id === 'reef' ? '#e88838' : '#3464b0');
    if (kind === 'cruiser') { const c = T('#e8ece8'), g = T('#486c94'); p.rect(0, y - 20, left + 3, 13, c[3]); p.rect(0, y - 27, left - 1, 7, c[4]); p.rect(0, y - 25, left - 3, 4, g[3]); p.rect(0, y - 25, left - 3, 1, g[5]); p.rect(0, y - 28, left + 1, 1, band[3]); p.rect(left + 2, y - 20, 1, 13, c[2]); for (const x of [left + 40, left + 47, left + 54]) p.rect(x, y - 12, 1, 6, C('#a8b4c0')); p.rect(left + 40, y - 13, 16, 1, C('#d0d8e0')); }
    for (let j = 0; j < H; j++) { const k = j / H, a = x0 + k * k * 9, b = x1 - k * k * 15 + (j < 2 ? 1 : 0); for (let x = Math.max(0, a); x < b; x++) p.dot(x, y - 7 + j - (x > x1 - 18 ? Math.round(((x - x1 + 18) / 18) ** 2 * 3) : 0), j === 0 ? hull[5] : j === 1 ? hull[2] : j < 5 ? band[j === 2 ? 4 : 3] : hull[k > 0.75 ? 1 : 2]); } haze(y + 1, 0.2);
  }
  return { p, y: over };
}

/** How thick the ice on a frozen lake is drawn. */
export const lidOf = (deep: number): number => Math.round(9 + 7 * Math.max(0.5, Math.min(1.05, deep / 170)));
/** Snow, trodden flat, and the ice cut open below it: clear and blue, with white bubbles frozen into it. */
function paintLid(w: number, over: number, k: number): Pix {
  const T0 = 3 + over, thick = Math.round(9 + 7 * k), p = new Pix(w, T0 + thick + 5), s = T('#e4f0fa'), b = T('#8cd0f0');
  for (let x = 0; x < w; x++) {
    const up = Math.round(noise(x * 0.05, 3) * 2.4), low = thick + noise(x * 0.07, 8) * 3.4;
    for (let y = up; y < T0 + 2; y++) p.dot(x, y, s[y === up ? 5 : noise(x * 0.06 + y * 0.35, 5) > 0.74 ? 2 : y > T0 ? 3 : 4]);
    for (let y = T0 + 2; y < T0 + low; y++) { const j = (y - T0) / low; p.dot(x, y, y > T0 + low - 1.2 ? C('#e8fcff') : b[j < 0.3 ? 5 : j < 0.62 ? 4 : 3]); }
  }
  for (const [x, l] of [[0.17, 5], [0.38, 3], [0.55, 6], [0.71, 4], [0.9, 5]]) for (let i = 0; i < l + 3; i++) { p.dot(x * w + i * 0.7, T0 + 3 + i, C('#f4fcff')); if (i > 2) p.dot(x * w + i * 0.7 - (i - 2) * 1.3, T0 + 3 + i, C('#c8ecfc')); } // cracks
  for (let i = 0; i < w / 11; i++) p.dot((i + hash(i, 3)) * 11, T0 + 5 + hash(i, 4) * (thick - 7), C('#ffffff'));
  return p;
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
  creek: { ground: 'mud', floor: '#b8a880' }, rainy: { ground: 'mud', floor: '#98a088' }, north: { ground: 'mud', floor: '#94a49c' }, frozen: { floor: '#9cb0ac' }, trout: { ground: 'mud', floor: '#bcb494' }, kelp: { ground: 'mud', floor: '#7c8468' }, ice: { ground: 'mud', floor: '#b4d0e0' },
  blue: { ground: 'mud', floor: '#5484b4' }, deep: { water: ['#2c4c88', '#14285c', '#080e24'], rays: 0, floor: '#343e60' },
};
const TUFT: Record<string, string[]> = { pond: ['#6cac48', '#8cbc50'], creek: ['#6cac50', '#509c58'], lake: ['#5ca448', '#7cb04c'], pier: ['#5ca058', '#74ac50'], trout: ['#58a468', '#74b05c'], river: ['#80984c', '#68883c'], rainy: ['#5c9c58', '#78ac58'], north: ['#5c9c5c', '#a89c50'], frozen: ['#5c9c7c', '#74ac74'], swamp: ['#8c9c40', '#6c9840'], flats: ['#58b058', '#74c060'], jungle: ['#6cac44', '#8cac40'], reef: ['#68c070', '#e87c98'], far: ['#78b04c', '#98b04c'], kelp: ['#a85c64', '#7c9c4c'], ice: ['#a86c7c', '#c08890'] };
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
  const look = { ...lookOf(id), ...DOWN[id] }, k = Math.max(0.5, Math.min(1.35, bed / 126)), p = new Pix(w, h), W = look.water, big = pads.length > 0;
  // things behind the fight fade into the water, so that the fish stand out
  const f = big ? 0.3 : 0.14, c = parseInt(W[1].slice(1), 16), fog: Grade = [1 - f, 1 - f, 1 - f, (c >> 16) * f, ((c >> 8) & 255) * f, (c & 255) * f];
  const floor = (x: number) => Math.round(bed + (noise(x * 0.045, id.length + 2) - 0.5) * 7 * k), u: Under = { p, w, h, bed, deep: bed, k, look, grade: fog, rise: 0, floor, foot: floor, plants: [], front: [], lit: new Pix(1, 1), wide: true };
  bandsTo(p, 0, bed + 8, id === 'deep' ? [W[0], W[1], W[1], mix(W[1], W[2], 0.5)] : [mix(W[0], '#ffffff', 0.14), W[0], mix(W[0], W[1], 0.6), W[1], mix(W[1], W[2], 0.4)], 13); bandsTo(p, bed + 8, h, [W[1], W[2]], 4);
  look.under(u);
  if (id === 'blue') { backhills(u, 30, 0.04, 4, 0.5); paintFloor(u); boulder(u, w * 0.9, 17 * k, '#5078a0', '#7898b0'); boulder(u, w * 0.42, 9 * k, '#5078a0'); coral(u, w * 0.62, 'fan', 17 * k + 2, '#8c84c8'); coral(u, w * 0.2, 'fan', 14 * k + 2, '#a07cb8'); }
  if (id === 'pond' || id === 'jungle' || id === 'far') for (const x of [0.2, 0.52, 0.66, 0.74, 0.85, 0.93]) { p.blob(x * w, 0, 8 + hash(x) * 5, 3.4, T('#48884c'), { rough: 0.1, tex: 0.1, lit: -0.12 }); p.rect(x * w - 6, 0, 12, 1, C('#8cc870')); } // lily pads from below
  if (id !== 'deep' && id !== 'blue') { boulder(u, w * 0.04, 15 * k, mix(look.floor, '#8c9498', 0.6), look.ground === 'sand' ? '' : '#6c9c50'); meadow(u, 'grass', 4, 17, TUFT[id] ?? TUFT.pond, 12, 0, 0.24); }
  for (let y = 0; y < bed + 2; y++) for (let x = 0; x < w; x++) { const at = y * p.w + x; p.d[at] = blend(p.d[at], C(W[1]), f); }
  u.grade = [1, 1, 1, 0, 0, 0];
  if (big) {
    const clear = (x: number, y: number, m: number) => pads.every(([a, b, rx, ry]) => ((x - a) / (rx + m)) ** 2 + ((y - b) / (ry + m)) ** 2 > 1), H = h - bed;
    for (let i = 0; i < 7; i++) { const q = 0.08 + hash(i, 61) * 0.86, x = hash(i, 62) * w, y = bed + q * H, r = 1.6 + q * 5 * hash(i, 63); if (clear(x, y, r + 5)) cobble(p, x, y + r, r * 1.3, r * 0.9, T(mix(look.floor, i % 3 ? '#8c9090' : W[2], 0.35))); }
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
/** Paint a spot, or hand back the painting from before. `more` adds to what is under water, for a dive: taller and wider than the view from the bank. */
export function paint(id: string, time: Time, w: number, h: number, top: number, left: number, surf: number, lite = false, more?: (u: Under) => void): Painted {
  const key = `${id}|${time}|${w}|${h}|${top}|${left}|${lite}|${surf}`, hit = last.find((q) => q.key === key);
  if (hit) return hit;
  const look = lookOf(id), night = time === 'night', hz = surf - 8, deep = h - surf, bed = Math.round(deep * 0.74 * (look.shallow ?? 1)), k = Math.max(0.5, Math.min(1.05, deep / 170)), G = SEA[time], air = mix(SKY.day[3], SKY.day[2], 0.4);
  const sky = new Pix(w, surf + 4), sun = paintSky(sky, look, time, top, hz), far = new Pix(w, surf + 2), lit = new Pix(w, h), mark: Record<string, [number, number]> = {}, floor = (x: number) => Math.round(bed + (noise(x * 0.045, id.length + 2) - 0.5) * 7 * k), rise = surf - top;
  look.far({ p: far, lit, w, y: hz, k: Math.max(0.4, Math.min(1.15, (hz - top) / 62)), air, night: night || time === 'dusk', mark, rise, deep: bed, foot: (x) => surf + floor(x) });
  const by = look.near ? new Pix(w, surf + 2) : null; look.near?.({ p: by!, lit, w, y: surf, k: Math.max(0.4, Math.min(1.15, (hz - top) / 62)), air, night: night || time === 'dusk', mark, rise, deep: bed, foot: (x) => surf + floor(x) });
  const wp = new Pix(w, deep), gw = new Pix(w, deep), u: Under = { p: wp, w, h: deep, bed, deep: more ? Math.min(bed, 200) : bed, k, look, grade: G, rise, floor, foot: floor, plants: [], front: [], lit: gw };
  bandsTo(wp, 0, deep, [mix(look.water[0], '#ffffff', 0.12), look.water[0], look.water[1], mix(look.water[1], look.water[2], 0.6), look.water[2]], 15);
  look.under(u); more?.(u); lit.put(gw, 0, surf);
  // the surface seen from just above: sky far away, water near by
  const top3 = graded(look.water[0], G), strip = new Pix(w, surf - hz + 1), s3 = SKY[time][3]; const mid = graded(look.water[1], G); bandsTo(strip, 0, strip.h, [mix(s3, mid, 0.55), mix(top3, mid, 0.35), top3], 5);
  const st = paintStand(look, id, left, deep, bed), n = Math.round(w * 0.024 * (look.clouds ?? 1)) + 1, sc = Math.max(0.55, Math.min(1, (surf - top) / 90)), own = [...id].reduce((a, c) => a * 3 + c.charCodeAt(0), 0) % 97;
  const out: Painted = {
    key, id, time, w, h, top, left, foot: floor, surf, hz, bed: surf + bed, sky: sky.canvas(), far: far.canvas(AIR[time]), lights: lit.canvas(), water: wp.canvas(G), strip: strip.canvas(), near: by && by.canvas(AIR[time]), stand: st.p.canvas(AIR[time]), lid: look.iced ? paintLid(w, surf - hz, k).canvas(AIR[time]) : null, shaft: beam(bed),
    clouds: Array.from({ length: n }, (_, i) => { const big = i % 2 === 0, cw = (big ? 44 + hash(i, own) * 34 : 22 + hash(i, own + 1) * 16) * sc; return { c: cloud(cw, cw * (big ? 0.34 : 0.3), i * 7 + own, time, look.grey ?? 0), x: hash(i, own + 9) * (w + 90), y: top + (surf - top) * (big ? 0.28 + hash(i, own + 2) * 0.26 : 0.04 + hash(i, own + 3) * 0.26), v: big ? 1.6 + hash(i) : 3 + hash(i) * 1.5 }; }).sort((a, b) => a.v - b.v),
    plants: u.plants, front: u.front, glints: !lite && look.rays && time !== 'night' ? ripples(w, Math.round(20 * k), true, 0.3 * look.rays) : [], net: !lite && look.ground !== 'none' && look.rays > 0.6 && !look.dark && !night ? ripples(w, deep - bed, false, 0.24 * look.rays) : [],
    look, anchor: mark, sun, edge: [night ? '#a8c8f0' : time === 'dusk' ? '#ffd8b8' : '#ffffff', mix(top3, night ? '#7898d0' : '#ffffff', 0.5), top3, graded(mix(look.water[2], '#081028', 0.25), G)],
  };
  if (!lite) { for (const q of [...out.plants, ...out.front]) q.y += surf; last = [out, ...last].slice(0, 4); }
  return out;
}
