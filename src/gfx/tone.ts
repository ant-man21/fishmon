// The colours of the map, and the dark line round everything that stands up.
import { C, type Pix } from './pix.ts';

/** The whole palette, each row from light to dark. `ink` is the outline. */
export const P = {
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
export const at = (row: string[], i: number): number => paints.get(row)![i];
export const INKY = C(P.ink);
/** An outline round everything painted so far. */
export function outline(p: Pix, c = INKY): Pix {
  const s = p.d.slice(), get = (x: number, y: number) => x >= 0 && y >= 0 && x < p.w && y < p.h && s[y * p.w + x];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (!s[y * p.w + x] && (get(x - 1, y) || get(x + 1, y) || get(x, y - 1) || get(x, y + 1))) p.d[y * p.w + x] = c;
  return p;
}
