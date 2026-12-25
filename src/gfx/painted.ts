// A trial: the map painted like the fishing view, with the same colours, the
// same lit lumps and speckled seams, and the same earth and stones along the
// water. The game does not use it yet; `trial` in land.ts lets it in.
import { TILE, tile, under, type Board } from '../data/world.ts';
import { mix } from '../art/color.ts';
import { blend, C, dither, hash, Pix, stamp, T, type Tones } from './pix.ts';
import { cobble, rock } from './stone.ts';
import { lookOf } from './scenery.ts';

// ---- colours ----
export interface Paint { grass: string; dry: string; path: string; earth: string; leaf: string[]; wood: string; plank: string; stone: string[]; roof: string; wall: string; trim: string; shade: string }
export const PAINT: Paint = { grass: '#7ca44c', dry: '#a8b058', path: '#c49c6c', earth: '#94704c', leaf: ['#5c9444', '#4c8844', '#74a044'], wood: '#7c5838', plank: '#a87c50', stone: ['#a49c90', '#8c8c8c', '#b4a894'], roof: '#8494a4', wall: '#b84c3c', trim: '#f0e4d0', shade: '#1c2c48' };

/** The same art in lighter colours, nearer to the map as it is today. */
export const BRIGHT: Partial<Paint> = { grass: '#8cc454', dry: '#b8d460', path: '#e0bc84', earth: '#a87c54', leaf: ['#68ac48', '#54a050', '#84b848'], plank: '#c09058', roof: '#7c9cc0', wall: '#d05440' };

// ---- laid out by hand ----
/** Something that stands on the map: its middle and its foot in pixels, which one it is, and how far it hangs over what stands behind it. */
export interface Prop { kind: string; x: number; y: number; v: number; over: number }
/** A place that was composed instead of built from tiles. */
export interface Hand {
  rows: string[];
  /** Curves people walk along: across, down, how wide there. */
  ways: [number, number, number][][];
  worn: [number, number, number, number, number][];
  /** A rise in the land that runs out at both ends, with steps between two points across. */
  ledge: { line: [number, number][]; high: number; steps: [number, number] };
  /** Beds of dug earth. */ plots: [number, number, number, number][];
  blooms: [number, number, number][];
  /** Where nobody mows: middle and reach. */ long: [number, number, number, number][];
  props: Prop[];
}

// ---- shapes ----
export const cell = (x: number, y: number, s: number): number => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
/** Smooth randomness over an area, 0 to 1. */
export function soft(x: number, y: number, s: number): number {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return (cell(i, j, s) * (1 - u) + cell(i + 1, j, s) * u) * (1 - v) + (cell(i, j + 1, s) * (1 - u) + cell(i + 1, j + 1, s) * u) * v;
}
export const cloudy = (x: number, y: number, s: number): number => soft(x, y, s) * 0.62 + soft(x * 2.3 + 7, y * 2.3 + 3, s + 1) * 0.26 + soft(x * 5.1, y * 5.1, s + 2) * 0.12;

/** Tiles of a kind as one shape with a drawn edge instead of steps: blurred, then cut where it is half full. */
function melt(b: Board, on: (x: number, y: number) => boolean, r: number, wild: number, seed: number): Uint8Array {
  const W = b.cols * TILE, H = b.rows.length * TILE, m = new Float32Array(W * H), t = new Float32Array(W * H);
  for (let y = 0; y < H; y += TILE) for (let x = 0; x < W; x += TILE) if (on(x / TILE, y / TILE)) for (let j = 0; j < TILE; j++) m.fill(1, (y + j) * W + x, (y + j) * W + x + TILE);
  const n = r * 2 + 1;
  for (let k = 0; k < 2; k++) {
    for (let y = 0; y < H; y++) { let s = 0; for (let i = -r; i <= r; i++) s += m[y * W + Math.max(0, i)]; for (let x = 0; x < W; x++) { t[y * W + x] = s / n; s += m[y * W + Math.min(W - 1, x + r + 1)] - m[y * W + Math.max(0, x - r)]; } }
    for (let x = 0; x < W; x++) { let s = 0; for (let i = -r; i <= r; i++) s += t[Math.max(0, i) * W + x]; for (let y = 0; y < H; y++) { m[y * W + x] = s / n; s += t[Math.min(H - 1, y + r + 1) * W + x] - t[Math.max(0, y - r) * W + x]; } }
  }
  const out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out[y * W + x] = +(m[y * W + x] + (cloudy(x / 11, y / 11, seed) - 0.5) * wild > 0.5);
  return out;
}
/** How far every marked pixel is from the edge of its shape. */
function reach(m: Uint8Array, W: number, H: number): Float32Array {
  const d = new Float32Array(W * H), D = 1.4;
  for (let i = 0; i < d.length; i++) d[i] = m[i] ? 999 : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!d[i]) continue; let v = d[i]; if (x) v = Math.min(v, d[i - 1] + 1); if (y) { v = Math.min(v, d[i - W] + 1); if (x) v = Math.min(v, d[i - W - 1] + D); if (x < W - 1) v = Math.min(v, d[i - W + 1] + D); } d[i] = v; }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!d[i]) continue; let v = d[i]; if (x < W - 1) v = Math.min(v, d[i + 1] + 1); if (y < H - 1) { v = Math.min(v, d[i + W] + 1); if (x < W - 1) v = Math.min(v, d[i + W + 1] + D); if (x) v = Math.min(v, d[i + W - 1] + D); } d[i] = v; }
  return d;
}

/** The tones of something that grows, its brightest one held back: in the sun it is yellow, never white. */
export const greens = (c: string): Tones => { const t = T(c); return [t[0], t[1], t[2], t[3], t[4], blend(t[4], blend(t[5], C('#e8e070'), 0.55), 0.4)]; };

// ---- leaves ----
export type Lump = [x: number, y: number, rx: number, ry: number];
/** Leaves in round lumps that lie on each other, the front ones last: one light from the upper left, scalloped edges, dark where one hangs over another. */
export function leafy(p: Pix, lumps: Lump[], cx: number, cy: number, t: Tones, s: number, flip = false): void {
  const L = lumps.map(([x, y, rx, ry]) => ({ x: cx + (flip ? -x : x), y: cy + y, rx, ry })), who = new Int8Array(p.w * p.h).fill(-1), at = (x: number, y: number) => (x < 0 || y < 0 || x >= p.w || y >= p.h ? -1 : who[y * p.w + x]);
  let top = 1e9, low = -1e9; for (const l of L) { top = Math.min(top, l.y - l.ry); low = Math.max(low, l.y + l.ry); }
  L.forEach((l, n) => { const k = Math.max(5, Math.round((l.rx + l.ry) * 0.62)); for (let y = Math.floor(l.y - l.ry - 3); y <= l.y + l.ry + 3; y++) for (let x = Math.floor(l.x - l.rx - 3); x <= l.x + l.rx + 3; x++) { if (x < 0 || y < 0 || x >= p.w || y >= p.h) continue; const u = (x - l.x) / l.rx, v = (y - l.y) / l.ry, a = Math.atan2(v, u); if (Math.hypot(u, v) < 0.93 + Math.abs(Math.sin((a * k) / 2 + n * 1.7 + s)) * 0.17) who[y * p.w + x] = n; } });
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const n = at(x, y); if (n < 0) continue;
    const l = L[n], u = (x - l.x) / l.rx, v = (y - l.y) / l.ry, row = Math.floor(y / 2), leaf = cell(Math.floor((x + (row % 2) * 1.5) / 3), row, s + n);
    let k = -u * 0.44 - v * 0.6 + (0.5 - (y - top) / (low - top)) * 0.55 + (leaf - 0.5) * 0.62 + (dither(x, y) - 0.5) * 0.1;
    if (Math.max(at(x, y + 1), at(x + 1, y), at(x, y + 2), at(x + 1, y + 2)) > n) k -= 0.7; // in the shade of the lump before it
    let c = k > 0.86 ? 5 : k > 0.4 ? 4 : k > -0.12 ? 3 : k > -0.55 ? 2 : 1;
    if (at(x, y - 1) < 0 && at(x - 1, y) < 0) c = Math.max(c, 3);
    if (at(x, y + 1) < 0 || (at(x + 1, y) < 0 && v > -0.3)) c = Math.min(c, 1);
    p.dot(x, y, t[c]);
  }
  edge(p, t[0]);
}
/** A thin edge in the darkest tone of the thing itself; lighter where the light comes from. */
export function edge(p: Pix, dark: number, lit = dark): void {
  const s = p.d.slice(), on = (x: number, y: number) => x >= 0 && y >= 0 && x < p.w && y < p.h && s[y * p.w + x] !== 0;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (!s[y * p.w + x]) { if (on(x, y - 1) || on(x - 1, y)) p.d[y * p.w + x] = dark; else if (on(x + 1, y) || on(x, y + 1)) p.d[y * p.w + x] = lit; }
}
const CROWNS: Lump[][] = [
  [[-11, 5, 8, 7], [11, 6, 8, 7], [0, 9, 10, 7], [-7, -5, 9, 8], [9, -4, 9, 8], [1, 1, 9, 8], [-1, -12, 9, 8], [-6, 4, 6, 5]],
  [[-12, 3, 7, 7], [12, 4, 7, 7], [-5, 8, 9, 7], [7, 8, 9, 7], [10, -6, 8, 7], [-8, -7, 9, 8], [2, -3, 10, 8], [2, -13, 8, 7], [-10, 2, 5, 4]],
  [[11, 5, 8, 7], [-10, 6, 9, 7], [2, 9, 9, 7], [10, -4, 8, 8], [-9, -4, 9, 8], [0, -1, 9, 8], [3, -11, 9, 8], [-5, -11, 6, 6], [8, 3, 5, 4]],
];
/** A tree two tiles wide. `v` picks the crown, how it is turned and how far it stands off its square. */
function tree(v: number, q: Paint): Pix {
  const dx = Math.round((hash(v, 3) - 0.5) * 6), pad = Math.abs(dx), p = new Pix(42 + pad * 2, 54), cx = 21 + pad + dx, w = T(q.wood), up = v % 3 === 1 ? 1 : 0;
  for (let y = 38 - up; y < 53; y++) { const f = Math.max(0, y - 49) * 1.1, a = Math.round(cx - 3 - f), z = Math.round(cx + 3 + f); for (let x = a; x < z; x++) p.dot(x, y, y < 43 ? w[1] : x === a ? w[4] : x > z - 3 ? w[1] : (x + (y >> 2)) % 3 ? w[3] : w[2]); }
  leafy(p, CROWNS[v % 3], cx, 24 - up, T(q.leaf[Math.floor(hash(v, 9) * 3)]), v, hash(v, 5) > 0.5);
  return p;
}
const SIZES: [number, number, number][] = [[1, 1, 0], [0.82, 0.8, 1], [1.2, 1.16, 2], [0.92, 1.12, 1], [1.1, 0.92, 0], [0.74, 0.9, 2], [1.26, 1.05, 1], [0.96, 1.2, 0], [0.86, 0.94, 2], [1.12, 1.1, 1], [1.04, 0.86, 2], [0.9, 1.04, 0]];
/** The same trees grown wild: each has its own size and stands where its seed fell. */
export function wildTree(v: number): Pix {
  const [sx, sy, k] = SIZES[v % 12], dx = Math.round((hash(v, 23) - 0.5) * 15), up = Math.round(hash(v, 24) * 9), pad = Math.abs(dx), hw = Math.round(24 * sx) + 2, h = Math.round(48 * sy) + 12, p = new Pix(hw * 2 + pad * 2, h + up), cx = hw + pad + dx, foot = h - 1, w = T(['#7c5838', '#6c5444', '#846040'][v % 3]), l = Math.round(26 * sy), tw = Math.max(2, Math.round(3 * sx));
  for (let y = foot - 16; y <= foot; y++) { const f = Math.max(0, y - foot + 3) * 1.1, lean = Math.round(((foot - y) / 16) * (hash(v, 25) - 0.5) * 4), a = Math.round(cx - tw - f) + lean, z = Math.round(cx + tw + f) + lean; for (let x = a; x < z; x++) p.dot(x, y, y < foot - 9 ? w[1] : x === a ? w[4] : x > z - 3 ? w[1] : (x + (y >> 2)) % 3 ? w[3] : w[2]); }
  leafy(p, CROWNS[k].map(([x, y, a, b]) => [x * sx, y * sy, a * (0.6 + sx * 0.4), b * (0.6 + sy * 0.4)]), cx, h - l - 3, greens(['#5c9444', '#4c8844', '#74a044', '#689848', '#548c50', '#889c48'][Math.floor(hash(v, 26) * 6)]), v, hash(v, 5) > 0.5);
  return p;
}
function bush(v: number, q: Paint): Pix {
  const p = new Pix(22, 20); leafy(p, [[-5, 3, 5, 5], [5, 3, 5, 5], [0, -2, 6, 5], [0, 4, 5, 4]], 11, 11, T(q.leaf[1 + (v % 2)]), v + 40, v % 2 > 0);
  if (v % 3 === 0) for (const [x, y] of [[7, 8], [12, 6], [14, 12], [8, 14], [10, 11]]) { p.dot(x, y, C('#e4604c')); p.dot(x - 1, y - 1, C('#fca080')); }
  return p;
}
/** Blades from one foot, bent outward. */
function blades(p: Pix, x: number, y: number, n: number, h: number, t: Tones, s: number, wide = 1): void {
  for (let i = 0; i < n; i++) { const a = n < 2 ? 0 : (i / (n - 1)) * 2 - 1, H = h * (1 - Math.abs(a) * 0.35) * (0.8 + hash(i, s) * 0.3), b = a * wide * h * 0.36 + (hash(i, s + 1) - 0.5); for (let j = 0; j < H; j++) { const k = j / H; p.dot(x + a * wide * 1.6 + b * k * k, y - j, t[k > 0.8 ? 5 : k > 0.45 ? 4 : i % 2 ? 3 : 2]); } }
}
/** One tuft of tall grass, drawn by hand: a fan of broad blades out of a dark foot. */
const TUFT = `
......e.......
.....ea...e...
.e...ea..ea...
.ea..ab..ab..e
..ab.ab.ab..ea
..aabab.ab.ab.
e..bbabbabab..
ab.bbbbbabbb..
.abcbbbcbbc...
..bccbccbcc...
...ccdccdc....
....dddddd....`;
/** Two rows of tufts a tile, the second one between those of the first. `v` 0 to 11 turns and shifts them. */
function tall(v: number): Pix {
  const p = new Pix(24, 24), t = greens('#74a840'), u = greens('#64983c'), col = (q: Tones) => ({ e: '#' + hx(q[5]), a: '#' + hx(q[4]), b: '#' + hx(q[3]), c: '#' + hx(q[2]), d: '#' + hx(q[1]) });
  stamp(p, TUFT, col(u), 5 + (v % 3), 2 + (v % 2), v % 2 > 0); stamp(p, TUFT, col(t), -1 + ((v >> 1) % 2), 10 + (v % 2), v % 3 > 0); stamp(p, TUFT, col(v % 4 ? t : u), 11 + ((v >> 2) % 2), 11 - (v % 2), v % 5 > 2);
  if (v % 4 === 0) { p.rect(12, 1, 1, 6, C('#c0a058')); p.rect(12, 0, 1, 3, C('#e4c880')); p.rect(13, 1, 1, 3, C('#c8a058')); }
  return p;
}
const BLOOMS = [['#fcf4e0', '#e0d0b0', '#f0b83c'], ['#e86c4c', '#b84838', '#fcd068'], ['#f4c84c', '#d09430', '#8c5828']];
/** A drift of flowers: thick in the middle, a few that wandered off. */
function flowers(v: number, sway: number, q: Paint): Pix {
  const p = new Pix(26, 26), n = 7 + (v % 3), g = greens(q.grass);
  for (let i = 0; i < n; i++) { const a = i * 2.4 + v, r = 1 + Math.sqrt(i / n) * 10, x = 13 + Math.cos(a) * r, y = 14 + Math.sin(a) * r * 0.8, [c, d, m] = BLOOMS[(v >> 2) % 4 === 3 ? (i % 2 ? 0 : 2) : (v >> 2) % 3 === (i % 5 === 0 ? 0 : 9) ? 2 : (v >> 2) % 2], s = (i + sway) % 2; p.dot(x, y + 2, g[2]); p.dot(x, y + 3, g[2]); p.dot(x + 1, y + 3, g[4]); p.dot(x - 1 + s, y, C(c)); p.dot(x + 1 + s, y, C(d)); p.dot(x + s, y - 1, C(c)); p.dot(x + s, y + 1, C(d)); p.dot(x + s, y, C(m)); if (i < 4) { p.dot(x - 1 + s, y - 1, C(c)); p.dot(x + 1 + s, y - 1, C(c)); p.dot(x + 1 + s, y + 1, C(d)); p.dot(x - 1 + s, y + 1, C(d)); } }
  return p;
}
function reeds(v: number): Pix {
  const p = new Pix(24, 34), t = greens('#6c9440'), d = greens('#4c7c40'), h = C('#6c4028'), H = C('#94603c');
  for (let i = 0; i < 7; i++) { const x = 5 + i * 2.2 + hash(i, v), l = (i - 3) * 1.5 + (hash(i, v + 2) - 0.5) * 3, y = 9 + Math.abs(i - 3) * 2 + hash(i, v + 1) * 5; for (let j = 0; j <= 32 - y; j++) { const k = j / (32 - y), X = x + l * k * k; p.dot(X, 32 - j, (i % 2 ? t : d)[k > 0.8 ? 5 : k > 0.4 ? 4 : 3]); if (k < 0.75) p.dot(X + 1, 32 - j, (i % 2 ? t : d)[2]); } }
  for (let i = 0; i < 2 + (v % 2); i++) { const x = 7 + i * 5 + hash(i, v + 7) * 2, y = 4 + hash(i, v + 8) * 6; p.limb(x, 31, x, y + 5, 1, 1, [d[1], d[1], d[2], d[2], d[3], d[3]]); p.rect(x - 1, y, 2, 6, h); p.rect(x - 1, y, 1, 5, H); p.dot(x - 1, y - 1, t[3]); p.dot(x - 1, y - 2, t[4]); }
  blades(p, 7, 32, 4, 9, t, v); blades(p, 15, 33, 4, 8, d, v + 3);
  return p;
}
/** Leaves on the water, one big and some small, each with its notch and its shadow. */
function lily(v: number): Pix {
  const p = new Pix(28, 22), t = T(['#6ca444', '#5c9c50'][v % 2]), one = (x: number, y: number, r: number, a: number) => {
    for (let j = -r; j <= r + 1; j++) for (let i = -r * 1.4; i <= r * 1.4; i++) if ((i / (r * 1.4)) ** 2 + (j / r) ** 2 <= 1) p.dot(x + i + 1, y + j + 2, blend(C('#1c4c50'), C('#0c2838'), 0.2));
    for (let j = -r; j <= r; j++) for (let i = -r * 1.4; i <= r * 1.4; i++) { const q = (i / (r * 1.4)) ** 2 + (j / r) ** 2, an = Math.atan2(j * 1.4, i); if (q > 1.02 || (Math.abs(((an - a + 9.42) % 6.283) - 3.1416) < 0.32 && q > 0.05)) continue; p.dot(x + i, y + j, t[q > 0.72 ? (i + j < 0 ? 5 : 2) : Math.abs(Math.sin(an * 3.5)) < 0.18 && r > 3 ? 2 : i + j < 0 ? 4 : 3]); }
  };
  const L: [number, number, number, number][] = [[[10, 9, 5, 0.6], [20, 14, 3, 2.4], [21, 6, 2, 4]], [[16, 11, 5, 2.6], [6, 7, 3, 0.4], [7, 15, 2, 5]], [[8, 13, 4, 5.2], [18, 8, 4, 1.6], [16, 17, 2, 3]]][v % 3] as [number, number, number, number][];
  for (const l of L) one(...l);
  if (v % 3 !== 1) { const [x, y] = L[0]; stamp(p, '..a../.aba./abbba/cbybc/.ccc.', { a: '#fce8ec', b: '#f0b0c0', c: '#c87090', y: '#fcd060' }, x - 1, y - 5); }
  return p;
}
function sign(q: Paint): Pix {
  const p = new Pix(22, 24), t = T(q.plank), d = T(q.wood);
  p.rect(9, 12, 4, 11, d[3]); p.rect(9, 12, 1, 11, d[4]); p.rect(12, 12, 1, 11, d[1]); p.rect(9, 14, 4, 2, d[1]);
  p.rect(2, 3, 18, 11, t[3]); p.rect(2, 3, 18, 1, t[5]); p.rect(2, 4, 1, 10, t[4]); p.rect(2, 8, 18, 1, t[2]); p.rect(2, 9, 18, 1, t[4]); p.rect(2, 13, 18, 1, t[1]); p.dot(1, 5, t[4]); p.dot(20, 10, t[2]); p.dot(20, 11, t[2]); p.rect(14, 5, 4, 1, t[2]); p.rect(4, 11, 5, 1, t[2]);
  p.rect(4, 5, 14, 7, d[1]); stamp(p, '..www...w/.wwwww.ww/wkwwwwww./.wwwww.ww/..www...w', { w: '#f4dca8', k: '#5c4028' }, 6, 6);
  edge(p, d[0]); blades(p, 7, 23, 3, 5, greens(q.grass), 2); blades(p, 14, 23, 3, 4, greens(q.grass), 5); return p;
}
/** Split rails between old posts. */
function fence(v: number, x: number, q: Paint): Pix {
  const p = new Pix(16, 20), t = T('#a89070'), a = v === 1 ? 6 : 0, z = v === 2 ? 10 : 16;
  for (const [y, k] of [[7, x], [12, x + 1]]) for (let i = a; i < z; i++) { const s = Math.round(Math.sin((i + k * 16) * 0.13) * 0.8); p.dot(i, y + s, t[5]); p.dot(i, y + 1 + s, t[(i + k * 5) % 9 === 0 ? 2 : 3]); p.dot(i, y + 2 + s, t[1]); }
  if (v || x % 2 === 0) { p.rect(6, 4 - (x % 3 === 0 ? 1 : 0), 4, 15, t[3]); p.rect(6, 4, 1, 14, t[5]); p.rect(9, 4, 1, 14, t[1]); p.rect(7, 3, 2, 1, t[4]); p.dot(7, 9, t[2]); p.dot(8, 14, t[2]); blades(p, 5, 19, 3, 4, T(q.grass), x); blades(p, 11, 19, 3, 5, T(q.grass), x + 9); }
  const s = p.d.slice(); for (let y = 1; y < 20; y++) for (let i = 0; i < 16; i++) if (!s[y * 16 + i] && s[(y - 1) * 16 + i]) p.dot(i, y, t[0]);
  return p;
}
function corn(v: number): Pix {
  const p = new Pix(24, 34), t = greens('#6c9840'), d = greens('#4c7c38'), y0 = 32;
  p.limb(12, y0, 12 + (v % 3) - 1, 7, 2, 2, d);
  for (const [y, s, l] of [[24, -1, 8], [21, 1, 9], [16, -1, 9], [13, 1, 8], [27, 1, 7]]) for (let i = 0; i < l; i++) { const k = i / l, Y = y - Math.sin(k * 2.7) * 5 + (hash(y, v) - 0.5) * 2, X = 12 + s * (i + 1); p.dot(X, Y, t[k < 0.6 ? (s < 0 ? 5 : 4) : 4]); p.dot(X, Y + 1, t[s < 0 ? 3 : 2]); if (k < 0.7) p.dot(X, Y + 2, d[2]); }
  const c = T('#f0bc3c'); p.rect(13, 15, 3, 6, c[3]); p.rect(13, 15, 1, 6, c[5]); p.rect(15, 16, 1, 5, c[2]); p.dot(14, 14, C('#a86038')); p.dot(15, 13, C('#a86038')); p.dot(13, 21, t[3]); p.dot(14, 21, t[2]);
  for (const [x, y] of [[-3, 4], [-1, 1], [1, 2], [3, 5], [0, 4]]) { p.limb(12, 8, 12 + x, y, 1, 1, T('#c8a858')); }
  edge(p, d[0]); return p;
}
/** The farm: the red walls, white trim and grey roof you see across the water when you fish. */
export interface Home { wall: string; roof: string; trim: string; door: string; shop?: boolean }
function house(o: Home, lit: boolean, q: Paint): Pix {
  const p = new Pix(108, 102), w = T(o.wall), r = T(o.roof), t = T(o.trim), y0 = 60, foot = 98, dk = T(q.wood);
  for (let y = y0; y < foot; y++) for (let x = 11; x < 97; x++) { const u = (x - 11) % 5, n = cell(Math.floor((x - 11) / 5), 0, 3); p.dot(x, y, w[u === 4 ? 1 : u === 0 ? 4 : n > 0.72 && y > 74 ? 4 : n < 0.25 ? 2 : 3]); }
  for (let x = 11; x < 97; x++) for (let y = y0; y < y0 + 7; y++) if (y < y0 + 4 || dither(x, y) > 0.5) p.dot(x, y, w[1]); // the shade of the roof
  for (const x of [11, 94]) { p.rect(x, y0 + 2, 3, foot - y0 - 2, t[3]); p.rect(x, y0 + 2, 1, foot - y0 - 2, t[5]); p.rect(x + 2, y0 + 2, 1, foot - y0 - 2, t[2]); p.rect(x, y0, 3, 4, t[2]); }
  for (let i = 0; i < 13; i++) { const x = 14 + i * 6.7, k = hash(i, 4); cobble(p, x, foot + 1, 3.6 + k, 2.8, T(q.stone[i % 3])); }
  const glass = T(lit ? '#f09c30' : '#6c98a8'), win = (x: number, ww: number) => {
    p.rect(x - 1, 70, ww + 2, 17, t[1]); p.rect(x, 71, ww, 15, t[4]); p.rect(x + 2, 73, ww - 4, 11, glass[lit ? 3 : 2]);
    for (let j = 0; j < 11; j++) for (let i = 0; i < ww - 4; i++) { const k = (i + j) % 13; if (k > 5 && k < 9) p.dot(x + 2 + i, 73 + j, glass[lit ? 4 : 3]); if (j < 2) p.dot(x + 2 + i, 73 + j, glass[1]); }
    for (let j = 0; j < 11; j++) { const c = [4, 4, 3, 3, 2, 1, 1, 2, 2, 2, 2][j]; p.rect(x + 2, 73 + j, c, 1, t[j % 3 ? 5 : 4]); p.rect(x + ww - 2 - c, 73 + j, c, 1, t[j % 3 ? 4 : 3]); if (j === 5) { p.dot(x + 2, 73 + j, C('#c87848')); p.dot(x + ww - 3, 73 + j, C('#c87848')); } }
    p.rect(x + (ww >> 1) - 1, 72, 2, 13, t[4]); p.rect(x + 2, 78, ww - 4, 1, t[4]); p.rect(x - 2, 86, ww + 4, 1, t[5]);
    p.rect(x - 1, 87, ww + 2, 4, dk[3]); p.rect(x - 1, 87, ww + 2, 1, dk[4]); p.rect(x - 1, 90, ww + 2, 1, dk[1]); // a box with flowers
    for (let i = 0; i < ww; i += 2) { const k = hash(i, x); p.dot(x + i, 86, C('#5c9444')); p.dot(x + i + 1, 85, C(k > 0.5 ? '#5c9444' : '#7cb04c')); if (k > 0.35) { p.dot(x + i, 84 + (k > 0.7 ? 1 : 0), C(['#fcf0e0', '#f0b840', '#f08c9c'][i % 3])); p.dot(x + i + 1, 85 + (k > 0.7 ? 1 : 0), C(['#d8c0a8', '#d08c30', '#c86078'][i % 3])); } }
  };
  win(20, 17); win(71, 17);
  const d = T(o.door); p.rect(43, 66, 22, 32, t[3]); p.rect(43, 66, 1, 32, t[5]); p.rect(43, 66, 22, 1, t[5]); p.rect(64, 67, 1, 31, t[1]);
  for (let y = 69; y < 98; y++) for (let x = 46; x < 62; x++) p.dot(x, y, d[(x - 46) % 4 === 3 ? 1 : (x - 46) % 4 === 0 ? 4 : 3]);
  p.rect(46, 69, 16, 1, d[1]); for (const y of [75, 90]) p.rect(46, y, 16, 1, d[1]); p.rect(51, 71, 6, 3, glass[lit ? 5 : 3]); p.dot(59, 84, C('#f8d468')); p.dot(59, 85, C('#a87830'));
  p.rect(39, 96, 30, 4, T(q.stone[2])[4]); p.rect(39, 96, 30, 1, T(q.stone[2])[5]); p.rect(39, 99, 30, 2, T(q.stone[2])[1]); p.dot(48, 97, T(q.stone[2])[2]); p.dot(57, 98, T(q.stone[2])[2]);
  p.rect(67, 72, 3, 4, C(lit ? '#fff0a0' : '#e8c868')); p.rect(67, 71, 3, 1, dk[0]); p.rect(67, 76, 3, 1, dk[0]); // a lantern
  // the roof: a wide slope with its ends cut off, shingle by shingle
  const eave = 63;
  for (let y = 10; y < eave; y++) {
    const j = y - 10, row = Math.floor(j / 6), jj = j % 6, cut = Math.max(0, 30 - j) * 0.55, a = Math.round(4 + cut), z = Math.round(104 - cut), hip = (z - 104 + (53 - j) * 0.72);
    for (let x = a; x < z; x++) {
      const X = x + (row % 2) * 4 + Math.floor(row / 2) * 2, n = Math.floor(X / 8), u = X % 8, k = cell(n, row, 5), side = x > z - 6 - Math.max(0, hip * 0.4), drop = k > 0.75 ? 1 : 0;
      let c = jj === 0 ? 4 : jj >= 5 - (drop && u > 1 ? 1 : 0) ? 1 : u === 0 ? 2 : k > 0.82 ? 4 : k < 0.2 ? 2 : 3;
      if (jj === 1 && u > 0 && u < 5 && k > 0.3) c = 4; if (x < a + 4 && c > 1) c = Math.min(5, c + 1); if (side) c = Math.max(1, c - 1); if (y > eave - 3) c = y === eave - 1 ? 0 : 1; if (j < 3) c = j === 0 ? 5 : j === 1 ? 4 : 2;
      p.dot(x, y, r[c]);
    }
  }
  for (const [x, y, n] of [[10, 52, 11], [15, 46, 6], [25, 57, 9], [84, 57, 10], [91, 51, 6]]) for (let i = 0; i < n; i++) for (let j = 0; j < 4 - (i % 3); j++) if (cell(i, j, x) > 0.25) p.dot(x + i, y + j, T('#7c9c4c')[j ? 3 : 4]); // moss
  { const x = 78, s = T(q.stone[0]); for (let y = 2; y < 24; y++) for (let i = 0; i < 13; i++) p.dot(x + i, y, s[2]); for (const [a, b, c, k] of [[3, 7, 3.2, 1], [9.4, 7, 3, 0], [6, 11.5, 3.6, 2], [1.6, 12, 2.2, 0], [11.4, 11.6, 2, 1], [3.4, 16.5, 3.2, 0], [9.6, 16.4, 3, 2], [6, 21, 3.4, 1], [1.6, 21, 2, 2], [11.3, 21, 2, 0]]) cobble(p, x + a, y0 - 60 + b + 2, c, 2.2, T(q.stone[k])); p.rect(x - 1, 1, 15, 3, s[4]); p.rect(x - 1, 1, 15, 1, s[5]); p.rect(x - 1, 4, 15, 1, s[1]); p.rect(x + 2, 1, 9, 1, C('#3c3440')); }
  if (o.shop) {
    const a = T('#c8503c'), c = T('#f0e0c4'); for (let x = 9; x < 99; x++) { const st = Math.floor((x - 9) / 9), u = (x - 9) % 9, z = 70 + (u > 0 && u < 8 ? 2 : 0) + (u > 2 && u < 6 ? 1 : 0), t = st % 2 ? c : a; for (let y = 61; y < z; y++) p.dot(x, y, t[y < 63 ? 5 : y < 66 ? 4 : y > 69 ? 2 : 3]); p.dot(x, z, t[1]); }
    const bd = T(q.wood); p.rect(31, 28, 46, 23, bd[0]); p.rect(32, 29, 44, 21, bd[3]); p.rect(32, 29, 44, 1, bd[5]); p.rect(32, 49, 44, 1, bd[1]); p.rect(35, 32, 38, 15, T('#3c6478')[2]); p.rect(35, 32, 38, 1, T('#3c6478')[1]);
    stamp(p, '........yyyy......../.....yyyyyyyyy....o/...yyyYYYYyyyyy.oo/.kyyYYyyyyyyyyooo/yyyyyyyyyyyyyyyoo./.yyyyyyyyyyyyyoooo/...oyyyyyyyooo..oo/.....ooooooo.....o/........ooo.......', { y: '#f4c050', Y: '#fce494', o: '#cc8834', k: '#2c2434' }, 44, 35);
  } else leafy2(p, 9, 98, q);
  edge(p, C('#38303c')); return p;
}
/** Ivy up one corner of a house. */
function leafy2(p: Pix, x: number, y: number, q: Paint): void { const s = new Pix(p.w, p.h); leafy(s, [[3, -30, 3, 4], [2, -23, 4, 5], [5, -16, 5, 5], [2, -10, 5, 5], [8, -7, 5, 4], [3, -3, 6, 4]], x, y, T(q.leaf[1]), 77); p.put(s, 0, 0); }

const HOMES: Record<string, Home> = {
  H: { wall: '#b04838', roof: '#8494a4', trim: '#f0e4d0', door: '#8c6440' }, h: { wall: '#7ca0a8', roof: '#b0684c', trim: '#f0e4d0', door: '#c87848' }, j: { wall: '#e0cca4', roof: '#54808c', trim: '#f8f0e0', door: '#a84c40' }, M: { wall: '#c89860', roof: '#4c7464', trim: '#f0e4d0', door: '#54846c', shop: true }, C: { wall: '#94704c', roof: '#5c7c54', trim: '#c8a878', door: '#7c5838' },
};

// ---- the ground ----
const mixAt = (a: number, b: number, k: number): number => blend(a, b, k);
/** Planks laid across a way over water, no two alike. */
function planks(p: Pix, x0: number, y0: number, w: number, h: number, across: boolean, q: Paint, wall = 6): void {
  const n = across ? w : h, m = across ? h : w; let i = 0, k = 0;
  while (i < n) {
    const wide = Math.min(n - i, 6 + (k * 7 % 3)), t = T(mix(q.plank, ['#c8a070', '#8c6c50', '#a87c50', '#b49070'][(k * 5) % 4], 0.45)), a = (k * 3) % 4 === 0 ? -1 : 0, z = m + ((k * 5) % 3 === 0 ? 1 : 0);
    for (let j = a; j < z; j++) for (let u = 0; u < wide; u++) {
      const grain = (j + k * 9) % 17 < 5 && u === 2 + (k % 3), c = u === 0 ? 5 : u === wide - 1 ? 1 : grain ? 2 : u === 1 ? 4 : 3;
      if (across) p.dot(x0 + i + u, y0 + j, t[c]); else p.dot(x0 + j, y0 + i + u, t[c]);
    }
    for (const j of [2, m - 4]) { if (across) p.dot(x0 + i + (wide >> 1), y0 + j, t[0]); else p.dot(x0 + j, y0 + i + (wide >> 1), t[0]); }
    i += wide; k++;
  }
  const d = T(q.wood); if (across) for (let x = x0; x < x0 + w; x++) for (let j = 0; j < wall; j++) p.dot(x, y0 + h + j, j === 0 ? d[0] : j < wall - 1 ? d[j < 3 ? 3 : 2] : d[0]);
}

export interface Raw { ground: Pix; deep: Pix; foam: Pix[] }
const done = new Map<string, Raw>();
/** Every pixel near a curve that gets wider and narrower. */
function trail(W: number, H: number, ways: Hand['ways']): Uint8Array {
  const m = new Uint8Array(W * H); ways.forEach((w, n) => { for (let i = 0; i + 1 < w.length; i++) { const a = w[Math.max(0, i - 1)], c = w[i], d = w[i + 1], e = w[Math.min(w.length - 1, i + 2)], N = Math.ceil(Math.hypot(d[0] - c[0], d[1] - c[1])); for (let j = 0; j <= N; j++) { const t = j / N, f = (k: 0 | 1 | 2) => 0.5 * (2 * c[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * c[k] + 4 * d[k] - e[k]) * t * t + (3 * c[k] - a[k] - 3 * d[k] + e[k]) * t ** 3), x = f(0), y = f(1), rr = f(2) / 2 + (soft((i * 40 + j) / 13, n, 110) - 0.5) * 5; for (let v = Math.floor(y - rr); v <= y + rr; v++) for (let u = Math.floor(x - rr); u <= x + rr; u++) if (u >= 0 && v >= 0 && u < W && v < H && Math.hypot(u - x, (v - y) * 1.12) < rr) m[v * W + u] = 1; } } });
  return m;
}
export function scene(b: Board, q: Paint = PAINT, hand?: Hand): Raw {
  const key = `${b.area.id}${b.open}${hand ? 'hand' : ''}`, had = done.get(key); if (had) return had;
  const W = b.cols * TILE, H = b.rows.length * TILE, id = b.area.id, look = lookOf(id), sea = look.water, bedCol = mix(look.floor, '#d8b888', 0.42), k0 = (x: number, y: number) => tile(b, x, y);
  const ground = new Pix(W, H), deep = new Pix(W, H), foam = [new Pix(W, H), new Pix(W, H)];
  const wetTile = (x: number, y: number) => under(b, x, y), water = hand ? melt(b, wetTile, 9, 0.62, 3) : melt(b, wetTile, 5, 0.56, 3), wd = reach(water, W, H), dry = new Uint8Array(W * H); for (let i = 0; i < dry.length; i++) dry[i] = +!water[i];
  const ld = reach(dry, W, H), way = hand ? trail(W, H, hand.ways) : melt(b, (x, y) => '#xX'.includes(k0(x, y)), 5, 0.82, 7), pd = reach(way, W, H), rest = new Uint8Array(W * H); for (let i = 0; i < rest.length; i++) rest[i] = +!way[i];
  const gd = reach(rest, W, H), shoreRow = b.rows.findIndex((r) => r.includes(',')), shingle = melt(b, (x, y) => ':,'.includes(k0(x, y)) || (shoreRow >= 0 && y >= shoreRow && under(b, x, y)), 5, 0.5, 11), sd = reach(shingle, W, H), deepG = melt(b, (x, y) => k0(x, y) === '"', 4, 0.5, 17), wood = melt(b, (x, y) => 'TY'.includes(k0(x, y)), hand ? 8 : 6, hand ? 0.7 : 0.3, 13), td = reach(wood, W, H);
  const g = greens(q.grass), dryG = greens(q.dry), e = T(q.path), dirt = T(q.earth), stone = q.stone.map((c) => T(c)), gravel = stone.map((t) => [blend(t[0], t[2], 0.45), blend(t[1], t[2], 0.5), t[2], t[3], t[4], t[5]]), sand = T(id === 'pier' ? '#e4c890' : mix(q.path, '#d8c8a0', 0.5)), beach = id === 'pier';
  // the water: the bed shows along the banks, and further out it is as deep and as green as when you fish it
  const S = [mix(bedCol, sea[0], 0.28), mix(bedCol, sea[0], 0.6), mix(sea[0], sea[1], 0.35), mix(sea[0], sea[1], 0.72), sea[1], mix(sea[1], sea[2], 0.3), mix(sea[1], sea[2], 0.52), mix(sea[1], sea[2], 0.7)].map(C), glow = C(mix(sea[0], '#ffffff', 0.45));
  const south = b.area.flow.filter((f) => f.kind === 'south'), runs = (x: number, y: number) => south.some(({ box: [l, u, rr, dn] }) => x >= l * 16 && x < rr * 16 + 16 && y >= u * 16 && y < dn * 16 + 16), breeze = (x: number, y: number) => (runs(x, y) ? cloudy(x / 12, y / 62, 31) : cloudy(x / 58 + y / 90, y / 13, 31)), white = melt(b, (x, y) => k0(x, y) === 'W' || (k0(x, y) === 'o' && (k0(x - 1, y) === 'W' || k0(x + 1, y) === 'W')), 5, 0.4, 15), fd = reach(white, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, d = wd[i], z = (d + (cloudy(x / 34, y / 28, 21) - 0.5) * 26) / 6.4, n = Math.max(0, Math.min(S.length - 1, Math.floor(z + (dither(x, y) - 0.5) * 0.9)));
    let c = S[n]; const wind = breeze(x, y); if (fd[i]) c = mixAt(c, S[2], Math.min(0.8, Math.floor(fd[i] / 4 + dither(x, y)) * 0.27)); if (n > 2 && wind > 0.6 + (dither(x, y) - 0.5) * 0.09) c = mixAt(c, glow, 0.13);
    deep.dot(x, y, c);
  }
  // stones and weeds on the bed, in families along the bank
  const bed = new Pix(W, H);
  for (let y = 6; y < H; y += 9) for (let x = 6; x < W; x += 11) { const X = Math.round(x + (cell(x, y, 1) - 0.5) * 8), Y = Math.round(y + (cell(x, y, 2) - 0.5) * 8), d = wd[Math.min(H - 1, Y) * W + Math.min(W - 1, X)]; if (d < 3 || d > 24 || cloudy(X / 40, Y / 40, 41) < 0.5) continue; const r = 1.4 + cell(x, y, 3) * 3; cobble(bed, X, Y, r, r * 0.66, stone[Math.floor(cell(x, y, 4) * 3)]); if (r > 2.6) cobble(bed, X + r * 1.5, Y + 1, r * 0.5, r * 0.36, stone[1]); }
  for (let y = 5; y < H; y += 6) for (let x = 5; x < W; x += 7) { const X = Math.round(x + (cell(x, y, 5) - 0.5) * 6), Y = Math.round(y + (cell(x, y, 6) - 0.5) * 5), d = wd[Math.min(H - 1, Y) * W + Math.min(W - 1, X)]; if (d < 7 || d > 60 || cloudy(X / 44, Y / 36, 47) < 0.61) continue; blades(bed, X, Y, 3, 5 + cell(x, y, 7) * 4, T(mix('#5c9c50', sea[1], 0.35)), x + y); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = bed.d[y * W + x]; if (c && water[y * W + x]) deep.dot(x, y, mixAt(c, deep.at(x, y), Math.min(0.86, 0.3 + wd[y * W + x] / 44))); }
  // light on the water, thick where the wind touches it, and the thin line along the bank
  const i0 = (x: number, y: number) => y * W + x;
  foam.forEach((f, n) => {
    for (let y = 4; y < H; y += 5) for (let x = 3; x < W; x += 13) { const X = Math.round(x + cell(x, y, 8) * 11) + n * 2, Y = Math.round(y + cell(x, y, 9) * 4), i = Math.min(H - 1, Y) * W + Math.min(W - 1, X); if (wd[i] < 9) continue; const wind = breeze(X, Y), k = cell(x, y, 10); if (wind < 0.6 || k < 0.52 + (0.7 - wind) * 2.4) continue; const l = 2 + Math.round(k * 5); if (runs(X, Y)) { if (!fd[i]) for (let j = 0; j < l + 2; j++) f.dot(X + (j < 2 ? 1 : 0), Y + j + n * 3, j > 1 && wind > 0.66 ? C(mix(sea[0], '#ffffff', 0.6)) : glow); continue; } for (let j = 0; j < l; j++) if (wd[i + j] > 6) f.dot(X + j, Y + (j === 0 || j === l - 1 ? 0 : n && l > 5 ? -1 : 0), j > 0 && j < l - 1 && wind > 0.64 ? C(mix(sea[0], '#ffffff', 0.72)) : glow); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = fd[y * W + x]; if (!q) continue; const bend = Math.sin(y * 0.09 + x * 0.05) * 3, v = soft((x + bend) / 3.1, (y - n * 7) / 15, 53) * 0.72 + soft((x + bend) / 8, (y - n * 7) / 26, 54) * 0.28 - (q < 7 ? (7 - q) * 0.03 : 0) + (dither(x, y) - 0.5) * 0.05; if (v > 0.6) f.dot(x, y, C(v > 0.68 ? '#f8fcf4' : mix(sea[0], '#ffffff', 0.72))); else if (v > 0.51) f.dot(x, y, C(mix(sea[0], '#ffffff', 0.36))); }
    for (let y = 0; y < b.rows.length; y++) for (let x = 0; x < b.cols; x++) if (k0(x, y) === 'o') { const X = x * 16 + 8, Y = y * 16 + 13; for (let a = 0; a < 40; a++) { const an = (a / 40) * 6.283, rr = 1 + (soft(a / 3, x + y + n * 3, 55) - 0.5) * 0.3; f.dot(X + Math.cos(an) * 12 * rr, Y + Math.sin(an) * 5.5 * rr, C(mix(sea[0], '#ffffff', 0.8))); } if (runs(X, Y)) for (const s of [-1, 1]) for (let j = 0; j < 15; j++) if ((j + n * 2) % 5 < 4) f.dot(X + s * (11 - j * 0.35), Y + 2 + j, C(mix(sea[0], '#ffffff', j < 7 ? 0.8 : 0.45))); }
    for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { const d = wd[y * W + x]; if (d > 1.9 + n * 0.8 && d < 3 + n * 0.8 && soft((x + n * 5) / 7, y / 7, 51) > 0.44) f.dot(x, y, C(mix(sea[0], '#ffffff', 0.62))); else if (beach && d > 0 && d <= 3 + soft((x + n * 9) / 9, y / 9, 56) * 3 && dry[Math.max(0, i0(x, y) - W * 7)] && shingle[Math.max(0, i0(x, y) - W * 7)]) f.dot(x, y, C(d > 2.4 ? mix(sea[0], '#ffffff', 0.55) : '#fcfcf4')); else if (beach && [13, 25].some((o) => d > o + n * 2 && d < o + 1.5 + n * 2) && soft((x + n * 3) / 16, y / 22, 57) > 0.56) f.dot(x, y, C(mix(sea[0], '#ffffff', 0.45))); else if (d > 6.4 + n && d < 7.4 + n && soft((x - n * 4) / 10, y / 10, 52) > 0.66) f.dot(x, y, C(mix(sea[0], '#ffffff', 0.25))); }
  });
  // the land
  const lightG = C(mix('#' + hx(g[3]), '#' + hx(dryG[4]), 0.42)), darkG = C(mix('#' + hx(g[3]), '#' + hx(g[2]), 0.55)), baseG = g[3];
  const tone = (x: number, y: number): number => { const v = cloudy(x / 74, y / 50, 61) + (dither(x, y) - 0.5) * 0.045 + Math.min(0, (td[y * W + x] ? -td[y * W + x] : 0) / 60); return v > 0.585 ? 2 : v < 0.42 ? 0 : 1; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (water[i]) continue;
    const v = tone(x, y); let c = v === 2 ? lightG : v === 0 ? darkG : baseG;
    if (deepG[i]) c = mixAt(g[2], g[1], 0.45);
    if (td[i]) { const s = td[i] + (cloudy(x / 9, y / 9, 71) - 0.5) * 9 + (dither(x, y) - 0.5) * 3; c = s > 11 ? C(mix('#' + hx(g[1]), q.shade, 0.35)) : s > 6 ? g[1] : s > 1.5 ? g[2] : c; } // under the trees
    if (way[i]) { const d = pd[i], n = cloudy(x / 34, y / 24, 81) + (dither(x, y) - 0.5) * 0.1; c = d < 2 ? e[2] : n > 0.62 && d > 5 ? mixAt(e[3], e[4], 0.6) : n < 0.34 ? mixAt(e[2], e[3], 0.62) : e[3]; if (way[Math.max(0, i - W * 2)] === 0) c = e[1]; }
    else if (shingle[i]) { const n = cloudy(x / 16, y / 13, 85) + (dither(x, y) - 0.5) * 0.12; c = sd[i] < 1.6 ? sand[2] : n > 0.6 ? sand[4] : n < 0.38 ? sand[2] : sand[3];
      if (beach) { const f = ((y + soft(x / 24, y / 34, 86) * 26) / 11) % 1, lie = cloudy(x / 60, y / 26, 87) > 0.56; c = n > 0.58 ? mixAt(sand[3], sand[4], 0.55) : sand[3]; if (lie && f < 0.1) c = mixAt(sand[3], sand[2], 0.6); else if (lie && f < 0.2) c = sand[4]; const w = ld[i] + (soft(x / 13, y / 13, 88) - 0.5) * 7; if (w < 9) c = w < 5 || dither(x, y) > 0.5 ? mixAt(sand[3], sand[2], 0.8) : c; } }
    if (k0(x >> 4, y >> 4) === '=') { // flagstones
      const top = (y >> 4) - 1, Y0 = (k0(x >> 4, top) === '=' ? (k0(x >> 4, top - 1) === '=' ? top - 1 : top) : top + 1) * 16, j = y - Y0, row = Math.floor(j / 12), jj = j % 12, WI = [22, 17, 25, 19, 21, 15, 24, 17], sum = 160; let u = (x + row * 37 + 400) % sum, n = 0; while (u >= WI[n]) u -= WI[n++];
      const pv = T(mix('#d4bc98', ['#ccbca4', '#dcc49c', '#c8b494', '#d4bc98'][Math.floor(cell(Math.floor((x + row * 37) / sum) * 8 + n, row, 89) * 4)], 0.6)); c = jj === 11 || u === WI[n] - 1 ? pv[1] : jj === 0 || u === 0 ? pv[5] : jj === 10 || u === WI[n] - 2 ? pv[2] : cloudy(x / 9, y / 7, 90) > 0.64 ? pv[4] : pv[3]; if ((jj === 11 || u === WI[n] - 1) && cloudy(x / 14, y / 14, 92) > 0.62) c = g[2]; }
    ground.dot(x, y, c);
  }
  const wear = new Float32Array(hand ? W * H : 0), ridge = new Int16Array(W).fill(-1), drop = new Uint8Array(W), rough = new Float32Array(hand ? W * H : 0);
  if (hand) {
    const { line: L, high } = hand.ledge; for (let i = 0; i + 1 < L.length; i++) for (let x = L[i][0]; x < L[i + 1][0]; x++) { const t = (x - L[i][0]) / (L[i + 1][0] - L[i][0]), u = t * t * (3 - 2 * t), k = (x - L[0][0]) / (L.at(-1)![0] - L[0][0]); ridge[x] = Math.round(L[i][1] + (L[i + 1][1] - L[i][1]) * u + (soft(x / 9, 1, 111) - 0.5) * 5); drop[x] = Math.round(high * Math.min(1, Math.sin(k * Math.PI) * 1.9) * (0.78 + soft(x / 15, 2, 112) * 0.44)); }
    const muck = [C(mix('#' + hx(e[3]), '#' + hx(g[2]), 0.45)), C(mix('#' + hx(e[3]), '#' + hx(g[3]), 0.2))];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (water[i]) continue;
      let v = way[i] ? 0.62 + Math.min(0.4, pd[i] / 14) : Math.max(0, 0.5 - gd[i] / 15); for (const [mx, my, rx, ry, k] of hand.worn) { const d = Math.hypot((x - mx) / rx, (y - my) / ry); if (d < 1) v = Math.max(v, v * 0.4 + k * (1 - d * d) * 1.5); }
      v += (cloudy(x / 9, y / 7, 113) - 0.5) * 0.62 + (dither(x, y) - 0.5) * 0.05; wear[i] = v; const n = cloudy(x / 30, y / 20, 81) + (dither(x, y) - 0.5) * 0.08, tn = tone(x, y);
      let lng = 0; for (const [mx, my, rx, ry] of hand.long) lng = Math.max(lng, 1 - Math.hypot((x - mx) / rx, (y - my) / ry)); if (td[i] === 0) for (const o of [10, 20]) if (y > o && td[i - o * W]) lng = Math.max(lng, 0.5 - o / 60); rough[i] = lng + (cloudy(x / 12, y / 9, 114) - 0.5) * 0.5 - v * 0.7;
      let c = tn === 2 ? lightG : tn === 0 ? darkG : baseG; const low = ridge[x] > 0 && y > ridge[x] + drop[x]; if (low && tn === 2) c = baseG; else if (low && tn === 1 && y < ridge[x] + 34) c = darkG;
      if (td[i]) { const s = td[i] + (cloudy(x / 9, y / 9, 71) - 0.5) * 12 + (dither(x, y) - 0.5) * 3; if (s > 1.5) c = s > 11 ? C(mix('#' + hx(g[1]), q.shade, 0.35)) : s > 6 ? g[1] : g[2]; }
      if (v > 0.3) c = v > 0.88 && n > 0.5 ? mixAt(e[3], e[4], n > 0.62 ? 0.75 : 0.35) : v > 0.58 ? (n < 0.36 ? mixAt(e[2], e[3], 0.55) : e[3]) : v > 0.44 ? muck[1] : v > 0.36 ? muck[0] : dither(x, y) > (v - 0.3) * 16 ? c : muck[0];
      ground.dot(x, y, c);
    }
    // dug earth, turned over by hand: crooked rows, crumbs, weeds in between
    for (const [mx, my, rx, ry] of hand.plots) for (let y = my - ry; y <= my + ry; y++) for (let x = mx - rx; x <= mx + rx; x++) { const d = Math.max(Math.abs(x - mx) / rx, Math.abs(y - my) / ry) + (soft(x / 5, y / 5, 115) - 0.5) * 0.3; if (d > 0.92) continue; const j = (y - my + ry + Math.round(soft(x / 9, 3, 116) * 3)) % 9, t = T(q.wood); ground.dot(x, y, cell(x >> 1, y >> 1, 117) > 0.9 ? t[1] : t[j < 2 ? 4 : j < 6 ? 3 : 2]); }
    // the rise: grass hangs over, earth and roots show, and stones that rolled down lie at its foot
    for (let x = 1; x < W - 1; x++) { const y0 = ridge[x], h = drop[x]; if (y0 < 0 || h < 2) continue; const [s0, s1] = hand.ledge.steps, step = x >= s0 && x < s1;
      for (let j = 0; j < h; j++) { const n = soft(x / 5, (y0 + j) / 2.6, 25) + (dither(x, y0 + j) - 0.5) * 0.25; ground.dot(x, y0 + j, j < 2 ? dirt[1] : j === h - 1 ? dirt[0] : dirt[n > 0.66 ? 4 : n < 0.34 ? 2 : 3]); }
      for (let j = 0; j < 6; j++) { const c = ground.at(x, y0 + h + j); if (c && (j < 3 || dither(x, y0 + h + j) > (j - 2) * 0.26)) ground.dot(x, y0 + h + j, mixAt(c, C(q.shade), 0.3)); }
      if (step) continue; const l = 1 + Math.floor(cell(x, 6, 118) ** 2 * Math.min(7, h)); for (let j = -1; j < l; j++) ground.dot(x, y0 + j, g[j === l - 1 ? 1 : j < 1 ? 4 : 3]); if (cell(x, 7, 118) > 0.93 && h > 7) for (let j = 2; j < h + 1; j++) ground.dot(x + Math.round(Math.sin(j * 0.7) * 1.3), y0 + j, dirt[1]); }
    for (const [x, d, rr, k] of [[96, 5, 3.4, 0], [103, 8, 2.2, 1], [122, 6, 2.8, 2], [148, 7, 4, 1], [156, 10, 2.4, 0], [170, 5, 2.6, 2], [213, 6, 4.2, 0], [221, 9, 2.6, 1], [236, 4, 2.4, 2], [262, 8, 3.6, 2], [270, 10, 2, 0], [296, 6, 3, 1], [338, 6, 3.6, 0], [346, 9, 2.2, 2], [382, 5, 2.6, 1]]) if (ridge[x] > 0) cobble(ground, x, ridge[x] + d + 3, rr, rr * 0.76, stone[k]);
    const [s0, s1] = hand.ledge.steps, m = (s0 + s1) >> 1; for (const [o, dx, w, k] of [[-3, 1, 17, 2], [3, -1, 19, 0], [9, 1, 21, 2]]) { const t = stone[k], x0 = m + dx - (w >> 1), y0 = ridge[m] + o; for (let j = 0; j < 7; j++) for (let i = 0; i < w; i++) { if ((i < 1 || i > w - 2) && (j < 1 || j > 5)) continue; ground.dot(x0 + i, y0 + j, j === 0 ? t[5] : j < 4 ? (cloudy((x0 + i) / 5, y0 + j, 119) > 0.6 ? t[3] : t[4]) : j === 6 ? t[0] : t[2]); } if (k === 0) { ground.rect(x0 + 12, y0 + 1, 1, 5, t[1]); } }
    for (const [mx, my, v] of hand.blooms) ground.put(flowers(v * 4 + (mx % 3), 0, q), mx - 13, my - 14);
    // grass nobody mows, drawn from back to front, with seed heads
    for (let y = 4; y < H; y += 3) for (let x = 2; x < W - 2; x += 4) { const X = Math.round(x + (cell(x, y, 120) - 0.5) * 4), Y = Math.round(y + (cell(x, y, 121) - 0.5) * 3), i = Math.min(H - 1, Y) * W + X; if (water[i] || rough[i] < 0.16 || wear[i] > 0.3 || td[i] > 12) continue; if (ridge[X] > 0 && Y > ridge[X] - 1 && Y < ridge[X] + drop[X] + 3) continue; const k = cell(x, y, 122), hh = 4 + Math.min(6, rough[i] * 9) * (0.6 + k * 0.6), t = k > 0.66 ? dryG : k > 0.3 ? greens('#6c9c44') : g; blades(ground, X, Y, 3, hh, t, x + y * 3, 0.9); if (k > 0.93) { ground.dot(X, Y - hh, C('#d8c480')); ground.dot(X, Y - hh - 1, C('#e8d8a0')); } }
  }
  // blades of grass: thick along every edge, sparse and quiet in the open
  for (let y = 3; y < H; y += 4) for (let x = 2; x < W; x += 5) {
    const X = Math.round(x + (cell(x, y, 12) - 0.5) * 5), Y = Math.round(y + (cell(x, y, 13) - 0.5) * 4), i = Math.min(H - 1, Y) * W + Math.min(W - 1, Math.max(0, X)); if (water[i] || way[i] || shingle[i] || td[i] > 9) continue; if (hand && (wear[i] > 0.42 || rough[i] > 0.16 || (ridge[X] > 0 && Y > ridge[X] - 2 && Y < ridge[X] + drop[X] + 4))) continue;
    const near = Math.min(gd[i], ld[i] < 90 ? ld[i] + 1 : 99), v = tone(Math.max(0, Math.min(W - 1, X)), Math.min(H - 1, Y)), k = cell(x, y, 14), pal = v === 2 ? dryG : g;
    if (near < 5 && k > (hand ? 0.74 : 0.52)) { blades(ground, X, Y + 1, 3, 3 + k * 2, pal, x + y); continue; }
    const patch = cloudy(X / 17, Y / 14, 63); if (patch < 0.56 || k < 0.5) continue;
    const c = v === 2 ? (k > 0.85 ? dryG[5] : g[3]) : v === 0 ? (k > 0.8 ? g[3] : C(mix('#' + hx(g[2]), '#' + hx(g[1]), 0.3))) : k > 0.83 ? lightG : darkG;
    ground.dot(X, Y, c); ground.dot(X, Y - 1, c); if (k > 0.9) { ground.dot(X + 2, Y, c); ground.dot(X + 2, Y - 1, c); ground.dot(X + 1, Y + 1, c); }
  }
  // ways: grass leans in from both sides, small stones lie where nobody walks, and a strip stays green between the wheels
  for (let y = 2; y < H; y++) for (let x = 2; x < W; x++) { const i = y * W + x; if (!way[i] || (hand && (wear[i] < 0.5 || (ridge[x] > 0 && y > ridge[x] - 5 && y < ridge[x] + 18)))) continue; const d = pd[i], k = cell(x, y, 15);
    if (d < 1.5 && k > (hand ? 0.86 : 0.62)) blades(ground, x, y + (way[i - W] ? 0 : 2), 2, 3 + k * 2, g, x + y);
    if (id === 'pond' && !hand && d > 13.4 && cloudy(x / 26, y / 26, 91) > 0.44 && k > 0.72) blades(ground, x, y, 2, 2 + k * 2, k > 0.86 ? dryG : g, x * 3 + y);
    if (d > 7 && k > 0.992) { ground.dot(x, y, e[2]); ground.dot(x + 1, y, e[2]); ground.dot(x, y - 1, e[4]); } }
  const KIN: [number, number, number, number][][] = [[[0, 0, 3.6, 0], [5, 2, 2.2, 1], [-4, 2.4, 1.6, 2]], [[0, 0, 2.8, 1], [4.4, 1, 1.8, 2]], [[0, 0, 3.2, 2], [-4.6, 1.6, 2.1, 0], [1.6, 3.6, 1.7, 1], [6, 2.6, 1.3, 0]]];
  for (let y = 20; y < H; y += 44) for (let x = 16; x < W; x += 52) { let best = -1, far = 1e9; const X = x + (cell(x, y, 96) - 0.5) * 40, Y = y + (cell(x, y, 97) - 0.5) * 34; for (let j = -24; j <= 24; j += 2) for (let i = -24; i <= 24; i += 2) { const u = Math.round(X + i), v = Math.round(Y + j); if (u < 8 || v < 8 || u > W - 9 || v > H - 9) continue; const n = v * W + u; if (gd[n] > 1.5 && gd[n] < 4 && !water[n] && !td[n] && Math.hypot(i, j) < far) { far = Math.hypot(i, j); best = n; } } if (best < 0 || (hand && ridge[X | 0] > 0 && Math.abs(Y - ridge[X | 0]) < 40) || cell(x, y, 98) < 0.66 || shingle[best]) continue; const set = KIN[Math.floor(cell(x, y, 99) * 3)], bx = best % W, by = Math.floor(best / W); for (const [i, j, z, c] of set) cobble(ground, bx + i, by + j + 1, z, z * 0.72, stone[c]); blades(ground, bx - 3, by + 2, 3, 4, g, bx); }
  // shingle: pebbles lie thick at the water and thin out towards the grass
  for (let y = 2; y < H; y += 5) for (let x = 2; x < W; x += 6) { const X = Math.round(x + (cell(x, y, 18) - 0.5) * 6 + ((y / 5) % 2) * 3), Y = Math.round(y + (cell(x, y, 19) - 0.5) * 5), i = Math.min(H - 1, Y) * W + Math.min(W - 1, X); if (!shingle[i] || sd[i] < 2.5 || beach) continue; if (cell(x, y, 20) > 1.05 - Math.min(0.8, 10 / Math.max(6, ld[i]))) continue; const r = 1.3 + cell(x, y, 21) ** 2 * 3.4; cobble(ground, X, Y, r, r * 0.68, gravel[Math.floor(cell(x, y, 22) * 3)]); }
  // the plot with corn: dark ridges
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (k0(x >> 4, y >> 4) === 'c' && !(k0((x - 3) >> 4, y >> 4) !== 'c' && soft(y / 5, 1, 5) > 0.5) && !(k0((x + 3) >> 4, y >> 4) !== 'c' && soft(y / 5, 2, 5) > 0.5)) { const j = (y + Math.round(soft(x / 13, y >> 4, 6) * 2)) % 16, t = T(q.wood); ground.dot(x, y, t[j < 2 ? 5 : j < 6 ? 4 : j < 11 ? 3 : 2]); if (cell(x >> 1, y >> 1, 23) > 0.94) ground.dot(x, y, t[1]); }
  // the bank: cut earth with stones in it wherever land lies above water, a lip of grass elsewhere
  for (let x = 0; x < W; x++) for (let y = 1; y < H; y++) {
    const i = y * W + x; if (!water[i] || water[i - W]) continue;
    const flat = shingle[i - W * 2] || ':,'.includes(k0(x >> 4, (y - 3) >> 4)), full = 8 + Math.round((soft(x / 9, 3, 24) - 0.5) * 4), hh = flat ? (beach ? 0 : 2) : full;
    let run = 0; while (run < hh + 5 && y + run < H && water[i + run * W]) run++;
    for (let j = 0; j < Math.min(run, hh); j++) { const n = soft(x / 5, (y + j) / 2.6, 25) + (dither(x, y + j) - 0.5) * 0.25; ground.dot(x, y + j, flat ? sand[1] : j < 2 ? dirt[1] : j > hh - 2 ? dirt[0] : dirt[n > 0.66 ? 4 : n < 0.34 ? 2 : 3]); }
    if (!flat && run > hh) { for (let j = hh; j < Math.min(run, hh + 5); j++) if (j < hh + 3 || dither(x, y + j) > 0.5) deep.dot(x, y + j, mixAt(deep.at(x, y + j), C(q.shade), 0.34)); }
  }
  for (let x = 6; x < W - 6; x += 1) for (let y = 1; y < H - 12; y++) { const i = y * W + x; if (!water[i] || water[i - W] || shingle[i - W * 2] || ':,='.includes(k0(x >> 4, (y - 3) >> 4))) continue; const k = cell(x, 1, 26); if (k > 0.9 && wd[i + 9 * W] > 4) { const r = 1.6 + cell(x, 2, 26) * 1.8; cobble(ground, x, y + 6 + cell(x, 3, 26) * 2, r, r * 0.72, stone[Math.floor(cell(x, 4, 26) * 3)]); } if (cell(x, 5, 26) > 0.35) { const l = 1 + Math.floor(cell(x, 6, 26) * 4); for (let j = 0; j < l; j++) ground.dot(x, y + j, g[j === l - 1 ? 1 : j ? 2 : 4]); } }
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (water[i] || (beach && shingle[i])) continue; const side = water[i - 1] || water[i + 1], low = water[i - W], pale = shingle[i]; if (side) ground.dot(x, y, pale ? sand[2] : water[i + 1] ? dirt[1] : dirt[2]); else if (low) ground.dot(x, y, pale ? sand[4] : g[5]); else if ((water[i - 2] || water[i + 2]) && !pale) ground.dot(x, y, water[i + 2] ? g[2] : g[4]); }
  for (let y = 1; y < b.rows.length; y++) for (let x = 0; x < b.cols; x++) if (k0(x, y - 1) === '=' && k0(x, y) !== '=' && !under(b, x, y) && k0(x, y) !== 'd') for (let i = 0; i < 16; i++) { const X = x * 16 + i, t = T('#b0a08c'); for (let j = -2; j < 13; j++) { const Y = y * 16 + j; if (j >= 9) { ground.dot(X, Y, mixAt(ground.at(X, Y), C(q.shade), 0.3)); continue; } const row = j >> 2, u = (X + (row % 2) * 6) % 13; ground.dot(X, Y, j < 0 ? t[j === -2 ? 5 : 4] : j === 0 || j === 8 ? t[0] : u === 0 || j % 4 === 0 ? t[1] : cell(Math.floor((X + (row % 2) * 6) / 13), row + y, 93) > 0.6 ? t[3] : t[2]); } }
  // shadows, all of them one shape, falling to the lower right
  const dark = new Uint8Array(W * H), cast = (cx: number, cy: number, rx: number, ry: number, rough = 0) => { for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) if (x >= 0 && y >= 0 && x < W && y < H && Math.hypot((x - cx) / rx, (y - cy) / ry) < 1 + (soft(x / 3, y / 3, 27) - 0.5) * rough) dark[y * W + x] = 1; };
  for (let y = 0; y < b.rows.length; y++) for (let x = 0; x < b.cols; x++) { const k = k0(x, y), X = x * 16, Y = y * 16, start = k0(x - 1, y) !== k && k0(x, y - 1) !== k;
    if ('TY'.includes(k) && !(x % 2) && !(y % 2)) cast(X + 23, Y + 29, 19, 8, 0.5); if (k === 'b') cast(X + 11, Y + 13, 9, 4, 0.4); if (k === 'S') cast(X + 11, Y + 14, 8, 2.4); if (k === 'O') cast(X + 11, Y + 13, 9, 4); if (k === 'F') for (let i = 0; i < 16; i++) for (const j of [16, 17]) dark[(Y + j) * W + X + i] = 1;
    if (HOMES[k] && start) for (let j = 0; j < 40; j++) for (let i = 0; i < 100; i++) { const yy = Y + 46 + j, xx = X + i + Math.round(j * 0.1); if (j > 37 ? i < 97 : i < 105) if (xx < W && yy < H) dark[yy * W + xx + 0] = 1; } }
  if (hand) { // the evening side of everything: long and soft under trees, with holes where light falls through
    const S: Record<string, [number, number, number, number]> = { oak: [17, -2, 40, 13], sapling: [6, -1, 9, 4], shrub: [5, -2, 17, 5], fern: [2, -1, 9, 3], wood: [5, -3, 18, 5], stump: [3, -2, 9, 3], barrel: [6, -2, 9, 3], hen: [2, -1, 5, 2], mail: [4, -1, 6, 2], cabbage: [2, -1, 5, 2], sun: [4, -1, 5, 2], crow: [6, -1, 10, 3], O: [4, -3, 11, 4], S: [4, -2, 9, 3], c: [4, -1, 7, 3] };
    for (const { kind, x, y, v } of hand.props) { const s = S[kind]; if (s) cast(x + s[0], y + s[1], s[2], s[3], 0.5); if (kind === 'wash') for (const [o, w] of [[-14, 9], [3, 6], [16, 5]]) cast(x + o + 8, y + 4, w, 2.4, 0.3); if (kind === 'boat' && !v) cast(x + 4, y - 2, 25, 5, 0.2); if (kind === 'house') { cast(x + 70, y - 12, 26, 15, 0.12); cast(x + 46, y + 1, 40, 5, 0.16); cast(x - 50, y - 4, 24, 4, 0.2); } }
    for (let i = 0; i < dark.length; i++) if (dark[i]) { const x = i % W, y = (i / W) | 0; if (cloudy(x / 5, y / 4, 123) > 0.66) dark[i] = 0; }
  }
  for (let i = 0; i < dark.length; i++) if (dark[i] && ground.d[i]) ground.d[i] = mixAt(ground.d[i], C(q.shade), 0.3);
  // what people built over the water
  const span = (ks: string) => { const seen = new Set<number>(), on = (x: number, y: number) => x >= 0 && y >= 0 && x < b.cols && y < b.rows.length && ks.includes(k0(x, y)); for (let y = 0; y < b.rows.length; y++) for (let x = 0; x < b.cols; x++) { if (!on(x, y) || seen.has(y * 999 + x)) continue; let w = 0, h = 0; while (on(x + w, y)) w++; const same = (r: number) => { for (let i = 0; i < w; i++) if (!on(x + i, r)) return false; return !on(x - 1, r) && !on(x + w, r); }; while (same(y + h)) h++; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) seen.add((y + j) * 999 + x + i); const X = x * 16, Y = y * 16, w1 = w * 16, h1 = h * 16, flat = w >= h, post = T(mix(q.wood, sea[2], 0.25));
    for (let j = 0; j < h1 + 7; j++) for (let i = 0; i < w1 + 3; i++) { const xx = X + i, yy = Y + 6 + j; if (j > h1 + 4 && dither(xx, yy) > 0.5) continue; if (yy < H && xx < W && water[yy * W + xx]) deep.dot(xx, yy, mixAt(deep.at(xx, yy), C(q.shade), 0.36)); }
    if (flat) for (let i = 10; i < w1; i += 34) { p4(ground, X + i, Y + h1 + 3, 9, post, water, W); }
    planks(ground, X, Y + (flat ? 1 : 0), w1, h1 - (flat ? 3 : 0), flat, q); if (!flat) { const t = T(q.wood); for (let j = 0; j < h1; j++) { ground.dot(X - 1, Y + j, t[1]); ground.dot(X + w1, Y + j, t[1]); ground.dot(X + w1 + 1, Y + j, t[0]); } for (let j = 14; j < h1; j += 32) { p5(ground, X - 4, Y + j, t); p5(ground, X + w1, Y + j, t); } }
    if (flat) for (let i = 10; i < w1; i += 34) { const t = T(q.wood); p5(ground, X + i, Y - 3, t); p5(ground, X + i, Y + h1 - 5, t); }
  } };
  span('BDd');
  for (let y = 0; y < b.rows.length; y++) for (let x = 0; x < b.cols; x++) if (k0(x, y) === 'k') ground.rect(x * 16 - 2, y * 16 + 2, 20, 16, T('#5c5c68')[1]);
  for (let y = 0; y < b.rows.length; y++) for (const [dx, dy, r, c] of [[4, 5, 6.4, 0], [13, 8, 7, 1], [7, 14, 6.2, 2]]) for (let x = 0; x < b.cols; x++) if (k0(x, y) === 'k') { const z = r + (cell(x + dx, y, 100) - 0.5) * 2.4; cobble(ground, x * 16 + dx + (cell(x, y + dy, 101) - 0.5) * 5, y * 16 + dy + 6, z, z * 0.76, stone[(c + x + y) % 3]); }
  // the dam: field stones, laid by hand
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (k0(x >> 4, y >> 4) === 'w') ground.dot(x, y, T('#6c6864')[2]);
  const LAY: [number, number, number, number][] = [[6, 6, 6.5, 0], [19, 5, 6, 1], [28, 8, 4.6, 2], [12, 14, 6, 2], [24, 16, 6.6, 0], [4, 17, 4.4, 1], [6, 26, 6.4, 0], [17, 25, 4.8, 1], [28, 26, 5, 2], [12, 34, 5, 2], [23, 35, 6.2, 1], [4, 36, 4, 0], [29, 38, 3, 0], [8, 44, 6, 1], [20, 45, 5.4, 0], [28, 46, 4, 2]];
  for (let y = 0; y < b.rows.length; y += 1) for (let x = 0; x < b.cols; x++) if (k0(x, y) === 'w' && k0(x - 1, y) !== 'w' && k0(x, y - 1) !== 'w') { let h = 0; while (k0(x, y + h) === 'w' && y + h < b.rows.length) h++; for (let o = 0; o < h * 16; o += 48) for (const [a, c, r, s] of LAY) if (o + c < h * 16) cobble(ground, x * 16 + a, y * 16 + o + c + 4, r, r * 0.72, stone[s]); for (let i = 0; i < h * 3; i++) { const X = x * 16 + 2 + cell(i, 1, 28) * 28, Y = y * 16 + cell(i, 2, 28) * h * 16; for (let j = 0; j < 4; j++) ground.dot(X + j, Y + (j % 2), T('#7c9c4c')[j < 2 ? 4 : 3]); } }
  const raw = { ground, deep, foam }; done.set(key, raw); return raw;
}
/** The shadow of a fish in the water of this area. */
export const deepest = (id: string): string => mix(lookOf(id).water[2], '#101c38', 0.42);
const hx = (c: number): string => [c & 255, (c >> 8) & 255, (c >> 16) & 255].map((v) => v.toString(16).padStart(2, '0')).join('');
/** A post under planks, wet at its foot, and the head of one that sticks out above. */
function p4(p: Pix, x: number, y: number, h: number, t: Tones, water: Uint8Array, W: number): void { for (let j = 0; j < h; j++) for (let i = 0; i < 4; i++) if (water[(y + j) * W + x + i]) p.dot(x + i, y + j, t[j > h - 3 ? 1 : i === 0 ? 4 : i === 3 ? 1 : 3]); }
function p5(p: Pix, x: number, y: number, t: Tones): void { p.rect(x, y, 5, 7, t[3]); p.rect(x, y, 1, 7, t[4]); p.rect(x + 4, y, 1, 7, t[1]); p.rect(x, y, 5, 2, t[5]); p.rect(x + 1, y + 1, 3, 1, t[4]); p.rect(x, y + 7, 5, 1, t[0]); }

/** A trunk that fell in: rings at its cut end, bark in long strokes, moss along the top, a stump of a branch. */
function trunk(q: Paint): Pix {
  const p = new Pix(56, 26), t = T(q.wood), c = T('#d8ac74'), m = T('#7c9c4c');
  for (let x = 6; x < 50; x++) { const y0 = 9 + Math.round(Math.sin(x * 0.07) * 1.4), hh = 11 - Math.max(0, x - 40) * 0.35; for (let j = 0; j < hh; j++) { const k = j / hh, st = cell(Math.floor((x + j * 7) / 7), j, 61); p.dot(x, y0 + j, t[k < 0.14 ? 5 : k > 0.8 ? 1 : st > 0.74 ? 2 : k < 0.4 ? 4 : k > 0.6 ? 2 : 3]); } const g = x > 14 && x < 40 ? soft(x / 5, 2, 62) * 6 - 1.4 : 0; for (let j = 0; j < g; j++) p.dot(x, y0 + j, m[j < 1 ? 5 : j < 2 ? 4 : 3]); }
  p.limb(35, 10, 42, 2, 4, 2, t); p.limb(41, 3, 45, 3, 1, 1, t);
  for (let y = -6; y <= 6; y++) for (let x = -4; x <= 4; x++) { const d = Math.hypot(x / 4.4, y / 6); if (d < 1) p.dot(6 + x, 14.5 + y, d > 0.84 ? t[1] : Math.abs(d - 0.5) < 0.12 || d < 0.16 ? c[2] : x + y < 0 ? c[4] : c[3]); }
  edge(p, t[0]); return p;
}
function lamp(lit: boolean, q: Paint): Pix {
  const p = new Pix(16, 40), t = T(q.wood), r0 = T('#d8bc88'), m = C('#3c3440'); p.limb(8, 38, 8, 14, 8, 8, t); p.rect(4, 13, 8, 2, t[5]); p.rect(5, 14, 6, 1, t[4]); for (const y of [22, 24, 26]) { p.rect(4, y, 8, 1, r0[4]); p.rect(4, y + 1, 8, 1, r0[2]); } p.rect(4, 34, 8, 4, T('#5c7c4c')[2]);
  p.rect(5, 4, 6, 9, m); p.rect(6, 6, 4, 6, C(lit ? '#ffe898' : '#e0c890')); p.rect(6, 6, 1, 6, C(lit ? '#fffce0' : '#f4e4b8')); p.rect(4, 3, 8, 1, m); p.rect(6, 2, 4, 1, m); p.rect(7, 0, 2, 2, m); edge(p, t[0]); return p;
}
function post(v: number, q: Paint): Pix { const p = new Pix(16, 22), t = T(mix(q.wood, '#8c8478', 0.25)); p.limb(8, 20, 8 + (v % 3) - 1, 6, 5, 5, t); for (const [x, y] of [[6, 5], [7, 3], [9, 4], [10, 5]]) p.dot(x + (v % 3) - 1, y, t[4]); p.rect(5, 17, 6, 3, T('#5c7c4c')[2]); edge(p, t[0]); return p; }

const pics = new Map<string, Pix>();
/** What stands at a tile, or nothing if it is not painted yet. */
export function piece(kind: string, x: number, y: number, v: number, lit: boolean, q: Paint = PAINT, own = false): Pix | null {
  const n = own ? v % 12 : Math.floor(cell(x, y, 60) * 12), key = `${kind}${'TYb"lr*+cOop'.includes(kind) ? n : ''}${kind === 'F' ? x % 6 : ''}${v}${lit}`, had = pics.get(key); if (had) return had;
  const p = kind === 'T' ? tree(n, q) : kind === 'b' ? bush(n, q) : kind === '"' ? tall(n) : '*+'.includes(kind) ? flowers(n + (kind === '+' ? 4 : 0), v % 2, q) : kind === 'r' ? reeds(n) : kind === 'l' ? lily(n) : kind === 'S' ? sign(q) : kind === 'F' ? fence(v, x, q) : kind === 'c' ? corn(n) : kind === 'O' || kind === 'o' ? boulder(n, q) : kind === 'L' ? trunk(q) : kind === 'p' ? post(n, q) : kind === 'i' ? lamp(lit, q) : HOMES[kind] ? house(HOMES[kind], lit, q) : null;
  if (p) pics.set(key, p); return p;
}
function boulder(v: number, q: Paint): Pix { const p = new Pix(28, 26); rock(p, (['round', 'block', 'wedge'] as const)[v % 3], 14, 22, 9 + (v % 2) * 2, 15, q.stone[v % 3], { flip: v % 2 > 0, moss: v % 3 ? '#7c9c4c' : undefined }); return p; }
