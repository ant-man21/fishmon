// The walkable map in tiles of 16 pixels, drawn the way handheld games of
// generations 3 to 5 did it. So that everything belongs together, all of it
// follows the same rules: only colours from `P`, light from the upper left,
// flat steps of shade without speckles, one dark outline round whatever stands
// up, and a shadow of darker grass under it.
import { TILE, tile, under, type Board } from '../data/world.ts';
import type { Time } from '../data/tackle.ts';
import { HOUSES, PANES, house } from './houses.ts';
import { P, at, INKY, outline, tint, type Clime } from './tone.ts';
import { C, Pix, stamp, type Grade } from './pix.ts';
import { TREE, TREES, WIDE, WILD, snowed } from './wilds.ts';

/** The light of the hour, laid over the whole map alike. */
export const LIGHT: Record<Time, Grade> = { dawn: [1, 0.95, 0.92, 6, 2, 8], day: [1, 1, 1, 0, 0, 0], dusk: [0.96, 0.88, 0.85, 6, 2, 16], night: [0.42, 0.5, 0.74, 2, 8, 26] };

// ---- shapes made of tiles, with round corners ----
type Mask = (cx: number, cy: number) => boolean;
/** Marks the pixels of a shape. Corners that stick out are cut round by `r`, corners that go in are filled by `q`. */
function shape(cols: number, rows: number, m: Mask, r: number, q: number): Uint8Array {
  const W = cols * TILE, d = new Uint8Array(W * rows * TILE), on = Array.from({ length: rows }, (_, y) => Array.from({ length: cols }, (_c, x) => m(x, y))), get = (x: number, y: number) => on[y]?.[x] ?? m(x, y);
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) for (let c = 0; c < 4; c++) { // a quarter of a tile at a time
    const right = c & 1, low = c >> 1, h = get(cx + (right ? 1 : -1), cy), k = get(cx, cy + (low ? 1 : -1)), me = on[cy][cx];
    if (!me && !(h && k)) continue;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { // counted from the corner
      const a = i + 0.5, b = j + 0.5;
      if (me ? h || k || a >= r || b >= r || Math.hypot(r - a, r - b) <= r : a < q && b < q && Math.hypot(q - a, q - b) > q) d[(cy * 16 + (low ? 15 - j : j)) * W + cx * 16 + (right ? 15 - i : i)] = 1;
    }
  }
  return d;
}

// ---- things that stand up ----
/** A leafy crown in tiers like roof tiles, the lowest first: [bottom edge, half the width, height] of each. */
function crown(p: Pix, cx: number, tiers: [number, number, number][]): void {
  tiers.forEach(([yb, hw, th], n) => {
    for (let x = -hw; x <= hw; x++) {
      const u = x / (hw + 0.5), ph = (((x + (n % 2) * 4 + 400) % 8) + 8) % 8, bump = [0, 2, 3, 3, 3, 3, 2, 0][ph], bottom = yb - Math.round(u * u * 5) + bump - 3, top = yb - Math.round(th * Math.sqrt(1 - u * u));
      for (let y = top; y <= bottom; y++) {
        const e = bottom - y;
        let t = e < 1 ? 3 : e < 3 ? 2 : 1;
        if (e >= 3 && e < 6 && ph > 1 && ph < 5 && u < 0.5) t = 0; // each clump catches the light
        if (u > 0.55) t = Math.min(3, t + 1);
        p.dot(cx + x, y, at(P.leaf, t));
      }
    }
  });
}
const pics = new Map<string, Pix>();
function tree(): Pix {
  const p = new Pix(34, 46);
  for (let y = 36; y < 45; y++) for (let x = 0; x < 6; x++) p.dot(14 + x, y, at(P.wood, x < 1 ? 1 : x < 4 ? 2 : 3));
  p.rect(13, 43, 1, 2, at(P.wood, 2)); p.rect(20, 43, 1, 2, at(P.wood, 3)); p.rect(14, 38, 6, 2, at(P.wood, 3));
  crown(p, 17, [[39, 15, 16], [32, 14, 15], [25, 12, 14], [18, 9, 13]]);
  return outline(p, at(P.leaf, 4));
}
function bush(): Pix { const p = new Pix(18, 18); crown(p, 9, [[17, 7, 9], [12, 6, 9]]); return outline(p, at(P.leaf, 4)); }
const TALL = '.l...l../.lm.lm.l/llm.lmlm/lmmlmmmd/lmmmmmmd/dmmmmmd./.ddddd..';
function grass(): Pix { const p = new Pix(16, 18), c = { l: P.leaf[0], m: P.leaf[1], d: P.leaf[3] }; for (const [x, y] of [[0, 2], [8, 2], [0, 10], [8, 10]]) stamp(p, TALL, c, x, y); return p; }
/** Two frames of nodding flowers. */
function flowers(v: number): Pix {
  const p = new Pix(16, 16), red = v < 2, sway = v % 2, c = red ? { a: P.red[1], b: P.red[0], y: P.gold[1], g: P.grass[3] } : { a: P.pink[0], b: '#ffffff', y: P.gold[1], g: P.grass[3] }, m = '.ab./abya/.aa./.g../ggg.';
  for (const [x, y, s] of [[1, 1, 0], [10, 0, 1], [6, 6, 1], [1, 10, 1], [11, 10, 0]]) { stamp(p, '.gg./gggg', { g: P.grass[2] }, x, y + 4); stamp(p, m, c, x + (sway === s ? 0 : 1) * (y % 2 ? 1 : 0), y - (sway === s ? 0 : 1) + 1); }
  return p;
}
function corn(): Pix {
  const p = new Pix(18, 24);
  stamp(p, `
......ab......
.....abbc.....
.....ybbz.....
.....yybz.....
.....yyzz.....
.....yyzz.....
.ll..yyzz..ll.
labl.yyzz.labc
.lab.yyzz.abc.
..labbzzbabc..
ll.labbbbbc.ll
labl.abbb.labc
.labbabbbabbc.
..cabbbbbbbc..
...ccabbbcc...
.....cccc.....`, { y: P.gold[1], z: P.gold[2], l: P.leaf[0], a: P.leaf[1], b: P.leaf[1], c: P.leaf[2] }, 2, 6);
  return outline(p, at(P.leaf, 4));
}
function sign(): Pix {
  const p = new Pix(18, 18);
  p.rect(8, 11, 3, 6, at(P.wood, 2)); p.rect(10, 11, 1, 6, at(P.wood, 3));
  p.rect(2, 2, 14, 10, at(P.wood, 1)); p.rect(2, 2, 14, 1, at(P.wood, 0)); p.rect(2, 2, 1, 10, at(P.wood, 0)); p.rect(2, 11, 14, 1, at(P.wood, 2));
  for (const [y, w] of [[5, 9], [8, 6]]) p.rect(5, y, w, 1, at(P.wood, 3));
  return outline(p);
}
function fence(v: number): Pix { // 0 middle, 1 left end, 2 right end
  const p = new Pix(16, 18), a = v === 1 ? 7 : 0, b = v === 2 ? 9 : 16;
  for (const y of [7, 12]) { p.rect(a, y, b - a, 2, at(P.wall, 1)); p.rect(a, y + 2, b - a, 1, at(P.wall, 3)); p.rect(a, y - 1, b - a, 1, INKY); p.rect(a, y + 3, b - a, 1, INKY); }
  const post = new Pix(16, 18); post.rect(6, 3, 4, 14, at(P.wall, 1)); post.rect(6, 3, 1, 14, at(P.wall, 0)); post.rect(9, 3, 1, 14, at(P.wall, 2)); post.rect(6, 15, 4, 2, at(P.wall, 2)); post.rect(7, 2, 2, 1, at(P.wall, 0)); p.put(outline(post), 0, 0);
  return p;
}
function rock(): Pix {
  const p = new Pix(18, 18);
  stamp(p, `
.....aaaaa......
...aaabbbbbb....
..aabbbbbbbbcc..
.aabbbbbbbbbccc.
.abbbbbbbbbcccc.
abbbbbbbbbbccccd
abbbbbbbbbcccccd
abbbbbbbccccccdd
bbbbccccccccccdd
bccccccccccccddd
.ccccccccccdddd.
..ddddddddddddd.`, { a: P.stone[0], b: P.stone[1], c: P.stone[2], d: P.stone[3] }, 1, 3);
  return outline(p);
}
function lily(v: number): Pix {
  const p = new Pix(18, 16);
  stamp(p, `
...bbbbbb....
.bbaaaaaabb..
baaaaaaabb...
baaaaabb.....
baaaaaabbbbb.
bbaaaaaaaabb.
.cbbbbbbbbbc.
...ccccccc...`, { a: P.leaf[0], b: P.leaf[1], c: P.leaf[2] }, 3, 5);
  outline(p, at(P.water, 5));
  if (v) stamp(p, '..a../.aba./abbba/cbybc/.ccc.', { a: P.pink[0], b: P.pink[1], c: P.pink[2], y: P.gold[1] }, 9, 3);
  return p;
}
function reeds(): Pix {
  const p = new Pix(18, 30);
  stamp(p, `
...........w....
....w.....wv....
...wv.....wv....
...wv.....wv....
...wv.....wv....
...wv......b....
....b......b....
....b......b....
....b......b..a.
....b...a..b..a.
....b...a..b..a.
.a..b...a..b..a.
.a..b...a..b..a.
.a..b...a..b.ab.
.ab.b..ab..b.ab.
..b.b..ab..b.b..
..ab.b.b.a.bab..
...b.bab.ab.bb..
...ab.bbab.bb...
....bbbcbbbbc...
....cbccbcbc....`, { w: P.wood[1], v: P.wood[2], a: P.leaf[0], b: P.leaf[1], c: P.leaf[2] }, 1, 7);
  const s = p.d.slice(); // only the outside gets the outline, so the stalks stay apart
  outline(p, at(P.leaf, 4));
  for (let y = 0; y < p.h; y++) for (let x = 1; x < p.w - 1; x++) if (!s[y * p.w + x] && s[y * p.w + x - 1] && s[y * p.w + x + 1]) p.d[y * p.w + x] = at(P.leaf, 3);
  return p;
}
/** A tree that stood here before the water came: bare and silver, with a dark foot where it is wet. 0 is a tall one, 1 broke off long ago. */
function snag(v: number): Pix {
  const p = new Pix(34, v ? 32 : 46), t = P.wall.map(C), draw = (x0: number, y0: number, x1: number, y1: number, w0: number, w1: number) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), flat = Math.abs(x1 - x0) > Math.abs(y1 - y0);
    for (let i = 0; i <= n; i++) { const k = i / n, w = Math.round(w0 + (w1 - w0) * k), x = Math.round(x0 + (x1 - x0) * k), y = Math.round(y0 + (y1 - y0) * k); for (let j = 0; j < w; j++) p.dot(flat ? x : x + j, flat ? y + j : y, t[j === 0 ? 1 : j < w * 0.6 ? 2 : 3]); }
  };
  if (!v) {
    draw(14, 42, 15, 12, 7, 3); draw(15, 13, 12, 3, 3, 1); draw(17, 14, 20, 6, 2, 1); // the trunk, and where it forks
    draw(14, 26, 7, 20, 3, 2); draw(7, 20, 4, 12, 2, 1); draw(8, 20, 9, 14, 1, 1); // left arm
    draw(19, 22, 25, 17, 3, 2); draw(25, 17, 28, 10, 2, 1); draw(24, 18, 29, 17, 1, 1); // right arm, higher up
    for (const [x, y] of [[17, 31], [18, 32], [16, 37], [17, 20]]) p.dot(x, y, INKY);
    for (let y = 38; y < 43; y++) for (let x = 0; x < p.w; x++) if (p.at(x, y)) p.dot(x, y, at(P.wood, y > 40 ? 3 : 2));
  } else {
    draw(12, 28, 13, 12, 9, 7); draw(13, 12, 14, 7, 4, 1); draw(18, 12, 19, 9, 2, 1); // splintered at the top
    draw(20, 20, 26, 15, 3, 2); draw(26, 15, 28, 11, 2, 1);
    for (const [x, y] of [[16, 17], [16, 18], [17, 22], [14, 24]]) p.dot(x, y, INKY);
    for (let y = 24; y < 29; y++) for (let x = 0; x < p.w; x++) if (p.at(x, y)) p.dot(x, y, at(P.wood, y > 26 ? 3 : 2));
  }
  return outline(p);
}
function log(): Pix { // lying in the water, one end up, moss along its back
  const p = new Pix(52, 20);
  for (let x = 3; x < 49; x++) { const y = 9 - Math.round(((x - 3) / 46) ** 2 * 4), h = x > 43 ? 8 : 8 - Math.round((1 - (x - 3) / 46) * 2); for (let j = 0; j < h; j++) p.dot(x, y + j, at(P.wood, j === 0 ? 0 : j < h * 0.55 ? 1 : j < h - 1 ? 2 : 3)); }
  for (const [x, n] of [[8, 7], [22, 10], [36, 4]]) for (let i = 0; i < n; i++) { const y = 9 - Math.round(((x + i - 3) / 46) ** 2 * 4); p.rect(x + i, y - (i > 1 && i < n - 2 ? 1 : 0), 1, i % 3 ? 2 : 3, at(P.leaf, i % 4 === 1 ? 0 : 1)); }
  for (const [x, n] of [[14, 6], [27, 8], [38, 5]]) p.rect(x, 13 - Math.round(x / 14), n, 1, at(P.wood, 2)); // bark
  for (let y = 0; y < 10; y++) for (let x = 0; x < 7; x++) { const d = Math.hypot((x - 3) / 3.4, (y - 4.5) / 4.8); if (d <= 1) p.dot(44 + x, 4 + y, at(P.wood, d > 0.8 ? 2 : d > 0.52 ? 0 : d > 0.3 ? 1 : 0)); }
  for (let i = 0; i < 6; i++) { p.dot(16 - i, 6 - i, at(P.wood, 1)); p.dot(17 - i, 6 - i, at(P.wood, 2)); } // the stump of a branch
  return outline(p);
}
/** What is left of the bridge, and the posts that carry the pier, with a lantern on top. */
function post(v: number): Pix {
  const p = new Pix(18, v ? 34 : 22), h = p.h;
  if (!v) { for (let y = 6; y < h - 3; y++) for (let x = 5; x < 12; x++) if (y > 6 + [2, 0, 1, 4, 3, 5, 4][x - 5]) p.dot(x, y, at(P.wood, x < 7 ? 1 : x < 10 ? 2 : 3)); return outline(p); }
  p.rect(5, 12, 8, h - 15, at(P.wood, 2)); p.rect(5, 12, 2, h - 15, at(P.wood, 1)); p.rect(11, 12, 2, h - 15, at(P.wood, 3)); p.rect(4, 11, 10, 3, at(P.wood, 1)); p.rect(4, 11, 10, 1, at(P.wood, 0)); p.rect(5, 18, 8, 2, at(P.wall, 1)); p.rect(5, 20, 8, 1, at(P.wall, 3));
  p.rect(6, 5, 6, 6, C(v === 2 ? P.gold[0] : P.water[1])); p.rect(6, 5, 1, 6, at(P.wood, 3)); p.rect(11, 5, 1, 6, at(P.wood, 3)); p.rect(5, 3, 8, 2, at(P.stone, 3)); p.rect(7, 1, 4, 2, at(P.stone, 3)); p.rect(8, 6, 2, 4, C(v === 2 ? '#ffffff' : P.gold[1]));
  return outline(p);
}
/** Weeds that reach for the surface: four clumps that differ, each in two frames of swaying. */
function weed(v: number): Pix {
  const p = new Pix(18, 18), c = { a: P.leaf[1], b: P.leaf[2], c: P.leaf[3] }, s = v % 2, big = '..a...a../.ab..ab.a/.b.a.b.ab/ab.bab.b./.bab.bab./..bcbcb../..ccbcc../...ccc...', small = '.a...a./ab.a.ab/.bab.b./..bcb../..ccc..', tall = '...a...../a..b..a../ab.b.ab.a/.b.ab.b.b/.ab.b.bab/..b.bab../..babb.../..bcbb.../..ccbc.../...ccc...';
  const put = (m: string, x: number, y: number, k: number) => stamp(p, m, c, x + (s ? k : 0), y);
  if (v < 2) { put(big, 1, 1, 1); put(small, 10, 11, -1); } else if (v < 4) put(tall, 5, 5, 1); else if (v < 6) { put(small, 1, 10, 1); put(small, 9, 3, -1); } else put(big, 7, 7, -1);
  return p;
}
function barrier(): Pix { // boards across the road
  const p = new Pix(18, 20);
  for (const x of [3, 13]) { p.rect(x, 4, 2, 15, at(P.wood, 1)); p.rect(x + 1, 4, 1, 15, at(P.wood, 3)); }
  for (const y of [5, 11]) { p.rect(1, y, 16, 4, at(P.wall, 0)); for (let x = 0; x < 16; x++) for (let j = 0; j < 4; j++) if ((x + j + (y === 11 ? 4 : 0)) % 8 < 4) p.dot(1 + x, y + j, at(P.red, j === 3 ? 2 : 1)); }
  return outline(p);
}
function gate(): Pix { // a piece of the farm gate: bars and a brace between two white posts
  const p = new Pix(18, 20);
  for (const y of [6, 10, 14]) { p.rect(2, y, 14, 2, at(P.wood, 0)); p.rect(2, y + 1, 14, 1, at(P.wood, 1)); }
  for (let i = 0; i < 12; i++) { p.dot(3 + i, 15 - Math.round(i * 0.75), at(P.wood, 1)); p.dot(3 + i, 16 - Math.round(i * 0.75), at(P.wood, 2)); }
  for (const x of [1, 14]) { p.rect(x, 3, 3, 15, at(P.wall, 1)); p.rect(x, 3, 1, 15, at(P.wall, 0)); p.rect(x + 2, 3, 1, 15, at(P.wall, 2)); p.dot(x + 1, 2, at(P.wall, 0)); }
  return outline(p);
}
/** A rowing boat pulled up on the sand. */
function boat(): Pix {
  const p = new Pix(50, 36), oval = (cx: number, cy: number, rx: number, ry: number, c: (u: number, v: number) => number) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const u = x / (rx + 0.4), v = y / (ry + 0.4); if (Math.abs(u) ** 2.6 + v * v <= 1) p.dot(cx + x, cy + y, c(u, v)); } };
  oval(24, 20, 22, 12, (_u, v) => at(P.red, v < -0.2 ? 0 : v < 0.5 ? 1 : 2)); // the hull
  for (let x = 4; x < 45; x++) if (p.at(x, 28)) p.dot(x, 28, at(P.wall, 0));
  oval(24, 17, 20, 9, () => at(P.wall, 0)); oval(24, 17, 18, 7, (_u, v) => at(P.wood, v < -0.45 ? 3 : 2)); // the rim, and the inside in shade
  for (const x of [13, 24, 34]) { p.rect(x, 11, 5, 13, at(P.wood, 0)); p.rect(x + 4, 11, 1, 13, at(P.wood, 1)); p.rect(x - 1, 11, 1, 13, at(P.wood, 3)); p.rect(x + 5, 11, 1, 13, at(P.wood, 3)); }
  for (let i = 0; i < 34; i++) { const y = 13 + Math.round(i * 0.2); p.dot(9 + i, y, INKY); p.dot(9 + i, y + 1, at(P.wall, 1)); p.dot(9 + i, y + 2, at(P.wall, 2)); p.dot(9 + i, y + 3, INKY); } p.rect(39, 18, 7, 5, INKY); p.rect(40, 19, 6, 3, at(P.wall, 1)); // an oar
  return outline(p);
}
const MAKE: Record<string, (v: number) => Pix> = { T: tree, b: bush, '"': grass, '*': (v) => flowers(v), '+': (v) => flowers(2 + v), c: corn, S: sign, F: fence, o: rock, O: rock, l: lily, r: reeds, n: () => snag(0), m: () => snag(1), L: log, p: () => post(0), i: (v) => post(1 + v), g: weed, X: barrier, G: gate, U: boat, ...WILD };
for (const k of Object.keys(HOUSES)) MAKE[k] = (v) => house(k, v === 1);
/** How many tiles a thing covers, where it is not one. */
export const SPAN: Record<string, [number, number]> = { T: [2, 2], L: [3, 1], U: [3, 2], ...WIDE, ...Object.fromEntries(Object.keys(HOUSES).map((k) => [k, [6, 5]])) };
const cut = new Map<string, HTMLCanvasElement>();
/** What can be in more than one picture: how many there are. */
const FRAMES: Record<string, number> = { g: 8, '*': 2, '+': 2, J: 5, '&': 3, '4': 2, '9': 2, a: 2, N: 2, y: 2, u: 2, A: 4, '%': 2, T: 1, Y: 1 };
/** The trees of an area, by the letter: where they grow decides what T and Y are. */
export const treeOf = (b: Board, k: string): number => TREE[b.area.trees?.[k === 'Y' ? 1 : 0] ?? 'leafy'];
/** One picture, painted once. Trees that are not the leafy kind have numbers from 10 up. */
function pic(kind: string, v: number, clime?: Clime): Pix {
  const key = `${clime ?? ''}${kind}${v}`; let p = pics.get(key);
  if (!p) {
    const other = 'TY'.includes(kind) && v >= 10; p = other ? TREES[Math.floor(v / 10) - 1](v % 10) : (MAKE[kind] ?? tree)(v);
    if (clime === 'snow' && !other && ('bOoSFUEXP$!A'.includes(kind) || HOUSES[kind])) snowed(p, HOUSES[kind] ? 9 : 3);
    pics.set(key, tint(p, clime));
  }
  return p;
}
/** A thing on a tile, in the light of the hour and the colours of the climate. Its feet are at the bottom of the picture, one pixel below the tile. */
export function thing(kind: string, v: number, time: Time, clime?: Clime): HTMLCanvasElement {
  const id = `${time}${clime ?? ''}${kind}${v}`;
  let c = cut.get(id);
  if (!c) {
    if (cut.size > 160) cut.clear();
    cut.set(id, (c = pic(kind, v, clime).canvas(LIGHT[time])));
    if (v === 1 && PANES[kind]) { const q = c.getContext('2d')!; q.fillStyle = P.gold[1]; for (const [x, y, w, h] of PANES[kind]) q.fillRect(x, y, w, h); }
    if (kind === 'i' && v === 1) { const q = c.getContext('2d')!; q.fillStyle = P.gold[0]; q.fillRect(7, 5, 4, 6); }
    if (time === 'night' && kind === 'J') { const q = c.getContext('2d')!; q.fillStyle = P.gold[0]; q.fillRect(37, 33, 2, 6); q.fillRect(40, 33, 2, 6); }
    if (time === 'night' && kind === '&') { const q = c.getContext('2d')!; q.drawImage(pic(kind, v, clime).canvas(), 0, 0); } // fire keeps its own light
  }
  return c;
}

// ---- the ground ----
/** What was drawn on the ice by hand: 0 is plain, 1 to 4 a tone of ice, from 8 on one of snow, light to dark. */
function onIce({ snow, cracks, rink, tracks, glints }: NonNullable<Board['area']['ice']>, W: number, H: number): Uint8Array {
  const m = new Uint8Array(W * H), put = (x: number, y: number, v: number) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) m[y * W + x] = v; };
  const line = (q: [number, number][], f: (x: number, y: number, nx: number, ny: number, i: number) => void) => { let i = 0; q.slice(1).forEach(([x1, y1], j) => { const [x0, y0] = q[j], dx = (x1 - x0) * 16, dy = (y1 - y0) * 16, l = Math.hypot(dx, dy); for (let k = 0; k < l; k += 0.5) f(x0 * 16 + (dx * k) / l, y0 * 16 + (dy * k) / l, -dy / l, dx / l, i++); }); };
  const round = (q: [number, number][]): [number, number][] => { for (let n = 0; n < 3; n++) q = q.flatMap(([x, y], i) => { const b = q[i + 1]; return !b ? [[x, y]] : [...(i ? [] : [[x, y]]), [x * 0.75 + b[0] * 0.25, y * 0.75 + b[1] * 0.25], [x * 0.25 + b[0] * 0.75, y * 0.25 + b[1] * 0.75]] as [number, number][]; }); return q; };
  for (const [gx, gy] of glints) for (let i = 0; i < 7; i++) { put(gx * 16 - i, gy * 16 + i, 1); if (i < 5) put(gx * 16 - i + 1, gy * 16 + i, 1); }
  for (const q of cracks) line(q, (x, y) => { put(x, y + 1, 1); put(x, y, 3); });
  for (const q of tracks) line(round(q), (x, y, nx, ny, i) => { for (const s of [-3, 3]) put(x + nx * s, y + ny * s * 0.8, i % 14 < 11 ? 3 : 0); });
  const [cx, cy, rx, ry] = rink.map((v) => v * 16); // swept in rounds: a bank of snow about it, open towards the south, and the marks of skates
  for (let y = Math.floor(cy - ry - 8); y < cy + ry + 8; y++) for (let x = Math.floor(cx - rx - 8); x < cx + rx + 8; x++) { const u = (x - cx) / rx, v = (y - cy) / ry, d = Math.hypot(u, v), a = Math.atan2(v, u), w = Math.sin(a * 9) * 0.012 + Math.sin(a * 5 + 1) * 0.014; if (d < 1) put(x, y, d > 0.95 ? 3 : 0); else if (d < 1.13 + w && Math.abs(a - 1.57) > 0.34) put(x, y, d > 1.09 + w ? (v > 0 ? 10 : 8) : d < 1.035 ? (v < 0 ? 10 : 8) : 9); }
  for (const [ox, oy, a, b2, from, to] of [[-20, -6, 30, 17, 0.4, 5.2], [18, 4, 34, 20, 2.2, 7.4], [4, -12, 22, 12, 3.4, 6.4], [-6, 14, 40, 14, 0.2, 2.6]]) for (let k = from; k < to; k += 0.02) put(cx + ox + Math.cos(k) * a, cy + oy + Math.sin(k) * b2, 1);
  for (const [sx, sy, sw, sh] of snow) for (let y = Math.floor((sy - sh) * 16) - 3; y <= (sy + sh) * 16 + 3; y++) for (let x = Math.floor((sx - sw) * 16) - 3; x <= (sx + sw) * 16 + 3; x++) { const u = (x / 16 - sx) / sw, v = (y / 16 - sy) / sh, e = u * u + v * v + Math.sin(x * 0.21 + sy) * 0.07 + Math.sin(x * 0.09 + sx) * 0.09; if (e < 1) { const now = m[Math.max(0, y) * W + x]; if (now < 9 || e < 0.8) put(x, y, e > 0.8 && v > 0 ? 10 : e > 0.86 ? 10 : 9); } }
  return m;
}
/** ground with holes where the water shows, what lies deep in the water, and the foam along the shore in two frames */
export interface Land { ground: HTMLCanvasElement; deep: HTMLCanvasElement; foam: HTMLCanvasElement[] }
interface Raw { ground: Pix; deep: Pix; foam: Pix[] }
/** Another painter for the map can be tried out here from outside; the game itself never sets one. */
export const trial: { land?: (b: Board, time: Time) => Land; thing?: (kind: string, x: number, y: number, v: number, time: Time) => HTMLCanvasElement | null; still?: boolean; fish?: string } = {};
const raws = new Map<string, Raw>(), lands = new Map<string, Land>(), keyOf = (b: Board): string => `${b.area.id}${b.open}`;
let job: { key: string; run: Generator<void, Raw> } | null = null;

/** Flat stones that fit into each other, in a square that repeats. Each has a middle and a size, set by hand; the pattern is the joint (3), the lit edge (0), the face (1) and its shaded foot (2). */
function flags(size: number, stones: [number, number, number][]): Uint8Array {
  const id = new Uint8Array(size * size), near = (x: number, y: number) => stones.map(([a, b, r], i) => { const dx = Math.min(Math.abs(x - a), size - Math.abs(x - a)), dy = Math.min(Math.abs(y - b), size - Math.abs(y - b)); return [Math.hypot(dx, dy * 1.15) - r, i]; }).sort((p, q) => p[0] - q[0]);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const [p, q] = near(x, y); id[y * size + x] = q[0] - p[0] < 1.5 ? 0 : p[1] + 1; }
  const get = (x: number, y: number) => id[((y + size) % size) * size + ((x + size) % size)];
  return id.map((v, n) => { const x = n % size, y = Math.floor(n / size); return !v ? 3 : !get(x, y - 1) || !get(x - 1, y) ? 0 : !get(x, y + 1) || !get(x, y + 2) ? 2 : 1; });
}
const DAM = flags(32, [[7, 6, 5], [22, 4, 7], [14, 15, 3], [28, 14, 3], [5, 20, 6], [21, 22, 6], [12, 28, 2], [30, 26, 2]]), PIER = flags(32, [[9, 8, 8], [26, 5, 5], [24, 17, 5], [7, 23, 5], [17, 27, 3], [29, 28, 3], [15, 18, 1]]);
/** Where the brink of a cliff dips, and the light and dark ribs down its face, both by hand. */
const BRINK = [0, 0, 1, 1, 2, 2, 1, 0, 0, -1, -1, 0, 0, 1, 1, 1, 0, 0, 0, -1, -1, -2, -1, 0, 0, 1, 2, 2, 1, 1, 0, 0], FACE = '2132222112322221132222212223 122'.replace(' ', '2');
/** Joints in bare rock: where they start, how long they are, and after how many pixels they drop by one. */
const JOINTS: [number, number, number, number][] = [[4, 10, 22, 5], [34, 6, 15, 7], [47, 22, 14, 3], [12, 34, 26, 6], [40, 44, 18, 5], [2, 54, 13, 4]];
/** Pebbles on a bar of gravel: a few big ones with small ones beside them. */
const PEBBLES = `
................................
...aaaa.........................
..aabbbb.......aa...............
..abbbbc......abbc..............
..bbbbcc.......cc........aaa....
...cccc.................aabbb...
.........aa.............abbbc...
........abbc.............ccc....
.........cc.....................
.....................aa.........
.................aaa.bcc........
................aabbb...........
................abbbbc..........
................bbbbcc..........
.................cccc...........
.aa.........................aa..
abbc.......................abbc.
.cc.........................cc..
................................
......aaaa......................
.....aabbbb.....................
.....abbbbbc..aa................
.....bbbbbcc.abbc......aa.......
......ccccc...cc......abbc......
.......................cc.......
...........................aaa..
.......aa.................aabbb.
......abbc................abbbc.
.......cc...........aa.....ccc..
...................abbc.........
....................cc..........
................................`.trim().split('\n');

/** Painted in small pieces, so it can be done quietly while the title shows or while you walk about next door. */
function* paint(b: Board): Generator<void, Raw> {
  const { cols } = b, clime = b.area.clime, rows = b.rows.length, W = cols * TILE, H = rows * TILE, tl = (x: number, y: number) => tile(b, x, y), wet: Mask = (x, y) => tl(x, y) !== 'e' && under(b, x, y), mask = (m: Mask, r: number, q: number) => shape(cols, rows, m, r, q);
  const ground = new Pix(W, H), deep = new Pix(W, H), foam = [new Pix(W, H), new Pix(W, H)], edge = (x: number, y: number) => Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x));
  const all = (x: number, y: number) => { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (!wet(x + i, y + j)) return false; return true; };
  /** What the bank next to some water is made of: 0 earth, 1 sand, 2 stone, 3 gravel, 4 cliff, 5 ice. */
  const hot = clime === 'beach', rock = clime === 'mountain' ? P.clay : P.stone, still = (k: string) => 'IeJ%12345689'.includes(k), props = 'TYabOXVPqAK!Z&^UE*+';
  const kind = (k: string) => (k === ',' || (hot && 'Tab!KPzV'.includes(k)) ? 1 : 'wk='.includes(k) ? 2 : k === ':' ? 3 : 'R['.includes(k) ? 4 : 'IJ%&123456789'.includes(k) ? 5 : 0), bank = (x: number, y: number) => { const n = [0, 0, 0, 0, 0, 0]; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (!wet(x + i, y + j)) n[kind(tl(x + i, y + j))] += i && j ? 1 : 2.1; return n.indexOf(Math.max(...n)); };
  const banks = b.rows.map((_, y) => Array.from({ length: cols }, (_c, x) => (wet(x, y) && !all(x, y) ? bank(x, y) : 0)));
  const water = mask(wet, 8, 5); yield;
  const low = mask(all, 7, 5); yield;
  const way = mask((x, y) => '#BG'.includes(tl(x, y)) || (tl(x, y) === 'S' && tl(x - 1, y) === '#'), 6, 5); yield;
  const soil = mask((x, y) => tl(x, y) === 'c', 5, 4); yield;
  const light = mask((x, y) => '*+'.includes(tl(x, y)), 6, 5); yield; // brighter where flowers grow
  const sand = mask((x, y) => ',U'.includes(tl(x, y)) || (hot && props.includes(tl(x, y)) && !'*+Y'.includes(tl(x, y))) || tl(x, y) === 'z' || ('dk'.includes(tl(x, y)) && [-1, 1, -3, 3].some((i) => tl(x + i, y) === ',')) || ('=X'.includes(tl(x, y)) && ',dk'.includes(tl(x, y + 1))) || banks[y]?.[x] === 1, 7, 5); yield;
  const gravel = mask((x, y) => tl(x, y) === ':' || (tl(x, y) === 'O' && [-1, 1].some((i) => tl(x + i, y) === ':')) || banks[y]?.[x] === 3, 7, 6); yield;
  const cliff = mask((x, y) => tl(x, y) === 'R', 7, 4), bare = mask((x, y) => tl(x, y) === '[' || (tl(x, y) === 'O' && [-1, 1].some((i) => tl(x + i, y) === '[')) || banks[y]?.[x] === 4, 7, 5); yield;
  const ice = clime === 'snow' ? mask((x, y) => still(tl(x, y)) || (props.includes(tl(x, y)) && [-1, 1, -2, 2].some((i) => tl(x + i, y) === 'I')) || banks[y]?.[x] === 5, 8, 6) : null; yield;
  const lake = b.area.ice && onIce(b.area.ice, W, H);
  const white = mask((x, y) => tl(x, y) === 'W' || (tl(x, y) === 'o' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => tl(x + i, y + j) === 'W')), 8, 5), bed = mask((x, y) => 'g'.includes(tl(x, y)) || (tl(x, y) === 'l' && [-1, 1].some((i) => tl(x + i, y) === 'g')), 8, 6); yield;
  const shade = new Uint8Array(W * H), dark = (cx: number, cy: number, rx: number, ry: number) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x / (rx + 0.5)) ** 2 + (y / (ry + 0.5)) ** 2 <= 1) shade[edge(cx + x, cy + y)] = 1; };
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const k = tl(x, y), X = x * 16, Y = y * 16;
    if ('TY'.includes(k) && x % 2 === 0 && y % 2 === 0) dark(X + 18, Y + 28, treeOf(b, k) === TREE.palm ? 10 : 15, 5); const size = WIDE[k], corner = size && tl(x - 1, y) !== k && (y === 0 || tl(x, y - 1) !== k);
    if (corner && 'QJ^aAPqK!'.includes(k)) dark(X + size[0] * 8 + 3, Y + size[1] * 16 - 3, size[0] * 8 - 1, 4); if ('fEZV&z'.includes(k)) dark(X + 9, Y + 14, 7, 2);
    if (k === 'b' || k === 'O') dark(X + 9, Y + 13, 8, 3); if ('SXG'.includes(k)) dark(X + 9, Y + 15, 6, 2); if (k === 'U' && tl(x - 1, y) !== 'U' && tl(x, y - 1) !== 'U') dark(X + 26, Y + 27, 23, 5);
    if (k === 'F') for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) shade[edge(X + i, Y + 14 + j)] = 1;
    if (HOUSES[k]) for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { shade[edge(X + i + 3, Y + j + 3)] = 1; }
    if (k === 'R' && !cliff[edge(X + 16, Y + 8)] && !wet(x + 1, y)) for (let j = 0; j < 16; j++) for (let i = 0; i < 4; i++) shade[edge(X + 15 + i, Y + j + 4)] = 1;
    if ('wk'.includes(k) && !wet(x + 1, y)) for (let j = 0; j < 16; j++) for (let i = 0; i < 3; i++) shade[edge(X + 16 + i, Y + j + 2)] = 1;
  }
  yield;
  for (let y = 0; y < H; y++) {
    if (y % 16 === 0) yield;
    for (let x = 0; x < W; x++) {
      const n = y * W + x, u = x & 15, v = y & 15, tx = x >> 4, ty = y >> 4, even = (tx + ty) & 1, k = tl(tx, ty);
      if (water[n]) {
        const mat = banks[ty][tx], soft = mat === 1 || mat === 3, reach = soft ? 12 : 5;
        let up = 0; while (up < 12 && (y - up < 1 || water[edge(x, y - up - 1)])) up++; // a river does not end at the edge of the map
        let side = 0; while (side < reach && water[edge(x - side - 1, y)] && water[edge(x + side + 1, y)]) side++;
        let down = 0; while (down < reach && water[edge(x, y + down + 1)]) down++;
        const f = (hit: (w: number, q: number) => boolean, c = at(P.water, 0)) => { for (const q of [0, 1]) if (hit(Math.floor((x + q * 8) / 8) % 2, q)) foam[q].d[n] = c; };
        if (soft) { // it runs out flat: wet sand, a line of foam that comes and goes, then the shallows
          const d = Math.min(up, side, down);
          if (d < 2) { ground.d[n] = at(P.path, mat === 1 ? 2 : 3); continue; }
          deep.d[n] = at(P.water, d < 7 ? 2 : low[n] ? 4 : 3); f((w, q) => d === 3 + (w ^ q) || d === 8 + q * 2 - w, at(P.water, 0));
          if (d > 6 && d < 12) foam[0].d[n] = foam[1].d[n] = foam[0].d[n] && d > 6 ? at(P.water, 1) : foam[0].d[n];
          continue;
        }
        if (mat === 2 && (up < 7 || side < 2 || down < 1)) { ground.d[n] = up === 0 || side < 1 || down < 1 ? INKY : at(P.stone, up < 7 && up > 5 ? 3 : up < 7 && (x + (up > 3 ? 5 : 0)) % 11 === 0 ? 3 : up < 3 ? 2 : 3); if (up > 1 && up < 6 && side >= 1 && ground.d[n] === at(P.stone, 3) && (x + (up > 3 ? 5 : 0)) % 11) ground.d[n] = at(P.stone, 2); continue; }
        if (mat === 5) { // the thick edge of the ice
          if (up < 5 || side < 2 || down < 1) { ground.d[n] = at(P.ice, up < 5 ? (up === 0 ? 0 : up < 3 ? 2 : 3) : 1); continue; }
        } else if (mat === 4) { if (up < 7 || side < 2 || down < 1) { ground.d[n] = up === 0 || side < 1 || down < 1 ? INKY : at(rock, up < 3 ? 2 : 3); continue; } }
        else if (mat !== 2 && up < 6) { ground.d[n] = up === 0 ? at(P.grass, 4) : at(P.wood, up === 1 ? 3 : up < 4 ? 1 : up < 5 ? 2 : 3); if (up > 1 && up < 5 && (x + up * 3) % 9 === 0) ground.d[n] = at(P.wood, 2); continue; } // the bank under the far side
        if (mat < 4 && (side < 2 || down < 1)) { ground.d[n] = side < 1 || down < 1 ? at(P.wood, 3) : at(P.wood, 1); continue; }
        deep.d[n] = at(P.water, white[edge(x, y + [0, 1, 2, 2, 1, 0, -1, -1][x & 7] * 2)] ? 2 : bed[n] ? 5 : low[n] ? 4 : up < 9 ? 5 : 3);
        for (const q of [0, 1]) { const w = Math.floor((x + q * 8) / 8) % 2; if ((up === 8 + w && up < 10) || (up > 8 && side === 2 + (Math.floor((y + q * 8) / 8) % 2)) || (up > 8 && side > 1 && down === 1 + w)) foam[q].d[n] = at(P.water, 0); }
        continue;
      }
      let c = light[n] ? at(P.sun, 0) : at(P.grass, 1);
      // the same two tufts on every other tile
      const tuft = (a: number, d: number) => (v === d && (u === a || u === a + 4)) || (v === d + 1 && (u === a + 1 || u === a + 3)) || (v === d + 2 && u === a + 2);
      if (even ? tuft(2, 3) || tuft(9, 10) : tuft(6, 6)) c = at(P.grass, 2);
      if (shade[n]) c = at(P.grass, 3);
      if (banks[ty][tx] === 2) c = at(P.stone, 3); // the foot of a wall, where the water cuts the corner
      if (k === '=' || k === 'X') { // slabs, a row of them set across at the kerb, and a step down to the sand
        const U = (x + (ty % 2) * 8) & 15; c = at(P.wall, v === 15 || U === 15 ? 2 : v === 0 || U === 0 ? 0 : 1);
        if (shade[n]) c = at(P.wall, 2);
        if (tl(tx, ty - 1) !== '=' && !'#X'.includes(tl(tx, ty - 1)) && v < 2) c = at(P.stone, v ? 1 : 3);
        if (!'=dkX#'.includes(tl(tx, ty + 1)) && v > 8) c = v === 9 ? INKY : v < 12 ? at(P.stone, 1) : v === 15 ? INKY : at(P.stone, x % 12 === 0 ? 3 : 2);
      } else if ('wk'.includes(k)) {
        const q = (k === 'w' ? DAM : PIER)[(y & 31) * 32 + (x & 31)]; c = at(P.stone, q);
        if (tl(tx - 1, ty) !== k && u < 1 || tl(tx + 1, ty) !== k && u > 14 || tl(tx, ty - 1) !== k && !'=#'.includes(tl(tx, ty - 1)) && v < 1 || tl(tx, ty + 1) !== k && v > 14) c = INKY;
        else if (tl(tx - 1, ty) !== k && u < 3) c = at(P.stone, 0); else if (tl(tx + 1, ty) !== k && u > 12) c = at(P.stone, 2);
      } else if (way[n]) {
        const top = !way[edge(x, y - 1)], top2 = !way[edge(x, y - 2)], lft = !way[edge(x - 1, y)], rgt = !way[edge(x + 1, y)], bot = !way[edge(x, y + 1)];
        c = at(P.path, top || lft || rgt || bot ? 3 : top2 ? 2 : 1);
        if (c === at(P.path, 1)) { if (even ? (u === 4 && v === 5) || (u === 11 && v === 12) : u === 9 && v === 3) c = at(P.path, 2); else if (even ? (u === 5 && v === 5) || (u > 9 && u < 13 && v === 4) : (u > 2 && u < 7 && v === 10)) c = at(P.path, 0); }
        if (shade[n] && c !== at(P.path, 3)) c = at(P.path, 2);
      } else if (sand[n] || banks[ty][tx] === 1) { // wind has drawn short ripples in it
        const X = x & 31, Y = y & 31, wave = (a: number, d: number, w: number) => X >= a && X < a + w && Y === d + (X === a || X === a + w - 1 ? 1 : 0);
        c = at(P.path, shade[n] ? 2 : wave(3, 5, 9) || wave(9, 8, 6) || wave(20, 19, 8) || wave(16, 22, 7) ? 2 : wave(4, 6, 8) || wave(21, 20, 7) || (X > 25 && X < 28 && Y === 9) ? 0 : 1);
      } else if (gravel[n] || banks[ty][tx] === 3) {
        const rim = !gravel[edge(x, y - 1)] || !gravel[edge(x - 1, y)] || !gravel[edge(x + 1, y)] || !gravel[edge(x, y + 1)], q = PEBBLES[y & 31][x & 31];
        c = rim ? at(P.path, 3) : q === '.' ? at(P.path, shade[n] ? 3 : 2) : at(P.stone, 'abc'.indexOf(q) + (shade[n] ? 1 : 0));
      } else if (cliff[n]) { // a wall of rock seen from the south: a flat top, a bright brink, then the steep face
        let down = 0; while (down < 27 && cliff[edge(x, y + down + 1)] && y + down + 1 < H) down++;
        const up1 = !cliff[edge(x, y - 1)], l1 = !cliff[edge(x - 1, y)], r1 = !cliff[edge(x + 1, y)], brink = 23 + BRINK[(x >> 1) % 32];
        if ((up1 && y) || (l1 && x) || (r1 && x < W - 1) || (down < 1 && y < H - 1)) c = INKY;
        else if (down < brink) { const j = brink - down, q = FACE[(x + (ty % 2) * 0) & 31]; c = at(rock, j < 2 ? 0 : down < 3 ? 3 : q === '3' && j > 3 ? 3 : q === '1' && j < 16 ? 1 : j > 9 && j < 11 && (x & 15) > 3 ? 3 : j === 11 && (x & 15) > 3 ? 1 : 2); }
        else { const X = x & 31, Y = y & 31, chip = (a: number, d: number, w: number) => (Y === d && X >= a && X < a + w) || (Y === d + 1 && X === a + w); c = at(rock, down < brink + 2 ? 0 : !cliff[edge(x, y - 2)] || !cliff[edge(x - 2, y)] ? 0 : chip(4, 6, 6) || chip(19, 13, 8) || chip(9, 24, 5) || chip(24, 28, 4) ? 2 : 1); if (c === at(rock, 1) && even && tuft(9, 10) && ty % 2) c = at(P.grass, 3); }
      } else if (bare[n]) { // rock worn smooth, with a few joints and lit along the near side
        const X = x & 63, Y = y & 63, rim = (d: number) => !bare[edge(x, y - d)] || !bare[edge(x - d, y)], low = !bare[edge(x, y + 1)] || !bare[edge(x + 1, y)], joint = JOINTS.some(([a, d, w, f]) => X >= a && X < a + w && Y === d + Math.floor((X - a) / f));
        c = at(rock, low ? 3 : rim(1) ? 0 : shade[n] ? 2 : joint ? 2 : JOINTS.some(([a, d, w, f]) => X >= a && X < a + w && Y === d + 1 + Math.floor((X - a) / f)) ? 0 : 1);
      } else if (ice?.[n]) { // swept clean by the wind, with long scratches of light and a few cracks
        const top = !ice[edge(x, y - 1)] || !ice[edge(x, y - 3)] || !ice[edge(x - 2, y)], m = lake?.[n] ?? 0;
        c = m ? at(m > 7 ? P.snow : P.ice, m > 7 ? m - 8 : m - 1) : at(P.ice, top || shade[n] ? 2 : 1); if (m > 7 && shade[n]) c = at(P.snow, 2);
        if (k === 'e' || k === '4') { const d = Math.hypot((u - 7.5) / 6.6, (v - 8.5) / 4.8), q = Math.hypot((u - 7.5) / 7.8, (v - 8.5) / 6.4); if (d < 1) c = at(P.water, v < 6 ? 5 : d > 0.7 && v > 9 ? 3 : 4); else if (q < 1) c = at(P.snow, v > 11 ? 1 : 0); else if (q < 1.14) c = at(P.ice, 3); if (d < 0.5 && v === 9 && u > 4 && u < 9) c = at(P.water, 1); }
      } else if (soil[n]) {
        const rim = !soil[edge(x, y - 1)] || !soil[edge(x, y + 1)] || !soil[edge(x - 1, y)] || !soil[edge(x + 1, y)];
        c = at(P.wood, rim ? 3 : v < 3 ? 3 : v < 11 ? 1 : 2);
      } else if (way[edge(x, y + 1)] && x % 5 < 2) c = at(P.grass, 3); // blades that lean over the path
      if (k === '"') c = at(P.grass, 3);
      if (k === '-') { // rails on their sleepers, in a bed of broken stone
        c = v < 1 || v > 14 ? at(P.stone, 3) : u % 8 < 4 && v > 1 && v < 14 ? at(P.wood, v === 2 ? 1 : v > 12 ? 3 : 2) : at(P.stone, (x + y * 3) % 7 === 0 ? 1 : (x * 2 + y) % 5 === 0 ? 3 : 2);
        if (v === 4 || v === 10) c = at(P.stone, 0); if (v === 5 || v === 11) c = at(P.iron, 2); if (v === 6 || v === 12) c = INKY;
      }
      ground.d[n] = c;
    }
  }
  // a railway bridge: the same rails on an iron deck, with legs that stand in the water
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (tl(x, y) === '_') {
    const X = x * 16, Y = y * 16; ground.rect(X, Y, 16, 17, at(P.iron, 2)); ground.rect(X, Y, 16, 1, INKY); ground.rect(X, Y + 1, 16, 1, at(P.iron, 0)); for (const i of [0, 8]) ground.rect(X + i, Y + 2, 4, 12, at(P.wood, 2)); for (const j of [4, 10]) { ground.rect(X, Y + j, 16, 1, at(P.stone, 0)); ground.rect(X, Y + j + 1, 16, 1, INKY); }
    ground.rect(X, Y + 14, 16, 5, at(P.red, 2)); ground.rect(X, Y + 14, 16, 1, at(P.red, 0)); ground.rect(X, Y + 19, 16, 1, INKY); for (let i = 0; i < 16; i++) if ((x * 16 + i) % 8 === 3) ground.dot(X + i, Y + 16, at(P.red, 3));
    if (x % 3 === 1 && wet(x, y + 1)) { ground.rect(X + 4, Y + 19, 8, 14, INKY); ground.rect(X + 5, Y + 20, 6, 12, at(P.stone, 2)); ground.rect(X + 5, Y + 20, 2, 12, at(P.stone, 1)); ground.rect(X + 3, Y + 30, 10, 3, INKY); ground.rect(X + 4, Y + 30, 8, 2, at(P.stone, 1)); }
  }
  yield;
  // decks over the water and the sand: the boards run across the way you walk
  const deck = (x: number, y: number) => 'DBdN'.includes(tl(x, y)), across = new Map<number, boolean>();
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (deck(x, y) && !across.has(y * cols + x)) {
    const all = [[x, y]], seen = new Set([y * cols + x]); let [l, r, t, d] = [x, x, y, y];
    for (const [a, c] of all) { l = Math.min(l, a); r = Math.max(r, a); t = Math.min(t, c); d = Math.max(d, c); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = a + i, ny = c + j; if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && deck(nx, ny) && !seen.has(ny * cols + nx)) { seen.add(ny * cols + nx); all.push([nx, ny]); } } }
    for (const n of seen) across.set(n, d - t > r - l);
  }
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const X = x * 16, Y = y * 16;
    if (!deck(x, y)) continue;
    const X0 = across.get(y * cols + x)!, first = !deck(x, y - 1), end = !deck(x, y + 1), side = (i: number) => !deck(x + i, y) && !'#=S'.includes(tl(x + i, y)), broken = tl(x, y) === 'B' && [-1, 1].find((i) => wet(x + i, y) && !deck(x + i, y));
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const a = X0 ? j : i; if (broken) { const far = broken > 0 ? 15 - i : i, bite = [3, 9, 5, 12, 2, 7][(Math.floor(i / 8) + y * 2 + (broken > 0 ? 3 : 0)) % 6]; if (far < 8 && (j + y * 7) % 16 > 15 - bite) { if (!water[edge(X + i, Y + j)]) continue; ground.d[edge(X + i, Y + j)] = 0; deep.d[edge(X + i, Y + j)] = at(P.water, 4); if ((j + y * 7) % 16 === 16 - bite) ground.dot(X + i, Y + j, INKY); continue; } }
      ground.dot(X + i, Y + j, at(P.wood, a % 8 === 7 ? 3 : a % 8 === 0 || (first && j < 2) ? 0 : 1));
    }
    for (const q of [3, 11]) { if (X0) { if (side(-1)) ground.dot(X + 3, Y + q, at(P.wood, 3)); if (side(1)) ground.dot(X + 12, Y + q, at(P.wood, 3)); } else if (!broken) { ground.dot(X + q, Y + 3, at(P.wood, 3)); ground.dot(X + q, Y + 12, at(P.wood, 3)); } }
    if (first && !'#='.includes(tl(x, y - 1))) ground.rect(X, Y, 16, 1, INKY);
    if (end && !broken) { ground.rect(X, Y + 13, 16, 3, at(P.wood, 2)); ground.rect(X, Y + 15, 16, 1, INKY); if (wet(x, y + 1)) { ground.rect(X, Y + 16, 16, 2, at(P.water, 5)); if (x % 2) { ground.rect(X + 3, Y + 16, 4, 5, at(P.wood, 2)); ground.rect(X + 2, Y + 16, 1, 5, INKY); ground.rect(X + 7, Y + 16, 1, 5, INKY); ground.rect(X + 3, Y + 21, 4, 1, INKY); } } }
    if (side(-1) && !broken) ground.rect(X, Y, 1, 16, INKY); if (side(1) && !broken) ground.rect(X + 15, Y, 1, 16, INKY);
  }
  yield;
  // stones to step on, each a little different
  let nth = 0;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (tl(x, y) === 's') {
    const [rx, ry, dx, dy] = [[7, 6, 0, 1], [6, 5, -1, -1], [7, 6, 1, 0], [6, 6, 0, 1], [7, 5, -1, -1], [6, 6, 1, 1]][nth++ % 6], cx = x * 16 + 8 + dx, cy = y * 16 + 8 + dy;
    for (let j = -ry - 1; j <= ry + 4; j++) for (let i = -rx - 1; i <= rx + 1; i++) {
      const d = (a: number, r: number, q: number) => (i / (rx + a)) ** 2 + ((j - q) / (ry + r)) ** 2;
      if (d(0.3, 0.3, 0) <= 1) ground.dot(cx + i, cy + j, at(P.stone, d(0.3, 0.3, 1.4) > 1 ? 0 : d(-1, -1, -1) > 1 && i + j > 2 ? 2 : 1)); else if (d(0.3, 0.3, 3) <= 1) ground.dot(cx + i, cy + j, at(P.stone, 3)); else if (d(1.2, 1.2, 1.5) <= 1.12) ground.dot(cx + i, cy + j, INKY);
    }
  }
  // a bright ring where something stands in the water
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const k = tl(x, y), big = 't'.includes(k) && x % 2 === 0 && y % 2 === 0, [rx, up] = big ? [12, -14] : k === 'y' ? [7, 3] : 'nm'.includes(k) ? [9, 3] : k === 'i' ? [7, 3] : k === 'p' ? [6, 3] : [0, 0]; if (rx) for (const q of [0, 1]) for (let a = 0; a < 40; a++) { const X = Math.round(x * 16 + (big ? 16 : 8) + Math.cos(a * 0.157) * (rx + q)), Y = Math.round(y * 16 + 16 - up + Math.sin(a * 0.157) * (3 + q)); if ((a + q * 5) % 10 < 7) foam[q].dot(X, Y, at(P.water, 0)); } }
  // roots that hang into the water under the trees on the bank
  for (let y = 0; y < rows; y += 2) for (let x = 1; x < cols; x += 2) if (tl(x, y) === 'T' && treeOf(b, 'T') < 0 && wet(x + 1, y) && wet(x + 1, y + 1)) for (const [dy, n, sag] of [[8, 10, 7], [15, 17, 11], [24, 11, 5]]) for (let i = 0; i < n; i++) { const X = x * 16 + 14 + i, Y = y * 16 + dy + Math.round(sag * (i / n) ** 2), w = i < n * 0.4 ? 3 : i < n * 0.75 ? 2 : 1; for (let j = -1; j <= w; j++) ground.dot(X, Y + j, j < 0 || j === w ? INKY : at(P.wood, j ? 2 : 1)); if (i === n - 1) ground.dot(X + 1, Y, INKY); }
  yield;
  if (clime) for (const p of [ground, deep, ...foam]) for (let y = 0; y < H; y += 32) { tint(p, clime, y, Math.min(H, y + 32)); if (y % 128 === 0) yield; }
  for (const k of new Set(b.rows.join(''))) if (MAKE[k] || k === 'Y') { const n = 'TY'.includes(k) ? treeOf(b, k) : 0; for (let i = 0; i < (k === 'T' || k === 'Y' ? (n === TREE.palm ? 2 : 1) : FRAMES[k] ?? 1); i++) { pic(k, 'TY'.includes(k) && n >= 0 ? (n + 1) * 10 + i : i, clime); yield; } }
  return { ground, deep, foam };
}
/** Paint for a few milliseconds, if any of these is not painted yet. */
export function work(ms: number, ...list: Board[]): void {
  const b = list.find((q) => !raws.has(keyOf(q))); if (!b) return;
  const key = keyOf(b); if (job?.key !== key) job = { key, run: paint(b) };
  for (const end = performance.now() + ms; job && performance.now() < end;) { const r = job.run.next(); if (r.done) { if (raws.size > 6) raws.delete(raws.keys().next().value!); raws.set(key, r.value); job = null; } }
}
/** A whole area in the light of the hour. */
export function land(b: Board, time: Time): Land {
  if (trial.land) return trial.land(b, time);
  const key = keyOf(b), id = key + time, had = lands.get(id);
  if (had) return had;
  while (!raws.has(key)) work(1e9, b);
  const raw = raws.get(key)!, G = LIGHT[time], l = { ground: raw.ground.canvas(G), deep: raw.deep.canvas(G), foam: raw.foam.map((f) => f.canvas(G)) };
  if (lands.size > 1) lands.delete(lands.keys().next().value!);
  lands.set(id, l); return l;
}

/** A close look at one piece of the map, to gather bait on: a clearing in the meadow, a cornfield, a damp bank with bare soil, or the shallows. It is laid out by hand and framed by tall things, so the middle stays free. */
export function clearing(kind: 'meadow' | 'corn' | 'soil' | 'shallows', w: number, h: number, time: Time, clime?: Clime): HTMLCanvasElement {
  const p = new Pix(w, h), wet = kind === 'shallows', sand = h - 30;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x & 15, v = y & 15, even = ((x >> 4) + (y >> 4)) & 1, tuft = (a: number, b: number) => (v === b && (u === a || u === a + 4)) || (v === b + 1 && (u === a + 1 || u === a + 3)) || (v === b + 2 && u === a + 2);
    let c = (even ? tuft(2, 3) || tuft(9, 10) : tuft(6, 6)) ? at(P.grass, 2) : at(P.grass, 1);
    if (kind === 'corn' && y > 26 && y < h - 14) { const j = (y - 26) % 22; c = at(P.wood, j < 2 ? 3 : j < 15 ? 1 : 2); }
    if (wet) { // sand in front, a drop into deeper water behind, and foam between them
      const shore = sand + Math.round(Math.sin(x * 0.05) * 4 + Math.sin(x * 0.13) * 1.5), drop = 34 + Math.round(Math.sin(x * 0.04 + 2) * 6), d = shore - y;
      c = d > 5 ? at(P.water, y < drop ? 4 : y < drop + 2 ? 2 : 3) : d > 3 ? at(P.water, 2) : d > 1 ? at(P.water, 0) : d > -1 ? at(P.path, 3) : d > -4 ? at(P.path, 2) : at(P.path, 1);
      if (d < -5 && (even ? (u === 4 && v === 5) || (u === 11 && v === 12) : u === 9 && v === 3)) c = at(P.path, 2);
    }
    if (kind === 'soil') { // a bank worn bare: one large bed and a small one beside it, darker where it is wet
      const e = (cx: number, cy: number, rx: number, ry: number) => Math.hypot((x / w - cx) / rx, (y / h - cy) / ry), rim = Math.sin(x * 0.21) * 0.02 + Math.sin(y * 0.17 + x * 0.05) * 0.025;
      const flow = (...l: number[]) => -Math.log(l.reduce((t, d) => t + Math.exp(-7 * d), 0)) / 7; // rounds the corners where two of them meet
      const bed = flow(e(0.42, 0.52, 0.36, 0.26), e(0.66, 0.68, 0.27, 0.2), e(0.3, 0.72, 0.2, 0.13), e(0.62, 0.38, 0.24, 0.13)) + rim + 0.08, wetter = flow(e(0.36, 0.5, 0.2, 0.13), e(0.68, 0.7, 0.16, 0.1)) + rim * 1.5;
      if (bed < 1.06) c = at(P.grass, 3);
      if (bed < 1) c = at(P.wood, 1);
      if (bed < 0.93) c = wetter < 1 ? at(P.wood, 3) : at(P.wood, 2);
    }
    p.dot(x, y, c);
  }
  const c = tint(p, clime).canvas(LIGHT[time]), q = c.getContext('2d')!, set = (k: string, v: number, x: number, y: number) => { const i = thing(k, v, time, clime); q.drawImage(i, Math.round(x - i.width / 2), Math.round(y - i.height)); };
  if (wet) { // two groups of stones and reeds, one of them bigger, and lilies in the far corner
    set('r', 0, 14, 40); set('r', 0, 28, 34); set('r', 0, 8, 54); set('o', 0, w - 16, 34); set('o', 0, w - 31, 42); set('l', 1, w - 52, 30); set('l', 0, 48, 24); set('o', 0, 16, h - 10);
  } else if (kind === 'corn') { // you stand between the rows, with corn on every side
    for (let x = 8; x < w + 8; x += 16) set('c', 0, x, 27);
    for (let y = 49; y < h + 8; y += 22) { set('c', 0, 9, y); set('c', 0, w - 8, y); if (((y - 49) / 22) % 3 === 1) { set('c', 0, 25, y); set('c', 0, w - 24, y); } }
    for (let x = 41; x < w - 34; x += 16) set('"', 0, x, h + 2);
  }
  else if (kind === 'soil') { // tall grass closes the top, a bush leans in from one side, flowers from the other
    for (let x = 8; x < w + 8; x += 16) set('"', 0, x, 16);
    for (const x of [8, 24, w - 24, w - 8]) set('"', 0, x, 30);
    const lump = (x: number, y: number, s: number) => { const X = Math.round(w * x), Y = Math.round(h * y); q.fillStyle = 'rgba(40,24,32,0.35)'; q.fillRect(X - s, Y + 1, s * 2 + 1, 2); q.fillStyle = 'rgba(240,200,136,0.45)'; q.fillRect(X - s + 1, Y - 1, s * 2 - 1, 2); q.fillRect(X - s + 2, Y - 2, Math.max(1, s * 2 - 4), 1); };
    for (const [x, y, s] of [[0.2, 0.4, 3], [0.235, 0.415, 2], [0.17, 0.43, 1], [0.6, 0.33, 2], [0.64, 0.345, 3], [0.57, 0.82, 3], [0.61, 0.835, 1], [0.53, 0.81, 1], [0.86, 0.6, 2], [0.26, 0.78, 2], [0.3, 0.79, 1], [0.52, 0.55, 1], [0.55, 0.56, 2]]) lump(x, y, s); // clods lie in little groups where someone has dug
    set('b', 0, 13, 58); set('r', 0, w - 14, 52); set('*', 0, w - 15, h * 0.47); set('o', 0, 15, h - 26); set('+', 0, 36, h - 12); set('"', 0, w - 9, h - 2); set('"', 0, w - 25, h - 2); set('b', 0, w - 13, h - 20);
  }
  else {
    for (let x = 8; x < w + 8; x += 16) { set('"', 0, x, 16); if (Math.abs(x - w / 2) > w * 0.2) set('"', 0, x, 30); if (x < 40 || x > w - 60) set('"', 0, x, h); }
    for (const [x, y, n] of [[0.24, 0.5, 3], [0.62, 0.72, 2]]) for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) set('"', 0, Math.round(w * x) + i * 16, Math.round(h * y) + j * 16);
    set('b', 0, 12, 48); set('b', 0, w - 14, h - 18); set('+', 0, w - 30, 52); set('*', 0, 34, h - 20);
  }
  return c;
}

const waves = new Map<string, HTMLCanvasElement[]>();
export type Flow = 'still' | 'south' | 'east' | 'sea' | 'white' | 'whiteeast' | 'fall';
/** Little waves in a square of 32 pixels that repeats, four frames of them: they rock on a pond, run down a river, roll in from the sea, or tumble over stones. */
export function ripple(flow: Flow, time: Time, clime?: Clime): HTMLCanvasElement[] {
  const key = `${flow}${time}${clime ?? ''}`;
  let r = waves.get(key);
  if (!r) {
    r = [0, 1, 2, 3].map((f) => {
      const p = new Pix(32, 32), east = flow.endsWith('east'), dot = (x: number, y: number, c: number) => (east ? p.dot((y + 32) % 32, (x + 32) % 32, c) : p.dot((x + 32) % 32, (y + 32) % 32, c)), a = at(P.water, 2), b = at(P.water, 1), w = at(P.water, 0);
      if (flow === 'fall') for (let x = 0; x < 32; x++) { const q = FACE[x], n = [9, 13, 7, 11][x % 4]; for (let y = 0; y < 32; y++) { const j = (y + ((x * 0.4) | 0) * 7 + (x % 3) - f * 8 + 320) % 16; dot(x, y, q === '1' ? (j < n ? w : b) : q === '3' ? (j < 5 ? b : at(P.water, 3)) : j < 6 ? w : j < 12 ? b : a); } }
      else if (flow === 'south' || flow === 'east') for (const [x, y, n] of [[3, 2, 7], [11, 17, 9], [19, 7, 6], [27, 22, 8], [7, 26, 5]]) for (let j = 0; j < n; j++) dot(x + (j === 0 ? 1 : 0), y + j + f * 8, j < 2 ? b : a);
      else if (flow.startsWith('white')) for (const [x, y, n, k] of [[1, 1, 13, 3], [6, 14, 9, 2], [10, 3, 15, 3], [15, 20, 11, 3], [19, 7, 12, 2], [23, 16, 14, 3], [28, 1, 11, 2], [4, 24, 8, 2], [27, 26, 6, 1], [13, 12, 5, 1]]) for (let j = 0; j < n; j++) for (let i = 0; i < k; i++) dot(x + i + (j < 2 ? 1 : 0), y + j + f * 8, j < n - 3 ? w : b);
      else if (flow === 'sea') for (const [x, y, n] of [[1, 3, 13], [17, 11, 12], [5, 19, 10], [20, 27, 11]]) for (let i = 0; i < n; i++) { const u = i / (n - 1), h = Math.round(Math.sin(u * 3.1416) * 2), s = [0, 1, 1, 0][f]; dot(x + i, y - h + s * 2, i > 2 && i < n - 3 ? b : a); if (i > 3 && i < n - 4 && f < 3) dot(x + i, y - h + s * 2 + 1, a); }
      else for (const [x, y] of [[2, 4], [18, 12], [6, 21], [23, 28]]) { const s = [0, 1, 2, 1][f]; for (let i = 0; i < 7; i++) dot(x + i + s, y + (i === 0 || i === 6 ? 1 : 0), i > 1 && i < 5 ? b : a); for (let i = 0; i < 4; i++) dot(x + 8 + i + s, y + 1 + (i === 3 ? -1 : 0), a); }
      return tint(p, clime).canvas(LIGHT[time]);
    });
    waves.set(key, r);
  }
  return r;
}
