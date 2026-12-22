// Stone and dead wood. Every rock and tree here is drawn by hand as a short
// list of points, and stones lie in groups that were laid out by hand: big ones
// lead, small ones gather at their feet, and the gravel between stays calm.
import { mix } from '../art/color.ts';
import { blend, C, dither, noise, T, type Pix, type Tones } from './pix.ts';

type Pt = [number, number];
type Paint = (x: number, y: number) => number;

/** Everything inside a shape, pixel by pixel. */
function fill(p: Pix, q: Pt[], at: Paint): void {
  const ys = q.map((a) => a[1]);
  for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(p.h - 1, Math.max(...ys)); y++) {
    const cut: number[] = [], Y = y + 0.5;
    for (let i = 0; i < q.length; i++) { const [x0, y0] = q[i], [x1, y1] = q[(i + 1) % q.length]; if (y0 <= Y !== y1 <= Y) cut.push(x0 + ((Y - y0) / (y1 - y0)) * (x1 - x0)); }
    cut.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cut.length; i += 2) for (let x = Math.round(cut[i]); x < cut[i + 1]; x++) { const c = at(x, y); if (c) p.dot(x, y, c); }
  }
}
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
/** From -1 to 1 across and from 0, the foot, to 1, the top. Faces hold a tone: 4 in the light, 2 turned away, 1 a cleft. */
interface Rock { line: Pt[]; faces: [number, Pt[]][]; cracks: Pt[][] }
export const ROCKS = {
  /** broad shoulders, a clear top: the one that leads */
  block: { line: [[-1, 0], [-0.97, 0.36], [-0.8, 0.64], [-0.48, 0.88], [-0.1, 1], [0.32, 0.95], [0.64, 0.76], [0.92, 0.42], [1, 0]],
    faces: [[4, [[-0.8, 0.64], [-0.48, 0.88], [-0.1, 1], [0.32, 0.95], [0.64, 0.76], [0.26, 0.7], [-0.18, 0.76], [-0.54, 0.6]]], [2, [[0.64, 0.76], [0.92, 0.42], [1, 0], [0.38, 0], [0.46, 0.34], [0.26, 0.7]]], [2, [[-1, 0], [-0.97, 0.3], [-0.62, 0.16], [-0.44, 0]]], [4, [[-0.18, 0.76], [0.26, 0.7], [0.1, 0.54], [-0.24, 0.52]]]],
    cracks: [[[-0.18, 0.76], [-0.24, 0.52], [-0.08, 0.28], [-0.16, 0]], [[0.46, 0.34], [0.74, 0.28]]] },
  /** low and flat, good to rest others against */
  slab: { line: [[-1, 0], [-1, 0.42], [-0.82, 0.74], [-0.3, 0.95], [0.34, 1], [0.8, 0.8], [1, 0.42], [0.98, 0]],
    faces: [[4, [[-1, 0.42], [-0.82, 0.74], [-0.3, 0.95], [0.34, 1], [0.8, 0.8], [0.4, 0.64], [-0.34, 0.58], [-0.76, 0.4]]], [2, [[0.8, 0.8], [1, 0.42], [0.98, 0], [0.48, 0], [0.54, 0.36], [0.4, 0.64]]]],
    cracks: [[[-0.34, 0.58], [-0.24, 0.3], [-0.36, 0]], [[0.1, 0.62], [0.16, 0.4]]] },
  /** worn round by the water */
  round: { line: [[-0.96, 0.1], [-1, 0.42], [-0.8, 0.78], [-0.34, 0.99], [0.24, 0.98], [0.7, 0.76], [0.98, 0.4], [0.94, 0.1], [0.7, 0], [-0.74, 0]],
    faces: [[4, [[-1, 0.42], [-0.8, 0.78], [-0.34, 0.99], [0.24, 0.98], [0.52, 0.86], [0.04, 0.82], [-0.42, 0.7], [-0.7, 0.42]]], [2, [[0.7, 0.76], [0.98, 0.4], [0.94, 0.1], [0.7, 0], [0.02, 0], [0.48, 0.2], [0.64, 0.46]]]],
    cracks: [] },
  /** a slab that slid and leans on its neighbour */
  wedge: { line: [[-1, 0], [-0.88, 0.3], [-0.5, 0.58], [0.06, 0.9], [0.44, 1], [0.74, 0.82], [0.92, 0.4], [1, 0]],
    faces: [[4, [[-0.88, 0.3], [-0.5, 0.58], [0.06, 0.9], [0.44, 1], [0.3, 0.72], [-0.2, 0.44], [-0.56, 0.18]]], [2, [[0.44, 1], [0.74, 0.82], [0.92, 0.4], [1, 0], [0.5, 0], [0.48, 0.4], [0.3, 0.72]]]],
    cracks: [[[-0.2, 0.44], [-0.04, 0.2], [-0.14, 0]]] },
  /** a great boulder with two shoulders and a split down the middle */
  hero: { line: [[-1, 0], [-1.02, 0.22], [-0.9, 0.4], [-0.72, 0.46], [-0.66, 0.66], [-0.5, 0.84], [-0.22, 0.97], [0.1, 1], [0.36, 0.92], [0.5, 0.74], [0.74, 0.66], [0.9, 0.46], [0.98, 0.2], [1, 0]],
    faces: [[4, [[-0.66, 0.66], [-0.5, 0.84], [-0.22, 0.97], [0.1, 1], [0.36, 0.92], [0.14, 0.86], [-0.2, 0.8], [-0.44, 0.64]]], [4, [[-1.02, 0.22], [-0.9, 0.4], [-0.72, 0.46], [-0.4, 0.42], [-0.5, 0.3], [-0.8, 0.26]]], [4, [[0.5, 0.74], [0.74, 0.66], [0.9, 0.46], [0.62, 0.52], [0.4, 0.6]]], [2, [[0.36, 0.92], [0.5, 0.74], [0.4, 0.6], [0.44, 0.34], [0.3, 0], [0.1, 0], [0.18, 0.3], [0.1, 0.56], [0.14, 0.86]]], [2, [[0.9, 0.46], [0.98, 0.2], [1, 0], [0.7, 0], [0.76, 0.24], [0.62, 0.52]]], [1, [[0.1, 0.56], [0.18, 0.3], [0.1, 0], [0.02, 0], [0.08, 0.3], [0.02, 0.54]]], [2, [[-1, 0], [-1.02, 0.22], [-0.8, 0.26], [-0.62, 0.14], [-0.6, 0]]]],
    cracks: [[[-0.44, 0.64], [-0.36, 0.5], [-0.4, 0.42], [-0.26, 0.24], [-0.32, 0]], [[-0.2, 0.8], [-0.12, 0.66]], [[0.62, 0.52], [0.56, 0.3], [0.6, 0.1]]] },
  /** as tall as the water is deep */
  tower: { line: [[-1, 0], [-0.9, 0.16], [-0.95, 0.38], [-0.74, 0.56], [-0.66, 0.78], [-0.36, 0.95], [0.06, 1], [0.42, 0.94], [0.58, 0.74], [0.8, 0.56], [0.84, 0.3], [1, 0]],
    faces: [[4, [[-0.66, 0.78], [-0.36, 0.95], [0.06, 1], [0.42, 0.94], [0.16, 0.86], [-0.26, 0.82], [-0.46, 0.7]]], [4, [[-0.95, 0.38], [-0.74, 0.56], [-0.4, 0.52], [-0.52, 0.4], [-0.72, 0.32]]], [2, [[0.42, 0.94], [0.58, 0.74], [0.8, 0.56], [0.84, 0.3], [1, 0], [0.34, 0], [0.44, 0.24], [0.24, 0.46], [0.34, 0.7], [0.16, 0.86]]], [1, [[0.24, 0.46], [0.44, 0.24], [0.6, 0.28], [0.56, 0.44], [0.4, 0.52]]], [2, [[-1, 0], [-0.9, 0.16], [-0.95, 0.38], [-0.72, 0.32], [-0.56, 0.14], [-0.6, 0]]], [4, [[-0.42, 0.24], [-0.1, 0.34], [0.12, 0.22], [-0.02, 0.12], [-0.3, 0.12]]]],
    cracks: [[[-0.26, 0.82], [-0.32, 0.64], [-0.4, 0.52], [-0.2, 0.42], [-0.1, 0.34], [-0.42, 0.24], [-0.3, 0.12], [-0.36, 0]], [[0.34, 0.7], [0.6, 0.64]]] },
} satisfies Record<string, Rock>;
export type RockKind = keyof typeof ROCKS;

export interface Stone { flip?: boolean; /** what grows on top */ moss?: string; /** colour of the water, and how much of it shows on the lower part */ sea?: string; fade?: number }
/** One rock with its foot at `y`, `hw` to each side and `h` high. */
export function rock(p: Pix, kind: RockKind, x: number, y: number, hw: number, h: number, col: string, o: Stone = {}): void {
  const r: Rock = ROCKS[kind], t = T(col), sea = C(o.sea ?? col), seed = Math.round(x) % 97, wob = Math.min(1.6, hw * 0.05), to = ([a, b]: Pt): Pt => [x + (o.flip ? -a : a) * hw + (noise(b * h * 0.16, seed) - 0.5) * wob * 2, y - b * h + (noise(a * hw * 0.16, seed + 5) - 0.5) * wob * 2];
  const line = r.line.map(to), wet = (c: number, Y: number) => (o.fade ? blend(c, sea, Math.max(0, Math.min(1, 1 - (y - Y) / h)) * o.fade) : c), mid = (s: Pt[], g: number): Pt[] => { const cx = x, cy = y - h * 0.5; return s.map(([a, b]) => [a + Math.sign(a - cx) * g, b + (b < cy ? -g : 0)]); };
  fill(p, mid(line, 1), (_, Y) => wet(t[0], Y)); fill(p, line, (_, Y) => wet(t[3], Y));
  // mirrored rocks keep their light on the left
  for (const [tone, f] of r.faces) fill(p, f.map(to), (_, Y) => wet(t[o.flip && f.every(([a]) => a > 0.2) ? 4 : o.flip && tone === 2 ? 3 : tone], Y));
  if (o.flip) fill(p, line.filter(([a]) => a > x - hw * 0.1).concat([[x + hw * 0.42, y], [x + hw * 0.5, y - h * 0.5]]).sort((a, b) => Math.atan2(a[1] - y + h * 0.4, a[0] - x - hw * 0.7) - Math.atan2(b[1] - y + h * 0.4, b[0] - x - hw * 0.7)), (X, Y) => { const c = p.at(X, Y); return c === wet(t[4], Y) ? 0 : wet(t[2], Y); });
  if (hw > 6) for (const c of r.cracks) for (const [X, Y] of curve(c.map(to))) { p.dot(X, Y, wet(t[1], Y)); if (hw > 16) p.dot(X + 1, Y, wet(t[4], Y)); }
  const top = curve(line.filter(([, b]) => b < y - h * (h > hw * 2.4 ? 0.8 : 0.5)).sort((a, b) => a[0] - b[0]), 0.7), n = top.length;
  top.forEach(([X, Y], i) => { const k = i / n; if (k < 0.55 && (hw < 12 || Math.floor(i / 5) % 5 !== 4)) p.dot(X, Y + 1, wet(t[5], Y)); });
  if (o.moss) { const m = T(o.moss); top.forEach(([X, Y], i) => { const k = i / n, d = k < 0.12 || k > 0.8 ? 0 : 1 + [1, 2, 4, 3, 2, 5, 3, 1, 2, 3][Math.floor(i / 3) % 10] * Math.min(1, hw / 22) * Math.sin(((k - 0.12) / 0.68) * 3.1416); for (let j = 0; j < d; j++) p.dot(X, Y + j, m[j < 1 ? 5 : j < 2 ? 4 : j > d - 1.2 ? 2 : 3]); }); }
}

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
];
/** Where the groups lie: across, how near, size, which one, mirrored. They leave a winding path of gravel open. */
const BED: [number, number, number, number, boolean][] = [
  [0.1, 0.05, 0.62, 2, false], [0.34, 0.09, 0.5, 0, true], [0.71, 0.04, 0.6, 1, false], [0.94, 0.1, 0.56, 2, true],
  [0.05, 0.3, 0.86, 1, true], [0.66, 0.27, 0.74, 0, false], [0.95, 0.4, 0.92, 2, false],
  [0.29, 0.5, 0.96, 0, false], [0.75, 0.66, 1.08, 1, true], [0.04, 0.78, 1.16, 2, true], [0.44, 0.92, 1.24, 1, false], [0.97, 0.97, 1.2, 0, true],
];
/** The bed of a clear, quick river. */
export function stoneFloor(p: Pix, w: number, h: number, bed: number, floor: (x: number) => number, col: string, sea: string): void {
  const H = h - bed, sand = mix(col, '#f0e0b8', 0.3), far = C(mix(sand, sea, 0.35)), a = C(mix(sand, sea, 0.12)), b = C(sand), c = C(mix(sand, '#50443c', 0.16)), d = C(mix(sand, '#50443c', 0.3)), hi = C(mix(sand, '#ffffff', 0.4)), lo = C(mix(sand, '#40343c', 0.42));
  for (let x = 0; x < w; x++) { const y0 = floor(x); for (let y = y0; y < h; y++) { const k = (y - y0) / H + (dither(x, y) - 0.5) * 0.05 + (noise(x * 0.025, 3) - 0.5) * 0.12; p.dot(x, y, y === y0 ? hi : k < 0.1 ? far : k < 0.3 ? a : k < 0.62 ? b : k < 0.88 ? c : d); } }
  const low = H < 62, bedded = low ? BED.filter((_, i) => [0, 2, 4, 6, 7, 10].includes(i)) : BED, n = Math.max(1, Math.round(w / (H * (low ? 4.6 : 2.5)))), W = w / n, S = Math.min(1.15, 0.45 + H / 150), cs = [col, mix(col, '#d8b088', 0.42), mix(col, '#50688c', 0.36)];
  // gravel gathers around the groups and thins out towards the path
  for (let q = 0; q < n; q++) for (const [gx, gk, gs] of bedded) for (let i = 0; i < 26; i++) { const an = i * 2.4, r = Math.sqrt((i + 3) / 26) * 34 * S * gs, x = (q + (q % 2 ? 1 - gx : gx)) * W + Math.cos(an) * r * 1.35, k = gk + (Math.sin(an) * r * 0.42) / H; if (k < 0.03 || k > 1 || x < 0 || x >= w) continue; const y = floor(Math.floor(x)) + k * H, L = k > 0.45 && i % 3 === 0 ? 3 : 2; p.rect(x, y, L, 1, hi); p.rect(x, y + 1, L, 1, lo); }
  for (const [gx, gk, gs, g, flip] of bedded) for (let q = 0; q < n; q++) for (const [dx, dy, s, k] of GROUPS[g]) {
    const m = q % 2 ? !flip : flip, r = (6 + gk * 6.5) * S * gs, x = (q + (q % 2 ? 1 - gx : gx)) * W + (m ? -dx : dx) * r, y = floor(Math.max(0, Math.min(w - 1, Math.round(x)))) + 3 + gk * (H - 2) + dy * r * 0.9;
    cobble(p, x, y + r * s * 0.3, r * s, r * s * 0.64, T(mix(cs[k], sea, Math.max(0, 0.3 - gk * 0.4))));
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
type Part = [RockKind, number, number, number, number, number, boolean?];
const put = (q: Place, x: number, W: number, H: number, parts: Part[], cols: string[], o: Stone, side = 1): void => { for (const [kind, dx, dy, hw, h, c, flip] of parts) { const X = x + dx * W * side; rock(q.p, kind, X, q.foot(Math.max(0, Math.min(q.w - 1, Math.round(X)))) + 3 - dy * H, hw * W, h * H + 3, cols[c % cols.length], { ...o, flip: side < 0 ? !flip : flip }); } };
const OUTCROP: Part[] = [
  ['tower', 0.74, 0, 0.17, 0.82, 1, true], ['tower', 0.98, 0, 0.2, 1.1, 0], ['block', 0.6, 0, 0.15, 0.6, 2], ['wedge', 0.8, 0, 0.18, 0.62, 0],
  ['block', 0.42, 0, 0.14, 0.4, 0, true], ['block', 0.97, 0, 0.17, 0.44, 2], ['slab', 0.62, 0, 0.16, 0.26, 1], ['round', 0.26, 0, 0.1, 0.2, 2], ['wedge', 0.82, -0.02, 0.12, 0.2, 1, true], ['slab', 0.44, -0.03, 0.1, 0.12, 0], ['round', 0.1, 0, 0.055, 0.08, 1], ['round', 0.95, -0.04, 0.09, 0.13, 0],
];
/** Rocks that climb to the surface at one side of the water. */
export function outcrop(q: Place, from: number, cols: string[], o: Stone = {}): void { put(q, from * q.w, (1.02 - from) * q.w, q.deep, OUTCROP, cols, o); }
const TRIO: Part[] = [['hero', 0, 0, 1, 1.08, 0], ['block', -1.12, 0, 0.56, 0.42, 1], ['wedge', 1.05, 0, 0.6, 0.36, 2, true], ['slab', -0.42, -0.02, 0.54, 0.17, 2], ['round', -1.82, 0, 0.3, 0.13, 0], ['round', 0.62, -0.03, 0.28, 0.1, 1]];
/** One great rock that breaks the surface, with others leaning in on both sides. */
export function trio(q: Place, x: number, size: number, cols: string[], o: Stone = {}, side = 1): void { put(q, x * q.w, size * (0.35 + q.k * 0.65), q.deep, TRIO, cols, o, side); }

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
