// The fish renderer. It builds a small 3D model from an ArtSpec (a lofted body
// plus flat fins), rasterises it at 4x, and then turns that into pixel art:
// each pixel takes the winning colour in its cell, a hard shade from that
// colour's ramp, a dark outline, and hand-placed-looking eyes, gills and teeth.
// No DOM in here, so the same code runs in the game and in the Node scripts.

import type { ArtSpec, Curve, Fin, Pattern } from './spec.ts';
import { mix, ramp, type RGB, type Ramp } from './color.ts';

export type View = 'front' | 'back' | 'icon' | 'side';
export interface Sprite { w: number; h: number; data: Uint8ClampedArray; }

const SS = 3;
type V3 = [number, number, number];

/** Smooth curve through the points (monotone cubic, so profiles never overshoot). */
export function curve(c: Curve): (u: number) => number {
  const n = c.length;
  if (n === 1) return () => c[0][1];
  const d: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((c[i + 1][1] - c[i][1]) / (c[i + 1][0] - c[i][0] || 1e-6));
  m.push(d[0]);
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  m.push(d[n - 2]);
  return (u) => {
    if (u <= c[0][0]) return c[0][1];
    if (u >= c[n - 1][0]) return c[n - 1][1];
    let i = 0;
    while (u > c[i + 1][0]) i++;
    const h = c[i + 1][0] - c[i][0], t = (u - c[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return c[i][1] * (2 * t3 - 3 * t2 + 1) + h * m[i] * (t3 - 2 * t2 + t) + c[i + 1][1] * (-2 * t3 + 3 * t2) + h * m[i + 1] * (t3 - t2);
  };
}

const hash = (x: number, y: number, s = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x: number, y: number, s: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy);
  const p = hash(xi, yi, s), q = hash(xi + 1, yi, s), r = hash(xi, yi + 1, s), t = hash(xi + 1, yi + 1, s);
  return (p + (q - p) * a) * (1 - b) + (r + (t - r) * a) * b;
}

/** The body's centre line: position, forward-to-back tangent and up normal at u. */
function spineOf(spec: ArtSpec): (u: number) => { p: [number, number]; t: [number, number]; n: [number, number] } {
  const pts = spec.spine;
  if (!pts) return (u) => ({ p: [u - 0.5, 0], t: [1, 0], n: [0, 1] });
  const dense: [number, number][] = [];
  const at = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 16; k++) {
      const t = k / 16, f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      dense.push([f(0), f(1)]);
    }
  }
  dense.push(at(pts.length - 1));
  const len = [0];
  for (let i = 1; i < dense.length; i++) len.push(len[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const L = len[len.length - 1];
  const xs = dense.map((p) => p[0]), ys = dense.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const pos = (u: number): [number, number] => {
    const w = Math.max(0, Math.min(1, u)) * L;
    let i = 1;
    while (i < len.length - 1 && len[i] < w) i++;
    const f = (w - len[i - 1]) / (len[i] - len[i - 1] || 1);
    return [(dense[i - 1][0] + (dense[i][0] - dense[i - 1][0]) * f - cx) / L, (dense[i - 1][1] + (dense[i][1] - dense[i - 1][1]) * f - cy) / L];
  };
  return (u) => {
    const a = pos(u - 0.02), b = pos(u + 0.02), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t: [number, number] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    return { p: pos(u), t, n: [-t[1], t[0]] };
  };
}

function skinColor(spec: ArtSpec, u: number, v: number, aspect: number): string {
  const [hi, lo] = spec.split ?? [0.45, -0.4];
  let c = v > hi ? spec.back : v < lo ? spec.belly : spec.side;
  for (const p of spec.pats ?? []) c = paint(p, u, v, aspect) ?? c;
  return c;
}
function paint(p: Pattern, u: number, v: number, aspect: number): string | null {
  switch (p.k) {
    case 'bars': {
      if (u < p.from || u > p.to || v < (p.v0 ?? -1) || v > (p.v1 ?? 1)) return null;
      const x = ((u - p.from + (p.lean ?? 0) * v * 0.1 + (p.wob ?? 0) * (noise(u * 9, v * 2 + 5, 3) - 0.5) * 0.2) / (p.to - p.from)) * p.n;
      const w = p.w * (1 - (p.taper ?? 0) * Math.max(0, -v));
      const f = x - Math.floor(x);
      return Math.abs(f - 0.5) < w / 2 && x >= 0 && x < p.n ? p.col : null;
    }
    case 'stripe': {
      if (u < (p.from ?? 0) || u > (p.to ?? 1)) return null;
      const c = p.v + (p.wob ?? 0) * (p.freq ? Math.sin(u * p.freq * 6.283) : (noise(u * 14, 1, 7) - 0.5) * 2);
      return Math.abs(v - c) < p.w / 2 ? p.col : null;
    }
    case 'spots': {
      if (u < (p.from ?? 0) || u > (p.to ?? 1) || v < (p.v0 ?? -1) || v > (p.v1 ?? 1)) return null;
      const x = u * p.n, y = v * aspect * p.n, xi = Math.floor(x), yi = Math.floor(y), s = p.seed ?? 1;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const cx = xi + i + 0.5 + (hash(xi + i, yi + j, s) - 0.5) * 0.7, cy = yi + j + 0.5 + (hash(xi + i, yi + j, s + 9) - 0.5) * 0.7;
        const d = Math.hypot(x - cx, y - cy);
        if (d < p.r) return p.ring && d > p.r * 0.55 ? p.ring : p.col;
      }
      return null;
    }
    case 'blotch': {
      if (u < (p.from ?? 0) || u > (p.to ?? 1) || v < (p.v0 ?? -1) || v > (p.v1 ?? 1)) return null;
      const s = p.seed ?? 1, x = u * p.scale, y = v * aspect * p.scale;
      return noise(x, y, s) * 0.65 + noise(x * 2.1, y * 2.1, s + 4) * 0.35 > 1 - p.cover ? p.col : null;
    }
    case 'scales': {
      if (u < (p.from ?? 0.25) || u > (p.to ?? 0.95) || v < (p.v0 ?? -0.8) || v > (p.v1 ?? 0.9)) return null;
      const y = v * aspect * p.n, row = Math.floor(y), x = u * p.n + (row & 1) * 0.5, fx = x - Math.floor(x), fy = y - row;
      return Math.hypot(fx - 0.5, (fy - 0.5) * 1.1) > 0.52 ? p.col : null;
    }
    case 'dot': {
      const d = Math.hypot((u - p.u) / p.r, (v - p.v) / (p.rv ?? p.r / aspect));
      return d < 1 ? p.col : p.ring && d < 1.45 ? p.ring : null;
    }
    case 'zone': {
      if (v < (p.v0 ?? -1) || v > (p.v1 ?? 1)) return null;
      const x = u - (p.lean ?? 0) * v * 0.1 + (p.wob ?? 0) * (noise(v * 3, 2, 11) - 0.5) * 0.2;
      return x > p.from && x < p.to ? p.col : null;
    }
  }
}

const LIGHT: V3 = (() => { const l: V3 = [-0.42, 0.8, 0.5], n = Math.hypot(...l); return [l[0] / n, l[1] / n, l[2] / n]; })();
const PART = { body: 1, jaw: 2, maw: 3, fin: 4, extra: 5, disc: 6 };

export interface RenderOpts {
  view: View;
  /** swim cycle position, 0..1 */
  phase?: number;
  /** extra jaw opening in degrees, for bite attacks */
  gape?: number;
  /** override the sprite length in pixels */
  px?: number;
  w?: number;
  h?: number;
}

const SIZES: Record<View, [number, number]> = { front: [120, 92], back: [136, 106], icon: [32, 24], side: [120, 84] };
const fits = new WeakMap<ArtSpec, Record<string, { s: number; cx: number; cy: number }>>();

export function renderFish(spec: ArtSpec, opts: RenderOpts): Sprite {
  const { view } = opts, phase = opts.phase ?? 0;
  const [W, H] = [opts.w ?? SIZES[view][0], opts.h ?? SIZES[view][1]];
  const BW = W * SS, BH = H * SS;
  const zb = new Float32Array(BW * BH).fill(-1e9), lb = new Float32Array(BW * BH);
  const cb = new Uint8Array(BW * BH), tb = new Int32Array(BW * BH).fill(-1), wa = new Float32Array(BW * BH), wb = new Float32Array(BW * BH);
  const cols: string[] = [''];
  const colId = new Map<string, number>();
  const idOf = (c: string) => { let i = colId.get(c); if (i === undefined) { i = cols.push(c) - 1; colId.set(c, i); } return i; };

  // --- camera ---
  const back = view === 'back';
  const yaw = ((view === 'icon' ? 12 : view === 'side' ? 6 : back ? 40 : 27) + (view === 'front' ? spec.yaw ?? 0 : view === 'back' ? (spec.yaw ?? 0) * 0.3 : 0)) * Math.PI / 180;
  const pitch = ((back ? 15 : view === 'front' ? 9 : 4) + (view === 'icon' ? (spec.pitch ?? 0) : (spec.pitch ?? 0))) * Math.PI / 180;
  const roll = (spec.roll ?? 0) * Math.PI / 180;
  const D = back ? 1.75 : view === 'front' ? 2.6 : 8;
  const cy_ = Math.cos(yaw), sy_ = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  const rot = ([x, y, z]: V3): V3 => {
    if (back) x = -x;
    const y1 = y * cr - z * sr, z1 = y * sr + z * cr; // roll about the body's axis
    const x2 = x * cy_ + z1 * sy_, z2 = -x * sy_ + z1 * cy_;
    return [x2, y1 * cp - z2 * sp, y1 * sp + z2 * cp];
  };

  // --- model ---
  const spine = spineOf(spec);
  const top = curve(spec.top), bot = curve(spec.bot), wid = curve(spec.wid);
  const amp = spec.swim?.amp ?? 0.035, waves = spec.swim?.waves ?? 0.8, yamp = spec.swim?.yamp ?? 0;
  const TAU = Math.PI * 2;
  const sway = (u: number) => amp * Math.sin(TAU * (phase - waves * u)) * (0.12 + Math.pow(Math.max(0, u), 1.6));
  const heave = (u: number) => yamp * Math.sin(TAU * (phase * 1 - waves * u)) * Math.min(1, 0.25 + u * 1.5);
  /** A point given along the body, up from the centre line and out to the side. */
  const place = (u: number, up: number, out: number, along = 0): V3 => {
    const s = spine(u), y = up + heave(u);
    return [s.p[0] + s.n[0] * y + s.t[0] * along, s.p[1] + s.n[1] * y + s.t[1] * along, out + sway(u)];
  };
  let hMax = 0;
  for (let i = 0; i <= 20; i++) hMax = Math.max(hMax, (top(i / 20) + bot(i / 20)) / 2);
  const aspect = hMax;
  const mu = spec.mouth.u, open = ((spec.mouth.open ?? 0) + (opts.gape ?? 0)) * Math.PI / 180;
  const cornerY = (v: number, u: number) => (v >= 0 ? v * top(u) : v * bot(u));
  const mCorner = cornerY(spec.mouth.v, mu);
  const mTip = spec.mouth.tip !== undefined ? cornerY(spec.mouth.tip, 0) : cornerY(spec.mouth.v, 0) * 0.6 + mCorner * 0.4;
  const mLine = (u: number) => mTip + (mCorner - mTip) * Math.min(1, u / mu);
  const hinge = place(mu, mCorner, 0);
  const hs = spine(mu);
  /** The lower jaw swings about the mouth corner. */
  const swing = (p: V3, a = open): V3 => {
    const dx = p[0] - hinge[0], dy = p[1] - hinge[1], c = Math.cos(a), s = Math.sin(a);
    return [hinge[0] + dx * c - dy * s, hinge[1] + dx * s + dy * c, p[2]];
  };
  void hs;

  // --- projection, fitted once per view so swim frames do not jitter ---
  const project = (p: V3): V3 => { const [x, y, z] = rot(p), k = D / (D - z); return [x * k, y * k, z]; };
  const fitKey = `${view}:${W}:${H}:${opts.px ?? 0}`;
  let fit = fits.get(spec)?.[fitKey];

  type Vert = { p: V3; u: number; v: number; s: number; t: number; n?: V3 };
  type Tri = { a: Vert; b: Vert; c: Vert; paint: (u: number, v: number, s: number, t: number) => string; part: number; flat?: number; det: number };
  const tris: Tri[] = [];
  let det = 0;

  /** Skin a grid of vertices (rows x cols) with triangles. */
  const grid = (rows: Vert[][], paintFn: Tri['paint'], part: number, flat?: number) => {
    det++;
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < rows[i].length - 1; j++) {
      const a = rows[i][j], b = rows[i + 1][j], c = rows[i + 1][j + 1], d = rows[i][j + 1];
      tris.push({ a, b, c, paint: paintFn, part, flat, det }, { a, b: c, c: d, paint: paintFn, part, flat, det });
    }
  };
  const smooth = (rows: Vert[][]) => { // vertex normals from neighbours
    for (let i = 0; i < rows.length; i++) for (let j = 0; j < rows[i].length; j++) {
      const a = rows[Math.max(0, i - 1)][j].p, b = rows[Math.min(rows.length - 1, i + 1)][j].p;
      const m = rows[i].length - 1, c = rows[i][j === 0 ? m - 1 : j - 1].p, d = rows[i][j === m ? 1 : j + 1].p;
      const e: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f: V3 = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
      const n: V3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const l = Math.hypot(...n) || 1;
      rows[i][j].n = [n[0] / l, n[1] / l, n[2] / l];
    }
  };

  const pw = 2 / (spec.sq ?? 2);
  const NU = 56, NA = 28;
  const maw = spec.mouth.in ?? '#8a2f3c';
  const loft = (u0: number, u1: number, yT: (u: number) => number, yB: (u: number) => number, ws: number, xf: (p: V3) => V3, part: number, cut: 0 | 1 | -1) => {
    const rows: Vert[][] = [];
    const n = Math.max(6, Math.round(NU * (u1 - u0)));
    for (let i = -1; i <= n + 1; i++) {
      const k = Math.max(0, Math.min(1, i / n)), u = u0 + (u1 - u0) * k, shut = i < 0 || i > n ? 0 : 1;
      const T = yT(u), B = yB(u), c = B < 0 && T > 0 ? 0 : cut === -1 ? T - (T - B) * 0.35 : (T + B) / 2;
      const row: Vert[] = [];
      for (let j = 0; j <= NA; j++) {
        const a = (j / NA) * TAU, ca = Math.cos(a), sa = Math.sin(a);
        const z = Math.sign(ca) * Math.pow(Math.abs(ca), pw) * wid(u) * ws * shut;
        const y = c + Math.sign(sa) * Math.pow(Math.abs(sa), pw) * (sa > 0 ? T - c : c - B) * shut;
        const v = y >= 0 ? y / (top(u) || 1e-6) : y / (bot(u) || 1e-6);
        row.push({ p: xf(place(u, y, z)), u, v: Math.max(-1, Math.min(1, v)), s: sa, t: ca });
      }
      rows.push(row);
    }
    smooth(rows);
    grid(rows, (u, v, s) => {
      if (cut && u < mu - 0.004 && s * cut < -0.55) return maw;
      if (spec.mouth.lip && cut && u < mu && s * cut < 0.05) return spec.mouth.lip;
      return skinColor(spec, u, v, aspect);
    }, part);
  };
  const same = (p: V3) => p;
  loft(0, 1, top, (u) => (u < mu ? Math.min(mLine(u), top(u) - 0.004) : -bot(u)), 1, same, PART.body, 1);
  loft(0, mu * 1.12, (u) => Math.max(-bot(u) + 0.004, Math.min(mLine(u), top(u))), (u) => -bot(u), 0.97, swing, PART.jaw, -1);
  if (open > 0.02) { // the dark inside of an open mouth
    const f = 0.25, A = place(mu, mCorner, 0), B = place(mu * f, mLine(mu * f), 0), C = swing(B);
    const mk = (p: V3): Vert => ({ p, u: 0, v: 0, s: 0, t: 0, n: [0, 0, 1] });
    const dark = mix(maw, '#1a0a18', 0.55);
    for (const z of [-0.5, 0.5]) {
      const o = wid(mu * 0.6) * z * 1.1;
      const q = (p: V3): V3 => [p[0], p[1], p[2] + o];
      tris.push({ a: mk(q(A)), b: mk(q(B)), c: mk(q(C)), paint: () => dark, part: PART.maw, flat: 0.45, det: ++det });
    }
  }

  // --- fins ---
  const surf = (u: number, v: number, side: number): V3 => {
    const y = cornerY(v, u), s = Math.pow(Math.min(1, Math.abs(v)), 1 / pw), z = wid(u) * Math.pow(Math.sqrt(Math.max(0, 1 - s * s)), pw);
    return place(u, y, z * side);
  };
  const addFin = (f: Fin, fi: number) => {
    const h = curve(f.h), NT = f.spikes ? Math.max(24, f.spikes * 4) : Math.max(f.disc ? 30 : 22, (f.rays ?? 0) * 4), NS = f.disc ? 10 : 5;
    const scallop = f.rays && !f.spikes && f.rays > 3 ? (f.at === 'tail' ? 0.05 : 0.09) : 0;
    const saw = (t: number) => {
      if (!f.spikes) return scallop ? 1 - scallop * (1 - Math.abs(Math.sin(Math.PI * t * f.rays!)) ** 0.5) : 1;
      const x = t * f.spikes - Math.floor(t * f.spikes);
      return 1 - (f.notch ?? 0.4) * (x < 0.25 ? 1 - x / 0.25 : (x - 0.25) / 0.75);
    };
    const flutter = Math.sin(TAU * (phase + fi * 0.21));
    let hm = 0;
    for (const [, y] of f.h) hm = Math.max(hm, y);
    const paintFin: Tri['paint'] = (u, v, s, t) => {
      void u; void v;
      if (f.edge && s > 1 - (f.edgeW ?? 0.25)) return f.edge;
      if (f.spots) {
        const y = s * Math.max(2, f.spots.n * 0.6), row = Math.floor(y);
        if (f.disc) { // on a ray they lie loosely, not in lines
          const X = t * f.spots.n + (row % 2) * 0.5, xi = Math.floor(X); return Math.hypot(X - xi - 0.5 - (hash(xi, row, 3) - 0.5) * 0.36, y - row - 0.5 - (hash(xi, row, 8) - 0.5) * 0.36) < f.spots.r * (0.78 + hash(xi, row, 5) * 0.4) ? f.spots.col : f.col;
        }
        const x = t * f.spots.n;
        if (Math.hypot(x - Math.floor(x) - 0.5, y - Math.floor(y) - 0.5) < f.spots.r) return f.spots.col;
      }
      if (f.bars && Math.floor(s * f.bars.n * 2 + 0.3) % 2) return f.bars.col;
      if (f.mott && noise(t * f.mott.scale + 3, s * f.mott.scale * 0.8, fi + 5) > 1 - f.mott.cover) return f.mott.col;
      return f.col;
    };
    /** One point of a side fin at a moment of the swim cycle. */
    const sidePoint = (t: number, s: number, H: number, side: number, ph: number): V3 => {
      const u = f.u![0] + (f.u![1] - f.u![0]) * t, r = surf(u, f.v ?? -0.2, side), sr2 = spine(u);
      const out = Math.max(0, Math.min(1, (f.out ?? 0.35) + flutter * (f.flap ? 0 : 0.06)));
      const lift = (f.lift ?? -0.15) + (f.flap ?? 0) * Math.sin(TAU * ph - s * 1.2) * (0.3 + s);
      let d: V3 = [(1 - out) * sr2.t[0] + lift * sr2.n[0], (1 - out) * sr2.t[1] + lift * sr2.n[1], out * side];
      const l = Math.hypot(...d);
      d = [d[0] / l, d[1] / l, d[2] / l];
      const spread = (0.5 - t) * (f.fan ?? 0.6) * hm * s, L = H * s, sw = (f.sweep ?? 0) * L;
      const p: V3 = [r[0] + d[0] * L + sr2.n[0] * spread + sr2.t[0] * sw, r[1] + d[1] * L + sr2.n[1] * spread + sr2.t[1] * sw, r[2] + d[2] * L];
      if (f.disc) { // thick by the body, thin and a little wavy at the rim, where the swimming shows
        const y = f.disc * (Math.sin(Math.min(1, s * 1.15 + 0.12) * 2.6) - 0.31) * hm + 0.035 * Math.sin(TAU * (ph - t * 1.3)) * s * s * (0.4 + t);
        p[0] += sr2.n[0] * y; p[1] += sr2.n[1] * y;
      }
      return p;
    };
    const build = (side: number) => {
      if (f.flap && !fit) for (const ph of [0, 0.2, 0.4, 0.6, 0.8]) for (let i = 0; i <= 10; i++) reach.push(sidePoint(i / 10, 1, h(i / 10), side, ph)); // the picture has to hold the whole beat of the wings
      const rows: Vert[][] = [];
      for (let i = 0; i <= NT; i++) {
        const t = i / NT, H = h(t) * saw(t), row: Vert[] = [];
        for (let j = 0; j <= NS; j++) {
          const s = j / NS;
          let p: V3;
          if (f.at === 'tail') {
            const y0 = -bot(1) * 0.95 + (top(1) + bot(1)) * 0.95 * t, y1 = (t - 0.5) * (f.span ?? 0.4) + (f.lift ?? 0);
            const e = 1 - Math.pow(1 - s, 1.5);
            p = place(0.985, y0 + (y1 - y0) * e, amp * 1.1 * Math.sin(TAU * (phase - waves * (1 + s * 0.35))) * s, H * s);
          } else if (f.at === 'side') {
            p = sidePoint(t, s, H, side, phase);
          } else {
            const u = f.u![0] + (f.u![1] - f.u![0]) * t, sg = f.at === 'top' ? 1 : -1;
            const root = (f.at === 'top' ? top(u) : bot(u)) * 0.9;
            const wave = 0.012 * Math.sin(TAU * (phase - t * 1.1)) * s;
            p = place(u, sg * (root + H * s), wave, H * s * (f.sweep ?? 0.3));
          }
          row.push({ p, u: 0, v: 0, s, t });
        }
        rows.push(row);
      }
      if (f.disc) {
        for (let i = 0; i <= NT; i++) for (let j = 0; j <= NS; j++) {
          const a = rows[Math.max(0, i - 1)][j].p, b = rows[Math.min(NT, i + 1)][j].p, c = rows[i][Math.max(0, j - 1)].p, d = rows[i][Math.min(NS, j + 1)].p;
          const e: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q: V3 = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], n: V3 = [e[1] * q[2] - e[2] * q[1], e[2] * q[0] - e[0] * q[2], e[0] * q[1] - e[1] * q[0]], l = (Math.hypot(...n) || 1) * (n[1] < 0 ? -1 : 1);
          rows[i][j].n = [n[0] / l, n[1] / l, n[2] / l];
        }
        grid(rows, paintFin, PART.disc); return;
      }
      grid(rows, paintFin, PART.fin, 1);
      if (f.rays) rayFins.push({ det, rays: f.rays });
    };
    if (f.at === 'side') { build(1); if (!f.one) build(-1); } else build(0);
  };
  const rayFins: { det: number; rays: number }[] = [], reach: V3[] = [];
  spec.fins.forEach(addFin);

  // --- extras that are solid shapes ---
  const ball = (c: V3, r: number, col: string | null, u = 0.5, v = 0) => {
    const rows: Vert[][] = [];
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI - Math.PI / 2, row: Vert[] = [];
      for (let j = 0; j <= 14; j++) {
        const b = (j / 14) * TAU, n: V3 = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
        row.push({ p: [c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r], u, v, s: 0, t: 0, n });
      }
      rows.push(row);
    }
    grid(rows, () => col ?? skinColor(spec, u, v, aspect), PART.body);
  };
  const flatShape = (pts: V3[], col: string, light = 1, part = PART.extra) => {
    det++;
    const mk = (p: V3): Vert => ({ p, u: 0, v: 0, s: 0.5, t: 0.5 });
    for (let i = 1; i < pts.length - 1; i++) tris.push({ a: mk(pts[0]), b: mk(pts[i]), c: mk(pts[i + 1]), paint: () => col, part, flat: light, det });
  };
  const lines: { pts: V3[]; col: string; shade: number; test: boolean }[] = [];
  const lures: { p: V3; r: number; col: string }[] = [];
  for (const e of spec.extras ?? []) {
    if (e.k === 'lump') ball(place(e.u, cornerY(e.v, e.u), 0), e.r, e.col ?? null, e.u, e.v);
    else if (e.k === 'bill') {
      const y = cornerY(e.v ?? 0.1, 0.02), rows: Vert[][] = [];
      for (let i = 0; i <= 10; i++) {
        const k = i / 10, r = e.h * (1 - k * 0.92), rz = e.w ? e.w * (1 - k ** 4 * 0.8) * (1 - k * 0.35) : r, row: Vert[] = [];
        for (let j = 0; j <= 8; j++) {
          const a = (j / 8) * TAU;
          // a flat saw is turned a little toward us, or it would be seen edge-on
          const dy = Math.sin(a) * r, dz = Math.cos(a) * rz, c = e.w ? Math.cos(0.9) : 1, q = e.w ? Math.sin(0.9) : 0;
          row.push({ p: place(0.03, y + dy * c - dz * q - (e.drop ?? 0) * k * k, dz * c + dy * q, -e.len * k), u: 0, v: 0, s: k, t: 0 });
        }
        rows.push(row);
      }
      smooth(rows);
      grid(rows, () => e.col, PART.extra);
      for (let i = 0; i < (e.teeth ?? 0); i++) for (const side of [1, -1]) {
        const k = 0.12 + 0.86 * (i / (e.teeth! - 1)), z = (e.w ?? e.h) * (1 - k ** 4 * 0.8) * (1 - k * 0.35), w = e.len * 0.018;
        const at = (d: number, x: number) => place(0.03, y - side * d * Math.sin(0.9), side * d * Math.cos(0.9), -e.len * k + x);
        flatShape([at(z * 0.8, w), at(z + e.len * 0.085, -w), at(z * 0.8, -w)], '#f4f0e0', 1.1);
      }
    } else if (e.k === 'hammer') {
      const rows: Vert[][] = [], y = cornerY(0.15, e.u);
      for (let i = -12; i <= 12; i++) {
        const k = i / 12, ta = Math.sqrt(1 - Math.min(0.97, Math.abs(k) ** (e.round ? 2.2 : 5))), row: Vert[] = [];
        for (let j = 0; j <= 12; j++) {
          const a = (j / 12) * TAU;
          row.push({ p: place(e.u, y + Math.sin(a) * e.h * ta, k * e.w, Math.cos(a) * e.len * ta + (e.round ? k * k * 0.7 : Math.abs(k) * 0.45) * e.len), u: 0.05, v: Math.sin(a), s: 0, t: 0 });
        }
        rows.push(row);
      }
      smooth(rows);
      grid(rows, (_, v) => (v < -0.25 ? spec.belly : e.col), PART.extra);
    } else if (e.k === 'leaf') {
      for (const side of e.z ? [1, -1] : [0]) {
        const o = place(e.u, cornerY(e.v, e.u) * 0.9, side * (e.z ?? 0)), s = spine(e.u), a = (e.ang * Math.PI) / 180 + 0.12 * Math.sin(TAU * (phase + e.u * 2));
        const dx = s.t[0] * -Math.cos(a) + s.n[0] * Math.sin(a), dy = s.t[1] * -Math.cos(a) + s.n[1] * Math.sin(a), nx = -dy, ny = dx;
        const at = (k: number, w: number): V3 => [o[0] + dx * e.len * k + nx * w * e.w, o[1] + dy * e.len * k + ny * w * e.w, o[2] + side * k * e.len * 0.5];
        flatShape([at(0, 0.12), at(0.45, 0.35), at(0.7, 1), at(1, 0.35), at(0.88, 0), at(1.02, -0.6), at(0.65, -0.9), at(0.4, -0.3), at(0, -0.12)], e.col);
      }
    } else if (e.k === 'spines') {
      for (let i = 0; i < e.n; i++) {
        const k = (i + 0.5) / e.n, u = (e.from ?? 0.15) + ((e.to ?? 0.9) - (e.from ?? 0.15)) * k, a = i * 2.39996;
        const y = Math.sin(a), z = Math.cos(a), h0 = y > 0 ? top(u) : bot(u);
        const p = place(u, y * h0 * 0.93, z * wid(u) * 0.93), s = spine(u);
        const d: V3 = [s.t[0] * 0.55 + s.n[0] * y, s.t[1] * 0.55 + s.n[1] * y, z], w = e.len * 0.17;
        flatShape([[p[0] - w, p[1], p[2]], [p[0] + d[0] * e.len, p[1] + d[1] * e.len, p[2] + d[2] * e.len], [p[0] + w, p[1], p[2]], [p[0], p[1] - w, p[2]]], e.col, 1.15);
      }
    } else if (e.k === 'horns') {
      for (const side of [1, -1]) {
        const z = wid(0.04) * 0.8 * side, w = e.w;
        flatShape([place(0.05, w, z), place(0, w * 1.1, z * 1.15, -e.len * 0.6), place(0, -w * 0.4, z * 0.95, -e.len), place(0, -w * 1.2, z * 0.9, -e.len * 0.75), place(0.05, -w, z)], e.col, 0.9);
      }
    } else if (e.k === 'sucker') { // a disc that faces forward, a little toward us
      const o = place(0, 0, 0), t0 = spine(0).t, ring = (r: number, z: number, n = 14): V3[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, y = Math.sin(a) * r, w = Math.cos(a) * r; return [o[0] - t0[0] * z + w * 0.62 - y * 0.2, o[1] - t0[1] * z + y * 0.95, o[2] + w * 0.75 + z]; });
      flatShape(ring(e.r, 0), e.col, 1.5); flatShape(ring(e.r * 0.78, 0.012), e.in, 1.2); const T = ring(e.r * 0.6, 0.02, 9);
      for (const p of T) { const w = e.r * 0.13; flatShape([[p[0] - w, p[1] - w, p[2]], [p[0] + w, p[1] - w, p[2]], [p[0] + w, p[1] + w, p[2]], [p[0] - w, p[1] + w, p[2]]], e.tooth, 1.7); }
      flatShape(ring(e.r * 0.3, 0.02), '#2c1018', 0.8);
    } else if (e.k === 'whisker') {
      for (const side of e.both === false ? [1] : [1, -1]) {
        const o = surf(e.u, e.v, side), pts: V3[] = [];
        for (let i = 0; i <= 10; i++) {
          // out in the way it points, then bent back by the water
          const k = i / 10, c = (e.curl ?? 0.3) * Math.sin(k * 3 + TAU * phase) * 0.06 * k, l = Math.hypot(e.dx, e.dy), b = l > 0.06 && !spec.spine ? k * k * l : 0;
          pts.push([o[0] + e.dx * k + b * (e.dx > 0.06 ? 0.2 : e.dx < -0.045 ? 0.22 : e.dy > 0 ? 0.3 : 0.7), o[1] + e.dy * (k - (b ? 0.28 * k * k : 0)) + c, o[2] + (e.dz ?? 0.1) * side * k]);
        }
        lines.push({ pts, col: e.col ?? spec.back, shade: 1, test: true });
      }
    } else if (e.k === 'lure') {
      const o = place(e.u, top(e.u) * 0.95, 0), pts: V3[] = [];
      for (let i = 0; i <= 14; i++) {
        const k = i / 14, b = Math.sin(TAU * phase) * 0.015 * k;
        pts.push([o[0] + e.dx * k, o[1] + e.dy * Math.sin(k * 2.1) / Math.sin(2.1) * 1 + b + (k > 0.7 ? -(k - 0.7) * 0.1 : 0), 0]);
      }
      lines.push({ pts, col: spec.back, shade: 2, test: false });
      lures.push({ p: pts[14], r: e.r, col: e.col });
    }
  }

  // --- fit to the canvas ---
  if (!fit) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
    for (const t of tris) for (const q of [t.a, t.b, t.c]) {
      const [x, y] = project(q.p);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      if (t.part === PART.body) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
    }
    for (const p of reach) { const [x, y] = project(p); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (const l of lines) if (!l.test) for (const p of l.pts) { const [x, y] = project(p); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const px = opts.px ?? (view === 'icon' ? 28 : view === 'back' ? spec.px * 1.38 : spec.px * 1.16), m = view === 'icon' ? 1 : 3;
    const want = px / Math.max(x1 - x0, (y1 - y0) * 1.05);
    const s = Math.min(want, (W - m * 2) / (x1 - x0), (H - m * 2) / (y1 - y0));
    fit = { s, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
    const all = fits.get(spec) ?? {};
    all[fitKey] = fit;
    fits.set(spec, all);
    void bx0; void bx1; void by0; void by1;
  }
  const { s: S, cx: CX, cy: CY } = fit;
  const toPx = (p: V3): V3 => { const [x, y, z] = project(p); return [W / 2 + (x - CX) * S, H / 2 - (y - CY) * S, z]; };

  // --- rasterise ---
  const rayOf = new Map(rayFins.map((r) => [r.det, r.rays]));
  for (let ti = 0; ti < tris.length; ti++) {
    const t = tris[ti], A = toPx(t.a.p), B = toPx(t.b.p), C = toPx(t.c.p);
    const ax = A[0] * SS, ay = A[1] * SS, bx = B[0] * SS, by = B[1] * SS, cx = C[0] * SS, cy = C[1] * SS;
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(area) < 1e-6) continue;
    const xa = Math.max(0, Math.floor(Math.min(ax, bx, cx))), xb = Math.min(BW - 1, Math.ceil(Math.max(ax, bx, cx)));
    const ya = Math.max(0, Math.floor(Math.min(ay, by, cy))), yb = Math.min(BH - 1, Math.ceil(Math.max(ay, by, cy)));
    const lit = (v: Vert) => {
      let n = rot(v.n!);
      if (back) n = [n[0], n[1], n[2]];
      if (n[2] < 0) n = [-n[0], -n[1], -n[2]];
      return n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2] + 0.12 + 0.5 * Math.max(0, -n[1]); // plus light bounced off the sea floor
    };
    const la = t.flat !== undefined ? 0 : lit(t.a), lbb = t.flat !== undefined ? 0 : lit(t.b), lc = t.flat !== undefined ? 0 : lit(t.c);
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      const px = x + 0.5, py = y + 0.5;
      const w0 = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area, w1 = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area, w2 = 1 - w0 - w1;
      if (w0 < -0.001 || w1 < -0.001 || w2 < -0.001) continue;
      const z = A[2] * w0 + B[2] * w1 + C[2] * w2, i = y * BW + x;
      if (z <= zb[i]) continue;
      zb[i] = z; tb[i] = ti; wa[i] = w0; wb[i] = w1;
      if (t.flat === undefined) lb[i] = la * w0 + lbb * w1 + lc * w2;
    }
  }
  // colour only what ended up visible
  const skin = spec.skin ?? ((spec.gill?.n ?? 1) > 1 ? 'smooth' : 'scaly'), gu = spec.gill?.u ?? mu + 0.12, bright = spec.shine ?? 0.3;
  const cell = S / ((view === 'back' ? 4.6 : 4) * (spec.scale ?? 1)); // scales along the body
  /** How the skin catches the light at one spot: scales, the gill cover, the cheek. */
  const relief = (u: number, v: number): number => {
    if (view === 'icon') return 0;
    if (u < gu) { // the head is one hard plate with a rounded cheek
      const k = (gu - u) / Math.max(0.05, gu - mu * 0.6);
      return (k < 0.45 ? 0.13 * (1 - k / 0.45) : 0) - (v < -0.1 && k > 0.45 ? 0.07 : 0);
    }
    if (skin === 'smooth') return 0;
    const y = v * aspect * cell, row = Math.floor(y), x = u * cell + (row & 1) * 0.5, fx = x - Math.floor(x), fy = (y - row) * 2 - 1;
    const rim = fx - (0.94 - 0.42 * fy * fy); // each scale ends in a curve toward the tail
    const fade = Math.min(1, (u - gu) * 12, (1.02 - u) * 7) * (v < -0.55 ? 0.35 : 1);
    if (skin === 'plated') return (rim > -0.18 ? -0.34 : 0.1) * fade;
    return (rim > -0.16 ? -0.2 : fx < 0.45 ? 0.1 + bright * 0.12 : 0.02) * fade;
  };
  for (let i = 0; i < tb.length; i++) {
    if (tb[i] < 0) continue;
    const t = tris[tb[i]], w0 = wa[i], w1 = wb[i], w2 = 1 - w0 - w1;
    const u = t.a.u * w0 + t.b.u * w1 + t.c.u * w2, v = t.a.v * w0 + t.b.v * w1 + t.c.v * w2;
    const s = t.a.s * w0 + t.b.s * w1 + t.c.s * w2, tt = t.a.t * w0 + t.b.t * w1 + t.c.t * w2;
    const skinCol = t.paint(u, v, s, tt);
    cb[i] = idOf(skinCol);
    if (t.part === PART.body || t.part === PART.jaw) { if (skinCol !== maw) lb[i] += relief(u, v); }
    if (t.part === PART.disc) { // the front rim catches the light, the muscles run outward in fine lines, and the back edge is thin and dark
      const f = tt * 11 - Math.floor(tt * 11); lb[i] += -0.24 + (tt < 0.16 ? 0.16 : 0) - (tt > 0.72 ? (tt - 0.72) * 0.7 : 0) - (f < 0.2 && s > 0.3 && s < 0.85 ? 0.13 : 0); if (tt < 0.45) lb[i] = Math.max(lb[i], 0.34);
    }
    if (t.flat !== undefined) {
      if (t.part === PART.fin) { // dark at the root, thin and bright toward the tip, with a lit side to every ray
        lb[i] = 0.52 + 0.42 * s * s - (s < 0.2 ? 0.34 * (1 - s / 0.2) : 0);
        const rays = rayOf.get(t.det);
        if (rays) { const f = tt * rays - Math.floor(tt * rays); if (f < 0.3) lb[i] -= 0.4 - s * 0.12; else if (f > 0.62 && s > 0.3) lb[i] += 0.2; }
      } else lb[i] = 0.55 * t.flat;
    }
  }

  // --- resolve to pixels ---
  const N = W * H;
  const pc = new Uint8Array(N), ps = new Int8Array(N), pz = new Float32Array(N).fill(-1e9), pp = new Uint8Array(N), pd = new Uint8Array(N);
  const cnt = new Uint8Array(256);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let n = 0, best = 0, bi = 0;
    const seen: number[] = [];
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
      const c = cb[(y * SS + j) * BW + x * SS + i];
      if (!c) continue;
      n++;
      if (!cnt[c]) seen.push(c);
      if (++cnt[c] > best) { best = cnt[c]; bi = c; }
    }
    for (const c of seen) cnt[c] = 0;
    if (n < 4) continue;
    let l = 0, z = -1e9, k = 0, part = 0, d = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
      const q = (y * SS + j) * BW + x * SS + i;
      if (cb[q] !== bi) continue;
      l += lb[q]; k++;
      if (zb[q] > z) { z = zb[q]; part = tris[tb[q]].part; d = tris[tb[q]].det & 255; }
    }
    l /= k;
    const o = y * W + x, shine = spec.shine ?? 0.3;
    pc[o] = bi; pz[o] = z; pp[o] = part; pd[o] = d;
    ps[o] = l < 0.14 ? 1 : l < 0.44 ? 2 : l < 0.86 ? 3 : l < 1.05 - shine * 0.05 ? 4 : shine > 0.15 ? 5 : 4;
  }
  // drop specks: bits of a thin fin that lost touch with the fish
  const mark = new Uint8Array(N), blobs: number[][] = [];
  for (let o = 0; o < N; o++) {
    if (!pc[o] || mark[o]) continue;
    const blob = [o];
    mark[o] = 1;
    for (let i = 0; i < blob.length; i++) {
      const x = blob[i] % W, y = (blob[i] / W) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy, q = Y * W + X;
        if (X >= 0 && Y >= 0 && X < W && Y < H && pc[q] && !mark[q]) { mark[q] = 1; blob.push(q); }
      }
    }
    blobs.push(blob);
  }
  const main = Math.max(0, ...blobs.map((b) => b.length)); // a very small fish is a speck itself
  for (const b of blobs) if (b.length < Math.min(24, main)) for (const q of b) pc[q] = 0;
  // a line where one part passes in front of another
  const sh = new Int8Array(ps);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const o = y * W + x;
    if (!pc[o]) continue;
    for (const q of [o - 1, o + 1, o - W, o + W]) {
      if (!pc[q] || pd[q] === pd[o] || pp[q] === PART.disc || pp[o] === PART.disc) continue;
      if (pz[q] - pz[o] > 0.035 || (pz[q] > pz[o] && pp[q] === PART.fin && pp[o] !== PART.fin)) { sh[o] = Math.max(0, Math.min(sh[o] - 1, 1)); break; }
    }
  }

  const out = new Uint8ClampedArray(N * 4);
  const ramps: Ramp[] = cols.map((c) => (c ? ramp(c) : []));
  const put = (x: number, y: number, c: RGB) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const o = (y * W + x) * 4;
    out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255;
  };
  for (let o = 0; o < N; o++) if (pc[o]) put(o % W, (o / W) | 0, ramps[pc[o]][sh[o]]);

  // --- hand-placed details, tested against the resolved depth ---
  const seenAt = (p: V3, slack = 0.05) => {
    const x = Math.floor(p[0]), y = Math.floor(p[1]);
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    const o = y * W + x;
    return !pc[o] || p[2] > pz[o] - slack;
  };
  const strokes = (pts: V3[], c: RGB | null, darken: number, test: boolean) => {
    let last: V3 | null = null;
    for (const q of pts) {
      const p = toPx(q);
      if (last) {
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(p[0] - last[0]), Math.abs(p[1] - last[1])) * 1.5));
        for (let i = 0; i <= n; i++) {
          const k = i / n, r: V3 = [last[0] + (p[0] - last[0]) * k, last[1] + (p[1] - last[1]) * k, last[2] + (p[2] - last[2]) * k];
          if (test && !seenAt(r)) continue;
          const x = Math.floor(r[0]), y = Math.floor(r[1]), o = y * W + x;
          if (c) put(x, y, c);
          else if (pc[o] && x >= 0 && x < W) put(x, y, ramps[pc[o]][Math.max(0, Math.min(5, sh[o] - darken))]);
        }
      }
      last = p;
    }
  };

  // outline: a pixel of the darkest shade all round, a step lighter where the light falls
  const outline: [number, RGB][] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x;
    if (pc[o]) continue;
    const nb = [y < H - 1 ? o + W : -1, x < W - 1 ? o + 1 : -1, x > 0 ? o - 1 : -1, y > 0 ? o - W : -1];
    const i = nb.findIndex((q) => q >= 0 && pc[q]);
    if (i < 0) continue;
    const r = ramps[pc[nb[i]]], lit = i === 0 && !(x > 0 && pc[o - 1] && x < W - 1 && pc[o + 1]) && view !== 'icon';
    outline.push([o, lit ? [(r[0][0] * 3 + r[1][0] * 2) / 5, (r[0][1] * 3 + r[1][1] * 2) / 5, (r[0][2] * 3 + r[1][2] * 2) / 5] : r[0]]);
  }
  for (const [o, c] of outline) put(o % W, (o / W) | 0, c);
  for (const l of lines) strokes(l.pts, ramp(l.col)[l.shade], 0, l.test);

  const near = [1];
  for (const side of near) {
    // gills
    const g = spec.gill;
    if (g && view !== 'icon') for (let i = 0; i < (g.n ?? 1); i++) {
      const pts: V3[] = [], gh = g.h ?? 0.6;
      for (let k = 0; k <= 12; k++) { const v = gh - (k / 12) * gh * 1.9; pts.push(surf(g.u + i * 0.028 + (g.n && g.n > 1 ? 0 : 0.035 * Math.cos((v / gh) * 1.4)), v, side)); }
      strokes(pts, null, 2, true);
      if ((g.n ?? 1) === 1) strokes(pts.slice(2, -3).map((p) => [p[0] - 1.35 / S, p[1], p[2]]), null, -1, true);
    }
    // the lateral line: a row of pores along the flank
    if (g && skin === 'scaly' && spec.line !== false && view !== 'icon' && !spec.spine) {
      const pts: V3[] = [], from = g.u + 0.05;
      for (let k = 0; k <= 26; k++) { const u = from + (0.96 - from) * (k / 26); pts.push(surf(u, 0.24 - 0.2 * Math.sin((k / 26) * 1.6), side)); }
      for (let k = 0; k < 26; k += 2) strokes(pts.slice(k, k + 2), null, 1, true);
    }
    // mouth line
    if (view !== 'icon' && open < 0.1) {
      const pts: V3[] = [];
      for (let k = 0; k <= 8; k++) { const u = (mu * k) / 8; pts.push(place(u, mLine(u), wid(u) * 0.98 * side)); }
      strokes(pts, null, 3, true);
    }
    // teeth
    const nt = spec.mouth.teeth ?? 0;
    if (nt && view !== 'icon' && open > 0.05) for (let i = 0; i < nt; i++) {
      const u = mu * (0.04 + (0.82 * i) / nt), len = (spec.mouth.tooth ?? 0.03) * (i % 2 ? 0.7 : 1);
      const up = place(u, mLine(u), wid(u) * 0.8 * side), lo = swing(place(u + mu * 0.06, mLine(u), wid(u) * 0.8 * side));
      strokes([up, [up[0], up[1] - len, up[2]]], [248, 248, 232], 0, false);
      strokes([lo, [lo[0], lo[1] + len, lo[2]]], [232, 232, 216], 0, false);
    }
    if (spec.mouth.fangs && view !== 'icon') for (const k of [0.62, 0.16]) { // the near one and the far one, each two pixels wide at the root
      const o = swing(place(mu * k, mLine(mu * k), wid(mu * k) * 0.9 * side)), len = spec.mouth.fangs, P = 1 / S;
      for (const x of [-1, 2]) strokes([[o[0] + x * P, o[1] - P, o[2]], [o[0] + (x < 0 ? 0 : 1) * P, o[1] + len * 0.85, o[2]]], null, 2, false); // an edge, or white would be lost on silver
      strokes([[o[0] + P, o[1] - P, o[2]], [o[0] + P, o[1] + len * 0.55, o[2]]], [214, 218, 206], 0, false); strokes([[o[0], o[1] - P, o[2]], [o[0], o[1] + len, o[2]]], [255, 255, 248], 0, false);
    }
  }

  // eyes
  const drawEye = (side: number) => {
    const e = spec.eye, c3 = surf(e.u, e.v, side), c = toPx(c3);
    if (!seenAt(c, 0.09)) return;
    const q = toPx(surf(e.u + 0.01, e.v, side)), face = Math.min(1, Math.max(0.55, Math.abs(q[0] - c[0]) / (0.01 * S) + 0.12));
    const R = Math.max(view === 'icon' ? 1.2 : 1.6, e.r * 1.25 * S * (D / (D - c[2]))), rx = Math.max(1, R * face), ry = R;
    const ex = Math.round(c[0] * 2) / 2, ey = Math.round(c[1] * 2) / 2;
    const iris = ramp(e.iris), dark: RGB = [16, 16, 24], ring = ramp(e.ring ?? spec.back)[1];
    for (let y = Math.floor(ey - ry - 1); y <= ey + ry + 1; y++) for (let x = Math.floor(ex - rx - 1); x <= ex + rx + 1; x++) {
      const dx = x + 0.5 - ex, dy = y + 0.5 - ey, d = Math.hypot(dx / rx, dy / ry);
      if (d > 1.02) { if (R > 2.4 && Math.hypot(dx / (rx + 0.8), dy / (ry + 0.8)) <= 1) put(x, y, ring); continue; }
      const pup = e.slit ? Math.hypot(dx / (rx * 0.3), dy / (ry * 0.85)) : d / (R < 2 ? 0.8 : 0.58);
      put(x, y, pup <= 1 ? dark : dy < -ry * 0.25 ? iris[2] : dy > ry * 0.3 ? iris[4] : iris[3]);
    }
    if (e.mood && R > 1.9) { // an eyelid: slanted for hunters, flat for sleepy fish
      const dir = back ? -1 : 1, lid = ramp(skinColor(spec, e.u, e.v, aspect));
      for (let x = Math.floor(ex - rx - 0.5); x <= ex + rx; x++) {
        const edge = ey - ry * (e.mood === 'fierce' ? 0.42 - 0.5 * (-(x + 0.5 - ex) * dir / rx) : 0.1);
        for (let y = Math.floor(ey - ry - 1); y + 0.5 < edge; y++) if (Math.hypot((x + 0.5 - ex) / (rx + 0.8), (y + 0.5 - ey) / (ry + 0.8)) <= 1) put(x, y, y + 1.5 >= edge ? lid[0] : lid[3]);
      }
    }
    if (R >= 1.2) {
      const hx = Math.floor(ex - rx * 0.4), hy = Math.floor(ey - ry * (e.mood ? 0.05 : 0.45));
      put(hx, hy, [255, 255, 255]);
      if (R > 3.4) { put(hx + 1, hy, [255, 255, 255]); put(hx, hy + 1, [232, 240, 255]); }
    }
  };
  if (spec.eye.both) drawEye(-1);
  if (spec.eye2) { const e = spec.eye; spec = { ...spec, eye: { ...e, ...spec.eye2 } }; drawEye(1); spec = { ...spec, eye: e }; }
  if (!(spec.extras ?? []).some((e) => e.k === 'hammer')) drawEye(1);
  else {
    const e = (spec.extras ?? []).find((x) => x.k === 'hammer')! as { u: number; w: number; len: number };
    for (const side of [-1, 1]) {
      const c = toPx(place(e.u, cornerY(0.15, e.u), side * e.w * 0.98, e.len * 0.3));
      if (side < 0 && !seenAt(c, 0.05)) continue;
      const x = Math.round(c[0]) - 1, y = Math.round(c[1]) - 1, big = view === 'front' || view === 'back' ? 3 : 2, d: RGB = [16, 16, 24];
      for (let j = 0; j < big; j++) for (let i = 0; i < big; i++) put(x + i, y + j, d);
      put(x, y, [255, 255, 255]); if (big > 2) { put(x + 2, y + 2, [92, 92, 104]); put(x + 1, y + 2, [92, 92, 104]); }
    }
  }
  for (const l of lures) {
    const c = toPx(l.p), r = ramp(l.col), R = view === 'icon' ? 1.5 : l.r;
    for (let y = Math.floor(c[1] - R - 1); y <= c[1] + R + 1; y++) for (let x = Math.floor(c[0] - R - 1); x <= c[0] + R + 1; x++) {
      const d = Math.hypot(x + 0.5 - c[0], y + 0.5 - c[1]);
      if (d <= R * 0.5) put(x, y, r[5]); else if (d <= R) put(x, y, r[3]); else if (d <= R + 0.8) put(x, y, r[1]);
    }
  }
  return { w: W, h: H, data: out };
}
