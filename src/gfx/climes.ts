// Fishing places with a climate of their own: the rainy coast, the cold north,
// the frozen lake, the warm swamp, the hot beach. Same rules as looks.ts.
import { mix } from '../art/color.ts';
import { blend, C, hash, noise, stamp, T, type Pix, type Tones } from './pix.ts';
import { deadTree, mossy, rock, timber, form, wood, type RockKind, type Stone } from './stone.ts';
import { back, backhills, backweeds, BIRD, bluff, bole, boulder, canopy, CB, CDRAGON, CDUCK, CEAGLE, CGATOR, CGULL, CH, CL, CMOOSE, COTTER, CPELICAN, CSEAL, DRAGON, drift, DUCK, EAGLE, farRocks, float, fly, frame, FRY, GATOR, GULL, hanging, HERON, hills, LEAF, LIT, litter, log, meadow, MOOSE, OTTER, paintFloor, palm, peaks, PELICAN, pine, plant, reeds, SEAL, shoal, SILVER, span, thicket, type Far, type Look, type Under } from './nature.ts';

type Both = Under | Far;
const LOON = ['...kk..../..krkyy../..wk...../kkwkkkkk./.kwkwkwkk/..wwwwww.'], CLOON = { k: '#20283c', r: '#e04c40', y: '#38405c', w: '#f4f8fc' };
const EGRET = HERON, SALMON = '..gg...../.gssss..r/gkssssrrr/.rrrrrr.r/...r.....', CSALMON = { g: '#3c7c5c', s: '#5c9c70', r: '#e05048', k: '#182838' };
/** a fern: fronds that arch out of one root */
function fern(p: Pix, x: number, y: number, s: number, t: Tones): void {
  for (const [a, l, c] of [[-2.9, 0.8, 2], [-0.24, 0.8, 1], [-2.45, 1, 3], [-0.7, 1, 2], [-2, 1.05, 4], [-1.14, 1.05, 3], [-1.57, 0.95, 4]] as const) {
    const L = s * l; for (let j = 0; j < L; j++) { const k = j / L, X = x + Math.cos(a) * j * 0.95, Y = y + Math.sin(a) * j * 0.95 + k * k * L * 0.5, w = (1 - k) * s * 0.2 * Math.min(1, k * 5); p.dot(X, Y, t[c]); if (j % 2) for (let i = 1; i <= w; i++) { p.dot(X + i * 0.4, Y + i, t[Math.max(1, c - 1)]); p.dot(X + i * 0.4, Y - i, t[c]); } }
  }
}
/** the edge of a wood of tall firs, darker the closer it stands */
const firs = (f: Far, col: string, h: number, step: number, seed: number, fog: number): void => { const t = T(col, f.air, fog), low = h * f.k * 0.36; for (let x = 0; x < f.w; x++) for (let j = 0; j < low; j++) f.p.dot(x, f.y - low + j, t[2]); span(f, seed, step, (x, i) => pine(f.p, x, f.y, h * f.k * (0.7 + 0.3 * hash(i, seed + 2)), t)); };
/** an old cedar: ridged bark, moss on the side of the weather, moss that hangs from its arms */
function cedar(f: Far, x: number, w: number, h: number, seed: number, fog = 0): void {
  const t = T('#7c5848', f.air, fog), m = T('#6ca04c', f.air, fog); bole(f.p, x, f.y + 1, h, w, w * 0.9, t);
  for (let j = 0; j < h; j++) { const d = noise(j * 0.11, seed) * w * 0.7 - w * 0.12; for (let i = 0; i < d; i++) f.p.dot(x - w * 0.5 + i - w * 0.9 * Math.max(0, 1 - j / h) ** 4 * 0.6, f.y - j, m[i < 1 ? 4 : 3]); }
  for (const [k, s] of [[0.5, 1], [0.66, -1], [0.82, 1]] as const) { const X = x + s * w * 2.4, Y = f.y - h * k; wood(f.p, [[x, Y + 3], [x + s * w, Y], [X, Y + 2]], w * 0.36, 1.4, t, false); hanging(f.p, Math.min(x + s * w * 0.6, X), Math.max(x + s * w * 0.6, X), Y + 1, 11 * f.k, m, seed + k * 10); }
}
/** a hut to fish from: planks, snow on the roof, a stove pipe and a lit window */
function hut(f: Far, X: number, y: number, col: string, s: number): void {
  X = Math.round(X); const t = T(col), w = Math.round(12 * s + 4), h = Math.round(9 * s + 3), sn = T('#eef6fc');
  f.p.rect(X, y - h, w, h, t[3]); f.p.rect(X + w - 3, y - h, 3, h, t[2]); for (let i = 3; i < w - 3; i += 3) f.p.rect(X + i, y - h, 1, h, t[2]); f.p.rect(X, y - 1, w, 1, t[1]);
  f.p.rect(X + w - 5, y - h - 7, 2, 6, C('#5c5c68')); f.p.rect(X + w - 6, y - h - 8, 4, 1, C('#484858')); for (let j = 0; j < 4; j++) f.p.rect(X - 2 + (3 - j), y - h - 1 - j, w + 4 - (3 - j) * 2, 1, sn[j < 1 ? 3 : j < 3 ? 4 : 5]); f.p.rect(X - 2, y - h, w + 4, 1, t[1]);
  const q = f.night ? f.lit : f.p; f.p.rect(X + 2, y - h + 2, 6, 5, sn[4]); q.rect(X + 3, y - h + 3, 4, 3, C(f.night ? LIT : '#486078')); if (w > 13) { f.p.rect(X + w - 8, y - 8, 4, 8, t[1]); f.p.dot(X + w - 5, y - 4, C('#fce078')); } f.p.rect(X - 3, y - 1, w + 6, 2, sn[4]); f.mark.smoke = [X + w - 4, y - h - 9];
}
/** snow on the ice, in long low drifts */
const drifts = (f: Far, h: number, seed: number): void => { const s = T('#e4f0fa', f.air, 0.04); for (let x = 0; x < f.w; x++) { const H = h * (0.45 + noise(x * 0.022, seed) * 0.55); for (let j = 0; j < H; j++) f.p.dot(x, f.y - H + j, s[j < 1 ? 5 : noise(x * 0.05 + j * 0.3, seed + 4) > 0.72 ? 2 : j < 3 ? 4 : 3]); } };
/** a cypress: a fluted foot, a flat crown, moss that hangs from it */
function cypress(f: Far, x: number, h: number, leaf: string, seed: number, fog: number): void {
  const t = T(leaf, f.air, fog), k = f.k; bole(f.p, x, f.y, h, 4 + h * 0.03, 6, T('#8c7868', f.air, fog));
  for (const [dx, dy, rx, ry] of [[0, 0, 15, 6], [-10, 0.13, 11, 4.4], [9, 0.18, 12, 4.6], [-3, 0.32, 9, 3.6]]) f.p.blob(x + dx * k, f.y - h * (1 - dy), rx * k, ry * k, t, { rough: 0.3, tex: 0.45, seed: seed + dx }); hanging(f.p, x - 17 * k, x + 18 * k, f.y - h * 0.86, 17 * k, T('#a4ac90', f.air, fog * 0.8), seed, 5);
}
/** big cypresses that stand in the water: painted from above and from below as one */
const TRUNKS: [number, number, number][] = [[0.5, 9, 0.9], [0.72, 13, 1.2], [0.93, 10, 1]];
const trunks = (q: Both, wet: number): void => { const t = T('#8c6c58'), far = 'foot' in q && !('look' in q); for (const [x, w, s] of TRUNKS) { const X = x * q.w, y = q.foot(Math.round(X)) + 3, W = w * (0.4 + q.k * 0.6); bole(q.p, X, y, far ? y + 2 : y + 2, W, W * 1.25 * s, t); if (wet) for (const [dx, h] of [[-1.7, 0.16], [1.5, 0.2], [2.2, 0.1], [-2.4, 0.09]]) { const H = q.deep * h * s, cx = X + dx * W; q.p.blob(cx, y - H * 0.42, W * 0.24 + 1, H * 0.55, t, { rough: 0.08, tex: 0.15, floor: y }); } } };
/** a wall of stones laid by people, long ago: across, up, half width, height, which stone */
const WALL: [RockKind, number, number, number, number, number, boolean?][] = [['block', 0.96, 0.34, 0.09, 0.26, 0], ['slab', 0.8, 0.33, 0.1, 0.15, 1], ['wedge', 0.66, 0.24, 0.08, 0.17, 2], ['block', 0.89, 0.18, 0.1, 0.22, 2, true], ['slab', 0.73, 0.14, 0.1, 0.16, 0, true], ['round', 0.58, 0.12, 0.07, 0.15, 1], ['block', 1, 0, 0.1, 0.22, 1], ['slab', 0.85, 0, 0.11, 0.18, 0], ['wedge', 0.68, 0, 0.1, 0.19, 2, true], ['slab', 0.54, 0, 0.09, 0.12, 0], ['round', 0.44, 0, 0.05, 0.1, 2], ['round', 0.4, -0.02, 0.026, 0.045, 1]];
const stack = (q: Both, x: number, w: number, h: number, seed: number, cols: [string, string], fog: number, top = 1): void => { // a sea stack: straight sides, trees on its head
  const f = q as Far, a = T(cols[0], f.air, fog), H = h * f.k; for (let j = 0; j < H; j++) { const k = j / H, l = w * (0.62 + k * 0.3) + noise(j * 0.22, seed) * 4 + k ** 6 * 4, r = w * (0.56 + k * 0.4) + noise(j * 0.25, seed + 3) * 4 + k ** 6 * 5; for (let i = -l; i <= r; i++) f.p.dot(x + i, f.y - H + j, a[i > r - 1 || j > H - 2 ? 1 : i > r * 0.28 + noise(j * 0.3, seed + 5) * 4 ? 2 : i < -l * 0.45 && noise(i * 0.3, j >> 2) > 0.35 ? 4 : noise(i * 0.4 + seed, j >> 3) > 0.7 ? 2 : 3]); }
  const g = T(cols[1], f.air, fog); f.p.blob(x, f.y - H, w * 0.72, 3.4, g, { rough: 0.2, tex: 0.3 }); if (top) for (const [dx, s] of [[-0.42, 0.7], [0.36, 0.62], [-0.04, 1]]) pine(f.p, x + dx * w, f.y - H, (8 + w * 0.42) * s * f.k, T('#34645c', f.air, fog)); };

export const CLIME_LOOKS: Record<string, Look> = {
  // ---- the rainy coast ----
  rainy: {
    water: ['#b0d0b8', '#4c8478', '#1c484c'], floor: '#8c9080', ground: 'stones', lay: 2, stand: 'bank', earth: ['#5c9c48', '#6c5c50'], swell: 1, rays: 0.25, clouds: 2.6, grey: 0.62, motes: '#d8ecd8', flow: 0.5, mist: 0.9, air: 'rain',
    far: (f) => {
      hills(f, '#88a4a4', 46, 14, 0.014, 3, 0.55); firs(f, '#5c8884', 40, 9, 4, 0.5); firs(f, '#48786c', 31, 12, 8, 0.3);
      for (const [x, w, h, s, fog] of [[0.34, 6, 62, 2, 0.2], [0.63, 9, 80, 5, 0.08], [0.9, 13, 90, 9, 0]] as const) cedar(f, x * f.w, w * (0.4 + f.k * 0.6), h * f.k, s, fog);
      thicket(f, '#4c8450', 9, 9, 6, 0.08); const x = Math.round(f.w * 0.74), y = f.y - Math.round(6 * f.k + 3), w = T('#94705c'), r = T('#5c8c58'); // the guide's hut on its stilts: a lamp, a wet roof with moss on it
      for (const q of [1, 9, 17]) f.p.rect(x + q, y, 2, f.y - y, w[1]); f.p.rect(x - 2, y - 1, 23, 2, w[4]); f.p.rect(x, y - 11, 19, 10, w[3]); for (let j = 2; j < 10; j += 3) f.p.rect(x, y - j - 1, 19, 1, w[2]); for (let j = 0; j < 6; j++) f.p.rect(x - 3 + j * 1.6, y - 11 - j, 25 - j * 3.2, 1, r[j < 1 ? 1 : j % 2 ? 3 : 4]);
      f.p.rect(x + 11, y - 9, 5, 8, w[1]); (f.night ? f.lit : f.p).rect(x + 3, y - 8, 5, 4, C(LIT)); f.p.rect(x + 5, y - 8, 1, 4, w[1]); f.p.rect(x + 14, y - 20, 2, 5, C('#6c6470')); f.mark.smoke = [x + 14, y - 22];
      for (const [q, s] of [[0.29, 7], [0.4, 9], [0.47, 6], [0.55, 10], [0.69, 7], [0.98, 9]]) fern(f.p, q * f.w, f.y + 1, s * (0.5 + f.k * 0.5), T(s > 8 ? '#6cb050' : '#549c4c'));
    },
    under: (u) => {
      backhills(u, 32, 0.05, 9, 0.5); farRocks(u, '#5c7c74'); paintFloor(u);
      const o: Stone = { moss: '#5c9c48', sea: u.look.water[2], fade: 0.3 }; for (const [kind, x, hw, h, c, flip] of [['block', 0.9, 27, 44, '#7c8480', false], ['wedge', 0.75, 19, 22, '#8c9088', true], ['round', 0.98, 17, 20, '#8c8c80', false], ['slab', 0.82, 17, 10, '#949488', false], ['round', 0.665, 7, 7, '#7c8480', false]] as const) rock(u.p, kind, x * u.w, u.floor(Math.min(u.w - 1, Math.round(x * u.w))) + 3, hw * u.k, h * u.k, c, { ...o, flip });
      log(u, u.w * 0.4, 44 * u.k + 8, 5 * u.k + 1, 0.16); boulder(u, u.w * 0.25, 8 * u.k, '#8c9084', '#5c9c48'); litter(u, [1, 3], 4, 8); for (let i = 0; i < 9; i++) { const x = [0.2, 0.33, 0.37, 0.52, 0.56, 0.61, 0.71, 0.29, 0.47][i] * u.w; stamp(u.p, LEAF[i % 2], { r: '#8c6c34', R: '#c89c48' }, x, u.floor(x) + 5 + [3, 14, 22, 9, 18, 27, 20, 28, 33][i] * u.k); }
      for (const [x, h] of [[0.3, 13], [0.335, 19], [0.58, 15], [0.62, 21], [0.65, 12]]) plant(u, 'grass', x * u.w, h * u.k, h > 14 ? '#5c9c58' : '#78ac58'); frame(u, 'grass', 32, '#285848');
    },
    life: [fly(EAGLE, CEAGLE, 0.22, 7, 1), { kind: 'leap', art: [SALMON], col: CSALMON, y: 0.52, v: 6.4 }, shoal(FRY, { s: '#6c9484', S: '#c0dccc' }, 0.36, -7, 9)],
  },
  'rainy-logs': {
    water: ['#98bc94', '#3c7464', '#143c3c'], floor: '#78745c', ground: 'mud', stand: 'bank', earth: ['#5ca048', '#5c4c40'], swell: 0.6, rays: 0.2, clouds: 2.6, grey: 0.66, motes: '#cce4b8', flow: 0.25, mist: 1, air: 'rain',
    far: (f) => {
      firs(f, '#5c8c80', 58, 10, 4, 0.5); firs(f, '#487c64', 44, 14, 9, 0.32); for (const [x, w, h, s, fog] of [[0.42, 8, 92, 3, 0.16], [0.58, 6, 92, 6, 0.24], [0.8, 15, 96, 8, 0]] as const) cedar(f, x * f.w, w * (0.4 + f.k * 0.6), h * f.k, s, fog); canopy(f, 1, 13 * f.k, '#2c604c', 4, 0.25, 1.05);
      thicket(f, '#48804c', 11, 10, 3, 0.05); for (const [q, s] of [[0.3, 9], [0.37, 6], [0.5, 10], [0.66, 8], [0.72, 11], [0.95, 9]]) fern(f.p, q * f.w, f.y + 1, s * (0.5 + f.k * 0.5), T(s > 8 ? '#70b450' : '#549c4c'));
    },
    near: (f) => { fallen3(f); },
    under: (u) => {
      backhills(u, 30, 0.04, 5, 0.55); back(u, 0.62, (p) => { for (const [x, h, k, l] of [[0.3, 58, 'crown', false], [0.56, 84, 'crown', true], [0.12, 40, 'crown', false]] as const) deadTree(p, k, x * u.w, u.bed + 4, h * u.k, T('#48584c'), l); }); paintFloor(u);
      fallen3(u); const o: Stone = { moss: '#5c9c48', sea: u.look.water[2], fade: 0.25 }; rock(u.p, 'round', u.w * 0.36, u.floor(Math.round(u.w * 0.36)) + 3, 12 * u.k, 12 * u.k, '#7c8074', o); rock(u.p, 'slab', u.w * 0.44, u.floor(Math.round(u.w * 0.44)) + 5, 11 * u.k, 7 * u.k, '#8c8c7c', o);
      for (const [x, h] of [[0.2, 18], [0.235, 27], [0.27, 15], [0.5, 14], [0.53, 21]]) plant(u, 'feather', x * u.w, h * u.k, '#5c9850'); frame(u, 'grass', 34, '#1c4c3c');
    },
    life: [float(DUCK, { ...CDUCK, g: '#3c6c8c', w: '#e8ece8' }, 0, 4, 2), shoal(FRY, { s: '#5c8474', S: '#b4d4b8' }, 0.4, 6, 8)],
  },
  'rainy-mouth': {
    water: ['#a8c4c4', '#4c7c88', '#1c4054'], floor: '#8c887c', ground: 'stones', lay: 3, stand: 'bank', earth: ['#5c8850', '#54545c'], swell: 2.5, rays: 0.2, clouds: 2.8, grey: 0.66, motes: '#dce8e8', foam: [0.72], mist: 0.7, air: 'rain',
    far: (f) => {
      hills(f, '#8ca0a8', 30, 12, 0.012, 7, 0.55); for (let x = 0; x < f.w * 0.42; x++) { const h = 16 * f.k * Math.max(0, 1 - x / (f.w * 0.42)) ** 0.5; for (let j = 0; j < h; j++) f.p.dot(x, f.y - h + j, T('#54786c', f.air, 0.3)[j < 2 ? 4 : 3]); } span(f, 6, 9, (x, i) => { if (x < f.w * 0.36) pine(f.p, x, f.y - 5, (24 - x * 0.12 + hash(i, 5) * 9) * f.k, T('#48746c', f.air, 0.28)); });
      stack(f, f.w * 0.44, 6, 17, 4, ['#6c6c7c', '#5c8c5c'], 0.36, 0); stack(f, f.w * 0.55, 11, 40, 2, ['#64646c', '#5c8c5c'], 0.22); stack(f, f.w * 0.67, 5, 13, 6, ['#6c6c7c', '#5c8c5c'], 0.28, 0); stack(f, f.w * 0.83, 17, 54, 8, ['#585860', '#548c54'], 0.08);
      const t = T('#b0a494', f.air, 0.1); for (const [x, y, l, r] of [[0.27, 2, 34, -0.06], [0.3, 5, 22, 0.1]]) timber(f.p, x * f.w, f.y - y, x * f.w + l * f.k, f.y - y - l * r * f.k, 4, t); // driftwood, bleached by the sea
    },
    near: (f) => form(f, 'stack', 0.87, 40, ['#50505c', '#5c5c68', '#484854'], { moss: '#54804c', sea: '#1c4054', fade: 0.2 }),
    under: (u) => {
      backhills(u, 34, 0.05, 6, 0.5); farRocks(u, '#4c5c68'); paintFloor(u); form(u, 'stack', 0.87, 40, ['#50505c', '#5c5c68', '#484854'], { moss: '#54804c', sea: u.look.water[2], fade: 0.34 });
      boulder(u, u.w * 0.27, 11 * u.k, '#5c5c68', '#54804c'); boulder(u, u.w * 0.5, 15 * u.k, '#585864'); for (const [x, y] of [[0.79, 9], [0.82, 13], [0.76, 6], [0.49, 12], [0.52, 9]]) u.p.blob(x * u.w, u.floor(Math.round(x * u.w)) - y * u.k, 3 * u.k + 1, 2 * u.k + 1, T(y > 10 ? '#8c6c9c' : '#e08850'), { rough: 0.3, tex: 0.1 }); // starfish
      for (const [x, h] of [[0.62, 62], [0.655, 88], [0.69, 54]]) plant(u, 'kelp', x * u.w, h * u.k, '#7c8c44'); for (const [x, h] of [[0.33, 14], [0.37, 20], [0.42, 12]]) plant(u, 'grass', x * u.w, h * u.k, '#4c8c60'); litter(u, [1, 0, 3], 6, 4); frame(u, 'grass', 28, '#1c4848');
    },
    life: [fly(GULL, CGULL, 0.34, 13, 3), float(OTTER, COTTER, 0, -3), drift(SEAL, CSEAL, 0.24, 12), shoal(FRY, SILVER, 0.42, 9, 12)],
  },
  // ---- the cold north ----
  north: {
    water: ['#a0d8ec', '#2c78ac', '#103870'], floor: '#8c9494', ground: 'stones', lay: 4, stand: 'dock', swell: 1.1, rays: 1, motes: '#d8f0fc', fireflies: true, mist: 0.25,
    far: (f) => {
      hills(f, '#7094bc', 29, 15, 0.013, 6, 0.5); hills(f, '#4c7c84', 18, 11, 0.02, 11, 0.3); firs(f, '#3c7068', 17, 7, 3, 0.22);
      const g = T('#a8a0a0', f.air, 0.06); for (let x = Math.round(f.w * 0.22); x < f.w; x++) { const h = 2.5 + noise(x * 0.05, 5) * 4; for (let j = 0; j < h; j++) f.p.dot(x, f.y - h + j, g[j < 1 ? 5 : noise(x * 0.22, j) > 0.66 ? 2 : 3]); } // bare granite along the water
      for (const [x, h, c] of [[0.29, 25, 0], [0.33, 34, 1], [0.375, 22, 0], [0.8, 27, 1], [0.85, 40, 0], [0.9, 31, 1], [0.96, 44, 0]] as const) pine(f.p, x * f.w, f.y - 4, h * f.k, T(c ? '#2c6050' : '#3c7458', f.air, 0.05));
      for (const [x, h, s] of [[0.41, 25, 3], [0.755, 22, 8]] as const) { const X = x * f.w, Y = f.y - 3; for (const [dx, r] of [[0, 1], [4, 0.8]]) { f.p.limb(X + dx, Y, X + dx + 1, Y - h * r * f.k, 2, 1, T('#f0ece0')); for (let j = 2; j < h * r * 0.7; j += 4) f.p.rect(X + dx, Y - j * f.k, 1, 1, C('#4c4848')); f.p.blob(X + dx, Y - h * r * f.k * 0.86, 7 * f.k, 8 * f.k * r, T('#a8c04c', f.air, 0.04), { rough: 0.3, tex: 0.5, seed: s + dx }); } } // birches
      const x = Math.round(f.w * 0.5), t = T('#e8b04c'), y = f.y - 4; for (let j = 0; j < 11; j++) for (let i = -j * 0.85; i <= j * 0.85; i++) f.p.dot(x + i, y - 11 + j, Math.abs(i + 1) < j * 0.22 ? C(f.night ? LIT : '#6c4c34') : t[i > j * 0.3 ? 2 : i < -j * 0.45 ? 4 : 3]); if (f.night) for (let j = 3; j < 11; j++) f.lit.rect(x - 1 - j * 0.2, y - 11 + j, j * 0.4, 1, C(LIT)); // a tent
      const cx = x + 19; for (const [i, c] of [[-2, '#6c4830'], [0, '#8c5c38'], [2, '#6c4830']] as const) f.p.rect(cx + i, y - 1, 2, 2, C(c)); f.p.rect(cx, y - 3, 2, 2, C('#f8b038')); f.p.dot(cx + 1, y - 4, C('#f86c38')); if (f.night) f.lit.rect(cx, y - 3, 2, 2, C('#f8b038')); f.mark.smoke = [cx, y - 5]; // the camp fire
      const c = T('#d84c3c'), q = Math.round(f.w * 0.62); for (let i = 0; i < 27; i++) { const up = ((i - 13) / 13) ** 4 * 4; f.p.rect(q + i, f.y - 5 - up, 1, 5 + (up > 2 ? -1 : 0), c[3]); f.p.dot(q + i, f.y - 5 - up, c[5]); f.p.dot(q + i, f.y - 2 - up * 0.4, c[2]); } f.p.limb(q + 7, f.y - 5, q + 17, f.y - 9, 1, 1, T('#d8b070')); // the red canoe
    },
    under: (u) => {
      backhills(u, 36, 0.03, 2, 0.45); farRocks(u, '#5c7c98', 0.5); paintFloor(u); const o: Stone = { sea: u.look.water[2], fade: 0.34 };
      for (const [kind, x, hw, h, c, flip] of [['hero', 0.86, 30, 42, '#9c98a0', false], ['wedge', 0.7, 17, 18, '#a8a4a4', true], ['round', 0.985, 14, 24, '#94949c', false], ['slab', 0.77, 17, 9, '#a49c98', false], ['round', 0.635, 6, 6, '#9c98a0', false]] as const) rock(u.p, kind, x * u.w, u.floor(Math.min(u.w - 1, Math.round(x * u.w))) + 3, hw * u.k, h * u.k, c, { ...o, flip });
      const y = u.floor(Math.round(u.w * 0.42)) + 4, t = T('#4c7c74'), L = 34 * u.k + 8; for (let i = 0; i < L * 2; i++) { const k = i / L - 1, h = (1 - Math.abs(k) ** 3) * 8 * u.k + 2, X = u.w * 0.42 - L + i, Y = y - i * 0.09 - Math.abs(k) ** 4 * 4 * u.k; for (let j = 0; j < h; j++) u.p.dot(X, Y - h + j, blend(t[j < 1 ? 5 : j < 2 ? 1 : i % Math.max(7, Math.round(L * 0.34)) < 1 ? 1 : j > h - 2 ? 1 : k < -0.2 ? 4 : 3], C(u.look.water[2]), 0.2)); } // a canoe that did not make it
      for (const [x, h] of [[0.24, 24], [0.275, 38], [0.31, 27], [0.57, 20], [0.605, 30]]) plant(u, 'broad', x * u.w, h * u.k, h > 28 ? '#4c9468' : '#68a454'); meadow(u, 'grass', 4, 11, ['#6ca45c'], 7, 0.1, 0.6); frame(u, 'broad', 36, '#1c4c5c');
    },
    life: [float(LOON, CLOON, 0, 3), fly(BIRD, CB, 0.25, -10, 4), shoal(FRY, SILVER, 0.3, 12, 13)],
  },
  'north-bay': {
    water: ['#b0dcc8', '#3c8890', '#144858'], floor: '#74785c', ground: 'mud', stand: 'boat', swell: 0.6, rays: 1, motes: '#dcf4d8', fireflies: true, mist: 0.4,
    far: (f) => {
      hills(f, '#7ca0b4', 21, 10, 0.014, 8, 0.48); firs(f, '#4c7c70', 19, 8, 5, 0.32); for (const [x, h, c] of [[0.27, 20, 0], [0.31, 28, 1], [0.35, 17, 0], [0.41, 23, 1], [0.7, 19, 1], [0.745, 30, 0], [0.79, 22, 1], [0.87, 26, 0]] as const) pine(f.p, x * f.w, f.y - 5, h * f.k, T(c ? '#d8a83c' : '#38685c', f.air, 0.08)); // tamaracks turn gold between the spruces
      const m = T('#a8a450', f.air, 0.08); for (let x = 0; x < f.w; x++) { const h = (5 + noise(x * 0.07, 3) * 4) * f.k + 1; for (let j = 0; j < h; j++) f.p.dot(x, f.y - h + j, m[hash(x, 2) > 0.5 ? (j < 2 ? 5 : 3) : (j + x) % 4 ? 3 : 4]); }
      stamp(f.p, MOOSE, CMOOSE, f.w * 0.55, f.y - 12); reeds(f, f.w * 0.44, 11, 14 * f.k, 4, false); reeds(f, f.w * 0.9, 12, 17 * f.k, 6);
    },
    near: (f) => { const r = T('#a8b45c'); for (const [x, h, l] of [[0.86, 21, -3], [0.88, 29, 2], [0.9, 25, 4], [0.925, 33, -2], [0.95, 27, 3], [0.975, 22, 5]]) { const X = x * f.w, Y = f.y - h * f.k; f.p.limb(X, f.y + 2, X + l, Y, 1, 1, r); for (let j = 0; j < 7; j++) { f.p.dot(X + l + (j % 2 ? 1 : -1), Y + j, C('#d8b868')); if (j > 2) f.p.dot(X + l + (j % 2 ? -2 : 2), Y + j + 1, C('#a88448')); } } }, // wild rice
    under: (u) => {
      backhills(u, 28, 0.028, 4, 0.48); backweeds(u, 'broad', 11, 104, '#54806c', 5, 0.58); paintFloor(u); rock(u.p, 'round', u.w * 0.3, u.floor(Math.round(u.w * 0.3)) + 3, 13 * u.k, 13 * u.k, '#949890', { moss: '#6c9c58', sea: u.look.water[2], fade: 0.2 }); rock(u.p, 'slab', u.w * 0.225, u.floor(Math.round(u.w * 0.225)) + 4, 12 * u.k, 7 * u.k, '#a4a098', { sea: u.look.water[2], fade: 0.2 });
      for (const [x, h, c] of [[0.42, 74, 1], [0.455, 104, 0], [0.49, 88, 2], [0.53, 60, 1], [0.66, 82, 0], [0.7, 122, 1], [0.735, 96, 2], [0.775, 128, 0], [0.81, 104, 1], [0.85, 70, 2], [0.94, 112, 0], [0.975, 84, 1]]) plant(u, 'broad', x * u.w, h * u.k, ['#a89048', '#7c9c48', '#c09c54'][c]); // cabbage: bronze and green, almost to the top
      for (const [x, h] of [[0.36, 22], [0.39, 31], [0.57, 26], [0.6, 36], [0.63, 21], [0.895, 28]]) plant(u, 'feather', x * u.w, h * u.k, '#5c9c5c'); meadow(u, 'grass', 6, 13, ['#84a850'], 3); frame(u, 'broad', 72, '#2c5c4c');
    },
    life: [float(LOON, CLOON, 0, -2.5), fly(DRAGON, CDRAGON, 0.86, 17, 1), fly(BIRD, CB, 0.3, 9, 5), shoal(FRY, { s: '#7c9c84', S: '#d0e4c0' }, 0.34, 7, 10)],
  },
  // ---- winter all year ----
  frozen: {
    water: ['#a8dce8', '#4090ac', '#154c68'], floor: '#808470', ground: 'mud', stand: 'ice', iced: true, swell: 0, rays: 0.7, grey: 0.16, motes: '#f0ffff', air: 'snow', aurora: true,
    far: (f) => {
      hills(f, '#a8c4e0', 31, 13, 0.014, 5, 0.32); const s = T('#e8f4fc', f.air, 0.04); span(f, 4, 9, (x, i) => pine(f.p, x, f.y - 9 * f.k, (13 + hash(i, 5) * 13) * f.k, i % 2 ? T('#3c6c64', f.air, 0.18) : T('#4c7c74', f.air, 0.26), s)); drifts(f, 11 * f.k + 2, 3);
      const y = f.y - 2, w = f.w; hut(f, w * 0.33, y - 5 * f.k, '#48a0c0', 0.5 + f.k * 0.3); hut(f, w * 0.88, y - 5 * f.k, '#8c6cb0', 0.5 + f.k * 0.35); hut(f, w * 0.7, y - 2 * f.k, '#e8a83c', 0.55 + f.k * 0.6); hut(f, w * 0.48, y, '#d8503c', 0.6 + f.k * 0.75);
      const a = w * 0.4, b = w * 0.68, top = y - 25 * f.k - 3; for (const X of [a, b]) f.p.limb(X, y, X, top, 2, 1, T('#7c5c48')); for (let i = 0; i <= 30; i++) { const k = i / 30, X = a + (b - a) * k, Y = top + 1 + 4 * k * (1 - k) * 8; f.p.dot(X, Y, C('#48405c')); if (i % 4 === 2) { const c = C(['#f86858', '#fcd860', '#68c8f0', '#7cdc78'][(i >> 2) % 4]); f.p.rect(X, Y + 1, 2, 2, c); if (f.night) f.lit.rect(X, Y + 1, 2, 2, c); } } // lamps on a string
      const q = Math.round(w * 0.625); f.p.rect(q, y - 4, 6, 1, C('#8c5c38')); f.p.rect(q + 1, y - 3, 1, 3, C('#6c4430')); f.p.rect(q + 4, y - 3, 1, 3, C('#6c4430')); f.p.rect(q + 2, y - 6, 2, 2, C('#f8f8f8')); f.p.dot(q + 4, y - 6, C('#f8f8f8')); // cocoa on a stool
    },
    under: (u) => {
      backhills(u, 30, 0.03, 6, 0.5); farRocks(u, '#5c8494', 0.55); paintFloor(u); const o: Stone = { sea: u.look.water[2], fade: 0.25 };
      for (const [kind, x, hw, h, c, flip] of [['block', 0.9, 21, 27, '#8c949c', false], ['wedge', 0.79, 13, 13, '#989c9c', true], ['slab', 0.965, 14, 9, '#a0a09c', false], ['round', 0.24, 10, 10, '#8c949c', true], ['slab', 0.3, 11, 6, '#989c9c', true]] as const) rock(u.p, kind, x * u.w, u.floor(Math.round(x * u.w)) + 3, hw * u.k, h * u.k, c, { ...o, flip });
      const X = u.w * 0.62, Y = u.floor(Math.round(X)) + 3; u.p.limb(X, Y, X + 9 * u.k, Y - 11 * u.k, 2, 2, T('#a87c50')); u.p.blob(X - 6 * u.k, Y - 3 * u.k, 6 * u.k, 4 * u.k, T('#6c88a0'), { rough: 0, tex: 0, floor: Y }); // somebody lost a bucket
      for (const [x, h] of [[0.4, 24], [0.435, 36], [0.47, 20], [0.72, 28], [0.75, 18]]) plant(u, 'feather', x * u.w, h * u.k, h > 25 ? '#5c9c7c' : '#74ac74'); meadow(u, 'grass', 5, 11, ['#74a070'], 3); frame(u, 'feather', 34, '#28586c');
    },
    life: [shoal(FRY, SILVER, 0.4, 8, 12)],
  },
  'frozen-reeds': {
    water: ['#b0e0e0', '#4c94a4', '#184c5c'], floor: '#7c7c58', ground: 'mud', stand: 'ice', iced: true, swell: 0, rays: 0.8, grey: 0.18, motes: '#f0ffff', air: 'snow', aurora: true,
    far: (f) => {
      hills(f, '#b8d0e4', 24, 11, 0.016, 5, 0.3); const s = T('#e8f4fc', f.air, 0.02), g = T('#3c6c64', f.air, 0.12); for (const [x, h] of [[0.24, 17], [0.28, 25], [0.32, 20], [0.36, 28], [0.41, 16], [0.68, 15], [0.73, 24], [0.78, 32], [0.83, 22], [0.88, 29], [0.94, 19]]) pine(f.p, x * f.w, f.y - 8 * f.k, h * f.k, h > 20 ? g : T('#4c7c70', f.air, 0.2), s); drifts(f, 10 * f.k + 2, 7);
      const t = T('#c8a060', f.air, 0.06); for (const [x0, n, H] of [[0.42, 13, 15], [0.55, 8, 10], [0.88, 10, 14]]) for (let i = 0; i < n; i++) { const x = x0 * f.w + i * 2.4 + hash(i, 4), h = H * f.k * (0.6 + hash(i, x0 * 9) * 0.4); f.p.limb(x, f.y, x + 2, f.y - h, 1, 1, t); if (i % 3 === 0) f.p.rect(x + 1.5, f.y - h - 1, 2, 4, C('#8c5c3c')); if (i % 3 === 0) f.p.rect(x + 1.5, f.y - h - 2, 2, 1, C('#f8fcff')); } // dry reeds with caps of snow
      hut(f, f.w * 0.63, f.y - 3 * f.k, '#5ca468', 0.5 + f.k * 0.5);
    },
    near: (f) => { const t = T('#d8b070'); for (const [x, h, l] of [[0.87, 22, 3], [0.89, 32, 5], [0.905, 27, -2], [0.93, 36, 4], [0.95, 25, 6], [0.975, 31, 3]]) { const X = x * f.w, Y = f.y - 7 - h * f.k; f.p.limb(X, f.y - 5, X + l, Y, 1, 1, t); if (h > 26) { f.p.rect(X + l - 1, Y - 1, 3, 6, C('#8c5c3c')); f.p.rect(X + l - 1, Y - 2, 3, 2, C('#f8fcff')); } } },
    under: (u) => {
      backhills(u, 26, 0.03, 6, 0.5); backweeds(u, 'broad', 14, 72, '#4c8c6c', 6, 0.5); paintFloor(u); boulder(u, u.w * 0.9, 14 * u.k, '#808c94', '#6c9058'); boulder(u, u.w * 0.34, 9 * u.k, '#8c9498'); log(u, u.w * 0.55, 34 * u.k + 6, 4 * u.k + 1, 0.07);
      for (const x of [0.87, 0.89, 0.905, 0.93, 0.95, 0.975]) u.p.limb(x * u.w, 0, x * u.w - 2, u.floor(Math.round(x * u.w)) + 2, 1, 1, T('#a89458', u.look.water[1], 0.25)); meadow(u, 'broad', 10, 74, ['#5c9c58', '#4c8c5c', '#7cac50'], 4, 0.2, 0.98); meadow(u, 'feather', 7, 30, ['#58986c'], 9); meadow(u, 'grass', 6, 13, ['#7ca058'], 3); litter(u, [3, 1], 5, 3); frame(u, 'broad', 50, '#28584c');
    },
    life: [shoal(FRY, SILVER, 0.34, 9, 11)],
  },
  'frozen-deep': {
    water: ['#84c4dc', '#24608c', '#081c40'], floor: '#4c5c70', ground: 'stones', lay: 1, stand: 'ice', iced: true, swell: 0, rays: 0.5, grey: 0.1, motes: '#c8e8f8', air: 'snow', aurora: true, shallow: 1.12,
    far: (f) => {
      peaks(f, '#8ca8d0', 42, 61, 4, 0.34, 0.9); hills(f, '#c8dcf0', 13, 6, 0.02, 2, 0.14); drifts(f, 9 * f.k + 2, 9); hut(f, f.w * 0.79, f.y - 3 * f.k, '#d8503c', 0.5 + f.k * 0.45);
      for (const [x, c] of [[0.42, '#f86040'], [0.52, '#f8b838'], [0.62, '#f86040']] as const) { const X = Math.round(x * f.w), Y = f.y - 3; f.p.rect(X - 3, Y, 7, 1, C('#6c4c38')); f.p.rect(X, Y - 9, 1, 9, C('#8c6448')); f.p.rect(X + 1, Y - 9, 5, 3, C(c)); f.p.dot(X + 5, Y - 8, C(mix(c, '#401820', 0.3))); } // little flags that pop up when a fish bites
      const b = T('#a4d4f0', f.air, 0.05); for (const [x, w, h] of [[0.3, 9, 8], [0.345, 6, 5], [0.93, 11, 10]]) for (let j = 0; j < h * f.k; j++) for (let i = -w * (0.3 + j / h * 0.7); i < w * (0.5 + j / h * 0.4); i++) f.p.dot(x * f.w + i, f.y - 2 - h * f.k + j, b[i > w * 0.2 ? 2 : j < 1 ? 5 : 4]); // slabs of ice pushed up by the cold
    },
    under: (u) => {
      backhills(u, 62, 0.02, 3, 0.55); back(u, 0.5, (p) => { rock(p, 'tower', u.w * 0.24, u.bed + 4, 26 * u.k, 92 * u.k, '#2c4c70'); rock(p, 'tower', u.w * 0.6, u.bed + 4, 19 * u.k, 60 * u.k, '#2c4c70', { flip: true }); }); paintFloor(u);
      const deep: Stone = { sea: u.look.water[2], fade: 0.62 }; for (const [kind, x, hw, h, c, flip] of [['tower', 0.99, 0.1, 0.95, 0, true], ['tower', 0.9, 0.085, 0.7, 1, false], ['tower', 0.81, 0.07, 0.42, 0, true], ['block', 0.95, 0.09, 0.4, 2, false], ['wedge', 0.86, 0.08, 0.24, 1, true], ['slab', 0.76, 0.07, 0.11, 2, false]] as const) rock(u.p, kind, x * u.w, u.floor(Math.min(u.w - 1, Math.round(x * u.w))) + 3, hw * u.w, h * u.bed, ['#6c7c94', '#5c6c88', '#7888a0'][c], { ...deep, flip });
      const o: Stone = { sea: u.look.water[2], fade: 0.4 }; rock(u.p, 'block', u.w * 0.64, u.floor(Math.round(u.w * 0.64)) + 3, 13 * u.k, 13 * u.k, '#64748c', o); rock(u.p, 'slab', u.w * 0.27, u.floor(Math.round(u.w * 0.27)) + 4, 17 * u.k, 10 * u.k, '#5c6c84', o); rock(u.p, 'round', u.w * 0.2, u.floor(Math.round(u.w * 0.2)) + 5, 9 * u.k, 9 * u.k, '#64748c', o);
      frame(u, 'grass', 20, '#102c4c');
    },
    life: [shoal(FRY, { s: '#5c84a4', S: '#b0d4e8' }, 0.3, 7, 14)],
  },
  // ---- the south ----
  'river-dam': {
    water: ['#c0b47c', '#8c8458', '#484834'], floor: '#7c6848', ground: 'mud', stand: 'boat', swell: 1.4, rays: 0.5, motes: '#ece0b4', foam: [0.86], flow: 0.7, fireflies: true,
    far: (f) => {
      hills(f, '#84a884', 24, 10, 0.016, 5, 0.45); bluff(f, '#c8b490', (x) => Math.max(0, (17 + noise(x * 0.05, 4) * 9) * Math.min(1, Math.max(0, (f.w * 0.58 - x) / (f.w * 0.1)))), 6, '#7ca850', 0.22); thicket(f, '#5c9048', 11, 11, 5, 0.12);
      const x = Math.round(f.w * 0.5), y = f.y - 1, w = T('#f0ece0', f.air, 0.04), r = T('#c8503c', f.air, 0.04), b = T('#8c5c44', f.air, 0.06); // a tow boat that pushes three barges upstream
      for (const q of [0, 1, 2]) { f.p.rect(x + 24 + q * 25, y - 5, 24, 5, b[3]); f.p.rect(x + 24 + q * 25, y - 5, 24, 1, b[5]); f.p.rect(x + 47 + q * 25, y - 5, 1, 5, b[1]); for (const [a, h] of [[4, 3], [10, 4], [16, 3]]) f.p.blob(x + 25 + q * 25 + a, y - 5, 4, h, T(q === 1 ? '#50505c' : '#d8b468', f.air, 0.05), { rough: 0.1, floor: y - 6 }); }
      f.p.rect(x, y - 5, 23, 5, r[3]); f.p.rect(x, y - 5, 23, 1, r[5]); f.p.rect(x + 3, y - 11, 17, 6, w[4]); f.p.rect(x + 6, y - 16, 12, 5, w[4]); f.p.rect(x + 9, y - 21, 8, 5, w[5]); for (const [a, c, n] of [[5, 9, 4], [8, 14, 3], [10, 19, 2]]) for (let i = 0; i < n; i++) (f.night ? f.lit : f.p).rect(x + a + i * 3, y - c, 2, 2, C(f.night ? LIT : '#486c8c')); f.p.rect(x + 2, y - 11, 19, 1, r[3]); f.p.rect(x + 5, y - 16, 14, 1, r[3]); f.p.rect(x + 8, y - 22, 10, 1, r[3]); f.p.rect(x + 3, y - 19, 3, 8, C('#38404c')); f.mark.smoke = [x + 4, y - 21];
    },
    near: (f) => { const c = Math.round(f.w * 0.72), g = T('#48a068'); f.p.limb(c, f.y + 3, c, f.y - 15 * f.k, 2, 2, T('#6c5c50')); f.p.rect(c - 4, f.y - 15 * f.k - 8, 9, 9, g[3]); f.p.rect(c - 4, f.y - 15 * f.k - 8, 9, 1, g[5]); f.p.rect(c - 2, f.y - 15 * f.k - 5, 5, 3, C('#f4f4e8')); const o: Stone = { sea: '#484834', fade: 0.1 }; rock(f.p, 'slab', f.w * 0.9, f.y + 3, 13, 6, '#a89c88', o); rock(f.p, 'block', f.w * 0.985, f.y + 3, 14, 10, '#9c9484', o); }, // a day mark: keep off the stones
    under: (u) => {
      backhills(u, 28, 0.025, 6, 0.55); back(u, 0.6, (p) => { deadTree(p, 'crown', u.w * 0.3, u.bed + 4, 46 * u.k, T('#5c4c34'), true); }); paintFloor(u); u.p.limb(u.w * 0.72, 0, u.w * 0.72, u.floor(Math.round(u.w * 0.72)), 3, 3, T('#5c5040'));
      const o: Stone = { sea: u.look.water[2], fade: 0.34, moss: '#8c9048' }; for (const [kind, x, y, hw, h, c, flip] of [['block', 0.99, 0.72, 0.1, 0.34, 1], ['slab', 0.9, 0.72, 0.09, 0.24, 0, true], ['wedge', 0.94, 0.5, 0.1, 0.26, 2], ['block', 0.82, 0.48, 0.085, 0.24, 1, true], ...WALL] as typeof WALL) rock(u.p, kind, x * u.w, u.floor(Math.min(u.w - 1, Math.round(x * u.w))) + 4 - y * u.bed, hw * u.w, h * u.bed + 4, ['#a4967c', '#94886c', '#b0a488'][c], { ...o, flip: !!flip });
      log(u, u.w * 0.22, 38 * u.k + 8, 5 * u.k + 1, 0.06); for (const [x, h] of [[0.18, 17], [0.2, 25], [0.37, 14]]) plant(u, 'grass', x * u.w, h * u.k, '#80984c'); litter(u, [3, 3], 5, 6); frame(u, 'grass', 28, '#4c5030');
    },
    life: [fly(PELICAN, CPELICAN, 0.3, 9, 2), fly(GULL, CGULL, 0.5, -11, 2), shoal(FRY, { s: '#8c8054', S: '#d0c48c' }, 0.3, 11, 12)],
  },
  'swamp-bayou': {
    water: ['#b8b46c', '#747c44', '#34402c'], floor: '#5c5434', ground: 'mud', stand: 'dock', swell: 0.4, rays: 0.7, motes: '#f0f098', lily: [0.47, 0.54, 0.86, 0.93], petal: '#fcf0f8', mist: 0.5, fireflies: true,
    far: (f) => {
      hills(f, '#9cb890', 27, 8, 0.02, 4, 0.5); thicket(f, '#7ca474', 25, 14, 3, 0.4); for (const [x, h, s] of [[0.28, 46, 2], [0.4, 40, 5], [0.93, 50, 9]]) cypress(f, x * f.w, h * f.k, '#6c9c58', s, 0.2); thicket(f, '#5c8c48', 9, 10, 8, 0.1);
      const x = Math.round(f.w * 0.6), y = f.y - Math.round(5 * f.k + 3), w = T('#a08468'), r = T('#a8604c'); // a house on stilts, with a porch, a rocking chair and a lamp
      for (const q of [0, 11, 22, 33]) f.p.rect(x + q, y, 2, f.y - y + 1, w[1]); f.p.rect(x - 3, y - 1, 42, 2, w[4]); f.p.rect(x + 11, y - 13, 24, 12, w[3]); for (let j = 2; j < 12; j += 3) f.p.rect(x + 11, y - j - 1, 24, 1, w[2]); for (let j = 0; j < 7; j++) f.p.rect(x - 3 + j * (j > 3 ? 2.4 : 3.4), y - 13 - j, 41 - j * (j > 3 ? 3.6 : 4.4), 1, r[j < 1 ? 1 : j % 2 ? 3 : 4]); f.p.rect(x - 1, y - 13, 1, 12, w[2]);
      f.p.rect(x + 15, y - 10, 5, 9, C('#5c3c34')); (f.night ? f.lit : f.p).rect(x + 25, y - 9, 6, 4, C(f.night ? LIT : '#6c9cac')); f.p.rect(x + 28, y - 9, 1, 4, w[1]); f.p.rect(x + 3, y - 6, 1, 5, C('#6c4430')); f.p.rect(x + 3, y - 3, 4, 1, C('#6c4430')); f.p.rect(x + 30, y - 24, 3, 6, C('#a89c94')); f.mark.smoke = [x + 31, y - 26]; if (f.night) f.lit.rect(x + 8, y - 12, 2, 2, C(LIT)); else f.p.rect(x + 8, y - 12, 2, 2, C('#f8d868'));
      stamp(f.p, EGRET[0], CH, f.w * 0.5, f.y - 11); reeds(f, f.w * 0.84, 9, 13 * f.k, 4);
    },
    near: (f) => { hanging(f.p, f.w * 0.5, f.w, 0, f.y * 0.34, T('#a4b08c'), 7, 6); wood(f.p, [[f.w * 0.48, -4], [f.w * 0.7, 3], [f.w * 0.88, 1], [f.w + 5, 7]], 3, 7, T('#74604c')); },
    under: (u) => {
      backhills(u, 26, 0.03, 6, 0.55); back(u, 0.62, (p) => { for (const [x, w] of [[0.3, 7], [0.55, 6], [0.9, 8]]) bole(p, x * u.w, u.bed + 4, u.bed + 4, w * u.k, 9 * u.k, T('#5c5840')); }); paintFloor(u);
      log(u, u.w * 0.57, 58 * u.k + 8, 7 * u.k + 1, 0.05); deadTree(u.p, 'crown', u.w * 0.94, u.floor(Math.round(u.w * 0.94)) + 3, 66 * u.k, T('#6c5840'), false, -0.12); for (const x of [0.47, 0.54, 0.86, 0.93]) plant(u, 'stem', x * u.w, u.floor(Math.round(x * u.w)), '#7c9848'); u.p.blob(u.w * 0.3, u.floor(Math.round(u.w * 0.3)), 6 * u.k + 2, 5 * u.k + 1, T('#5c5c48'), { rough: 0.04, tex: 0.1, floor: u.floor(Math.round(u.w * 0.3)) + 2 }); // an old turtle shell
      for (const [x, h] of [[0.22, 24], [0.25, 36], [0.28, 20], [0.4, 30], [0.43, 19], [0.76, 26], [0.79, 38], [0.82, 22]]) plant(u, 'feather', x * u.w, h * u.k, h > 28 ? '#6c9840' : '#8ca448'); meadow(u, 'grass', 5, 14, ['#8c9c40'], 5); frame(u, 'feather', 46, '#404c28');
    },
    life: [float(GATOR, CGATOR, 0, 2.2), fly(DRAGON, { ...CDRAGON, b: '#e05c3c' }, 0.85, 15, 1), fly(GULL, { w: '#fcfcfc', g: '#e0e8ec', y: '#383848' }, 0.34, -9, 3), shoal(FRY, { s: '#7c8448', S: '#ccd080' }, 0.36, 6, 9)],
  },
  'swamp-knees': { // black water, stained like tea, and cypresses in their autumn red
    water: ['#c89c5c', '#7c5430', '#2c2020'], floor: '#54402c', ground: 'mud', stand: 'boat', swell: 0.3, rays: 0.7, motes: '#f8d890', mist: 0.8, fireflies: true, air: 'leaves',
    far: (f) => {
      hills(f, '#c0a888', 29, 8, 0.02, 7, 0.5); for (const [x, h, c, s] of [[0.24, 44, 1, 3], [0.36, 54, 0, 6], [0.61, 47, 1, 2], [0.83, 56, 0, 8]] as const) cypress(f, x * f.w, h * f.k, c ? '#c87040' : '#d89048', s, 0.24); thicket(f, '#9c9050', 8, 10, 8, 0.14); stamp(f.p, EGRET[0], CH, f.w * 0.44, f.y - 11);
    },
    near: (f) => { trunks(f, 0); canopy(f, 0, 12 * f.k, '#c86c3c', 5, 0.42, 1.02); hanging(f.p, f.w * 0.44, f.w, 9 * f.k, f.y * 0.36, T('#a8a888'), 7, 7); },
    under: (u) => {
      backhills(u, 28, 0.03, 6, 0.55); back(u, 0.62, (p) => { for (const [x, w] of [[0.17, 7], [0.33, 9], [0.61, 8], [0.84, 7]]) bole(p, x * u.w, u.bed + 4, u.bed + 4, w * u.k, 10 * u.k, T('#5c4430')); }); paintFloor(u); trunks(u, 1);
      const x = u.w * 0.31, y = u.floor(Math.round(x)) - 6 * u.k, t = T('#74543c'), r = 8 * u.k + 1; timber(u.p, x, y, x + 40 * u.k, y - 2, r * 2, t); for (let j = -r; j <= r; j++) for (let i = -r * 0.5; i <= r * 0.5; i++) if (Math.hypot(i / (r * 0.44), j / (r * 0.74)) < 1) u.p.dot(x + i, y + j, C('#201418')); mossy(u.p, x + r, x + 36 * u.k, () => y - r, '#8c8c40'); // a hollow log: a flathead's front door
      for (let i = 0; i < 12; i++) { const X = [0.2, 0.26, 0.29, 0.4, 0.45, 0.57, 0.6, 0.65, 0.8, 0.84, 0.88, 0.98][i] * u.w; stamp(u.p, LEAF[i % 2], { r: '#a04c2c', R: '#d8803c' }, X, u.floor(Math.min(u.w - 1, Math.round(X))) + 3 + [6, 20, 11, 27, 14, 8, 24, 17, 9, 26, 16, 21][i] * u.k); } for (const [X, h] of [[0.18, 17], [0.21, 26], [0.61, 18], [0.635, 27]]) plant(u, 'grass', X * u.w, h * u.k, '#9c8c40'); frame(u, 'grass', 32, '#40301c');
    },
    life: [float(GATOR, CGATOR, 0, 2.5), drift(LEAF, CL, 0.1, 7, 3), shoal(FRY, { s: '#8c6c40', S: '#e0b870' }, 0.36, 6, 8)],
  },
  'flats-beach': {
    water: ['#b8f8e8', '#48ccd0', '#1c8cac'], floor: '#f0d8a0', ground: 'sand', stand: 'bank', earth: ['#fce8b0', '#e8c888'], swell: 2.2, rays: 1.3, clouds: 0.5, motes: '#fcfcf0', foam: [0.62], hot: true,
    far: (f) => {
      const s = T('#fce4ac', f.air, 0.03); hills(f, '#8cc8c0', 8, 5, 0.02, 4, 0.5); for (let x = Math.round(f.w * 0.36); x < f.w; x++) { const h = Math.min(1, (x - f.w * 0.36) / (f.w * 0.2)) * (6 + noise(x * 0.04, 3) * 4) * f.k; for (let j = 0; j < h; j++) f.p.dot(x, f.y - h + j, s[j < 1 ? 5 : noise(x * 0.2, j) > 0.7 ? 2 : 3]); }
      const g = T('#5cac4c'), w = T('#b08c60'), y = f.y - 5 * f.k; for (const [x, h, l] of [[0.66, 34, -9], [0.72, 43, 7], [0.95, 38, -11]]) palm(f.p, x * f.w, y, h * f.k, l * f.k, g, w); thicket({ ...f, w: f.w } as Far, '#78b85c', 0, 90, 2);
      const u = Math.round(f.w * 0.55), top = y - 12; f.p.rect(u, top, 1, 14, C('#f8f8f0')); for (let i = -9; i <= 9; i++) { const h = Math.round(Math.sqrt(1 - (i / 10) ** 2) * 6), c = C(['#f05848', '#fcfcf4'][Math.floor((i + 9) / 4) % 2]); f.p.rect(u + i, top - h + 1, 1, h, c); } f.p.rect(u - 9, top + 1, 19, 1, C('#c84040')); // a parasol, a towel, a cool box
      f.p.rect(u + 3, y + 1, 12, 2, C('#48a0e0')); for (let i = 0; i < 12; i += 4) f.p.rect(u + 3 + i, y + 1, 2, 2, C('#f8f8f0')); f.p.rect(u - 9, y - 2, 6, 4, C('#e84c48')); f.p.rect(u - 9, y - 3, 6, 1, C('#f8f8f0'));
      const k = Math.round(f.w * 0.8), b = T('#f0b860'); f.p.rect(k, y - 11, 15, 12, b[3]); f.p.rect(k + 12, y - 11, 3, 12, b[2]); f.p.rect(k + 2, y - 8, 8, 4, C('#5c4438')); f.p.rect(k + 1, y - 4, 10, 1, C('#fcf0c8')); for (let i = -2; i < 17; i += 1) f.p.rect(k + i, y - 14 - (i < 0 || i > 14 ? 0 : 1), 1, 3, C(Math.floor((i + 2) / 3) % 2 ? '#fcfcf4' : '#48b0a8')); if (f.night) f.lit.rect(k + 2, y - 8, 8, 4, C(LIT)); // a bar with a striped roof
    },
    under: (u) => {
      backhills(u, 24, 0.02, 4, 0.6); paintFloor(u); const o: Stone = { sea: u.look.water[1], fade: 0.24 }; rock(u.p, 'slab', u.w * 0.86, u.floor(Math.round(u.w * 0.86)) + 4, 24 * u.k, 13 * u.k, '#d8bc94', o); rock(u.p, 'round', u.w * 0.955, u.floor(Math.round(u.w * 0.955)) + 4, 14 * u.k, 17 * u.k, '#ccb08c', o); rock(u.p, 'round', u.w * 0.775, u.floor(Math.round(u.w * 0.775)) + 5, 7 * u.k, 6 * u.k, '#d8bc94', o);
      for (const [x, y, c] of [[0.34, 9, '#f07850'], [0.6, 15, '#f0a050']] as const) { const X = x * u.w, Y = u.floor(Math.round(X)) + y * u.k + 4, r = 5 * u.k + 1; for (let a = 0; a < 5; a++) u.p.limb(X, Y, X + Math.cos(a * 1.257 - 1.57) * r, Y + Math.sin(a * 1.257 - 1.57) * r * 0.62, 3 * u.k, 1, T(c)); } litter(u, [0, 1, 2, 0], 9, 5); // starfish and shells
      const X = u.w * 0.47, Y = u.floor(Math.round(X)) + 1, t = T('#f4e4b8'), z = u.k; u.p.rect(X - 12 * z, Y - 7 * z, 24 * z, 8 * z, t[3]); for (const q of [-12, -3, 6]) { u.p.rect(X + q * z, Y - 13 * z, 6 * z, 7 * z, t[4]); u.p.rect(X + (q + 1) * z, Y - 15 * z, 1.6 * z, 2 * z, t[4]); u.p.rect(X + (q + 4) * z, Y - 15 * z, 1.6 * z, 2 * z, t[4]); u.p.rect(X + (q + 5) * z, Y - 13 * z, z, 13 * z, t[2]); } u.p.rect(X - 2 * z, Y - 4 * z, 4 * z, 4 * z, C('#a88450')); // a sand castle the tide came for
      for (const [x, h] of [[0.24, 13], [0.27, 19], [0.7, 12], [0.72, 17]]) plant(u, 'grass', x * u.w, h * u.k, '#5cb878'); frame(u, 'grass', 26, '#2c8c8c');
    },
    life: [fly(PELICAN, CPELICAN, 0.26, 10, 3), fly(GULL, CGULL, 0.46, -12, 2), shoal(FRY, { s: '#58b0bc', S: '#ecfcfc' }, 0.4, 13, 16)],
  },
  // ---- the far ends of the Earth ----
  'ice-glacier': {
    aurora: true, water: ['#a4ecf8', '#3ca4d4', '#144c88'], floor: '#8ca4b8', ground: 'stones', stand: 'ice', swell: 0.9, rays: 1, motes: '#ffffff', mist: 0.35,
    far: (f) => { peaks(f, '#90acd0', 38, 52, 7, 0.38, 0.95); glacier(f, 0.4, 34, 0.12); },
    near: (f) => glacier(f, 0.78, 58, 0),
    under: (u) => {
      backhills(u, 32, 0.04, 6, 0.5); back(u, 0.42, (p) => wall({ ...u, p }, 0.52, 0.78)); paintFloor(u); wall(u, 0.76, 1); const o: Stone = { sea: u.look.water[2], fade: 0.3 }; rock(u.p, 'block', u.w * 0.64, u.floor(Math.round(u.w * 0.64)) + 3, 13 * u.k, 15 * u.k, '#8ca0b4', o); rock(u.p, 'slab', u.w * 0.54, u.floor(Math.round(u.w * 0.54)) + 4, 12 * u.k, 7 * u.k, '#98acbc', o); rock(u.p, 'round', u.w * 0.27, u.floor(Math.round(u.w * 0.27)) + 3, 9 * u.k, 9 * u.k, '#8ca0b4', o);
      for (const [x, y, z, h] of [[0.36, 5, 15, 9], [0.45, 16, 9, 5]]) { const t = T('#c0ecfc'); for (let j = 0; j < h * u.k; j++) { const k = 1 - j / (h * u.k); for (let i = -z * k; i < z * k; i++) u.p.dot(x * u.w + i, y + j, blend(t[i > z * k * 0.4 ? 2 : j < 1 ? 5 : 4], C(u.look.water[1]), 0.2)); } } // pieces that broke off
      plant(u, 'arms', u.w * 0.42, 9 * u.k + 2, '#f8d0b8', 0, u.plants, u.floor(Math.round(u.w * 0.42)) + 8 * u.k); litter(u, [0, 2], 6, 3); frame(u, 'feather', 24, '#386c94');
    },
    life: [fly(GULL, { w: '#f0f4f8', g: '#98a4b8', y: '#58606c' }, 0.3, 11, 2), drift(SEAL, CSEAL, 0.32, -14), shoal(FRY, SILVER, 0.5, 10, 14)],
  },
};
/** The front of a glacier: across, how high, how far it leans; broad towers with deep blue clefts between them. */
const ICE: [number, number, number][] = [[0, 0.46, 0], [0.1, 0.7, 0.1], [0.27, 0.62, -0.1], [0.38, 0.95, 0.06], [0.6, 0.8, -0.08], [0.73, 1.04, 0.05]];
function glacier(f: Far, from: number, h: number, fog: number): void {
  const s = T('#d8f0fc', f.air, fog), b = T('#84c8f0', f.air, fog), W = (1.02 - from) * f.w, H0 = h * f.k;
  ICE.forEach(([a, H, lean], i) => {
    const x0 = from * f.w + a * W, x1 = from * f.w + (ICE[i + 1]?.[0] ?? 1.02) * W + 2, n = x1 - x0, top = (x: number) => { const u = (x - x0) / n; return H0 * (H - 0.1 * Math.max(0, 0.22 - u) * 4 - 0.12 * Math.max(0, u - 0.7) * 3) - noise(x * 0.16, i + 3) * 3; };
    for (let x = Math.floor(x0) - 4; x < x1 + 5; x++) for (let j = 0, m = top(x); j < m; j++) {
      const k = j / m, X = x - lean * j, u = (X - x0) / n, y = f.y + 1 - j; if (u < 0 || u > 1) continue;
      const face = u > 0.68 + noise(j * 0.12, i) * 0.12, cleft = u > 0.96 || Math.abs(u - 0.36 - (noise(j * 0.09, i + 7) - 0.5) * 0.16) < 0.6 / n && k < 0.72;
      f.p.dot(x, y, m - j < 1.2 ? C('#ffffff') : m - j < 4 ? s[5] : cleft ? b[2] : k < 0.1 ? b[face ? 2 : 3] : face ? b[4] : u < 0.12 ? s[5] : (Math.floor(j / 9 + noise(x * 0.05, i) * 2) % 3 === 0 && k < 0.6) ? b[5] : s[4]);
    }
  });
}
/** The same ice below the water: it leans back as it goes down, scalloped by the sea, and fades into the blue. */
function wall(u: Under, from: number, k: number): void {
  const s = T('#b8ecfc'), h = u.bed * k, sea = C(u.look.water[1]), W = (1.02 - from) * u.w, bay = 26 * u.k + 5;
  for (let y = 0; y < h; y++) { const q = y / h, x0 = from * u.w + q * q * W * 0.55 + Math.abs(Math.sin((y / bay) * 3.1416)) * -4 * u.k + noise(y * 0.06, 4) * 5 * u.k; for (let x = Math.round(x0); x < u.w; x++) { const d = x - x0, v = (y + Math.sin(x * 0.07) * 5 + d * 0.35) / bay, e = v - Math.floor(v); u.p.dot(x, y, blend(s[d < 2 ? 5 : d < 6 * u.k ? 4 : e < 0.06 ? 5 : e < 0.3 ? 4 : e > 0.9 ? 2 : 3], sea, 0.14 + q * 0.5)); } }
}
/** Three giants of the forest that fell into the river, with a row of young firs on the oldest. */
function fallen3(q: Both): void {
  const wet = 'look' in q, D = q.deep, y = q.foot(Math.round(q.w * 0.7)) + 2, t = [T('#7c5c48'), T('#8c6c54'), T('#6c5444')], X = (a: number) => a * q.w;
  if (wet) { timber(q.p, X(0.43), y - D * 0.02, X(1.04), y - D * 0.4, Math.max(6, D * 0.12), t[2], 3, [0.3, 0.62]); timber(q.p, X(0.56), y - D * 0.13, X(1.05), y - D * 0.78, Math.max(6, D * 0.14), t[1], 5, [0.42]); mossy(q.p, X(0.6), X(0.98), (x) => y - D * 0.13 - ((x - X(0.56)) / (X(1.05) - X(0.56))) * D * 0.65 - D * 0.055, '#5c9048'); }
  const a: [number, number] = [X(0.55), y - D * 1.0], b: [number, number] = [X(1.05), y - D * 1.12], w = Math.max(9, D * 0.17); timber(q.p, a[0], a[1], b[0], b[1], w, t[0], 0, [], false); mossy(q.p, a[0] + w * 0.4, b[0], (x) => a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]) - w * 0.5, '#6cac48');
  if (!wet) for (const [x, h] of [[0.68, 11], [0.76, 17], [0.83, 12], [0.9, 21]]) pine(q.p, X(x), a[1] + ((X(x) - a[0]) / (b[0] - a[0])) * (b[1] - a[1]) - w * 0.5 + 1, h * q.k, T('#48805c')); else hanging(q.p, X(0.58), X(1), y - D * 0.98 + w * 0.4, D * 0.13, T('#5c8c48'), 4, 5);
  if (!wet) for (const [x, s] of [[0.62, 6], [0.72, 8], [0.97, 8]]) fern(q.p, X(x), a[1] + ((X(x) - a[0]) / (b[0] - a[0])) * (b[1] - a[1]) - w * 0.5 + 1, s * (0.5 + q.k * 0.5), T('#6cb450'));
}
