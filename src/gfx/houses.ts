// The houses on the map. All of them are six tiles wide and five high, with the
// door between the third and the fourth tile, and share one roof and one light;
// walls, colours and what hangs on the front tell them apart.
import { C, Pix, stamp } from './pix.ts';
import { P, at, INKY, outline } from './tone.ts';

interface House {
  /** four tones, light to dark */
  roof: string[];
  wall: 'boards' | 'logs' | 'plaster';
  /** the frame of the door, and its leaf: light, dark */
  door: [string, string];
  /** what is under the windows */
  sill: 'plain' | 'flowers';
  /** wings beside the windows */
  shutter?: string[];
  chimney?: number;
  /** a shop has one wide window, an awning and a sign */
  shop?: boolean;
}
const BLUE = P.water.slice(2), GREEN = P.leaf.slice(1);
export const HOUSES: Record<string, House> = {
  H: { roof: P.red, wall: 'boards', door: [P.wood[1], P.wood[2]], sill: 'plain', chimney: 70 },
  C: { roof: GREEN, wall: 'logs', door: [P.wood[0], P.wood[1]], sill: 'plain', chimney: 18 },
  h: { roof: BLUE, wall: 'plaster', door: [P.wall[0], P.water[3]], sill: 'flowers', shutter: BLUE, chimney: 72 },
  j: { roof: P.stone, wall: 'plaster', door: [P.wall[0], P.red[2]], sill: 'flowers', shutter: P.red, chimney: 20 },
  M: { roof: P.wood, wall: 'boards', door: [P.wall[0], P.leaf[2]], sill: 'plain', shop: true },
};
/** Panes of glass, as [left, top, width, height] in the picture: they shine at night. */
export const PANES: Record<string, [number, number, number, number][]> = {};
const FISH = '...bbbb...b/.bbaaaabbbb/baeaaaabb.b/.bbaaaabbbb/...bbbb...b';

export function house(kind: string, lit: boolean): Pix {
  const o = HOUSES[kind], p = new Pix(100, 90), wall = 52, eave = 50, glass = C(lit ? P.gold[1] : P.water[3]), shine = C(lit ? P.gold[0] : P.water[1]), panes: [number, number, number, number][] = [];
  if (o.wall === 'logs') { // round logs, their cut ends showing at the corners
    for (let y = wall; y < 88; y++) { const j = (y - wall) % 6; p.rect(6, y, 88, 1, at(P.wood, j === 0 ? 0 : j < 4 ? 1 : j === 4 ? 2 : 3)); }
    for (let y = wall; y < 86; y += 6) for (const x of [4, 91]) { p.rect(x, y, 5, 5, at(P.wood, 2)); p.rect(x + 1, y + 1, 3, 3, at(P.wood, 0)); p.dot(x + 2, y + 2, at(P.wood, 2)); }
  } else {
    p.rect(6, wall, 88, 36, at(P.wall, 1)); p.rect(6, wall, 2, 36, at(P.wall, 0)); p.rect(90, wall, 4, 36, at(P.wall, 2));
    if (o.wall === 'boards') for (let y = wall + 7; y < 86; y += 5) p.rect(8, y, 82, 1, at(P.wall, 2));
    else for (const [x, y] of [[9, 58], [34, 62], [62, 80], [86, 58], [87, 60], [10, 80]]) p.rect(x, y, 4, 1, at(P.wall, 2)); // a few cracks in the plaster
  }
  p.rect(6, 84, 88, 4, at(P.stone, 2)); p.rect(6, 84, 88, 1, at(P.stone, 1)); for (let x = 12; x < 92; x += 10) p.rect(x, 85, 1, 3, at(P.stone, 3));
  p.rect(6, wall, 88, 4, at(o.wall === 'logs' ? P.wood : P.wall, 3)); // the shadow of the roof
  const win = (x: number, w: number) => {
    p.rect(x, 61, w, 15, INKY); p.rect(x + 1, 62, w - 2, 13, at(P.wall, 0)); p.rect(x + 2, 63, w - 4, 11, glass);
    for (let k = x + 3; k < x + w - 6; k += 14) for (let i = 0; i < 5; i++) p.rect(k + i, 69 - i, 2, 1, shine);
    const bars = o.shop ? [x + (w >> 1) - 1] : [x + 7]; let from = x + 2;
    for (const b of bars) { p.rect(b, 63, 2, 11, at(P.wall, 0)); panes.push([from, 63, b - from, o.shop ? 11 : 5]); if (!o.shop) panes.push([from, 69, b - from, 5]); from = b + 2; }
    panes.push([from, 63, x + w - 2 - from, o.shop ? 11 : 5]); if (!o.shop) panes.push([from, 69, x + w - 2 - from, 5]);
    if (!o.shop) p.rect(x + 2, 68, w - 4, 1, at(P.wall, 0));
    p.rect(x - 1, 76, w + 2, 2, at(P.wood, 1)); p.rect(x - 1, 78, w + 2, 1, INKY);
    if (o.shutter) for (const k of [x - 6, x + w]) { p.rect(k, 61, 6, 15, INKY); p.rect(k + 1, 62, 4, 13, C(o.shutter[1])); for (let y = 64; y < 74; y += 3) p.rect(k + 1, y, 4, 1, C(o.shutter[2])); }
    if (o.sill === 'flowers') { for (let i = 0; i < w; i += 4) { p.rect(x + i, 74, 3, 2, at(P.leaf, 1)); p.dot(x + i + 1, 73, at(i % 8 ? P.pink : P.red, 1)); p.rect(x + i, 74, 1, 1, at(P.leaf, 0)); } }
  };
  if (o.shop) { win(11, 26); win(63, 26); } else { win(15, 16); win(69, 16); }
  const dark = o.wall === 'logs' ? P.wood[3] : P.wood[3];
  p.rect(40, 58, 20, 30, INKY); p.rect(41, 59, 18, 29, C(o.door[0])); p.rect(43, 62, 14, 26, C(o.door[1])); p.rect(43, 62, 14, 1, C(dark)); p.rect(49, 63, 1, 25, C(dark));
  p.rect(45, 65, 3, 8, C(lit ? P.gold[1] : P.water[2])); p.rect(51, 65, 3, 8, C(lit ? P.gold[1] : P.water[2])); panes.push([45, 65, 3, 8], [51, 65, 3, 8]); p.rect(54, 77, 2, 2, at(P.gold, 1));
  // the roof: rows of shingles, each lit along its upper edge, wider towards the eave
  for (let y = 6; y < eave + 3; y++) {
    const row = Math.floor((y - 6) / 6), j = (y - 6) % 6, off = Math.max(0, Math.round((26 - (y - 6)) * 0.42)), l = 2 + off, w = 96 - off * 2;
    for (let i = 0; i < w; i++) { const x = l + i, seam = (x + (row % 2) * 5) % 10 === 0; p.dot(x, y, C(o.roof[y < 8 ? 0 : y > eave ? 3 : j === 5 ? 3 : seam && j > 0 ? 2 : j === 0 || (j === 1 && (x + (row % 2) * 5) % 10 < 5) ? (x > 78 ? 1 : 0) : x > 80 ? 2 : 1])); }
  }
  if (o.chimney) { const c = o.chimney; p.rect(c, 1, 11, 13, at(P.stone, 1)); p.rect(c + 8, 1, 3, 13, at(P.stone, 2)); p.rect(c - 1, 0, 13, 3, at(P.stone, 0)); p.rect(c - 1, 2, 13, 1, at(P.stone, 3)); for (const y of [6, 10]) p.rect(c, y, 11, 1, at(P.stone, 2)); }
  if (o.shop) {
    for (let x = 6; x < 94; x++) { const s = Math.floor((x - 6) / 8) % 2, u = (x - 6) % 8; for (let y = 50; y < 60 + (u > 0 && u < 7 ? 2 : 0) + (u > 1 && u < 6 ? 1 : 0); y++) p.dot(x, y, at(s ? P.red : P.wall, y < 52 ? (s ? 1 : 0) : y > 58 ? 2 : s ? 1 : 0)); } // the awning
    for (let x = 6; x < 94; x++) for (let y = 63; y > 58; y--) if (p.at(x, y) && p.at(x, y - 1) && !p.at(x, y)) p.dot(x, y, INKY);
    p.rect(28, 20, 44, 22, INKY); p.rect(29, 21, 42, 20, at(P.wood, 0)); p.rect(31, 23, 38, 16, at(P.water, 5)); p.rect(31, 23, 38, 1, at(P.wood, 3)); // the board with a fish on it
    const big = new Pix(22, 10); stamp(big, FISH, { a: P.gold[1], b: P.gold[2], e: P.ink }, 0, 0);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 11; x++) { const c = big.at(x, y); if (c) p.rect(39 + x * 2, 26 + y * 2, 2, 2, c); }
  }
  PANES[kind] = panes;
  return outline(p);
}
