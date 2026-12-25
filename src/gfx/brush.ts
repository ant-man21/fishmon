// Brushes for things that move and change shape every frame: round things, bands
// and clouds, with the same dark line round them and the same light from the
// upper left as everything that is painted once (props.ts).
import { g } from './ui.ts';
import { P } from './tone.ts';

export type Pt = [number, number];
/** Four tones, light to dark. */
export type Row = readonly string[];
const px = (x: number, y: number, w: number, h: number): void => g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));

export function circle(x: number, y: number, r: number, col: string, flat = 1): void {
  g.fillStyle = col;
  const n = Math.max(8, Math.round(r * 7));
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; px(x + Math.cos(a) * r, y + Math.sin(a) * r * flat, 1, 1); }
}
/** A filled round thing; without a colour in the one that is set. */
export function disc(x: number, y: number, r: number, col?: string, flat = 1): void {
  if (col) g.fillStyle = col;
  const n = Math.round(r * flat);
  for (let j = -n; j <= n; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - (j / flat) ** 2))); g.fillRect(Math.round(x - w), Math.round(y + j), w * 2, 1); }
}
const nets = new Map<string, CanvasPattern>();
/** A colour on every second pixel, like a chessboard: what is half there. */
function half(col: string): CanvasPattern {
  let p = nets.get(col);
  if (!p) { const c = document.createElement('canvas'); c.width = c.height = 2; const x = c.getContext('2d')!; x.fillStyle = col; x.fillRect(0, 0, 1, 1); x.fillRect(1, 1, 1, 1); nets.set(col, (p = g.createPattern(c, 'repeat')!)); }
  return p;
}
/** Something thin that hangs in the water: silt, blood, algae, snow. No line round it, and it frays out. */
export function mist(q: [number, number, number][], row: Row): void {
  q = q.filter((b) => b[2] > 1); const f = (col: string | CanvasPattern, size: number, more = 0) => { g.fillStyle = col; for (const [x, y, r] of q) disc(x, y, r * size + more); };
  f(half(row[2]), 1.12, 3); f(half(row[1]), 1, 1); f(row[1], 0.84); // one body with a soft edge, not a heap of balls
  const free = (x: number, y: number, b: [number, number, number]) => !q.some((c) => c !== b && Math.hypot(c[0] - x, c[1] - y) < c[2] * 0.75);
  g.fillStyle = half(row[2]); for (const b of q) if (b[2] > 4 && free(b[0], b[1] + b[2], b)) disc(b[0] + b[2] * 0.1, b[1] + b[2] * 0.45, b[2] * 0.62, undefined, 0.6);
  g.fillStyle = half(row[0]); for (const b of q) if (b[2] > 4 && free(b[0] - b[2] * 0.2, b[1] - b[2] * 0.9, b)) disc(b[0] - b[2] * 0.12, b[1] - b[2] * 0.42, b[2] * 0.52, undefined, 0.7);
}
/** Several round things that belong together: one line round all of them, and only the ones at the upper left catch the light. */
export function cloud(q: [number, number, number][], row: Row, line = P.ink): void {
  q = q.filter((b) => b[2] > 0.5);
  for (const [x, y, r] of q) disc(x, y, r + 1, line);
  for (const [x, y, r] of q) disc(x, y, r, row[2]);
  for (const [x, y, r] of q) disc(x - r * 0.12, y - r * 0.2, r * 0.78, row[1]);
  for (const [x, y, r] of q) { const u = x - r * 0.3, v = y - r * 0.42; if (r > 3 && !q.some((b) => b[0] !== x && Math.hypot(b[0] - u, b[1] - v) < b[2] * 0.8)) disc(u, v, r * 0.36, row[0]); }
}
/** A band through points: a weed, a root, a current, a serpent. `w` is half its width from start (0) to end (1). */
export function ribbon(q: Pt[], w: (k: number) => number, row: Row, line: string | null = P.ink): void {
  const s: [number, number, number][] = [];
  for (let i = 0; i < q.length - 1; i++) { const [a, b] = [q[i], q[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6)); for (let j = 0; j < n; j++) { const k = (i + j / n) / (q.length - 1); s.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n, w(k)]); } }
  const pass = (col: string, k: number, more: number, off: number) => { g.fillStyle = col; for (const [x, y, r] of s) { const d = r * k + more, X = x - r * off, Y = y - r * off; if (d > 2.4) disc(X, Y, d); else if (d > 0.3) px(X - d, Y - d, Math.max(1, d * 2), Math.max(1, d * 2)); } };
  if (line) pass(line, 1, 1, 0); pass(row[2], 1, 0, 0); pass(row[1], 0.7, 0, 0.24); g.fillStyle = row[0]; for (const [x, y, r] of s) if (r > 1.8) px(x - r * 0.5 - r * 0.14, y - r * 0.5 - r * 0.14, Math.max(1, r * 0.34), Math.max(1, r * 0.34));
}
/** A tongue of fire that leans to an angle: red outside, white hot inside. */
export function flame(x: number, y: number, len: number, w: number, ang: number, t: number, row: Row): void {
  if (len < 3) return; const c = Math.cos(ang), s = Math.sin(ang), n = Math.ceil(len / 1.5);
  for (const [col, wide, far, more] of [[row[3], 1, 1, 1], [row[2], 1, 1, 0], [row[1], 0.7, 0.8, 0], [row[0], 0.36, 0.56, 0]] as [string, number, number, number][]) { g.fillStyle = col; for (let i = 0; i <= n * far; i++) { const z = i / (n * far), e = z * far, d = w * wide * Math.min(1, 0.62 + z * 1.6) * (1 - z) ** 0.75 + more, b = Math.sin(e * 5 - t) * w * 0.55 * e; if (d > 0.4) disc(x + c * e * len - s * b, y + s * e * len + c * b, d); } }
}
/** A line one or more pixels wide. */
export function line(x0: number, y0: number, x1: number, y1: number, col: string, w = 1): void {
  if (!(w > 0.2)) return; // a line that thins out to nothing must not take forever
  g.fillStyle = col; const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / Math.min(2, w)));
  for (let i = 0; i <= n; i++) px(x0 + ((x1 - x0) * i) / n - w / 2, y0 + ((y1 - y0) * i) / n - w / 2, w, w);
}
/** Lightning along points. */
export function zap(q: Pt[], cols: string[] = ['#f8d830', '#ffffff']): void { for (const [i, c] of cols.entries()) for (let j = 0; j < q.length - 1; j++) line(q[j][0], q[j][1], q[j + 1][0], q[j + 1][1], c, i ? 1 : 3); }
/** A picture with its middle at a point. `turn` is in radians, `flip` mirrors it left to right; `snap` turns it in quarters only, which keeps every pixel (for what tumbles). */
export function put(c: HTMLCanvasElement | null, x: number, y: number, o: { turn?: number; snap?: boolean; flip?: boolean; over?: boolean; size?: number; wide?: number; alpha?: number } = {}): void {
  if (!c || (o.alpha ?? 1) <= 0) return;
  const w = Math.round(c.width * (o.size ?? 1) * (o.wide ?? 1)), h = Math.round(c.height * (o.size ?? 1)); if (w < 1 || h < 1) return;
  g.save(); g.globalAlpha = Math.min(1, o.alpha ?? 1); g.translate(Math.round(x), Math.round(y)); if (o.turn) g.rotate(o.snap ? (Math.round((o.turn / Math.PI) * 2) * Math.PI) / 2 : o.turn); if (o.flip || o.over) g.scale(o.flip ? -1 : 1, o.over ? -1 : 1);
  g.drawImage(c, -(w >> 1), -(h >> 1), w, h); g.restore();
}
