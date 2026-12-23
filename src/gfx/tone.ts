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
  snow: ['#ffffff', '#e8f4fc', '#c4dcf0', '#94b8dc'],
  ice: ['#e4f8fc', '#c4e8f8', '#a0d0ec', '#70a8d4'],
  clay: ['#fcd0a0', '#ec9c6c', '#c86c50', '#8c4448'],
  iron: ['#c4ccd8', '#8890a8', '#5c6480', '#40485c'],
  work: ['#fce090', '#f8b038', '#dc7c28', '#94482c'],
};
/** The same map in other climates: a few rows of the palette change, and nothing else. That is what keeps them in one style. */
export type Clime = 'mountain' | 'rain' | 'north' | 'snow' | 'muddy' | 'marsh' | 'beach';
const SWAP: Record<Clime, { grass?: string[]; sun?: string[]; leaf?: string[]; water?: string[]; path?: string[] }> = {
  mountain: { grass: ['#c4e088', '#a4c868', '#80ac54', '#587c44', '#3c5c40'], sun: ['#b4d474'], leaf: ['#98cc80', '#5ca060', '#347858', '#205848', '#183c40'], water: ['#f0fcfc', '#b0ecec', '#74d0d8', '#4cb0c8', '#348cb0', '#286890'], path: ['#fce4c0', '#f0cca0', '#d8a47c', '#ac7458'] },
  rain: { grass: ['#98d098', '#6cb078', '#509864', '#347858', '#20544c'], sun: ['#7cbc84'], leaf: ['#90cc84', '#4ca068', '#2c7858', '#1c5850', '#143c40'], water: ['#e8f4f4', '#a8d0d4', '#78b0bc', '#5894a8', '#40748c', '#305874'], path: ['#dcd4b8', '#c0b498', '#9c8c74', '#74645c'] },
  north: { grass: ['#b8dc90', '#8cc070', '#68a464', '#44805c', '#2c5c50'], sun: ['#a0cc7c'], leaf: ['#8cc48c', '#509870', '#30745c', '#205450', '#183c44'], water: ['#e8f8fc', '#98d0ec', '#5ca8d8', '#3c84c0', '#2c64a0', '#204c80'] },
  snow: { grass: ['#ffffff', '#ecf6fc', '#cce0f4', '#a4c4e4', '#6c94c4'], sun: ['#ffffff'], leaf: ['#a4d4c4', '#5c9c94', '#387878', '#285c68', '#1c404c'], water: ['#f0fcfc', '#a0d4ec', '#64a8d4', '#4488c0', '#306ca4', '#245084'], path: ['#f4f0f0', '#d8dce8', '#b4c0d4', '#8898b8'] },
  muddy: { grass: ['#c0e070', '#9ccc58', '#78b04c', '#549048', '#386844'], sun: ['#acd864'], leaf: ['#b4dc64', '#7cbc4c', '#509848', '#347044', '#244c3c'], water: ['#f8f0dc', '#e0cca0', '#c4a878', '#ac8c60', '#907050', '#745844'] },
  marsh: { grass: ['#ccd874', '#a8bc58', '#84a04c', '#5c7c44', '#40583c'], sun: ['#b8c864'], leaf: ['#bccc70', '#84a450', '#5c8448', '#406440', '#2c4838'], water: ['#ecf0cc', '#bccc90', '#90b074', '#70945c', '#54784c', '#40603f'], path: ['#f0dcb0', '#d8bc8c', '#b49468', '#80644c'] },
  beach: { grass: ['#c8ec78', '#98d460', '#70b854', '#4c944c', '#2c6c48'], leaf: ['#bcec70', '#78cc58', '#44a450', '#287c4c', '#1c5448'], water: ['#ffffff', '#c0f8ec', '#80ece0', '#50d4d4', '#34b4cc', '#248cb4'], path: ['#fff8dc', '#fce8b8', '#ecc890', '#c89868'] },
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
const maps = new Map<string, Map<number, number>>();
/** Which colour becomes which in this climate. */
export function swap(c: Clime): Map<number, number> {
  let m = maps.get(c);
  if (!m) { maps.set(c, (m = new Map())); for (const [k, row] of Object.entries(SWAP[c]) as [keyof typeof P, string[]][]) row.forEach((q, i) => m!.set(at(P[k] as string[], i), C(q))); }
  return m;
}
/** Paints something in the colours of a climate, or a part of its rows. */
export function tint(p: Pix, c?: Clime, from = 0, to = p.h): Pix { if (c) { const m = swap(c); for (let n = from * p.w; n < to * p.w; n++) { const q = m.get(p.d[n]); if (q !== undefined) p.d[n] = q; } } return p; }
/** One colour of the map as it looks in a climate. */
export const hue = (row: 'grass' | 'water', i: number, c?: Clime): string => (c && SWAP[c][row]?.[i]) || P[row][i];
