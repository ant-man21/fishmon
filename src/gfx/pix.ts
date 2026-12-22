// A small pixel painter for scenery: solid shapes lit from the upper left in a
// handful of flat tones, the way handheld games were drawn. Paint once into a
// Pix, then turn it into a canvas.
import { hex, mix, ramp, toHex } from '../art/color.ts';

/** Packed pixels, as a canvas stores them: outline, deep shadow, shadow, base, light, highlight. */
export type Tones = number[];
/** Multiply and add per channel: the colour of the light at a time of day. */
export type Grade = [number, number, number, number, number, number];

const packed = new Map<string, number>(), toned = new Map<string, Tones>();
export function C(h: string): number {
  let v = packed.get(h);
  if (v === undefined) { const [r, g, b] = hex(h); v = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0; packed.set(h, v); }
  return v;
}
/** The six tones of a colour. `fog` pulls them all towards the colour of the air. */
export function T(base: string, air = '#ffffff', fog = 0): Tones {
  const key = `${base}${air}${fog}`;
  let t = toned.get(key);
  if (!t) { t = ramp(base).map((c) => C(mix(toHex(c), air, fog))); toned.set(key, t); }
  return t;
}
export function blend(a: number, b: number, k: number): number {
  const f = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k) << s;
  return (0xff000000 | f(16) | f(8) | f(0)) >>> 0;
}
export const graded = (h: string, G: Grade): string => { const c = hex(h); return toHex([c[0] * G[0] + G[3], c[1] * G[1] + G[4], c[2] * G[2] + G[5]]); };

/** Repeatable randomness, 0 to 1. */
export const hash = (x: number, y = 0): number => { const s = Math.sin(x * 127.1 + y * 311.7 + 11.3) * 43758.5453; return s - Math.floor(s); };
/** The same, but smooth between whole numbers. */
export function noise(x: number, y = 0): number { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return hash(i, y) * (1 - k) + hash(i + 1, y) * k; }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const dither = (x: number, y: number): number => BAYER[(y & 3) * 4 + (x & 3)];

export interface Blob { seed?: number; /** how uneven the outline is */ rough?: number; /** how much the surface is speckled */ tex?: number; /** size of the speckles */ grain?: number; lit?: number; /** nothing below this line */ floor?: number }
export class Pix {
  readonly w: number;
  readonly h: number;
  readonly d: Uint32Array;
  constructor(w: number, h: number) { this.w = Math.max(1, Math.ceil(w)); this.h = Math.max(1, Math.ceil(h)); this.d = new Uint32Array(this.w * this.h); }
  dot(x: number, y: number, c: number): void { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  at(x: number, y: number): number { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  rect(x: number, y: number, w: number, h: number, c: number): void { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, c); }
  /** A round thing: a tree crown, a boulder, a cloud puff, a coral head. */
  blob(cx: number, cy: number, rx: number, ry: number, t: Tones, o: Blob = {}): void {
    const { seed = cx * 3 + cy, rough = 0.14, tex = 0.24, grain = 1, lit = 0, floor = 1e9 } = o, n = Math.max(5, Math.round(rx * 1.4));
    for (let y = Math.floor(cy - ry * 1.3); y <= Math.min(floor, cy + ry * 1.3); y++) for (let x = Math.floor(cx - rx * 1.3); x <= cx + rx * 1.3; x++) {
      const u = (x - cx) / rx, v = (y - cy) / ry, d = Math.hypot(u, v);
      if (d > 1 + rough * (noise(((Math.atan2(v, u) + 3.1416) / 6.2832) * n, seed) * 2 - 1)) continue;
      const l = 0.62 - u * 0.3 - v * 0.48 - d * d * 0.12 + (hash(Math.floor(x / grain), Math.floor(y / grain) + seed) - 0.5) * tex + (dither(x, y) - 0.5) * 0.12 + lit;
      this.dot(x, y, t[l < 0.2 ? 1 : l < 0.44 ? 2 : l < 0.74 ? 3 : l < 0.95 ? 4 : 5]);
    }
  }
  /** A limb that gets thinner: a trunk, a branch, a root, a pole. */
  limb(x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, t: Tones, bend = 0): void {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), flat = Math.abs(x1 - x0) > Math.abs(y1 - y0);
    for (let i = 0; i <= n; i++) {
      const k = i / n, w = Math.max(1, Math.round(w0 + (w1 - w0) * k)), b = 4 * k * (1 - k) * bend, x = Math.round(x0 + (x1 - x0) * k + (flat ? 0 : b)), y = Math.round(y0 + (y1 - y0) * k + (flat ? b : 0));
      for (let j = 0; j < w; j++) { const c = t[w < 2 ? 3 : j === 0 ? 4 : j >= w * 0.66 ? 2 : 3]; if (flat) this.dot(x, y - (w >> 1) + j, c); else this.dot(x - (w >> 1) + j, y, c); }
    }
  }
  /** Lay another painting on top. `fog` lets what is behind show through, for things further away. */
  put(s: Pix, x: number, y: number, fog = 0): void {
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const c = s.d[j * s.w + i]; if (c) this.dot(x + i, y + j, fog ? blend(c, this.at(x + i, y + j) || c, fog) : c); }
  }
  canvas(G?: Grade): HTMLCanvasElement {
    const c = document.createElement('canvas'), d = G ? this.d.slice() : this.d;
    if (G) {
      const L = [0, 1, 2].map((i) => Array.from({ length: 256 }, (_, v) => Math.max(0, Math.min(255, Math.round(v * G[i] + G[i + 3])))));
      for (let i = 0; i < d.length; i++) { const v = d[i]; if (v) d[i] = ((v & 0xff000000) | (L[2][(v >> 16) & 255] << 16) | (L[1][(v >> 8) & 255] << 8) | L[0][v & 255]) >>> 0; }
    }
    c.width = this.w; c.height = this.h;
    c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(d.buffer as ArrayBuffer), this.w, this.h), 0, 0);
    return c;
  }
}
/** Text art into pixels: one letter a pixel, rows split by a slash or a new line. */
export function stamp(p: Pix, map: string, col: Record<string, string>, x: number, y: number, flip = false): void {
  const rows = map.trim().split(/[/\n]/), w = Math.max(...rows.map((r) => r.length));
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (col[r[i]]) p.dot(x + (flip ? w - 1 - i : i), y + j, C(col[r[i]])); });
}
/** Vertical colour bands with speckled seams. */
export function bandsTo(p: Pix, y0: number, y1: number, stops: string[], n: number): void {
  const at = (i: number) => { const k = (Math.max(0, Math.min(n - 1, i)) / (n - 1)) * (stops.length - 1), a = Math.min(stops.length - 2, Math.floor(k)); return C(mix(stops[a], stops[a + 1], k - a)); }, cols = Array.from({ length: n + 1 }, (_, i) => at(i));
  for (let y = y0; y < y1; y++) { const k = ((y - y0) / (y1 - y0)) * n, i = Math.floor(k), f = (k - i - 0.62) / 0.38; for (let x = 0; x < p.w; x++) p.dot(x, y, cols[f > dither(x, y) ? i + 1 : i]); }
}
