// The map you walk on: one small valley so far, with a farm pond and a river.
// Everything is in game pixels; x is the middle of a thing, y where it touches
// the ground. Water is a formula, so its edge can be as crooked as a real one.
export const MAP = { w: 800, h: 736 };
export type Dir = 'down' | 'up' | 'left' | 'right';
export interface Walk { x: number; y: number; dir: Dir }
/** Where a new player begins. */
export const START: Walk = { x: 152, y: 306, dir: 'down' };
/** The fishing spots that are on the map, and where you stand when you did not walk there. */
export const LANDING: Record<string, Walk> = { pond: { x: 178, y: 432, dir: 'right' }, creek: { x: 484, y: 470, dir: 'right' } };

/** Repeatable randomness, 0 to 1, the same in every browser: the trees must stand where you bump into them. */
export function rnd(i: number, j = 0): number {
  let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + 1013904223;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// ---- water ----
export const POND = { x: 252, y: 432, rx: 130, ry: 84 };
/** The middle of the river at a height on the map, and half its width. It flows down the map. */
export const riverX = (y: number): number => 600 + 44 * Math.sin(y / 112) + 14 * Math.sin(y / 47 + 1);
export const riverHalf = (y: number): number => 44 + 6 * Math.sin(y / 71 + 2) + 14 * Math.exp(-(((y - 540) / 60) ** 2));
export function pondDepth(x: number, y: number): number {
  const u = (x - POND.x) / POND.rx, v = (y - POND.y) / POND.ry, r = Math.hypot(u, v);
  if (r > 1.5) return -40;
  const a = Math.atan2(v, u);
  return (1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5 + 2.2) + 0.025 * Math.sin(a * 9) - r) * 92;
}
export const riverDepth = (x: number, y: number): number => riverHalf(y) + 2.2 * Math.sin(y * 0.13 + (x > riverX(y) ? 2 : 0)) + 1.2 * Math.sin(y * 0.31 + x * 0.02) - Math.abs(x - riverX(y));
/** Pixels from the shore: above 0 in the water, below 0 on land. */
export const depth = (x: number, y: number): number => Math.max(x < 440 ? pondDepth(x, y) : -40, riverDepth(x, y));
/** The fishing spot this water belongs to. */
export const waterOf = (x: number): string => (x < 440 ? 'pond' : 'creek');

// ---- what you can walk on over the water ----
export interface Deck { x: number; y: number; w: number; h: number; kind: 'dock' | 'bridge' }
export const DECKS: Deck[] = [{ kind: 'dock', x: 96, y: 422, w: 92, h: 18 }, { kind: 'bridge', x: 574, y: 260, w: 122, h: 24 }];

/** Footpaths, as lines from bend to bend. */
export const PATHS: [number, number][][] = [
  [[176, 240], [172, 284], [128, 318], [98, 372], [92, 431], [108, 431]],
  [[172, 284], [250, 290], [330, 278], [420, 262], [500, 268], [578, 272]],
  [[692, 272], [722, 300], [724, 370], [700, 440], [668, 510], [676, 590], [700, 640]],
  [[440, 264], [452, 330], [446, 410], [452, 470], [440, 540], [420, 596]],
  [[92, 431], [84, 492], [128, 546], [220, 566], [320, 570], [440, 548]],
];

// ---- things ----
export type Kind = 'oak' | 'birch' | 'pine' | 'bush' | 'rock' | 'reeds' | 'lily' | 'stump' | 'barn' | 'silo' | 'mill' | 'corn' | 'rail' | 'post' | 'sign' | 'tent' | 'fire' | 'boat' | 'cow' | 'hay' | 'flowers';
export interface Thing { kind: Kind; x: number; y: number; /** which of its looks */ v: number }
/** What a thing takes up on the ground: half its width, and how far back it goes. Nothing listed is walked through. */
export const FOOT: Partial<Record<Kind, [number, number]>> = { oak: [7, 7], birch: [5, 5], pine: [6, 6], bush: [9, 7], rock: [10, 8], stump: [7, 6], barn: [45, 34], silo: [12, 12], mill: [9, 8], corn: [70, 26], rail: [9, 3], post: [3, 10], sign: [6, 4], tent: [20, 14], fire: [8, 6], cow: [16, 7], hay: [11, 9] };

const near = (list: [number, number][][], x: number, y: number): number => {
  let best = 1e9;
  for (const l of list) for (let i = 1; i < l.length; i++) {
    const [ax, ay] = l[i - 1], [bx, by] = l[i], dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - ax - dx * k, y - ay - dy * k));
  }
  return best;
};
export const pathDistance = (x: number, y: number): number => near(PATHS, x, y);

/** Set by hand. */
const PLACED: [Kind, number, number, number?][] = [
  ['barn', 176, 238], ['silo', 240, 234], ['mill', 96, 232], ['hay', 116, 258], ['hay', 226, 262, 1],
  ['corn', 360, 151], ['corn', 360, 178, 1], ['corn', 360, 205], ['corn', 360, 232, 1],
  ['sign', 118, 408], ['sign', 470, 292, 1], ['boat', 162, 463], ['tent', 486, 606], ['fire', 452, 626], ['stump', 434, 640],
  ['cow', 486, 196], ['cow', 452, 168, 1], ['cow', 300, 322, 3],
  ['rock', 566, 398, 1], ['rock', 622, 372, 2], ['rock', 596, 346, 0], ['rock', 640, 338, 1], ['rock', 583, 372, 0], ['rock', 650, 214, 2], ['rock', 617, 196, 0], ['rock', 548, 452, 0], ['rock', 604, 610, 1], ['rock', 575, 640, 2], ['rock', 628, 118, 1],
  ['oak', 60, 330, 1], ['oak', 398, 372, 0], ['oak', 330, 632, 2], ['oak', 212, 624, 1], ['birch', 470, 404], ['birch', 470, 540, 1], ['oak', 752, 330, 2], ['birch', 742, 470], ['birch', 726, 500, 1], ['oak', 748, 590, 0], ['pine', 738, 220, 1], ['pine', 756, 246], ['bush', 60, 470], ['bush', 396, 548, 1], ['bush', 500, 236], ['bush', 712, 340, 1],
  ['flowers', 420, 320], ['flowers', 60, 400, 1], ['flowers', 300, 610, 2], ['flowers', 740, 420], ['flowers', 210, 316, 2], ['flowers', 520, 220, 1], ['flowers', 470, 370, 2],
];
/** Woods all round the edge, with a few trees straying inwards; reeds and lilies along the pond. */
function scatter(): Thing[] {
  const out: Thing[] = PLACED.map(([kind, x, y, v = 0]) => ({ kind, x, y, v })), { w, h } = MAP;
  for (let x = 286; x <= 436; x += 16) out.push({ kind: 'rail', x, y: 246, v: 0 });
  const free = (x: number, y: number, gap: number) => depth(x, y) < -gap && pathDistance(x, y) > gap && DECKS.every((d) => x < d.x - 14 || x > d.x + d.w + 14 || y < d.y - 8 || y > d.y + d.h + 40) && out.every((t) => Math.hypot(t.x - x, (t.y - y) * 1.3) > (FOOT[t.kind]?.[0] ?? 4) + 15);
  for (let j = 0; j * 21 < h + 60; j++) for (let i = 0; i * 25 < w + 40; i++) {
    const x = Math.round((i + (j % 2) * 0.5 + (rnd(i, j) - 0.5) * 0.4) * 25), y = Math.round((j + (rnd(i, j + 500) - 0.5) * 0.4) * 21) + 16;
    const edge = Math.min(x, w - x, (y - 34) * 0.9, h - y + 14), deep = edge + (rnd(i >> 1, j + 900) - 0.5) * 34;
    if (deep > 46 || !free(x, y, 20)) continue;
    const r = rnd(i, j + 1300);
    out.push({ kind: x > 660 || y < 90 ? (r < 0.72 ? 'pine' : 'oak') : r < 0.66 ? 'oak' : r < 0.86 ? 'pine' : 'birch', x, y, v: Math.floor(rnd(i, j + 1700) * 3) });
  }
  for (let i = 0; i < 74; i++) { // cattails grow where nobody walks; the dock and the open side stay clear
    const a = (i / 74) * 6.2832, k = 0.93 + rnd(i, 3) * 0.05, x = Math.round(POND.x + Math.cos(a) * POND.rx * k), y = Math.round(POND.y + Math.sin(a) * POND.ry * k), d = depth(x, y);
    if (d > 0 && d < 12 && (a < 1.15 || (a > 2.1 && a < 2.75) || (a > 3.7 && a < 4.5) || a > 5.6)) out.push({ kind: 'reeds', x, y: y + 3, v: i % 3 });
  }
  for (const [x, y, v] of [[306, 470, 0], [324, 478, 1], [316, 460, 2], [212, 488, 1], [226, 480, 0], [338, 404, 2], [350, 414, 0], [292, 372, 1], [340, 468, 2]]) out.push({ kind: 'lily', x, y, v });
  return out.sort((a, b) => a.y - b.y);
}
export const THINGS: Thing[] = scatter();

/** The name on the sign that slides in when you walk somewhere new. */
export const placeAt = (x: number, y: number): string => (x > 474 ? 'Rocky Creek' : y > 320 && x < 420 ? 'Farm Pond' : y < 300 && x < 460 ? "Joey's Farm" : '');
