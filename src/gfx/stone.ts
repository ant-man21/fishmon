// Stone and dead wood. Every rock and tree here is drawn by hand as a short
// list of points, and stones lie in groups that were laid out by hand: big ones
// lead, small ones gather at their feet, and the gravel between stays calm.
import { mix } from '../art/color.ts';
import { blend, C, dither, noise, T, type Pix, type Tones } from './pix.ts';

type Pt = [number, number];

/** A soft curve through points. */
function curve(q: Pt[], step = 1): Pt[] {
  const out: Pt[] = [], n = q.length - 1;
  for (let i = 0; i < n; i++) {
    const a = q[Math.max(0, i - 1)], b = q[i], c = q[i + 1], d = q[Math.min(n, i + 2)], m = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < m; j++) { const t = j / m, f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); out.push([f(0), f(1)]); }
  }
  out.push(q[n]); return out;
}

// ---- rocks ----
/** One round lump: its middle across and up, half its width and half its height; then which colour, and how square it is (2 is an egg, 5 a block). */
type Lump = [number, number, number, number, number?, number?];
export interface Stone {
  flip?: boolean; /** what grows on top */ moss?: string; /** colour of the water, and how much of it shows on the lower part */ sea?: string; fade?: number;
  /** a second colour in bands, and how high a band is */ strata?: [string, number]; /** a pale vein across */ vein?: string; /** where it stands, if the floor is not level */ foot?: (x: number) => number;
}
/** Rock made of round lumps that lie on and against each other, the ones in front last. They share one light and one outline, and the foot sits in the floor. Says how high it comes at x. */
export function mass(p: Pix, lumps: Lump[], x: number, y: number, hw: number, h: number, cols: string[], o: Stone = {}): (x: number) => number {
  const L = lumps.map(([a, b, rx, ry, c = 0, sq = 2.5], i) => ({ x: x + (o.flip ? -a : a) * hw, y: y - b * h, rx: Math.max(1.5, rx * hw), ry: Math.max(1.5, ry * h), t: T(cols[c % cols.length]), sq, s: i * 7 + Math.round(b * 13) }));
  const x0 = Math.floor(Math.min(...L.map((l) => l.x - l.rx))) - 3, x1 = Math.ceil(Math.max(...L.map((l) => l.x + l.rx))) + 3, y0 = Math.floor(Math.min(...L.map((l) => l.y - l.ry))) - 3, W = x1 - x0 + 1, half = Math.max(1, (x1 - x0) / 2 - 3), mid = (x0 + x1) / 2, dip = Math.min(4, half * 0.12);
  // the front of the foot is round, so that it does not look cut off with a ruler
  const foot = Array.from({ length: W }, (_, i) => { const u = Math.min(1, Math.abs(x0 + i - mid) / half); return Math.round((o.foot ? o.foot(x0 + i) + 3 : y) + dip * Math.sqrt(1 - u * u) - 1); }), H = Math.max(...foot) - y0 + 4, who = new Int8Array(W * H).fill(-1), at = (i: number, j: number) => (i < 0 || j < 0 || i >= W || j >= H ? -1 : who[j * W + i]);
  L.forEach((l, n) => { const e = l.rx > 6 ? Math.min(0.09, 1.6 / l.rx + 0.03) : 0.03; for (let Y = Math.floor(l.y - l.ry - 2); Y <= l.y + l.ry + 2; Y++) for (let X = Math.floor(l.x - l.rx - 2); X <= l.x + l.rx + 2; X++) { const i = X - x0, j = Y - y0; if (i < 0 || i >= W || j < 0 || j >= H || Y > foot[i]) continue; const u = (X - l.x) / l.rx, v = (Y - l.y) / l.ry, an = Math.atan2(v, u), r = 1 + (Math.sin(an * 3 + l.s) + Math.sin(an * 5 + l.s * 1.7) * 0.7) * 0.55 * e; if (Math.abs(u / r) ** l.sq + Math.abs(v / r) ** l.sq <= 1) who[j * W + i] = n; } });
  const sea = C(o.sea ?? cols[0]), m = o.moss ? T(o.moss) : null, band = o.strata ? T(o.strata[0]) : null, vein = o.vein ? C(o.vein) : 0, big = half > 9;
  const wet = (c: number, X: number, Y: number) => (o.fade ? blend(c, sea, (Math.min(5, Math.max(0, Math.floor(((Y - y0) / Math.max(1, y - y0)) * 5 + dither(X, Y) * 0.8))) / 5) * o.fade) : c);
  for (let i = 0; i < W; i++) { let grown = 0; for (let j = 0; j < H; j++) {
    const n = at(i, j), X = x0 + i, Y = y0 + j;
    if (n < 0) { if (Y <= foot[i] + 1 && (at(i - 1, j) >= 0 || at(i + 1, j) >= 0 || at(i, j + 1) >= 0 || at(i, j - 1) >= 0)) p.dot(X, Y, wet(L[0].t[0], X, Y)); else if (Y > foot[i] && Y < foot[i] + 3 && at(i - 1, j - 2) >= 0) { const c = p.at(X, Y); if (c) p.dot(X, Y, blend(c, L[0].t[0], 0.3)); } continue; } // its shadow on the floor
    const l = L[n], u = (X - l.x) / l.rx, v = (Y - l.y) / l.ry, up = Math.max(0, 1 - (j / H) * 1.1), k = -u * 0.42 - v * 0.62 + (1 - Math.min(1, u * u + v * v)) * 0.16 + up * 0.14 + (noise(X * 0.22 + n * 9, Math.floor(Y / 3)) - 0.5) * 0.16 + (dither(X, Y) - 0.5) * 0.13;
    let c = k > 0.72 ? 5 : k > 0.34 ? 4 : k > -0.16 ? 3 : k > -0.56 ? 2 : 1, t = l.t;
    if (band) { const q = (Y + Math.sin(X * 0.07 + n) * 1.6 + u * u * 3) / o.strata![1], f = q - Math.floor(q); if (f < 0.42) t = band; if (big && f > 0.9) c = Math.max(1, c - 1); }
    // in front of others: a light rim, and a dark seam with a soft shadow on what lies behind
    const over = Math.max(at(i - 1, j), at(i, j - 1), at(i + 1, j), at(i, j + 1)), above = Math.max(at(i - 1, j - 2), at(i - 2, j - 1), at(i - 3, j - 2));
    if (over > n) c = 1; else if (big && above > n) c = Math.max(1, c - 1); else if (big && at(i, j - 1) !== n && at(i, j - 1) >= 0 && u < 0.5) c = 5; else if (at(i, j - 1) < 0 && u < 0.45) c = 5;
    // pits and short cracks, a few on each lump and always at the same spots of it
    if (big && l.rx > 9 && c > 1 && c < 5) { for (const [a, b, q] of [[-0.3, 0.12, 3], [0.18, -0.3, 2], [0.36, 0.3, 4], [-0.55, 0.42, 2], [0, 0.55, 3]]) { const d = X - Math.round(l.x + a * l.rx), e = Y - Math.round(l.y + b * l.ry); if (e === (d > q / 2 ? 1 : 0) && d >= 0 && d < q) c = c - 1; else if (e === (d > q / 2 ? 2 : 1) && d >= 0 && d < q && c < 4) c = c + 1; } }
    let C0 = t[c]; if (vein && Math.abs((X - x) * 0.55 + (Y - y + h * 0.62) + noise(X * 0.14, 4) * 9 - 4) < (noise(X * 0.3, 8) > 0.4 ? 1.1 : 0.5)) C0 = c > 2 ? vein : blend(vein, t[2], 0.5);
    if (m) { if (at(i, j - 1) !== n && v < -0.2 && (at(i, j - 1) < 0 || n < L.length - 1)) grown = Y; const d = Math.max(0, 1 - Math.abs(u + 0.12) * 1.15) * (big ? [3, 4, 6, 5, 3, 7, 4, 2, 3, 5][Math.floor((X + n * 5) / 3) % 10] : [1, 2, 2, 1][(X >> 1) & 3]) * Math.min(1, l.rx / 20), e = Y - grown; if (grown && e < d) C0 = m[e < 1 ? 5 : e < 2 ? 4 : e > d - 1.2 ? 2 : 3]; else if (e > 9) grown = 0; }
    p.dot(X, Y, wet(C0, X, Y));
  } }
  return (v) => { const i = Math.round(v) - x0; let j = 0; while (j < H && at(i, j) < 0) j++; return y0 + j; };
}
/** From -1 to 1 across and from 0, the foot, to 1, the top. */
export const ROCKS = {
  /** broad shoulders, a clear top: the one that leads */
  block: [[0.52, 0.4, 0.5, 0.42], [-0.16, 0.5, 0.8, 0.52, 0, 2.9], [0.72, 0.14, 0.32, 0.2]],
  /** low and flat, good to rest others against */
  slab: [[0.06, 0.46, 0.96, 0.54, 0, 3.4], [-0.66, 0.22, 0.38, 0.32]],
  /** worn round by the water */
  round: [[0, 0.46, 1, 0.56, 0, 2.6]],
  /** a slab that slid and leans on its neighbour */
  wedge: [[0.28, 0.54, 0.62, 0.48, 0, 2.7], [-0.46, 0.27, 0.54, 0.34]],
  /** a great boulder with two shoulders */
  hero: [[0.1, 0.66, 0.66, 0.35, 0, 2.8], [0.56, 0.34, 0.5, 0.38], [-0.42, 0.36, 0.6, 0.38, 0, 2.7], [0.2, 0.12, 0.44, 0.2]],
  /** as tall as the water is deep: stones that settled on top of each other */
  tower: [[0.1, 0.87, 0.5, 0.15], [-0.12, 0.7, 0.68, 0.18, 0, 2.8], [0.2, 0.5, 0.74, 0.2, 0, 2.8], [-0.2, 0.3, 0.8, 0.22, 0, 2.8], [0.16, 0.1, 0.86, 0.18, 0, 3]],
} satisfies Record<string, Lump[]>;
export type RockKind = keyof typeof ROCKS;
/** One rock with its foot at `y`, `hw` to each side and `h` high. */
export function rock(p: Pix, kind: RockKind, x: number, y: number, hw: number, h: number, col: string, o: Stone = {}): void { mass(p, ROCKS[kind], x, y, hw, h, [col], o); }

/** A stone smoothed by the river, in clean tones. */
export function cobble(p: Pix, x: number, y: number, rx: number, ry: number, t: Tones): void {
  const Y = y - ry;
  for (let j = Math.floor(-ry - 1); j <= ry + 1; j++) for (let i = Math.floor(-rx - 1); i <= rx + 1; i++) {
    const d = (q: number) => Math.abs(i / (rx + q)) ** 2.5 + Math.abs(j / (ry + q)) ** 2.5; if (d(0.8) > 1) continue;
    const a = i / rx, b = j / ry, l = -a * 0.55 - b * 0.9 - (a * a + b * b) * 0.1;
    p.dot(x + i, Y + j, d(0) > 1 ? (j > ry * 0.2 || i > rx * 0.7 ? t[0] : t[1]) : rx < 2.5 ? t[j < 0 ? 4 : 2] : l > 0.78 && rx > 5 ? t[5] : l > 0.36 ? t[4] : l < -0.42 ? t[2] : t[3]);
  }
}
/** Groups of stones: across, towards you, size, and which of the three colours. */
const GROUPS: [number, number, number, number][][] = [
  [[0, 0, 1, 0], [-1.28, 0.12, 0.6, 1], [1.12, 0.26, 0.7, 2], [-0.62, 0.5, 0.42, 2], [1.98, 0.42, 0.34, 0], [0.18, 0.66, 0.34, 1], [-1.9, 0.44, 0.3, 0], [2.5, 0.7, 0.18, 1], [-0.24, 0.92, 0.18, 0]],
  [[-0.62, 0, 0.82, 1], [0.86, 0.1, 1, 0], [-1.72, 0.26, 0.44, 2], [0.1, 0.56, 0.44, 2], [2.04, 0.44, 0.38, 1], [-1, 0.64, 0.26, 0], [2.62, 0.3, 0.2, 2], [0.7, 0.86, 0.2, 1]],
  [[0.3, 0, 0.8, 2], [-0.86, 0.06, 0.62, 0], [1.38, 0.22, 0.54, 1], [-1.78, 0.2, 0.4, 1], [2.14, 0.42, 0.32, 0], [0.62, 0.62, 0.3, 0], [-2.36, 0.44, 0.22, 2], [2.66, 0.66, 0.2, 2], [-0.5, 0.6, 0.24, 1]],
  [[0, 0, 0.5, 1], [0.86, 0.16, 0.34, 0], [-0.7, 0.24, 0.26, 2], [1.7, 0.3, 0.2, 2]],
  [[0.2, 0, 1.05, 1], [-1.1, 0.34, 0.72, 2], [1.5, 0.34, 0.52, 0], [-0.1, 0.66, 0.5, 0], [0.86, 0.74, 0.34, 2], [-1.96, 0.56, 0.3, 1]],
];
/** Where the groups lie: across, how near, size, which one, mirrored. Every bed was laid out by hand around one idea, and leaves sand open for the eye to rest on. */
type Bed = [number, number, number, number, boolean][];
const BEDS: Bed[] = [
  // a bar of stones that slants away from you
  [[0.9, 0.05, 0.6, 1, true], [0.7, 0.16, 0.8, 0, false], [0.48, 0.34, 0.95, 2, true], [0.2, 0.6, 1.2, 0, true], [0.06, 0.9, 1.05, 4, false], [0.86, 0.84, 0.75, 3, true]],
  // two heaps, with a sandy pool between them
  [[0.13, 0.08, 0.7, 4, false], [0.04, 0.34, 1.05, 0, false], [0.87, 0.24, 0.85, 1, true], [0.98, 0.56, 1.25, 2, true], [0.8, 0.94, 0.9, 3, false], [0.28, 0.86, 0.6, 3, true]],
  // one great gathering on the left, a few that rolled off
  [[0.34, 0.06, 0.65, 2, false], [0.24, 0.3, 1.15, 1, false], [0.05, 0.62, 1.2, 0, true], [0.4, 0.62, 0.8, 4, false], [0.72, 0.42, 0.55, 3, false], [0.93, 0.8, 0.95, 4, true]],
  // a bend: stones follow the outside of the current
  [[0.52, 0.04, 0.55, 0, true], [0.8, 0.12, 0.75, 2, false], [0.96, 0.36, 1, 0, true], [0.86, 0.7, 1.2, 1, false], [0.54, 0.95, 1.1, 4, true], [0.12, 0.72, 0.6, 3, false]],
  // a big one close to you, the rest far away
  [[0.08, 0.04, 0.6, 1, false], [0.3, 0.1, 0.65, 3, true], [0.6, 0.07, 0.75, 4, false], [0.92, 0.14, 0.6, 2, true], [0.34, 0.86, 1.4, 0, false], [0.9, 0.62, 0.7, 3, false]],
];
/** A few small stones in the mud, in little families. */
export function pebbles(p: Pix, w: number, H: number, floor: (x: number) => number, cols: string[], lay: number): void {
  const n = Math.max(1, Math.round(w / Math.max(150, H * 2))), W = w / n; for (let q = 0; q < n; q++) for (const [gx, gk, gs, g, flip] of BEDS[(lay + q) % BEDS.length]) for (const [dx, dy, s, k] of GROUPS[g % 2 ? 3 : g]) {
    const r = (2.2 + gk * 3) * Math.min(1.1, 0.6 + H / 220) * Math.min(1, gs), x = (q + 1 - gx) * W + (flip ? dx : -dx) * r * 1.5, y = floor(Math.max(0, Math.min(w - 1, Math.round(x)))) + 5 + gk * (H - 8) + dy * r * 1.2; cobble(p, x, y, r * s, r * s * 0.62, T(cols[k]));
  }
}
/** The bed of a clear, quick river. `lay` says which bed. */
export function stoneFloor(p: Pix, w: number, h: number, bed: number, floor: (x: number) => number, col: string, sea: string, lay = 0): void {
  const H = h - bed, sand = mix(col, '#f0e0b8', 0.3), far = C(mix(sand, sea, 0.35)), a = C(mix(sand, sea, 0.12)), b = C(sand), c = C(mix(sand, '#50443c', 0.16)), d = C(mix(sand, '#50443c', 0.3)), hi = C(mix(sand, '#ffffff', 0.4)), lo = C(mix(sand, '#40343c', 0.42)), soft = C(mix(sand, '#40343c', 0.2));
  for (let x = 0; x < w; x++) { const y0 = floor(x); for (let y = y0; y < h; y++) { const k = (y - y0) / H + (dither(x, y) - 0.5) * 0.05 + (noise(x * 0.025, 3 + lay) - 0.5) * 0.12; p.dot(x, y, y === y0 ? hi : k < 0.1 ? far : k < 0.3 ? a : k < 0.62 ? b : k < 0.88 ? c : d); } }
  const n = Math.max(1, Math.round(w / Math.max(170, H * 2.5))), W = w / n, S = Math.min(1.15, 0.5 + H / 170), cs = [col, mix(col, '#d8b088', 0.42), mix(col, '#50688c', 0.36)], all = Array.from({ length: n }, (_, q) => BEDS[(lay + q) % BEDS.length].map(([gx, gk, gs, g, flip]) => ({ x: (q + gx) * W, k: gk, s: gs, g, flip }))).flat();
  // gravel trails off downstream of every group
  for (const [i, g] of all.entries()) for (let j = 0; j < 15; j++) { const r = (6 + g.k * 6.5) * S * g.s, x = g.x + (g.flip ? -1 : 1) * r * (0.6 + j * 0.24), k = g.k + ((Math.sin(j * 1.9 + i) * 0.5 + 0.55) * r) / H; if (k < 0.03 || k > 1 || x < 0 || x >= w) continue; const y = floor(Math.floor(x)) + k * H, L = k > 0.45 && j % 3 === 0 ? 3 : 2; p.rect(x, y, L, 1, j % 4 ? hi : soft); p.rect(x, y + 1, L, 1, j % 4 ? lo : soft); }
  for (const g of all.sort((q, r) => q.k - r.k)) for (const [dx, dy, s, k] of GROUPS[g.g]) {
    const r = (6 + g.k * 6.5) * S * g.s, x = g.x + (g.flip ? -dx : dx) * r, y = floor(Math.max(0, Math.min(w - 1, Math.round(x)))) + 3 + g.k * (H - 2) + dy * r * 0.9, rx = r * s, ry = r * s * 0.64;
    for (let i = -rx; i <= rx * 1.15; i++) for (let q = 0; q < 2; q++) { const X = Math.round(x + i + 1), Y = Math.round(y + r * s * 0.3 + q + 1 - (i / rx) ** 2 * ry * 0.5), v = p.at(X, Y); if (v) p.dot(X, Y, blend(v, lo, 0.45)); } // it lies in the sand and throws a shadow
    cobble(p, x, y + r * s * 0.3, rx, ry, T(mix(cs[k], sea, Math.max(0, 0.3 - g.k * 0.4))));
  }
}

/** Bedrock that climbs in steps to one side: where each step starts (0 to 1 across) and how high it stands (0 to 1 of the depth). */
export interface Ledge extends Stone { /** blocks across and high */ block?: [number, number]; /** how much the layers lean */ dip?: number }
export function ledges(p: Pix, w: number, floor: (x: number) => number, bed: number, k: number, steps: Pt[], col: string, o: Ledge = {}): void {
  const t = [T(col), T(mix(col, '#f8e8d0', 0.12)), T(mix(col, '#283858', 0.14))], [bw, bh] = (o.block ?? [30, 17]).map((v) => v * (0.45 + k * 0.55)), dip = o.dip ?? 0.12, sea = C(o.sea ?? col), WIDE = [1, 1.5, 0.8, 1.25, 0.7, 1.1], sum = WIDE.reduce((a, b) => a + b), m = o.moss ? T(o.moss) : t[0];
  const at = (x: number) => { let i = -1; while (i + 1 < steps.length && x >= steps[i + 1][0] * w + (noise(i * 3.3, 2) - 0.5) * 4) i++; return i; };
  for (let x = Math.round(steps[0][0] * w) - 1; x < w; x++) {
    const i = at(x); if (i < 0) continue;
    const from = x - steps[i][0] * w, worn = Math.max(0, 4 - from) * 1.1, y0 = Math.round(bed * (1 - steps[i][1]) + worn + noise(x * 0.09, i) * 3), y1 = floor(Math.max(0, x)) + 3, side = from < 5 * k + 2;
    for (let y = Math.max(0, y0); y < y1; y++) {
      const e = y - y0, v = (y + x * dip + noise(x * 0.05, 9) * 5) / bh, row = Math.floor(v), fy = (v - row) * bh; // which layer
      let u = x + [0, 13, 5, 21, 9][((row % 5) + 5) % 5] + noise(y * 0.12, row) * 3, j = 0; u = ((u % (sum * bw)) + sum * bw) % (sum * bw); while (u >= WIDE[j] * bw) { u -= WIDE[j] * bw; j++; } // which block
      const c = t[(j + row * 2 + 30) % 3], W = WIDE[j] * bw;
      let q = fy < 1 ? 1 : u < 1 ? 1 : fy < 2.2 ? 4 : u < 2.2 ? 4 : fy > bh - 2.4 || u > W - 3 ? 2 : 3; if (side && q === 3) q = 4; if (q === 3 && (u + fy * 2) % 23 < 4 && fy > bh * 0.5 && fy < bh * 0.5 + 1.2) q = 2;
      let C0 = e < 1 ? c[5] : e < 3 ? c[4] : e < 4 && !side ? c[2] : c[q]; if (o.moss && from > 3) { const d = [2, 3, 5, 3, 2, 6, 4, 2][Math.floor((x + i * 5) / 3) % 8] * (0.5 + k * 0.5); if (e < d) C0 = m[e < 1 ? 5 : e < 2 ? 4 : e > d - 1.3 ? 2 : 3]; }
      p.dot(x, y, blend(C0, sea, Math.min(0.55, (y / bed) * (o.fade ?? 0.34))));
    }
    p.dot(x, y0 - 1, blend(t[0][0], sea, 0.2)); if (from < 1.5) for (let y = Math.max(0, y0 - 1); y < y1; y++) p.dot(x - 1, y, blend(t[0][0], sea, 0.25));
  }
}

// ---- dead wood ----
/** A round length of wood along a curve, lit from the upper left, with its grain. */
export function wood(p: Pix, q: Pt[], w0: number, w1: number, t: Tones, edge = true): void {
  const c = curve(q, 0.6), n = c.length - 1, W = (i: number) => w0 + (w1 - w0) * (i / n);
  if (edge && w0 >= 3) c.forEach(([x, y], i) => { const r = W(i) / 2 + 1; if (W(i) > 2 && i > r && i < n - r * 0.6) for (let a = 0; a < 8; a++) p.dot(x + Math.cos(a * 0.785) * r, y + Math.sin(a * 0.785) * r, t[0]); });
  c.forEach(([x, y], i) => {
    const u = c[Math.max(0, i - 2)], v = c[Math.min(n, i + 2)], L = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, nx = -(v[1] - u[1]) / L, ny = (v[0] - u[0]) / L, r = Math.max(0.5, W(i) / 2);
    for (let o = -r + 0.25; o < r; o += 0.5) { const l = ((nx * o) / r) * -0.6 + ((ny * o) / r) * -0.8, a = Math.abs(o + r * 0.12) < 0.3 ? 0 : Math.abs(o - r * 0.42) < 0.3 ? 1 : Math.abs(o + r * 0.6) < 0.3 ? 2 : -1, g = r > 3 && a >= 0 && (i + a * 17) % 46 < 25 + a * 5; p.dot(x + nx * o, y + ny * o, t[r < 1 ? 3 : l > 0.72 && r > 2.5 ? 5 : l > 0.34 ? (g ? 3 : 4) : l < -0.5 ? (g ? 1 : 2) : g ? 2 : 3]); }
  });
}
/** Limbs as points from 0, the foot, to 1, the top; then how thick at the start and the end. */
type Limb = [Pt[], number, number];
export const TREES = {
  /** an old oak that drowned standing: a snapped crown, heavy lower limbs */
  oak: [[[[0.01, 0.4], [0.09, 0.47], [0.17, 0.5], [0.24, 0.6], [0.25, 0.72]], 0.05, 0.014], [[[0.17, 0.5], [0.26, 0.52], [0.35, 0.6]], 0.026, 0.01], [[[0.24, 0.6], [0.31, 0.67], [0.31, 0.77]], 0.018, 0.008], [[[-0.02, 0.53], [-0.11, 0.6], [-0.19, 0.63], [-0.24, 0.74], [-0.22, 0.85]], 0.045, 0.012], [[[-0.19, 0.63], [-0.29, 0.65], [-0.35, 0.73]], 0.022, 0.009], [[[0.03, 0.72], [0.1, 0.79], [0.12, 0.92]], 0.03, 0.01], [[[0, 0.02], [-0.02, 0.2], [0.01, 0.4], [-0.02, 0.56], [0.03, 0.74], [0.01, 0.9], [0.03, 0.97]], 0.09, 0.02], [[[-0.02, 0.24], [-0.09, 0.3], [-0.1, 0.35]], 0.03, 0.018]],
  /** slim and bent, all its limbs to one side */
  birch: [[[[0.03, 0.46], [0.12, 0.55], [0.15, 0.68]], 0.03, 0.01], [[[0.06, 0.62], [0.16, 0.7], [0.23, 0.72], [0.28, 0.8]], 0.026, 0.009], [[[0.02, 0.36], [-0.06, 0.42], [-0.09, 0.51]], 0.022, 0.009], [[[0.08, 0.76], [0.01, 0.84], [0, 0.93]], 0.02, 0.008], [[[0, 0.01], [0, 0.22], [0.03, 0.44], [0.06, 0.62], [0.09, 0.8], [0.15, 1]], 0.06, 0.012]],
  /** the crown of a sunken tree, reaching up from the mud */
  crown: [[[[-0.1, 0.3], [-0.26, 0.42], [-0.34, 0.6], [-0.33, 0.74]], 0.06, 0.016], [[[-0.27, 0.43], [-0.42, 0.46], [-0.52, 0.56]], 0.034, 0.012], [[[0.06, 0.34], [0.22, 0.44], [0.28, 0.6], [0.4, 0.7]], 0.06, 0.014], [[[0.25, 0.51], [0.22, 0.66], [0.27, 0.8]], 0.034, 0.012], [[[0, 0], [-0.03, 0.2], [0.03, 0.42], [-0.04, 0.64], [0.02, 0.84], [-0.01, 0.98]], 0.12, 0.016], [[[-0.01, 0.58], [-0.12, 0.7], [-0.13, 0.86]], 0.034, 0.012]],
} satisfies Record<string, Limb[]>;
/** A whole dead tree with its foot at `y`. */
export function deadTree(p: Pix, kind: keyof typeof TREES, x: number, y: number, h: number, t: Tones, flip = false, lean = 0, thick = 1): void {
  const to = ([a, b]: Pt): Pt => [x + ((flip ? -a : a) + lean * b * b) * h, y - b * h];
  if (kind !== 'crown') { const r = (TREES[kind].at(kind === 'oak' ? -2 : -1)![1] as number) * h * thick; for (const [dx, dy] of [[-1.3, 0], [-0.55, 0.35], [0.6, 0.35], [1.4, 0]]) wood(p, [[x + dx * r * 0.3, y - r * 1.3], [x + dx * r * 0.7, y - r * 0.3], [x + dx * r * 1.35, y + dy * r + 1]], r * 0.62, 1.4, t); }
  for (const [q, w0, w1] of TREES[kind] as Limb[]) wood(p, q.map(to), Math.max(1, w0 * h * thick), Math.max(1, w1 * h * thick), t);
}
/** A cut or broken log with its rings showing at the first end. */
export function timber(p: Pix, x0: number, y0: number, x1: number, y1: number, w: number, t: Tones, sag = 0, stubs: number[] = [], torn = false): void {
  const at = (k: number): Pt => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + 4 * k * (1 - k) * sag], s = Math.sign(x1 - x0) || 1;
  for (const k of stubs) { const [x, y] = at(Math.abs(k)), up = k > 0 ? -1 : 1; wood(p, [[x, y], [x + s * w * 0.3, y + up * w * 0.7], [x + s * w * 0.75, y + up * w * 1.25]], w * 0.42, w * 0.26, t); }
  wood(p, [at(0), at(0.33), at(0.66), at(1)], w, w * 0.84, t);
  if (torn) { const L = Math.hypot(x1 - x0, y1 - y0), a = (x1 - x0) / L, b = (y1 - y0) / L, pale = T('#c89c68'); for (const [o, l, c] of [[-0.36, 0.5, 4], [-0.12, 1.1, 3], [0.14, 0.7, 4], [0.36, 1.3, 2]]) wood(p, [[x0 - b * o * w + a * 2, y0 + a * o * w + b * 2], [x0 - b * o * w - a * l * w * 0.7, y0 + a * o * w * 0.8 - b * l * w * 0.7]], w * 0.24, 1, pale.map((_, i) => pale[Math.max(1, i - (4 - c))]), false); return; } // it broke, with long splinters
  const ring = [T('#d8b080'), T('#b88c58')], r = w / 2; for (let j = -r - 1; j <= r + 1; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i / (r * 0.62), j / r); if (d < 1.22) p.dot(x0 + i, y0 + j, d > 1 ? t[0] : d > 0.82 ? t[2] : d < 0.2 ? ring[1][2] : d > 0.42 && d < 0.6 ? ring[1][3] : ring[0][j < -r * 0.2 ? 4 : 3]); }
}
/** Specks of green on the upper side of old wood. */
export const mossy = (p: Pix, x0: number, x1: number, y: (x: number) => number, col: string): void => { const m = T(col); for (let x = Math.round(x0); x < x1; x++) { const d = [0, 1, 2, 2, 3, 2, 1, 0, 0, 0, 1, 1, 0, 0][Math.floor(x / 2) % 14]; for (let j = 0; j < d; j++) p.dot(x, y(x) + j, m[j ? 3 : 5]); } };

// ---- groups of rock and wood, each laid out once by hand ----
/** What a piece may be painted into: the water, or the air above it. `foot` is the floor, `deep` the depth of the water there. */
export interface Place { p: Pix; w: number; foot: (x: number) => number; deep: number; k: number }
/** Great rocks, each made for one kind of place. Across in parts of its half width, up in parts of the depth: past 1 it stands out of the water. */
const FORMS = {
  /** a cairn the flood built: one boulder balanced on another */
  cairn: [[-1.5, 0.05, 0.34, 0.09, 1], [0.12, 0.86, 0.56, 0.22, 1], [0.36, 0.55, 0.76, 0.2, 2, 2.8], [-0.1, 0.25, 1.02, 0.29, 0, 2.8], [1, 0.16, 0.5, 0.2, 1], [-0.86, 0.1, 0.46, 0.14, 2], [0.4, 0.04, 0.42, 0.09, 1]],
  /** a pillar of the canyon: hard layers stick out, soft ones are worn away */
  hoodoo: [[1.02, 0.42, 0.34, 0.1, 0, 3], [1.06, 0.26, 0.24, 0.12, 1, 2.8], [0, 0.96, 0.78, 0.13, 0, 3.2], [0.1, 0.78, 0.44, 0.13, 1, 2.8], [-0.1, 0.6, 0.62, 0.13, 0, 3], [0.04, 0.4, 0.5, 0.14, 1, 2.8], [-0.12, 0.2, 0.86, 0.17, 0, 3], [1, 0.1, 0.62, 0.14, 0, 3], [0.1, 0.05, 0.98, 0.11, 1, 3], [-1.3, 0.04, 0.34, 0.09, 0, 2.6]],
  /** dark boulders the rapids threw on a heap */
  heap: [[0.2, 0.9, 0.44, 0.17, 1], [-0.24, 0.7, 0.5, 0.18, 0], [0.54, 0.66, 0.52, 0.2, 2], [0.12, 0.47, 0.62, 0.2, 1], [-0.62, 0.42, 0.5, 0.19, 2], [0.92, 0.34, 0.56, 0.24, 0], [-0.98, 0.16, 0.5, 0.18, 0], [-0.16, 0.2, 0.66, 0.24, 0], [0.52, 0.13, 0.52, 0.17, 2], [-1.52, 0.05, 0.28, 0.09, 1]],
  /** two old boulders with a third across: fish go in and out below it */
  arch: [[-0.5, 0.86, 0.56, 0.18, 1, 2.6], [0.66, 0.84, 0.62, 0.2, 0, 2.6], [0.1, 0.95, 0.72, 0.14, 2, 2.6], [-0.78, 0.62, 0.42, 0.2, 0, 2.5], [0.96, 0.58, 0.46, 0.22, 1, 2.5], [-0.98, 0.38, 0.5, 0.2, 2, 2.5], [1, 0.34, 0.56, 0.22, 0, 2.5], [-0.86, 0.14, 0.62, 0.2, 0, 2.6], [0.9, 0.13, 0.62, 0.19, 2, 2.6], [-0.04, 0.04, 0.24, 0.07, 1], [-1.62, 0.05, 0.28, 0.08, 1]],
  /** a stack of the cold coast, broad below and split by the swell */
  stack: [[0.3, 0.98, 0.36, 0.2, 1, 2.8], [-0.16, 0.8, 0.44, 0.24, 0, 2.8], [0.44, 0.66, 0.46, 0.24, 0, 2.8], [-0.02, 0.5, 0.6, 0.22, 2, 2.8], [0.62, 0.34, 0.54, 0.24, 1, 2.8], [-0.36, 0.25, 0.62, 0.25, 0, 2.8], [0.3, 0.1, 0.7, 0.16, 2, 2.8], [-1.1, 0.06, 0.32, 0.11, 1]],
  /** limestone: thick plates that step down into the lake */
  shelves: [[0.92, 0.94, 0.5, 0.09, 0, 4], [0.86, 0.79, 0.62, 0.09, 1, 4], [0.98, 0.64, 0.66, 0.09, 0, 4], [0.7, 0.5, 0.74, 0.085, 2, 4], [0.84, 0.365, 0.82, 0.08, 0, 4], [0.5, 0.235, 0.84, 0.08, 1, 4], [0.62, 0.09, 1.04, 0.11, 0, 4], [-0.72, 0.05, 0.34, 0.08, 2, 3.2], [-1.16, 0.03, 0.18, 0.05, 1]],
  /** granite domes, smoothed by ice long ago */
  domes: [[1, 0.6, 0.62, 0.6, 1, 2.3], [0.44, 0.36, 0.62, 0.42, 0, 2.3], [1.02, 0.2, 0.6, 0.32, 2, 2.3], [-0.2, 0.16, 0.5, 0.22, 1, 2.3], [0.5, 0.07, 0.56, 0.14, 2, 2.4], [-0.86, 0.05, 0.24, 0.09, 0]],
  /** blocks a crane laid down in front of the harbour */
  riprap: [[0.98, 0.98, 0.3, 0.13, 0, 4.5], [0.72, 0.8, 0.28, 0.12, 2, 4.5], [1.12, 0.74, 0.28, 0.13, 1, 4.5], [0.44, 0.62, 0.3, 0.12, 0, 4.5], [0.92, 0.56, 0.3, 0.13, 2, 4.5], [0.18, 0.43, 0.3, 0.12, 1, 4.5], [0.66, 0.39, 0.3, 0.13, 0, 4.5], [1.12, 0.36, 0.28, 0.13, 1, 4.5], [-0.12, 0.25, 0.3, 0.12, 2, 4.5], [0.4, 0.21, 0.3, 0.12, 1, 4.5], [0.9, 0.17, 0.32, 0.13, 0, 4.5], [-0.42, 0.08, 0.28, 0.11, 0, 4.5], [0.12, 0.05, 0.3, 0.1, 2, 4.5], [0.62, 0.02, 0.28, 0.09, 1, 4.5], [-0.98, 0.035, 0.2, 0.08, 1, 4]],
  /** the drowned shore of the ice: a steep nose, and stones that fell off it */
  nose: [[0.9, 0.86, 0.5, 0.24, 1, 2.8], [1.04, 0.6, 0.66, 0.26, 0, 2.8], [0.52, 0.52, 0.42, 0.18, 2, 2.8], [0.8, 0.3, 0.72, 0.24, 1, 2.8], [0.18, 0.18, 0.5, 0.22, 0, 2.7], [0.94, 0.09, 0.56, 0.16, 2, 2.8], [-0.5, 0.07, 0.34, 0.13, 1], [-1, 0.03, 0.18, 0.07, 2]],
  /** a mountain under the sea, cooled lava pillow upon pillow */
  mount: [[0.1, 0.66, 0.3, 0.13, 1], [-0.12, 0.56, 0.32, 0.13, 0], [0.42, 0.54, 0.34, 0.14, 0], [0.12, 0.44, 0.38, 0.14, 2], [-0.36, 0.38, 0.32, 0.13, 1], [0.74, 0.38, 0.36, 0.15, 1], [-0.06, 0.28, 0.38, 0.14, 0], [0.42, 0.3, 0.38, 0.15, 1], [-0.6, 0.2, 0.32, 0.13, 0], [1, 0.2, 0.36, 0.17, 0], [-0.26, 0.12, 0.38, 0.13, 2], [0.2, 0.12, 0.38, 0.14, 1], [0.66, 0.13, 0.4, 0.14, 2], [-0.86, 0.05, 0.28, 0.08, 1], [-0.52, 0.03, 0.26, 0.06, 0]],
} satisfies Record<string, Lump[]>;
export type Form = keyof typeof FORMS;
/** A great rock in the water, `size` to each side of `x`. */
export function form(q: Place, kind: Form, x: number, size: number, cols: string[], o: Stone = {}): (x: number) => number { const X = x * q.w, foot = (v: number) => q.foot(Math.max(0, Math.min(q.w - 1, Math.round(v)))); return mass(q.p, FORMS[kind], X, foot(X) + 3, Math.min(size * (0.35 + q.k * 0.65), q.deep * (kind === 'mount' ? 0.62 : 0.5)), q.deep, cols, { foot, ...o }); }

const JAM: [number, number, number, number, number, number, number[], boolean?][] = [
  [0.5, 0.84, 1.1, 1.02, 0.8, 3, []], [0.28, 0.36, 1.1, 0.7, 0.9, 3, []], [0.8, 1.3, 1.12, 1.08, 0.7, 3, [], true],
  [0.2, 0.17, 1.15, 0.03, 1.2, 0, [0.3]], [-0.02, 0.04, 0.8, 0, 1, 1, [-0.2, 0.5], true], [0.36, 0.22, 1.15, 0.34, 1.1, 2, [], true], [0.24, 0.43, 1.15, 0.36, 1.05, 1, [0.16]], [0.5, 0.52, 1.15, 0.64, 1.25, 0, [0.3], true], [0.46, 0.76, 1.15, 0.7, 0.95, 2, [0.24]], [0.66, 0.84, 1.15, 0.97, 1.15, 1, [0.4], true], [0.7, 1.07, 1.15, 1.08, 0.9, 0, []], [0.86, 1.17, 1.15, 1.27, 0.8, 2, [], true],
  [0.46, 0, 0.9, 0.98, 0.7, 2, [0.5], true], [0.98, 0.02, 0.62, 0.6, 0.6, 1, [], true],
];
/** A log jam: whole trunks the flood stacked against the bank, two more leaning on them. */
export function jam(q: Place, from: number, cols: string[]): void { const y = q.foot(Math.round(q.w * 0.8)) + 2, W = (1.02 - from) * q.w; for (const [x0, y0, x1, y1, w, c, stubs, torn] of JAM) timber(q.p, from * q.w + x0 * W, y - y0 * q.deep, from * q.w + x1 * W, y - y1 * q.deep, Math.max(4, q.deep * 0.145 * w), T(cols[c]), 0, stubs, torn); }

/** Roots that hang from a bank on the right: points from the corner, in parts of the depth. */
const ROOTS: Limb[] = [
  [[[-0.1, 0.02], [0.2, 0.1], [0.34, 0.3], [0.3, 0.56], [0.38, 0.8]], 0.07, 0.012], [[[0.29, 0.22], [0.46, 0.3], [0.52, 0.46]], 0.035, 0.01], [[[0.32, 0.5], [0.22, 0.64], [0.23, 0.8]], 0.026, 0.01],
  [[[-0.1, 0.16], [0.12, 0.26], [0.16, 0.5], [0.08, 0.76], [0.14, 0.97]], 0.075, 0.014], [[[0.15, 0.4], [0.26, 0.44], [0.29, 0.36]], 0.03, 0.01],
  [[[-0.1, -0.06], [0.3, -0.02], [0.52, 0.08], [0.62, 0.26], [0.58, 0.4]], 0.06, 0.012], [[[0.5, 0.07], [0.68, 0.08], [0.78, 0.18]], 0.032, 0.01], [[[-0.1, 0.4], [0.02, 0.5], [0, 0.7], [0.06, 0.9]], 0.055, 0.014],
];
export function roots(q: Place, col: string): void { const D = q.deep; for (const [s, w0, w1] of ROOTS) wood(q.p, s.map(([a, b]): Pt => [q.w - a * D, b * D]), Math.max(1.5, w0 * D), Math.max(1, w1 * D), T(col)); }
/** A gum tree that fell into the water from the right, crown first. */
const FALLEN: Limb[] = [
  [[[0.62, 0.34], [0.42, 0.5], [0.3, 0.52]], 0.05, 0.016], [[[0.42, 0.5], [0.34, 0.66]], 0.026, 0.01], [[[0.42, 0.6], [0.62, 0.7], [0.68, 0.86]], 0.045, 0.014], [[[0.72, 0.18], [0.9, 0.36], [0.92, 0.52], [1.02, 0.62]], 0.05, 0.014], [[[0.26, 0.76], [0.12, 0.72], [0.02, 0.6]], 0.034, 0.012],
  [[[1.2, -0.52], [0.98, -0.22], [0.78, 0.1], [0.55, 0.42], [0.3, 0.72], [0.08, 0.96]], 0.12, 0.03],
];
export function fallen(q: Place, x: number, y: number, col: string): void { const D = q.deep; for (const [s, w0, w1] of FALLEN) wood(q.p, s.map(([a, b]): Pt => [x + a * D, y + b * D]), Math.max(2, w0 * D), Math.max(1, w1 * D), T(col)); }
/** Weathered trunks far behind: across, how tall, which kind, mirrored. */
export const GROVE: [number, number, keyof typeof TREES, boolean][] = [[0.05, 0.8, 'birch', false], [0.13, 1, 'oak', false], [0.19, 0.6, 'birch', true], [0.33, 0.9, 'oak', true], [0.38, 0.66, 'birch', false], [0.55, 0.84, 'birch', true], [0.62, 1, 'oak', false], [0.79, 0.7, 'birch', false], [0.84, 0.94, 'oak', true], [0.97, 0.8, 'birch', true]];
