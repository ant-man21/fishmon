// Underwater arenas, one per kind of water. The still parts are painted once
// per size; light shafts, bubbles and swaying weeds are drawn live.
import type { Water } from '../data/species.ts';
import { mix } from '../art/color.ts';
import type { Ctx } from './ui.ts';

interface Look { sky: [string, string]; floor: [string, string]; pad: [string, string]; rays: number; far: string; decor: ('weed' | 'coral' | 'rock' | 'lily' | 'ice' | 'vent' | 'kelp' | 'ridge')[]; motes: string }
const LOOKS: Record<Water, Look> = {
  POND: { sky: ['#a8dca0', '#4a9a7c'], floor: ['#7c8c50', '#5c6c3c'], pad: ['#a8a860', '#80844a'], rays: 0.16, far: '#3c8870', decor: ['lily', 'weed', 'weed'], motes: '#d8f0b0' },
  RIVER: { sky: ['#a8e4e0', '#4a9cac'], floor: ['#a89878', '#7c7058'], pad: ['#c8b890', '#9c8c68'], rays: 0.2, far: '#3c8898', decor: ['rock', 'weed', 'rock'], motes: '#e0f8f0' },
  LAKE: { sky: ['#98d0ec', '#3c7cac'], floor: ['#6c8464', '#4c6450'], pad: ['#94a474', '#6c8058'], rays: 0.2, far: '#30709c', decor: ['weed', 'rock', 'weed'], motes: '#d0ecf8' },
  REEF: { sky: ['#90ecec', '#38a4d4'], floor: ['#f0dca4', '#ccb480'], pad: ['#f8ecc0', '#d8c490'], rays: 0.26, far: '#3090c0', decor: ['coral', 'coral', 'rock'], motes: '#f0ffff' },
  COAST: { sky: ['#a4e4e4', '#4494bc'], floor: ['#dcc898', '#b4a074'], pad: ['#ecdcb0', '#c4b080'], rays: 0.24, far: '#3884ac', decor: ['kelp', 'rock', 'kelp'], motes: '#e8fcf8' },
  OCEAN: { sky: ['#78c8f4', '#2458a8'], floor: ['#3c70b0', '#2c5490'], pad: ['#6ca0d0', '#4878b0'], rays: 0.24, far: '#2c60ac', decor: ['ridge'], motes: '#c8e8ff' },
  DEEP: { sky: ['#24386c', '#0a1028'], floor: ['#2c3454', '#1a2038'], pad: ['#48547c', '#303a5c'], rays: 0, far: '#16203c', decor: ['vent', 'ridge', 'rock'], motes: '#7cc8d8' },
  POLAR: { sky: ['#dcf4fc', '#68a8cc'], floor: ['#a8c8dc', '#80a4c0'], pad: ['#d8ecf4', '#a8c8dc'], rays: 0.2, far: '#6ca0c4', decor: ['ice', 'rock'], motes: '#ffffff' },
};
export const ARENAS = Object.keys(LOOKS) as Water[];

const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** A vertical blend in flat bands with checkered seams, as 16-colour art does it. */
export function bands(g: Ctx, x: number, y: number, w: number, h: number, a: string, b: string, n = 7): void {
  for (let i = 0; i < n; i++) {
    const y0 = Math.round(y + (h * i) / n), y1 = Math.round(y + (h * (i + 1)) / n);
    g.fillStyle = mix(a, b, i / (n - 1));
    g.fillRect(x, y0, w, y1 - y0);
    if (i) { g.fillStyle = mix(a, b, (i - 1) / (n - 1)); for (let j = 0; j < 3; j++) for (let k = (j & 1) * (j === 2 ? 0 : 1); k < w; k += j === 2 ? 4 : 2) g.fillRect(x + k, y0 + j, 1, 1); }
  }
}
function blade(g: Ctx, x: number, y: number, h: number, col: string, dark: string, sway: number, w = 3): void {
  for (let i = 0; i < h; i++) {
    const k = i / h, dx = Math.round(Math.sin(k * 3.4 + sway) * k * 4), ww = Math.max(1, Math.round(w * (1 - k * 0.7)));
    g.fillStyle = dark; g.fillRect(x + dx, y - i, ww, 1);
    g.fillStyle = col; g.fillRect(x + dx, y - i, Math.max(1, ww - 1), 1);
  }
}
function rock(g: Ctx, x: number, y: number, r: number, a: string, b: string): void {
  for (let j = 0; j < r; j++) {
    const w = Math.round(Math.sqrt(1 - ((r - j) / r) ** 2) * r * 1.5);
    g.fillStyle = j < r * 0.35 ? mix(a, '#ffffff', 0.18) : j < r * 0.7 ? a : b;
    g.fillRect(Math.round(x - w), y - r + j, w * 2, 1);
    g.fillStyle = b; g.fillRect(Math.round(x + w * 0.45), y - r + j, Math.max(0, Math.round(w * 0.55)), 1);
  }
}
function coral(g: Ctx, x: number, y: number, h: number, col: string, i: number): void {
  const dark = mix(col, '#30204c', 0.4), arm = (x0: number, y0: number, len: number, dir: number, w: number) => {
    for (let k = 0; k < len; k++) { const X = Math.round(x0 + dir * k * 0.5), Y = Math.round(y0 - k); g.fillStyle = dark; g.fillRect(X, Y, w + 1, 1); g.fillStyle = col; g.fillRect(X, Y, w, 1); }
  };
  if (i % 2) { for (let k = -2; k <= 2; k++) arm(x + k * 2, y, h - Math.abs(k) * 3, k * 0.45, 2); }
  else { for (let j = 0; j < h * 0.7; j++) { const w = Math.round(Math.sin((j / (h * 0.7)) * 2.4 + 0.5) * h * 0.55); g.fillStyle = j % 3 === 1 ? dark : col; g.fillRect(x - w, y - j, w * 2, 1); } }
}

const cache = new Map<string, HTMLCanvasElement>();
/** Paint the arena. `pads` puts the two fighting spots on the sea floor. */
export function backdrop(g: Ctx, kind: Water, w: number, h: number, t: number, pads?: { foe: [number, number]; me: [number, number] }): void {
  const L = LOOKS[kind], key = `${kind}:${w}:${h}:${pads ? pads.foe.join() + pads.me.join() : ''}`, hz = Math.round(pads ? pads.foe[1] - 16 : h * 0.74);
  let c = cache.get(key);
  if (!c) {
    if (cache.size > 6) cache.clear();
    c = document.createElement('canvas'); c.width = w; c.height = h;
    const q = c.getContext('2d')!;
    bands(q, 0, 0, w, hz, L.sky[0], L.sky[1]);
    // far hills
    for (let x = 0; x < w; x++) {
      const y = Math.round(hz - 10 - Math.sin(x * 0.035 + kind.length) * 6 - Math.sin(x * 0.09 + 2) * 3 - (L.decor.includes('ridge') ? 8 + Math.sin(x * 0.017) * 7 : 0));
      q.fillStyle = mix(L.far, L.sky[1], 0.35); q.fillRect(x, y, 1, hz - y);
      const y2 = Math.round(hz - 3 - Math.sin(x * 0.06 + 1) * 3 - Math.sin(x * 0.14) * 1.5);
      q.fillStyle = L.far; q.fillRect(x, y2, 1, hz - y2);
    }
    if (L.decor.includes('ice')) for (let i = 0; i < 9; i++) { // ice overhead
      const x = rnd(i) * w, r = 12 + rnd(i + 20) * 20;
      for (let j = 0; j < r; j++) { const ww = Math.round((r - j) * 0.8); q.fillStyle = j < r * 0.5 ? '#f4fcff' : '#c0e0f0'; q.fillRect(Math.round(x - ww), j, ww * 2, 1); q.fillStyle = '#a0cce4'; q.fillRect(Math.round(x + ww * 0.3), j, Math.round(ww * 0.7), 1); }
    }
    if (L.decor.includes('lily')) for (let i = 0; i < 6; i++) { q.fillStyle = '#2f7448'; const x = Math.round(rnd(i + 3) * w); q.fillRect(x, 0, 22, 4); q.fillStyle = '#48985c'; q.fillRect(x + 1, 0, 20, 2); }
    bands(q, 0, hz, w, h - hz, L.floor[0], L.floor[1], 5);
    for (let i = 0; i < 46; i++) { const y = hz + 3 + rnd(i + 50) ** 0.7 * (h - hz), k = (y - hz) / (h - hz); q.fillStyle = mix(L.floor[i % 2], i % 2 ? '#ffffff' : '#101830', 0.14); q.fillRect(Math.round(rnd(i + 90) * w), Math.round(y), Math.round(3 + k * 9), 1 + Math.round(k)); }
    L.decor.forEach((d, n) => {
      for (let i = 0; i < 4; i++) {
        const x = Math.round((rnd(n * 13 + i * 7 + kind.length) * 1.1 - 0.05) * w), y = hz + Math.round(rnd(n * 5 + i) * 8), r = 5 + rnd(i + n * 3) * 9;
        if (d === 'rock') rock(q, x, y + 3, r, mix(L.floor[1], '#404858', 0.45), mix(L.floor[1], '#202838', 0.6));
        if (d === 'coral') coral(q, x, y + 2, 11 + r, ['#f07890', '#f0a040', '#b070d8', '#f0e070', '#58c8a0'][(i + n * 2) % 5], i + n);
        if (d === 'vent' && i < 3) { for (let j = 0; j < 16 + r; j++) { const ww = 5 + Math.round((1 - j / 26) * 5); q.fillStyle = '#20243c'; q.fillRect(x - ww, y - j, ww * 2, 1); q.fillStyle = '#343a58'; q.fillRect(x - ww, y - j, 3, 1); } q.fillStyle = '#f08030'; q.fillRect(x - 3, y - Math.round(16 + r), 6, 2); }
      }
    });
    if (pads) for (const [[x, y], rx, ry] of [[pads.foe, 50, 10], [pads.me, 68, 13]] as [[number, number], number, number][]) {
      const oval = (dy: number, kx: number, ky: number, col: string) => { q.fillStyle = col; for (let j = -ry; j <= ry; j++) { const ww = Math.round(Math.sqrt(Math.max(0, 1 - (j / (ry + 0.5)) ** 2)) * rx * kx); q.fillRect(x - ww, y + dy + Math.round(j * ky), ww * 2, 1); } };
      oval(3, 1, 1, L.pad[1]); oval(2, 1, 1, L.pad[1]); oval(0, 1, 1, L.pad[0]); oval(-1, 0.86, 0.8, mix(L.pad[0], '#ffffff', 0.22));
    }
    cache.set(key, c);
  }
  g.drawImage(c, 0, 0);
  // live: a distant shoal, light, smoke, weeds, drifting specks
  const far = mix(L.far, L.sky[1], 0.2), sx = w + 60 - ((t * 7) % (w + 160)), sy = Math.round(hz * 0.42);
  g.fillStyle = far; g.globalAlpha = 0.6;
  for (let i = 0; i < 13; i++) {
    const x = Math.round(sx + rnd(i + 3) * 70), y = Math.round(sy + rnd(i + 17) * 34 + Math.sin(t * 1.3 + i) * 2), z = 2 + (i % 3), f = Math.floor(t * 4 + i) % 2;
    g.fillRect(x, y, z * 2, z >> 1 || 1); g.fillRect(x + 1, y - 1, z * 2 - 2, (z >> 1) + 2); g.fillRect(x + z * 2, y - 1 + f, 2, (z >> 1) + 1);
  }
  g.globalAlpha = 1;
  if (L.rays) for (let i = 0; i < 4; i++) {
    const x = ((i + 0.5) / 4) * w + Math.sin(t * 0.25 + i * 2) * 14, a = L.rays * (0.55 + 0.45 * Math.sin(t * 0.7 + i * 1.7));
    g.fillStyle = `rgba(255,255,240,${(a * 0.55).toFixed(3)})`;
    for (let y = 0; y < hz; y += 2) g.fillRect(Math.round(x - y * 0.32), y, Math.round(9 + y * 0.09), 2);
  }
  if (L.decor.includes('vent')) for (let i = 0; i < 18; i++) { const k = (t * 0.25 + rnd(i)) % 1, v = i % 3, x = Math.round((rnd(v * 7 + kind.length) * 1.1 - 0.05) * w), r = 5 + rnd(v) * 9; g.fillStyle = `rgba(120,124,160,${(0.5 * (1 - k)).toFixed(2)})`; const z = 2 + Math.round(k * 5); g.fillRect(Math.round(x + Math.sin(k * 6 + i) * 4 * k - z / 2), Math.round(hz - 14 - r - k * 60), z, z); }
  L.decor.forEach((d, n) => {
    if (d !== 'weed' && d !== 'kelp') return;
    for (let i = 0; i < 7; i++) {
      const x = Math.round(rnd(n * 31 + i * 3 + 1) * w), H = d === 'kelp' ? hz * 0.55 + rnd(i + n) * hz * 0.4 : 12 + rnd(i + n * 9) * 18, c0 = d === 'kelp' ? '#6c8c34' : '#4c9c50';
      blade(g, x, hz + 4, Math.round(H), c0, mix(c0, '#103048', 0.45), t * 1.1 + i + n, d === 'kelp' ? 5 : 3);
    }
  });
  g.fillStyle = L.motes;
  for (let i = 0; i < 22; i++) {
    const down = kind === 'DEEP' ? 1 : -1, k = (t * (0.02 + rnd(i) * 0.03) + rnd(i + 5)) % 1;
    g.globalAlpha = 0.25 + 0.5 * rnd(i + 9);
    g.fillRect(Math.round(rnd(i + 30) * w + Math.sin(t * 0.6 + i) * 5), Math.round((down > 0 ? k : 1 - k) * h), rnd(i + 40) > 0.75 ? 2 : 1, rnd(i + 40) > 0.75 ? 2 : 1);
  }
  g.globalAlpha = 1;
}
