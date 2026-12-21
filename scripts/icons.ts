// Draws the home-screen icons from a fish in the game: node scripts/icons.ts [fish-id]
import { mkdirSync } from 'node:fs';
import { renderFish } from '../src/art/render.ts';
import { mix } from '../src/art/color.ts';
import { DEX } from '../src/battle/mon.ts';
import { Canvas } from './png.ts';

const id = process.argv[2] ?? 'largemouth-bass', rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
mkdirSync('public/icons', { recursive: true });
function icon(file: string, n: number, k: number, px: number): void {
  const data = new Uint8Array(n * n * 4), put = (x: number, y: number, c: string) => { if (x >= 0 && y >= 0 && x < n && y < n) data.set([...rgb(c), 255], (y * n + x) * 4); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const b = Math.floor((y / n) * 6), ray = Math.floor((x + y * 0.4) / 9) % 3 === 0 && y < n * 0.75;
    let c = mix('#a4e4f4', '#2464a8', Math.min(1, b / 5));
    if (ray) c = mix(c, '#ffffff', 0.22 * (1 - y / n));
    if (y > n * 0.84 + Math.sin(x * 0.3) * 1.2) c = y > n * 0.92 ? '#c8a868' : '#ecd494';
    put(x, y, c);
  }
  for (const [x, y, r] of [[0.2, 0.24, 3], [0.29, 0.14, 2], [0.8, 0.2, 2]] as const) for (let a = 0; a < 40; a++) put(Math.round(x * n + Math.cos(a / 6.4) * r), Math.round(y * n + Math.sin(a / 6.4) * r), '#ffffff');
  const s = renderFish(DEX[id].art, { view: 'front', phase: 0, gape: 16, px, w: n, h: n });
  for (let i = 0; i < n * n; i++) if (s.data[i * 4 + 3]) data.set(s.data.slice(i * 4, i * 4 + 4), i * 4);
  const c = new Canvas(n * k, n * k, [36, 100, 168]);
  c.blit({ w: n, h: n, data }, 0, 0, k);
  c.save(`public/icons/${file}`);
}
icon('icon-192.png', 64, 3, 60);
icon('icon-512.png', 64, 8, 60);
icon('icon-maskable-512.png', 64, 8, 46);
icon('apple-touch-icon.png', 60, 3, 55);
