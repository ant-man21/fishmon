// Indoors and on the dock: the tackle shop, seen the way the map is seen, with
// the keeper behind the counter and you in front of it, the boards behind a
// page, and the open tackle box its lists lie in.
import { C, Pix } from './pix.ts';
import { tackleIcon } from './shore.ts';
import { P, at } from './tone.ts';
import { INK, box, canvas, clipped, g, type Rect } from './ui.ts';
import { FEET, walker } from './walker.ts';
import { LIGHT } from './land.ts';

const inky = C(P.ink);
let page: HTMLCanvasElement | null = null, pageKey = '';
/** Boards behind a whole page: the dark panels of the shop, or the planks of a dock. */
export function boards(kind: 'shop' | 'dock'): void {
  const key = `${kind}${canvas.width}x${canvas.height}`;
  if (key !== pageKey) {
    pageKey = key; const { w, h } = { w: canvas.width, h: canvas.height }, p = new Pix(w, h), [top, a, b, low] = (kind === 'shop' ? ['#a4704c', '#8c5c40', '#845438', '#5c3830'] : ['#c49468', '#ac7c54', '#a4744c', '#744c3c']).map(C), H = kind === 'shop' ? 21 : 17;
    for (let y = 0, i = 0; y < h; y += H, i++) { // every board has its own length and its own grain
      p.rect(0, y, w, H, i % 3 === 1 ? b : a); p.rect(0, y, w, 1, top); p.rect(0, y + H - 1, w, 1, low);
      for (let x = [70, 158, 26, 112, 190, 52][i % 6]; x < w; x += [173, 141, 197, 158, 181, 149][i % 6]) { p.rect(x, y, 1, H, low); p.rect(x + 1, y + 1, 1, H - 2, top); for (const q of [4, H - 6]) { p.dot(x - 4, y + q, low); p.dot(x + 5, y + q, low); } }
      for (const [x, d, n] of [[14, 6, 22], [94, 11, 16], [206, 8, 26], [300, 12, 18], [402, 5, 24]]) { const X = x + [0, 37, 71, 18, 55][i % 5]; p.rect(X, y + d, n, 1, i % 3 === 1 ? a : b); if ((i + x) % 4 === 1) { p.rect(X + 6, y + d - 1, 4, 3, low); p.rect(X + 7, y + d, 2, 1, b); } } // grain, and here and there a knot
    }
    page = p.canvas();
  }
  g.drawImage(page!, 0, 0);
}

const rooms = new Map<string, HTMLCanvasElement>();
/** How high the wall is, and where the counter begins and ends. */
const wallOf = (h: number): number => Math.max(27, Math.min(40, Math.round(h * 0.4))), COUNTER: [number, number] = [8, 88];
/** In a tall room the tank stands on the floor by itself, so the cupboard gets the whole wall. */
const tankAt = (w: number, h: number): [number, number] => [w - 46, h > 92 ? wallOf(h) + 30 : wallOf(h) - 13], cupboard = (w: number, h: number): number => Math.max(1, Math.floor((w - 98 - (h > 92 ? 10 : 58)) / 18));
function paintRoom(w: number, h: number): HTMLCanvasElement {
  const p = new Pix(w, h), W = wallOf(h);
  // the floor: pale tiles, like in the houses of such games
  p.rect(0, W, w, h - W, at(P.path, 0)); for (let y = W + 10; y < h; y += 16) p.rect(0, y, w, 1, at(P.path, 1)); for (let x = 12; x < w; x += 16) p.rect(x, W, 1, h - W, at(P.path, 1)); p.rect(0, W, w, 3, at(P.path, 2));
  // the wall, and the rail along its foot
  p.rect(0, 0, w, W, at(P.wood, 1)); for (let x = 5; x < w; x += 9) { p.rect(x, 0, 1, W, at(P.wood, 2)); p.rect(x + 1, 0, 1, W, at(P.wood, 0)); } p.rect(0, W - 4, w, 4, at(P.wood, 2)); p.rect(0, W - 4, w, 1, at(P.wood, 0)); p.rect(0, W - 1, w, 1, inky);
  // rods on the wall behind the counter
  p.rect(12, 5, 60, 4, inky); p.rect(13, 6, 58, 2, at(P.wood, 0)); for (const [i, x] of [18, 27, 36, 45, 54, 63].entries()) { p.rect(x, 1, 1, W - 7, at(i % 2 ? P.iron : P.wood, 3)); p.rect(x - 1, W - 13, 3, 7, at([P.red, P.water, P.leaf, P.gold, P.pink, P.iron][i], 1)); p.rect(x + 1, W - 13, 1, 7, at([P.red, P.water, P.leaf, P.gold, P.pink, P.iron][i], 2)); p.rect(x + 2, W - 14, 2, 3, at(P.iron, 1)); }
  // a cupboard with lures, against the wall
  const X = 98, n = cupboard(w, h), cw = n * 18 + 4; p.rect(X, 2, cw, W + 5, inky); p.rect(X + 1, 3, cw - 2, W + 3, at(P.wall, 1)); p.rect(X + 1, 3, cw - 2, 2, at(P.wall, 0)); p.rect(X + 3, 6, cw - 6, W - 3, at(P.wood, 3)); p.rect(X + 3, Math.round(W / 2) + 5, cw - 6, 2, at(P.wall, 1)); p.rect(X + 1, W + 3, cw - 2, 3, at(P.wall, 2)); p.rect(X, W + 7, cw, 2, at(P.path, 2));
  // the counter: a flat top and a front with panels
  const [l, r] = COUNTER, y = W + 11; p.rect(l, y, r - l, 21, inky); p.rect(l + 1, y + 1, r - l - 2, 7, at(P.wood, 0)); p.rect(l + 1, y + 7, r - l - 2, 1, at(P.wood, 1)); p.rect(l + 1, y + 8, r - l - 2, 1, inky); p.rect(l + 1, y + 9, r - l - 2, 11, at(P.red, 1)); p.rect(l + 1, y + 18, r - l - 2, 2, at(P.red, 2));
  for (let x = l + 5; x < r - 12; x += 17) { p.rect(x, y + 11, 13, 6, at(P.red, 2)); p.rect(x + 1, y + 12, 12, 5, at(P.red, 0)); p.rect(x + 1, y + 12, 11, 4, at(P.red, 1)); } p.rect(l, y + 21, r - l, 2, at(P.path, 2));
  p.rect(l + 5, y - 6, 15, 12, inky); p.rect(l + 6, y - 5, 13, 5, at(P.iron, 1)); p.rect(l + 7, y - 4, 7, 3, at(P.leaf, 0)); p.rect(l + 6, y, 13, 5, at(P.iron, 0)); for (let i = 0; i < 4; i++) p.rect(l + 7 + i * 3, y + 1, 2, 2, at(P.red, i === 3 ? 1 : 0)); // the till
  p.rect(r - 15, y - 7, 9, 3, inky); p.rect(r - 14, y - 6, 7, 1, at(P.wood, 1)); p.rect(r - 16, y - 4, 11, 9, inky); p.rect(r - 15, y - 4, 9, 8, at(P.water, 0)); p.rect(r - 7, y - 4, 1, 8, at(P.water, 1)); for (const [a, b] of [[1, 5], [4, 6], [6, 4], [2, 2], [5, 1]]) { p.rect(r - 15 + a, y - 4 + b, 2, 1, at(P.red, 1)); p.rect(r - 15 + a, y - 3 + b, 2, 1, at(P.wall, 0)); } // a jar of floats
  // the tank with minnows in the corner
  const [T0, ty] = tankAt(w, h); p.rect(T0, ty, 40, 32, inky); p.rect(T0 + 1, ty + 1, 38, 2, at(P.iron, 0)); p.rect(T0 + 1, ty + 3, 38, 17, at(P.water, 3)); p.rect(T0 + 1, ty + 3, 38, 2, at(P.water, 1)); p.rect(T0 + 1, ty + 17, 38, 3, at(P.path, 2)); p.rect(T0 + 4, ty + 6, 2, 9, at(P.water, 2)); for (const [a, b] of [[8, 5], [10, 8], [30, 7], [32, 4]]) p.rect(T0 + a, ty + 17 - b, 2, b, at(P.leaf, a % 4 ? 1 : 2)); p.rect(T0 + 1, ty + 20, 38, 1, inky); p.rect(T0 + 1, ty + 21, 38, 10, at(P.wood, 1)); p.rect(T0 + 1, ty + 29, 38, 2, at(P.wood, 2)); for (const a of [2, 21]) { p.rect(T0 + a, ty + 23, 17, 5, at(P.wood, 2)); p.rect(T0 + a + 7, ty + 25, 3, 1, at(P.gold, 1)); } p.rect(T0, ty + 32, 40, 2, at(P.path, 2));
  if (h > 92) { const y2 = h - 7, bx = 8; for (const [a, b, z] of [[24, 0, 17], [0, 0, 22]]) { p.rect(bx + a, y2 - z + b, 22, z, inky); p.rect(bx + a + 1, y2 - z + 1 + b, 20, z - 2, at(P.wood, 1)); p.rect(bx + a + 1, y2 - z + 1 + b, 20, 2, at(P.wood, 0)); for (let q = 7; q < z - 2; q += 6) p.rect(bx + a + 1, y2 - z + q + b, 20, 1, at(P.wood, 3)); } const m = (w >> 1) - 4; p.rect(m, h - 10, 34, 10, inky); p.rect(m + 1, h - 9, 32, 9, at(P.leaf, 2)); p.rect(m + 3, h - 7, 28, 7, at(P.leaf, 1)); for (let i = 0; i < 28; i += 4) p.rect(m + 3 + i, h - 7, 2, 7, at(P.leaf, 0)); } // crates, and the mat by the door
  return p.canvas();
}
/** The shop. `n` is how many lures have come into it so far: the others are dark. */
export function shopRoom(r: Rect, t: number, lures: [string, boolean][]): void {
  const w = Math.round(r.w), h = Math.round(r.h), key = `${w}x${h}`; let c = rooms.get(key); if (!c) { if (rooms.size > 4) rooms.clear(); rooms.set(key, (c = paintRoom(w, h))); }
  const W = wallOf(h), [l, e] = COUNTER, y = W + 11, X = Math.round(r.x), Y = Math.round(r.y);
  clipped(r, () => {
    g.drawImage(c, X, Y);
    // the keeper stands behind the counter: the counter is drawn again over their legs
    const kx = X + l + 34, look = t % 7 > 5.6 ? 'left' : 'down'; g.drawImage(walker(look, 0, LIGHT.day, 'day', KEEPER), kx - FEET[0], Y + y + 9 - FEET[1]); g.drawImage(c, l + 26, y, e - l - 44, 21, X + l + 26, Y + y, e - l - 44, 21);
    const n = cupboard(w, h); lures.slice(0, n * 2).forEach(([id, on], i) => { const x = X + 98 + 4 + (i % n) * 18, y1 = Y + (i < n ? 5 : Math.round(W / 2) + 7); if (!on) g.globalAlpha = 0.28; tackleIcon(id, x, y1 + (W < 32 ? -1 : 1)); g.globalAlpha = 1; });
    const [T0, T1] = tankAt(w, h), tx = X + T0, ty = Y + T1; for (let i = 0; i < 4; i++) { const k = t * (0.5 + i * 0.13) + i * 2, x = tx + 19 + Math.sin(k) * 13, d = Math.cos(k) > 0 ? 1 : -1, v = ty + 7 + i * 2.4 + Math.sin(k * 1.7); g.fillStyle = i % 2 ? '#f4e8cc' : '#f8d050'; g.fillRect(Math.round(x), Math.round(v), 4, 2); g.fillRect(Math.round(x) + (d > 0 ? -1 : 4), Math.round(v), 1, 1); g.fillStyle = INK; g.fillRect(Math.round(x) + (d > 0 ? 3 : 0), Math.round(v), 1, 1); }
    for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; g.fillStyle = '#e8fcfc'; g.fillRect(tx + 34 + Math.round(Math.sin(k * 9 + i)), Math.round(ty + 16 - k * 12), 1, 1); }
    // you, at the counter
    const ux = kx + 24, uy = Y + Math.min(h - 3, y + 38); g.fillStyle = 'rgba(16,28,56,0.22)'; g.fillRect(ux - 7, uy - 1, 14, 3); g.drawImage(walker('up', 0, LIGHT.day, 'day'), ux - FEET[0], uy - FEET[1]);
  });
}
/** The outfit of whoever keeps the shop (walker.ts). */
export const KEEPER = 31;

/** How much wider the box is than what lies in it, on each side. */
export const RIM = 7;
/** An open tackle box of green plastic: the lid stands up from `y` to `mid`, the tray goes on to `end`. `x` and `w` are what fits inside. */
export function tackleBox(x: number, w: number, y: number, mid: number, end: number): void {
  const [hi, lt, col, dk] = ['#a8dc90', '#6cb870', '#48986c', '#2c6c58'], X = x - RIM, W = w + RIM * 2;
  const f = (c: string, a: number, b: number, c2: number, d: number): void => { g.fillStyle = c; g.fillRect(a, b, c2, d); };
  f('rgba(40,24,32,0.35)', X + 3, end - 1, W + 1, 4); f('rgba(40,24,32,0.35)', X + W - 1, mid + 6, 4, end - mid - 6); // its shadow on the planks
  // the lid, seen from inside: a rim, and a deep wall with ribs
  box({ x: X + 2, y, w: W - 4, h: mid - y + 3 }, col, INK, { round: 4, hi }); f(lt, X + 5, y + 2, W - 10, 1); f(dk, x - 1, y + 5, w + 2, mid - y - 5); f(INK, x - 1, y + 4, w + 2, 1); f(INK, x - 2, y + 5, 1, mid - y - 5); f(INK, x + w + 1, y + 5, 1, mid - y - 5);
  // the tray
  box({ x: X, y: mid, w: W, h: end - mid }, col, INK, { round: 3, hi }); f(lt, X + 1, mid + 3, 2, end - mid - 7); f(dk, X + W - 3, mid + 3, 2, end - mid - 7); f(INK, x - 2, mid + 4, w + 4, end - mid - 15); f('#303c58', x - 1, mid + 5, w + 2, end - mid - 17); f('#242c44', x - 1, mid + 5, w + 2, 2);
  f(lt, X + 2, end - 11, W - 4, 1); f(dk, X + 2, end - 3, W - 4, 2); // its front, with two clasps
  for (const k of [x + Math.round(w * 0.2) - 9, x + Math.round(w * 0.8) - 9]) { box({ x: k, y: mid - 3, w: 18, h: 7 }, '#c4ccd8', INK, { round: 1 }); f('#8890a8', k + 2, mid, 14, 1); box({ x: k + 1, y: end - 13, w: 16, h: 11 }, '#f8d050', INK, { round: 1 }); f('#fcf0a0', k + 3, end - 11, 12, 1); f('#e0a038', k + 3, end - 5, 12, 1); f(INK, k + 6, end - 9, 6, 2); }
}
/** Small compartments in what is left of the tray, with things lying in them: [what, how many]. */
export function compartments(r: Rect, things: [string, number][]): void {
  const n = Math.floor((r.w + 2) / 26), rows = Math.floor((r.h + 2) / 24), cw = (r.w + 2) / n;
  for (let i = 0; i < n * rows; i++) {
    const x = Math.round(r.x + (i % n) * cw), w = Math.round(r.x + ((i % n) + 1) * cw) - x - 2, y = r.y + Math.floor(i / n) * 24;
    g.fillStyle = '#242c44'; g.fillRect(x, y, w, 22); g.fillStyle = '#1c2438'; g.fillRect(x, y, w, 2); g.fillRect(x, y, 1, 22); g.fillStyle = '#5c7090'; g.fillRect(x, y + 22, w + 1, 1); g.fillRect(x + w, y, 1, 23);
    const [id, k] = things[i] ?? ['', 0]; if (!k) continue; if (k > 2) tackleIcon(id, x + (w >> 1) - 9, y + 3); tackleIcon(id, x + (w >> 1) - (k > 1 ? 4 : 6), y + (k > 1 ? 7 : 5)); // a few of them lie on top of each other
  }
}
