// The walkable map from above, in the same colours and light as the fishing
// scenes. The ground and the water are painted once; trees, buildings and
// reeds are cut-outs that the walker can pass in front of and behind.
import { DECKS, MAP, PATHS, POND, THINGS, pondDepth, riverDepth, riverHalf, riverX, rnd, type Kind, type Thing } from '../data/world.ts';
import type { Time } from '../data/tackle.ts';
import { mix } from '../art/color.ts';
import { C, Pix, T, blend, dither, hash, stamp, type Grade, type Tones } from './pix.ts';
import { AIR, SEA, pine, tree } from './scenery.ts';

/** Seen from above there is far more green, and the sunset of the fishing scenes would turn it brown. */
export const LIGHT: Record<Time, Grade> = { ...AIR, dawn: [0.98, 0.92, 0.84, 14, 4, 10], dusk: [0.86, 0.8, 0.84, 10, -6, 28] };

const { w: W, h: H } = MAP;
const LAT = Float32Array.from({ length: 4096 }, (_, i) => rnd(i, 77));
/** Smooth randomness over an area, 0 to 1. */
function cloudy(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), at = (i: number, j: number) => LAT[(((yi + j) & 63) << 6) | ((xi + i) & 63)];
  return (at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) + (at(0, 1) * (1 - a) + at(1, 1) * a) * b;
}
const WATER: Record<string, string[]> = { pond: ['#a8c890', '#74b08c', '#4c9880', '#387f74', '#286c68', '#1c5c5c'], creek: ['#c4e8d0', '#8cd4c8', '#5cb4b0', '#48a0a4', '#388c98', '#2c7888'] };
/** Deep enough for the darkest water. */
const DEEP: Record<string, number> = { pond: 62, creek: 44 };
/** How much of the bank you see where the land is behind the water. */
const BANK = 6;

/** ground with holes where the water is, the water, and the foam along the shore in a few frames */
export interface Land { ground: HTMLCanvasElement; water: HTMLCanvasElement; foam: HTMLCanvasElement[]; time: Time }
interface Raw { ground: Pix; water: Pix; foam: Pix[] }
let raw: Raw | null = null, last: Land | null = null, job: Generator<void, Raw> | null = null;

/** Painted in small pieces, so it can be done quietly while the title shows. */
function* paintGround(): Generator<void, Raw> {
  const ground = new Pix(W, H), water = new Pix(W, H), foam = [0, 1, 2, 3].map(() => new Pix(W, H)), D = new Float32Array(W * H).fill(-40), way = new Float32Array(W * H).fill(99), wood = new Float32Array(W * H);
  /** the patches in grass and paths are only a little lighter or darker than the rest */
  const calm = (t: Tones, k: number): Tones => [t[0], t[1], blend(t[3], t[2], k), t[3], blend(t[3], t[4], k * 0.9), t[5]], g = calm(T('#78b04c'), 0.5), forest = calm(T('#549048'), 0.55), e = calm(T('#d0a870'), 0.45), mud = T('#94704c'), rimmed = T('#d0a870')[2], gravel = T('#b8ac90'), soil = T('#8c6440');
  for (let y = 0; y < H; y++) {
    const cx = riverX(y), hw = riverHalf(y) + 12;
    for (let x = Math.max(0, Math.floor(cx - hw)); x < Math.min(W, cx + hw); x++) D[y * W + x] = riverDepth(x, y);
    if (Math.abs(y - POND.y) < POND.ry * 1.35) for (let x = 60; x < 440; x++) D[y * W + x] = Math.max(D[y * W + x], pondDepth(x, y));
    if (y % 24 === 0) yield;
  }
  for (const l of PATHS) for (let i = 1; i < l.length; i++) {
    const [ax, ay] = l[i - 1], [bx, by] = l[i], dx = bx - ax, dy = by - ay, q = dx * dx + dy * dy;
    for (let y = Math.max(0, Math.min(ay, by) - 16); y < Math.min(H, Math.max(ay, by) + 16); y++) for (let x = Math.max(0, Math.min(ax, bx) - 16); x < Math.min(W, Math.max(ax, bx) + 16); x++) {
      const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / q)), d = Math.hypot(x - ax - dx * k, y - ay - dy * k);
      if (d < way[y * W + x]) way[y * W + x] = d;
    }
    yield;
  }
  // the grass is darker and cooler under the trees
  for (const t of THINGS) if (t.kind === 'oak' || t.kind === 'pine' || t.kind === 'birch') for (let j = -26; j < 24; j++) for (let i = -30; i < 30; i++) { const x = t.x + i, y = t.y + j; if (x >= 0 && y >= 0 && x < W && y < H) wood[y * W + x] += Math.max(0, 1 - Math.hypot(i / 30, j / 24)) * 0.8; }
  const seen = new Int16Array(W).fill(-99), lut = Object.fromEntries(Object.entries(WATER).map(([k, v]) => [k, Array.from({ length: 11 }, (_, i) => { const p = (i / 10) * 5, a = Math.min(4, Math.floor(p)); return C(mix(v[a], v[a + 1], p - a)); })]));
  yield;
  for (let y = 0; y < H; y++) { if (y % 6 === 0) yield; for (let x = 0; x < W; x++) {
    const at = y * W + x, d = D[at], creek = x > 440, r = dither(x, y);
    if (d <= 0) {
      seen[x] = y;
      const n = cloudy(x / 34, y / 26) * 0.62 + cloudy(x / 9 + 30, y / 7) * 0.38, f = Math.min(1, wood[at]), dark = f > 0.42 + r * 0.3 ? forest : g;
      let c = dark[n + (r - 0.5) * 0.12 < 0.36 ? 2 : n + (r - 0.5) * 0.12 < 0.66 ? 3 : 4];
      const p = way[at] + (cloudy(x / 7, y / 7 + 9) - 0.5) * 6;
      if (p < 9.5) { const m = cloudy(x / 12 + 5, y / 8) + (r - 0.5) * 0.3; c = p > 8.2 ? rimmed : m < 0.36 ? e[2] : m > 0.7 ? e[4] : e[3]; if (rnd(x, y) > 0.988) c = e[1]; } else if (p < 10.8) c = dark[2];
      if (x > 288 && x < 432 && y > 124 && y < 240) { const q = (y - 124 + (cloudy(x / 8, y / 8) - 0.5) * 3 + 27) % 27; c = soil[q < 5 ? 4 : q < 14 ? 3 : q < 22 ? 2 : 1]; }
      const rim = creek ? 7 + cloudy(x / 10, y / 10) * 9 - 4 : 3.5 + cloudy(x / 8, y / 8) * 3;
      if (d > -rim) { const b = creek ? gravel : mud, m = cloudy(x / 3, y / 3 + 7); c = d > -1.2 ? b[2] : b[m > 0.66 ? 4 : m < 0.3 ? 2 : 3]; }
      ground.d[at] = c;
      continue;
    }
    const gap = y - seen[x];
    if (gap <= BANK) { const b = creek ? T('#94846c') : mud; ground.d[at] = b[gap <= 1 ? 4 : gap <= 3 ? 3 : gap <= 5 ? 2 : 1]; if (rnd(x >> 1, y) > 0.86) ground.d[at] = b[gap <= 3 ? 4 : 1]; continue; }
    const s = creek ? 'creek' : 'pond', k = Math.min(10, Math.max(0, (d / DEEP[s]) * 10 + (cloudy(x / 14, y / 11 + 20) - 0.5) * 2.6 + r - 0.5));
    let c = lut[s][Math.round(k)];
    if (!creek) { const m = cloudy(x / 9 + 11, y / 6); if (d < 30 && m > 0.62) c = blend(c, C('#3c7c50'), 0.35); }
    if (gap < BANK + 5) c = blend(c, C('#183c4c'), 0.34); // the shadow of the bank
    water.d[at] = c;
    const near = Math.min(d, gap - BANK), wob = cloudy(x / 9, y / 9) * 6.28;
    foam.forEach((q, i) => { const a = Math.sin(wob * 2 + (i / 4) * 6.2832), line = 1.5 + a * 0.8; if (near < line) q.d[at] = 0xd8ffffff; else if (near > 3.4 + a && near < 4.3 + a && cloudy(x / 5, y / 5) > 0.42) q.d[at] = 0x66ffffff; });
  } }
  yield;
  // stones on the bed of the creek, seen through the shallows
  for (let j = 0; j * 6 < H; j++) for (let i = 0; i < 22; i++) {
    const y = j * 6 + rnd(i, j) * 6, x = riverX(y) + (i - 11) * 6 + rnd(i, j + 99) * 6, d = D[Math.round(y) * W + Math.round(x)];
    if (!(d > 3) || rnd(i, j + 200) > (d < 18 ? 0.75 : 0.22)) continue;
    const stone = T(['#a8a090', '#8c9490', '#b89c78', '#74808c'][Math.floor(rnd(i, j + 300) * 4)]), rr = 1.6 + rnd(i, j + 400) * 2.2, k = Math.min(0.85, 0.3 + d / 40), p = new Pix(12, 10);
    p.blob(6, 5, rr * 1.25, rr, stone, { rough: 0.1, tex: 0.1 });
    for (let b = 0; b < 10; b++) for (let a = 0; a < 12; a++) { const c = p.d[b * 12 + a], X = Math.round(x) + a - 6, Y = Math.round(y) + b - 5; if (c && water.at(X, Y)) water.dot(X, Y, blend(c, water.at(X, Y), k)); }
  }
  yield;
  // tufts, clover and small stones
  const tuft = (x: number, y: number, t: Tones, n: number) => { for (let q = 0; q < n; q++) { const hh = 2 + ((q * 7 + x) % 3), X = x + q * 2 - n; for (let j = 0; j < hh; j++) ground.dot(X + (j > 1 ? (q % 2 ? 1 : -1) : 0), y - j, t[j === hh - 1 ? 5 : j ? 4 : 2]); } };
  for (let j = 0; j * 11 < H; j++) for (let i = 0; i * 13 < W; i++) {
    const x = Math.round((i + rnd(i, j)) * 13), y = Math.round((j + rnd(i, j + 50)) * 11), at = Math.min(H - 1, y) * W + Math.min(W - 1, x), r = rnd(i, j + 100), field = x > 282 && x < 440 && y > 118 && y < 250;
    if (D[at] > -11 || field) continue;
    if (way[at] < 11) { if (r > 0.8) { ground.dot(x, y, e[1]); ground.dot(x + 1, y, e[4]); ground.dot(x, y - 1, e[5]); } continue; }
    if (r < 0.5) tuft(x, y, wood[at] > 0.5 ? forest : g, 2 + Math.floor(r * 6));
    else if (r > 0.86 && cloudy(x / 40 + 3, y / 40) > 0.5) { const c = ['#fcfcf4', '#f8dc58', '#f09cc0', '#a8a0f0'][Math.floor(rnd(x >> 5, y >> 5) * 4)]; ground.dot(x, y + 1, g[1]); ground.rect(x - 1, y, 3, 1, C(c)); ground.rect(x, y - 1, 1, 3, C(c)); ground.dot(x, y, C('#f0a830')); }
  }
  yield;
  // grass hangs over the edge of the bank
  for (let x = 0; x < W; x++) for (let y = 1; y < H; y++) { const a = y * W + x; if (D[a] > 0 && D[a - W] <= 0 && ground.d[a] && x < 440) for (let j = 0; j < 1 + rnd(x, 5) * 3; j++) ground.dot(x, y + j, g[j ? 2 : 4]); if (D[a] <= 0 && D[a - W] > 0 && x < 440) for (let j = 1; j < rnd(x, 8) * 4; j++) ground.dot(x, y - j, g[j > 1 ? 5 : 4]); }
  for (const t of THINGS) { const s = SHADE[t.kind]; if (s) for (let j = -s[1]; j <= s[1]; j++) for (let i = -s[0]; i <= s[0]; i++) if ((i / s[0]) ** 2 + (j / s[1]) ** 2 <= 1) { const x = t.x + i + 3, y = t.y + j - 1, c = ground.at(x, y); if (c) ground.dot(x, y, blend(c, C('#1c3c50'), 0.32)); } }
  for (const d of DECKS) deck(ground, d.kind, d.x, d.y, d.w, d.h, D);
  for (const t of THINGS) { const key = `${t.kind}${t.v}`; if (!pics.has(key)) { pics.set(key, LOOK[t.kind](t.v)); yield; } }
  return { ground, water, foam };
}
/** Half width and half height of the shadow on the ground. */
const SHADE: Partial<Record<Kind, [number, number]>> = { oak: [17, 7], birch: [12, 5], pine: [12, 5], bush: [11, 5], stump: [8, 4], barn: [50, 10], silo: [14, 7], mill: [12, 6], hay: [13, 6], tent: [22, 8], cow: [15, 4], sign: [7, 3] };

function deck(p: Pix, kind: 'dock' | 'bridge', x: number, y: number, w: number, h: number, D: Float32Array): void {
  if (kind === 'dock') {
    const t = T('#a87c50'), d = T('#7c5838'), shade = C('#183c4c');
    for (let i = 6; i < w; i++) for (let j = 0; j < 7; j++) { const X = x + i, Y = y + h + 3 + j; if (D[Y * W + X] > 0) p.dot(X, Y, 0); }
    for (let i = 26; i < w; i += 21) { p.limb(x + i, y + h, x + i, y + h + 9, 4, 4, d); p.limb(x + i, y - 5, x + i, y + 2, 4, 4, d); p.rect(x + i - 2, y - 6, 4, 1, d[5]); }
    p.rect(x, y + h, w, 3, t[1]); p.rect(x, y + h + 2, w, 1, d[1]);
    for (let i = 0; i < w; i++) { const n = Math.floor(i / 5), s = (i % 5 === 4 ? 1 : i % 5 === 0 ? 4 : 3); for (let j = 0; j < h; j++) p.dot(x + i, y + j, t[s === 3 && rnd(n, j >> 2) > 0.82 ? 2 : j === 0 ? 5 : s]); }
    for (let i = 2; i < w; i += 5) { p.dot(x + i, y + 2, d[1]); p.dot(x + i, y + h - 3, d[1]); }
    void shade;
    return;
  }
  // a stone footbridge with wooden rails; the near rail is a cut-out in front of the walker
  const s = T('#a8a098'), v = T('#6c5038');
  for (let i = 0; i < w; i++) {
    const X = x + i, up = Math.round(Math.sin((i / (w - 1)) * Math.PI) * 4);
    for (let j = 0; j < h; j++) p.dot(X, y + j - up, s[j === 0 ? 4 : (i + (j >> 2) * 5) % 11 === 0 || j % 5 === 4 ? 2 : rnd(i >> 2, j >> 2) > 0.8 ? 4 : 3]);
    for (let j = 0; j < 13; j++) { const u = ((i - 8) % 36) - 18, arch = j > 3 && i > 10 && i < w - 10 && Math.hypot(u / 13, (j - 13) / 9) < 1; if (!arch) p.dot(X, y + h + j - up, s[j < 2 ? 4 : (i + (j >> 1) * 3) % 6 === 0 ? 1 : 2]); }
    if (i % 12 === 2) p.rect(X, y - 10 - up, 2, 10, v[2]);
    p.dot(X, y - 10 - up, v[4]); p.dot(X, y - 9 - up, v[2]);
  }
}
/** The near rail of the bridge. */
function rail(): Pix { const w = 122, p = new Pix(w, 18), v = T('#6c5038'); for (let i = 0; i < w; i++) { const up = Math.round(Math.sin((i / (w - 1)) * Math.PI) * 4); if (i % 12 === 2) p.rect(i, 6 - up, 2, 11, v[3]); p.dot(i, 5 - up, v[5]); p.dot(i, 6 - up, v[3]); p.dot(i, 7 - up, v[1]); } return p; }

// ---- cut-outs ----
/** A dark edge, so a crown stands out from the crown behind it. */
function edged(p: Pix, c: number): Pix {
  const src = p.d.slice();
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const i = y * p.w + x; if (src[i] && (!(src[i + 1] ?? 0) || !(src[i + p.w] ?? 0) || !(src[i - 1] ?? 0) || !(src[i - p.w] ?? 0))) p.d[i] = c; }
  return p;
}
/** Every picture has its foot in the middle of the bottom row. */
const pic = (w: number, h: number, f: (p: Pix, x: number, y: number) => void): Pix => { const p = new Pix(w, h); f(p, w >> 1, h - 2); return p; };
const LEAVES = ['#5c9c3c', '#4c8c44', '#6ca840'], NEEDLES = ['#2c6c50', '#3c7c50', '#34745c'];
const COW = '...kk........................../..kwwk......kkkkkkkkkkkkkkk..../.kwwwkk..kkkwwwnnnnwwwwwwwkk.../kwknwwwkkwwwwwnnnnnnwwwwnnwwk../kwwnwwwwwwwwwwnnnnnnwwwnnnwwkk./kppwwwwwwwwwwwwnnnnwwwwnnnwwkwk/kpppwwkkwwwwwwwwwwwwwwwwnwwwkwk/.kkkkk..kwwwwwwwwwwwwwwwwwwwkwk/........kwwwwwwwwwwwwwwwwwwk.kk/........kwwwwwwwwwwwwwwwwwwk.n./.........kwwwwwwwwwwpppwwwk..n./.........kwwkkkkkkkkppkkwwk..../.........kwwk..kwk..kwk.kwwk.../.........kwwk..kwk..kwk.kwwk.../.........kwwk..kwk..kwk.kwwk.../.........kkkk..kkk..kkk.kkkk...';
const CCOW = [{ k: '#2c2434', w: '#f4f0e8', n: '#4c3c40', p: '#e8a0a0' }, { k: '#2c2434', w: '#b87848', n: '#f4e8d8', p: '#e8a0a0' }];
const LOOK: Record<Kind, (v: number) => Pix> = {
  oak: (v) => edged(pic(54, 58, (p, x, y) => tree(p, x, y, 48 + (v % 3) * 3, T(LEAVES[v % 3]), T('#7c5838'), v * 5 + 3, 1.3)), C('#24503c')),
  birch: (v) => edged(pic(40, 54, (p, x, y) => { tree(p, x, y, 46 + v * 3, T(v % 2 ? '#8cb848' : '#78b040'), T('#e8e4d8'), v * 7 + 2, 1); for (let j = 0; j < 4; j++) p.rect(x - 1 + (j % 2), y - 3 - j * 4, 2, 1, C('#4c4848')); }), C('#386038')),
  pine: (v) => edged(pic(36, 56, (p, x, y) => { p.limb(x, y, x, y - 8, 4, 3, T('#6c4c38')); pine(p, x, y - 5, 45 + v * 3, T(NEEDLES[v % 3])); }), C('#183c3c')),
  bush: (v) => edged(pic(30, 22, (p, x, y) => { const t = T(v ? '#6ca840' : '#4c9048'); for (const [a, b, r] of [[-6, -5, 7], [6, -5, 7], [0, -9, 8]]) p.blob(x + a, y + b, r, r * 0.75, t, { rough: 0.25, tex: 0.4, seed: a + v }); if (v) for (let i = 0; i < 7; i++) p.rect(x - 9 + rnd(i, 3) * 18, y - 13 + rnd(i, 4) * 10, 2, 2, C('#e84c5c')); }), C('#24503c')),
  rock: (v) => pic(34, 24, (p, x, y) => { const t = T(['#98a098', '#a49c94', '#8c9490'][v % 3]); if (v) p.blob(x + 6, y - 3, 7, 5, t, { rough: 0.15, tex: 0.14, floor: y }); p.blob(x - 2, y - 6, 11, 8 + v, t, { rough: 0.16, tex: 0.16, grain: 2, floor: y }); for (let i = -9; i < 5; i++) for (let j = 0; j < 9; j++) { const Y = y - 16 - v + j; if (p.at(x + i, Y)) { if (hash(i, v) > 0.3) { p.dot(x + i, Y, C('#84b050')); p.dot(x + i, Y + 1, C('#5c9040')); } break; } } }),
  reeds: (v) => pic(26, 30, (p, x, y) => { const t = T('#7ca048'), u = T('#5c8840'); for (let i = 0; i < 11; i++) { const X = x - 9 + i * 1.9, h = 12 + hash(i, v) * 13, l = (hash(i, v + 4) - 0.5) * 6; p.limb(X, y, X + l, y - h, 1, 1, i % 2 ? t : u); if (i % 3 === 1) p.rect(X + l - 0.5, y - h, 2, 5, C('#6c4428')); } }),
  lily: (v) => pic(22, 14, (p, x, y) => { const r = 6 + (v % 2) * 2, t = T('#58a450'); for (let j = -4; j <= 4; j++) for (let i = -r; i <= r; i++) { const q = (i / r) ** 2 + (j / 4) ** 2; if (q <= 1 && !(i > 0 && Math.abs(j - i * 0.2) < 0.9 + i * 0.1)) p.dot(x + i, y - 5 + j, q > 0.72 && j > 0 ? t[1] : j < -1 ? t[4] : t[3]); } if (v === 0) { p.rect(x - 4, y - 8, 5, 3, C('#f890b8')); p.rect(x - 3, y - 9, 3, 4, C('#fcc8dc')); p.rect(x - 2, y - 7, 1, 1, C('#f8e078')); } }),
  stump: () => pic(20, 14, (p, x, y) => { const t = T('#8c6440'); p.limb(x, y, x, y - 6, 13, 12, t); p.blob(x, y - 7, 6.4, 3, T('#d0a870'), { rough: 0.03, tex: 0 }); p.blob(x, y - 7, 3, 1.4, T('#a87c50'), { rough: 0, tex: 0 }); }),
  hay: (v) => pic(26, 20, (p, x, y) => { const t = T('#dcb450'); p.blob(x, y - 7, 11, 8, t, { rough: 0.05, tex: 0.5, floor: y }); for (let r = 2; r < 7; r += 2) for (let a = 0; a < 20; a++) p.dot(x - 3 + Math.cos(a * 0.314) * r * 0.8, y - 7 + Math.sin(a * 0.314) * r, t[r % 4 ? 2 : 4]); void v; }),
  corn: (v) => pic(148, 30, (p, x, y) => { const t = T('#78b83c'), u = T('#5ca03c'); for (let i = 0; i < 24; i++) { const X = Math.round(x - 69 + i * 6 + rnd(i, v + 3) * 2), h = 18 + rnd(i, v) * 6, q = i % 2 ? t : u; p.limb(X, y, X, y - h, 2, 1, q); for (let j = 3; j < h; j += 5) for (const s of [-1, 1]) for (let k = 1; k < 6; k++) { const Y = y - j - (k < 4 ? k : 6 - k) - (s > 0 ? 2 : 0) - (i % 3); p.dot(X + s * k, Y, q[s < 0 ? 4 : 3]); p.dot(X + s * k, Y + 1, q[k > 3 ? 1 : 2]); } if ((i + v) % 2) { p.rect(X + 1, y - h * 0.62, 2, 5, C('#f0c840')); p.dot(X + 1, y - h * 0.62, C('#fce890')); } p.rect(X, y - h - 2, 1, 3, C('#d8c070')); } }),
  rail: () => pic(18, 14, (p, x, y) => { const w = T('#f0e8d8'); p.rect(x - 8, y - 8, 16, 2, w[3]); p.rect(x - 8, y - 6, 16, 1, w[1]); p.rect(x - 8, y - 4, 16, 1, w[3]); p.rect(x - 8, y - 3, 16, 1, w[1]); p.rect(x - 1, y - 11, 3, 12, w[4]); p.rect(x + 1, y - 11, 1, 12, w[2]); p.rect(x - 1, y - 12, 3, 1, w[5]); }),
  post: () => pic(6, 14, (p, x, y) => p.limb(x, y, x, y - 11, 3, 3, T('#f0e8d8'))),
  sign: (v) => pic(20, 22, (p, x, y) => { const t = T('#b07c48'), d = T('#7c5838'); p.limb(x, y, x, y - 8, 3, 3, d); p.rect(x - 8, y - 18, 17, 11, d[0]); p.rect(x - 7, y - 17, 15, 9, t[3]); p.rect(x - 7, y - 17, 15, 1, t[5]); p.rect(x - 7, y - 9, 15, 1, t[2]); stamp(p, v ? '.ww..ww../w..ww..w./........./.ww..ww../w..ww..w.' : '..www..w/.wwwwwww/wwkwwww./.wwwwwww/..www..w', { w: v ? '#a8e8f0' : '#f4ece0', k: '#38405c' }, x - 4, y - 15); }),
  mill: () => pic(28, 62, (p, x, y) => { const t = T('#a4acb8'); for (const s of [-1, 1]) { p.limb(x + s * 8, y, x + s * 2, y - 52, 2, 1, t); } for (let j = 0; j < 5; j++) { const q = 7.4 - j * 1.1, Y = y - 4 - j * 10; p.limb(x - q, Y, x + q, Y, 1, 1, t); p.limb(x - q, Y, x + q - 1, Y - 9, 1, 1, T('#7c8494')); } p.rect(x - 2, y - 56, 5, 5, t[1]); }),
  silo: () => pic(30, 66, (p, x, y) => { const t = T('#a4b0bc'), r = T('#c84438'); for (let i = -11; i <= 11; i++) { const k = i / 11, b = Math.sqrt(1 - k * k), c = k < -0.7 ? 3 : k < -0.2 ? 4 : k < 0.45 ? 3 : 2; for (let j = 0; j < 46; j++) p.dot(x + i, y - 3 + b * 3 - j, t[j % 9 === 0 ? Math.max(1, c - 1) : c]); for (let j = 0; j < 12 * b + 1; j++) p.dot(x + i, y - 49 + b * 3 - j, r[j < 1 ? 1 : c === 4 ? 4 : c]); } p.rect(x - 1, y - 62, 3, 3, r[1]); }),
  barn: () => pic(100, 92, (p, x, y) => {
    const r = T('#c84438'), s = T('#8494a4'), w = C('#f4ece0'), half = 42, wall = 30, up = 30, top = (i: number) => { const u = Math.abs(i) / half; return u < 0.5 ? 24 - u * 16 : 16 - (u - 0.5) * 30; };
    for (let j = up; j >= 0; j--) for (let i = -half - 3; i <= half + 3; i++) { const Y = y - wall - top(i) - j, c = i < 0 ? (j % 5 === 0 ? 3 : 4) : j % 5 === 0 ? 1 : 2; for (let q = 0; q < 3; q++) p.dot(x + i, Y + q, s[c]); } // the roof goes back from us
    for (let i = -half; i <= half; i++) { const t = wall + top(i); for (let j = 0; j < t; j++) p.dot(x + i, y - j, r[(i + 60) % 5 === 0 ? 2 : i > half - 5 ? 2 : j > t - 4 ? 2 : 3]); for (let q = 0; q < 3; q++) p.dot(x + i, y - t + q, q < 2 ? w : r[1]); }
    p.rect(x - half, y - wall + 1, half * 2 + 1, 1, r[1]); p.rect(x - 14, y - 25, 29, 26, w); for (const q of [-12, 2]) { p.rect(x + q, y - 23, 12, 24, r[2]); for (let j = 0; j < 23; j++) { p.rect(x + q + (j / 23) * 10, y - 22 + j, 2, 1, w); p.rect(x + q + 10 - (j / 23) * 10, y - 22 + j, 2, 1, w); } }
    p.rect(x - 6, y - 46, 13, 11, w); p.rect(x - 4, y - 44, 9, 8, C('#4c2430')); p.rect(x - 4, y - 38, 9, 2, C('#dcb450')); for (const q of [-33, 23]) { p.rect(x + q, y - 22, 11, 10, w); p.rect(x + q + 2, y - 20, 7, 6, C('#5878a0')); p.rect(x + q + 5, y - 20, 1, 6, w); }
  }),
  tent: () => pic(50, 36, (p, x, y) => { const t = T('#e87040'), k = T('#d85838'); for (let j = 0; j < 30; j++) { const q = j / 30, l = q * 17, r = q * 17; for (let i = -l; i <= r; i++) p.dot(x - 4 + i, y - 29 + j, Math.abs(i) < q * 6 ? C(j > 8 ? '#38304c' : '#4c4060') : t[i < -l + 2 ? 5 : i < 0 ? 4 : 3]); for (let i = r; i < r + 12 - q * 3; i++) p.dot(x - 4 + i, y - 29 + j, k[i > r + 9 - q * 3 ? 1 : j % 9 === 0 ? 1 : 2]); } p.rect(x - 5, y - 31, 2, 3, C('#f4ece0')); }),
  fire: () => pic(20, 12, (p, x, y) => { const s = T('#98a098'), l = T('#7c5838'); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; p.blob(x + Math.cos(a) * 7, y - 4 + Math.sin(a) * 3.4, 2.2, 1.8, s, { rough: 0.1, tex: 0.1 }); } p.limb(x - 4, y - 3, x + 4, y - 5, 2, 2, l); p.limb(x + 4, y - 3, x - 4, y - 5, 2, 2, l); }),
  boat: () => pic(46, 22, (p, x, y) => { const t = T('#a06c40'), b = T('#3c78a8'); for (let j = 0; j < 14; j++) for (let i = -20; i <= 20; i++) { const u = Math.abs(i) / 20, y0 = 2 + u ** 3 * 3, y1 = 13 - u ** 4 * 7; if (j < y0 || j > y1) continue; const rim = j < y0 + 1.2 || (j > y1 - 5 && j < y1 - 3.4), hull = j >= y1 - 3.4; p.dot(x + i, y - 13 + j, rim ? t[5] : hull ? b[j > y1 - 1 ? 1 : i < -8 ? 4 : 3] : t[(i + 60) % 12 < 3 ? 4 : j < y0 + 3 ? 1 : 2]); } }),
  cow: (v) => pic(34, 19, (p) => stamp(p, COW, CCOW[v % 2], 1, 1, v > 1)),
  flowers: (v) => pic(30, 20, (p, x, y) => { const c = [['#f8dc58', '#fcf4b0'], ['#f07898', '#fcc0d0'], ['#9c8cf0', '#d8d0fc']][v % 3], g = T('#5c9c40'); for (let i = 0; i < 15; i++) { const X = x - 12 + rnd(i, v) * 24, Y = y - rnd(i, v + 9) * 13; p.rect(X, Y - 2, 1, 3, g[2]); p.rect(X - 1, Y - 4, 3, 1, C(c[0])); p.rect(X, Y - 5, 1, 3, C(c[0])); p.dot(X, Y - 4, C(c[1])); } }),
};
const pics = new Map<string, Pix>(), cut = new Map<string, HTMLCanvasElement>();
export function thing(kind: Kind | 'bridge', v: number, time: Time): HTMLCanvasElement {
  const key = `${kind}${v}`, id = `${time}${key}`;
  let c = cut.get(id);
  if (!c) { let p = pics.get(key); if (!p) pics.set(key, (p = kind === 'bridge' ? rail() : LOOK[kind](v))); if (cut.size > 120) cut.clear(); cut.set(id, (c = p.canvas(kind === 'lily' || kind === 'reeds' || kind === 'boat' ? mild(time) : LIGHT[time]))); }
  return c;
}
const mild = (t: Time): Grade => LIGHT[t].map((v, i) => (v + SEA[t][i]) / 2) as Grade;

/** Paint for a few milliseconds, if there is anything left to paint. */
export function work(ms: number): void {
  if (raw) return;
  const j = (job ??= paintGround());
  for (const end = performance.now() + ms; !raw && performance.now() < end;) { const r = j.next(); if (r.done) { raw = r.value; job = null; } }
}
/** The whole map in the light of the hour. */
export function land(time: Time): Land {
  if (last?.time === time) return last;
  while (!raw) work(1e9);
  return (last = { time, ground: raw.ground.canvas(LIGHT[time]), water: raw.water.canvas(SEA[time]), foam: raw.foam.map((f) => f.canvas(time === 'night' ? [0.5, 0.6, 0.8, 0, 0, 0] : time === 'dusk' ? [1, 0.8, 0.8, 0, 0, 0] : undefined)) });
}
export type { Thing };

/** Light streaks that run down the river, and the glitter on the pond. Both repeat every `N` pixels. */
export const N = 96;
/** The shadow of a cloud: a few overlapping rounds with a speckled rim. */
let shades: HTMLCanvasElement[] = [];
export function cloudShade(i: number): HTMLCanvasElement {
  shades = shades.length ? shades : [0, 1, 2].map((n) => { const p = new Pix(190, 96), o = Array.from({ length: 7 }, (_, j) => [44 + j * 17 + rnd(j, n) * 8, 48 + (rnd(j, n + 9) - 0.5) * 26, 26 + rnd(j, n + 20) * 20]); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const d = Math.max(...o.map(([a, b, r]) => 1 - Math.hypot((x - a) / r, (y - b) / (r * 0.7)))); if (d > dither(x, y) * 0.16) p.dot(x, y, 0x26402810); } return p.canvas(); });
  return shades[i % 3];
}
let flows: { river: HTMLCanvasElement; glint: HTMLCanvasElement[] } | null = null;
export function moving(): { river: HTMLCanvasElement; glint: HTMLCanvasElement[] } {
  if (flows) return flows;
  const r = new Pix(N * 2, N + 4);
  for (let i = 0; i < 70; i++) { const x = Math.floor(rnd(i, 1) * N * 2), y = Math.floor(rnd(i, 2) * N), L = 5 + rnd(i, 3) * 13, a = rnd(i, 4) > 0.3; for (let j = 0; j < L; j++) { const e = Math.sin((j / L) * 3.1416), X = x + Math.round(Math.sin((y + j) * 0.196) * 1.4); r.dot(X, (y + j) % N, ((Math.round((a ? 95 : 60) * e) << 24) | (a ? 0xffffff : 0x604820)) >>> 0); } }
  for (let y = 0; y < 4; y++) for (let x = 0; x < N * 2; x++) r.dot(x, N + y, r.at(x, y)); // so a strip can run over the end
  const glint = Array.from({ length: 8 }, (_, f) => {
    const p = new Pix(N, N), ph = (f / 8) * 6.2832, q = 6.2832 / N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = Math.sin((x * 3 + Math.sin(y * q * 3 + ph) * 9) * q + ph) + Math.sin((y * 5 - x * 2) * q - ph + Math.sin(x * q * 2 - ph) * 1.3); if (Math.abs(v) < 0.1) p.dot(x, y, 0x3cffffff); }
    return p.canvas();
  });
  return (flows = { river: r.canvas(), glint });
}
