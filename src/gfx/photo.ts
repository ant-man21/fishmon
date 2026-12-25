// A picture of a big catch: the small angler at the water where it was caught,
// with the fish held up high, a giant laid out beside them, or, on a dive, the
// two of them under water.
import { timeAt, type Photo } from '../battle/fishing.ts';
import { SPOT_BY } from '../data/tackle.ts';
import { photoPx } from '../art/size.ts';
import { backdrop } from './backdrop.ts';
import { diverArt } from './dive.ts';
import { LIGHT } from './land.ts';
import { swimming } from './sprites.ts';
import { shoreline } from './stand.ts';
import { FEET, HANDS, cheer } from './walker.ts';
import { INK, box, clipped, g, type Rect } from './ui.ts';

/** From this length on nobody lifts it any more. */
export const HEAVY = 1.5;
const COLD = ['frozen', 'ice'];
/** Where a fish begins and ends in its picture: the lowest point over the hands, and its first and last column. */
const seen = new WeakMap<HTMLCanvasElement, { low: number; from: number; to: number; deep: number }>();
function ink(c: HTMLCanvasElement): { low: number; from: number; to: number; deep: number } {
  let q = seen.get(c); if (q) return q;
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data, on = (x: number, y: number): boolean => d[(y * c.width + x) * 4 + 3] > 0; q = { low: 0, from: c.width, to: 0, deep: 0 };
  for (let x = 0; x < c.width; x++) for (let y = 0; y < c.height; y++) if (on(x, y)) { q.from = Math.min(q.from, x); q.to = Math.max(q.to, x); q.deep = Math.max(q.deep, y); if (Math.abs(x - c.width / 2) < 9) q.low = Math.max(q.low, y); }
  seen.set(c, q); return q;
}
/** Draws it in `r`. `t` stands still in the album; `hop` lifts the angler off the ground. */
export function photo(p: Photo, r: Rect, t: number, hop = 0): void {
  const time = timeAt(p.at ?? 600), big = p.m > HEAVY, w = Math.round(r.w), h = Math.round(r.h), k = Math.min(1, w / 200), long = Math.min(photoPx(p.m) * k, big || p.dive ? w - 52 * Math.max(0.8, k) : w - 16);
  if (p.dive) {
    clipped(r, () => {
      g.save(); g.translate(Math.round(r.x), Math.round(r.y)); backdrop(p.look, w, h, t);
      const c = swimming(p.sp, long, t * 0.5), d = diverArt({ tilt: 0, beat: t * 0.7, amp: 0.4 });
      if (c) g.drawImage(c, Math.round(w * 0.56 - c.width / 2), Math.round(h * 0.6 - c.height / 2)); g.drawImage(d, Math.round(w * 0.27 - d.width / 2), Math.round(h * 0.24 - d.height / 2)); g.restore();
    });
    return;
  }
  const W = Math.max(w, 210); // a small picture shows a part of the shore, not all of it squeezed together
  clipped(r, () => shoreline({ ...r, x: r.x - Math.round((W - w) * 0.36), w: W }, SPOT_BY[p.spot] ? p.spot : 'pond', p.look, time, t));
  clipped(r, () => {
    const c = swimming(p.sp, long, 0), a = cheer(LIGHT[time === 'night' ? 'day' : time], time === 'night' ? 'day' : time, COLD.includes(p.spot)), floor = Math.round(r.y + r.h - 6), q = c && ink(c), x = Math.round(r.x + (big ? Math.max(14, (w - long - 34) / 2 + 10) : Math.max(long / 2 + 5, w * 0.43))), y = floor - 1 - Math.round(hop);
    g.fillStyle = 'rgba(16,28,56,0.28)'; g.fillRect(x - 7, floor - 2, 14, 3);
    if (big && c && q) { const X = Math.round(Math.min(r.x + r.w - 5 - q.to, x + 15 - q.from)), Y = floor + 2 - q.deep; g.fillRect(X + q.from + 10, floor, q.to - q.from - 22, 3); g.drawImage(c, X, Y); }
    g.drawImage(a, x - FEET[0], y - FEET[1]);
    if (!big && c && q) g.drawImage(c, Math.round(x - c.width / 2), y - HANDS - q.low + 1);
  });
}
/** White paper round it, with room to write below. */
export function framed(p: Photo, r: Rect, t: number, foot = 6, hop = 0): void {
  g.fillStyle = 'rgba(16,24,48,0.3)'; g.fillRect(Math.round(r.x) + 2, Math.round(r.y) + 3, Math.round(r.w), Math.round(r.h));
  box(r, '#fcfaf0', INK, { lo: '#d8d4c4' }); photo(p, { x: r.x + 5, y: r.y + 5, w: r.w - 10, h: r.h - 5 - foot }, t, hop);
}
