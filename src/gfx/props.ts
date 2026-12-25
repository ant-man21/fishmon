// What moves are made of: jaws, fins, stones, ice, little fish. Each is painted
// once, in the palette of the map, with light from the upper left and one dark
// outline, so that it belongs to the fish and the floor it lands on.
import { mix } from '../art/color.ts';
import type { Row } from './brush.ts';
import { rock, type RockKind } from './stone.ts';
import { chimney as stack } from './nature.ts';
import { C, Pix, stamp } from './pix.ts';
import { P, outline } from './tone.ts';

const kept = new Map<string, HTMLCanvasElement>();
/** Paints something the first time it is asked for. */
const keep = (k: string, f: () => Pix): HTMLCanvasElement => { let c = kept.get(k); if (!c) kept.set(k, (c = f().canvas())); return c; };
const cols = (r: Row): number[] => r.map(C);

/** Rows for the types, light to dark: four steps, as in the palette of the map. */
export const ROW = {
  water: ['#e8fcfc', '#a0e4f0', '#48a4d4', '#28649c'], deep: ['#a0d8f0', '#5090d0', '#305ca8', '#203c78'], leaf: ['#a4dc68', '#6cbc50', '#40984c', '#1c5c48'], fire: ['#fcf0a0', '#f8b038', '#e8622c', '#94302c'], volt: ['#ffffff', '#f8f0a0', '#f8d050', '#c08828'],
  ice: ['#ffffff', '#c4e8f8', '#a0d0ec', '#5c94cc'], snow: ['#ffffff', '#e8f4fc', '#c4dcf0', '#94b8dc'], venom: ['#f4c8f8', '#d080e0', '#9848b4', '#582878'], dark: ['#a898e0', '#685cb0', '#3c3478', '#1c1840'], light: ['#ffffff', '#f8f0a8', '#f8a8c8', '#c05890'],
  iron: ['#ffffff', '#c4ccd8', '#8890a8', '#40485c'], mud: ['#f0d8a0', '#d0a468', '#a07040', '#5c4030'], sand: ['#fcecc0', '#f0d8a0', '#d8b478', '#a07848'], reef: ['#fcd0b0', '#f09878', '#d06858', '#8c4048'], red: ['#fca890', '#ec7060', '#c84850', '#782840'],
  air: ['#ffffff', '#e4f0fc', '#a8c8f0', '#6088c8'], old: ['#fcf0a0', '#d8c078', '#a08850', '#5c5040'], silver: ['#ffffff', '#d8e4ec', '#a0b4c8', '#5c7088'], smoke: ['#8890a8', '#5c6480', '#40485c', '#282c40'], slime: ['#e8fca0', '#b0e050', '#70b040', '#3c7038'], gold: ['#fffce0', '#fce070', '#f0b030', '#a06820'], stone: ['#f4f4ec', '#d0d4d8', '#a0a8b8', '#707890'],
} satisfies Record<string, Row>;

/** A fin: skin between rays that spread from one point. `len` is how long a ray is from the first (0) to the last (1). */
function fan(w: number, h: number, ox: number, oy: number, from: number, to: number, len: (k: number) => number, row: Row, rays: number, spikes = 0): Pix {
  const p = new Pix(w, h), c = cols(row);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = Math.atan2(y - oy, x - ox), k = (a - from) / (to - from), d = Math.hypot(x - ox, y - oy); if (k < 0 || k > 1) continue;
    const q = k * rays, f = Math.abs(q - Math.round(q)), L = len(k), ray = f * (Math.abs(to - from) / rays) * d < 0.75, r = d / L;
    if (r > (ray && spikes ? 1 + spikes : 1 - (spikes || 0.07) * Math.min(1, f * 4))) continue;
    p.dot(x, y, ray ? c[r > 0.95 && spikes ? 0 : 3] : c[r < 0.34 ? 2 : r > 0.86 ? 0 : Math.round(q) % 2 ? 1 : 2]);
  }
  return outline(p);
}
const id = (row: Row): string => row[1] + row[2];
/** A forked tail, its root to the left. */
export const tail = (row: Row) => keep(`tail${id(row)}`, () => fan(46, 58, 1, 28, -1.02, 1.02, (k) => 24 + 26 * Math.abs(k * 2 - 1) ** 1.3, row, 9));
/** The wing of a ray, its root to the left. */
export const wing = (row: Row) => keep(`wing${id(row)}`, () => fan(76, 58, 2, 8, -0.1, 1.25, (k) => 74 - 46 * k ** 0.7 + 6 * Math.sin(k * 9), row, 10));
/** The great back fin of a sailfish that looks to the right: high in front, long and low behind. */
export const sail = (row: Row) => keep(`sail${id(row)}`, () => {
  const p = new Pix(82, 52), c = cols(row), high = (k: number) => (k < 0.2 ? 46 * Math.sin((k / 0.2) * 1.57) ** 0.7 : 46 - 5 * ((k - 0.2) / 0.8) - 31 * ((k - 0.2) / 0.8) ** 3.2);
  for (let x = 0; x < 80; x++) for (let y = 0; y < 50; y++) { // rays lean back, the edge hangs a little between them
    const root = x + y * 0.3, k = (77 - root) / 75; if (k < 0 || k > 1) continue; const f = Math.abs(((k * 13) % 1) - 0.5) * 2, h = high(k) - (1 - f) * 3; if (y > h) continue;
    p.dot(x, 50 - y, f > 0.72 ? c[3] : y > h - 4 ? c[0] : (Math.floor(k * 13) + Math.floor(y / 9)) % 3 === 0 ? c[1] : c[2]);
  }
  return outline(p);
});
/** Fins spread like the fingers of a hand, with a spine in every ray. */
export const spines = (row: Row) => keep(`spines${id(row)}`, () => fan(66, 48, 32, 45, -3.05, -0.09, (k) => 27 + 9 * Math.sin(k * 3.14), row, 12, 0.22));
/** Half of a round fan, its root to the left. */
export const flare = (row: Row) => keep(`flare${id(row)}`, () => fan(34, 60, 1, 29, -1.35, 1.35, (k) => 26 + 5 * Math.sin(k * 3.14), row, 9));

type Bite = 'shark' | 'needle' | 'beak' | 'plate' | 'small' | 'pike';
const JAWS: Record<Bite, { w: number; gum: Row; tooth: Row; n: number; long: number; fat: number }> = {
  shark: { w: 58, gum: ROW.red, tooth: ['#ffffff', '#f4f0e0', '#d0c8b8', '#908878'], n: 7, long: 13, fat: 0.95 }, small: { w: 30, gum: ROW.red, tooth: ['#ffffff', '#f4f0e0', '#d0c8b8', '#908878'], n: 5, long: 7, fat: 0.95 },
  needle: { w: 58, gum: ROW.dark, tooth: ['#ffffff', '#e0f0f0', '#a8c8d0', '#6888a0'], n: 6, long: 21, fat: 0.42 }, pike: { w: 64, gum: ROW.leaf, tooth: ['#ffffff', '#f4f0e0', '#d0c8b8', '#908878'], n: 11, long: 8, fat: 0.7 },
  beak: { w: 40, gum: ['#a0f0e0', '#50c8c0', '#3090a8', '#205c80'], tooth: ['#ffffff', '#f4f0d8', '#d8c8a0', '#a08860'], n: 2, long: 13, fat: 1.5 }, plate: { w: 60, gum: ROW.old, tooth: ['#fffce0', '#e0d0a0', '#a89870', '#685c48'], n: 3, long: 19, fat: 1.2 },
};
/** The upper jaw; turn it over for the lower one. */
export const jaw = (kind: Bite) => keep(`jaw${kind}`, () => {
  const { w, gum, tooth, n, long, fat } = JAWS[kind], thick = Math.round(w * 0.2) + 3, p = new Pix(w + 4, thick + long + 8), c = cols(gum), t = cols(tooth), mid = w / 2 + 1.5, arch = (x: number) => Math.round(6 * ((x - mid) / (w / 2)) ** 2);
  const step = (w - 6) / n;
  for (let i = 0; i < n; i++) { const cx = 5 + step * (i + 0.5), L = Math.round(long * (kind === 'needle' ? [1, 0.6, 0.8, 0.9, 0.55, 1][i % 6] : kind === 'plate' ? [1, 0.5, 1][i] : 1 - 0.3 * Math.abs((i + 0.5) / n - 0.5) * 2)), y0 = thick + arch(cx) - 1; for (let j = 0; j < L; j++) { const q = Math.max(0.5, (step * fat * 0.5) * (kind === 'beak' ? Math.sqrt(1 - (j / L) ** 2) : 1 - j / L)); for (let x = Math.ceil(cx - q); x <= cx + q; x++) p.dot(x, y0 + j, t[x < cx - q * 0.3 ? 0 : x > cx + q * 0.4 ? 2 : 1]); } }
  for (let x = 2; x < w + 2; x++) { const y = arch(x); for (let j = 0; j < thick; j++) if (j > 1 - Math.min(1, x - 2) - Math.min(1, w + 1 - x) || (x > 4 && x < w - 1)) p.dot(x, y + j + 1, c[j < 2 ? 0 : j < thick * 0.5 ? 1 : j < thick - 2 ? 2 : 3]); if (kind === 'plate' && Math.round(x) % 15 === 0) for (let j = 2; j < thick; j++) p.dot(x, y + j + 1, c[3]); }
  return outline(p);
});
export type { Bite };

/** One of a shoal. `way` is where it looks, in sixteenths of a turn from the right; painted anew for each, so it stays crisp. `f` is 0 or 1, for the tail. */
export const minnow = (row: Row, f = 0, way = 0, size = 1) => keep(`minnow${id(row)}${f}${way}_${size.toFixed(1)}`, () => {
  const m = Math.ceil(10 * size) + 2, p = new Pix(m * 2 + 1, m * 2 + 1), c = cols(row), a = (way / 16) * 6.2832, back = Math.cos(a) < -0.01 ? 1 : -1, ink = C(P.ink);
  for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) {
    const u = (x * Math.cos(a) + y * Math.sin(a)) / size, v = ((-x * Math.sin(a) + y * Math.cos(a)) / size) * -back, b = u < 0 ? 6.4 : 6, wag = f ? 0.9 : -0.6;
    if ((u / b) ** 2 + (v / 2.7) ** 2 <= 1) p.dot(m + x, m + y, v < -0.7 ? c[3] : v < 0.6 ? c[1] : c[0]);
    else if (u < -4.6 && u > -9 && Math.abs(v - wag) < (-u - 4) * 0.68 && Math.abs(v - wag) > (-u - 7.4) * 0.9) p.dot(m + x, m + y, c[2]);
    else if (u > -2.4 && u < 1.6 && v < 0 && v > -4 + Math.abs(u) * 0.5) p.dot(m + x, m + y, c[2]);
  }
  const X = 3.6 * size, Y = -0.4 * size * -back; p.dot(m + Math.round(X * Math.cos(a) - Y * Math.sin(a)), m + Math.round(X * Math.sin(a) + Y * Math.cos(a)), ink);
  return outline(p);
});
/** A slim one with a dark stripe that cleans the others. */
export const cleaner = (f = 0) => keep(`cleaner${f}`, () => { const p = new Pix(18, 7); stamp(p, f ? 'b..bbbbbbbbb..../bbkkkkkkkkkkkk../b.cccccccccwkc./...ccccccccc....' : '...bbbbbbbbb..../bbkkkkkkkkkkkk../bbcccccccccwkc./b..ccccccccc....', { b: '#58b8f0', k: '#203050', c: '#c8f0fc', w: '#ffffff' }, 1, 1); return outline(p); });

export const stone = (n: number, row: Row = ROW.stone) => keep(`stone${n}${id(row)}`, () => { const k = (['round', 'wedge', 'block', 'slab'] as RockKind[])[n % 4], w = [8, 10, 12, 13][n % 4], h = [11, 13, 17, 12][n % 4], p = new Pix(w * 2 + 8, h + 8); rock(p, k, w + 4, h + 4, w, h, row[2]); return p; });
/** A slab of sea ice with snow on top. */
export const floe = () => keep('floe', () => { const p = new Pix(84, 40), c = cols(ROW.ice), top = [3, 1, 0, 0, 1, 0, 0, 2, 4], low = [0, 9, 14, 10, 17, 12, 19, 9, 0]; for (let x = 2; x < 82; x++) { const k = ((x - 2) / 80) * 8, i = Math.floor(k), a = Math.round(top[i] + ((top[i + 1] ?? 4) - top[i]) * (k - i)) + 2, b = Math.round(low[i] + ((low[i + 1] ?? 0) - low[i]) * (k - i)) + 14; for (let y = a; y < b; y++) p.dot(x, y, y < a + 5 ? C(y < a + 4 ? '#ffffff' : '#dcecf8') : c[(i + (y > 20 ? 1 : 0)) % 3 === 0 ? 1 : (i + (y > 20 ? 1 : 0)) % 3 === 1 ? 2 : 3]); } return outline(p); });
/** A splinter with a point at both ends: ice, crystal, glass. */
export const shard = (row: Row, long = 22) => keep(`shard${id(row)}${long}`, () => { const w = Math.max(4, Math.round(long * 0.32)), p = new Pix(w * 2 + 3, long + 3), c = cols(row); for (let y = 0; y < long; y++) { const k = y / (long - 1), q = Math.max(0.4, w * (k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7)); for (let x = -Math.floor(q); x <= q; x++) p.dot(w + 1 + x, y + 1, c[x < -q * 0.35 ? 0 : x < q * 0.3 ? 1 : 2]); } return outline(p); });
/** A single spine, its point to the right. */
export const spine = (row: Row, long = 34) => keep(`spine${id(row)}${long}`, () => { const p = new Pix(long + 2, 9), c = cols(row); for (let x = 0; x < long; x++) { const q = Math.max(0.4, 3 * (1 - x / long)); for (let y = -Math.floor(q); y <= q; y++) p.dot(x + 1, 4 + y, c[y < 0 ? 0 : y > q * 0.4 ? 2 : 1]); if (x > long * 0.75) p.dot(x + 1, 4, c[3]); } return outline(p); });
/** The bill of a sailfish, its point to the right. */
export const bill = (row: Row) => keep(`bill${id(row)}`, () => { const p = new Pix(74, 16), c = cols(row); for (let x = 0; x < 72; x++) { const q = Math.max(0.6, 6 * (1 - x / 72) ** 0.8), m = 7 + Math.round((x / 72) * 2); for (let y = -Math.floor(q); y <= q; y++) p.dot(x + 1, m + y, c[y < -q * 0.3 ? 0 : y < q * 0.4 ? 1 : 2]); } return outline(p); });
/** One blade of kelp with its float, bent like a boomerang. */
export const blade = (row: Row) => keep(`blade${id(row)}`, () => { const p = new Pix(48, 30), c = cols(row); for (let i = 0; i <= 88; i++) { const k = i / 88, x = 3 + k * 41, y = 24 - Math.sin(k * 3.14) * 19, q = Math.max(0.5, 5 * Math.sin(Math.min(1, k * 1.08 + 0.02) * 3.14) ** 0.7 + (i % 11 < 4 ? 1 : 0)); for (let j = -Math.floor(q); j <= q; j++) p.dot(x, y + j, c[j < -q * 0.4 ? 0 : j > q * 0.5 ? 2 : j === 0 ? 3 : 1]); } return outline(p); });
/** Bony scale, a rhomb with a bright edge. */
export const plate = (row: Row, r = 8) => keep(`plate${id(row)}${r}`, () => { const p = new Pix(r * 2 + 3, Math.round(r * 2.4) + 3), c = cols(row), m = Math.round(r * 1.2); for (let y = -m; y <= m; y++) { const q = Math.round(r * (1 - Math.abs(y) / (m + 0.5))); for (let x = -q; x <= q; x++) { const e = Math.abs(x) / r + Math.abs(y) / m; p.dot(r + 1 + x, m + 1 + y, e > 0.78 ? c[x + y < 0 ? 0 : 3] : c[x + y < -1 ? 1 : 2]); } } return outline(p); });
/** A giant barnacle, a cone of plates with its mouth on top; `back` is only the far side of that mouth. */
export const barnacle = (back = false) => keep(`barnacle${back}`, () => {
  const p = new Pix(100, 62), c = ['#fcf8ec', '#e8dcc4', '#c8b494', '#98805f', '#604c40'].map(C), mid = 50, W = (y: number) => 23 + (y - 12) * 0.46 + ((y - 12) / 48) ** 3 * 5;
  for (let y = 2; y < 60; y++) for (let x = 2; x < 98; x++) {
    const rim = ((x - mid) / 24) ** 2 + ((y - 13) / 8) ** 2, hole = ((x - mid) / 20) ** 2 + ((y - 13) / 5.4) ** 2;
    if (back) { if (rim <= 1 && y < 15) p.dot(x, y, hole <= 1 ? c[4] : c[x < mid ? 1 : 2]); continue; }
    if (rim <= 1 && y >= 13) { if (hole > 1) p.dot(x, y, c[x < mid + 6 ? 0 : 1]); continue; }
    const w = W(y), k = (x - mid) / w; if (y < 14 || Math.abs(k) > 1) continue;
    const a = Math.asin(k), z = (a / 3.1416 + 0.5) * 6 + 0.12 * Math.sin(y * 0.4), f = z - Math.floor(z), band = (y + Math.floor(z) * 5) % 13 < 1; // six plates with a groove between them
    p.dot(x, y, f < 0.09 ? c[4] : band ? c[3] : c[Math.max(0, Math.min(3, Math.round(1.1 + k * 1.5 + (f > 0.8 ? 0.8 : f < 0.3 ? -0.7 : 0) + (y > 53 ? 0.7 : 0))))]);
  }
  return outline(p);
});
/** The sucker under a lumpsucker, seen from below: a frill of soft pads around a cup. */
export const sucker = () => keep('sucker', () => {
  const p = new Pix(47, 47), c = ['#fcecd8', '#f8c8b0', '#e89c90', '#b06070', '#68384c'].map(C), m = 23;
  for (let y = 0; y < 47; y++) for (let x = 0; x < 47; x++) {
    const X = x - m, Y = y - m, r = Math.hypot(X, Y), a = Math.atan2(Y, X), pad = 19 + 2.6 * Math.abs(Math.cos(a * 6)) ** 0.6, lit = (X + Y) / 34; if (r > pad) continue;
    p.dot(x, y, r > 13.5 ? (Math.abs(Math.cos(a * 6)) < 0.16 && r > 15 ? c[3] : c[lit < -0.25 ? 0 : lit > 0.45 ? 2 : 1]) : r > 11.6 ? c[3] : r > 5 ? c[lit < 0.05 ? 3 : 2] : c[4]);
  }
  return outline(p);
});
export const urchin = () => keep('urchin', () => { const p = new Pix(23, 23); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, l = i % 2 ? 10 : 8; for (let r = 4; r < l; r += 0.5) p.dot(11 + Math.cos(a) * r, 11 + Math.sin(a) * r, C(r > l - 2 ? '#a088c8' : '#483868')); } for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (x * x + y * y < 29) p.dot(11 + x, 11 + y, C(x + y < -4 ? '#a088c8' : x + y < 2 ? '#685098' : '#483868')); return outline(p); });
const CORAL = [['#ffd0d8', '#f888a0', '#d85880', '#8c3860'], ['#fce8a0', '#f8b850', '#dc7c38', '#8c4830'], ['#d8c8fc', '#a890e8', '#7860c0', '#483880']];
/** A piece of reef: 0 branches, 1 a brain, 2 tubes. */
export const coral = (n: number) => keep(`coral${n}`, () => {
  const p = new Pix(32, 32), c = cols(CORAL[n % 3]);
  if (n % 3 === 0) { const arm = (x: number, y: number, a: number, l: number, w: number) => { for (let i = 0; i < l; i++) { const X = x + Math.cos(a) * i, Y = y + Math.sin(a) * i; for (let j = 0; j < w; j++) p.dot(X + j - w / 2, Y, c[j === 0 ? 0 : j > w - 2 ? 2 : 1]); } p.dot(x + Math.cos(a) * l, y + Math.sin(a) * l, c[0]); if (w > 2) { arm(x + Math.cos(a) * l * 0.55, y + Math.sin(a) * l * 0.55, a - 0.7, l * 0.7, w - 1); arm(x + Math.cos(a) * l * 0.75, y + Math.sin(a) * l * 0.75, a + 0.65, l * 0.65, w - 1); } }; arm(16, 29, -1.57, 15, 5); arm(14, 29, -2.3, 11, 4); arm(18, 29, -0.8, 11, 4); }
  else if (n % 3 === 1) for (let y = 6; y < 30; y++) for (let x = 2; x < 30; x++) { const u = (x - 16) / 13.5, v = (y - 29) / 22; if (u * u + v * v < 1) { const w = Math.sin(x * 0.9 + Math.sin(y * 0.7) * 2) + Math.sin(y * 0.8); p.dot(x, y, c[w > 0.7 ? 3 : u * 0.7 + v < -0.75 ? 0 : u * 0.7 + v < -0.1 ? 1 : 2]); } }
  else for (const [x, h, w] of [[7, 14, 6], [21, 17, 6], [13, 24, 7], [26, 9, 5]]) { for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) p.dot(x - w / 2 + i, 29 - y, c[i === 0 ? 0 : i > w - 3 ? 2 : 1]); for (let i = 1; i < w - 1; i++) p.dot(x - w / 2 + i, 30 - h, c[3]); }
  return outline(p);
});
/** A coiled shell from old seas. */
export const ammonite = () => keep('ammonite', () => { const p = new Pix(26, 26), c = cols(ROW.old); for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const d = Math.hypot(x - 11.5, y - 11.5), a = Math.atan2(y - 11.5, x - 11.5); if (d > 11.5) continue; const w = ((d + (a / 6.283) * 4.6 + 20) % 4.6) / 4.6; p.dot(x + 1, y + 1, d < 1.6 ? c[3] : w < 0.24 ? c[3] : (Math.round(a * 7) & 1) && w > 0.5 ? c[2] : x + y < 20 ? c[0] : c[1]); } return outline(p); });
/** A whole hammerhead from above, on its way down. */
export const hammer = (row: Row) => keep(`hammer${id(row)}`, () => {
  const p = new Pix(84, 104), c = cols(row), half = (y: number) => (y < 14 ? 1.5 : y < 74 ? 1.5 + 11.5 * Math.sin(((y - 14) / 60) * 1.57) ** 0.9 : 13 - (y - 74) * 0.35);
  for (let y = 1; y < 102; y++) for (let x = 1; x < 83; x++) {
    const u = x - 41.5, au = Math.abs(u), w = half(y), lobe = 101 - 2 * Math.cos((au / 38) * 9.4) - Math.max(0, au - 34) * 0.6, brow = 87 + au * 0.09;
    const head = au < 38 && y > brow && y < lobe, body = au < w && y < 96, fin = y > 54 && au > w - 2 && au < 32 && y > 56 + (au - w) * 0.1 - 0 && y - 56 < 16 - (au - w) * 0.5 && y - 56 > (au - w) * 0.95 - 10, flap = y > 24 && au < 9 && y - 24 < 9 - au * 0.8 && y - 24 > au * 0.4 - 2, tail = y < 15 && Math.abs(u - (y - 8) * 0.5) < 2.4;
    if (head || body || fin || flap || tail) p.dot(x, y, c[head ? (y < brow + 3 ? 0 : y > lobe - 3 ? 2 : 1) : fin && !body ? (y - 56 < (au - w) * 0.95 - 7 ? 1 : 2) : body && au < 1.4 && y < 80 ? 0 : u > w * 0.45 ? 2 : u < -w * 0.62 ? 0 : 1]);
  }
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) p.dot(41.5 + s * (8 - k * 0.6), 78 - i * 4 + k * 0.4, c[3]);
  for (const x of [4, 76]) { p.rect(x, 93, 4, 5, C(P.ink)); p.rect(x + 1, 94, 1, 2, C('#ffffff')); }
  for (let y = 40; y < 58; y++) for (let x = -1; x <= 1; x++) if (Math.abs(x) <= (y - 40) / 9) p.dot(41 + x, y, c[3]); // the back fin, seen on edge
  return outline(p);
});
/** A wave that breaks to the right, its top curling over. */
export const breaker = (row: Row, foam: string, W: number, H: number) => keep(`breaker${id(row)}${W}_${H}`, () => {
  const p = new Pix(W + 4, H + 4), c = cols(row), white = C(foam), top = (x: number) => (x < 0.7 ? 0.1 + 0.9 * (Math.sin((x / 0.7 - 0.5) * 3.14) * 0.5 + 0.5) ** 1.25 : 1 - ((x - 0.7) / 0.3) ** 2.4 * 0.36), face = (y: number) => 0.755 + 0.245 * (1 - Math.min(1, y / 0.68)) ** 2.3;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = i / (W - 1), y = j / (H - 1), t = top(x), low = t - 0.16 * (1 - Math.max(0, x - 0.7) * 1.9); if (y > t || (x > face(y) && y < low)) continue;
    const deep = (t - y) * H, near = (face(y) - x) * W, roll = x > 0.7 && y >= low, bend = y / t + Math.sin(x * 9) * 0.05 - (x < 0.7 ? 0 : (x - 0.7) * 0.5);
    p.dot(i + 2, H + 1 - j, deep < 3 + 3 * Math.sin(i * 0.5) ** 2 * x ? white : roll ? (y - low < 0.05 ? c[3] : deep < 9 ? c[1] : c[2]) : near < 5 && y < 0.68 ? c[1] : near < 5 + 11 * Math.sin(Math.min(1, y / 0.68) * 3.14) && y < 0.68 ? c[3] : ((bend * 6.2) % 1 < 0.16 && bend > 0.18 && Math.sin(i * 0.13 + Math.floor(bend * 6.2) * 2) > -0.35) ? c[1] : y / t < 0.34 + 0.05 * Math.sin(i * 0.2) ? c[3] : c[2]);
  }
  return outline(p);
});
export const chimney = () => keep('chimney', () => { const p = new Pix(44, 60); stack(p, 14, 58, 34, 0.9, 3); stack(p, 32, 58, 26, 0.8, 9); stack(p, 23, 58, 50, 1.25, 5); return outline(p); });
/** The gate that a carp has to leap: two posts, two beams, a golden plate. */
export const gate = () => keep('gate', () => { const p = new Pix(84, 74), r = cols(ROW.red), y = cols(ROW.gold); for (const x of [14, 62]) { p.rect(x, 12, 8, 60, r[1]); p.rect(x, 12, 2, 60, r[0]); p.rect(x + 6, 12, 2, 60, r[2]); p.rect(x - 1, 66, 10, 6, r[3]); } p.rect(9, 24, 66, 6, r[1]); p.rect(9, 24, 66, 2, r[0]); p.rect(9, 29, 66, 1, r[3]); for (let x = 2; x < 82; x++) { const b = Math.round(((x - 41.5) / 40) ** 2 * 6); p.rect(x, 9 - b, 1, 8, r[1]); p.rect(x, 7 - b, 1, 3, y[1]); p.rect(x, 7 - b, 1, 1, y[0]); p.rect(x, 16 - b, 1, 1, r[3]); } p.rect(34, 15, 15, 17, y[2]); p.rect(35, 16, 13, 15, y[1]); p.rect(41, 19, 2, 9, r[3]); p.rect(38, 21, 8, 1, r[3]); p.rect(38, 25, 8, 1, r[3]); return outline(p); });
/** A J of steel with a barb. */
export const hook = () => keep('hook', () => { const p = new Pix(18, 26), c = cols(ROW.iron); const q: [number, number][] = []; for (let y = 4; y < 16; y++) q.push([12, y]); for (let a = 0; a <= 3.3; a += 0.12) q.push([7 + Math.cos(a) * 5, 16 + Math.sin(a) * 6]); for (const [x, y] of q) { p.rect(x, y, 2, 2, c[1]); p.dot(x, y, c[0]); } p.rect(4, 13, 2, 2, c[1]); p.rect(3, 14, 1, 2, c[0]); p.rect(11, 1, 4, 4, c[2]); p.rect(12, 2, 2, 2, 0); return outline(p); });
/** The spark where something hits: a star with uneven points, white inside. */
export const spark = (row: Row, r: number, seed = 0) => keep(`spark${id(row)}${r}${seed}`, () => { const p = new Pix(r * 2 + 3, r * 2 + 3), c = cols(row), n = r > 16 ? 9 : 7; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const a = (Math.atan2(y, x) / 6.283 + 1 + seed * 0.07) * n, f = Math.abs((a % 1) - 0.5) * 2, L = r * (0.46 + 0.54 * f ** 1.4 * (Math.floor(a) % 2 ? 0.8 : 1)), d = Math.hypot(x, y); if (d <= L) p.dot(r + 1 + x, r + 1 + y, d > L * 0.82 ? c[2] : d > L * 0.6 ? c[1] : C('#ffffff')); } return outline(p); });
/** A cut gem. */
export const gem = () => keep('gem', () => { const p = new Pix(27, 33), c = ['#ffffff', '#d8f8fc', '#a0d8f0', '#7098d8', '#c8a0e8'].map(C); for (let y = 0; y < 31; y++) { const q = y < 9 ? 6 + y * 0.7 : 12.3 * (1 - (y - 9) / 22); for (let x = -Math.floor(q); x <= q; x++) p.dot(13 + x, 1 + y, y < 9 ? c[x < -q * 0.4 ? 0 : x < q * 0.4 ? 1 : 2] : c[x < -q * 0.4 ? 1 : x < q * 0.35 ? 0 : x < q * 0.75 ? 2 : 4]); if (y === 9) for (let x = -12; x <= 12; x++) p.dot(13 + x, 10, c[3]); } return outline(p); });
/** A pale eye in the dark, open by `n` of 6. */
export const eye = (n: number, col = '#d8f4e8') => keep(`eye${n}${col}`, () => { const p = new Pix(25, 21), c = C(col), k = C(mix(col, '#304060', 0.45)); const o = (n / 6) * 9; for (let y = -10; y <= 10; y++) for (let x = -11; x <= 11; x++) if ((x / 11.4) ** 2 + (y / (o + 0.4)) ** 2 <= 1) p.dot(12 + x, 10 + y, Math.hypot(x, y) > 9 ? k : c); if (n > 1) for (let y = -Math.min(5, Math.floor(o)); y <= Math.min(5, o); y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) < 2 || Math.abs(y) < 4) p.dot(12 + x, 10 + y, C('#101828')); if (n > 3) p.rect(8, 5, 2, 2, C('#ffffff')); return p; });
const MARKS: Record<string, [string, Record<string, string>]> = {
  '!': ['.rrrrr./rwrrrrd/rwrrrrd/rwrrrrd/rwrrrrd/.rrrrd./.rrrrd./.rrrrd./..rrd../..rrd../......./..rrr../.rwrrd./.rrrrd./..ddd..', { r: '#e84838', w: '#fcb0a0', d: '#a82c30' }],
  anger: ['....rr...rr..../....rr...rr..../....rd...rr..../...rrd...rrr.../rrrrd.....rrrrr/rrdd.......rrdd/.............../.............../.............../rrrr.......rrrr/rrrrr.....rrrrd/...rrd...rrdd../....rd...rr..../....rr...rr..../....dd...dd....', { r: '#e84838', d: '#a82c30' }],
  note: ['....yyyyyyyyy/....yyyyyyyyy/....yd.....yd/....yd.....yd/....yd.....yd/....yd.....yd/....yd.....yd/.yyyyd..yyyyd/ywwyyd.ywwyyd/yyyyyd.yyyyyd/.yydd...yydd.', { y: '#f8e070', w: '#ffffff', d: '#d09830' }],
};
export const mark = (k: keyof typeof MARKS) => keep(`mark${k}`, () => { const [m, c] = MARKS[k], w = m.indexOf('/'), p = new Pix(w + 2, m.split('/').length + 2); stamp(p, m, c, 1, 1); return outline(p); });
