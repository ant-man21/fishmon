// The look of every fishing spot, one recipe each. Battles use these too. The
// other places at each water are in places.ts.
import { mix } from '../art/color.ts';
import { blend, C, hash, noise, Pix, stamp, T } from './pix.ts';
import { deadTree } from './stone.ts';
import { acacia, back, backhills, backweeds, BIRD, BLUE, boulder, CB, CDL, CDUCK, CGULL, CH, CL, CM, coral, CSAIL, CSEAL, CSHIP, CT, drift, DUCK, DUCKLING, farRocks, FLASH, float, fly, frame, FRY, GULL, HERON, hills, house, JELLY, LEAF, lighthouse, LIT, litter, log, MACAW, meadow, paintFloor, palm, peaks, pine, plant, reeds, rocks, SAIL, SEAL, SHIP, shoal, SILVER, span, thicket, tree, TURTLE, WEED, type CoralKind, type Look } from './nature.ts';

export const LOOKS: Record<string, Look> = {
  pond: {
    lily: [0.66, 0.74, 0.85, 0.93], frog: true, fireflies: true,
    water: ['#98d0a0', '#4c9880', '#1c5c5c'], floor: '#847848', ground: 'mud', stand: 'dock', swell: 0.7, rays: 0.8, motes: '#d8f0b0',
    far: (f) => {
      hills(f, '#7cb868', 17, 9, 0.018, 3, 0.42); hills(f, '#94bc50', 10, 8, 0.022, 8, 0.2);
      for (let i = 0; i < 4; i++) for (let x = 0; x < f.w; x++) { const y = f.y - 4 - i * 2.6 * f.k - noise(x * 0.022, 8) * 3; if ((x + i * 9) % 46 < 26) f.p.dot(x, y, T('#c8b850', f.air, 0.2)[i % 2 ? 3 : 4]); }
      const x = Math.round(f.w * 0.44), y = f.y - 5, r = T('#c84438', f.air, 0.08), g = T('#8c98a4', f.air, 0.08);
      f.p.rect(x, y - 11, 17, 11, r[3]); f.p.rect(x + 13, y - 11, 4, 11, r[2]); for (let i = 1; i < 17; i += 3) f.p.rect(x + i, y - 11, 1, 11, r[2]);
      for (let j = 0; j < 7; j++) { const o = j < 3 ? 5 - j * 1.5 : (6 - j) * 0.6; f.p.rect(x - 1 + o, y - 17 + j, 19 - o * 2, 1, g[j % 2 ? 3 : 4]); }
      f.p.rect(x + 5, y - 7, 6, 7, C('#f4ece0')); f.p.rect(x + 6, y - 6, 4, 6, r[1]); f.p.rect(x + 7, y - 14, 2, 2, C(f.night ? LIT : '#4c2430')); if (f.night) f.lit.rect(x + 7, y - 14, 2, 2, C(LIT));
      f.p.limb(x + 21, y, x + 21, y - 15, 5, 5, g); f.p.blob(x + 21, y - 15, 3, 2.4, g, { rough: 0, tex: 0 });
      const m = x - 17; f.p.limb(m - 3, y, m, y - 17, 1, 1, g); f.p.limb(m + 3, y, m, y - 17, 1, 1, g); f.p.limb(m - 2, y - 6, m + 2, y - 6, 1, 1, g); f.mark.mill = [m, y - 18];
      for (let i = 0; i < f.w; i += 7) if (i < x - 3 || i > x + 26) { f.p.rect(i, f.y - 7, 1, 4, C('#f0e8d8')); f.p.rect(i, f.y - 6, 7, 1, C('#d8ccb8')); }
      tree(f.p, f.w * 0.79, f.y - 1, 27 * f.k, T('#5c9c3c', f.air, 0.05), T('#7c5838'), 5, 1.25); tree(f.p, f.w * 0.94, f.y, 21 * f.k, T('#488c44', f.air, 0.05), T('#7c5838'), 9, 1.2); tree(f.p, f.w * 0.27, f.y - 1, 17 * f.k, T('#6ca444', f.air, 0.1), T('#7c5838'), 2, 1.2);
      thicket(f, '#5c9844', 7, 9, 4); reeds(f, f.w * 0.9, 9, 17 * f.k, 4); reeds(f, f.w * 0.62, 5, 11 * f.k, 6);
    },
    under: (u) => {
      backhills(u, 26, 0.03, 4, 0.5); backweeds(u, 'broad', 11, 58, '#3c8858', 3); backweeds(u, 'feather', 9, 38, '#4c9c58', 7, 0.45); paintFloor(u);
      log(u, u.w * 0.5, 46 * u.k + 14, 4.4 * u.k + 1, 0.12); boulder(u, u.w * 0.27, 6 * u.k + 2, '#808868', '#5c9850'); litter(u, [3, 3], 4, 5);
      meadow(u, 'feather', 9, 34, ['#5cac50', '#489c54', '#78b84c'], 1); meadow(u, 'broad', 6, 48, ['#4c9c50', '#68a848'], 8, 0.42, 1); meadow(u, 'grass', 8, 15, ['#7cb850', '#58a04c'], 6);
      for (const x of [0.66, 0.74, 0.85, 0.93]) plant(u, 'stem', x * u.w, u.floor(x * u.w), '#5c9850'); frame(u, 'broad', 44, '#3c8048');
    },
    life: [float(DUCK, CDUCK, 0, -5), float(DUCKLING, CDL, 0.05, -5, 3), fly(BIRD, CB, 0.35, 9, 3), shoal(FRY, { s: '#7c9468', S: '#c8dc98' }, 0.3, 9, 9)],
  },
  creek: {
    fireflies: true,
    water: ['#b4ecd8', '#5cb4b0', '#2c7888'], floor: '#98907c', ground: 'stones', stand: 'bank', swell: 1.2, rays: 1, motes: '#e0f8f0',
    far: (f) => {
      hills(f, '#68a878', 28, 10, 0.02, 2, 0.45); thicket(f, '#4c9450', 27, 13, 7, 0.22);
      for (let i = 0; i < 9; i++) { const x = hash(i, 4) * f.w; f.p.limb(x, f.y, x + 1, f.y - 21 * f.k, 2, 1.4, T('#e8e4d8', f.air, 0.1)); for (let j = 0; j < 5; j++) f.p.rect(x - 0.5, f.y - 3 - j * 4 * f.k, 2, 1, C('#4c4848')); }
      span(f, 12, 21, (x, i) => tree(f.p, x, f.y, (22 + hash(i, 3) * 8) * f.k, T(['#5ca444', '#78b040', '#48944c'][(i + 9) % 3], f.air, 0.06), T('#70543c'), i * 3 + 1, 1.15));
      const a = T('#a8a098', f.air, 0.05), x = f.w * 0.5, w = 19; // a stone footbridge
      for (let i = -w; i <= w; i++) { const y = f.y - 11 + (i * i) / 60; for (let j = 0; j < 5; j++) f.p.dot(x + i, y + j, a[j === 0 ? 4 : (i + (j >> 1) * 3) % 5 === 0 ? 1 : 3]); if (Math.abs(i) > w - 7) f.p.rect(x + i, y + 4, 1, f.y - y - 4, a[(i + 40) % 4 ? 3 : 2]); if (i % 6 === 0) f.p.rect(x + i, y - 4, 1, 4, C('#70543c')); f.p.dot(x + i, y - 4, C('#8c6c4c')); }
      rocks(f, f.w * 0.72, 4, 4, '#98a098'); rocks(f, f.w * 0.3, 2, 3, '#8c9490'); thicket({ ...f, w: f.w * 0.2 }, '#5c9c40', 8, 8, 3);
    },
    under: (u) => {
      backhills(u, 30, 0.05, 9, 0.5); farRocks(u, '#788890'); paintFloor(u);
      boulder(u, u.w * 0.9, 25 * u.k, '#8c948c', '#6ca050'); boulder(u, u.w * 0.75, 12 * u.k, '#a09c90', '#6ca050'); boulder(u, u.w * 0.38, 9 * u.k, '#98988c', '#78a854'); litter(u, [1, 3], 5, 8);
      meadow(u, 'grass', 7, 17, ['#6cac50', '#509c58'], 5, 0.15, 0.95); meadow(u, 'feather', 3, 24, ['#5ca45c'], 2, 0.45, 0.72); frame(u, 'grass', 34, '#3c7c50');
    },
    life: [fly(BIRD, CB, 0.25, 12, 2), drift(LEAF, CL, 0.2, 13, 3), shoal(FRY, SILVER, 0.45, -14, 11)],
  },
  lake: {
    fireflies: true,
    water: ['#a4e0c8', '#409c9c', '#185464'], floor: '#808c58', ground: 'mud', stand: 'dock', swell: 1.2, rays: 1, motes: '#dcf4d0',
    far: (f) => {
      hills(f, '#80b4a0', 23, 12, 0.014, 6, 0.48); hills(f, '#74ac68', 14, 9, 0.02, 11, 0.28); thicket(f, '#5c9c4c', 10, 11, 3, 0.16);
      const oak = (x: number, h: number, c: string, s: number, wide = 1.3) => tree(f.p, x * f.w, f.y - 1, h * f.k, T(c, f.air, 0.05), T('#7c5c40'), s, wide); oak(0.27, 19, '#6cac44', 3); oak(0.36, 25, '#54984c', 7); oak(0.44, 17, '#80b84c', 2); oak(0.505, 23, '#5ca44c', 9); oak(0.76, 27, '#6cac44', 5); oak(0.845, 20, '#54984c', 4);
      const wx = f.w * 0.95; tree(f.p, wx, f.y, 27 * f.k, T('#84b048', f.air, 0.04), T('#7c5c40'), 6, 1.5); for (let i = -11; i < 9; i++) { const L = (9 + hash(i, 3) * 10) * f.k; for (let j = 0; j < L; j++) f.p.dot(wx + i * 1.4 * f.k, f.y - 17 * f.k + j, T('#98bc50', f.air, 0.04)[i % 3 ? 2 : 4]); } // a willow
      const x = Math.round(f.w * 0.57), w = T('#a87048', f.air, 0.05); // a log cabin with its own small dock
      f.p.rect(x, f.y - 9, 15, 9, w[3]); for (let j = 1; j < 9; j += 2) f.p.rect(x, f.y - j, 15, 1, w[2]); for (let j = 0; j < 6; j++) f.p.rect(x - 2 + j * 1.3, f.y - 9 - j, 19 - j * 2.6, 1, T('#486c54')[j % 2 ? 3 : 4]); f.p.rect(x + 11, f.y - 17, 2, 5, C('#887068'));
      (f.night ? f.lit : f.p).rect(x + 3, f.y - 7, 3, 3, C(f.night ? LIT : '#a8d0e0')); f.p.rect(x + 9, f.y - 7, 3, 7, w[1]); f.p.rect(x + 15, f.y - 2, 9, 1, w[4]); f.mark.smoke = [x + 12, f.y - 18]; rocks(f, f.w * 0.86, 3, 3, '#8c98a0');
    },
    under: (u) => {
      backhills(u, 34, 0.025, 2, 0.45); backweeds(u, 'broad', 12, 66, '#3c8464', 5); paintFloor(u);
      deadTree(u.p, 'crown', u.w * 0.91, u.floor(u.w * 0.91) + 3, 78 * u.k, T('#8c7454'), true, -0.1); // a drowned tree
      boulder(u, u.w * 0.2, 13 * u.k, '#8c9490', '#6c9c50'); boulder(u, u.w * 0.31, 7 * u.k, '#a09c90'); boulder(u, u.w * 0.7, 9 * u.k, '#808c90', '#6c9c50'); litter(u, [3, 1], 5, 2);
      meadow(u, 'broad', 9, 62, ['#5ca448', '#44944c', '#78ac40'], 4, 0.05, 0.98); meadow(u, 'feather', 7, 32, ['#4c9c58', '#68ac50'], 9); meadow(u, 'grass', 7, 13, ['#7cb04c'], 3); frame(u, 'broad', 46, '#2c7050');
    },
    life: [float(SAIL, CSAIL, 0, 3.5), fly(BIRD, CB, 0.25, -10, 5), shoal(FRY, SILVER, 0.3, 12, 13)],
  },
  pier: {
    water: ['#98e4dc', '#3c9cbc', '#185c8c'], floor: '#dcc08c', ground: 'sand', stand: 'dock', swell: 1.8, rays: 1, motes: '#e8fcf8',
    far: (f) => {
      hills(f, '#88a898', 14, 10, 0.02, 4, 0.5);
      for (let x = -4, i = 0; x < f.w * 0.74; i++) { const w = 10 + Math.floor(hash(i, 2) * 8); house(f, x, w, Math.round((9 + hash(i, 40) * 13) * f.k), ['#e8b8a0', '#a8c8d8', '#f0dca8', '#d8a0a0', '#b8d0a8', '#e8e0d8'][i % 6], ['#c05848', '#7c5c78', '#50789c'][i % 3], hash(i, 7) > 0.35); x += w + 1; }
      f.p.rect(0, f.y - 3, f.w * 0.78, 3, C('#b0a498')); f.p.rect(0, f.y - 3, f.w * 0.78, 1, C('#dcd4c4')); rocks(f, f.w * 0.78, 7, 3.4, '#8c9098'); lighthouse(f, Math.round(f.w * 0.88), 32 * f.k);
    },
    under: (u) => {
      backhills(u, 20, 0.03, 5, 0.5); const post = (p: Pix, x: number, w: number) => { const t = T('#6c5444'), y = u.floor(x) + 3; p.limb(x, 0, x, y, w, w, t); for (let j = 3; j < y - 3; j++) if (hash(j, x) > 0.35) p.dot(x - w / 2 + hash(j, x + 1) * w, j, C(['#3c3450', '#5c5070', '#c8c0a8', '#5c9450'][Math.floor(hash(j, x + 2) * 4)])); };
      back(u, 0.62, (p) => { for (let i = 0; i < 5; i++) post(p, (0.32 + i * 0.16) * u.w, 5); }); paintFloor(u); post(u.p, Math.round(u.w * 0.95), 8);
      const y = u.floor(u.w * 0.7) + 2, x = u.w * 0.7, t = T('#4c4c58'); u.p.blob(x, y - 5 * u.k - 2, 9 * u.k + 2, 7 * u.k + 2, t, { rough: 0.02, tex: 0.1 }); u.p.blob(x, y - 5 * u.k - 2, 4.6 * u.k + 1, 3.6 * u.k + 1, T(u.look.water[2]), { rough: 0, tex: 0 }); // an old tyre
      boulder(u, u.w * 0.3, 8 * u.k, '#8c8c88', '#5c8c60'); litter(u, [0, 1, 1, 0], 9, 6); meadow(u, 'grass', 8, 16, ['#5ca058', '#74ac50'], 2); meadow(u, 'kelp', 2, 40, ['#8c8c3c'], 7, 0.84, 1); frame(u, 'grass', 28, '#3c7058');
    },
    life: [fly(GULL, CGULL, 0.3, -15, 3), float(SAIL, CSAIL, 0, -4), shoal(FRY, SILVER, 0.28, -16, 16)],
  },
  trout: {
    water: ['#bcf4f0', '#5cbcd0', '#28789c'], floor: '#a49c90', ground: 'stones', stand: 'bank', swell: 1.6, rays: 1.1, motes: '#f0ffff',
    far: (f) => {
      peaks(f, '#7c94c4', 48, 52, 3, 0.4, 0.55); peaks(f, '#6480a8', 34, 40, 8, 0.2, 0.4); hills(f, '#4c8464', 12, 7, 0.03, 4, 0.12);
      span(f, 9, 7, (x, i) => { pine(f.p, x, f.y - hash(i, 2) * 3, (13 + hash(i, 5) * 15) * f.k, T(i % 3 ? '#2c6450' : '#3c7854', f.air, 0.06)); });
      const x = f.w * 0.52; for (let j = 0; j < 17 * f.k; j++) for (let i = -2; i <= 2; i++) f.p.dot(x + i + Math.sin(j) * 0.4, f.y - 17 * f.k + j, C((i + j) % 3 ? '#e4f8fc' : '#a0d4ec')); f.mark.falls = [x, f.y]; rocks(f, x - 11, 2, 4, '#7c8898'); rocks(f, x + 5, 2, 4, '#7c8898'); rocks(f, f.w * 0.78, 4, 3.6, '#8c98a4');
    },
    under: (u) => {
      backhills(u, 34, 0.06, 7, 0.5); farRocks(u, '#6c8898'); paintFloor(u);
      boulder(u, u.w * 0.84, 22 * u.k, '#7c8c98', '#5c9464'); boulder(u, u.w * 0.98, 30 * u.k, '#8898a0', '#6ca068'); boulder(u, u.w * 0.42, 11 * u.k, '#a0a4a4'); boulder(u, u.w * 0.26, 8 * u.k, '#889498', '#6ca068');
      meadow(u, 'grass', 6, 13, ['#58a468', '#74b05c'], 4, 0.2, 0.9); frame(u, 'grass', 26, '#34706c');
    },
    life: [fly(BIRD, CB, 0.18, 11, 1), drift(LEAF, { r: '#5c9c48', R: '#98c860' }, 0.16, 17, 2), shoal(FRY, SILVER, 0.5, 13, 7)],
  },
  river: {
    fireflies: true,
    water: ['#bcac74', '#887c54', '#444434'], floor: '#745c3c', ground: 'mud', stand: 'bank', swell: 1, rays: 0.5, motes: '#e8dcb0',
    far: (f) => {
      hills(f, '#80a478', 16, 7, 0.015, 3, 0.45); thicket(f, '#5c8c4c', 17, 12, 5, 0.25);
      const t = T('#70788c', f.air, 0.12), y = f.y - 15 * f.k; // a railway bridge
      for (let x = 0; x < f.w; x++) { f.p.rect(x, y, 1, 2, t[x % 2 ? 3 : 4]); f.p.dot(x, y - 7, t[3]); const z = x % 14; f.p.dot(x, y - 7 + Math.abs(z - 7), t[2]); if (z === 0) f.p.rect(x, y - 7, 1, 7, t[3]); if (x % 56 === 40) f.p.rect(x - 2, y + 2, 5, f.y - y - 2, T('#a49c90', f.air, 0.1)[3]); if (x % 56 === 43) f.p.rect(x - 1, y + 2, 1, f.y - y - 2, T('#a49c90', f.air, 0.1)[2]); }
      f.mark.train = [0, y - 1]; thicket(f, '#4c7c3c', 7, 9, 2, 0.05);
      for (const x of [0.67, 0.9]) { tree(f.p, f.w * x, f.y, 25 * f.k, T('#789c40', f.air, 0.04), T('#6c5440'), x * 50, 1.4); for (let i = -9; i < 10; i++) { const L = (7 + hash(i, x * 9) * 9) * f.k; for (let j = 0; j < L; j++) f.p.dot(f.w * x + i * 1.3 * f.k, f.y - 15 * f.k + j, T('#8cac48', f.air, 0.04)[i % 3 ? 2 : 4]); } }
    },
    under: (u) => {
      backhills(u, 30, 0.025, 6, 0.55); back(u, 0.6, (p) => { deadTree(p, 'crown', u.w * 0.62, u.bed + 4, 64 * u.k, T('#5c4c34')); deadTree(p, 'crown', u.w * 0.31, u.bed + 4, 44 * u.k, T('#5c4c34'), true); }); paintFloor(u);
      log(u, u.w * 0.42, 64 * u.k + 10, 6 * u.k + 1, 0.09); deadTree(u.p, 'crown', u.w * 0.96, u.floor(u.w * 0.96) + 3, 84 * u.k, T('#745838'), false, -0.14); boulder(u, u.w * 0.24, 9 * u.k, '#807460', '#708048'); litter(u, [3, 3, 3], 7, 3);
      meadow(u, 'grass', 7, 20, ['#80984c', '#68883c'], 9); meadow(u, 'feather', 3, 26, ['#748c40'], 6, 0.1, 0.4); frame(u, 'broad', 34, '#4c5c30');
    },
    life: [fly(BIRD, CB, 0.22, -9, 4), float(DUCK, CDUCK, 0, 6, 2), drift(LEAF, CL, 0.12, 8, 2), shoal(FRY, { s: '#8c8054', S: '#c8bc84' }, 0.4, 8, 7)],
  },
  flats: {
    water: ['#c8fce8', '#74e0cc', '#3cacb4'], floor: '#f0e0ac', ground: 'sand', stand: 'boat', swell: 0.8, rays: 1.2, motes: '#ffffff',
    far: (f) => {
      hills(f, '#74b494', 9, 5, 0.03, 2, 0.45); thicket(f, '#3c8c64', 15, 11, 3, 0.12); const t = T('#7c5c48', f.air, 0.1);
      span(f, 5, 10, (x, i) => { for (const s of [-1, 0, 1]) f.p.limb(x + s, f.y - 6, x + s * (3 + hash(i, s) * 2), f.y, 1, 1, t); }); thicket({ ...f, y: f.y - 4 }, '#58a45c', 12, 9, 8, 0.03);
      stamp(f.p, HERON[0], CH, f.w * 0.72, f.y - 10); stamp(f.p, HERON[0], { w: '#f8a0b0', k: '#c85870', y: '#382830' }, f.w * 0.79, f.y - 10); stamp(f.p, HERON[0], { w: '#f8a0b0', k: '#c85870', y: '#382830' }, f.w * 0.84, f.y - 10, true);
    },
    under: (u) => {
      backhills(u, 14, 0.03, 4, 0.55); backweeds(u, 'grass', 16, 24, '#58b088', 4, 0.5); paintFloor(u);
      const t = T('#8c6448'); for (let i = 0; i < 7; i++) { const x = u.w * (0.86 + i * 0.03), e = x - 16 + i * 5; u.p.limb(x, 0, e, u.floor(Math.min(u.w - 1, Math.max(0, e))) + 3, 3, 2, t, -5 + i); } // mangrove roots
      litter(u, [1, 0, 1, 1], 9, 9); boulder(u, u.w * 0.45, 6 * u.k, '#c8b490'); meadow(u, 'grass', 15, 22, ['#58b058', '#74c060', '#48a064'], 3, 0.1, 0.92); frame(u, 'grass', 30, '#3c8c78');
    },
    life: [fly(GULL, { w: '#fcfcfc', g: '#d0d8e0', y: '#383848' }, 0.3, 12, 2), shoal(FLASH, { w: '#a8d0d8', o: '#f0fcfc' }, 0.35, 15, 14)],
  },
  jungle: {
    lily: [0.66, 0.74, 0.85, 0.93], fireflies: true,
    water: ['#ccac60', '#887840', '#38402c'], floor: '#745634', ground: 'mud', stand: 'boat', swell: 0.8, rays: 0.7, motes: '#f0dca0',
    far: (f) => {
      hills(f, '#5c9c78', 35, 13, 0.02, 7, 0.5); thicket(f, '#3c8450', 38, 17, 4, 0.3); const w = T('#8c7454', f.air, 0.12);
      span(f, 3, 29, (x, i) => { f.p.limb(x, f.y, x + 2, f.y - 34 * f.k, 3, 2, w); for (let q = 0; q < 4; q++) f.p.blob(x + (q - 1.5) * 7 * f.k, f.y - (33 + hash(i, q) * 6) * f.k, 7 * f.k, 4 * f.k, T('#48944c', f.air, 0.12), { rough: 0.3, tex: 0.4, seed: i + q }); });
      thicket(f, '#2c7440', 19, 12, 9, 0.08); span(f, 6, 24, (x, i) => palm(f.p, x, f.y, (15 + hash(i, 2) * 9) * f.k, (hash(i, 3) - 0.5) * 9, T('#5cac44', f.air, 0.03), w));
      for (let i = 0; i < 17; i++) { const x = hash(i, 14) * f.w, L = (8 + hash(i, 15) * 13) * f.k; f.p.limb(x, f.y - 31 * f.k, x + 1, f.y - 31 * f.k + L, 1, 1, T('#58984c', f.air, 0.1), 2); }
      thicket(f, '#4c9440', 7, 8, 1); for (let i = 0; i < 7; i++) f.p.blob(hash(i, 30) * f.w, f.y - 4 - hash(i, 31) * 9, 1.6, 1.4, T(i % 2 ? '#e85878' : '#f8c040'), { rough: 0.2, tex: 0.1 });
    },
    under: (u) => {
      backhills(u, 26, 0.03, 1, 0.5); back(u, 0.55, (p) => { for (let i = 0; i < 6; i++) p.limb((0.25 + i * 0.15) * u.w, 0, (0.22 + i * 0.16) * u.w, u.bed + 4, 5, 3, T('#5c4830'), 6 - i * 2); }); backweeds(u, 'broad', 8, 48, '#587c40', 2); paintFloor(u);
      const t = T('#80603c'); for (let i = 0; i < 6; i++) { const x = u.w * (0.88 + i * 0.03); u.p.limb(x, 0, x - 22 + i * 7, u.bed + 5, 4, 2, t, 7 - i * 3); } deadTree(u.p, 'crown', u.w * 0.24, u.floor(u.w * 0.24) + 3, 52 * u.k, t, true);
      log(u, u.w * 0.48, 42 * u.k + 10, 5 * u.k + 1, -0.02); for (let i = 0; i < 17; i++) { const x = hash(i, 8) * u.w; stamp(u.p, LEAF[i % 2], i % 3 ? CL : { r: '#6c5434', R: '#947044' }, x, u.floor(x) + 2 + hash(i, 9) * (u.h - u.bed - 7)); }
      meadow(u, 'broad', 7, 50, ['#5c9c40', '#789c38'], 6, 0.12, 0.96); meadow(u, 'grass', 9, 25, ['#6cac44', '#8cac40'], 2); frame(u, 'broad', 48, '#3c5c2c');
    },
    life: [fly(MACAW, CM, 0.36, 17, 2), drift(LEAF, CL, 0.14, 7, 3), shoal(['.no./nnbn.r/.rrr./', '.no.r/nnbnr./.rr.r/'], { n: '#3868d8', o: '#70c0f8', b: '#58c8f8', r: '#f04838' }, 0.42, 9, 14)],
  },
  reef: {
    water: ['#a4fcf0', '#38c0e4', '#1870bc'], floor: '#f4e0b0', ground: 'sand', stand: 'boat', swell: 1.5, rays: 1.3, motes: '#f0ffff',
    far: (f) => {
      const s = T('#f4dca4', f.air, 0.05), x0 = f.w * 0.42; hills({ ...f }, '#74bca8', 8, 4, 0.03, 2, 0.6);
      for (let x = 0; x < f.w; x++) { const k = Math.min(1, Math.max(0, (x - x0) / 30)) * Math.min(1, Math.max(0.35, (f.w + 40 - x) / 50)), h = k * (6 + noise(x * 0.05, 2) * 3); for (let j = 0; j < h; j++) f.p.dot(x, f.y - h + j, s[j < 1 ? 5 : j < 3 ? 4 : 3]); }
      for (let i = 0; i < 6; i++) f.p.blob(x0 + 26 + i * 13, f.y - 8, 8, 4 + hash(i) * 3, T('#54a854', f.air, 0.05), { rough: 0.3, tex: 0.4, floor: f.y - 6 });
      const h = Math.round(f.w * 0.75), w = T('#b8885c'); f.p.rect(h, f.y - 13, 13, 6, w[3]); f.p.rect(h + 5, f.y - 12, 3, 5, w[1]); for (let j = 0; j < 7; j++) f.p.rect(h - 3 + j * 1.2, f.y - 13 - j, 19 - j * 2.4, 1, T('#e0b868')[j % 2 ? 3 : 4]); f.p.rect(h + 1, f.y - 7, 1, 4, w[2]); f.p.rect(h + 11, f.y - 7, 1, 4, w[2]); if (f.night) f.lit.rect(h + 5, f.y - 12, 3, 4, C(LIT));
      for (const [x, H, l] of [[0.56, 23, -7], [0.63, 29, 6], [0.71, 20, -5], [0.9, 27, 8], [0.96, 21, -6]] as const) palm(f.p, f.w * x, f.y - 5, H * f.k, l, T('#50b04c', f.air, 0.03), T('#a47c54', f.air, 0.05));
    },
    under: (u) => {
      const K: CoralKind[] = ['horn', 'brain', 'table', 'tubes', 'fan', 'knobs'], H = ['#f07c98', '#f4a848', '#b878dc', '#f0dc68', '#58c8a8', '#f0685c', '#78a8f0'];
      backhills(u, 34, 0.04, 3, 0.5); back(u, 0.56, (p) => { for (let i = 0; i < 9; i++) { const x = ((i + hash(i, 5)) / 9) * u.w; coral(u, x, K[(i * 5) % 6], (20 + hash(i, 6) * 15) * u.k, H[(i * 3) % 7], p); } }); paintFloor(u);
      for (let j = 0; j < 7; j++) { const y = u.floor(u.w - 1) - j * 13 * u.k, x = u.w + 4 - j * 1.4 + hash(j, 2) * 7; u.p.blob(x, y, (22 - j * 1.6) * u.k, 11 * u.k, T('#a88494'), { rough: 0.2, tex: 0.3 }); } // the reef wall
      for (let j = 0; j < 6; j++) { const y = u.floor(u.w - 1) + 3 - j * 14 * u.k; coral(u, u.w - (13 - j * 1.3) * u.k - hash(j, 4) * 3, K[(j * 5 + 3) % 6], (12 - j * 0.6) * u.k + 3, H[(j * 2 + 1) % 7], u.p, y); }
      for (const [x, k, s, c] of [[0.13, 4, 21, 2], [0.23, 1, 17, 3], [0.33, 0, 22, 0], [0.45, 5, 15, 5], [0.55, 2, 21, 1], [0.66, 3, 18, 2], [0.75, 1, 13, 4]] as const) coral(u, x * u.w, K[k], s * u.k + 3, H[c]);
      litter(u, [0, 1, 2, 0], 8, 4); plant(u, 'arms', u.w * 0.4, 13 * u.k + 2, '#b8e088', 0, u.plants, u.floor(u.w * 0.4) + 9 * u.k); plant(u, 'arms', u.w * 0.84, 11 * u.k + 2, '#f0b8d8', 0, u.plants, u.floor(u.w * 0.84) + 12 * u.k); meadow(u, 'grass', 4, 12, ['#68c070'], 3); frame(u, 'feather', 38, '#a84c78');
    },
    life: [fly(GULL, CGULL, 0.24, 13, 2), shoal(FLASH, { w: '#f8f8f0', o: '#f88830' }, 0.55, 9, 9), shoal(BLUE, { b: '#3870f0', y: '#f8e040' }, 0.33, -11, 12), drift(TURTLE, CT, 0.24, 7)],
  },
  far: {
    lily: [0.66, 0.74, 0.85, 0.93],
    water: ['#b4dcac', '#60a498', '#286068'], floor: '#b48454', ground: 'mud', stand: 'bank', swell: 0.9, rays: 0.8, motes: '#f0e8c0',
    far: (f) => {
      hills(f, '#c88c70', 25, 11, 0.012, 9, 0.5); hills(f, '#d8b068', 12, 7, 0.02, 4, 0.22);
      for (let x = 0; x < f.w; x++) if (hash(x, 2) > 0.5) f.p.rect(x, f.y - 5 - hash(x, 3) * 7, 1, 2, T('#b89048', f.air, 0.2)[x % 2 ? 2 : 4]);
      const e = '....kkkkk...../..kkkkkkkkkk../.kkkkkkkkkkkk./.kkkkkkkkkkkkk/kkkkkkkkkkkk.k/k.kkkkkkkkk..k/..kk.kk.kk..k/..kk.kk.kk..k/..kk.kk.kk...', c = { k: mix('#7c6c78', f.air, 0.18) }; stamp(f.p, e, c, f.w * 0.47, f.y - 15); stamp(f.p, '..kkkk.../.kkkkkkk./.kkkkkkkk/k.kkkkk.k/..k.k.k.k/..k.k.k..', c, f.w * 0.47 - 11, f.y - 12);
      acacia(f.p, f.w * 0.66, f.y - 3, 27 * f.k, T('#7c9c3c', f.air, 0.05), T('#6c4c3c')); acacia(f.p, f.w * 0.88, f.y - 2, 21 * f.k, T('#8ca444', f.air, 0.08), T('#6c4c3c')); acacia(f.p, f.w * 0.3, f.y - 6, 14 * f.k, T('#94a45c', f.air, 0.25), T('#8c6c58', f.air, 0.2));
      thicket(f, '#98a048', 5, 8, 4, 0.05); reeds(f, f.w * 0.76, 8, 15 * f.k, 3); reeds(f, f.w * 0.96, 5, 19 * f.k, 8); reeds(f, f.w * 0.55, 4, 10 * f.k, 9);
    },
    under: (u) => {
      backhills(u, 32, 0.03, 8, 0.5); backweeds(u, 'broad', 9, 52, '#4c8c60', 6); paintFloor(u);
      for (const [x, r] of [[0.62, 13], [0.72, 18], [0.81, 11], [0.68, 9], [0.77, 8], [0.25, 9]] as const) boulder(u, x * u.w, r * u.k, r > 12 ? '#a88468' : '#b8967c', r > 12 ? '#789c50' : '');
      log(u, u.w * 0.36, 34 * u.k + 8, 4 * u.k + 1, 0.16); litter(u, [3, 1], 6, 7); meadow(u, 'broad', 6, 48, ['#5c9c4c', '#80a444'], 3, 0.1, 0.98); meadow(u, 'grass', 10, 28, ['#78b04c', '#5c9c54', '#98b04c'], 7); frame(u, 'grass', 46, '#3c7050');
    },
    life: [fly(BIRD, CB, 0.2, 10, 6), shoal(FLASH, { w: '#d8d8b8', o: '#f0a040' }, 0.4, 10, 10), drift(LEAF, { r: '#7c9c48', R: '#b0c868' }, 0.12, 6, 2)],
  },
  kelp: {
    water: ['#88d0c4', '#348c98', '#104458'], floor: '#8c8470', ground: 'stones', stand: 'bank', swell: 3, rays: 0.8, clouds: 1.6, grey: 0.34, motes: '#e0f0e8',
    far: (f) => {
      const a = T('#8c8c94', f.air, 0.15), g = T('#74a070', f.air, 0.1), top = (x: number) => (13 + noise(x * 0.045, 6) * 11 + Math.floor(noise(x * 0.13, 2) * 3) * 2) * f.k * (x < f.w * 0.5 ? 0.55 + (x / f.w) * 0.6 : 1);
      hills(f, '#7c94a4', 15, 9, 0.02, 3, 0.5);
      for (let x = 0; x < f.w; x++) { const h = top(x); for (let j = 0; j < h; j++) f.p.dot(x, f.y - h + j, j < 2 ? g[j ? 3 : 4] : a[noise(x * 0.6, Math.floor(j / 6)) > 0.62 ? 2 : noise(x * 0.35, 9) < 0.3 ? 1 : (j + Math.floor(noise(x * 0.1) * 4)) % 6 === 0 ? 4 : 3]); }
      span(f, 4, 17, (x, i) => { if (hash(i, 6) > 0.35) pine(f.p, x, f.y - top(x) + 1, (7 + hash(i) * 6) * f.k, T('#3c6c5c', f.air, 0.12)); }); lighthouse({ ...f, y: f.y - Math.round(top(f.w * 0.83)) }, Math.round(f.w * 0.83), 23 * f.k); rocks(f, f.w * 0.62, 3, 5, '#70747c'); rocks(f, f.w * 0.36, 2, 4, '#70747c'); f.mark.surge = [f.w * 0.66, f.y];
    },
    under: (u) => {
      backhills(u, 34, 0.045, 5, 0.45); back(u, 0.6, (p) => { for (let i = 0; i < 8; i++) { const x = ((i + hash(i, 4)) / 8) * u.w; WEED.kelp(p, x, u.bed + 4, u.bed + 4, T('#7c8c3c'), i, i); } }); paintFloor(u);
      boulder(u, u.w * 0.9, 24 * u.k, '#7c7c80', '#8c5c74'); boulder(u, u.w * 0.72, 12 * u.k, '#8c8880', '#a8646c'); boulder(u, u.w * 0.3, 11 * u.k, '#84848c', '#8c5c74'); litter(u, [2, 0, 2, 2, 0], 13, 5);
      for (const [x, c] of [[0.53, '#b8cc3c'], [0.67, '#a8a430'], [0.8, '#98983c'], [0.97, '#a8a430'], [0.88, '#8c9438']] as const) plant(u, 'kelp', x * u.w, u.floor(x * u.w) - (x === 0.53 ? u.bed * 0.35 : 4), c);
      plant(u, 'arms', u.w * 0.44, 12 * u.k + 2, '#8cdc98', 0, u.plants, u.floor(u.w * 0.44) + 7 * u.k); meadow(u, 'grass', 7, 17, ['#a85c64', '#7c9c4c'], 4); frame(u, 'kelp', 62, '#5c6c34');
    },
    life: [fly(GULL, CGULL, 0.34, -13, 4), shoal(FRY, SILVER, 0.3, 14, 14), drift(JELLY, { p: '#e8a858', P: '#fcdcb0' }, 0.42, 3)],
  },
  ice: {
    aurora: true,
    water: ['#b8f0fc', '#58b8e0', '#1c609c'], floor: '#98b0c0', ground: 'stones', stand: 'ice', swell: 1, rays: 1, motes: '#ffffff',
    far: (f) => {
      peaks(f, '#90acd0', 31, 47, 5, 0.35, 0.95); hills(f, '#d4e8f4', 6, 4, 0.03, 2, 0.1); const s = T('#d8f0fc', f.air, 0.03), b = T('#8cc8ec', f.air, 0.05);
      const berg = (x: number, w: number, h: number) => { for (let j = 0; j < h; j++) { const k = j / h, l = w * (0.25 + k * 0.75) + noise(j * 0.5, x) * 3, r = w * (0.12 + k * 0.88) + noise(j * 0.4, x + 2) * 4; for (let i = -l; i <= r; i++) f.p.dot(x + i, f.y - h + j, i > r * 0.25 ? b[(i + j) % 7 === 0 ? 4 : 3] : s[i < -l * 0.3 ? 5 : 4]); } };
      berg(f.w * 0.47, 14, 13 * f.k); berg(f.w * 0.74, 11, 25 * f.k); berg(f.w * 0.92, 19, 32 * f.k); for (let x = 0; x < f.w; x++) if (noise(x * 0.12, 4) > 0.45) f.p.rect(x, f.y - 1, 1, 1, C('#f8fcff'));
      const g = 'kk../kwk./kyk./kwwk/kwwk/kwwk/.oo.'; for (const [i, x] of [0.55, 0.59, 0.62, 0.65].entries()) stamp(f.p, g, { k: '#38405c', w: '#f8f8f8', y: '#f8b838', o: '#f0a030' }, f.w * x, f.y - 8, i % 2 === 0);
    },
    under: (u) => {
      backhills(u, 32, 0.04, 6, 0.5); back(u, 0.4, (p) => { for (let i = 0; i < 7; i++) p.blob(((i + hash(i, 3)) / 7) * u.w, -2, 15, (10 + hash(i, 4) * 17) * u.k, T('#c4ecf8'), { rough: 0.2, tex: 0.12 }); }); paintFloor(u);
      const s = T('#c8f0fc'), h = u.bed * 0.68; for (let j = 0; j < h; j++) { const k = j / h, l = (30 + Math.sin(k * 7) * 4) * u.k * (1 - k * k) + 2 + noise(j * 0.3, 4) * 4; for (let i = 0; i < l; i++) u.p.dot(u.w - i, j, blend(s[i > l - 3 ? 5 : noise(i * 0.3 + j * 0.2, 5) > 0.6 ? 4 : i < l * 0.4 ? 2 : 3], C(u.look.water[1]), 0.15 + k * 0.35)); } // the berg goes on below
      boulder(u, u.w * 0.68, 13 * u.k, '#8ca0b0'); boulder(u, u.w * 0.3, 9 * u.k, '#98a8b4'); for (const x of [0.4, 0.56, 0.83]) coral(u, x * u.w, x > 0.8 ? 'knobs' : 'tubes', 13 * u.k + 2, x > 0.5 ? '#f0d890' : '#f0a8b0'); litter(u, [0, 2, 0], 9, 3);
      plant(u, 'arms', u.w * 0.24, 10 * u.k + 2, '#f8d0b8', 0, u.plants, u.floor(u.w * 0.24) + 9 * u.k); meadow(u, 'grass', 5, 12, ['#a86c7c', '#c08890'], 5); frame(u, 'feather', 26, '#58708c');
    },
    life: [fly(GULL, { w: '#f0f4f8', g: '#98a4b8', y: '#58606c' }, 0.3, 11, 2), drift(SEAL, CSEAL, 0.3, 15), shoal(FRY, SILVER, 0.48, 11, 12)],
  },
  blue: {
    water: ['#60ccf8', '#1c70d0', '#082464'], floor: '#0c2c74', ground: 'none', stand: 'boat', swell: 3.4, rays: 1.2, clouds: 1.5, motes: '#c8e8ff',
    far: () => {},
    under: (u) => {
      back(u, 0.72, (p) => { for (let x = 0; x < u.w; x++) { const y = u.h * 0.8 - noise(x * 0.02, 5) * 26 * u.k; for (let j = Math.round(y); j < u.h; j++) p.dot(x, j, C('#081c54')); } });
      const t = T('#c8a040'); for (let i = 0; i < 26; i++) u.p.blob(u.w * 0.64 + i * 2.6 + hash(i) * 3, 1 + hash(i, 2) * 5, 2.4, 1.8, t, { rough: 0.4, tex: 0.5 }); for (let i = 0; i < 12; i++) { const x = u.w * 0.65 + i * 6; u.p.limb(x, 4, x + hash(i, 3) * 4 - 2, 9 + hash(i, 4) * 9, 1, 1, t); } // drifting sargassum
    },
    life: [float(SHIP, CSHIP, 0, 3), fly(GULL, { w: '#e8ecf4', g: '#5c6884', y: '#f0b040' }, 0.3, 16, 2), shoal(FLASH, { w: '#5c94d8', o: '#d8f0fc' }, 0.3, -17, 24), drift(JELLY, { p: '#a8b8f8', P: '#e0e8fc' }, 0.55, 3, 2)],
  },
  deep: {
    dark: true, vents: [[0.36, 24], [0.42, 15], [0.82, 32], [0.89, 20]],
    water: ['#3c9ce4', '#103c84', '#02050f'], floor: '#28304c', ground: 'mud', stand: 'boat', swell: 3.2, rays: 0.7, clouds: 1.4, grey: 0.12, motes: '#7cd8e8',
    far: () => {},
    under: (u) => {
      backhills(u, 46, 0.03, 7, 0.2); paintFloor(u); const t = T('#343c58'), hot = C('#f88838');
      for (const [x, h] of [[0.36, 24], [0.42, 15], [0.82, 32], [0.89, 20]] as const) { const X = x * u.w, y = u.floor(X), H = h * u.k; for (let j = 0; j < H + 3; j++) { const w = 3 + (j / H) * 4 + noise(j * 0.5, x * 9) * 3; for (let i = -w; i <= w; i++) u.p.dot(X + i, y - H + j, t[i > w * 0.3 ? 1 : i < -w * 0.5 ? 4 : 3]); } u.p.rect(X - 2, y - H, 5, 1, hot); u.lit.rect(X - 2, y - H, 5, 1, hot); }
      for (let i = 0; i < 15; i++) { const x = u.w * (0.3 + hash(i, 5) * 0.62), y = u.floor(x) + 2; u.p.limb(x, y, x + hash(i, 6) * 3 - 1.5, y - 4 - hash(i, 7) * 7, 1.6, 1.6, T('#d8d4d0')); u.p.dot(x + hash(i, 6) * 3 - 1.5, y - 5 - hash(i, 7) * 7, C('#e84848')); } // tube worms
      litter(u, [2, 0], 5, 2); frame(u, 'feather', 26, '#203048');
    },
    life: [float(SHIP, CSHIP, 0, -3), fly(GULL, CGULL, 0.3, -14, 1), drift(JELLY, { p: '#58d8f0', P: '#c0f8fc' }, 0.6, 3, 3), shoal(['.c.', '.C.'], { c: '#4cc8f0', C: '#b8f8ff' }, 0.7, 5, 14)],
  },
};
