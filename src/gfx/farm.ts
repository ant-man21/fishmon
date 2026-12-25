// A trial: the farm by the pond laid out as a place where somebody lives. The
// tiles still say where you can walk, but nothing is drawn by them: ways are
// curves that get wider and narrower, the land has a rise with steps in it, and
// everything that stands there was put down by hand, to the pixel.
import { C, dither, hash, Pix, stamp, T, type Tones } from './pix.ts';
import { cobble } from './stone.ts';
import { cell, edge, greens, leafy, PAINT, soft, type Hand, type Lump, type Prop } from './painted.ts';

type Pt = [number, number];
/** Fills a shape with straight sides, asking for the colour of every pixel. */
function poly(p: Pix, q: Pt[], col: (x: number, y: number) => number): void {
  const y0 = Math.floor(Math.min(...q.map((a) => a[1]))), y1 = Math.ceil(Math.max(...q.map((a) => a[1])));
  for (let y = y0; y < y1; y++) { const xs: number[] = []; for (let i = 0; i < q.length; i++) { const [ax, ay] = q[i], [bx, by] = q[(i + 1) % q.length], Y = y + 0.5; if ((ay <= Y) !== (by <= Y)) xs.push(ax + ((Y - ay) / (by - ay)) * (bx - ax)); } xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) { const c = col(x, y); if (c) p.dot(x, y, c); } }
}
const line = (p: Pix, x0: number, y0: number, x1: number, y1: number, c: number, w = 1): void => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) for (let j = 0; j < w; j++) p.dot(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n + j, c); };

/** The farmhouse. It grew over the years: a long red house, a wing somebody added on the right, a porch in the corner between them, and a shed that leans on the left end. */
function cottage(lit: boolean): Pix {
  const p = new Pix(176, 134), red = T('#ac4838'), bare = T('#94806c'), roof = T('#7c8894'), old = T('#8c7464'), tin = T('#8c9088'), rust = T('#a8683c'), trim = T('#e4d8c4'), wood = T('#7c5838'), grey = T('#988874'), glass = T(lit ? '#f09c30' : '#58808c'), stone = PAINT.stone.map((c) => T(c)), moss = T('#7c9c4c');
  /** Boards that lost their paint near the ground and under the gutter's end. */
  const wall = (x: number, y: number, top: number, foot: number, dark = 0) => { const n = Math.floor(x / 4), u = ((x % 4) + 4) % 4, k = cell(n, 1, 9), worn = (y - top) / (foot - top) + (soft(x / 5, y / 7, 12) - 0.5) * 0.9 + k * 0.16 > 0.98, t = worn ? bare : red; let c = u === 3 ? 1 : k > 0.74 ? 4 : k < 0.24 ? 2 : 3; if (u === 0 && c === 3) c = 4; if (y < top + 4 || (y < top + 6 && dither(x, y) > 0.5)) c = 1; return t[Math.max(1, c - dark)]; };
  const shingle = (x: number, y: number, y0: number, dark = 0) => { const j = y - y0, row = Math.floor(j / 5), jj = ((j % 5) + 5) % 5, X = x + (row % 2) * 4 + Math.floor(row * 1.7), n = Math.floor(X / 7), u = ((X % 7) + 7) % 7, k = cell(n, row, 21), patch = k > 0.93 || (row > 4 && row < 7 && n > 5 && n < 8), t = patch ? old : roof; let c = jj === 0 ? 4 : jj === 4 ? 1 : u === 0 ? 2 : k > 0.78 ? 4 : k < 0.26 ? 2 : 3; if (jj === 3 && k > 0.6 && u > 2) c = 1; return t[Math.max(1, c - dark)]; };
  // the shed: grey boards, a tin roof gone rusty, and a doorway you cannot quite see into
  poly(p, [[14, 84], [46, 78], [46, 116], [14, 118]], (x) => { const u = x % 5, k = cell(Math.floor(x / 5), 3, 5); return grey[u === 4 ? 1 : k > 0.6 ? 4 : k < 0.25 ? 2 : 3]; });
  poly(p, [[21, 92], [35, 91], [35, 117], [21, 118]], (x, y) => (y < 97 ? C('#241c24') : x > 32 ? wood[1] : C('#30242c'))); line(p, 20, 91, 20, 117, grey[5]); line(p, 35, 90, 35, 116, grey[1]);
  line(p, 25, 99, 27, 116, wood[4]); p.rect(23, 97, 4, 3, T('#a0a8b0')[3]); line(p, 31, 98, 30, 116, wood[3]); // a hoe and a broom
  poly(p, [[7, 88], [12, 76], [50, 68], [50, 82]], (x, y) => { const u = (x + 100) % 6, k = soft(x / 6, y / 5, 31); return (k > 0.56 ? rust : tin)[u === 0 ? 1 : u === 1 ? 5 : u < 4 ? 4 : 3]; }); line(p, 7, 88, 50, 82, tin[1], 2);
  // the long house
  poly(p, [[44, 74], [126, 74], [126, 114], [44, 115]], (x, y) => wall(x, y, 75, 115));
  const sag = (x: number) => Math.round(Math.sin(((x - 37) / 107) * Math.PI) * 2);
  for (let x = 37; x < 144; x++) { const top = 26 + sag(x) + Math.max(0, Math.round((46 - x) * 5), Math.round((x - 135) * 5)), bot = 76 + Math.round(sag(x) * 0.5); for (let y = Math.max(27, top); y < bot; y++) { let c = shingle(x, y - Math.round(sag(x) * (1 - (y - 26) / 60)), 26); if (y < 29 + sag(x)) c = roof[y < 28 + sag(x) ? 5 : 3]; if (y > bot - 3) c = y === bot - 1 ? C('#30283c') : roof[1]; p.dot(x, y, c); } }
  // the chimney, a little crooked, stones of every size
  for (let y = 8; y < 36; y++) for (let x = 0; x < 12; x++) p.dot(70 + x + (y < 20 ? 1 : 0), y, stone[1][2]);
  for (const [a, b, r, k] of [[73, 14, 3.4, 0], [79, 13, 2.6, 2], [75, 19, 2.8, 1], [80, 18.6, 3, 0], [72, 24.6, 2.8, 2], [78, 24, 3.4, 1], [74, 30, 3.2, 0], [80, 30, 2.6, 2], [71, 35, 2.4, 1], [77, 35.6, 3.2, 2]]) cobble(p, a, b, r, r * 0.76, stone[k]);
  p.rect(70, 6, 14, 3, stone[2][4]); p.rect(70, 6, 14, 1, stone[2][5]); p.rect(70, 9, 14, 1, stone[0][1]); p.rect(73, 6, 8, 1, C('#38303c')); for (let i = 0; i < 15; i++) p.dot(69 + i, 36 + (i > 4 && i < 11 ? 1 : 0), C('#38405c'));
  // a small window, and a door in the shade of the porch
  const window = (x: number, y: number, w: number, h: number) => { p.rect(x - 2, y - 2, w + 4, h + 4, trim[3]); p.rect(x - 2, y - 2, w + 4, 1, trim[5]); p.rect(x + w + 1, y - 1, 1, h + 3, trim[2]); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.dot(x + i, y + j, j < 2 ? glass[1] : (i + j) % 11 > 5 && (i + j) % 11 < 9 ? glass[4] : glass[lit ? 3 : 2]); p.rect(x + (w >> 1), y, 1, h, trim[4]); p.rect(x, y + (h >> 1), w, 1, trim[4]); p.rect(x - 3, y + h + 2, w + 6, 1, trim[4]); p.rect(x - 3, y + h + 3, w + 6, 1, red[0]); };
  window(49, 89, 8, 10);
  p.rect(73, 84, 18, 30, trim[2]); for (let y = 86; y < 113; y++) for (let x = 75; x < 89; x++) p.dot(x, y, T('#5c7c6c')[x === 81 || x === 82 ? 1 : (x - 75) % 4 === 0 ? 4 : 3]); p.rect(77, 89, 10, 7, glass[lit ? 4 : 2]); p.rect(81, 89, 1, 7, T('#5c7c6c')[2]); p.dot(86, 102, C('#f0c860')); p.dot(86, 103, C('#a07030'));
  // the wing: its gable looks at you, so its roof is only two slopes
  for (let y = 47; y < 84; y++) { const k = (y - 47) / 37, l = 124 - k * 27, r = 124 + k * 27; for (let x = Math.round(l); x < r; x++) p.dot(x, y, wall(x, y, 30, 118)); }
  poly(p, [[101, 82], [148, 82], [148, 119], [101, 120]], (x, y) => wall(x, y, 60, 119, x > 142 ? 1 : 0));
  const slope = (s: number) => { for (let i = 0; i <= 31; i++) { const x = 124 + s * i, y = 43 + i * 1.24, th = 12; for (let j = 0; j < th; j++) { const Y = Math.round(y - th + j), row = Math.floor((i * 0.5 + j) / 4), k = cell(Math.floor((i + (row % 2) * 3) / 6), row, 33 + s); p.dot(x, Y, (k > 0.9 ? old : roof)[Math.max(1, ((i * 0.5 + j) % 4 < 1 ? 1 : k > 0.66 ? 4 : 3) - (s > 0 ? 1 : 0))]); } for (let j = 0; j < 3; j++) p.dot(x, Math.round(y + j), j === 2 ? red[0] : trim[j ? 3 : 5]); } };
  slope(-1); slope(1); p.rect(123, 31, 3, 12, roof[4]); p.rect(123, 31, 1, 12, roof[5]); p.rect(122, 42, 5, 3, trim[4]); for (const [x, y] of [[121, 31], [122, 30], [126, 31]]) p.dot(x, y, roof[1]);
  p.rect(120, 60, 8, 8, trim[3]); p.rect(121, 61, 6, 6, glass[lit ? 3 : 2]); p.rect(124, 61, 1, 6, trim[4]); p.rect(119, 68, 10, 1, trim[4]); // a window under the roof
  window(113, 90, 19, 14); p.rect(107, 87, 4, 19, T('#5c7c6c')[3]); p.rect(107, 87, 1, 19, T('#5c7c6c')[4]); for (let y = 90; y < 104; y += 3) p.rect(107, y, 4, 1, T('#5c7c6c')[2]); // only one shutter is left
  for (let i = 0; i < 21; i += 2) { const k = hash(i, 44); p.rect(112 + i, 106 - (k > 0.5 ? 1 : 0), 2, 3, C(k > 0.5 ? '#5c9444' : '#487c40')); if (k > 0.45) p.dot(112 + i, 104, C(k > 0.75 ? '#f0b840' : '#e07868')); } p.rect(111, 108, 23, 3, wood[3]); p.rect(111, 108, 23, 1, wood[4]); p.rect(111, 110, 23, 1, wood[1]);
  for (const [x, t0, f] of [[101, 84, 120], [146, 84, 119], [44, 78, 115]]) { p.rect(x, t0, 2, f - t0, trim[3]); p.rect(x, t0, 1, f - t0, trim[4]); }
  // the porch, one post not quite straight, boards worn pale where people step
  poly(p, [[62, 79], [101, 79], [102, 88], [58, 88]], (x, y) => shingle(x, y, 79)); line(p, 58, 88, 102, 88, C('#30283c')); line(p, 59, 87, 101, 87, trim[2]);
  for (let y = 111; y < 121; y++) for (let x = 59; x < 101; x++) p.dot(x, y, y < 117 ? grey[y === 111 ? 1 : (y - 111) % 3 === 0 ? 2 : x > 72 && x < 92 && cell(x >> 2, y, 7) > 0.3 ? 5 : 4] : y === 117 ? grey[5] : y === 118 ? grey[3] : C('#30242c'));
  line(p, 61, 89, 60, 116, trim[4], 1); line(p, 62, 89, 61, 116, trim[2], 1); line(p, 63, 89, 62, 116, trim[1], 1); p.rect(98, 89, 1, 28, trim[4]); p.rect(99, 89, 1, 28, trim[2]);
  p.rect(74, 118, 17, 4, stone[2][3]); p.rect(74, 118, 17, 1, stone[2][5]); p.rect(75, 122, 15, 1, stone[2][1]); // a flat stone for a step
  line(p, 95, 92, 93, 112, C('#c83c38')); line(p, 96, 90, 95, 92, C('#c83c38')); line(p, 91, 95, 92, 112, C('#6c4430')); // two rods lean by the door
  p.rect(66, 105, 7, 5, T('#8c9ca8')[3]); p.rect(66, 105, 7, 1, T('#8c9ca8')[5]); p.rect(72, 106, 1, 4, T('#8c9ca8')[1]); p.rect(65, 91, 3, 4, C(lit ? '#fff0a0' : '#e0c070')); p.rect(65, 90, 3, 1, C('#38303c')); p.rect(65, 95, 3, 1, C('#38303c')); // a pail, a lantern
  // the stones it stands on: the ground falls away to the right, so more of them show there
  for (const [x, y, r, k] of [[104, 121, 3.4, 0], [110, 122, 3, 2], [116, 122.5, 3.8, 1], [123, 122.5, 3.4, 0], [130, 123, 4, 2], [137, 122.5, 3.2, 1], [143, 123, 4, 0], [148, 122, 2.6, 2], [47, 116.6, 3, 1], [53, 117, 3.4, 0], [57, 117.6, 2.4, 2], [16, 119, 2.6, 2], [41, 117.6, 2.8, 0]]) cobble(p, x, y, r, r * 0.76, stone[k]);
  // moss where the roof stays wet, and the vine that climbs the wing
  for (const [x, y, n] of [[38, 70, 9], [44, 65, 5], [60, 71, 12], [66, 67, 5], [92, 68, 8], [99, 60, 4], [136, 48, 5], [60, 85, 7], [36, 60, 3]]) for (let i = 0; i < n; i++) for (let j = 0; j < 4 - (i % 3); j++) if (cell(i, j, x) > 0.3 && p.at(x + i, y + j)) p.dot(x + i, y + j, moss[j ? 2 : 3 + (i % 2)]);
  const vine = new Pix(p.w, p.h); leafy(vine, [[0, -34, 3, 3], [-3, -28, 3, 4], [1, -22, 4, 4], [-3, -15, 5, 5], [2, -9, 5, 5], [-5, -5, 5, 5], [3, -2, 6, 4]], 149, 121, greens('#548844'), 91); p.put(vine, 0, 0);
  edge(p, C('#38303c')); return p;
}

/** A big old tree, wider than high, its trunk split low down. */
const OAK: Lump[] = [[-27, 6, 10, 8], [26, 8, 11, 8], [-15, 13, 12, 8], [14, 15, 12, 8], [0, 14, 11, 8], [-24, -7, 11, 9], [25, -5, 12, 10], [-9, 2, 12, 10], [13, 3, 12, 10], [-15, -17, 12, 9], [15, -18, 12, 9], [1, -10, 13, 10], [-2, -25, 12, 8], [-19, 3, 7, 6]];
function oak(v: number): Pix {
  const p = new Pix(84, 96), w = T('#745440'), cx = 42; for (let y = 56; y < 94; y++) { const k = (y - 56) / 38, f = Math.max(0, y - 85) * 1.1 + Math.max(0, 66 - y) * 0.7, a = Math.round(cx - 6 - f + k), z = Math.round(cx + 6 + f * 1.2 + k); for (let x = a; x < z; x++) { const u = (x - a) / (z - a), n = soft(x / 1.7, y / 7, 71); p.dot(x, y, y < 66 ? w[1] : w[u < 0.14 ? 4 : u > 0.76 ? 1 : n > 0.64 ? 2 : n < 0.3 ? 4 : 3]); } }
  leafy(p, OAK, cx, 38, greens('#5c9040'), 7 + v, v > 0); return p;
}
/** Trees that grow in the open or at the edge of the wood, each its own size and shape. */
function sapling(v: number): Pix { const p = new Pix(26, 36), w = T('#8c6c48'); p.limb(13, 34, 13 + (v % 2 ? 1 : -1), 18, 2, 1, w); leafy(p, v % 2 ? [[-3, 3, 5, 5], [4, 4, 5, 4], [0, -4, 5, 6]] : [[0, 5, 6, 5], [0, -2, 5, 5], [0, -8, 4, 4]], 13, 15, greens(['#74a044', '#5c9444', '#84a448'][v % 3]), v + 3); return p; }
function shrub(v: number): Pix { const p = new Pix(38, 24); leafy(p, [[[-9, 4, 6, 5], [8, 5, 7, 5], [-1, 0, 7, 6], [2, 6, 6, 4]], [[-10, 5, 5, 4], [0, 2, 8, 7], [9, 5, 6, 5], [-5, 6, 5, 4]], [[-4, 3, 6, 6], [5, 5, 5, 5], [10, 7, 4, 3]]][v % 3] as Lump[], 19, 13, greens(['#548844', '#6c9444', '#4c8048'][v % 3]), v + 20, v % 2 > 0); if (v % 3 === 1) for (const [x, y] of [[12, 12], [17, 9], [22, 13], [27, 15], [15, 17]]) p.dot(x, y, C('#d8584c')); return p; }
function fern(v: number): Pix { const p = new Pix(24, 16), t = greens(v % 2 ? '#64983c' : '#548c44'); for (const [a, l] of [[-1, 10], [-0.55, 9], [-0.1, 8], [0.4, 9], [0.9, 10]]) for (let i = 0; i < l; i++) { const k = i / l, x = 12 + Math.sin(a) * i * 1.1, y = 14 - Math.cos(a) * i * 1.2 + k * k * 5 * Math.abs(a); p.dot(x, y, t[k > 0.6 ? 4 : 3]); if (i > 1) { p.dot(x - 1, y + 1, t[2]); if (i % 2) p.dot(x + 1, y - 1, t[4]); } } return p; }
/** Weeds that nobody pulls: what grows where a wall meets the ground. */
function weeds(v: number): Pix { const p = new Pix(22, 16), t = greens(v % 3 === 1 ? '#7c9c44' : '#548c3c'); for (const [x, h, l] of [[4, 5, -1], [6, 8, -0.6], [8, 6, 0.4], [10, 11, -0.3], [12, 7, 0.6], [14, 9, 0.9], [17, 5, 1.2], [9, 4, -1.4]].slice(v % 2, 8 - (v % 3))) for (let i = 0; i < h; i++) p.dot(x + l * (i / h) ** 2 * 3, 14 - i, t[i > h - 3 ? 4 : i < 2 ? 1 : 3]); if (v % 3 === 0) for (const [x, y] of [[9, 3], [14, 6]]) { p.rect(x, y, 2, 2, C('#e8dcf0')); p.dot(x, y, C('#b08cc8')); } return p; }
/** Smoke from the chimney, thinner the higher it gets. */
function smoke(f: number): Pix { const p = new Pix(34, 40), t = T('#c4ccc8'), puff = (x: number, y: number, r: number) => { for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) if (Math.hypot(a, b * 1.2) < r) p.dot(x + a, y + b, t[a + b < -r * 0.5 ? 5 : a + b > r * 0.8 ? 3 : 4]); }; for (let i = 0; i < 4; i++) { const u = (i + f / 4) / 4, x = 6 + u * u * 19, y = 37 - u * 32; if (u < 0.6) { puff(x, y, 1.6 + u * 4); if (u > 0.2) puff(x + 3, y + 2, 1 + u * 3); } else { const q = (1 - u) * 5; puff(x - 2, y, q + 0.6); puff(x + 3, y - 2, q); } } return p; }
function woodpile(): Pix {
  const p = new Pix(36, 26), b = T('#8c6440'), c = T('#d8ac74'); p.rect(3, 6, 2, 18, b[2]); p.rect(30, 8, 2, 16, b[2]);
  const L: [number, number, number][] = [[7, 21, 3], [13, 22, 2.6], [18.4, 21, 3], [24, 21.6, 2.8], [28.6, 21, 2.2], [9.6, 16.4, 2.6], [15.4, 16.6, 3], [21.4, 16.4, 2.6], [26.4, 16.6, 2.6], [7, 12.4, 2.2], [12.4, 11.6, 2.6], [18, 11.8, 2.4], [23.4, 12, 2.6]];
  for (const [x, y, r] of L) for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const d = Math.hypot(i, j); if (d <= r + 0.3) p.dot(x + i, y + j, d > r - 0.7 ? b[i + j < 0 ? 3 : 1] : d < 0.8 ? c[2] : c[i + j < 0 ? 4 : 3]); }
  poly(p, [[1, 7], [4, 2], [35, 5], [34, 10]], (x, y) => T('#8c9088')[(x + y) % 7 === 0 ? 2 : y < 5 ? 4 : 3]); cobble(p, 12, 4, 2.2, 1.6, T('#a49c90')); edge(p, b[0]); return p;
}
function stump(): Pix { const p = new Pix(24, 22), b = T('#7c5838'), c = T('#d8ac74'), s = T('#a0a8b0'); for (let y = 12; y < 20; y++) p.rect(4 - (y > 17 ? 1 : 0), y, 13 + (y > 17 ? 2 : 0), 1, b[y > 17 ? 2 : 3]); p.rect(14, 12, 3, 8, b[1]); for (let y = -3; y <= 3; y++) for (let x = -7; x <= 7; x++) { const d = Math.hypot(x / 6.8, y / 3.2); if (d < 1) p.dot(10 + x, 11 + y, d > 0.86 ? b[2] : Math.abs(d - 0.5) < 0.1 ? c[2] : c[4]); } line(p, 12, 10, 20, 2, T('#b48450')[3], 2); p.rect(9, 7, 5, 4, s[3]); p.rect(9, 7, 5, 1, s[5]); p.rect(8, 8, 1, 3, s[4]); edge(p, b[0]); return p; }
function barrel(): Pix { const p = new Pix(16, 21), b = T('#8c6440'), i = T('#6c747c'); for (let y = 4; y < 20; y++) { const w = 5.4 + Math.sin(((y - 4) / 15) * 3.14) * 1.4; for (let x = -7; x <= 7; x++) if (Math.abs(x) <= w) p.dot(8 + x, y, (y === 7 || y === 15 ? i : b)[x < -3 ? 4 : x > 3 ? 1 : (x + 9) % 3 === 0 ? 2 : 3]); } for (let y = -2; y <= 2; y++) for (let x = -5; x <= 5; x++) if (Math.hypot(x / 5.4, y / 2.2) < 1) p.dot(8 + x, 4 + y, C(y < 0 ? '#3c6c74' : x < -1 ? '#8cc0c4' : '#548c94')); edge(p, b[0]); return p; }
/** The washing, on a line between two poles that lean. */
function washing(sway: number): Pix {
  const p = new Pix(66, 40), w = T('#8c7454'); line(p, 5, 6, 4, 38, w[4]); line(p, 6, 6, 5, 38, w[2]); line(p, 60, 4, 62, 37, w[4]); line(p, 61, 4, 63, 37, w[2]); const y = (x: number) => 7 + Math.sin(((x - 5) / 56) * 3.14) * 5 - (x - 5) / 30; for (let x = 5; x < 61; x++) p.dot(x, y(x), C('#d8ccb8'));
  const s = T('#ece4d4'), hang = (x0: number, wd: number, h: number, t: Tones, f: (u: number, j: number) => boolean) => { for (let i = 0; i < wd; i++) for (let j = 0; j < h; j++) if (f(i, j)) p.dot(x0 + i + (j > h * 0.5 ? sway : 0), y(x0 + i) + 1 + j, t[(i + (j >> 2)) % 6 === 0 ? 2 : i < 2 ? 5 : i > wd - 3 ? 2 : j < 2 ? 4 : 3]); };
  hang(10, 15, 18, s, (_u, j) => j < 17 || _u % 5 < 3); hang(29, 11, 13, T('#c4503c'), (u, j) => (j < 5 ? true : u > 1 && u < 9)); hang(44, 9, 15, T('#4c70a0'), (u, j) => j < 5 || u < 4 || u > 4); hang(55, 3, 5, s, () => true);
  edge(p, C('#4c4048')); return p;
}
const HEN = ['....r..../...www.../...wkwo../w..wwwr../wwwwwww../.wwwwww../..wwww.../...y.y...', '........./w......../ww.www.../wwwwwww../.wwwwwwr./..wwwwkw./...y.ywo./...y.y..o'];
function hen(v: number, f: number): Pix { const p = new Pix(12, 12), c = v % 2 ? { w: '#b87444', r: '#d84840', k: '#2c2434', o: '#f0b040', y: '#d89038' } : { w: '#f4ecdc', r: '#d84840', k: '#2c2434', o: '#f0b040', y: '#d89038' }; stamp(p, HEN[f % 2], c, 1, 2, v % 3 > 1); edge(p, C(v % 2 ? '#5c3424' : '#6c6058')); return p; }
function skiff(moored: boolean): Pix {
  const p = new Pix(54, 26), h = T(moored ? '#6c8c84' : '#94704c'), w = T('#b48c60');
  if (!moored) { for (let x = 0; x < 48; x++) { const k = x / 47, H = 13 * Math.min(1, Math.sin(Math.min(1, k * 1.7 + 0.05) * 1.57)) - (k > 0.7 ? (k - 0.7) * 7 : 0); for (let j = 0; j < H; j++) { const u = j / H, n = Math.floor(u * 4), d = u * 4 - n; p.dot(4 + x, 21 - j, x > 45 ? h[1] : j > H - 2 ? w[5] : d < 1 / Math.max(2, H / 4) ? h[1] : (cell(n, 3, x > 26 ? 5 : 4) > 0.5 ? h[4] : h[3])); } if (x > 4 && x < 46 && x % 9 === 0) p.dot(4 + x, 15, h[1]); } p.rect(3, 21, 49, 1, w[3]); p.rect(12, 22, 5, 3, h[1]); p.rect(39, 22, 5, 3, h[1]); edge(p, h[0]); return p; } // upside down, on two blocks
  for (let y = -9; y <= 9; y++) for (let x = -24; x <= 24; x++) { const n = Math.abs(x > 0 ? (x / 24) ** 2.2 : (x / 22) ** 6), r = 8.6 * Math.sqrt(Math.max(0, 1 - n)); if (Math.abs(y) > r) continue; const d = r - Math.abs(y), rim = d < 2 || x < -20; p.dot(26 + x, 12 + y, rim ? w[y < 0 ? 5 : 4] : y < -3 ? h[1] : (x + 60) % 6 === 0 ? h[2] : h[3]); }
  for (const x of [16, 32]) { p.rect(x, 6, 4, 13, w[3]); p.rect(x, 6, 1, 13, w[5]); p.rect(x + 3, 6, 1, 13, w[1]); } line(p, 10, 17, 40, 8, T('#d0a870')[4], 2); for (let x = 5; x < 48; x++) for (let y = 22; y > 12; y--) if (p.at(x, y)) { p.dot(x, y + 1, h[2]); p.dot(x, y + 2, h[1]); break; } edge(p, h[0]); return p;
}
function gear(v: number): Pix {
  const p = new Pix(30, 26), w = T('#8c6440'), m = T('#8c9ca8');
  if (v === 0) { p.rect(3, 14, 9, 9, m[3]); p.rect(3, 14, 2, 9, m[4]); p.rect(10, 14, 2, 9, m[1]); p.rect(3, 13, 9, 3, C('#4c8c94')); p.rect(3, 13, 9, 1, m[5]); p.dot(6, 14, C('#c8e8e0')); for (let i = 0; i < 9; i++) p.dot(3 + i, 12 - Math.sin((i / 8) * 3.14) * 5, m[1]); p.rect(16, 16, 11, 7, T('#4c8c6c')[3]); p.rect(16, 16, 11, 2, T('#4c8c6c')[5]); p.rect(16, 19, 11, 1, T('#4c8c6c')[1]); p.rect(20, 14, 4, 1, m[1]); p.rect(20, 19, 2, 2, C('#f0c860')); } // a minnow bucket and a tackle box
  else { for (let i = 0; i < 17; i++) p.rect(20 + Math.round(i * 0.35), 7 + i, 2, 1, w[i % 5 ? 3 : 2]); for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const d = Math.hypot(x / 6.6, y / 6.4); if (d < 1) { if (d > 0.8) p.dot(15 + x, 9 + y, m[x + y < 0 ? 5 : 3]); else if ((x + y + 20) % 3 === 0 || (x - y + 20) % 3 === 0) p.dot(15 + x, 9 + y, C('#d8d0b8')); } } } // a landing net
  edge(p, C('#38303c')); return p;
}
function scarecrow(): Pix { const p = new Pix(30, 40), w = T('#7c5838'), s = T('#d8b060'); line(p, 15, 12, 15, 38, w[3], 1); line(p, 16, 12, 16, 38, w[1]); line(p, 3, 17, 27, 15, w[3], 1); poly(p, [[6, 15], [24, 14], [25, 19], [20, 20], [21, 29], [10, 30], [11, 20], [5, 20]], (x, y) => T('#5c78a0')[x < 10 ? 4 : x > 19 ? 2 : (x + y) % 7 === 0 ? 2 : 3]); p.rect(12, 6, 8, 8, s[4]); p.rect(18, 7, 2, 7, s[2]); p.dot(14, 9, w[0]); p.dot(17, 9, w[0]); p.rect(14, 12, 4, 1, w[1]); p.rect(8, 5, 16, 2, T('#8c5c3c')[3]); p.rect(11, 1, 10, 4, T('#8c5c3c')[4]); p.rect(11, 4, 10, 1, C('#c83c38')); for (const [x, y] of [[4, 20], [5, 22], [26, 19], [25, 21], [11, 31], [14, 32], [18, 31], [20, 32]]) p.rect(x, y, 1, 3, s[4]); edge(p, C('#3c3040')); return p; }
function mailbox(): Pix { const p = new Pix(16, 24), w = T('#7c5838'), m = T('#8c9ca4'); line(p, 8, 10, 7, 23, w[3], 1); line(p, 9, 10, 8, 23, w[1]); p.rect(2, 4, 11, 7, m[3]); p.rect(3, 3, 9, 1, m[5]); p.rect(2, 4, 11, 1, m[4]); p.rect(11, 5, 2, 6, m[1]); p.rect(12, 1, 1, 5, C('#c83c38')); p.rect(12, 1, 3, 2, C('#e4604c')); edge(p, C('#38303c')); return p; }
/** Split rails along a line of posts, none of them straight, one rail on the ground. `v` picks the run. */
export const RUNS: Pt[][] = [[[0, 4], [17, 3], [31, 5], [49, 4], [63, 7], [80, 6], [95, 9]], [[0, 0], [14, 4], [30, 6]], [[0, 5], [16, 2], [30, 3], [46, 0]]];
function rails(v: number): Pix {
  const run = RUNS[v], p = new Pix(run.at(-1)![0] + 12, 32), t = T('#a08868'); run.forEach(([x, y], i) => { const n = run[i + 1]; if (n) for (const [h, d] of [[11, 0], [17, 1]]) { const fall = v === 0 && i === 3 && d === 0; for (let k = 0; k <= n[0] - x; k++) { const u = k / (n[0] - x), Y = y + h + (n[1] - y) * u + (fall ? u * 10 : Math.sin(u * 3) * 0.7); p.dot(x + 6 + k, Y, t[5]); p.dot(x + 6 + k, Y + 1, t[(k + i) % 8 === 0 ? 2 : 3]); p.dot(x + 6 + k, Y + 2, t[1]); } } });
  run.forEach(([x, y], i) => { const l = [0, 1, 0, -1, 0, 1, 0][i], H = [17, 15, 18, 16, 17, 14, 17][i]; for (let j = 0; j < H; j++) { const X = x + 4 + Math.round((l * (H - j)) / 9), Y = y + 24 - j; p.rect(X, Y, 4, 1, t[3]); p.dot(X, Y, t[5]); p.dot(X + 3, Y, t[1]); if (j === H - 1) p.rect(X, Y, 4, 1, t[4]); } });
  const s = p.d.slice(); for (let y = 1; y < p.h; y++) for (let x = 0; x < p.w; x++) if (!s[y * p.w + x] && s[(y - 1) * p.w + x]) p.dot(x, y, t[0]); return p;
}
const DUCKS = ['...gg.../..gkgyy./b..g..../bbwbbb../.bbbbbb.', '...bb.../..bkbyy./b..b..../bbbbbb../.bbbbbb.'];
function duck(v: number): Pix { const p = new Pix(14, 10); stamp(p, DUCKS[v % 2], v % 2 ? { b: '#a07850', k: '#2c2434', y: '#d89038' } : { g: '#2c7c54', k: '#101820', y: '#f0b838', b: '#94785c', w: '#d8c8b0' }, 2, 2, v > 1); for (let i = 0; i < 12; i++) if (i % 5 !== 2) p.dot(1 + i, 8, C('#b8dcc8')); return p; }
function cabbage(v: number): Pix { const p = new Pix(14, 12), t = greens(v % 3 === 2 ? '#94a848' : '#6ca45c'); if (v % 4 === 3) { const o = T('#dc8838'); for (let y = -4; y <= 4; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x / 5.2, y / 4); if (d < 1) p.dot(7 + x, 7 + y, o[Math.abs(x) === 3 || x === 0 ? 2 : x < -1 && y < 1 ? 4 : 3]); } p.rect(7, 2, 1, 2, t[2]); edge(p, o[0]); return p; } leafy(p, [[-3, 2, 3, 3], [3, 2, 3, 3], [0, 0, 4, 3]], 7, 6, t, v); return p; }
function sunflower(v: number): Pix { const p = new Pix(13, 30), t = T('#44742c'), y = T('#f0b830'); p.limb(6, 28, 6 + (v % 3) - 1, 8 + (v % 2) * 3, 1, 1, t); for (const [a, s] of [[22, -1], [18, 1], [14, -1]]) for (let i = 0; i < 4; i++) p.rect(6 + s * (i + 1), a - i + (i > 2 ? 1 : 0), 1, 2, t[i < 2 ? 3 : 4]); const cx = 6 + (v % 3) - 1, cy = 6 + (v % 2) * 3; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const d = Math.hypot(i, j); if (d < 4.3 && (d < 3.2 || (i * 3 + j * 5 + 40) % 3)) p.dot(cx + i, cy + j, d < 2 ? C(d < 1 ? '#8c5828' : '#5c3820') : y[i + j < 0 ? 5 : 3]); } return p; }

const pics = new Map<string, Pix>();
/** A picture of something on the farm. */
export function farmThing(kind: string, v: number, frame: number, lit: boolean): Pix | null {
  const moves = kind === 'wash' ? frame % 2 : kind === 'hen' ? (Math.floor(frame / (3 + v)) + v) % 2 : kind === 'smoke' ? frame % 4 : 0, key = `${kind}${v}${moves}${lit}`, had = pics.get(key); if (had) return had;
  const p = kind === 'house' ? cottage(lit) : kind === 'oak' ? oak(v) : kind === 'sapling' ? sapling(v) : kind === 'shrub' ? shrub(v) : kind === 'fern' ? fern(v) : kind === 'weeds' ? weeds(v) : kind === 'smoke' ? smoke(moves) : kind === 'wood' ? woodpile() : kind === 'stump' ? stump() : kind === 'barrel' ? barrel() : kind === 'wash' ? washing(moves) : kind === 'hen' ? hen(v, moves) : kind === 'boat' ? skiff(v > 0) : kind === 'crow' ? scarecrow() : kind === 'gear' ? gear(v) : kind === 'mail' ? mailbox() : kind === 'rails' ? rails(v) : kind === 'duck' ? duck(v) : kind === 'cabbage' ? cabbage(v) : kind === 'sun' ? sunflower(v) : null;
  if (p) pics.set(key, p); return p;
}

const G = '....................................', row = (l: string, r = ''): string => (l + G).slice(0, 36 - r.length) + r;
const wood = 'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT';
const ROWS = [
  wood, wood, wood, wood,
  row('TTTTTT', 'TTTTTTTTTTTTTTTT'), row('TTTTTT', 'TTTTTTTTTTTTTTTT'), row('TTTT', 'TTTTTT'), row('TTTT', 'TTTTTT'), row('TTTT', 'TTTT'), row('TTTT', 'TTTT'), row('TT', 'TTTT'), row('TT', 'TTTT'), row('TT', 'TTTTTT'), row('TT', 'TTTTTT'),
  row('TT'), row('TT'), row('TTTT', 'TTTT'), row('TTTT', 'TTTT'), row('TT', 'TTTT'), row('TT', 'TTTT'),
  row('TT................~~~~~~', 'TTTTTT'), row('TT..............~~~~~~~~~~', 'TTTTTT'), row('TT............~~~~~~~~~~~~~', 'TTTTTT'), row('TT..........~~~~~~~~~~~~~~~', 'TTTTTT'),
  row('TT.........~~~~~~~~~~~~~~~~~ww', 'TTTT'), row('TT........~~~~~~~~~~~~~~~~~~ww', 'TTTT'), row('TT......DDDDDDD~~~~~~~~~~~~~ww'), row('TT.......~~~~~~~~~~~~~~~~~~~wwW~~~~~'), row('TT.......~~~~~~~~~~~~~~~~~~~wwW~~~~~'), row('TT........~~~~~~~~~~~~~~~~~~ww'), row('TTTT.......~~~~~~~~~~~~~~~~~ww', 'TTTT'), row('TTTT......~~~~~~~~~~~~~~~~~~', 'TTTT'),
  row('TT.......~~~~~~~~~~~~~~~~~~', 'TTTT'), row('TT.......~~~~~~~~~~~~~~~~~', 'TTTT'), row('TT........~~~~~~~~~~~~~~~', 'TTTT'), row('TT..........~~~~~~~~~~~', 'TTTT'), row('TTTT..........~~~~~~', 'TTTT'), row('TTTT', 'TTTT'), row('TTTT', 'TTTT'), row('TTTT', 'TTTT'), row('TTTTTT', 'TTTTTT'), row('TTTTTT', 'TTTTTT'), wood, wood,
];
const at = (kind: string, x: number, y: number, v = 0, over = 0): Prop => ({ kind, x, y, v, over });
export const FARM: Hand = {
  rows: ROWS,
  ways: [
    [[592, 240, 27], [505, 235, 24], [420, 247, 27], [345, 238, 22], [276, 233, 25], [226, 225, 30], [184, 212, 26], [176, 200, 18]],
    [[214, 228, 15], [190, 250, 12], [192, 282, 14], [180, 314, 11], [146, 342, 13], [130, 378, 11], [126, 420, 17]],
    [[122, 426, 13], [104, 470, 10], [112, 524, 11], [150, 578, 12], [226, 606, 13], [326, 612, 10], [424, 592, 13], [474, 540, 11], [482, 470, 12], [486, 400, 11], [474, 330, 13], [442, 286, 12], [424, 250, 18]],
  ],
  /** where feet, hens and barrows wore the grass thin: middle, reach, how much */
  worn: [[176, 214, 46, 17, 0.62], [173, 203, 17, 9, 0.9], [98, 208, 26, 7, 0.4], [128, 222, 30, 13, 0.44], [238, 208, 20, 9, 0.34], [106, 214, 18, 9, 0.4], [270, 262, 60, 9, 0.24], [128, 424, 24, 17, 0.6], [104, 404, 20, 10, 0.36], [176, 350, 13, 8, 0.24]],
  ledge: { line: [[40, 258], [84, 268], [130, 284], [170, 288], [212, 286], [262, 296], [318, 290], [366, 296], [410, 282], [440, 270]], high: 12, steps: [183, 203] },
  plots: [[312, 199, 27, 15], [404, 160, 62, 34]],
  blooms: [[232, 318, 0], [246, 326, 0], [226, 330, 1], [92, 312, 1], [83, 324, 1], [308, 318, 2], [320, 326, 2], [300, 330, 0], [258, 272, 1], [330, 270, 1], [70, 384, 0], [84, 520, 2], [94, 536, 2], [262, 208, 1], [208, 580, 0], [350, 630, 1], [510, 300, 2]],
  long: [[86, 292, 30, 12], [250, 312, 56, 12], [330, 268, 56, 9], [76, 350, 20, 34], [300, 334, 40, 14], [80, 446, 18, 40], [84, 540, 26, 30], [236, 640, 90, 16], [500, 340, 26, 60], [96, 246, 28, 9], [400, 316, 40, 16]],
  props: [
    at('house', 172, 197), at('oak', 268, 200, 0, 2), at('wood', 98, 207), at('smoke', 175, 70, 0, 130), at('gear', 232, 429, 0, 6), at('gear', 82, 211, 1), at('stump', 121, 226), at('barrel', 252, 201), at('wash', 100, 263), at('hen', 154, 229, 0), at('hen', 167, 236, 1), at('hen', 226, 221, 2), at('hen', 138, 212, 3),
    at('mail', 240, 252), at('rails', 268, 290, 0), at('rails', 146, 285, 2), ...[[96, 196, 0], [110, 195, 4], [130, 196, 1], [203, 200, 3], [214, 201, 5], [226, 201, 2], [84, 208, 1], [110, 209, 2]].map(([x, y, v]) => at('weeds', x, y, v, 3)),
    ...[[292, 196, 0], [303, 194, 3], [315, 197, 1], [327, 195, 2], [297, 206, 4], [309, 208, 7], [321, 207, 5]].map(([x, y, v]) => at('cabbage', x, y, v)), ...[[290, 186, 0], [299, 183, 1], [309, 186, 2], [322, 184, 4]].map(([x, y, v]) => at('sun', x, y, v)),
    at('crow', 398, 176), at('shrub', 82, 288, 0), at('shrub', 104, 296, 2), at('shrub', 300, 314, 1), at('sapling', 74, 306, 1), at('sapling', 330, 316, 0), at('shrub', 232, 206, 2), at('fern', 90, 178, 0), at('fern', 78, 196, 1), at('fern', 316, 172, 0), at('shrub', 86, 168, 1), at('sapling', 338, 182, 2),
    at('O', 262, 340, 4), at('O', 277, 345, 2), at('O', 148, 304, 1), at('S', 146, 398), at('boat', 100, 404, 0), at('boat', 206, 456, 1), at('oak', 62, 506, 1), at('fern', 100, 494, 1), at('shrub', 74, 560, 2), at('sapling', 104, 580, 0),
    ...[[206, 366, 5], [213, 368, 2], [246, 348, 3], [283, 340, 4], [292, 338, 7], [300, 340, 0], [160, 474, 6], [168, 482, 1], [163, 494, 8], [176, 566, 3], [186, 572, 9], [196, 574, 2], [420, 372, 4], [430, 380, 6], [396, 560, 5], [384, 568, 1]].map(([x, y, v]) => at('r', x, y, v)),
    ...[[212, 520, 0], [236, 532, 1], [196, 536, 2], [222, 550, 3], [250, 516, 4], [262, 548, 5], [330, 400, 1], [350, 392, 0]].map(([x, y, v]) => at('l', x, y, v)), at('duck', 262, 420, 0), at('duck', 278, 427, 1), at('duck', 289, 421, 3), at('L', 316, 366),
    ...Array.from({ length: 40 }, (_, i): Prop | null => (hash(i, 5) < 0.1 || (i % 8 === 3 && i > 15 && i < 32) ? null : at('c', 352 + (i % 8) * 14 + Math.round((hash(i, 6) - 0.5) * 5) + (i >> 3) * 2, 128 + (i >> 3) * 19 + Math.round((hash(i, 7) - 0.5) * 5), i))).filter((q): q is Prop => !!q),
  ],
};
