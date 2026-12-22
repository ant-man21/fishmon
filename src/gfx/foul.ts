// What a hook looks like when it caught on something: a close-up of the lure
// wrapped in weed, and the rod bent against a snag.
import type { Gunk, Snag } from '../battle/foul.ts';
import { INK, box, clipped, g, label, tiny, type Rect } from './ui.ts';
import { tackleIcon } from './shore.ts';

const WEED = ['#1c4c40', '#2c6c48', '#48944c', '#6cb454', '#a4dc68'];
/** A stem of weed slung round the lure: it bends one way and back, with a leaf now left, now right. Drawn in the lure's own big pixels. */
function strand(x: number, y: number, lean: number, thick: boolean, gone: number, t: number, len: number, col: number): void {
  const al = Math.max(0, 1 - gone * 1.8);
  if (!al) return;
  const at = (k: number): [number, number] => [Math.round(x + (k - 0.5) * len * lean + Math.sin(k * 6.28 + 0.6) * 2.4 + Math.sin(t * 1.4 + k * 4) * 0.6 + gone * 14 * lean), Math.round(y + (k - 0.5) * len + gone * gone * 90)], n = Math.ceil(len), px: [number, number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n, [q, r] = at(k), w = k < 0.12 || k > 0.88 ? 1 : thick ? 3 : 2;
    for (let j = 0; j < w; j++) px.push([q + j, r, j === 0 ? col + 1 : j === w - 1 ? col - 1 : col]);
    if (i % 7 === 3 && k < 0.9) { const s = i % 14 === 3 ? 1 : -1, e = s > 0 ? q + w : q - 1; for (const [dx, dy, c] of [[0, 0, col], [1, -1, col + 1], [2, -1, col]] as const) px.push([e + s * dx, r + dy, c]); }
  }
  g.globalAlpha = al; g.fillStyle = '#163c50'; for (const [q, r] of px) { g.fillRect(q - 1, r, 3, 1); g.fillRect(q, r - 1, 1, 3); }
  for (const [q, r, c] of px) { g.fillStyle = WEED[c]; g.fillRect(q, r, 1, 1); }
  g.globalAlpha = 1;
}
/** Weeds on the end of the line, as small as they look from the bank. `back` is the way they trail: 1 to the right, 0 straight down. */
export function weedsOn(x: number, y: number, n: number, t: number, back = 1): void {
  for (let i = 0; i < n; i++) {
    const len = 9 + ((i * 5) % 4), c = i % 2;
    for (const lay of [0, 1]) for (let j = 0; j < len; j++) {
      const w = Math.sin(t * 5 + i * 2 - j * 0.7) * (j / len) * 1.8, px = Math.round(x - 3 + ((i * 3) % 7) + (back ? j : w)), py = Math.round(y - 2 + ((i * 4) % 5) + (back ? w + j * 0.25 : j));
      if (!lay) { g.fillStyle = '#163c50'; g.fillRect(px - 1, py - 1, 3, 3); continue; }
      g.fillStyle = WEED[(j % 3 ? 2 : 3) + c]; g.fillRect(px, py, 1, 1);
      if (j % 4 === 2) g.fillRect(px + (back ? 0 : j % 8 === 2 ? 1 : -1), py + (back ? (j % 8 === 2 ? 1 : -1) : 0), 1, 1);
    }
  }
}
/** The close-up. Returns the field the strands' places are measured in. */
export function gunkView(r: Rect, q: Gunk, bait: string, t: number): Rect {
  const f: Rect = { x: r.x + 3, y: r.y + 3, w: r.w - 6, h: r.h - 6 }, k = Math.max(2, Math.round(f.h / 42)), w = Math.ceil(f.w / k), h = Math.ceil(f.h / k);
  box(r, '#f8f8e8', INK);
  clipped(f, () => {
    g.save(); g.translate(f.x, f.y); g.scale(k, k);
    ['#3484bc', '#2c74ac', '#28649c', '#205890'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, Math.round((h * i) / 4), w, h); });
    for (let i = 0; i < 5; i++) { const y = h - ((t * 3 + i * 9.7) % (h + 4)); g.fillStyle = 'rgba(232,252,252,0.5)'; g.fillRect(Math.round(w * [0.08, 0.88, 0.17, 0.78, 0.94][i] + Math.sin(t + i)), Math.round(y), 1, 1); }
    const x = Math.round(w / 2), y = Math.round(h / 2 + Math.sin(t * 2) * 0.8);
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(x, 0, 1, y - 7);
    tackleIcon(bait, x - 6, y - 6, 2);
    q.strands.forEach((s, i) => strand(x + (s.x * w) / 2, y + (s.y * h) / 2, s.a, s.left > 1, s.gone, t + i * 2, h * 0.7, i % 2 ? 2 : 3));
    g.restore();
  });
  return f;
}
/** How far the rod is bent: pull in the green. */
export function snagView(r: Rect, q: Snag): void {
  box(r, '#f8f8e8', INK);
  const X = r.x + 8, L = r.w - 16, y = r.y + 15, px = (k: number) => Math.round(L * k);
  label('Work it loose!', X, r.y + 4, INK); for (let i = 0; i < 2; i++) box({ x: r.x + r.w - 26 + i * 10, y: r.y + 4, w: 8, h: 8 }, i < q.right ? '#58c070' : '#c8d0d0', INK);
  g.fillStyle = INK; g.fillRect(X - 1, y, L + 2, 9); g.fillStyle = '#5a6478'; g.fillRect(X, y + 1, L, 7);
  const on = q.k >= q.lo && q.k <= q.hi; g.fillStyle = on ? '#70e080' : '#48a068'; g.fillRect(X + px(q.lo), y + 1, px(q.hi) - px(q.lo), 7); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(X + px(q.lo), y + 1, px(q.hi) - px(q.lo), 1);
  const nx = X + Math.min(L - 3, px(q.k)); g.fillStyle = INK; g.fillRect(nx - 1, y - 2, 5, 13); g.fillStyle = on ? '#ffffff' : '#f0b830'; g.fillRect(nx, y - 1, 3, 11);
  tiny(q.wrong ? `${3 - q.wrong} MORE WRONG PULL${q.wrong === 2 ? '' : 'S'} AND IT BREAKS` : 'PULL WHEN THE NEEDLE IS IN THE GREEN', X, y + 13, q.wrong ? '#c04030' : '#5a6478');
}
