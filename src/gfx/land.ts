// The walkable map in tiles of 16 pixels, drawn the way handheld games of
// generations 3 to 5 did it. So that everything belongs together, all of it
// follows the same rules: only colours from `P`, light from the upper left,
// flat steps of shade without speckles, one dark outline round whatever stands
// up, and a shadow of darker grass under it.
import { COLS, ROWS, TILE, tile, under } from '../data/world.ts';
import type { Time } from '../data/tackle.ts';
import { C, Pix, stamp, type Grade } from './pix.ts';

/** The whole palette, each row from light to dark. `ink` is the outline. */
const P = {
  ink: '#28304c',
  grass: ['#b0e078', '#8ccc60', '#6cb454', '#48944c', '#2c6c48'],
  sun: ['#9cd86c'],
  leaf: ['#a4dc68', '#6cbc50', '#40984c', '#287048', '#1c4c40'],
  path: ['#fcecc0', '#f0d8a0', '#d8b478', '#b08858'],
  wood: ['#f0c888', '#d09c60', '#a87048', '#744c3c'],
  water: ['#e8fcfc', '#a0e4f0', '#68c4e4', '#48a4d4', '#3484bc', '#28649c'],
  red: ['#fca890', '#ec7060', '#c84850', '#8c3048'],
  wall: ['#fffcec', '#f4e8cc', '#d8c4a4', '#a89484'],
  stone: ['#f4f4ec', '#d0d4d8', '#a0a8b8', '#707890'],
  gold: ['#fcf0a0', '#f8d050', '#e0a038'],
  pink: ['#ffe4ec', '#fca4bc', '#e46c94'],
};
const paints = new Map(Object.values(P).filter((r): r is string[] => typeof r !== 'string').map((r) => [r, r.map(C)]));
const at = (row: string[], i: number): number => paints.get(row)![i];
const INKY = C(P.ink), W = COLS * TILE, H = ROWS.length * TILE;
/** The light of the hour, laid over the whole map alike. */
export const LIGHT: Record<Time, Grade> = { dawn: [1, 0.95, 0.92, 6, 2, 8], day: [1, 1, 1, 0, 0, 0], dusk: [0.96, 0.88, 0.85, 6, 2, 16], night: [0.42, 0.5, 0.74, 2, 8, 26] };

// ---- shapes made of tiles, with round corners ----
type Mask = (cx: number, cy: number) => boolean;
/** Marks the pixels of a shape. Corners that stick out are cut round by `r`, corners that go in are filled by `q`. */
function shape(m: Mask, r: number, q: number): Uint8Array {
  const d = new Uint8Array(W * H), on = ROWS.map((_, y) => Array.from({ length: COLS }, (_c, x) => m(x, y))), get = (x: number, y: number) => on[y]?.[x] ?? m(x, y);
  for (let cy = 0; cy < ROWS.length; cy++) for (let cx = 0; cx < COLS; cx++) for (let c = 0; c < 4; c++) { // a quarter of a tile at a time
    const right = c & 1, low = c >> 1, h = get(cx + (right ? 1 : -1), cy), k = get(cx, cy + (low ? 1 : -1)), me = on[cy][cx];
    if (!me && !(h && k)) continue;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { // counted from the corner
      const a = i + 0.5, b = j + 0.5;
      if (me ? h || k || a >= r || b >= r || Math.hypot(r - a, r - b) <= r : a < q && b < q && Math.hypot(q - a, q - b) > q) d[(cy * 16 + (low ? 15 - j : j)) * W + cx * 16 + (right ? 15 - i : i)] = 1;
    }
  }
  return d;
}
/** An outline round everything painted so far. */
function outline(p: Pix, c = INKY): Pix {
  const s = p.d.slice(), get = (x: number, y: number) => x >= 0 && y >= 0 && x < p.w && y < p.h && s[y * p.w + x];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (!s[y * p.w + x] && (get(x - 1, y) || get(x + 1, y) || get(x, y - 1) || get(x, y + 1))) p.d[y * p.w + x] = c;
  return p;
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
/** The farmhouse: six tiles wide, its door between the third and the fourth. `lit` has light in the windows. */
function house(lit: boolean): Pix {
  const p = new Pix(100, 90), wall = 52, eave = 50;
  p.rect(6, wall, 88, 36, at(P.wall, 1)); p.rect(6, wall, 2, 36, at(P.wall, 0)); p.rect(90, wall, 4, 36, at(P.wall, 2));
  for (let y = wall + 7; y < 86; y += 5) p.rect(8, y, 82, 1, at(P.wall, 2)); // boards
  p.rect(6, 84, 88, 4, at(P.stone, 2)); p.rect(6, 84, 88, 1, at(P.stone, 1)); for (let x = 12; x < 92; x += 10) p.rect(x, 85, 1, 3, at(P.stone, 3));
  p.rect(6, wall, 88, 4, at(P.wall, 3)); // the shadow of the roof
  const win = (x: number) => { p.rect(x, 61, 16, 15, INKY); p.rect(x + 1, 62, 14, 13, at(P.wall, 0)); p.rect(x + 2, 63, 12, 11, C(lit ? P.gold[1] : P.water[3])); for (let i = 0; i < 5; i++) p.rect(x + 3 + i, 69 - i, 2, 1, C(lit ? P.gold[0] : P.water[1])); p.rect(x + 7, 63, 2, 11, at(P.wall, 0)); p.rect(x + 2, 68, 12, 1, at(P.wall, 0)); p.rect(x - 1, 76, 18, 2, at(P.wood, 1)); p.rect(x - 1, 78, 18, 1, INKY); };
  win(15); win(69);
  p.rect(40, 58, 20, 30, INKY); p.rect(41, 59, 18, 29, at(P.wood, 1)); p.rect(41, 59, 18, 1, at(P.wood, 0)); p.rect(43, 62, 14, 26, at(P.wood, 2)); p.rect(43, 62, 14, 1, at(P.wood, 3)); p.rect(49, 63, 1, 25, at(P.wood, 3)); p.rect(45, 65, 3, 8, C(lit ? P.gold[1] : P.water[2])); p.rect(51, 65, 3, 8, C(lit ? P.gold[1] : P.water[2])); p.rect(54, 77, 2, 2, at(P.gold, 1));
  // the roof: rows of shingles, each lit along its upper edge, wider towards the eave
  for (let y = 6; y < eave + 3; y++) {
    const row = Math.floor((y - 6) / 6), j = (y - 6) % 6, o = Math.max(0, Math.round((26 - (y - 6)) * 0.42)), l = 2 + o, w = 96 - o * 2;
    for (let i = 0; i < w; i++) { const x = l + i, seam = (x + (row % 2) * 5) % 10 === 0; p.dot(x, y, at(P.red, y < 8 ? 0 : y > eave ? 3 : j === 5 ? 3 : (seam && j > 0) ? 2 : j === 0 || (j === 1 && (x + (row % 2) * 5) % 10 < 5) ? 0 + (x > 78 ? 1 : 0) : x > 80 ? 2 : 1)); }
  }
  p.rect(70, 1, 11, 13, at(P.stone, 1)); p.rect(78, 1, 3, 13, at(P.stone, 2)); p.rect(69, 0, 13, 3, at(P.stone, 0)); p.rect(69, 2, 13, 1, at(P.stone, 3)); for (const y of [6, 10]) p.rect(70, y, 11, 1, at(P.stone, 2));
  return outline(p);
}
const MAKE: Record<string, (v: number) => Pix> = { T: tree, b: bush, '"': grass, '*': (v) => flowers(v), '+': (v) => flowers(2 + v), c: corn, S: sign, F: fence, o: rock, l: lily, r: reeds, H: (v) => house(v === 1) };
const cut = new Map<string, HTMLCanvasElement>();
/** A thing on a tile, in the light of the hour. Its feet are at the bottom of the picture, one pixel below the tile. */
export function thing(kind: string, v: number, time: Time): HTMLCanvasElement {
  const key = `${kind}${v}`, id = `${time}${key}`;
  let c = cut.get(id);
  if (!c) {
    let p = pics.get(key); if (!p) pics.set(key, (p = MAKE[kind](v)));
    if (cut.size > 90) cut.clear();
    cut.set(id, (c = p.canvas(LIGHT[time])));
    if (kind === 'H' && v === 1) { const q = c.getContext('2d')!; q.fillStyle = P.gold[1]; for (const [x, y, w, h] of [[17, 63, 5, 5], [24, 63, 5, 5], [17, 69, 5, 5], [24, 69, 5, 5], [71, 63, 5, 5], [78, 63, 5, 5], [71, 69, 5, 5], [78, 69, 5, 5], [45, 65, 3, 8], [51, 65, 3, 8]]) q.fillRect(x, y, w, h); }
  }
  return c;
}

// ---- the ground ----
/** ground with holes where the water shows, what lies deep in the water, and the foam along the shore in two frames */
export interface Land { ground: HTMLCanvasElement; deep: HTMLCanvasElement; foam: HTMLCanvasElement[]; time: Time }
interface Raw { ground: Pix; deep: Pix; foam: Pix[] }
let raw: Raw | null = null, last: Land | null = null, job: Generator<void, Raw> | null = null;

/** Painted in small pieces, so it can be done quietly while the title shows. */
function* paint(): Generator<void, Raw> {
  const ground = new Pix(W, H), deep = new Pix(W, H), foam = [new Pix(W, H), new Pix(W, H)], edge = (x: number, y: number) => Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x));
  const wet: Mask = (x, y) => (y < 0 || y >= ROWS.length ? under(x, Math.max(0, Math.min(ROWS.length - 1, y))) : under(x, y)), all = (x: number, y: number) => { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (!wet(x + i, y + j)) return false; return true; };
  const water = shape(wet, 8, 5); yield;
  const low = shape(all, 7, 5); yield;
  const way = shape((x, y) => '#SB'.includes(tile(x, y)) && !(tile(x, y) === 'S' && tile(x - 1, y) !== '#') || (tile(x, y) === 'D' && x < 9), 6, 5); yield;
  const soil = shape((x, y) => tile(x, y) === 'c', 5, 4); yield;
  const light = shape((x, y) => '*+'.includes(tile(x, y)), 6, 5); yield; // brighter where flowers grow
  const shade = new Uint8Array(W * H), dark = (cx: number, cy: number, rx: number, ry: number) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x / (rx + 0.5)) ** 2 + (y / (ry + 0.5)) ** 2 <= 1) shade[edge(cx + x, cy + y)] = 1; };
  for (let y = 0; y < ROWS.length; y++) for (let x = 0; x < COLS; x++) {
    const k = tile(x, y), X = x * 16, Y = y * 16;
    if (k === 'T' && x % 2 === 0 && y % 2 === 0) dark(X + 18, Y + 28, 15, 5);
    if (k === 'b') dark(X + 9, Y + 13, 8, 3); if (k === 'S') dark(X + 9, Y + 15, 6, 2);
    if (k === 'F') for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) shade[edge(X + i, Y + 14 + j)] = 1;
    if (k === 'H') for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { shade[edge(X + i + 3, Y + j + 3)] = 1; }
  }
  yield;
  for (let y = 0; y < H; y++) {
    if (y % 16 === 0) yield;
    for (let x = 0; x < W; x++) {
      const n = y * W + x, u = x & 15, v = y & 15, even = ((x >> 4) + (y >> 4)) & 1;
      if (water[n]) {
        let up = 0; while (up < 12 && water[edge(x, y - up - 1)] && y - up > 0) up++;
        let side = 0; while (side < 5 && water[edge(x - side - 1, y)] && water[edge(x + side + 1, y)]) side++;
        let down = 0; while (down < 5 && water[edge(x, y + down + 1)]) down++;
        if (up < 6) { ground.d[n] = up === 0 ? at(P.grass, 4) : at(P.wood, up === 1 ? 3 : up < 4 ? 1 : up < 5 ? 2 : 3); if (up > 1 && up < 5 && (x + up * 3) % 9 === 0) ground.d[n] = at(P.wood, 2); continue; } // the bank under the far side
        if (side < 2 || down < 1) { ground.d[n] = side < 1 || down < 1 ? at(P.wood, 3) : at(P.wood, 1); continue; }
        if (low[n]) deep.d[n] = at(P.water, 4); else deep.d[n] = up < 9 ? at(P.water, 5) : at(P.water, 3);
        for (let f = 0; f < 2; f++) { const w = Math.floor((x + f * 8) / 8) % 2; if ((up === 8 + w && up < 10) || (up > 8 && side === 2 + (Math.floor((y + f * 8) / 8) % 2)) || (up > 8 && side > 1 && down === 1 + w)) foam[f].d[n] = at(P.water, 0); }
        continue;
      }
      let c = light[n] ? at(P.sun, 0) : at(P.grass, 1);
      // the same two tufts on every other tile
      const tuft = (a: number, b: number) => (v === b && (u === a || u === a + 4)) || (v === b + 1 && (u === a + 1 || u === a + 3)) || (v === b + 2 && u === a + 2);
      if (even ? tuft(2, 3) || tuft(9, 10) : tuft(6, 6)) c = at(P.grass, 2);
      if (shade[n]) c = at(P.grass, 3);
      if (way[n]) {
        const top = !way[edge(x, y - 1)], top2 = !way[edge(x, y - 2)], lft = !way[edge(x - 1, y)], rgt = !way[edge(x + 1, y)], bot = !way[edge(x, y + 1)];
        c = at(P.path, top || lft || rgt || bot ? 3 : top2 ? 2 : 1);
        if (c === at(P.path, 1)) { if (even ? (u === 4 && v === 5) || (u === 11 && v === 12) : u === 9 && v === 3) c = at(P.path, 2); else if (even ? (u === 5 && v === 5) || (u > 9 && u < 13 && v === 4) : (u > 2 && u < 7 && v === 10)) c = at(P.path, 0); }
        if (shade[n] && c !== at(P.path, 3)) c = at(P.path, 2);
      } else if (soil[n]) {
        const rim = !soil[edge(x, y - 1)] || !soil[edge(x, y + 1)] || !soil[edge(x - 1, y)] || !soil[edge(x + 1, y)];
        c = at(P.wood, rim ? 3 : v < 3 ? 3 : v < 11 ? 1 : 2);
      } else if (way[edge(x, y + 1)] && x % 5 < 2) c = at(P.grass, 3); // blades that lean over the path
      if (tile(x >> 4, y >> 4) === '"') c = at(P.grass, 3);
      ground.d[n] = c;
    }
  }
  yield;
  // decks over the water
  for (let y = 0; y < ROWS.length; y++) for (let x = 0; x < COLS; x++) {
    const k = tile(x, y), X = x * 16, Y = y * 16;
    if (k !== 'D' && k !== 'B') continue;
    const first = tile(x, y - 1) !== k, end = tile(x, y + 1) !== k, lft = tile(x - 1, y) !== k, rgt = tile(x + 1, y) !== k;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const seam = i % 8 === 7; ground.dot(X + i, Y + j, at(P.wood, seam ? 3 : i % 8 === 0 ? 0 : (first && j < 2) ? 0 : 1)); }
    for (const i of [3, 11]) { ground.dot(X + i, Y + 3, at(P.wood, 3)); ground.dot(X + i, Y + 12, at(P.wood, 3)); }
    if (first) ground.rect(X, Y, 16, 1, INKY);
    if (end) { ground.rect(X, Y + 13, 16, 3, at(P.wood, 2)); ground.rect(X, Y + 15, 16, 1, INKY); if (under(x, y + 1)) { ground.rect(X, Y + 16, 16, 2, at(P.water, 5)); if (x % 2) { ground.rect(X + 3, Y + 16, 4, 5, at(P.wood, 2)); ground.rect(X + 2, Y + 16, 1, 5, INKY); ground.rect(X + 7, Y + 16, 1, 5, INKY); ground.rect(X + 3, Y + 21, 4, 1, INKY); } } }
    if (k === 'D' && lft) ground.rect(X, Y, 1, 16, INKY); if (k === 'D' && rgt) ground.rect(X + 15, Y, 1, 16, INKY);
  }
  yield;
  for (const [k, v] of [['T', 0], ['b', 0], ['"', 0], ['*', 0], ['*', 1], ['+', 0], ['+', 1], ['H', 0], ['o', 0], ['r', 0]] as const) { const key = `${k}${v}`; if (!pics.has(key)) pics.set(key, MAKE[k](v)); }
  return { ground, deep, foam };
}
/** Paint for a few milliseconds, if there is anything left to paint. */
export function work(ms: number): void {
  if (raw) return;
  const j = (job ??= paint());
  for (const end = performance.now() + ms; !raw && performance.now() < end;) { const r = j.next(); if (r.done) { raw = r.value; job = null; } }
}
/** The whole map in the light of the hour. */
export function land(time: Time): Land {
  if (last?.time === time) return last;
  while (!raw) work(1e9);
  const G = LIGHT[time];
  return (last = { time, ground: raw.ground.canvas(G), deep: raw.deep.canvas(G), foam: raw.foam.map((f) => f.canvas(G)) });
}

/** A close look at one piece of the map, to gather bait on: a clearing in the meadow, a cornfield, a damp bank with bare soil, or the shallows. It is laid out by hand and framed by tall things, so the middle stays free. */
export function clearing(kind: 'meadow' | 'corn' | 'soil' | 'shallows', w: number, h: number, time: Time): HTMLCanvasElement {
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
  const c = p.canvas(LIGHT[time]), q = c.getContext('2d')!, set = (k: string, v: number, x: number, y: number) => { const i = thing(k, v, time); q.drawImage(i, Math.round(x - i.width / 2), Math.round(y - i.height)); };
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
/** Little waves in a square of 32 pixels that repeats, four frames of them. On the pond they rock, down the river they run. */
export function ripple(run: boolean, time: Time): HTMLCanvasElement[] {
  const key = `${run}${time}`;
  let r = waves.get(key);
  if (!r) {
    r = [0, 1, 2, 3].map((f) => {
      const p = new Pix(32, 32), dot = (x: number, y: number, c: number) => p.dot((x + 32) % 32, (y + 32) % 32, c), a = at(P.water, 2), b = at(P.water, 1);
      if (run) for (const [x, y, n] of [[3, 2, 7], [11, 17, 9], [19, 7, 6], [27, 22, 8], [7, 26, 5]]) for (let j = 0; j < n; j++) dot(x + (j === 0 ? 1 : 0), y + j + f * 8, j < 2 ? b : a);
      else for (const [x, y] of [[2, 4], [18, 12], [6, 21], [23, 28]]) { const s = [0, 1, 2, 1][f]; for (let i = 0; i < 7; i++) dot(x + i + s, y + (i === 0 || i === 6 ? 1 : 0), i > 1 && i < 5 ? b : a); for (let i = 0; i < 4; i++) dot(x + 8 + i + s, y + 1 + (i === 3 ? -1 : 0), a); }
      return p.canvas(LIGHT[time]);
    });
    waves.set(key, r);
  }
  return r;
}
