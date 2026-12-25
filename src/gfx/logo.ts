// The name of the game in chunky letters: gradient, highlight, thick outline.
import { TALL, text, width } from './font.ts';
import { silhouette } from './sprites.ts';

const made = new Map<number, HTMLCanvasElement>();
/** FISHMON with every dot of the letters `k` pixels large: 5 for the title, 2 for a button. */
export function logo(k = 5): HTMLCanvasElement {
  let c = made.get(k); if (c) return c;
  const s = 'FISHMON', w = width(s, TALL) * k, h = 7 * k, a = document.createElement('canvas'), edge = k > 3 ? 3 : 1, low = k > 3 ? 5 : 2;
  a.width = w; a.height = h;
  const q = a.getContext('2d')!;
  q.imageSmoothingEnabled = false;
  text(q, s, 0, 0, '#ffffff', { scale: k });
  q.globalCompositeOperation = 'source-atop';
  ['#fff8b8', '#ffe868', '#ffd040', '#ffb428', '#f89020', '#f07020', '#e05820'].forEach((col, i) => { q.fillStyle = col; q.fillRect(0, i * k, w, k); });
  if (k > 3) for (let x = 0; x < w; x++) { const y = 17 + Math.round(Math.sin(x * 0.09) * 3); q.fillStyle = 'rgba(255,255,255,0.35)'; q.fillRect(x, y, 1, 2); }
  c = document.createElement('canvas'); c.width = w + edge * 2 + 4; c.height = h + low + edge * 2 + 3;
  const o = c.getContext('2d')!, dark = silhouette(a, '#1c2c5c'), mid = silhouette(a, '#2c64a8'), X = edge + 2, Y = edge + 1;
  for (let y = 0; y <= low; y++) for (const [dx, dy] of k > 3 ? [[-3, -1], [3, -1], [-2, -3], [2, -3], [0, -3], [-3, 1], [3, 1], [-2, 3], [2, 3], [0, 3]] : [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) o.drawImage(dark, X + dx, Y + dy + y);
  for (let y = 1; y < low; y++) o.drawImage(mid, X, Y + y);
  o.drawImage(a, X, Y);
  made.set(k, c); return c;
}
