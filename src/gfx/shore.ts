// The fishing view: sky, far shore, an angler, and the water cut open so you can
// see the line go down. Also the little pictures of baits and lures.
import { SPOT_BY, TACKLE_BY, type Spot, type Time } from '../data/tackle.ts';
import { mix } from '../art/color.ts';
import { backdrop, bands } from './backdrop.ts';
import { INK, clipped, g, type Ctx } from './ui.ts';

type Shore = 'trees' | 'hills' | 'town' | 'peaks' | 'mangrove' | 'jungle' | 'palms' | 'cliffs' | 'bergs' | 'sea';
type Stand = 'dock' | 'bank' | 'boat' | 'ice';
const PLACE: Record<string, [Shore, Stand]> = {
  pond: ['trees', 'dock'], creek: ['trees', 'bank'], lake: ['hills', 'dock'], pier: ['town', 'dock'], trout: ['peaks', 'bank'], river: ['trees', 'bank'], flats: ['mangrove', 'boat'],
  jungle: ['jungle', 'boat'], reef: ['palms', 'boat'], far: ['jungle', 'bank'], kelp: ['cliffs', 'bank'], ice: ['bergs', 'ice'], blue: ['sea', 'boat'], deep: ['sea', 'boat'],
};
const SKY: Record<Time, [string, string]> = { dawn: ['#7c90cc', '#fcc890'], day: ['#58a4e8', '#c8ecfc'], dusk: ['#5c4894', '#f88c60'], night: ['#0c1434', '#2c4078'] };
/** Colour that everything is multiplied by. */
const TINT: Record<Time, string> = { dawn: '#ffdcc4', day: '', dusk: '#e4a4b4', night: '#6474b8' };
const rnd = (i: number) => { const x = Math.sin(i * 91.17 + 47.3) * 43758.5453; return x - Math.floor(x); };

function farShore(q: Ctx, kind: Shore, w: number, surf: number, night: boolean): void {
  const col = (c: string, x: number, y: number, ww: number, h: number) => { q.fillStyle = c; q.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(h)); };
  const wood = (base: number, big: number, a: string, b: string) => {
    for (let x = 0; x < w; x++) { const y = base + big * 0.5 * Math.sin(x * 0.031 + 1) + big * 0.35 * Math.abs(Math.sin(x * 0.17)) + (rnd(x >> 1) > 0.6 ? 1 : 0); col(mix(a, '#b8d8e8', 0.35), x, surf - y - 5, 1, y + 5); }
    for (let x = 0; x < w; x++) { const y = base * 0.7 + big * 0.4 * Math.sin(x * 0.05 + 4) + big * 0.4 * Math.abs(Math.sin(x * 0.23 + 1)) + (rnd(x >> 1) > 0.5 ? 1 : 0); col(a, x, surf - y, 1, y); if (rnd(x + 500) > 0.72) col(b, x, surf - y + 2 + rnd(x) * 4, 2, 1); }
  };
  if (kind === 'trees') wood(9, 8, '#3c7c48', '#5ca058');
  if (kind === 'jungle') wood(16, 12, '#286440', '#48904c');
  if (kind === 'hills') { for (let x = 0; x < w; x++) { const y = 13 + 6 * Math.sin(x * 0.024) + 3 * Math.sin(x * 0.06 + 2); col('#88a8b8', x, surf - y, 1, y); } wood(5, 4, '#447c54', '#64a060'); }
  if (kind === 'peaks') {
    for (let x = 0; x < w; x++) { const p = 30 - Math.abs(((x * 0.9 + 20) % 74) - 37) * 0.75 + rnd(x >> 2) * 2, y = Math.max(8, p); col('#7888a8', x, surf - y, 1, y); if (y > 17) col('#f0f8ff', x, surf - y, 1, Math.min(7, y - 16)); if ((x * 0.9 + 20) % 74 > 37) col('rgba(40,52,96,0.25)', x, surf - y, 1, y); }
    for (let x = 0; x < w; x += 4) { const h = 6 + rnd(x) * 7; for (let j = 0; j < h; j++) col('#2c5c4c', x - ((j % 4) + j * 0.12) / 1.6, surf - h + j, (j % 4) + j * 0.12 + 1, 1); }
  }
  if (kind === 'town') for (let x = 0, i = 0; x < w; i++) { const ww = 9 + Math.floor(rnd(i) * 11), h = 8 + Math.floor(rnd(i + 40) * 17), c = ['#a8a0b0', '#c89880', '#90a4b4', '#d0b898'][i % 4]; col(c, x, surf - h, ww, h); col(mix(c, '#202848', 0.35), x + ww - 2, surf - h, 2, h); col('#885048', x - 1, surf - h - 2, ww + 1, 2); for (let y = surf - h + 3; y < surf - 3; y += 4) for (let k = x + 2; k < x + ww - 3; k += 3) if (rnd(k * 7 + y) > 0.35) col(night ? '#f8e070' : '#687890', k, y, 1, 2); x += ww + 1; }
  if (kind === 'mangrove') { wood(8, 6, '#38785c', '#58986c'); for (let x = 0; x < w; x += 5) { col('#60503c', x, surf - 4, 1, 4); col('#60503c', x + 2, surf - 3, 1, 3); } }
  if (kind === 'palms') { for (let x = 0; x < w; x++) { const y = 4 + 2 * Math.sin(x * 0.04); col('#f0dca4', x, surf - y, 1, y); } for (let i = 0; i < 7; i++) { const x = rnd(i + 6) * w, h = 14 + rnd(i) * 9; for (let j = 0; j < h; j++) col('#8c6844', x + j * 0.2, surf - 3 - j, 2, 1); for (let k = 0; k < 6; k++) for (let j = 0; j < 8; j++) col(j % 2 ? '#3c8c4c' : '#54a858', x + h * 0.2 + Math.cos(k * 1.05) * j, surf - 3 - h + Math.sin(k * 1.05) * j * 0.45 + j * j * 0.06, 2, 1); } }
  if (kind === 'cliffs') for (let x = 0; x < w; x++) { const y = 9 + Math.floor(rnd(x >> 4) * 14) + (x % 16 < 2 ? -3 : 0) + rnd(x >> 1) * 2; col('#7c7c84', x, surf - y, 1, y); col('#5c946c', x, surf - y, 1, 2); if (x % 5 === 0) col('#60606c', x, surf - y + 4, 1, y - 4); }
  if (kind === 'bergs') for (let i = 0; i < 8; i++) { const x = rnd(i + 12) * w, h = 8 + rnd(i + 3) * 18; for (let j = 0; j < h; j++) { const ww = 4 + j * 0.9 + rnd(i * 9 + (j >> 2)) * 3; col('#f4fcff', x - ww, surf - h + j, ww * 2, 1); col('#a8d0e8', x + ww * 0.2, surf - h + j, ww * 0.8, 1); } }
}
let sky: HTMLCanvasElement | null = null, skyKey = '';
export const surfaceAt = (h: number, top: number): number => Math.round(top + (h - top) * 0.36);

/** Paints the whole view. Returns where the angler's hands are. */
export function shore(s: Spot, time: Time, w: number, h: number, top: number, t: number, left = 0): { surf: number; hand: [number, number] } {
  const surf = surfaceAt(h, top), [far, stand] = PLACE[s.id] ?? ['trees', 'bank'], key = `${s.id}${time}${w}x${h}`;
  if (key !== skyKey) {
    skyKey = key; sky = document.createElement('canvas'); sky.width = w; sky.height = surf;
    const q = sky.getContext('2d')!;
    bands(q, 0, 0, w, surf, SKY[time][0], SKY[time][1], 8);
    if (time === 'night') for (let i = 0; i < 40; i++) { q.fillStyle = i % 5 ? '#a8b8e0' : '#ffffff'; q.fillRect(Math.round(rnd(i) * w), Math.round(rnd(i + 60) * surf * 0.8), 1, 1); }
    const [sx, sy, r, c] = { dawn: [0.78, 0.68, 10, '#fff0b0'], day: [0.8, 0.3, 9, '#fffce0'], dusk: [0.7, 0.76, 11, '#ffd880'], night: [0.78, 0.3, 8, '#f0f4ff'] }[time] as [number, number, number, string];
    for (let j = -r; j <= r; j++) { const ww = Math.round(Math.sqrt(r * r - j * j)), x = Math.round(w * sx), y = Math.round(top + (surf - top) * sy) + j; q.fillStyle = c; q.fillRect(x - ww, y, ww * 2 + 1, 1); if (time === 'night') { q.fillStyle = '#c0cce8'; q.fillRect(x + 2, y, Math.max(0, ww - 2), 1); } }
    farShore(q, far, w, surf, time === 'night' || time === 'dusk');
  }
  g.drawImage(sky!, 0, 0);
  if (time !== 'night') for (let i = 0; i < 3; i++) { // clouds
    const x = Math.round(((i * 97 + t * (2 + i)) % (w + 60)) - 40), y = Math.round(top + 6 + i * 11);
    g.fillStyle = time === 'day' ? 'rgba(255,255,255,0.85)' : 'rgba(255,224,208,0.6)'; g.fillRect(x, y + 3, 30, 4); g.fillRect(x + 6, y, 14, 4); g.fillRect(x + 16, y + 1, 9, 3);
  }
  clipped({ x: 0, y: surf, w, h: h - surf }, () => { g.save(); g.translate(0, surf); backdrop(g, s.water, w, h - surf, t); g.restore(); });
  for (let x = 0; x < w; x += 2) { const y = surf + Math.round(Math.sin(x * 0.12 + t * 1.6) * 0.8 + Math.sin(x * 0.05 - t) * 0.7); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(x, y, 2, 1); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x, y + 1, 2, 2); }
  // where the angler sits
  const bob = stand === 'boat' ? Math.round(Math.sin(t * 1.3) * 1.2) : 0, ax = left + 18, ay = surf - (stand === 'boat' ? 21 : stand === 'dock' ? 26 : 23) + bob;
  if (stand === 'dock') { g.fillStyle = '#6c4c34'; for (const x of [left + 6, left + 32]) g.fillRect(x, surf - 9, 4, 44); g.fillStyle = '#4c3424'; for (const x of [left + 9, left + 35]) g.fillRect(x, surf - 9, 1, 44); g.fillStyle = '#b08458'; g.fillRect(0, surf - 11, left + 42, 4); g.fillStyle = '#7c5838'; g.fillRect(0, surf - 7, left + 42, 1); for (let x = 5; x < left + 42; x += 7) g.fillRect(x, surf - 11, 1, 4); }
  if (stand === 'bank' || stand === 'ice') {
    const [a, b, c] = stand === 'ice' ? ['#f4fcff', '#c4e0f0', '#94bcd8'] : s.id === 'kelp' ? ['#8c9098', '#686c78', '#4c505c'] : ['#74ac54', '#9c7c50', '#6c5438'];
    for (let j = 0; j < (stand === 'ice' ? 14 : 40); j++) { const ww = stand === 'ice' ? left + 46 - (j >> 2) * 2 : left + 44 - Math.round(j * j * 0.012) - (j & 3); g.fillStyle = j < 3 ? a : j % 5 === 4 ? c : b; g.fillRect(0, surf - 8 + j, ww, 1); }
  }
  if (stand === 'boat') for (let j = 0; j < 12; j++) { const x0 = left + 2 + Math.round(j * j * 0.08), x1 = left + 58 - Math.round(j * 1.1); g.fillStyle = j < 2 ? '#f8f4e8' : j < 5 ? '#c84c40' : '#8c3038'; g.fillRect(x0, surf - 6 + j + bob, x1 - x0, 1); }
  sprite(ANGLER, MAN, ax, ay);
  return { surf, hand: [ax + 11, ay + 9] };
}
/** Evening and night colour over everything drawn so far. */
export function tint(time: Time, w: number, h: number): void {
  if (!TINT[time]) return;
  g.globalCompositeOperation = 'multiply'; g.fillStyle = TINT[time]; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
}
/** A pixel curve from a to b that sags by `bend`. */
export function curve(a: [number, number], b: [number, number], bend: number, col: string, z = 1): void {
  const n = Math.max(2, Math.round(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))));
  g.fillStyle = col;
  for (let i = 0; i <= n; i++) { const k = i / n; g.fillRect(Math.round(a[0] + (b[0] - a[0]) * k), Math.round(a[1] + (b[1] - a[1]) * k + 4 * k * (1 - k) * bend), z, z); }
}
/** The rod, bent by the pull on it. Returns its tip. */
export function rod(hand: [number, number], pull: number): [number, number] {
  const tip: [number, number] = [hand[0] + 26 + Math.round(pull * 5), hand[1] - 20 + Math.round(pull * 17)];
  curve(hand, tip, -3 - pull * 7, '#30282c', 2); curve(hand, tip, -3 - pull * 7, '#c08040');
  return tip;
}

const MAN: Record<string, string> = { h: '#e0b858', d: '#a87c34', s: '#e8a878', k: '#30282c', b: '#d8503c', r: '#a83430', p: '#3c5c94', q: '#2c4470' };
const ANGLER = `
....hhhhh.......
...hhhhhhh......
.dddddddddddd...
...ksssss.......
...kssksk.......
...kssssss......
....ssss........
...bbbbbr.......
..bbbbbbbr......
..bbbbbrbbss....
..rbbbbbrrss....
..rbbbbbr.......
..pppppppppp....
..qpppppppppp...
.........qppp...
.........qppp...
..........qpp...
..........kkkk..`;
const SUIT: Record<string, string> = { k: '#20283c', n: '#3c4c70', w: '#c8f0fc', s: '#e8a878', y: '#f0c030', f: '#e86038', t: '#98a4b4' };
const DIVER = `
...............ttttt......
..........ttttttttttkkk...
.f...............nnkwwwk..
ff.kkk...knnnnnnnnnkwwwkt.
fffnnnnnnnnnnnnnnnnssssk..
.fffnnnnnnnnnnnnnnn.sss...
ff..kkk..knnnnnk..........
.f..........nnnnkss.......
..............kknnss......`;
export function sprite(map: string, col: Record<string, string>, x: number, y: number, flip = false): void {
  const rows = map.trim().split('\n'), w = Math.max(...rows.map((r) => r.length));
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (col[r[i]]) { g.fillStyle = col[r[i]]; g.fillRect(Math.round(x) + (flip ? w - 1 - i : i), Math.round(y) + j, 1, 1); } });
}
export const diver = (x: number, y: number): void => sprite(DIVER, SUIT, x, y);

/** Eleven pixels square. # main colour, o darker, + lighter, k ink, g hook, r red, w white */
const TACKLE_ART: Record<string, string> = {
  worm: '.../..##/.#++#/.#..##...g/.o...#+..g/.o....##.g/......o#.g/..##..o#.g/.#+.##o..g/.o...oo.gg/......ggg',
  cricket: '.../k........k/.k......k/..k.oo.k/...o##o/..###k##/.#+#####o/..#####oo/.k.k.k.k/k..k..k.k',
  corn: '......gg/.....g/...#+##/..#+#+##/..+#+#+#/..#+#+##/..+#+#+#/..#+#+#o/...#+#o/....oo',
  minnow: '.../.../.......##/o....####+/oo.###+++##/.oo#++++#k#/.oo#++wwww#/oo.#wwwww#/o....###/.....o',
  shrimp: '....####/..##+#+##/.#+#+#+#k#/.#+#.....#k/#+#.......k/#+#/.#+#/..#+##/...###o/....o.oo',
  squid: '.....#/....###/...##+##/..##+++##/...#+++#/...#+++#/...#k+k#/...#####/..#.#.#.#/..#.#.#.#/.#..#.#..#',
  cut: '.../.../...#####/..#+++++#/.o#+www+#/.oo#+w+##/.ooo####/..oooo.o',
  crab: '##.......##/#.#.....#.#/.##.....##/..#.....#/..#######/.##k###k##/.#+++++++#/#.#######.#/#..o...o..#/..o.....o',
  spinner: 'k/.k...++/..k.+##+/...k+###+/...k.###+/....k.##/.....k/....rkr/...rrkrr/....r.r.g/.......gg',
  crank: '.../....k..k/..#######/.##w####+#/.#kw###++#k/.##w##+++#/k.######+/..k.g...g/...g.g.g.g',
  swim: '.../......###/##..##+##k#/###.#+++++#/.####wwwww/##..#www#/##....g/......gg',
  jerk: '.../.../o...####../oo#######k#/.###+++++##/oo.wwwww##k/o........kk/..g...g/.g.g.g.g/.ggg.ggg',
  fluke: '.../#.......##/##...####k#/.####++++##/..##+++++#/.##..www/##....g/#....gg',
  plastic: '.##/#++#/#..##/....#+#/.....#+#/......#+#/.....#+#/....#+#/...#+#/....#o/.....oo',
  topwater: '.../..k#...#k/..##+++##/.####+####/.#########/##.#####.##/#..##w##..#/.#..www..#/##.......##',
  fly: '.....+/..w..+..w/..ww.+.ww/...ww#ww/....###/..#k###k#/....###/.....#..g/.....g..g/.....g.gg/......gg',
  jig: '.......k/......k/...###/..##k##/..#####g/..r###rg/.r.r.r.rg/.r.r.r..g/r..r..r.g/..g...gg/...ggg',
  skirt: '.../..###/.#k#+##/.##++#####/.#k#+##r#r#/..###.r#r#/....r#.r.r#/......#..r',
  glow: '.....k/....+#+/...+###+/...+#w#+/...+###+/...+###+/....###/....+#+/.....k/...g.g.g/....g.g',
  net: 'k/.k/..k..####/...k#w.w.#/...#.w.w.w#/...#w.w.w.#/...#.w.w.w#/....#.w.w#/.....####',
  dive: '..........k/.........k/.#######.k/#wwwwwww#k/#w+++++w#k/#w++#++w#k/#ww#.#ww#k/.##...##.k/.........k/........kk',
};
const drawn = new Map<string, HTMLCanvasElement>();
export function tackleIcon(id: string, x: number, y: number): void {
  let c = drawn.get(id);
  if (!c) {
    const main = TACKLE_BY[id].col, col: Record<string, string> = { '#': main, o: mix(main, '#201830', 0.45), '+': mix(main, '#ffffff', 0.45), k: INK, g: '#a0a8b8', r: '#e04848', w: '#ffffff' };
    c = document.createElement('canvas'); c.width = 13; c.height = 13;
    const q = c.getContext('2d')!, rows = TACKLE_ART[id].split('/'), at = (i: number, j: number) => rows[j]?.[i] !== undefined && rows[j][i] !== '.';
    for (let j = -1; j < 12; j++) for (let i = -1; i < 12; i++) { const v = rows[j]?.[i]; if (at(i, j)) { q.fillStyle = col[v]; q.fillRect(i + 1, j + 1, 1, 1); } else if (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) { q.fillStyle = INK; q.fillRect(i + 1, j + 1, 1, 1); } }
    drawn.set(id, c);
  }
  g.drawImage(c, Math.round(x), Math.round(y));
}
/** A small picture of a spot for lists: its sky, shore and water. */
export function spotThumb(id: string, w: number, h: number): HTMLCanvasElement {
  const key = `thumb${id}${w}x${h}`;
  let c = drawn.get(key);
  if (!c) {
    c = document.createElement('canvas'); c.width = w; c.height = h; drawn.set(key, c);
    const q = c.getContext('2d')!, s = SPOT_BY[id], surf = Math.round(h * 0.62), full = document.createElement('canvas');
    bands(q, 0, 0, w, surf, SKY.day[0], SKY.day[1], 4);
    full.width = w; full.height = 40;
    farShore(full.getContext('2d')!, PLACE[id]?.[0] ?? 'trees', w, 40, false);
    q.drawImage(full, 0, surf - 40);
    q.save(); q.beginPath(); q.rect(0, surf, w, h - surf); q.clip(); q.translate(0, surf); backdrop(q, s.water, w, Math.max(30, h), 0); q.restore();
    q.fillStyle = 'rgba(255,255,255,0.8)'; q.fillRect(0, surf, w, 1);
  }
  return c;
}
