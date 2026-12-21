// Which screen is showing, and the wave that washes between them.
import { g, view } from '../gfx/ui.ts';
import { music } from '../audio.ts';

export interface Scene {
  frame(dt: number): void;
  /** safe to reload for an update while this is showing */
  menu?: boolean;
  music?: string;
}
let cur: Scene | null = null, next: Scene | null = null, k = 0, len = 0.5;
export const scene = (): Scene | null => cur;
export const busy = (): boolean => next !== null || k > 0;

export function go(s: Scene, slow = false): void {
  if (!cur) { cur = s; if (s.music !== undefined) music(s.music); return; }
  next = s; k = 0.001; len = slow ? 1 : 0.42;
}
export function frame(dt: number): void {
  if (k > 0) {
    const was = k;
    k += dt / len;
    if (was < 0.5 && k >= 0.5 && next) { cur = next; next = null; if (cur.music !== undefined) music(cur.music); }
    if (k >= 1) k = 0;
  }
  cur?.frame(dt);
  if (k > 0) wash(k < 0.5 ? k * 2 : (k - 0.5) * 2, k >= 0.5);
}
/** A wave rises to cover the screen, then its tail drains off the top. */
function wash(q: number, out: boolean): void {
  const e = q * q * (3 - 2 * q), { w, h } = view;
  for (let x = 0; x < w; x += 2) {
    const wob = Math.sin(x * 0.05 + q * 6) * 7 + Math.sin(x * 0.13 - q * 9) * 3, y = Math.round((h + 24) * (1 - e) - 12 + wob);
    const [a, b] = out ? [0, y] : [y, h];
    if (b <= a) continue;
    g.fillStyle = '#2c74b0'; g.fillRect(x, a, 2, b - a);
    g.fillStyle = '#58a8dc'; g.fillRect(x, out ? y - 12 : y, 2, 12);
    g.fillStyle = '#b8e4f8'; g.fillRect(x, out ? y - 5 : y, 2, 5);
    g.fillStyle = '#ffffff'; g.fillRect(x, out ? y - 2 : y, 2, 2);
  }
}
