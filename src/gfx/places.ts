// The other places at each water: a weedy cove, a rocky point, a drowned
// forest. Same rules as looks.ts, which holds the first look of every spot.
import { mix } from '../art/color.ts';
import { blend, C, hash, noise, stamp, T } from './pix.ts';
import { cobble, deadTree, fallen, GROVE, jam, ledges, mass, form, rock, roots, wood, type Stone } from './stone.ts';
import { back, backhills, backweeds, bare, BEAVER, BIRD, BLUE, bluff, bole, boulder, BUTTERFLY, canopy, CB, CBEAVER, CBUTTER, CDIVER_P, CDL, CDRAGON, CDUCK, CEAGLE, CFLYER, CGATOR, CGULL, CH, CL, CM, CMOOSE, coral, COTTER, CPELICAN, CPENGUIN, CROO, CSAIL, CSAMPAN, CSEAL, CSHIP, CT, DIVER_P, DRAGON, drift, DUCK, DUCKLING, EAGLE, falls, farRocks, FLASH, float, fly, FLYER, frame, FRY, GATOR, GULL, HAMMER, hanging, HERON, hills, house, JELLY, LEAF, lighthouse, LIT, litter, log, MACAW, meadow, MOOSE, OTTER, paintFloor, palm, peaks, PELICAN, PENGUIN, pine, plant, post, props, reeds, rocks, ROO, SAIL, SAMPAN, SEAL, SHIP, shoal, SILVER, span, SPERM, sticks, thicket, tree, TURTLE, WEED, type CoralKind, type Far, type Look, type Under } from './nature.ts';

// Rocks and trees that stand in the water and reach out of it: painted once from below and once from above.
type Both = Under | Far;
const sea = (q: Both, a: number): Stone => ('look' in q ? { sea: q.look.water[2], fade: a } : {});
const riffle = (q: Both): void => { form(q, 'cairn', 0.83, 46, ['#989488', '#a8a090', '#8c8c8c'], { moss: '#84a04c', ...sea(q, 0.3) }); };
const canyon = (q: Both): void => { form(q, 'hoodoo', 0.7, 42, ['#b87864', '#c89880', '#a87464'], { strata: ['#dcb898', 13], ...sea(q, 0.3) }); };
const rapids = (q: Both): void => { form(q, 'heap', 0.76, 50, ['#6c6668', '#7c7678', '#5c5a60'], { moss: '#5c8c44', ...sea(q, 0.32) }); };
const gorge = (q: Both): void => { form(q, 'arch', 0.74, 54, ['#80828c', '#948c8c', '#9c9490'], { moss: '#6c9458', ...sea(q, 0.36) }); };
/** a flooded wood: trees that stand on the floor and reach into the air */
const drowned = (q: Both, col: string): void => { const t = T(col), H = q.deep + q.rise * 0.62; bare(q.p, q.w * 0.76, q.foot(Math.round(q.w * 0.76)) + 3, H * 0.74, t, 'birch', true); bare(q.p, q.w * 0.5, q.foot(Math.round(q.w * 0.5)) + 3, H * 0.86, t, 'oak'); bare(q.p, q.w * 0.93, q.foot(Math.round(q.w * 0.93)) + 3, H * 1.05, t, 'oak', true); };

/** The reef where it drops off: ledges of old coral, one below the other. */
const REEFWALL: Parameters<typeof mass>[1] = [[0.1, 0.98, 0.9, 0.09, 1, 3], [-0.1, 0.86, 0.66, 0.1, 0], [0.2, 0.75, 0.66, 0.1, 2], [-0.14, 0.64, 0.84, 0.1, 1, 2.8], [0.2, 0.53, 0.7, 0.1, 0], [-0.02, 0.42, 0.62, 0.1, 2], [-0.1, 0.31, 0.8, 0.1, 1, 2.8], [0.2, 0.2, 0.72, 0.1, 0], [0.1, 0.08, 0.6, 0.12, 2]];
export const PLACE_LOOKS: Record<string, Look> = {
  // your own pond, behind the cabin: nobody fishes here, your catches live in it (scenes/pond.ts)
  home: {
    water: ['#a8e0c0', '#4ca49c', '#1c5c6c'], floor: '#94845c', ground: 'mud', stand: 'dock', swell: 0.6, rays: 1, motes: '#e4f4c0', lily: [0.7, 0.77, 0.9, 0.96], frog: true, petal: '#f8b8d0', fireflies: true,
    far: (f) => {
      hills(f, '#80bc84', 24, 10, 0.016, 12, 0.42); hills(f, '#9cc868', 12, 6, 0.02, 5, 0.18);
      const c = (col: string, fog = 0.05) => T(col, f.air, fog), k = f.k, y = f.y - 4, W = Math.round(30 * k + 8), H = Math.round(13 * k + 3), x = Math.round(f.w * 0.5), log = c('#b07c48'), roof = c('#5c8c80'), rh = Math.round(12 * k + 2);
      span(f, 6, 13, (X, i) => { if (X < x - 12 || X > x + W + 10) tree(f.p, X, y, (13 + hash(i, 5) * 7) * k, c(['#68a850', '#80b84c'][i & 1], 0.16), c('#7c5838'), i * 4 + 3, 1.2); });
      f.p.rect(x + W - 9, y - H - rh - 3, 5, rh, c('#a89c94')[3]); f.p.rect(x + W - 10, y - H - rh - 4, 7, 2, c('#a89c94')[4]); f.mark.smoke = [x + W - 7, y - H - rh - 6]; // the chimney
      for (let j = 0; j < H; j++) f.p.rect(x, y - H + j, W, 1, log[j % 3 === 2 ? 1 : j % 3 ? 3 : 4]); f.p.rect(x, y - H, 1, H, log[4]); f.p.rect(x + W - 1, y - H, 1, H, log[1]);
      for (let j = 0; j < rh; j++) { const o = Math.round((1 - j / rh) * W * 0.24); f.p.rect(x - 3 + o, y - H - rh + j, W + 6 - o * 2, 1, roof[j === 0 ? 5 : j === rh - 1 ? 1 : j % 3 === 2 ? 2 : 3]); }
      f.p.rect(x + 5, y - 10, 6, 10, C('#6c4430')); f.p.rect(x + 6, y - 9, 4, 9, C('#c85c44')); f.p.dot(x + 9, y - 5, C('#fce078')); // the door, a window with a flower box, the porch lamp
      const wx = x + W - 14; f.p.rect(wx - 1, y - 11, 9, 7, C('#f4e8d0')); (f.night ? f.lit : f.p).rect(wx, y - 10, 7, 5, C(f.night ? LIT : '#6c98b8')); f.p.rect(wx + 3, y - 10, 1, 5, C('#f4e8d0')); f.p.rect(wx - 1, y - 4, 9, 2, C('#8c5838')); for (let i = 0; i < 4; i++) f.p.dot(wx + i * 2, y - 5, C(i % 2 ? '#fcf0a0' : '#f07890')); if (f.night) f.lit.rect(x + 13, y - 11, 2, 2, C(LIT));
      const a = x + W + Math.round(17 * k + 4); tree(f.p, a, y + 1, 25 * k, c('#5ca048'), c('#7c5838'), 8, 1.2); for (const [dx, dy] of [[-7, 17], [-2, 22], [5, 19], [8, 13], [-5, 12], [2, 15]]) f.p.rect(a + dx * k, y - dy * k, 2, 2, C('#e85848')); // the apple tree
      const l = x - Math.round(28 * k + 6); for (const X of [l, x - 7]) f.p.rect(X, y - 13, 1, 13, c('#8c6844')[2]); f.p.rect(l, y - 12, x - 7 - l, 1, C('#f0ece0')); for (const [q, ww, h, col] of [[4, 5, 6, '#f8f4ec'], [11, 6, 5, '#6c9cd0'], [19, 4, 7, '#f0c050']] as const) if (l + q + ww < x - 8) { f.p.rect(l + q, y - 11, ww, h, T(col)[3]); f.p.rect(l + q + ww - 1, y - 11, 1, h, T(col)[2]); } // washing on the line
      for (let X = 0; X < f.w; X++) for (let j = 0; j < 4; j++) f.p.dot(X, y + j, c('#8cbc54')[j < 1 ? 5 : noise(X * 0.2, j) > 0.55 ? 4 : 3]); thicket(f, '#6cac4c', 5, 8, 9, 0.02); reeds(f, f.w * 0.3, 7, 13 * k, 5); reeds(f, f.w * 0.92, 11, 18 * k, 4);
    },
    under: (u) => {
      backhills(u, 30, 0.03, 7, 0.5); backweeds(u, 'broad', 9, 60, '#3c9478', 3); backweeds(u, 'feather', 7, 40, '#50a878', 6, 0.45); paintFloor(u);
      const k = u.k, st = ['#94988c', '#a4a090', '#888c88'], o: Stone = { moss: '#68ac58', sea: u.look.water[1], fade: 0.12 }, on = (x: number) => u.floor(Math.round(x * u.w)) + 3;
      for (const [x, h, c] of [[0.62, 40, '#58ac54'], [0.655, 58, '#4c9c58'], [0.69, 36, '#70b850'], [0.93, 66, '#4c9c58'], [0.97, 48, '#70b850']] as const) plant(u, 'broad', x * u.w, h * k, c);
      for (const [kind, x, hw, h, c, flip] of [['wedge', 0.85, 15, 58, 2, false], ['tower', 0.8, 17, 44, 0, true], ['wedge', 0.755, 13, 24, 1, true], ['slab', 0.895, 24, 15, 1, false], ['slab', 0.795, 22, 11, 2, true]] as const) rock(u.p, kind, x * u.w, on(x), hw * k, h * k, st[c], { ...o, flip }); // tall stones that lean together, on two flat ones; plants behind
      log(u, u.w * 0.28, 34 * k + 12, 4 * k + 1, 0.1); for (const [x, h, c] of [[0.24, 24, '#78bc58'], [0.31, 34, '#58a854'], [0.475, 16, '#84c05c']] as const) plant(u, 'feather', x * u.w, h * k, c);
      const px = u.w * 0.53, py = u.floor(Math.round(px)) + 2, t = T('#c87850'), s = 5 * k + 3; // an old flower pot on its side: somebody lives in it
      u.p.blob(px, py - s * 0.8, s * 1.35, s, t, { rough: 0, tex: 0.08, floor: py + 1 }); for (let j = -s; j <= s; j++) { const ww = Math.sqrt(Math.max(0, 1 - (j / s) ** 2)) * s * 0.42; for (let i = -ww; i <= ww; i++) { const e = Math.hypot(i / (s * 0.42), j / s) > 0.7; if (py - s * 0.8 + j <= py + 1) u.p.dot(px - s * 1.15 + i, py - s * 0.8 + j, e ? t[i < 0 ? 5 : 2] : C('#4c2c30')); } }
      for (const [x, y] of [[0.44, 3], [0.462, 6], [0.6, 5], [0.585, 2], [0.35, 7]]) cobble(u.p, x * u.w, u.floor(Math.round(x * u.w)) + y, 3 * k + 1, 2 * k + 1, T(st[(y + 1) % 3])); for (const x of [0.4, 0.565, 0.72]) plant(u, 'grass', x * u.w, 13 * k, '#8cc060');
      for (const x of [0.7, 0.77, 0.9, 0.96]) plant(u, 'stem', x * u.w, u.floor(Math.round(x * u.w)), '#64a858'); frame(u, 'broad', 40, '#3c8058');
    },
    life: [float(DUCK, CDUCK, 0, -4), float(DUCKLING, CDL, 0.05, -4, 3), fly(BUTTERFLY, CBUTTER, 0.8, 9, 2), fly(BIRD, CB, 0.35, 8, 2)],
  },
  'pond-pads': {
    water: ['#acd888', '#5c9c60', '#285c48'], floor: '#6c6c3c', ground: 'mud', stand: 'bank', earth: ['#7cac44', '#7c6444'], swell: 0.4, rays: 0.8, motes: '#e4f4a0', lily: [0.4, 0.47, 0.55, 0.62, 0.68, 0.75, 0.81, 0.88, 0.95], frog: true, petal: '#fcfcf0', fireflies: true,
    far: (f) => {
      hills(f, '#8cc06c', 19, 8, 0.02, 5, 0.4); thicket(f, '#6ca84c', 13, 11, 6, 0.2);
      const x = f.w * 0.63, t = T('#8cb84c', f.air, 0.04), w = T('#74583c'); // a weeping willow
      tree(f.p, x, f.y, 40 * f.k, t, w, 7, 1.5); hanging(f.p, x - 21 * f.k, x + 21 * f.k, f.y - 25 * f.k, 24 * f.k, t, 3, 3);
      tree(f.p, f.w * 0.36, f.y, 22 * f.k, T('#5c9c44', f.air, 0.1), w, 4, 1.2); reeds(f, f.w * 0.27, 12, 17 * f.k, 4); reeds(f, f.w * 0.76, 24, 21 * f.k, 6);
      f.p.rect(f.w * 0.45, f.y - 3, 17, 3, C('#a8583c')); f.p.rect(f.w * 0.45, f.y - 4, 19, 1, C('#e0a070')); f.p.rect(f.w * 0.45 + 4, f.y - 3, 1, 2, C('#6c3428')); // an old rowing boat
    },
    near: (f) => reeds(f, f.w * 0.955, 6, 40 * f.k, 5),
    under: (u) => {
      backhills(u, 30, 0.03, 4, 0.5); backweeds(u, 'broad', 16, 90, '#4c8c4c', 3, 0.5); backweeds(u, 'feather', 12, 52, '#5c9c4c', 8, 0.35); paintFloor(u);
      for (const x of [0.4, 0.47, 0.55, 0.62, 0.68, 0.75, 0.81, 0.88, 0.95]) plant(u, 'stem', x * u.w, u.floor(x * u.w), '#6c9c48');
      meadow(u, 'feather', 13, 52, ['#68b04c', '#50984c', '#88b848'], 1); meadow(u, 'broad', 8, 74, ['#58a044', '#74ac40'], 8, 0.3, 1); meadow(u, 'grass', 12, 24, ['#84b448', '#5ca048'], 6); log(u, u.w * 0.68, 22 * u.k + 6, 3 * u.k + 1, 0.05); frame(u, 'broad', 66, '#3c7434');
    },
    life: [fly(DRAGON, CDRAGON, 0.86, 21, 1), fly(DRAGON, { ...CDRAGON, b: '#e05c3c' }, 0.76, -15, 1), float(DUCK, CDUCK, 0, 4), float(DUCKLING, CDL, 0.05, 4, 4), shoal(FRY, { s: '#7c9468', S: '#c8dc98' }, 0.36, 7, 12)],
  },
  'pond-dam': {
    water: ['#a4d4b8', '#548c90', '#20505c'], floor: '#84846c', ground: 'stones', lay: 1, stand: 'bank', earth: ['#84ac58', '#8c887c'], swell: 0.9, rays: 0.9, motes: '#dcf0d0', foam: [0.54], flow: 0.4, fireflies: true,
    far: (f) => {
      hills(f, '#7cb474', 21, 9, 0.02, 9, 0.42); span(f, 3, 15, (x, i) => tree(f.p, x, f.y - 6, (19 + hash(i, 3) * 9) * f.k, T(['#5c9c48', '#78ac44'][i & 1], f.air, 0.12), T('#74583c'), i * 5 + 2, 1.2));
      const y = f.y - Math.round(12 * f.k), s = T('#a09c90', f.air, 0.04), m = Math.round(f.w * 0.66); // the dam, and a mill beside it
      for (let x = Math.round(f.w * 0.3); x < f.w; x++) for (let j = y; j < f.y; j++) { const row = (j - y) >> 2, b = (x + row * 4) % 9 === 0 || (j - y) % 4 === 3; f.p.dot(x, j, s[j === y ? 5 : b ? 1 : hash((x + row * 4) / 9 | 0, row) > 0.6 ? 4 : 3]); }
      falls(f, Math.round(f.w * 0.5), 11 * f.k, 6);
      f.p.rect(m, y - 21, 25, 22, T('#b8a888', f.air, 0.04)[3]); f.p.rect(m + 21, y - 21, 4, 22, T('#b8a888')[2]); for (let j = 0; j < 11; j++) f.p.rect(m - 2 + j * 1.2, y - 21 - j, 29 - j * 2.4, 1, T('#8c4c3c', f.air, 0.04)[j % 2 ? 3 : 4]);
      for (const [a, b] of [[4, 15], [14, 15], [14, 6]]) (f.night ? f.lit : f.p).rect(m + a, y - b, 4, 4, C(f.night ? LIT : '#4c6c88')); f.p.rect(m + 4, y - 7, 5, 8, C('#6c4830'));
      f.mark.wheel = [m - 7, f.y - 8];
    },
    under: (u) => {
      backhills(u, 34, 0.05, 2, 0.5); farRocks(u, '#7c8c88'); paintFloor(u);
      ledges(u.p, u.w, u.floor, u.bed, u.k, [[0.56, 0.16], [0.65, 0.36], [0.76, 0.6], [0.88, 0.86]], '#a09c8c', { moss: '#6ca050', sea: u.look.water[2], dip: 0.03, block: [26, 15] }); for (const [x, r, c] of [[0.53, 9, '#9c988c'], [0.47, 5, '#b0a48c']] as const) boulder(u, x * u.w, r * u.k, c, '#6ca050'); boulder(u, u.w * 0.3, 7 * u.k, '#98988c', '#6ca050'); litter(u, [1, 3], 5, 8);
      meadow(u, 'feather', 5, 30, ['#5c9c54', '#78ac4c'], 2, 0.05, 0.5); meadow(u, 'grass', 5, 14, ['#74b050'], 5, 0.1, 0.6); frame(u, 'grass', 32, '#3c7048');
    },
    life: [fly(BIRD, CB, 0.3, 10, 2), drift(LEAF, CL, 0.2, -9, 2), shoal(FRY, SILVER, 0.34, 8, 9)],
  },
  'creek-riffle': {
    water: ['#d0f4e4', '#70c4bc', '#348890'], floor: '#b0a084', ground: 'stones', lay: 3, stand: 'bank', earth: ['#a8a04c', '#98785c'], shallow: 0.74, swell: 1.8, rays: 1.2, motes: '#f4fff4', foam: [0.6, 0.88], flow: 1, air: 'leaves', fireflies: true,
    far: (f) => { // autumn
      hills(f, '#c89058', 30, 11, 0.018, 4, 0.42); span(f, 8, 9, (x, i) => pine(f.p, x, f.y - 7, (17 + hash(i, 4) * 9) * f.k, T('#48805c', f.air, 0.25)));
      span(f, 2, 17, (x, i) => tree(f.p, x, f.y - 2, (24 + hash(i, 3) * 12) * f.k, T(['#e08c38', '#c85838', '#e4b440', '#a8b044'][(i + 8) % 4], f.air, 0.06), T('#70503c'), i * 3 + 4, 1.1));
      const g = T('#c8b898', f.air, 0.05); for (let x = Math.round(f.w * 0.3); x < f.w; x++) { const h = 3 + noise(x * 0.06, 4) * 3; for (let j = 0; j < h; j++) f.p.dot(x, f.y - h + j, g[j < 1 ? 5 : hash(x, j) > 0.7 ? 2 : 3]); } // a gravel bar
      rocks(f, f.w * 0.36, 3, 4, '#9c9890'); rocks(f, f.w * 0.58, 5, 5, '#a8a298'); rocks(f, f.w * 0.88, 3, 5, '#948c88'); stamp(f.p, HERON[0], { w: '#8ca0b8', k: '#38405c', y: '#f0b838' }, f.w * 0.5, f.y - 13);
    },
    near: (f) => riffle(f),
    under: (u) => {
      backhills(u, 26, 0.06, 9, 0.5); farRocks(u, '#8c9890'); paintFloor(u);
      riffle(u);
      for (const [x, r, c] of [[0.23, 9, '#a89c88'], [0.41, 14, '#9c9488']] as const) boulder(u, x * u.w, r * u.k, c, r > 12 ? '#84a04c' : ''); litter(u, [1, 1, 3], 6, 8);
      meadow(u, 'grass', 6, 11, ['#84a84c', '#6c9850'], 5, 0.1, 0.95);
    },
    life: [fly(BIRD, CB, 0.25, 12, 3), drift(LEAF, CL, 0.12, 31, 4), shoal(FRY, SILVER, 0.55, -10, 9)],
  },
  'creek-roots': {
    water: ['#98d0a0', '#4c8c78', '#1c4c50'], floor: '#786848', ground: 'mud', stand: 'bank', earth: ['#5c9440', '#74583c'], swell: 0.8, rays: 0.7, motes: '#dcf0b8', flow: 0.35, fireflies: true,
    far: (f) => {
      thicket(f, '#4c8c58', 46, 19, 3, 0.35); span(f, 5, 21, (x, i) => { bole(f.p, x, f.y - 3, (52 + hash(i, 2) * 14) * f.k, 4 + hash(i, 3) * 3, 3, T('#6c5c48', f.air, 0.22)); }); canopy(f, f.y - 52 * f.k, 22 * f.k, '#3c7c48', 4); canopy(f, f.y - 43 * f.k, 13 * f.k, '#5c9c4c', 9);
      thicket(f, '#5ca04c', 11, 9, 7, 0.08); const t = T('#8c7458', f.air, 0.03); // a beech that leans over the water, with a rope to swing on
      f.p.limb(f.w * 0.98, f.y, f.w * 0.62, f.y - 37 * f.k, 8, 3, t, -5); f.p.limb(f.w * 0.75, f.y - 26 * f.k, f.w * 0.66, f.y - 13 * f.k, 1, 1, t); f.p.limb(f.w * 0.66, f.y - 34 * f.k, f.w * 0.66, f.y - 9, 1, 1, T('#e0d0a0')); f.p.rect(f.w * 0.66 - 1, f.y - 10, 3, 2, C('#c8a868'));
      for (let i = 0; i < 9; i++) for (const s of [-1, 0, 1]) f.p.limb(f.w * (0.33 + i * 0.075), f.y - 2, f.w * (0.33 + i * 0.075) + s * 5, f.y - 8 - hash(i, 3) * 4, 1, 1, T('#84bc50'));
    },
    near: (f) => { const t = T('#74583c'); wood(f.p, [[f.w * 0.63, f.y + 5], [f.w * 0.74, f.y - 7 * f.k], [f.w * 0.88, f.y - 17 * f.k], [f.w + 9, f.y - 25 * f.k]], 9, 14, t); wood(f.p, [[f.w * 0.8, f.y - 12 * f.k], [f.w * 0.78, f.y - 22 * f.k], [f.w * 0.73, f.y - 28 * f.k]], 4, 1.5, t); for (let i = 0; i < 40; i++) { const k = i / 40; f.p.dot(f.w * (0.63 + k * 0.37), f.y - 2 - k * 25 * f.k - hash(i) * 2, C(i % 3 ? '#6ca044' : '#94c45c')); } hanging(f.p, f.w * 0.7, f.w, f.y - 60 * f.k, 26 * f.k, T('#5c9c40'), 5, 5); },
    under: (u) => {
      backhills(u, 30, 0.04, 9, 0.5); backweeds(u, 'broad', 6, 40, '#4c8054', 5); paintFloor(u); const t = T('#80603c'), e = T('#5c4834');
      for (let j = 0; j < u.bed + 6; j++) { const w = (18 + Math.sin(j / u.bed * 3.1416) * -13 + noise(j * 0.2, 5) * 5) * u.k; for (let i = 0; i < w; i++) u.p.dot(u.w - i, j, e[i > w - 2 ? 1 : noise(i * 0.4, j >> 2) > 0.6 ? 4 : 3]); } // the bank, hollowed out by the current
      roots(u, '#80603c'); wood(u.p, [[u.w * 0.64, -4], [u.w * 0.58, u.bed * 0.36], [u.w * 0.49, u.bed * 0.74], [u.w * 0.44, u.floor(u.w * 0.44) + 2]], 9 * u.k + 1, 4 * u.k + 1, t); wood(u.p, [[u.w * 0.57, u.bed * 0.42], [u.w * 0.49, u.bed * 0.46], [u.w * 0.45, u.bed * 0.36]], 4 * u.k + 1, 1.5, t); log(u, u.w * 0.24, 26 * u.k + 6, 4 * u.k + 1, 0.05);
      boulder(u, u.w * 0.72, 8 * u.k, '#90887c', '#6c9c50'); for (let i = 0; i < 14; i++) { const x = hash(i, 8) * u.w; stamp(u.p, LEAF[i % 2], CL, x, u.floor(x) + 2 + hash(i, 9) * (u.h - u.bed - 7)); } meadow(u, 'grass', 6, 15, ['#5c9850', '#74a848'], 4, 0.1, 0.8); frame(u, 'grass', 30, '#34603c');
    },
    life: [fly(DRAGON, { ...CDRAGON, b: '#30a898' }, 0.84, 18, 1), drift(LEAF, CL, 0.13, 11, 3), shoal(FRY, SILVER, 0.4, 9, 8)],
  },
  'lake-beds': {
    water: ['#acdcac', '#4c9484', '#1c545c'], floor: '#6c7440', ground: 'mud', stand: 'boat', swell: 0.7, rays: 1, motes: '#dcf4b8', fireflies: true,
    far: (f) => {
      hills(f, '#88b4b0', 13, 7, 0.013, 2, 0.5); hills(f, '#74a878', 8, 5, 0.03, 7, 0.3); span(f, 9, 24, (x, i) => { if (hash(i, 4) > 0.4) tree(f.p, x, f.y - 5, (15 + hash(i, 2) * 6) * f.k, T('#5c9458', f.air, 0.2), T('#74583c'), i + 3, 1.3); });
      for (let x = 0; x < f.w; x++) { const h = (9 + noise(x * 0.08, 3) * 8) * f.k; for (let j = 0; j < h; j++) f.p.dot(x, f.y - h + j, T('#a0a850', f.air, 0.06)[hash(x, 2) > 0.5 ? (j < 2 ? 4 : 3) : (j + x) % 4 ? 2 : 3]); } // a belt of reeds along the shore
      reeds(f, f.w * 0.3, 16, 24 * f.k, 4); reeds(f, f.w * 0.72, 21, 27 * f.k, 6);
      const x = Math.round(f.w * 0.52), b = T('#8c7054'); f.p.limb(x - 5, f.y, x - 3, f.y - 21 * f.k, 1, 1, b); f.p.limb(x + 5, f.y, x + 3, f.y - 21 * f.k, 1, 1, b); f.p.rect(x - 5, f.y - 21 * f.k - 7, 11, 7, b[3]); f.p.rect(x - 4, f.y - 21 * f.k - 6, 9, 3, b[1]); f.p.rect(x - 6, f.y - 21 * f.k - 9, 13, 2, T('#6c8448')[3]); // a hide for watching birds
      stamp(f.p, HERON[0], CH, f.w * 0.63, f.y - 11);
    },
    near: (f) => { reeds(f, f.w * 0.93, 9, 35 * f.k, 9); },
    under: (u) => {
      backhills(u, 30, 0.025, 2, 0.45); backweeds(u, 'broad', 18, 130, '#3c7c54', 5, 0.55); backweeds(u, 'broad', 12, 96, '#4c8c50', 9, 0.35); paintFloor(u);
      meadow(u, 'broad', 9, 120, ['#5ca440', '#44903c', '#7cb03c'], 4, 0.46, 1.02); meadow(u, 'broad', 4, 62, ['#6cac44'], 7, 0.05, 0.4); meadow(u, 'feather', 11, 46, ['#4c9c50', '#6cb04c'], 9); meadow(u, 'grass', 9, 17, ['#88b448', '#6ca048'], 3); boulder(u, u.w * 0.3, 7 * u.k, '#8c9478', '#6c9c50'); frame(u, 'broad', 80, '#2c6440');
    },
    life: [float(SAIL, CSAIL, 0, 3), fly(DRAGON, CDRAGON, 0.88, -17, 1), fly(BIRD, CB, 0.3, 11, 7), float(DUCK, CDUCK, 0, -4, 2), shoal(FRY, { s: '#88a058', S: '#dcec94' }, 0.3, 9, 14)],
  },
  'lake-point': {
    water: ['#a4e0d0', '#3c98a4', '#18505c'], floor: '#a4a084', ground: 'stones', lay: 2, stand: 'bank', earth: ['#84ac50', '#a49880'], swell: 1.5, rays: 1.1, motes: '#e0f8dc', foam: [0.93], fireflies: true,
    far: (f) => {
      hills(f, '#80b09c', 21, 10, 0.012, 3, 0.48); hills(f, '#74a868', 13, 8, 0.022, 6, 0.28); const top = (x: number) => Math.max(0, (13 + Math.floor(noise(x * 0.045, 5) * 4) * 4) * Math.min(1, Math.max(0, (x - f.w * 0.44) / (f.w * 0.14)))), c = T('#d8c498', f.air, 0.06);
      bluff(f, '#d8c498', top, 2, '#84b04c', 0.06); for (let x = Math.round(f.w * 0.46); x < f.w; x++) for (const [y, t] of [[5, 2], [6, 5], [11, 2], [12, 4]]) if (y < top(x) - 2 && noise(x * 0.09, y >> 2) > 0.24) f.p.dot(x, f.y - (y + noise(x * 0.03, 2) * 2) * f.k, c[t]); // limestone, bed upon bed
      for (const [x, h, k, i] of [[0.56, 17, 0, 3], [0.66, 23, 1, 5], [0.74, 16, 0, 8], [0.84, 25, 1, 2], [0.95, 19, 0, 6]] as const) tree(f.p, x * f.w, f.y - top(x * f.w) * f.k + 2, h * f.k, T(k ? '#5c9c48' : '#78b04c', f.air, 0.05), T('#7c5c40'), i, 1.2);
      for (const [x, h] of [[0.27, 14], [0.325, 19], [0.375, 12]]) tree(f.p, x * f.w, f.y - 2, h * f.k, T('#6ca854', f.air, 0.14), T('#7c5c40', f.air, 0.1), h, 1.25); f.p.blob(f.w * 0.33, f.y, 19, 3, T('#c4b48c', f.air, 0.1), { floor: f.y }); rocks(f, f.w * 0.5, 3, 4, '#ccbc94');
    },
    near: (f) => { rock(f.p, 'wedge', f.w * 0.93, f.y + 2, 21, 11 * f.k, '#c4b48c'); rock(f.p, 'block', f.w * 0.99, f.y + 2, 17, 17 * f.k, '#ccbc98', { moss: '#8cb04c' }); },
    under: (u) => {
      backhills(u, 36, 0.05, 2, 0.45); farRocks(u, '#7c9484'); paintFloor(u);
      form(u, 'shelves', 0.8, 62, ['#b8ac8c', '#a89c80', '#c4b898'], { moss: '#84a84c', sea: u.look.water[2], fade: 0.4 }); boulder(u, u.w * 0.27, 9 * u.k, '#b8ac90', '#84a84c'); litter(u, [3, 1, 3], 7, 2); meadow(u, 'feather', 5, 26, ['#64a450', '#7cb04c'], 9, 0.1, 0.55); meadow(u, 'grass', 5, 13, ['#84b450'], 3); frame(u, 'grass', 28, '#2c6050');
    },
    life: [fly(BIRD, CB, 0.25, 10, 3), fly(DRAGON, CDRAGON, 0.86, 16, 1), shoal(FRY, SILVER, 0.28, 13, 15)],
  },
  'north-point': {
    water: ['#a0e0f8', '#3488bc', '#14487c'], floor: '#8c9490', ground: 'stones', stand: 'bank', earth: ['#7c9c64', '#949498'], swell: 1.7, rays: 1.1, motes: '#dcf4ff', foam: [0.93],
    far: (f) => {
      hills(f, '#7ca0c0', 24, 12, 0.012, 3, 0.5); hills(f, '#5c8c88', 15, 9, 0.022, 6, 0.3); const top = (x: number) => Math.max(0, (14 + noise(x * 0.05, 5) * 12 + Math.floor(noise(x * 0.11, 3) * 3) * 4) * Math.min(1, Math.max(0, (x - f.w * 0.44) / (f.w * 0.16))));
      bluff(f, '#a4a0a4', top, 2, '#84a050', 0.08); span(f, 7, 9, (x, i) => { if (x > f.w * 0.5 && hash(i, 3) > 0.25) pine(f.p, x, f.y - top(x) * f.k + 2, (15 + hash(i, 5) * 11) * f.k, T(i % 2 ? '#2c6454' : '#3c7c58', f.air, 0.05)); });
      for (let i = 0; i < 4; i++) { const x = f.w * (0.27 + i * 0.045); pine(f.p, x, f.y - 3, (9 + i * 3) * f.k, T('#3c7458', f.air, 0.14)); } f.p.blob(f.w * 0.33, f.y, 19, 4, T('#98989c', f.air, 0.1), { floor: f.y }); rocks(f, f.w * 0.5, 3, 4, '#a09ca0');
    },
    near: (f) => { rock(f.p, 'wedge', f.w * 0.93, f.y + 2, 21, 13 * f.k, '#a09ca4'); rock(f.p, 'block', f.w * 0.99, f.y + 2, 17, 21 * f.k, '#a8a4a8', { moss: '#7c9c54' }); { const x = f.w * 0.95, y = f.y - 14 * f.k, t = T('#34705c'); f.p.limb(x, y, x - 5 * f.k, y - 31 * f.k, 3, 1.4, T('#8c6048'), -3); for (const [dy, a, b] of [[30, -13, 4], [24, -17, 7], [17, -14, 9], [11, -9, 8]]) f.p.blob(x + ((a + b) / 2 - dy * 0.12) * f.k, y - dy * f.k, ((b - a) / 2) * f.k, 3.2 * f.k, t, { rough: 0.3, tex: 0.4, seed: dy }); } }, // a white pine, combed by the wind
    under: (u) => {
      backhills(u, 40, 0.05, 2, 0.45); farRocks(u, '#6c8898'); paintFloor(u);
      form(u, 'domes', 0.78, 66, ['#9c98a0', '#8c8c9c', '#a8a4a4'], { vein: '#d8d4d8', moss: '#7c9c54', sea: u.look.water[2], fade: 0.42 }); boulder(u, u.w * 0.27, 9 * u.k, '#a4a0a0'); litter(u, [3, 1, 3], 7, 2); meadow(u, 'feather', 4, 22, ['#5c9c5c'], 9, 0.1, 0.6); meadow(u, 'grass', 5, 12, ['#7cac54'], 3); frame(u, 'grass', 26, '#2c6058');
    },
    life: [fly(EAGLE, CEAGLE, 0.2, 9, 1), fly(GULL, CGULL, 0.42, -12, 2), shoal(FRY, SILVER, 0.28, 13, 15)],
  },
  'lake-timber': {
    water: ['#b0ccc4', '#5c8890', '#284854'], floor: '#6c6450', ground: 'mud', stand: 'boat', swell: 0.5, rays: 0.7, grey: 0.36, clouds: 1.3, motes: '#e4ece0', mist: 1, fireflies: true,
    far: (f) => {
      hills(f, '#8ca4ac', 27, 12, 0.014, 6, 0.55); hills(f, '#6c8c84', 15, 8, 0.024, 9, 0.35); for (const [x, h, kind, flip] of GROVE) bare(f.p, x * f.w, f.y, 40 * h * f.k, T('#8c8c88', f.air, 0.36), kind as 'oak', flip);
      thicket(f, '#5c8064', 7, 9, 4, 0.2); bare(f.p, f.w * 0.36, f.y, 47 * f.k, T('#7c746c', f.air, 0.14)); bare(f.p, f.w * 0.42, f.y, 30 * f.k, T('#7c746c', f.air, 0.14), 'birch'); sticks(f.p, f.w * 0.56, f.y, 15, 11 * f.k, 4, f.air, 0.1);
    },
    near: (f) => drowned(f, '#84786c'),
    under: (u) => {
      backhills(u, 28, 0.025, 2, 0.45); back(u, 0.6, (p) => { for (const [x, h, kind, flip] of GROVE) if (kind === 'birch') bare(p, x * u.w, u.bed + 4, u.bed * (0.7 + h * 0.6), T('#5c5c54'), kind, flip); }); paintFloor(u);
      const t = T('#80705c'); drowned(u, '#80705c');
      log(u, u.w * 0.2, 44 * u.k + 8, 5 * u.k + 1, 0.06); deadTree(u.p, 'crown', u.w * 0.66, u.floor(u.w * 0.66) + 3, 40 * u.k, t); litter(u, [3, 3], 5, 2); meadow(u, 'feather', 5, 24, ['#5c8c58', '#7c9c50'], 9); frame(u, 'feather', 40, '#34544c');
    },
    life: [float(BEAVER, CBEAVER, 0, 5), fly(BIRD, CB, 0.3, -8, 3), shoal(FRY, { s: '#5c6c6c', S: '#c8d4c8' }, 0.34, 6, 16)],
  },
  'trout-run': {
    water: ['#c8f0dc', '#5cb4b0', '#207078'], floor: '#b89880', ground: 'stones', lay: 4, stand: 'bank', earth: ['#b8a45c', '#b87854'], shallow: 0.82, swell: 2.4, rays: 1.1, motes: '#fff8e8', foam: [0.44, 0.64, 0.84], flow: 1.3,
    far: (f) => { // a canyon
      bluff(f, '#c89c84', (x) => 46 + noise(x * 0.03, 7) * 22 - Math.max(0, 26 - Math.abs(x - f.w * 0.52) * 0.7), 5, '', 0.38); const l = (x: number) => Math.max(0, 74 - Math.max(0, x - f.w * 0.16) * 1.1 + noise(x * 0.09, 2) * 11), r = (x: number) => Math.max(0, 66 - Math.max(0, f.w * 0.86 - x) * 1.05 + noise(x * 0.08, 4) * 12);
      bluff(f, '#d08058', (x) => Math.max(l(x), r(x)), 8, '#a8a04c', 0.08); span(f, 6, 13, (x, i) => { if (hash(i, 2) > 0.45) pine(f.p, x, f.y - 1, (13 + hash(i, 5) * 9) * f.k, T('#4c8058', f.air, 0.05)); }); thicket(f, '#94a84c', 6, 8, 3, 0.05); rocks(f, f.w * 0.45, 4, 5, '#c08c70'); rocks(f, f.w * 0.75, 3, 6, '#b88068');
    },
    near: (f) => canyon(f),
    under: (u) => {
      backhills(u, 36, 0.06, 7, 0.5); farRocks(u, '#988c84'); paintFloor(u);
      canyon(u);
      boulder(u, u.w * 0.3, 11 * u.k, '#c0a08c'); boulder(u, u.w * 0.98, 20 * u.k, '#b08470', '#8c9c4c'); meadow(u, 'grass', 5, 12, ['#8ca44c'], 4, 0.2, 0.9);
    },
    life: [fly(EAGLE, CEAGLE, 0.16, -8, 1), drift(LEAF, { r: '#a8a048', R: '#d8cc70' }, 0.14, 34, 2), shoal(FRY, SILVER, 0.55, 12, 6)],
  },
  'trout-meadow': {
    water: ['#c0f0d4', '#5cb4a0', '#287874'], floor: '#94906c', ground: 'mud', stand: 'bank', earth: ['#88bc50', '#8c7454'], swell: 0.5, rays: 1.1, motes: '#f4ffe0',
    far: (f) => {
      peaks(f, '#8ca0cc', 41, 58, 6, 0.42, 0.6); hills(f, '#7cb06c', 15, 7, 0.02, 4, 0.25); hills(f, '#98cc5c', 9, 5, 0.03, 8, 0.06);
      for (let i = 0; i < 90; i++) f.p.dot(hash(i, 21) * f.w, f.y - 1 - hash(i, 22) * 8, C(['#f8e060', '#f890b0', '#c090f0', '#ffffff'][i % 4])); // a meadow in flower
      for (const [x, h] of [[0.34, 27], [0.39, 32], [0.44, 25], [0.9, 34], [0.96, 28]] as const) { f.p.limb(x * f.w, f.y - 3, x * f.w + 1, f.y - h * f.k, 2, 1, T('#e8e4d4')); f.p.blob(x * f.w + 1, f.y - h * f.k * 0.86, 6 * f.k, 8 * f.k, T('#b8c84c', f.air, 0.04), { rough: 0.3, tex: 0.5, seed: x * 99 }); } // aspens
      stamp(f.p, MOOSE, CMOOSE, f.w * 0.53, f.y - 14); sticks(f.p, f.w * 0.76, f.y, 17, 10 * f.k, 6);
    },
    under: (u) => {
      backhills(u, 26, 0.03, 7, 0.5); backweeds(u, 'feather', 14, 44, '#58a470', 4, 0.5); paintFloor(u); boulder(u, u.w * 0.42, 6 * u.k, '#a09c84', '#6ca068'); boulder(u, u.w * 0.93, 11 * u.k, '#98947c', '#6ca068'); for (let i = 0; i < 5; i++) u.p.limb(u.w * (0.86 + i * 0.03), u.floor(u.w * 0.9) + 1, u.w * (0.78 + i * 0.05), u.bed - (14 + i * 7) * u.k, 2, 1, T('#8c6c48'));
      meadow(u, 'feather', 17, 38, ['#5cb45c', '#48a058', '#7cc058'], 4); meadow(u, 'grass', 12, 21, ['#74bc58', '#94c454'], 6); frame(u, 'feather', 46, '#2c7054');
    },
    life: [float(BEAVER, CBEAVER, 0, -5), fly(BUTTERFLY, { b: '#f8b848', k: '#583828' }, 0.8, 9, 2), fly(BIRD, CB, 0.2, 11, 2), shoal(FRY, SILVER, 0.45, 9, 9)],
  },
  'river-jam': {
    water: ['#c0a870', '#887450', '#403c30'], floor: '#7c6040', ground: 'mud', stand: 'bank', earth: ['#a4a850', '#a87c50'], swell: 1.3, rays: 0.5, motes: '#ecd8a8', foam: [0.66], flow: 0.7, fireflies: true,
    far: (f) => {
      hills(f, '#a4a874', 14, 7, 0.016, 3, 0.45); bluff(f, '#cc9c64', (x) => 11 + noise(x * 0.04, 3) * 9, 4, '#94a84c', 0.14); span(f, 7, 25, (x, i) => tree(f.p, x, f.y - 10 * f.k, (25 + hash(i, 3) * 10) * f.k, T(['#84a444', '#98ac44'][i & 1], f.air, 0.08), T('#84705c'), i * 7 + 1, 1.35));
      for (let x = 0; x < f.w; x++) f.p.rect(x, f.y - 2 - noise(x * 0.1, 5) * 2, 1, 4, T('#d8b47c', f.air, 0.06)[x % 3 ? 3 : 4]); for (let i = 0; i < 4; i++) f.p.limb(f.w * (0.3 + i * 0.05), f.y - 1, f.w * (0.36 + i * 0.05), f.y - 4 - i, 2, 1, T('#94806c'));
    },
    near: (f) => jam(f, 0.38, ['#a07c58', '#8c6c50', '#b0946c', '#6c543c']),
    under: (u) => {
      backhills(u, 30, 0.025, 6, 0.55); back(u, 0.6, (p) => { deadTree(p, 'crown', u.w * 0.42, u.bed + 4, 70 * u.k, T('#5c4c34')); deadTree(p, 'crown', u.w * 0.24, u.bed + 4, 42 * u.k, T('#5c4c34'), true); }); paintFloor(u);
      jam(u, 0.38, ['#80603c', '#6c5034', '#947450', '#4c3a28']);
      log(u, u.w * 0.27, 50 * u.k + 8, 5 * u.k + 1, 0.04); litter(u, [3, 3], 5, 3); meadow(u, 'grass', 4, 15, ['#80984c'], 9, 0.05, 0.5);
    },
    life: [fly(BIRD, CB, 0.22, 9, 3), drift(LEAF, CL, 0.12, 19, 3), shoal(FRY, { s: '#8c8054', S: '#c8bc84' }, 0.4, 8, 6)],
  },
  'river-slough': {
    water: ['#a0ac60', '#5c7444', '#28382c'], floor: '#504c30', ground: 'mud', stand: 'boat', swell: 0.3, rays: 0.7, motes: '#e4f090', lily: [0.36, 0.43, 0.6, 0.67, 0.79, 0.84, 0.97], petal: '#c0a0f0', mist: 0.7, fireflies: true,
    far: (f) => {
      thicket(f, '#6c9468', 30, 15, 3, 0.45); const w = T('#8c7c68', f.air, 0.2), m = T('#a0ac88', f.air, 0.12), t = T('#588c4c', f.air, 0.14);
      span(f, 5, 23, (x, i) => { const h = (50 + hash(i, 2) * 18) * f.k; bole(f.p, x, f.y, h, 4, 6, w); f.p.blob(x, f.y - h, 17 * f.k, 8 * f.k, t, { rough: 0.3, tex: 0.45, seed: i }); f.p.blob(x + 6, f.y - h * 0.76, 12 * f.k, 5 * f.k, t, { rough: 0.3, tex: 0.45, seed: i + 9 }); hanging(f.p, x - 15 * f.k, x + 15 * f.k, f.y - h * 0.9, 21 * f.k, m, i, 4); });
      thicket(f, '#4c7c44', 6, 9, 8, 0.08); stamp(f.p, HERON[0], CH, f.w * 0.41, f.y - 11);
    },
    near: (f) => { const w = T('#947c64'); for (const x of [0.52, 0.91]) { bole(f.p, x * f.w, f.y + 2, f.y, 7, 9, w); for (let i = 0; i < 4; i++) f.p.blob(x * f.w - 19 + i * 13, f.y + 1, 2.4, 5, w, { rough: 0.1, tex: 0.1, floor: f.y + 1 }); } hanging(f.p, f.w * 0.42, f.w, 0, f.y * 0.42, T('#a4b08c'), 7, 7); },
    under: (u) => {
      backhills(u, 28, 0.03, 6, 0.55); back(u, 0.6, (p) => { for (let i = 0; i < 6; i++) bole(p, (0.16 + i * 0.16) * u.w, u.bed + 4, u.bed + 4, 7, 9, T('#5c5840')); }); backweeds(u, 'feather', 12, 60, '#688c44', 5, 0.4); paintFloor(u);
      for (const x of [0.52, 0.91]) post(u, x * u.w, 13 * u.k + 2, '#74644c', ['#5c7c40', '#4c4438'], 13 * u.k); for (let i = 0; i < 7; i++) { const x = u.w * (0.36 + i * 0.09); u.p.blob(x, u.floor(Math.min(u.w - 1, x)) - 3 * u.k, 3 * u.k + 1, 9 * u.k, T('#74644c'), { rough: 0.1, tex: 0.2, floor: u.floor(Math.min(u.w - 1, x)) + 2 }); }
      for (const x of [0.36, 0.43, 0.6, 0.67, 0.79, 0.84, 0.97]) hanging(u.p, x * u.w - 6, x * u.w + 7, 0, 17 * u.k, T('#6c8c40'), 3, 2); log(u, u.w * 0.2, 36 * u.k + 8, 4 * u.k + 1, 0.1);
      meadow(u, 'feather', 12, 46, ['#6c9840', '#588c40', '#8ca840'], 6); meadow(u, 'grass', 8, 22, ['#80a040'], 9); frame(u, 'feather', 58, '#3c5428');
    },
    life: [float(GATOR, CGATOR, 0, 2.5), fly(DRAGON, CDRAGON, 0.88, 16, 1), fly(GULL, { w: '#fcfcfc', g: '#e0e8ec', y: '#383848' }, 0.4, -10, 2), shoal(FRY, { s: '#7c8c48', S: '#ccd884' }, 0.32, 6, 10)],
  },
  'pier-posts': {
    water: ['#80ccc0', '#2c7c94', '#10405c'], floor: '#b89c70', ground: 'sand', stand: 'dock', swell: 1.6, rays: 0.8, motes: '#dcf8f4',
    far: (f) => {
      hills(f, '#88a898', 14, 10, 0.02, 4, 0.5); for (let x = 0, i = 0; x < f.w; i++) { const w = 9 + Math.floor(hash(i, 5) * 9); house(f, x, w, Math.round((7 + hash(i, 44) * 10) * f.k), ['#e8c8b0', '#b0c8d0', '#f0e0b8', '#d8a8a0'][i % 4], ['#a85c50', '#64748c', '#8c6c54'][i % 3], hash(i, 8) > 0.4); x += w + 1; }
      const p = T('#8c7868', f.air, 0.22); for (let i = 0; i < 9; i++) f.p.limb(f.w * (0.4 + i * 0.075), f.y - 25 * f.k, f.w * (0.4 + i * 0.075), f.y, 2, 2, p); f.p.rect(f.w * 0.39, f.y - 28 * f.k, f.w, 3, p[3]); f.p.rect(f.w * 0.39, f.y - 28 * f.k, f.w, 1, p[5]);
      const x = f.w * 0.72, y = f.y - 41 * f.k, c = T('#e8604c', f.air, 0.1); for (let i = 0; i < 40; i++) { const a = i * 0.157; f.p.rect(x + Math.cos(a) * 17 * f.k, y + Math.sin(a) * 17 * f.k, 2, 2, c[3]); } for (let i = 0; i < 8; i++) { const a = i * 0.785; f.p.limb(x, y, x + Math.cos(a) * 17 * f.k, y + Math.sin(a) * 17 * f.k, 1, 1, T('#f4ece0', f.air, 0.1)); f.p.rect(x + Math.cos(a) * 18 * f.k - 1, y + Math.sin(a) * 18 * f.k - 1, 4, 4, C(['#f8c848', '#58b8d8', '#f088a8', '#88c868'][i % 4])); if (f.night) f.lit.rect(x + Math.cos(a) * 18 * f.k, y + Math.sin(a) * 18 * f.k, 2, 2, C(LIT)); } f.p.limb(x, y, x - 9, f.y - 28 * f.k, 2, 2, T('#f4ece0')); f.p.limb(x, y, x + 9, f.y - 28 * f.k, 2, 2, T('#f4ece0')); // a big wheel on the pier
    },
    near: (f) => { const w = T('#8c7464'), y = Math.round(f.y - 40 * f.k), x0 = Math.round(f.w * 0.46); for (const x of [0.52, 0.7, 0.88]) { f.p.limb(x * f.w, y, x * f.w, f.y + 2, 7, 7, w); f.p.limb(x * f.w, y + 12, (x + 0.09) * f.w, y + 2, 2, 2, w); f.p.limb(x * f.w, y + 12, (x - 0.09) * f.w, y + 2, 2, 2, w); } f.p.rect(x0, y - 5, f.w, 7, w[3]); f.p.rect(x0, y - 5, f.w, 2, w[5]); f.p.rect(x0, y + 1, f.w, 2, w[1]); for (let x = x0; x < f.w; x += 8) f.p.rect(x, y - 5, 1, 6, w[1]); for (let x = x0 + 5; x < f.w; x += 22) f.p.rect(x, y - 16, 2, 11, w[2]); f.p.rect(x0, y - 16, f.w, 2, w[4]); },
    under: (u) => {
      const crust = ['#3c3450', '#5c5070', '#c8c0a8', '#5c9450', '#c87860']; backhills(u, 18, 0.03, 5, 0.5); back(u, 0.62, (p) => { for (let i = 0; i < 9; i++) p.limb((0.3 + i * 0.085) * u.w, 0, (0.3 + i * 0.085) * u.w, u.bed + 4, 5, 5, T('#6c5c50')); }); paintFloor(u);
      for (const x of [0.52, 0.7, 0.88]) { post(u, x * u.w, 9 * u.k + 2, '#745c4c', crust); const y = u.floor(x * u.w); u.p.blob(x * u.w, y, 13 * u.k, 6 * u.k, T('#8c8078'), { rough: 0.3, tex: 0.4 }); coral(u, x * u.w - 9 * u.k, 'knobs', 11 * u.k, '#e0884c'); coral(u, x * u.w + 8 * u.k, 'fan', 11 * u.k + 2, '#c06c98'); plant(u, 'arms', x * u.w + 3, 8 * u.k + 2, '#f0d0b0', 0, u.plants, y - 26 * u.k); }
      for (let i = 0; i < 26; i++) { const k = i / 26, x = u.w * (0.52 + k * 0.18), y = u.bed * 0.25 + Math.sin(k * 3.1416) * 32 * u.k; u.p.rect(x, y, 3, 2, C(i % 2 ? '#c8b080' : '#a08858')); } // an old rope
      boulder(u, u.w * 0.27, 8 * u.k, '#8c8c88', '#5c8c60'); litter(u, [2, 0, 2, 1], 12, 6); meadow(u, 'grass', 6, 13, ['#5ca058', '#a85c64'], 2); frame(u, 'grass', 26, '#2c5c58');
    },
    life: [fly(PELICAN, CPELICAN, 0.3, -9, 1), fly(GULL, CGULL, 0.42, 13, 2), shoal(FLASH, { w: '#c8d8dc', o: '#f0e8a0' }, 0.42, -8, 15), drift(JELLY, { p: '#f0a8c0', P: '#fce0ec' }, 0.3, 3)],
  },
  'pier-jetty': {
    water: ['#94e0e8', '#2c8cbc', '#124c80'], floor: '#ccb48c', ground: 'sand', stand: 'bank', earth: ['#a4a8a8', '#8c9098'], swell: 3, rays: 1, clouds: 1.3, motes: '#e8f8ff', foam: [0.6, 0.76, 0.92],
    far: (f) => {
      const g = ['#a8a8ac', '#8c9098', '#b8b4b0']; for (let row = 0; row < 3; row++) for (let i = 0; i < 30; i++) { const x = f.w * 0.42 + i * 7 + (row % 2) * 3; if (x < f.w + 8) f.p.blob(x, f.y - row * 4 - 1, 5, 3.6, T(g[(i * 3 + row) % 3], f.air, 0.08), { rough: 0.12, tex: 0.12, floor: f.y }); }
      lighthouse({ ...f, y: f.y - 11 }, Math.round(f.w * 0.84), 47 * f.k); f.p.rect(f.w * 0.84 + 6, f.y - 21, 14, 10, T('#f0ece4', f.air, 0.05)[3]); for (let j = 0; j < 5; j++) f.p.rect(f.w * 0.84 + 5 + j, f.y - 21 - j, 16 - j * 2, 1, T('#c84c40')[3]); (f.night ? f.lit : f.p).rect(f.w * 0.84 + 11, f.y - 18, 3, 3, C(f.night ? LIT : '#5878a0')); f.mark.surge = [f.w * 0.46, f.y];
    },
    near: (f) => { for (const [k, x, hw, h, c] of [['block', 0.99, 19, 21, '#a8a8a8'], ['wedge', 0.86, 18, 14, '#90949c'], ['slab', 0.75, 15, 8, '#a0a4a8'], ['round', 0.94, 11, 9, '#989ca4']] as const) rock(f.p, k, x * f.w, f.y + 2, hw, h * f.k + 2, c); },
    under: (u) => {
      backhills(u, 22, 0.04, 5, 0.5); paintFloor(u); form(u, 'riprap', 0.72, 78, ['#94989c', '#84889c', '#a4a4a0'], { moss: '#5c9458', sea: u.look.water[2], fade: 0.4 });
      for (let i = 0; i < 13; i++) { const q = hash(i, 3), x = u.w * (0.62 + q * 0.38), y = u.floor(u.w * 0.7) - hash(i, 4) * u.bed * q * 0.9; i % 3 ? stamp(u.p, '.k.k.k./kkpkpkk/.kpPpk./kkpkpkk/.k.k.k.', { k: '#3c2450', p: '#6c4080', P: '#a870b8' }, x, y) : stamp(u.p, '..o../.ooo./oOoOo/.o.o.', { o: '#e07848', O: '#f8b080' }, x, y); }
      meadow(u, 'kelp', 4, 64, ['#98983c', '#8c8438'], 7, 0.6, 0.98); boulder(u, u.w * 0.28, 9 * u.k, '#94989c', '#5c8c60'); litter(u, [1, 2, 0], 10, 6); meadow(u, 'grass', 6, 14, ['#5ca058', '#a86c5c'], 2); frame(u, 'grass', 28, '#2c5c68');
    },
    life: [fly(GULL, CGULL, 0.26, -14, 4), float(SAIL, CSAIL, 0, 4), fly(PELICAN, CPELICAN, 0.5, 11, 1), shoal(FRY, SILVER, 0.26, -15, 16)],
  },
  'flats-roots': {
    water: ['#b0ecc4', '#4cb09c', '#1c6464'], floor: '#b09c70', ground: 'mud', stand: 'boat', swell: 0.5, rays: 0.9, motes: '#ecfce0',
    far: (f) => {
      thicket(f, '#4c9468', 40, 17, 3, 0.35); thicket(f, '#3c8854', 27, 12, 8, 0.14); const t = T('#8c6850', f.air, 0.12); for (let x = 0; x < f.w; x++) for (let j = 0; j < 9; j++) if (noise(x * 0.3, 2) > 0.3) f.p.dot(x, f.y - j, C('#2c5444')); span(f, 5, 11, (x, i) => props(f.p, x, f.y - 9, f.y, 5, 8, t, i)); thicket({ ...f, y: f.y - 8 }, '#64ac54', 13, 10, 5, 0.04);
      stamp(f.p, HERON[0], CH, f.w * 0.44, f.y - 24); stamp(f.p, HERON[0], { w: '#f8a0b0', k: '#c85870', y: '#382830' }, f.w * 0.33, f.y - 11, true);
    },
    near: (f) => { const t = T('#94705c'); for (const [x, w] of [[0.67, 24], [0.93, 34]] as const) { f.p.limb(x * f.w, f.y - 15 * f.k, x * f.w + 5, 0, 8, 6, t); props(f.p, x * f.w, f.y - 15 * f.k, f.y + 2, 7, w * 0.6, t, x * 90); } canopy(f, 0, f.y * 0.34, '#4c9c48', 3, 0.44, 1.06); canopy(f, 0, f.y * 0.2, '#74bc54', 6, 0.5, 1.06); hanging(f.p, f.w * 0.55, f.w, f.y * 0.2, f.y * 0.22, T('#6cac4c'), 4, 9); },
    under: (u) => {
      backhills(u, 18, 0.03, 4, 0.55); back(u, 0.55, (p) => { for (let i = 0; i < 5; i++) props(p, (0.3 + i * 0.17) * u.w, -4, u.bed + 4, 7, 30 * u.k, T('#5c5040'), i); }); paintFloor(u);
      const t = T('#8c684c'); for (const [x, w, s] of [[0.67, 40, 3], [0.93, 52, 7]] as const) { for (let i = 0; i < 9; i++) { const a = (i / 8) * 2 - 1, x0 = x * u.w + a * w * 0.42 * u.k, x1 = x * u.w + a * w * u.k * (0.9 + hash(i, s) * 0.3), y = u.floor(Math.max(0, Math.min(u.w - 1, x1))) + 3; u.p.limb(x0, 0, x1, y, 4 * u.k + 1, 2, t, a * 5); for (let j = 0; j < y * 0.5; j += 2) if (hash(j, i + s) > 0.4) u.p.rect(x0 + (x1 - x0) * (j / y) + a * 9 * (j / y) - 1, j, 2, 2, C(['#d8d0b8', '#a8a090', '#c87058'][(i + j) % 3])); } }
      for (let i = 0; i < 15; i++) { const x = hash(i, 8) * u.w; stamp(u.p, LEAF[i % 2], { r: '#b8943c', R: '#e0c858' }, x, u.floor(x) + 2 + hash(i, 9) * (u.h - u.bed - 7)); } litter(u, [1, 0, 2], 7, 9); meadow(u, 'grass', 8, 17, ['#5cac58', '#74bc60'], 3, 0.05, 0.6); frame(u, 'grass', 28, '#2c7060');
    },
    life: [fly(BUTTERFLY, { b: '#f8a838', k: '#482818' }, 0.7, 8, 1), shoal(FLASH, { w: '#a8d0d8', o: '#f0fcfc' }, 0.35, 9, 15), shoal(FRY, { s: '#c8a848', S: '#f8e898' }, 0.6, -6, 8)],
  },
  'flats-grass': {
    water: ['#b8f8dc', '#54ccb8', '#2894a0'], floor: '#ccd094', ground: 'sand', stand: 'boat', shallow: 0.86, swell: 0.9, rays: 1.3, clouds: 1.6, motes: '#ffffff',
    far: (f) => {
      hills(f, '#8cc8b0', 6, 4, 0.03, 2, 0.5); for (const [x0, n] of [[0.3, 4], [0.78, 7]] as const) { f.p.blob(x0 * f.w + n * 5, f.y, n * 9, 4, T('#f4e4b0', f.air, 0.05), { floor: f.y, rough: 0.1 }); for (let i = 0; i < n; i++) palm(f.p, x0 * f.w + i * 10, f.y - 2, (17 + hash(i, x0 * 10) * 11) * f.k, (hash(i, 3) - 0.5) * 12, T('#54ac54', f.air, 0.05), T('#a47c54', f.air, 0.08)); }
      const x = Math.round(f.w * 0.55), y = f.y - 13, w = T('#58a8c0', f.air, 0.04); f.p.rect(x, y - 12, 23, 12, w[3]); f.p.rect(x + 18, y - 12, 5, 12, w[2]); for (let j = 0; j < 8; j++) f.p.rect(x - 2 + j * 1.6, y - 12 - j, 27 - j * 3.2, 1, T('#e8e4dc')[j % 2 ? 3 : 4]); f.p.rect(x - 4, y, 31, 2, T('#b89470')[3]); for (const a of [-2, 6, 15, 24]) f.p.limb(x + a, y + 2, x + a, f.y, 2, 2, T('#84684c')); (f.night ? f.lit : f.p).rect(x + 4, y - 9, 4, 4, C(f.night ? LIT : '#f8f4e8')); f.p.rect(x + 12, y - 9, 4, 9, C('#f0e8d8')); // a house on stilts
      for (let i = 0; i < 4; i++) stamp(f.p, HERON[0], { w: '#f8a0b0', k: '#c85870', y: '#382830' }, f.w * 0.42 + i * 7, f.y - 10 + (i % 2), i % 2 === 1);
    },
    under: (u) => {
      backhills(u, 14, 0.03, 4, 0.55); backweeds(u, 'grass', 30, 46, '#4ca880', 4, 0.5); backweeds(u, 'grass', 24, 38, '#58b474', 9, 0.3); paintFloor(u); coral(u, u.w * 0.33, 'tubes', 17 * u.k + 2, '#e8a048'); coral(u, u.w * 0.86, 'knobs', 14 * u.k + 2, '#b06ca8');
      meadow(u, 'grass', 34, 42, ['#4cac54', '#64bc58', '#3c9c5c', '#7cc85c'], 3, 0, 1.02); for (let i = 0; i < 5; i++) { const x = (0.2 + i * 0.17) * u.w; stamp(u.p, '..o../ooOoo/.oOo./.o.o.', { o: '#e88048', O: '#f8b878' }, x, u.floor(x) + 9 + hash(i, 2) * (u.h - u.bed - 18)); } litter(u, [0, 1, 0, 1], 9, 9); frame(u, 'grass', 44, '#2c7c70');
    },
    life: [fly(PELICAN, CPELICAN, 0.34, 9, 2), drift(TURTLE, CT, 0.34, 6), shoal(FLASH, { w: '#d8e8c8', o: '#f8d868' }, 0.5, -9, 11)],
  },
  'jungle-forest': {
    water: ['#b08448', '#6c4c28', '#281c10'], floor: '#60482c', ground: 'mud', stand: 'boat', swell: 0.3, rays: 0.8, motes: '#f8d890', mist: 0.6, fireflies: true,
    far: (f) => {
      thicket(f, '#4c9460', 56, 21, 4, 0.4); const w = T('#8c7860', f.air, 0.24), g = T('#3c8448', f.air, 0.2); span(f, 7, 17, (x, i) => bole(f.p, x, f.y, (62 + hash(i, 3) * 10) * f.k, 3 + hash(i, 2) * 3, 5, w)); canopy(f, f.y - 60 * f.k, 26 * f.k, '#3c8048', 5); span(f, 4, 15, (x, i) => f.p.blob(x, f.y - (24 + hash(i, 2) * 24) * f.k, 10 * f.k, 5 * f.k, g, { rough: 0.35, tex: 0.5, seed: i }));
      thicket(f, '#4c9c44', 5, 9, 2, 0.05); for (let i = 0; i < 9; i++) f.p.blob(hash(i, 30) * f.w, f.y - 8 - hash(i, 31) * 34 * f.k, 1.8, 1.5, T(i % 2 ? '#f05878' : '#f8c848'), { rough: 0.2, tex: 0.1 });
    },
    near: (f) => { const w = T('#947860'); for (const [x, wd] of [[0.45, 7], [0.69, 11], [0.95, 14]] as const) { bole(f.p, x * f.w, f.y + 2, f.y + 2, wd, wd, w); } canopy(f, 0, f.y * 0.28, '#3c8c40', 3, 0.3, 1.05); canopy(f, 0, f.y * 0.16, '#64ac48', 8, 0.4, 1.05); hanging(f.p, f.w * 0.4, f.w, f.y * 0.12, f.y * 0.55, T('#64a048'), 3, 13); },
    under: (u) => {
      backhills(u, 20, 0.03, 1, 0.5); back(u, 0.6, (p) => { for (let i = 0; i < 9; i++) bole(p, (0.12 + i * 0.11) * u.w, u.bed + 4, u.bed + 4, 5, 9, T('#5c4830')); }); paintFloor(u);
      for (const [x, wd] of [[0.45, 8], [0.69, 13], [0.95, 17]] as const) { post(u, x * u.w, wd * u.k + 2, '#80603c', ['#5c4428', '#94744c'], wd * u.k); for (let i = -2; i <= 2; i++) if (i) u.p.limb(x * u.w + i * 3, u.bed * 0.72, x * u.w + i * (9 + wd) * u.k, u.floor(Math.max(0, Math.min(u.w - 1, x * u.w + i * 14))) + 4, 4, 2, T('#7c5c38'), i * 2); }
      for (const [x, h, flip] of [[0.27, 58, false], [0.57, 74, true], [0.83, 46, false]] as const) { const y = u.floor(x * u.w) + 3, H = h * u.k; deadTree(u.p, 'crown', x * u.w, y, H, T('#745434'), flip); for (const [a, b, r] of [[-0.33, 0.76, 0.17], [-0.5, 0.57, 0.12], [0.4, 0.7, 0.16], [0.26, 0.8, 0.12], [-0.12, 0.88, 0.13], [0.02, 0.98, 0.17]]) for (let i = 0; i < 9; i++) { const an = i * 2.4, d = Math.sqrt(i / 9) * r * H; stamp(u.p, '.gG/gGg/.g.', { g: i % 2 ? '#5c7c30' : '#6c8c34', G: '#a0b44c' }, x * u.w + (flip ? -a : a) * H + Math.cos(an) * d - 1, y - b * H + Math.sin(an) * d * 0.7 - 1, i % 2 === 0); } } // bushes, still green under water
      for (let i = 0; i < 20; i++) { const x = hash(i, 8) * u.w; i % 4 ? stamp(u.p, LEAF[i % 2], { r: '#94602c', R: '#c08840' }, x, u.floor(x) + 2 + hash(i, 9) * (u.h - u.bed - 7)) : u.p.blob(x, u.floor(x) + 5 + hash(i, 9) * 14, 2, 2, T('#d8503c'), { rough: 0.05, tex: 0 }); } frame(u, 'broad', 40, '#40421c');
    },
    life: [fly(BUTTERFLY, CBUTTER, 0.72, 9, 2), fly(MACAW, CM, 0.5, -15, 1), shoal(['.no./nnbn.r/.rrr./', '.no.r/nnbnr./.rr.r/'], { n: '#3868d8', o: '#70c0f8', b: '#58c8f8', r: '#f04838' }, 0.5, 7, 18), drift(LEAF, CL, 0.1, 5, 3)],
  },
  'jungle-rapids': {
    water: ['#d0e8b8', '#7ca880', '#345448'], floor: '#80786c', ground: 'stones', lay: 4, stand: 'bank', earth: ['#64a43c', '#645c58'], shallow: 0.86, swell: 2.8, rays: 0.9, motes: '#f4ffe0', foam: [0.38, 0.52, 0.66, 0.82, 0.95], flow: 1.2, mist: 0.6,
    far: (f) => {
      const top = (x: number) => 47 + noise(x * 0.03, 3) * 11 + (x > f.w * 0.36 && x < f.w * 0.86 ? 0 : 9); hills(f, '#74ac98', 62, 9, 0.02, 7, 0.55); bluff(f, '#7c7068', top, 6, '#5ca444', 0.14);
      for (const [n, x, w] of [['falls', 0.46, 7], ['falls2', 0.61, 11], ['falls3', 0.78, 6]] as const) falls(f, Math.round(f.w * x), top(f.w * x) * f.k, w, n); span(f, 8, 19, (x, i) => palm(f.p, x, f.y - top(x) * f.k + 2, (14 + hash(i, 2) * 9) * f.k, (hash(i, 3) - 0.5) * 9, T('#5cac44', f.air, 0.08), T('#8c7454', f.air, 0.1)));
      thicket({ ...f, w: f.w * 0.36 }, '#4c9c48', 19, 11, 3, 0.05); thicket(f, '#5ca44c', 5, 9, 6, 0.04); rocks(f, f.w * 0.36, 9, 6, '#5c5858');
    },
    near: (f) => rapids(f),
    under: (u) => {
      backhills(u, 34, 0.05, 7, 0.5); farRocks(u, '#5c6460'); paintFloor(u);
      rapids(u);
      boulder(u, u.w * 0.27, 10 * u.k, '#7c7678', '#5c8c44'); log(u, u.w * 0.42, 34 * u.k + 6, 4 * u.k + 1, 0.12); meadow(u, 'grass', 7, 17, ['#6ca444', '#84a848'], 2); frame(u, 'grass', 34, '#345c34');
    },
    life: [fly(BIRD, CB, 0.24, 15, 6), fly(MACAW, CM, 0.36, 14, 2), drift(LEAF, { r: '#5c9c48', R: '#98c860' }, 0.12, 33, 3), shoal(FLASH, { w: '#d8d8b8', o: '#f08840' }, 0.42, 9, 9)],
  },
  'reef-lagoon': {
    water: ['#d0fff4', '#6ce4dc', '#2cacc4'], floor: '#fcecc4', ground: 'sand', stand: 'boat', shallow: 0.9, swell: 0.7, rays: 1.4, motes: '#ffffff',
    far: (f) => {
      const s = T('#f8e4b4', f.air, 0.05); for (let x = 0; x < f.w; x++) { const h = 3 + noise(x * 0.04, 2) * 3; for (let j = 0; j < h; j++) f.p.dot(x, f.y - h + j, s[j < 1 ? 5 : 3]); } thicket({ ...f, y: f.y - 3 }, '#5cb460', 8, 9, 3, 0.1); span(f, 6, 15, (x, i) => { if (hash(i, 9) > 0.3) palm(f.p, x, f.y - 3, (17 + hash(i, 2) * 15) * f.k, (hash(i, 3) - 0.5) * 14, T('#50b04c', f.air, 0.06), T('#a47c54', f.air, 0.08)); });
      for (let i = 0; i < 4; i++) { const x = Math.round(f.w * (0.45 + i * 0.14)), y = f.y - 7, w = T('#c0946c'); f.p.rect(x, y - 7, 14, 7, w[3]); f.p.rect(x + 11, y - 7, 3, 7, w[2]); f.p.rect(x + 4, y - 6, 4, 6, w[1]); for (let j = 0; j < 9; j++) f.p.rect(x - 3 + j * 1.1, y - 7 - j, 20 - j * 2.2, 1, T('#d8b468')[j % 2 ? 3 : 4]); f.p.rect(x - 2, y, 32, 1, w[4]); for (const a of [0, 6, 12]) f.p.rect(x + a, y + 1, 1, 6, w[2]); if (f.night) f.lit.rect(x + 4, y - 6, 4, 4, C(LIT)); } // huts over the water
    },
    under: (u) => {
      backhills(u, 11, 0.03, 3, 0.55); back(u, 0.6, (p) => { for (let i = 0; i < 4; i++) coral(u, (0.24 + i * 0.22) * u.w, (['brain', 'table', 'knobs', 'horn'] as const)[i], 17 * u.k, '#e8a0a8', p); }); paintFloor(u);
      boulder(u, u.w * 0.78, 12 * u.k, '#c8a89c'); coral(u, u.w * 0.75, 'brain', 15 * u.k + 2, '#e8b848'); coral(u, u.w * 0.84, 'horn', 20 * u.k + 2, '#f08cb0'); coral(u, u.w * 0.89, 'tubes', 14 * u.k + 2, '#9c7ce0'); coral(u, u.w * 0.24, 'brain', 9 * u.k + 2, '#58c8a8');
      for (let i = 0; i < 9; i++) { const x = u.w * (0.36 + i * 0.038 + hash(i, 3) * 0.02), y = u.floor(x) + 7 * u.k + hash(i, 5) * 11, H = (8 + hash(i, 4) * 10) * u.k; for (let j = 0; j < H; j++) u.p.dot(x + Math.sin(j * 0.3 + i) * 1.2, y - j, C(j % 3 ? '#e8dcb0' : '#8c7c58')); u.p.rect(x + Math.sin(H * 0.3 + i) * 1.2 + 1, y - H, 2, 2, C('#d8c890')); } // garden eels
      const x = u.w * 0.62, y = u.floor(x) + 15 * u.k; stamp(u.p, '..o.../..o.../oooOoo/.oOOo./.o..oo/oo....', { o: '#e05848', O: '#f89878' }, x, y); stamp(u.p, '.bBb.bBb./bBPBbBPBb/ppPPPPPpp/.ppppppp.', { b: '#c8b8a8', B: '#f0e4d8', p: '#8858b8', P: '#48c8d8' }, u.w * 0.5, u.floor(u.w * 0.5) + 21 * u.k); litter(u, [0, 1, 1, 0], 14, 4); meadow(u, 'grass', 5, 11, ['#6cc478'], 3, 0.05, 0.4); frame(u, 'feather', 22, '#3c9c94');
    },
    life: [fly(GULL, CGULL, 0.28, 12, 2), drift(TURTLE, CT, 0.3, 7), shoal(BLUE, { b: '#58c8e8', y: '#f8f0a0' }, 0.5, -9, 12), shoal(FLASH, { w: '#f8f8f0', o: '#c8e8f0' }, 0.3, 14, 10)],
  },
  'reef-wall': {
    water: ['#74e4f8', '#1c80d0', '#082870'], floor: '#0c3480', ground: 'none', stand: 'boat', swell: 2, rays: 1.4, motes: '#e0f8ff',
    far: (f) => { const s = T('#f8e4b4', f.air, 0.08); f.p.blob(f.w * 0.4, f.y, 34, 3, s, { floor: f.y, rough: 0.1 }); for (let i = 0; i < 3; i++) palm(f.p, f.w * 0.36 + i * 9, f.y - 2, (15 + i * 5) * f.k, i * 4 - 4, T('#50b04c', f.air, 0.12), T('#a47c54', f.air, 0.12)); stamp(f.p, SHIP[0], { r: '#e8c040', w: '#f8f8f4', k: '#38445c', o: '#e86c3c' }, f.w * 0.76, f.y - 7); f.p.rect(f.w * 0.76 + 6, f.y - 14, 5, 3, C('#e04838')); },
    under: (u) => {
      const K: CoralKind[] = ['fan', 'horn', 'brain', 'tubes', 'knobs', 'table'], H = ['#f07c98', '#f4a848', '#b878dc', '#f0dc68', '#58c8a8', '#f0685c', '#78a8f0'], wide = Math.min(u.w * 0.3, u.h * 0.34), edge = (y: number) => Math.min(u.w, ...REEFWALL.map(([a, b, rx, ry]) => { const v = Math.abs((y - u.h * (1 - b)) / (ry * u.h)); return v < 1 ? u.w + (a - rx * (1 - v ** 2.5) ** 0.4) * wide : u.w; }));
      back(u, 0.72, (p) => { mass(p, REEFWALL, u.w - wide * 0.2, u.h * 1.04, wide * 1.15, u.h * 1.1, ['#2c5ca0'], { foot: () => u.h + 9 }); });
      mass(u.p, REEFWALL, u.w, u.h, wide, u.h, ['#7c7494', '#887c98', '#706c90'], { sea: u.look.water[2], fade: 0.72, foot: () => u.h + 9 });
      for (let i = 0; i < 17; i++) { const y = ((i + 0.6) / 17) * u.h, x = edge(y) + 2 + hash(i, 3) * 26 * u.k, s = (10 + hash(i, 4) * 11) * u.k + 3; coral(u, x, K[(i * 5) % 6], s, mix(H[(i * 3) % 7], u.look.water[1], Math.min(0.6, (y / u.h) * 0.62)), u.p, y); }
      for (let i = 0; i < 5; i++) plant(u, 'arms', edge(u.h * (0.2 + i * 0.15)) + 9 + hash(i, 6) * 15, 8 * u.k + 2, ['#b8e088', '#f0b8d8'][i % 2], 0, u.plants, u.h * (0.2 + i * 0.15));
    },
    life: [fly(GULL, CGULL, 0.24, 13, 1), shoal(BLUE, { b: '#3870f0', y: '#f8e040' }, 0.2, -11, 16), shoal(FLASH, { w: '#a8c8e8', o: '#f0f8fc' }, 0.52, 15, 20), drift(TURTLE, CT, 0.36, 7), drift(JELLY, { p: '#a8b8f8', P: '#e0e8fc' }, 0.75, 3)],
  },
  'far-asia': {
    water: ['#bcd090', '#7c9c68', '#345040'], floor: '#806844', ground: 'mud', stand: 'boat', swell: 0.5, rays: 0.8, motes: '#f4f4b8', lily: [0.38, 0.45, 0.58, 0.65, 0.73, 0.82, 0.9, 0.96], petal: '#f880a8', air: 'petals', fireflies: true,
    far: (f) => {
      for (const [n, c, fog, h, s] of [[7, '#8ca8b4', 0.5, 62, 3], [6, '#6c9c88', 0.28, 46, 8]] as const) for (let i = 0; i < n; i++) { const x = ((i + hash(i, s)) / n) * f.w, H = h * (0.55 + hash(i, s + 1) * 0.5) * f.k, w = (11 + hash(i, s + 2) * 9) * f.k, t = T(c, f.air, fog), g = T('#5c9c5c', f.air, fog); for (let j = 0; j < H; j++) { const k = j / H, ww = w * Math.min(1, 0.35 + Math.sqrt(k) * 0.75) + noise(j * 0.2, i + s) * 4; for (let q = -ww; q <= ww; q++) f.p.dot(x + q, f.y - H + j, (noise(q * 0.4 + i, j >> 3) > 0.55 || k < 0.14 ? g : t)[q > ww * 0.3 ? 2 : q < -ww * 0.5 ? 4 : 3]); } } // limestone towers
      thicket(f, '#5c9c50', 12, 11, 4, 0.12); const x = Math.round(f.w * 0.6), r = T('#c8503c', f.air, 0.03), w = T('#e8c890', f.air, 0.03); // a pagoda
      let y = f.y - 2; for (let i = 0; i < 4; i++) { const hw = 9 - i * 1.7; f.p.rect(x - hw, y - 7, hw * 2, 7, w[3]); f.p.rect(x + hw * 0.4, y - 7, hw * 0.6, 7, w[2]); (f.night ? f.lit : f.p).rect(x - 2, y - 5, 3, 4, C(f.night ? LIT : '#7c3c30')); y -= 7; for (let j = 0; j < 4; j++) { const q = hw + 5 - j * 1.8; f.p.rect(x - q, y - j, q * 2, 1, r[j === 3 ? 5 : j ? 3 : 2]); } f.p.dot(x - hw - 6, y - 1, r[4]); f.p.dot(x + hw + 5, y - 1, r[4]); y -= 4; } f.p.limb(x, y, x, y - 7, 2, 1, T('#f0c848'));
      span(f, 9, 22, (X, i) => palm(f.p, X, f.y, (15 + hash(i, 2) * 9) * f.k, (hash(i, 3) - 0.5) * 9, T('#5cac4c', f.air, 0.06), T('#94744c', f.air, 0.08))); for (let i = 0; i < 3; i++) for (let q = 0; q < f.w * 0.28; q++) f.p.dot(f.w * 0.76 + q, f.y - 3 - i * 4 - noise(q * 0.06, i) * 2, C(q % 3 ? '#a8d058' : '#78ac48')); // rice terraces
    },
    near: (f) => { for (const [x, h] of [[0.52, 15], [0.62, 21], [0.87, 25], [0.93, 17]] as const) { const X = x * f.w, y = f.y - h * f.k; f.p.limb(X, f.y + 1, X, y, 1, 1, T('#5c9444')); if (h > 16) { stamp(f.p, '...p.../.p.P.p./.pPPPp./pPPwPPp/.pPPPp./..yyy..', { p: '#e8588c', P: '#fc98b8', w: '#fce4ec', y: '#e8c850' }, X - 3, y - 5); } else { f.p.rect(X - 7, y, 15, 2, C('#4c9c4c')); f.p.rect(X - 6, y - 1, 13, 1, C('#8ccc64')); } } },
    under: (u) => {
      backhills(u, 26, 0.03, 8, 0.5); backweeds(u, 'broad', 14, 74, '#5c8c50', 6, 0.5); paintFloor(u); for (const x of [0.38, 0.45, 0.52, 0.58, 0.62, 0.65, 0.73, 0.82, 0.87, 0.9, 0.93, 0.96]) plant(u, 'stem', x * u.w, u.floor(x * u.w), '#74a048');
      const x = u.w * 0.76, y = u.floor(x) + 4, t = T('#9c9c8c'), k = u.k; u.p.rect(x - 9 * k, y - 5 * k, 19 * k, 5 * k + 1, t[2]); u.p.rect(x - 4 * k, y - 17 * k, 9 * k, 13 * k, t[3]); u.p.rect(x - 9 * k, y - 29 * k, 19 * k, 12 * k, t[3]); u.p.rect(x - 5 * k, y - 26 * k, 11 * k, 7 * k, t[1]); u.p.rect(x - 9 * k, y - 29 * k, 19 * k, 2, t[5]); for (let j = 0; j < 8 * k; j++) u.p.rect(x - 14 * k + j * 1.5, y - 29 * k - j, 29 * k - j * 3, 1, t[j < 2 ? 2 : 4]); for (let i = 0; i < 15; i++) u.p.dot(x - 11 * k + i * 1.6 * k, y - 30 * k - hash(i) * 5, C('#7ca04c')); // a stone lantern, sunk long ago
      meadow(u, 'broad', 8, 56, ['#64a04c', '#88ac44'], 3, 0.1, 0.98); meadow(u, 'grass', 13, 26, ['#80b44c', '#64a454'], 7); litter(u, [3, 1], 6, 7); frame(u, 'broad', 56, '#38602c');
    },
    life: [float(SAMPAN, CSAMPAN, 0, 3), fly(GULL, { w: '#fcfcfc', g: '#e0e8ec', y: '#383848' }, 0.36, 9, 4), shoal(FLASH, { w: '#f8f0e8', o: '#f07038' }, 0.4, 6, 7), fly(DRAGON, { ...CDRAGON, b: '#e04848' }, 0.88, -13, 1)],
  },
  'far-gorge': {
    water: ['#c0e8e8', '#5c9cac', '#24566c'], floor: '#94908c', ground: 'stones', lay: 1, stand: 'bank', earth: ['#a4a064', '#8c8078'], shallow: 0.86, swell: 2.6, rays: 1, motes: '#f4ffff', foam: [0.44, 0.6, 0.78, 0.94], flow: 1.2,
    far: (f) => {
      peaks(f, '#7c90bc', 88, 74, 4, 0.36, 0.75); peaks(f, '#64789c', 58, 49, 9, 0.18, 0.5); const w = (x: number) => Math.max(0, 57 - Math.max(0, x - f.w * 0.12) * 0.95) + Math.max(0, 50 - Math.max(0, f.w * 0.9 - x) * 0.9) + 5 + noise(x * 0.09, 4) * 8; bluff(f, '#8c847c', w, 5, '#949c58', 0.07);
      span(f, 3, 12, (x, i) => { if (hash(i, 7) > 0.4) pine(f.p, x, f.y - 1, (11 + hash(i, 5) * 9) * f.k, T('#40705c', f.air, 0.06)); });
      const x0 = f.w * 0.25, x1 = f.w * 0.83, y0 = f.y - 37 * f.k; for (let i = 0; i <= 90; i++) { const k = i / 90, x = x0 + (x1 - x0) * k, sag = 4 * k * (1 - k) * 15 * f.k; f.p.rect(x, y0 + sag, 1, 2, C('#6c5440')); f.p.dot(x, y0 + sag - 7, C('#4c3c34')); if (i % 5 === 0) f.p.rect(x, y0 + sag - 7, 1, 7, C('#5c4838')); if (i % 5 > 0 && i % 5 < 4) f.p.rect(x, y0 + sag - 6, 1, 3, C(['#3878d8', '#f8f8f8', '#e04838', '#48a858', '#f8c838'][Math.floor(i / 5) % 5])); } // a rope bridge with flags
    },
    near: (f) => gorge(f),
    under: (u) => {
      backhills(u, 38, 0.06, 7, 0.5); farRocks(u, '#748894'); paintFloor(u);
      gorge(u); boulder(u, u.w * 0.28, 11 * u.k, '#a09894'); meadow(u, 'grass', 5, 12, ['#74a05c'], 4, 0.15, 0.9); frame(u, 'grass', 22, '#30605c');
    },
    life: [fly(EAGLE, CEAGLE, 0.22, 7, 1), drift(LEAF, { r: '#a8a048', R: '#d8cc70' }, 0.14, 33, 2), shoal(FRY, SILVER, 0.5, 10, 8)],
  },
  'far-billabong': {
    water: ['#d8c084', '#98845c', '#4c4030'], floor: '#b06c40', ground: 'mud', stand: 'bank', earth: ['#c8a848', '#c0603c'], swell: 0.5, rays: 0.8, motes: '#fce8b0', fireflies: true,
    far: (f) => {
      bluff(f, '#d87850', (x) => { const k = (x - f.w * 0.5) / (f.w * 0.17); return Math.abs(k) < 1.5 ? 23 * Math.min(1, (1.5 - Math.abs(k)) * 2.4) + noise(x * 0.1, 2) * 2 : 0; }, 3, '', 0.3); hills(f, '#d89458', 8, 5, 0.03, 4, 0.16); for (let i = 0; i < 60; i++) f.p.blob(hash(i, 3) * f.w, f.y - hash(i, 4) * 8, 2.5, 1.6, T(i % 3 ? '#a8a45c' : '#c8b45c', f.air, 0.12), { rough: 0.3, tex: 0.3 });
      stamp(f.p, ROO, CROO, f.w * 0.44, f.y - 12); stamp(f.p, ROO, CROO, f.w * 0.49, f.y - 11, true); const g = T('#8ca468', f.air, 0.06), w = T('#ece4d4', f.air, 0.05);
      for (const [x, h, l] of [[0.34, 31, 3], [0.66, 44, -5], [0.79, 36, 6], [0.96, 49, -4]] as const) { const X = x * f.w, y = f.y - h * f.k; f.p.limb(X, f.y, X + l, y + 9, 5, 3, w, l); f.p.limb(X + l * 0.7, y + 15 * f.k, X + l + 11 * f.k, y + 5, 2, 1, w); f.p.limb(X + l * 0.6, y + 19 * f.k, X + l - 11 * f.k, y + 8, 2, 1, w); for (const [a, b, r] of [[0, 0, 11], [11, 5, 8], [-11, 8, 8]]) f.p.blob(X + l + a * f.k, y + b * f.k, r * f.k, r * 0.52 * f.k, g, { rough: 0.35, tex: 0.5, seed: x * 70 + a }); }
    },
    near: (f) => { fallen(f, f.w * 0.46, f.y, '#dcd0bc'); for (const [x, y, r] of [[0.9, 0.36, 13], [0.8, 0.31, 9], [0.99, 0.42, 14]]) f.p.blob(x * f.w, f.y - y * f.rise, r, r * 0.5, T('#84a064'), { rough: 0.35, tex: 0.5 }); },
    under: (u) => {
      backhills(u, 24, 0.03, 6, 0.55); back(u, 0.6, (p) => { deadTree(p, 'crown', u.w * 0.36, u.bed + 4, 66 * u.k, T('#5c4838')); deadTree(p, 'crown', u.w * 0.76, u.bed + 4, 48 * u.k, T('#5c4838'), true); }); paintFloor(u);
      fallen(u, u.w * 0.46, 0, '#b0987c'); log(u, u.w * 0.76, 52 * u.k + 8, 6 * u.k + 1, 0.05);
      boulder(u, u.w * 0.27, 7 * u.k, '#b07450'); litter(u, [3, 3, 1], 7, 3); for (let i = 0; i < 12; i++) { const x = hash(i, 8) * u.w; stamp(u.p, LEAF[i % 2], { r: '#94743c', R: '#c0a058' }, x, u.floor(x) + 2 + hash(i, 9) * (u.h - u.bed - 7)); } meadow(u, 'grass', 8, 22, ['#94a04c', '#74904c'], 9); meadow(u, 'feather', 3, 28, ['#849c48'], 6, 0.05, 0.4); frame(u, 'grass', 34, '#5c5428');
    },
    life: [fly(GULL, { w: '#ffffff', g: '#f0ece0', y: '#f8d848' }, 0.34, -11, 5), float(DUCK, { g: '#403438', k: '#101820', y: '#c84c40', b: '#4c4048', w: '#5c5058' }, 0, 4, 2), shoal(FRY, { s: '#94805c', S: '#e0d0a0' }, 0.4, 7, 8)],
  },
  'kelp-bay': {
    water: ['#b0e8e0', '#4ca4b8', '#185880'], floor: '#d8c494', ground: 'sand', stand: 'bank', earth: ['#ecdca8', '#d0b080'], swell: 2.8, rays: 0.9, clouds: 1.3, grey: 0.12, motes: '#f0fcf8',
    far: (f) => {
      hills(f, '#8ca8b0', 22, 9, 0.016, 3, 0.5); bluff(f, '#d0ac78', (x) => 9 + noise(x * 0.035, 6) * 13 + (x > f.w * 0.74 ? 13 : 0), 4, '#8ca45c', 0.12); const s = T('#f0dcac', f.air, 0.04); for (let x = 0; x < f.w; x++) { const h = 3 + noise(x * 0.05, 9) * 3; for (let j = 0; j < h; j++) f.p.dot(x, f.y - h + j, s[j < 1 ? 5 : hash(x, j) > 0.8 ? 2 : 3]); }
      span(f, 2, 27, (x, i) => { if (hash(i, 3) > 0.35) { const h = (15 + hash(i, 4) * 9) * f.k, y = f.y - 13 * f.k; f.p.limb(x, y, x + 5, y - h, 3, 2, T('#7c6454', f.air, 0.08)); for (const [a, b, r] of [[4, 0, 10], [12, 4, 7], [-3, 5, 7]]) f.p.blob(x + a * f.k, y - h + b, r * f.k, r * 0.42 * f.k, T('#3c6c54', f.air, 0.08), { rough: 0.25, tex: 0.4, seed: i + a }); } }); // cypresses bent by the wind
      const x = Math.round(f.w * 0.46); f.p.rect(x, f.y - 11, 11, 6, C('#f0f0e8')); for (let j = 0; j < 4; j++) f.p.rect(x - 1 + j, f.y - 12 - j, 13 - j * 2, 1, C(j % 2 ? '#e05848' : '#f8f0e0')); for (const a of [1, 9]) f.p.rect(x + a, f.y - 5, 1, 4, C('#a89880')); // a lifeguard hut
    },
    under: (u) => {
      backhills(u, 16, 0.03, 5, 0.5); paintFloor(u); boulder(u, u.w * 0.9, 13 * u.k, '#8c8c88', '#8c5c74'); boulder(u, u.w * 0.81, 7 * u.k, '#989890'); plant(u, 'kelp', u.w * 0.93, 78 * u.k, '#a8a430'); plant(u, 'kelp', u.w * 0.87, 52 * u.k, '#98983c');
      for (let i = 0; i < 9; i++) { const x = u.w * (0.18 + hash(i, 2) * 0.66), y = u.floor(x) + 6 + hash(i, 3) * (u.h - u.bed - 14); i % 2 ? stamp(u.p, '.www./wwgww/wgwgw/wwgww/.www.', { w: '#c8b8c8', g: '#8c7894' }, x, y) : stamp(u.p, '..o../ooOoo/.oOo./.o.o.', { o: '#d87048', O: '#f8a878' }, x, y); }
      for (const x of [0.33, 0.52, 0.66]) { const y = u.floor(x * u.w) + 5; u.p.limb(x * u.w, y, x * u.w + 2, y - 22 * u.k, 2, 1, T('#e89058')); for (let i = 0; i < 9; i++) { const Y = y - (6 + i * 1.8) * u.k, L = (7 - Math.abs(i - 4) * 1.1) * u.k; u.p.limb(x * u.w, Y, x * u.w - L, Y - 3, 1, 1, T('#f8b888')); u.p.limb(x * u.w + 1, Y, x * u.w + L, Y - 3, 1, 1, T('#e89058')); } } // sea pens
      litter(u, [1, 0, 1, 0], 15, 5); meadow(u, 'grass', 5, 12, ['#7ca05c'], 4); frame(u, 'grass', 22, '#3c6c64');
    },
    life: [fly(PELICAN, CPELICAN, 0.32, 10, 3), fly(GULL, CGULL, 0.2, -13, 2), drift(SEAL, CSEAL, 0.3, 14), shoal(FRY, SILVER, 0.3, 14, 15)],
  },
  'kelp-forest': {
    water: ['#b4d888', '#3c8c74', '#0c4038'], floor: '#908860', ground: 'stones', lay: 4, stand: 'boat', swell: 1.4, rays: 1.2, clouds: 1.4, grey: 0.2, motes: '#f0f8c8',
    far: (f) => { hills(f, '#7c9ca4', 24, 12, 0.017, 5, 0.52); bluff(f, '#8c9090', (x) => 8 + noise(x * 0.05, 6) * 13, 3, '#6c9868', 0.24); span(f, 4, 15, (x, i) => { if (hash(i, 6) > 0.3) pine(f.p, x, f.y - 11 * f.k, (9 + hash(i) * 7) * f.k, T('#3c6c5c', f.air, 0.24)); }); rocks(f, f.w * 0.7, 3, 6, '#70747c'); f.mark.surge = [f.w * 0.73, f.y]; },
    near: (f) => { const t = T('#a89c34'); for (let i = 0; i < 46; i++) { const x = f.w * (0.4 + hash(i, 2) * 0.62); f.p.limb(x, f.y, x + 6 + hash(i, 3) * 9, f.y - 1 - hash(i, 4) * 3, 2, 1, i % 2 ? t : T('#c8b848')); if (i % 5 === 0) f.p.rect(x, f.y - 2, 2, 2, C('#e8dc78')); } },
    under: (u) => {
      backhills(u, 30, 0.045, 5, 0.45); back(u, 0.62, (p) => { for (let i = 0; i < 14; i++) { const x = ((i + hash(i, 4)) / 14) * u.w; WEED.kelp(p, x, u.bed + 4, u.bed + 4, T('#7c9440'), i, i); } }); back(u, 0.36, (p) => { for (let i = 0; i < 8; i++) { const x = ((i + hash(i, 14)) / 8) * u.w; WEED.kelp(p, x, u.bed + 4, u.bed + 4, T('#8c9c3c'), i * 2, i + 30); } }); paintFloor(u);
      boulder(u, u.w * 0.87, 17 * u.k, '#7c7c80', '#a8646c'); boulder(u, u.w * 0.59, 10 * u.k, '#8c8880', '#8c5c74'); boulder(u, u.w * 0.24, 12 * u.k, '#84848c', '#a8646c');
      for (const [x, c, h] of [[0.4, '#b8b438', 0.66], [0.55, '#c8c43c', 1], [0.63, '#a8a430', 1], [0.74, '#b8b838', 1], [0.83, '#98983c', 1], [0.92, '#b0a834', 1], [0.99, '#8c9438', 1]] as const) plant(u, 'kelp', x * u.w, u.floor(Math.min(u.w - 1, x * u.w)) * h - (h === 1 ? 2 : 0), c);
      for (let i = 0; i < 9; i++) { const x = hash(i, 5) * u.w; stamp(u.p, '.k.k.k./kkpkpkk/.kpPpk./kkpkpkk/.k.k.k.', { k: '#3c2450', p: '#6c4080', P: '#a870b8' }, x, u.floor(x) + 3 + hash(i, 6) * (u.h - u.bed - 12)); } plant(u, 'arms', u.w * 0.47, 11 * u.k + 2, '#8cdc98', 0, u.plants, u.floor(u.w * 0.47) + 8 * u.k); meadow(u, 'grass', 9, 17, ['#a85c64', '#c07868', '#7c9c4c'], 4); frame(u, 'kelp', 92, '#4c5c28');
    },
    life: [float(OTTER, COTTER, 0, 2), fly(GULL, CGULL, 0.3, -13, 2), shoal(FLASH, { w: '#f89030', o: '#fcc060' }, 0.55, 5, 5), shoal(FRY, SILVER, 0.24, 13, 16), drift(SEAL, CSEAL, 0.36, -13)],
  },
  'ice-shore': {
    water: ['#a8ecf4', '#3c9ccc', '#144884'], floor: '#6c7c8c', ground: 'stones', lay: 2, stand: 'bank', earth: ['#f0f8fc', '#5c6474'], swell: 2.2, rays: 0.9, motes: '#ffffff', foam: [0.9],
    far: (f) => {
      peaks(f, '#5c6c8c', 58, 57, 3, 0.24, 0.62); const s = T('#f0f8fc', f.air, 0.02); bluff(f, '#98cce8', (x) => (23 + noise(x * 0.06, 4) * 9) * Math.min(1, Math.max(0, (x - f.w * 0.52) / 10)), 3, '#e8f4fc', 0.04); // the front of a glacier
      const r = T('#64687c', f.air, 0.05); for (let x = 0; x < f.w * 0.56; x++) { const h = 6 + noise(x * 0.07, 5) * 6; for (let j = 0; j < h; j++) f.p.dot(x, f.y - h + j, j < 2 && noise(x * 0.2, 3) > 0.4 ? s[5] : r[noise(x * 0.4, j >> 1) > 0.55 ? 2 : 3]); }
      for (let i = 0; i < 15; i++) stamp(f.p, PENGUIN, CPENGUIN, f.w * (0.24 + (i / 15) * 0.31), f.y - 16 + hash(i, 4) * 8, hash(i, 2) > 0.5);
    },
    near: (f) => { rock(f.p, 'slab', f.w * 0.94, f.y + 2, 31, 11 * f.k + 2, '#64708c', { moss: '#e8f4fc' }); rock(f.p, 'round', f.w * 0.8, f.y + 2, 9, 6, '#748094'); stamp(f.p, PENGUIN, CPENGUIN, f.w * 0.9, f.y - 9 * f.k - 6); stamp(f.p, PENGUIN, CPENGUIN, f.w * 0.95, f.y - 9 * f.k - 7, true); },
    under: (u) => {
      backhills(u, 40, 0.05, 6, 0.5); farRocks(u, '#50688c'); paintFloor(u); form(u, 'nose', 0.79, 62, ['#64708c', '#5c6880', '#748094'], { sea: u.look.water[2], fade: 0.4 }); boulder(u, u.w * 0.42, 13 * u.k, '#64708c'); boulder(u, u.w * 0.26, 8 * u.k, '#748094');
      for (const [x, k, c, s] of [[0.35, 'tubes', '#f0d078', 17], [0.5, 'knobs', '#f08c70', 14], [0.57, 'fan', '#e878a8', 16], [0.18, 'tubes', '#c8a8e8', 13]] as const) coral(u, x * u.w, k, s * u.k + 2, c); for (let i = 0; i < 7; i++) { const x = hash(i, 5) * u.w * 0.7; stamp(u.p, '..o../ooOoo/.oOo./.o.o.', { o: '#c83c50', O: '#f07c88' }, x, u.floor(x) + 3 + hash(i, 6) * (u.h - u.bed - 12)); }
      plant(u, 'arms', u.w * 0.44, 13 * u.k + 2, '#f8d0b8', 0, u.plants, u.floor(u.w * 0.44) - 11 * u.k); plant(u, 'arms', u.w * 0.67, 10 * u.k + 2, '#c0e8f8', 0, u.plants, u.floor(u.w * 0.67) + 8 * u.k); litter(u, [2, 0, 2], 9, 3); frame(u, 'feather', 26, '#405c80');
    },
    life: [fly(GULL, { w: '#8c8c94', g: '#6c6c78', y: '#383840' }, 0.3, 11, 1), drift(DIVER_P, CDIVER_P, 0.26, 31, 3), shoal(['.o.', 'o.o'], { o: '#f08868' }, 0.5, 5, 18), drift(SEAL, CSEAL, 0.5, -12)],
  },
  'blue-line': {
    water: ['#64dcf4', '#1c84cc', '#0c3484'], floor: '#0c2c74', ground: 'none', stand: 'boat', swell: 2, rays: 1.4, clouds: 1.8, motes: '#e8fcff',
    far: (f) => { const t = T('#c89c3c', f.air, 0.1); for (let i = 0; i < 26; i++) f.p.blob(f.w * (0.34 + i * 0.026), f.y, 5, 1.4, t, { rough: 0.3, tex: 0.5, floor: f.y }); },
    near: (f) => { for (let i = 0; i < 70; i++) { const x = f.w * (0.46 + hash(i, 2) * 0.56); f.p.blob(x, f.y + 1 - hash(i, 3) * 2, 4, 2.2, T(i % 3 ? '#c89838' : '#e0b84c'), { rough: 0.35, tex: 0.5, seed: i, floor: f.y + 1 }); if (i % 4 === 0) f.p.rect(x, f.y - 3 - hash(i, 4) * 3, 1, 3, C('#a87c2c')); } const x = Math.round(f.w * 0.78), w = T('#b08858'); f.p.rect(x, f.y - 8, 15, 10, w[3]); f.p.rect(x, f.y - 8, 15, 1, w[5]); f.p.rect(x, f.y - 4, 15, 1, w[1]); f.p.rect(x + 7, f.y - 8, 1, 10, w[2]); stamp(f.p, GULL[0], CGULL, x + 3, f.y - 12); }, // a crate from some ship
    under: (u) => {
      back(u, 0.72, (p) => { for (let x = 0; x < u.w; x++) { const y = u.h * 0.86 - noise(x * 0.02, 5) * 20 * u.k; for (let j = Math.round(y); j < u.h; j++) p.dot(x, j, C('#0c2460')); } });
      const c = [T('#c8963c'), T('#a87828'), T('#e4bc54')]; back(u, 0.5, (p) => { for (let i = 0; i < 34; i++) { const x = u.w * (0.4 + hash(i, 12) * 0.62), L = (15 + hash(i, 13) * 26) * u.k; for (let j = 0; j < L; j += 3) p.blob(x + Math.sin(j * 0.2 + i) * 3, j, 3, 2.4, c[1], { rough: 0.4, tex: 0.5 }); } });
      for (let i = 0; i < 60; i++) { const x = u.w * (0.45 + hash(i, 2) * 0.58), L = (6 + hash(i, 3) ** 2 * 46) * u.k, t = c[i % 3]; for (let j = 0; j < L; j++) { const X = x + Math.sin(j * 0.16 + i) * 3; u.p.dot(X, j, t[2]); if (j % 4 === 0) { const s = j % 8 ? 1 : -1; for (let q = 1; q < 5; q++) u.p.dot(X + q * s, j - (q >> 1), t[q > 2 ? 4 : 3]); u.p.rect(X - s * 2, j, 2, 2, t[5]); } } } u.p.rect(u.w * 0.78, 0, 15, 5, T('#94704c')[2]);
    },
    life: [fly(FLYER, CFLYER, 0.93, 34, 3), fly(GULL, { w: '#e8ecf4', g: '#5c6884', y: '#f0b040' }, 0.3, 16, 2), drift(TURTLE, CT, 0.2, 5), shoal(FLASH, { w: '#e0c868', o: '#f8f0a8' }, 0.2, 5, 16), shoal(FRY, SILVER, 0.36, -13, 14)],
  },
  'blue-mount': {
    water: ['#5cc4f8', '#185cb8', '#081c5c'], floor: '#3c5c90', ground: 'mud', stand: 'boat', swell: 3.2, rays: 1.1, clouds: 1.2, motes: '#d0ecff',
    far: (f) => { // a volcano on the horizon: gentle at the foot, steep at the top, gullies down its sides, and woods where the ash has long cooled
      const t = T('#6c6c90', f.air, 0.3), g = T('#5c9c7c', f.air, 0.3), H = Math.round(44 * f.k), x = Math.round(f.w * 0.7), RIB = [-0.8, -0.5, -0.28, -0.02, 0.2, 0.46, 0.74];
      for (let j = 0; j < H; j++) { const k = j / H, w = 6 * f.k + 2 + j * 0.42 + k ** 2.6 * H * 0.95; for (let i = -Math.round(w); i <= w; i++) { const u = i / w + Math.sin(j * 0.21) * 0.03, near = RIB.reduce((a, b) => (Math.abs(b - u) < Math.abs(a - u) ? b : a)), rib = u - near; if (j < 3 && Math.abs(i) < 5 * f.k - j) continue; const wood = k > 0.72 + (noise(i * 0.24, 3) - 0.5) * 0.24, c = u > 0.08 ? (rib > 0.04 ? 1 : 2) : rib > 0.05 ? 2 : rib < -0.05 ? 4 : 3; f.p.dot(x + i, f.y - H + j, (wood ? g : t)[wood ? (u > 0.1 ? 2 : (i + j * 2) % 5 ? 3 : 4) : c]); } }
      for (const [dx, L] of [[-3, 9], [1, 15], [4, 7]]) for (let j = 2; j < L * f.k; j++) (f.night ? f.lit : f.p).dot(x + dx + Math.sin(j * 0.5) + dx * j * 0.03, f.y - H + j, C(j < 5 ? '#f8b050' : f.night ? '#f07038' : '#d08078')); f.mark.smoke = [x, f.y - H]; if (f.night) f.lit.rect(x - 3, f.y - H + 1, 7, 2, C('#f87038'));
    },
    under: (u) => {
      backhills(u, 70, 0.02, 6, 0.55); paintFloor(u); const crest = form(u, 'mount', 0.78, 118, ['#5c74a0', '#6880a8', '#506894'], { sea: u.look.water[2], fade: 0.5 }), top = (x: number) => Math.min(crest(x), u.floor(Math.round(x)));
      const K: CoralKind[] = ['fan', 'horn', 'fan', 'tubes', 'knobs'], H = ['#b87cc8', '#e88ca0', '#f0a868', '#8c9ce8']; for (let i = 0; i < 15; i++) { const x = u.w * (0.46 + (i / 15) * 0.54); coral(u, x, K[i % 5], (9 + hash(i, 3) * 13) * u.k + 3, mix(H[i % 4], u.look.water[1], 0.3), u.p, top(x) + 2 + (i % 3) * 13 * u.k); } boulder(u, u.w * 0.3, 11 * u.k, '#5078a0'); coral(u, u.w * 0.2, 'fan', 17 * u.k + 2, '#8c84c8'); litter(u, [2, 0], 7, 2); frame(u, 'feather', 26, '#28407c');
    },
    life: [float(SHIP, CSHIP, 0, 3), fly(GULL, CGULL, 0.3, 14, 1), drift(HAMMER, { k: '#24508c' }, 0.2, 9, 3), shoal(FLASH, { w: '#5c94d8', o: '#d8f0fc' }, 0.3, -15, 26)],
  },
  'deep-mid': {
    water: ['#3c9ce4', '#0c2c6c', '#010309'], floor: '#0c1838', ground: 'none', stand: 'boat', swell: 3, rays: 0.5, clouds: 1.4, grey: 0.12, motes: '#8ce8f0', dark: true,
    far: () => {},
    under: (u) => {
      for (const [x0, y0, n, c] of [[0.42, 0.5, 34, '#58d8f0'], [0.72, 0.66, 46, '#f078b0'], [0.9, 0.4, 28, '#a8f090']] as const) for (let i = 0; i < n; i++) { const x = x0 * u.w + i * 1.6 * u.k + Math.sin(i * 0.3) * 4, y = y0 * u.h + Math.sin(i * 0.17 + x0 * 9) * 11 * u.k; for (let j = 0; j < 3 + (i % 5 ? 0 : 7 * u.k); j++) u.p.dot(x + (j % 3) - 1, y + j, blend(C(c), C('#0c2c6c'), 0.35 + j * 0.05)); u.lit.dot(x, y, C(mix(c, '#ffffff', 0.4))); } // chains of glowing jelly, metres long
      for (let i = 0; i < 46; i++) { const x = hash(i, 5) * u.w, y = (0.34 + hash(i, 6) * 0.64) * u.h, c = C(['#58e8f0', '#70a8f8', '#a8f8c8', '#f088c0'][i % 4]); u.p.dot(x, y, c); if (i % 5 === 0) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) u.p.dot(x + a, y + b, blend(c, C('#0c2c6c'), 0.6)); }
    },
    life: [float(SHIP, CSHIP, 0, 3), fly(GULL, CGULL, 0.3, -14, 1), drift(SPERM, { k: '#1c4888', w: '#2c5c9c' }, 0.24, 7), drift(JELLY, { p: '#58d8f0', P: '#c0f8fc' }, 0.5, 3, 4), drift(JELLY, { p: '#e85878', P: '#f8b0c0' }, 0.7, -2, 2), shoal(['.c.', '.C.'], { c: '#4cc8f0', C: '#b8f8ff' }, 0.62, 6, 18)],
  },
  'deep-fall': {
    water: ['#3490d4', '#0c3068', '#030610'], floor: '#40465c', ground: 'mud', stand: 'boat', swell: 3.2, rays: 0.4, clouds: 1.3, grey: 0.12, motes: '#90d8e4', dark: true,
    far: () => {},
    under: (u) => {
      backhills(u, 34, 0.025, 7, 0.25); paintFloor(u); const t = T('#c8c4b0'), d = T('#6c7084'), k = u.k, x0 = u.w * 0.33, y = u.floor(x0) + 6 * k, L = u.w * 0.5; // the bones of a whale
      for (let i = 0; i < 9; i++) { const x = x0 + 38 * k + i * (L * 0.066), h = (37 - Math.abs(i - 3) * 4.4) * k; u.p.limb(x + 5, y, x + 9, y - h * 0.9, 2.4, 2, d, 7 * k); } for (let i = 0; i < 26; i++) { const x = x0 + 26 * k + i * (L / 23), Y = y - (31 - Math.max(0, i - 9) * 1.75) * k; u.p.blob(x, Y, 3.4 * k * (1 - i * 0.018), 3 * k * (1 - i * 0.02), t, { rough: 0.05, tex: 0.1 }); u.p.limb(x, Y, x + 1, Y - 6 * k * (1 - i * 0.03), 2, 1, t); }
      for (let i = 0; i < 9; i++) { const x = x0 + 36 * k + i * (L * 0.066), h = (39 - Math.abs(i - 3) * 4.4) * k; u.p.limb(x, y + 3, x + 4, y - h * 0.82, 3, 2.6, t, -9 * k); }
      u.p.blob(x0 + 9 * k, y - 13 * k, 21 * k, 13 * k, t, { rough: 0.08, tex: 0.12 }); u.p.limb(x0 - 5 * k, y - 9 * k, x0 - 37 * k, y + 1, 9 * k, 3, t, -4); u.p.limb(x0 + 1, y - 3 * k, x0 - 33 * k, y + 6 * k, 5 * k, 2, d, 5); u.p.blob(x0 + 14 * k, y - 12 * k, 4.4 * k, 3.6 * k, T('#283044'), { rough: 0, tex: 0 });
      for (let i = 0; i < 42; i++) { const x = x0 + hash(i, 3) * L, Y = y - hash(i, 4) * 26 * k; u.p.limb(x, Y, x + (hash(i, 5) - 0.5) * 3, Y - 3, 1, 1, T(i % 2 ? '#e8586c' : '#f0a0b0')); } for (let i = 0; i < 5; i++) { const x = u.w * (0.24 + hash(i, 6) * 0.6); stamp(u.p, '..o../ooOoo/.oOo./.o.o.', { o: '#b07878', O: '#d8a8a0' }, x, u.floor(x) + 14 * k + hash(i, 7) * 12); } // red worms that eat bone
      litter(u, [2, 0], 6, 2); frame(u, 'feather', 22, '#203048');
    },
    life: [float(SHIP, CSHIP, 0, -3), fly(GULL, CGULL, 0.3, 14, 1), drift(JELLY, { p: '#c878e8', P: '#f0c8fc' }, 0.4, 3, 2), shoal(['.c.', '.C.'], { c: '#4cc8f0', C: '#b8f8ff' }, 0.45, 5, 12), shoal(['pppppp./......p', '.pppppp/p......'], { p: '#c08c8c' }, 0.93, 2, 5)],
  },
};
