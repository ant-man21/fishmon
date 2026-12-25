// The fishing view in motion: clouds, waves, wildlife, weeds and light over the
// scenery that scenery.ts paints, and the angler with rod, line and catch.
// Also the little pictures of baits and lures.
import { RODS, TACKLE_BY, type Size, type Time } from '../data/tackle.ts';
import { mix } from '../art/color.ts';
import { Pix, dither, graded, hash, stamp, type Grade } from './pix.ts';
import { AIR, LIT_AIR, SEA, SUN, SWAY, type Life, type Plant, type Under } from './nature.ts';
import { paint, type Painted, type Water } from './scenery.ts';
import { silhouette } from './sprites.ts';
import { INK, clipped, g } from './ui.ts';

export type { Painted } from './scenery.ts';
export type Way = 'rod' | 'net' | 'dive';
export const surfaceAt = (h: number, top: number): number => Math.round(top + (h - top) * 0.36);
const px = (c: string, x: number, y: number, w = 1, h = 1): void => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };

/** Text art as canvases, in the light of the hour. */
const cut = new Map<string, HTMLCanvasElement>();
export function art(map: string, col: Record<string, string>, key: string, G: Grade, fog = '', k = 0): HTMLCanvasElement {
  const id = `${key}${map}${Object.values(col).join('')}`;
  let c = cut.get(id);
  if (!c) { const rows = map.trim().split(/[/\n]/), p = new Pix(Math.max(...rows.map((r) => r.length)), rows.length); stamp(p, map, fog ? Object.fromEntries(Object.entries(col).map(([a, b]) => [a, mix(b, fog, k)])) : col, 0, 0); c = p.canvas(G); if (cut.size > 160) cut.clear(); cut.set(id, c); }
  return c;
}
const flipped = (c: HTMLCanvasElement, x: number, y: number, flip: boolean): void => { if (!flip) { g.drawImage(c, Math.round(x), Math.round(y)); return; } g.save(); g.translate(Math.round(x) + c.width, Math.round(y)); g.scale(-1, 1); g.drawImage(c, 0, 0); g.restore(); };

/** How far the surface is above or below its middle at x. */
export const waveAt = (p: Painted, x: number, t: number): number => { const s = p.look.swell; return p.look.iced ? 0 : Math.sin(x * 0.075 + t * 1.5) * s * 0.6 + Math.sin(x * 0.17 - t * 2.1) * s * 0.3 + Math.sin(x * 0.031 + t * 0.7) * s * 0.4; };

/** Holes in the ice: the middle, and how wide. */
export const holes: [number, number][] = [];
/** The ice on a frozen lake, open where the holes are. */
function drawLid(p: Painted): void {
  const { lid, hz, surf, w, edge } = p, y0 = hz - 3, over = surf - y0, below = lid!.height - over, dark = mix(edge[3], '#081830', 0.35), cuts = [...holes].sort((a, b) => a[0] - b[0]);
  g.drawImage(lid!, 0, 0, w, over + 1, 0, y0, w, over + 1);
  let from = 0; for (const [x, ww] of [...cuts, [w + 99, 0] as [number, number]]) { const a = Math.max(from, Math.round(x - ww / 2)); if (a > from) g.drawImage(lid!, from, over + 1, a - from, below - 1, from, surf + 1, a - from, below - 1); from = Math.max(from, Math.round(x + ww / 2)); }
  for (const [x, ww] of cuts) { // the opening seen from above, the sides of the shaft below it
    const X = Math.round(x - ww / 2); px('#b8d8f0', X - 2, surf - 4, ww + 4, 5); px('#ffffff', X - 1, surf - 5, ww + 2, 1); px(dark, X + 1, surf - 3, ww - 2, 1); px(dark, X, surf - 2, ww, 3); px(edge[1], X + 2, surf - 1, Math.max(2, ww * 0.4), 1);
    px('#e8fcff', X - 1, surf + 1, 1, below - 6); px('#5ca8d8', X + ww, surf + 1, 1, below - 6);
  }
}
/** Drilling: a tall screw that turns with your hands, and the snow it throws up. `k` from 0 to 1 is how far down it is. */
export function auger(p: Painted, x: number, k: number, t: number, on: boolean): void {
  const y = p.surf - 40 + Math.round(k * 21), c = (q: string) => graded(q, AIR[p.time]), s = on ? Math.floor(t * 14) % 4 : 0, wag = on ? [6, 3, -6, -3][s] : 6;
  px(c('#2c2434'), x - 1, y, 3, 14); px(c('#c8ccd8'), x, y, 1, 14); px(c('#2c2434'), x - 1 + Math.min(0, wag), y - 1, Math.abs(wag) + 3, 3); px(c('#e85c40'), x + wag - 1, y - 3, 4, 3);
  for (let j = 0; j < p.surf - 1 - (y + 13); j++) { const q = (j + s) % 4; px(c('#e85c40'), x - 3 + q, y + 13 + j, 4 - Math.abs(q - 1), 1); px(c('#8c2c28'), x + (q < 2 ? 2 : -3), y + 13 + j); }
  px(c('#f4faff'), x - 7, p.surf - 3 - Math.round(k * 2), 5, 2 + Math.round(k * 2)); px(c('#f4faff'), x + 4, p.surf - 2 - Math.round(k * 2), 5, 1 + Math.round(k * 2)); // the heap of shavings
  if (on) for (let i = 0; i < 9; i++) { const q = (t * 3 + i / 9) % 1, d = i % 2 ? 1 : -1; px('#ffffff', x + d * (3 + q * 13), p.surf - 3 - Math.sin(q * 3.1416) * (5 + (i % 3) * 3), i % 3 ? 1 : 2); }
}
/** The screen of a fish finder on the ice: how deep the bottom, your jig and the fish are, at their true height beside the water. */
export function finder(x: number, y0: number, y1: number, jig: number | null, fish: number | null, k: number, t: number): void {
  const H = y1 - y0; px(INK, x - 1, y0 - 9, 11, H + 14); px('#f0b838', x, y0 - 8, 9, 7); px('#182838', x, y0 - 1, 9, H + 5); px('#f8f8e8', x + 2, y0 - 6, 5, 1); px('#f8f8e8', x + 2, y0 - 4, 3, 1);
  for (let j = 0; j < 9; j++) px('#30506c', x, y0 + (H * j) / 9, 2, 1); const sweep = (t * 0.9) % 1; px('#244860', x, y0 + sweep * H, 9, 2);
  px('#f07830', x, y1, 9, 2); px('#f8b850', x, y1 + 2, 9, 1);
  if (jig !== null) px('#68f088', x + 1, y0 + jig * H - 1, 7, 2);
  if (fish !== null && (Math.floor(t * 8) % 4 || k > 0.5)) { const ww = 2 + Math.round(k * 5); px(k > 0.65 ? '#f84838' : '#f8d040', x + 4.5 - ww / 2, y0 + fish * H - 1, ww, 3); }
}
/** Animals and drifting things. The ones in the air go behind the water, the others into it. */
function life(p: Water, l: Life, n: number, t: number, scare: number): void {
  const { w, top, hz, surf, bed, time, look } = p, G = (l.kind === 'fly' || l.kind === 'float' || l.kind === 'leap' ? AIR : SEA)[time], wet = l.kind === 'shoal' || l.kind === 'drift', num = l.n ?? 1, left = l.v < 0;
  if (time === 'night' && (l.kind === 'fly' || (l.kind === 'float' && l.art[0].includes('y')))) return; // birds sleep
  const f = (i: number, rate: number) => art(l.art[Math.floor(t * rate + i * 1.7) % l.art.length], l.col, `${time}${wet ? look.water[1] : ''}`, G, wet ? look.water[1] : '', wet ? (l.kind === 'shoal' ? 0.3 : 0.18) : 0);
  if (l.kind === 'fly') for (let i = 0; i < num; i++) { const c = f(i, l.art[0].length > 30 ? 3.2 : 4.5), lap = w + 120, x = ((((t * l.v + i * (c.width + 7) + n * 71) % lap) + lap) % lap) - 60; flipped(c, x, top + (hz - top) * l.y + (i % 2 ? 6 : 0) + i * 2 + Math.sin(t * 0.8 + i) * 4, left); }
  if (l.kind === 'float') for (let i = 0; i < num; i++) { const c = f(0, 1), lap = w + 150, x = ((((t * l.v + 60 + n * 40 - Math.sign(l.v) * i * (c.width + 5)) % lap) + lap) % lap) - 40, far = c.width > 10; flipped(c, x, hz - c.height + (far ? 3 : 6) + Math.round(Math.sin(t * 1.6 + i) * 0.7), left); g.globalAlpha = 0.5; px('#ffffff', x - 1, hz + (far ? 3 : 6), c.width + 2); g.globalAlpha = 1; }
  if (l.kind === 'leap') { // a fish that jumps out there, every few seconds, each time somewhere else
    const at = (t + n * 1.7) / l.v, i = Math.floor(at), k = (at - i) * l.v / 0.9, x0 = w * (0.4 + hash(i, 7) * 0.45), side = hash(i, 8) > 0.5 ? 1 : -1; if (time === 'night' || k > 1.6) return;
    if (k < 1) { const c = f(0, 1), x = x0 + side * (k - 0.5) * 21, y = hz + 4 - Math.sin(k * 3.1416) * 13; g.save(); g.beginPath(); g.rect(0, 0, w, hz + 5); g.clip(); g.translate(Math.round(x), Math.round(y)); g.scale(side > 0 ? -1 : 1, 1); g.rotate((k < 0.33 ? 1 : k < 0.66 ? 0 : -1) * 0.6); g.drawImage(c, -4, -2); g.restore(); }
    for (const [q, d] of [[k, -1], [k - 0.85, 1]]) if (q > 0 && q < 0.6) for (let j = 0; j < 5; j++) px('#f0f8fc', x0 + side * d * 10 + (j - 2) * (1 + q * 5), hz + 4 - Math.sin((q / 0.6) * 3.1416) * (3 + (j % 2) * 3), 1, 1);
  }
  if (l.kind === 'shoal') { const lap = w + 190, cx = ((((t * l.v + n * 90 + 60) % lap) + lap) % lap) - 90, cy = surf + (bed - surf) * l.y; for (let i = 0; i < num; i++) { const s = 1 + scare * 1.6, x = cx + (hash(i, 3) - 0.5) * (22 + num * 2.6) * s + Math.sin(t * 0.7 + i) * 3, y = cy + (hash(i, 4) - 0.5) * (12 + num * 1.3) * s + Math.sin(t * 1.1 + i * 2) * 2; flipped(f(i, 7), x, y, !left); } }
  if (l.kind === 'drift') for (let i = 0; i < num; i++) { const lap = w + 110, x = ((((t * l.v * (1 + i * 0.13) + i * 77 + n * 50) % lap) + lap) % lap) - 50; flipped(f(i, l.v < 5 ? 1.6 : 2.4), x, surf + (bed - surf) * (l.y + i * 0.13) + Math.sin(t * 0.9 + i * 2) * 5, left); }
}
export function sway(list: Plant[], t: number): void { for (const q of list) g.drawImage(q.c, (Math.floor(t * 4.4 + q.ph) % SWAY) * q.w, 0, q.w, q.h, q.x, q.y, q.w, q.h); }

/** What moves in the water: light, shoals, plants, smoke, specks and bubbles. */
export function underwater(p: Water, t: number, scare = 0, shoals = true): void {
  const { w, h, surf, bed, look, time } = p, night = time === 'night';
  if (p.net.length) { g.globalAlpha = 0.9; g.drawImage(p.net[Math.floor(t * 6) % p.net.length], 0, bed + 2); g.globalAlpha = 1; }
  if (shoals) look.life.forEach((l, i) => { if (l.kind === 'shoal' || l.kind === 'drift') life(p, l, i, t, scare); });
  if (!night && look.rays) for (let i = 0; i < 4; i++) { g.globalAlpha = Math.min(1, look.rays * (time === 'day' ? 0.85 : 0.6)) * (0.55 + 0.45 * Math.sin(t * 0.6 + i * 1.9)); g.drawImage(p.shaft, Math.round(w * (0.2 + i * 0.24) - 20 + Math.sin(t * 0.22 + i * 2) * 11), surf); } g.globalAlpha = 1;
  sway(p.plants, t);
  if (look.vents) for (const [x, d] of look.vents) for (let i = 0; i < 6; i++) { const k = (t * 0.16 + i / 6 + x) % 1, z = 2 + Math.round(k * 5); g.globalAlpha = 0.42 * (1 - k); px(i % 2 ? '#5c6480' : '#444c68', x * w + Math.sin(k * 7 + i) * 4 * k - z / 2 + k * 7, bed - d - k * (bed - surf) * 0.55, z, z); } g.globalAlpha = 1;
  for (let i = 0; i < 20; i++) { const down = look.dark ? 1 : -1, k = (t * (0.016 + hash(i) * 0.024) + hash(i, 5)) % 1; g.globalAlpha = (0.2 + 0.45 * hash(i, 9)) * (look.dark || night ? 0.6 + 0.4 * Math.sin(t * 2 + i) : 1); px(look.motes, hash(i, 30) * w + Math.sin(t * 0.6 + i) * 5, surf + (down > 0 ? k : 1 - k) * (h - surf), hash(i, 40) > 0.8 ? 2 : 1, hash(i, 40) > 0.8 ? 2 : 1); }
  g.globalAlpha = 1;
  for (let v = 0; v < 2; v++) { const x = w * (0.33 + v * 0.36 + hash(v, p.id.length) * 0.12), k0 = t * 0.23 + v * 0.5; if (k0 % 1 < 0.75) for (let i = 0; i < 5; i++) { const k = (k0 % 1) / 0.75 - i * 0.07; if (k > 0) { g.globalAlpha = 0.7 * (1 - k * 0.6); px('#e8fcff', x + Math.sin(k * 14 + i) * 2.4, bed - k * (bed - surf - 4), i === 1 && k > 0.4 ? 2 : 1, i === 1 && k > 0.4 ? 2 : 1); } } } // air from the floor
  g.globalAlpha = 1;
}
/** Everything behind the fish. `scare` from 0 to 1 scatters the shoals. */
export function shoreBack(id: string, time: Time, w: number, h: number, top: number, t: number, left: number, scare = 0, line = surfaceAt(h, top), more?: (u: Under) => void): Painted {
  const p = paint(id, time, w, h, top, left, line, false, more), { surf, hz, anchor: a, look } = p, night = time === 'night';
  g.drawImage(p.sky, 0, 0);
  if (night) for (let i = 0; i < 9; i++) if (Math.sin(t * 1.7 + i * 2.3) > 0.55) px('#ffffff', hash(i, 1) * w, hash(i, 2) * hz * 0.85);
  if (night && t % 13 < 0.5) { const k = (t % 13) / 0.5, x = w * (0.2 + hash(Math.floor(t / 13)) * 0.5); for (let i = 0; i < 9; i++) { g.globalAlpha = (1 - i / 9) * (1 - k * 0.6); px('#f0f8ff', x + k * 46 - i * 2, top + 7 + k * 15 - i * 0.65, 2); } g.globalAlpha = 1; }
  for (const c of p.clouds) g.drawImage(c.c, Math.round(((c.x + t * c.v) % (w + 100)) - 90), Math.round(c.y));
  look.life.forEach((l, i) => { if (l.kind === 'fly' && l.y < 0.3) life(p, l, i, t, 0); });
  if (a.train && t % 46 < 24) { const x = w + 30 - (t % 46) * 12, y = a.train[1]; for (let i = 0; i < 6; i++) { px(graded(i ? ['#b05848', '#4c7898', '#c09048'][i % 3] : '#484c5c', AIR[time]), x + i * 11, y - 6, 10, 6); px(night ? '#fce078' : graded('#d0dce4', AIR[time]), x + i * 11 + 2, y - 5, 6, 2); } }
  g.drawImage(p.far, 0, 0);
  if (a.mill) for (let i = 0; i < 8; i++) { const an = t * 1.1 + i * 0.785; for (let r = 1; r < 6; r++) px(graded(i % 2 ? '#d8dce4' : '#a4acb8', AIR[time]), a.mill[0] + Math.cos(an) * r, a.mill[1] + Math.sin(an) * r); }
  if (a.wheel) { const [x, y] = a.wheel, c = (q: string) => graded(q, AIR[time]); for (let i = 0; i < 40; i++) { const an = i * 0.157; px(c('#6c4830'), x + Math.cos(an) * 9, y + Math.sin(an) * 9, 2, 2); } for (let i = 0; i < 8; i++) { const an = t * 0.7 + i * 0.785; for (let r = 1; r < 11; r++) px(c(r > 8 ? '#a87c50' : '#84603c'), x + Math.cos(an) * r, y + Math.sin(an) * r, r > 8 ? 2 : 1, r > 8 ? 2 : 1); } }
  if (a.smoke) for (let i = 0; i < 5; i++) { const k = (t * 0.22 + i / 5) % 1; g.globalAlpha = 0.5 * (1 - k); const z = 2 + Math.round(k * 3); px('#e8ecf0', a.smoke[0] + Math.sin(k * 5 + i) * 2 + k * 9, a.smoke[1] - k * 17, z, z); } g.globalAlpha = 1;
  for (const q of ['falls', 'falls2', 'falls3']) if (a[q]) { const [x, y] = a[q], [ww, H] = a[`${q}Size`] ?? [2, 17], n = 5 + ww * 2; for (let i = 0; i < n; i++) { const k = (t * 1.6 + hash(i, x)) % 1; px('#ffffff', x - ww + hash(i, 2) * ww * 2, y - H + k * H, 1, 2); } g.globalAlpha = 0.5; for (let i = 0; i < 3 + ww; i++) px('#ffffff', x - ww - 4 + ((i * 5 + t * 9) % (ww * 2 + 8)), y - 1 - (i % 3), 3, 2); g.globalAlpha = 1; }
  look.life.forEach((l, i) => { if (l.kind === 'fly' && l.y >= 0.3) life(p, l, i, t, 0); });
  // the surface: far shore mirrored in it, glitter under the sun
  const H = surf - hz;
  if (look.iced) { if (p.near) g.drawImage(p.near, 0, 0); drawLid(p); }
  else { g.drawImage(p.strip, 0, hz);
  for (let r = 0; r < H; r++) { g.globalAlpha = 0.5 * (1 - (r / H) * 0.75); g.drawImage(p.far, 0, Math.max(0, hz - 2 - Math.round(r * 2.4)), w, 1, Math.round(Math.sin(t * 2.2 + r * 1.3) * (0.4 + r * 0.3)), hz + r, w, 1); }
  const [, , , core, rim] = SUN[time];
  if (!look.grey || night) for (let i = 0; i < 13; i++) { const r = i % H, on = Math.floor(t * 4 + i * 1.7) % 3; if (on) { g.globalAlpha = night ? 0.6 : 0.8; px(on === 1 ? core : rim, p.sun[0] + Math.sin(i * 2.7 + Math.floor(t * 2 + i)) * (2 + r * 1.3) - 2, hz + r, 2 + (i % 4)); } }
  for (let i = 0; i < 12; i++) { const k = (t * 0.45 + hash(i, 5)) % 1, al = Math.sin(k * 3.1416); g.globalAlpha = al * 0.55; px('#ffffff', hash(i, Math.floor(t * 0.45 + hash(i, 5))) * w, hz + 1 + hash(i, 6) * (H - 2), 3 + (i % 3) * 2); }
  g.globalAlpha = 1;
  if (a.surge) { const k = (t % 4.6) / 1.3; if (k < 1) for (let i = 0; i < 15; i++) { const up = Math.sin(Math.min(1, k * (0.8 + hash(i, 2) * 0.5)) * 3.1416) * (6 + hash(i) * 13); px('#f0f8fc', a.surge[0] - 6 + i * 1.3 + (hash(i, 3) - 0.5) * 8 * k, a.surge[1] - up, i % 3 ? 1 : 2, 2); } }
  look.life.forEach((l, i) => { if (l.kind === 'float' || l.kind === 'leap') life(p, l, i, t, 0); });
  if (p.near) g.drawImage(p.near, 0, 0); }
  // the water itself
  g.drawImage(p.water, 0, surf);
  clipped({ x: 0, y: surf, w, h: h - surf }, () => {
    underwater(p, t, scare);
  });
  return p;
}
/** What lies over the fish: the cut edge of the water, near plants, lamps. */
export function shoreFront(p: Painted, t: number): void {
  const { surf, w, h, look, edge, left, time } = p, from = look.stand === 'bank' ? left + 35 : look.stand === 'ice' && !look.iced ? left + 42 : 0;
  if (p.glints.length && !look.iced) g.drawImage(p.glints[Math.floor(t * 6) % p.glints.length], 0, surf + 2);
  if (look.iced) drawLid(p); else for (let x = from & ~1; x < w; x += 2) {
    const v = waveAt(p, x, t), y = Math.round(surf + v), up = waveAt(p, x + 3, t) < v;
    if (y > surf) px(edge[2], x, surf, 2, y - surf);
    g.globalAlpha = 0.5; px(edge[1], x, y + 1, 2, 2); g.globalAlpha = 0.25; px(edge[1], x, y + 3, 2, 2); g.globalAlpha = 1;
    px(up || look.swell < 1 ? edge[0] : edge[1], x, y, 2, 1);
    if (look.swell > 2 && v < -look.swell * 0.75) px(edge[0], x, y - 1, 2, 1); // white caps
  }
  if (from) { g.globalAlpha = 0.7; const k = Math.round(Math.sin(t * 1.7) * 1.5); px('#ffffff', from - 1, surf - 1 + (k > 0 ? 1 : 0), 5 + k, 1); g.globalAlpha = 1; }
  look.lily?.forEach((x, i) => { // floating leaves
    const X = x * w, y = surf + waveAt(p, X, t), c = (q: string) => graded(q, AIR[time]), r = 6 + (i % 2) * 3, pet = look.petal ?? '#f890b8'; px(c('#2c6c3c'), X - r, y - 1, r * 2, 2); px(c('#58ac50'), X - r + 1, y - 2, r * 2 - 2); px(c('#84cc64'), X - r + 2, y - 2, r); px(c('#2c6c3c'), X + 1, y - 2, 2);
    if (i % 2 === 0) { px(c(pet), X - 3, y - 4, 5, 2); px(c(mix(pet, '#ffffff', 0.5)), X - 2, y - 5, 3, 2); px(c('#f8e078'), X - 1, y - 4); }
    if (i === 1 && look.frog) { px(c('#3c8c3c'), X - 5, y - 5, 5, 3); px(c('#78c850'), X - 4, y - 5, 3, 1); px(c('#3c8c3c'), X - 2, y - 7, 2, 2); px('#101820', X - 1, y - 7); if (t % 3 < 0.5) px(c('#c8e898'), X, y - 4, 2, 2); }
  });
  look.foam?.forEach((x, i) => { // white water that boils over the stones
    for (let j = 0; j < 11; j++) { const k = (t * (0.9 + hash(j, i) * 0.7) + hash(j, i + 3)) % 1, X = x * w - 11 + hash(j, i + 6) * 20 + k * 9 * Math.sign(look.flow ?? 1), y = surf - Math.sin(k * 3.1416) * (2 + hash(j, i + 9) * 4); px(j % 3 ? edge[0] : edge[1], X, y, 2 + (j % 3), 2); }
    g.globalAlpha = 0.5; for (let j = 0; j < 6; j++) { const k = (t * 0.8 + j / 6) % 1; px(edge[0], x * w - 9 + hash(j, i) * 18 + k * 10, surf + 2 + k * 12, 2 - (j % 2), 1); } g.globalAlpha = 1;
  });
  if (look.flow) { for (let i = 0; i < 16; i++) { const v = look.flow * (26 + hash(i, 2) * 30), x = ((hash(i, 1) * (w + 80) + t * v) % (w + 80) + w + 80) % (w + 80) - 40, y = surf + 5 + hash(i, 3) * (h - surf) * 0.55; g.globalAlpha = 0.24 * (1 - hash(i, 3) * 0.6); px(edge[0], x, y, 9 + hash(i, 4) * 13, 1); } g.globalAlpha = 1; }
  if (look.air === 'rain') rain(p, t);
  else if (look.air) for (let i = 0; i < (look.air === 'snow' ? 34 : 11); i++) { const snow = look.air === 'snow', k = (t * (snow ? 0.07 + hash(i) * 0.06 : 0.05 + hash(i) * 0.05) + hash(i, 5)) % 1, x = ((hash(i, 6) * w - t * (snow ? 5 : 11) + Math.sin(t * 1.3 + i * 2) * 9) % w + w) % w, y = p.top + k * (surf - p.top), c = snow ? '#ffffff' : look.air === 'petals' ? ['#fcb8d0', '#f890b0'][i % 2] : ['#e8903c', '#d85c38', '#e8c048'][i % 3]; px(snow ? c : graded(c, AIR[time]), x, y, snow ? 1 + (i % 4 === 0 ? 1 : 0) : Math.floor(t * 4 + i) % 2 ? 2 : 3, snow ? 1 + (i % 4 === 0 ? 1 : 0) : Math.floor(t * 4 + i) % 2 ? 2 : 1); }
  if (look.mist) for (let i = 0; i < 9; i++) { const y = surf - 2 - i * 3.4, x = ((hash(i, 4) * w + t * (2 + hash(i) * 3)) % (w + 120)) - 60; g.globalAlpha = look.mist * 0.2 * (1 - i / 10) * (0.8 + 0.2 * Math.sin(t * 0.5 + i)); px(graded('#f0f8fc', AIR[time]), x - 40, y, 130, 3); px(graded('#f0f8fc', AIR[time]), x - w * 0.6, y + 2, 90, 2); } g.globalAlpha = 1;
  clipped({ x: 0, y: surf, w, h: h - surf }, () => sway(p.front, t * 0.8));
}
/** Rain: near drops long and fast, far ones short; rings on the water and little crowns where they hit. */
function rain(p: Painted, t: number): void {
  const { w, top, hz, surf, time } = p, n = Math.round(w * 0.24), H = surf - top + 12;
  for (let i = 0; i < n; i++) { const near = i % 3 === 0, k = (t * (near ? 2.3 : 1.5) * (0.9 + hash(i, 4) * 0.2) + hash(i, 5)) % 1, y = top - 12 + k * H, x = (((hash(i, Math.floor(t * (near ? 2.3 : 1.5) + hash(i, 5))) * (w + 40) - k * 24) % w) + w) % w; g.globalAlpha = near ? 0.6 : 0.34; const c = graded('#e0f0fc', AIR[time]); for (let j = 0; j < (near ? 3 : 2); j++) px(c, x + j, y - j * 3, 1, 3); }
  for (let i = 0; i < n * 0.4; i++) { const a = t * 1.7 + hash(i, 9), k = a % 1, x = hash(i, Math.floor(a)) * w, y = hz + 1 + hash(i, Math.floor(a) + 5) * (surf - hz - 2), r = 1 + k * 4; g.globalAlpha = 0.75 * (1 - k); px('#ffffff', x - r, y, r * 2, 1); if (k > 0.35) { g.globalAlpha *= 0.6; px('#ffffff', x - r + 1, y - 1, r * 2 - 2, 1); } }
  g.globalAlpha = 0.85; for (let i = 0; i < n * 0.3; i++) { const a = t * 2.4 + hash(i, 13), k = a % 1, x = hash(i, Math.floor(a) + 9) * w; if (k < 0.4) { px('#ffffff', x - 1 - k * 4, surf - 1 - k * 7); px('#ffffff', x + 1 + k * 4, surf - 1 - k * 7); if (k < 0.2) px('#ffffff', x, surf - 2); } }
  g.globalAlpha = 1;
}
let lamp: HTMLCanvasElement | null = null;
/** A pool of warm light, 88 pixels wide, to be added to what is there. */
export function glow(): HTMLCanvasElement {
  if (!lamp) { const q = new Pix(88, 88); for (let y = 0; y < 88; y++) for (let x = 0; x < 88; x++) { const d = Math.hypot(x - 44, y - 44) / 44; if (d < 1) { const k = Math.floor((1 - d) * 7 + dither(x, y) * 0.8) / 7; if (k > 0) q.dot(x, y, ((Math.round(k * k * 150) << 24) | 0x40a0ff) >>> 0); } } lamp = q.canvas(); }
  return lamp;
}
/** Lit windows, the lighthouse and the angler's lantern, after dark. */
export function lamps(p: Painted, t: number, off = 0): void {
  const { time, left, surf, look, w } = p;
  if (time !== 'night' && time !== 'dusk') return;
  g.drawImage(p.lights, 0, 0);
  const x = left + off + (look.stand === 'boat' ? 44 : look.iced ? -2 : 9), y = surf - (look.stand === 'boat' ? 12 : look.stand === 'dock' ? 15 : 12), beam = p.anchor.beam;
  px('#302838', x - 2, y - 4, 5, 8); px('#fcd868', x - 1, y - 2, 3, 4); px('#fffce0', x, y - 1, 1, 2); px('#302838', x - 1, y - 6, 3, 1);
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = (time === 'night' ? 0.85 : 0.45) + Math.sin(t * 7) * 0.03 + Math.sin(t * 11.3) * 0.02; g.drawImage(glow(), x - 44, y - 44);
  if (beam) { const s = Math.sin(t * 0.8), L = 95 * s; for (let i = 3; i < Math.abs(L); i += 2) { g.globalAlpha = 0.34 * (1 - i / 96); px('#fff0b0', beam[0] + Math.sign(s) * i - 1, beam[1] - i * 0.07, 2, 1 + Math.round(i * 0.14)); } }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  if (look.fireflies) for (let i = 0; i < 11; i++) { const al = Math.sin(t * 1.6 + i * 1.9); if (al > 0) { g.globalAlpha = al; px('#e0fc70', left + 50 + hash(i, 1) * (w - left - 60) + Math.sin(t * 0.5 + i) * 9, surf - 7 - hash(i, 2) * 25 + Math.sin(t * 0.8 + i * 3) * 4, i % 4 ? 1 : 2, 1); } } // fireflies
  g.globalAlpha = 1;
}

// ---- lines and fish ----
/** A pixel curve from a to b that sags by `bend`. */
export function curve(a: [number, number], b: [number, number], bend: number, col: string, z = 1): void {
  const n = Math.max(2, Math.round(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))));
  g.fillStyle = col;
  for (let i = 0; i <= n; i++) { const k = i / n; g.fillRect(Math.round(a[0] + (b[0] - a[0]) * k), Math.round(a[1] + (b[1] - a[1]) * k + 4 * k * (1 - k) * bend), z, z); }
}
/** Fishing line: bright in the air, faint below the surface. */
export function line(a: [number, number], b: [number, number], bend: number, surf: number, col = '#ffffff'): void {
  const n = Math.max(2, Math.round(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))));
  g.fillStyle = col;
  for (let i = 0; i <= n; i++) { const k = i / n, y = a[1] + (b[1] - a[1]) * k + 4 * k * (1 - k) * bend; g.globalAlpha = y < surf ? 0.85 : 0.45; g.fillRect(Math.round(a[0] + (b[0] - a[0]) * k), Math.round(y), 1, 1); }
  g.globalAlpha = 1;
}
export interface Swim { /** 1 faces left, as drawn, -1 right; in between it is turning */ face: number; /** 0 in full colour, 1 only a shadow */ haze: number; al?: number; col: string; t: number; turn?: number; /** still pictures get a wriggle */ wriggle?: number }
/** A fish in the water, half hidden by its haze. */
export function swimmer(c: HTMLCanvasElement, x: number, y: number, o: Swim): void {
  const { width: w, height: h } = c, al = o.al ?? 1, face = Math.abs(o.face) < 0.15 ? 0.15 * (Math.sign(o.face) || 1) : o.face;
  g.save(); g.translate(Math.round(x), Math.round(y)); if (o.turn) g.rotate(o.turn); g.scale(face, 1);
  const lay = (q: HTMLCanvasElement, a: number) => {
    g.globalAlpha = a;
    if (!o.wriggle) g.drawImage(q, -(w >> 1), -(h >> 1));
    else for (let i = 0; i < w; i += 2) { const k = i / w; g.drawImage(q, i, 0, 2, h, i - (w >> 1), Math.round(Math.sin(o.t * 8 - k * 4.4) * k * o.wriggle) - (h >> 1), 2, h); }
  };
  if (o.haze < 1) lay(c, al);
  if (o.haze > 0) lay(silhouette(c, o.col), al * o.haze);
  g.restore(); g.globalAlpha = 1;
}

// ---- the angler ----
export const MAN: Record<string, string> = { k: '#2c2434', h: '#e8c060', H: '#fce494', d: '#b88438', r: '#c83c38', s: '#f4b88c', S: '#d08860', n: '#6c4430', b: '#e4604c', B: '#b03c40', v: '#8c9c5c', V: '#647440', w: '#d0d89c', p: '#4c70a8', P: '#30508c', o: '#7c5038', O: '#583428' };
const HEAD = `
.....kkkkkk.....
....khHHhhdk....
...khHHhhhhdk...
...krrrrrrrrk...
.kkhHHHhhhhhdkk.
khhHHhhhhhhhhhdk
.kkkddddddddkkk.
...knnsssssk....
...knsssksks....
...ksSsssssSk...
....kSsssskk....
.....kkkkkk.....`;
/** Where it is always winter: a bobble hat pulled over the ears. */
const WARM = `
......kwwk......
......kwwk......
....kkrrrrkk....
...krrRrrrrrk...
...krRrrrrrrk...
...krrrrrrrrk...
...kwWwWwWwWk...
...krrsssssk....
...krrsssksks...
...kkSsssssSk...
....kSsssskk....
.....kkkkkk.....`;
const WINTER = { ...MAN, r: '#d84440', R: '#f47c64', w: '#f4f8ff', W: '#c4d0e4' };
const BODY = `
....kkkkkk...
..kkvvbbvvk..
.kvvvvbbbvvk.
.kvwwvbbbvvk.
kvvwwvbbbvVk.
kvvvvvbBbvVk.
kvvvvvBBbVVk.
kVvvvVBBBVVk.
.kVVVVBBBVk..
.kkkkkkkkkk..`;
const THIGH = `
.kkkkkkkkkkkk..
kppppppppppppk.
kpppppppppppppk
kPPPPPPPPPppppk
.kkkkkkkkkPpppk`;
const SHIN = `
kPppk..
kPppk..
kPppk..
kPppk..
kooook.
koooook
kOOOOOk
.kkkkk.`;
/** Seconds: the rod swings back, then the lure flies, then it lands. */
export const CAST = { back: 0.3, fly: 0.4, land: 0.8 };
export interface Pose { way: Way; /** which one, 1 is the first */ rod: number; /** the short rod for ice */ stub?: boolean; /** time since the cast, or a big number */ cast: number; pull: number; reel: boolean; /** the line is out */ on: boolean; fight: boolean; happy?: boolean; /** with a net: where its hoop is */ hoop?: [number, number]; /** colour of the water, for what is below it */ sea?: string }
/** Where the angler sits and holds the rod when nothing happens. */
export function seat(p: Painted): { x: number; y: number; hand: [number, number] } { const s = p.look.stand, x = p.left + (s === 'boat' ? 11 : 14), y = p.surf - (s === 'dock' ? 11 : s === 'boat' ? 6 : s === 'ice' ? 12 : 8); return { x, y, hand: [x + 18, y - 10] }; }
/** Draws the stand and the angler. Returns the tip of the rod. */
export function angler(p: Painted, t: number, o: Pose): [number, number] {
  const { time, look, surf } = p, G = time === 'night' ? LIT_AIR : AIR[time], c = (q: string) => graded(q, G), s = seat(p), rod = o.stub ? { ...RODS[o.rod - 1], len: 20 } : RODS[o.rod - 1], boat = look.stand === 'boat', bob = boat ? Math.round(waveAt(p, p.left + 26, t) * 0.8) : 0, y = s.y + bob, gone = o.way === 'dive' && o.on;
  const pic = (m: string) => art(m, MAN, time, G), base = () => g.drawImage(p.stand, 0, surf - 34 + bob);
  if (!boat) base();
  // the cast: back over the shoulder, then a whip forward
  const k = o.cast, wind = k < CAST.back ? Math.sin((k / CAST.back) * 1.57) : k < CAST.fly ? 1 - (k - CAST.back) / (CAST.fly - CAST.back) : 0, over = k >= CAST.fly && k < 1.1 ? Math.sin(((k - CAST.fly) / 0.7) * 3.1416) : 0;
  const reach = o.hoop ? Math.max(0, Math.min(1, (o.hoop[0] - s.x - 50) / 110)) : 0, lean = Math.round(o.hoop ? reach * 4 - o.pull * 5 : o.fight ? -1 - o.pull * 1.6 : -wind * 2 + over * 2), breath = Math.sin(t * 2.2) > 0.2 ? 0 : 1, x = s.x, hop = o.happy ? Math.round(Math.abs(Math.sin(t * 9)) * 2) : 0, hand: [number, number] = [s.hand[0] - wind * 10 + over * 3 - (o.fight ? 2 + o.pull * 3 : 0), y - 10 - wind * 9 - over * 2 - (o.fight ? 1 + o.pull * 4 : 0) - hop * 3 + (breath && !o.fight ? 1 : 0)];
  const ang = (o.stub ? -0.36 : -0.66) - wind * 1.7 + over * 0.42 - (o.fight ? 0.3 : 0), tip: [number, number] = [hand[0] + Math.cos(ang) * rod.len + o.pull * 5, hand[1] + Math.sin(ang) * rod.len + o.pull * 18];
  if (!gone) {
    if (look.stand === 'ice') { px(c('#586078'), x + 1, y, 11, 2); px(c('#3c4458'), x + 2, y + 2, 2, 3); px(c('#3c4458'), x + 9, y + 2, 2, 3); }
    if (!boat) for (const q of [1, 0]) { const kick = look.stand === 'ice' ? 0 : Math.round(Math.sin(t * 1.9 + q * 2.2) * 1.4); g.globalAlpha = 1; const L = pic(SHIN); g.drawImage(L, 0, 0, 7, 8, x + 16 + kick - q * 3, y - 1 + (look.stand === 'ice' ? -2 : 0), 7, look.stand === 'ice' ? 7 : 8); }
    g.drawImage(pic(THIGH), x + 5, y - 5);
    const far = [hand[0] - 1, hand[1] + 1] as [number, number]; // the arm behind
    if (o.way === 'rod') { curve([x + 9 + lean, y - 12], far, 2, c('#2c2434'), 3); curve([x + 9 + lean, y - 12], far, 2, c('#b03c40'), 2); }
    g.drawImage(pic(BODY), x + 1 + Math.round(lean / 2), y - 14 + breath - hop);
    g.drawImage(look.stand === 'ice' ? art(WARM, WINTER, time, G) : pic(HEAD), x + lean, y - 25 + breath - hop + (o.fight && Math.sin(t * 20) > 0.6 ? 1 : 0));
    if (t % 3.7 < 0.13 || o.happy) px(c('#d08860'), x + 8 + lean, y - 17 + breath - hop, 1, 1);
  }
  if (boat) base();
  if (gone) return tip;
  if (o.way === 'rod') {
    const crank = o.reel ? t * 15 : 0.6, rx = hand[0] + 5, ry = hand[1] + 3, b = -3 - o.pull * 8 + wind * 3;
    curve([hand[0] - 6 * Math.cos(ang), hand[1] - 6 * Math.sin(ang)], [hand[0] + 2, hand[1]], 0, c('#4c3428'), 2);
    curve([hand[0], hand[1] + 1], [tip[0], tip[1] + 1], b, c('#382430')); if (o.rod > 3) { const m: [number, number] = [hand[0] + (tip[0] - hand[0]) * 0.55, hand[1] + (tip[1] - hand[1]) * 0.55 + b * 0.5]; curve([hand[0], hand[1] - 1], [m[0], m[1] - 1], b * 0.4, c(mix(rod.col, '#ffffff', 0.35))); } curve(hand, tip, b, c(rod.col)); for (const q of [0.45, 0.72, 1]) px(c('#f8e8c0'), hand[0] + (tip[0] - hand[0]) * q, hand[1] + (tip[1] - hand[1]) * q + 4 * q * (1 - q) * b);
    px(c('#2c2434'), rx - 2, ry - 2, 4, 5); px(c('#2c2434'), rx - 3, ry - 1, 6, 3); px(c('#c8d4e0'), rx - 2, ry - 1, 4, 3); px(c('#7c8ca0'), rx - 1, ry, 2, 1); px(c('#2c2434'), rx - 1 + Math.cos(crank) * 3, ry + Math.sin(crank) * 3, 2, 2);
    const w: [number, number] = o.reel ? [rx - 1 + Math.cos(crank) * 2, ry + 1 + Math.sin(crank) * 2] : [hand[0] + 1, hand[1] + 1]; // the near arm works the reel
    curve([x + 5 + lean, y - 11 + breath], w, 4, c('#2c2434'), 4); curve([x + 5 + lean, y - 10 + breath], [w[0], w[1] + 1], 4, c('#e4604c'), 2); px(c('#2c2434'), w[0] - 1, w[1] - 1, 4, 4); px(c('#f4b88c'), w[0], w[1], 2, 2);
  } else if (o.hoop) { // both hands on the pole: the far one steers in front, the near one holds the end
    const h1: [number, number] = [x + 13 + lean - o.pull * 3, y - 7 + breath - hop - o.pull * 2], d0 = [o.hoop[0] - 15 - h1[0], o.hoop[1] - h1[1]], d = Math.hypot(d0[0], d0[1]) || 1, u = [d0[0] / d, d0[1] / d], bow = o.pull * -9, on = (k: number): [number, number] => [h1[0] + d0[0] * k, h1[1] + d0[1] * k + 4 * k * (1 - k) * bow];
    const h2 = on(Math.min(0.5, 11 / d)), n = Math.ceil(d), butt = 9;
    curve([x + 9 + lean, y - 12 + breath - hop], h2, 3, c('#2c2434'), 4); curve([x + 9 + lean, y - 11 + breath - hop], h2, 3, c('#b03c40'), 2);
    for (const lay of [0, 1]) for (let i = -butt; i <= n; i++) { // ash wood, darker towards the wet end
      const q = i < 0 ? [h1[0] + u[0] * i, h1[1] + u[1] * i] : on(i / d), wet = q[1] > surf, X = Math.round(q[0]), Y = Math.round(q[1]), tint = (z: string) => (wet && o.sea ? mix(z, o.sea, 0.36) : c(z)), steep = Math.abs(u[1]) > 0.75, end = i > n - 7;
      if (!lay) px(tint('#38242c'), X - 1, Y - 1, steep ? 4 : 3, steep ? 3 : 4); else if (steep) { px(tint(end ? '#98a4b8' : '#a86c3c'), X, Y, 2, 1); px(tint(end ? '#e4ecf4' : '#e4b06c'), X, Y, 1, 1); } else { px(tint(end ? '#e4ecf4' : '#e4b06c'), X, Y, 1, 1); px(tint(end ? '#98a4b8' : '#a86c3c'), X, Y + 1, 1, 1); }
    }
    curve([x + 5 + lean, y - 11 + breath - hop], h1, 4, c('#2c2434'), 4); curve([x + 5 + lean, y - 10 + breath - hop], [h1[0], h1[1] + 1], 4, c('#e4604c'), 2);
    for (const h of [h2, h1]) { px(c('#2c2434'), h[0] - 2, h[1] - 2, 5, 5); px(c('#f4b88c'), h[0] - 1, h[1] - 1, 3, 3); px(c('#d08860'), h[0] - 1, h[1] + 1, 3, 1); }
  } else { const w: [number, number] = [hand[0] - 2, hand[1] + 3]; curve([x + 5 + lean, y - 11 + breath], w, 3, c('#2c2434'), 4); curve([x + 5 + lean, y - 10 + breath], [w[0], w[1] + 1], 3, c('#e4604c'), 2); px(c('#f4b88c'), w[0] + 1, w[1] + 1, 2, 2); }
  return tip;
}
const FLOAT = `
...k...
...k...
..kkk..
.kwRrk.
.krRrk.
.krrrk.
.kwwsk.
.kwwsk.
..kkk..
...k...`;
/** A red and white float. */
export function bobber(x: number, y: number, tilt: number): void { const c = art(FLOAT, { k: INK, r: '#e83c34', R: '#fc8c74', w: '#ffffff', s: '#c4ccdc' }, 'float', AIR.day); g.save(); g.translate(Math.round(x), Math.round(y)); if (tilt) g.rotate(tilt); g.drawImage(c, -3, -6); g.restore(); }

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
  spoon: '..........k/......+##k/.....+++rr/....+++rr#/...+++rr##/..++rrr##/..+rr###o/..r###oo/..k#oo/.g.g/.ggg',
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
  ned: '...##/..#++#/..#++#/...#+#/...#+#..g/...#+#...g/...###...g/...rrr..gg/..rrrrrg/..rr+rr/...rrr',
  alabama: '.....###..#/....#k####/...gwww##/..g..ww...#/.g/wg/.g/..g..rrr..r/...grkrrrr/....wwwrr/.....ww...r',
  net: 'k/.k/..k..####/...k#w.w.#/...#.w.w.w#/...#w.w.w.#/...#.w.w.w#/....#.w.w#/.....####',
  plain: '......##/.....#..#/......##/......#/......#/.#....#/.##...#/.#....#/.##..##/..####',
  weedless: '......##/.....#..#/....G.##/...G..#/...G..#/..G...#/.##...#/.##...#/.##..##/..####',
  circle: '.......##/......#..#/.......##/...###..#/..#..#..#/.#..##..#/.#......#/.#......#/..#....##/...####',
  wire: '.##/#..#/.##/...#/...##/....#/.....#/.....##/......#.k/.......###/.......k#k',
  chum: '..ooooooo/.orrwrrrwo/.o+rrrrrro/.#++++++o/.#+++###o/.#++###oo/..#++##o/..#++##o/..######',
  coin: '...#####/..#++++##/.#++###+##/.#+#.oo.#o/.#+#oo#.#o/.#+##ooo#o/.#+######o/..##+###o/...#oooo',
  rod: '.........#/........#./.......#../......+#../.....#.../....+#.../...#...../..##kk../.oo.kwk./oo...k../o',
  dive: '.../.........kk/........krr/ggg....k++r/k##kkkk##r/kwwgggg#k/kgggggkk/k##kkk/.k##k/.k##k/..kk',
};
const EXTRA: Record<string, string> = { plain: '#c4ccd8', weedless: '#c4ccd8', circle: '#e0b048', wire: '#b0b8c4', chum: '#6890b8', coin: '#f4c838' };
const drawn = new Map<string, HTMLCanvasElement>();
/** The same picture on a smaller or bigger grid: every new square takes the colour it covers most of. */
function resize(rows: string[], n: number): string[] {
  const o = 11, z = 6; // looks at six by six points in each square
  return Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, i) => {
    const c: Record<string, number> = {};
    for (let q = 0; q < z * z; q++) { const v = rows[Math.floor(((j + (Math.floor(q / z) + 0.5) / z) / n) * o)]?.[Math.floor(((i + ((q % z) + 0.5) / z) / n) * o)] ?? '.'; c[v] = (c[v] ?? 0) + (v === '.' ? 0.7 : v === 'k' ? 1.3 : 1); }
    return Object.entries(c).sort((x, y) => y[1] - x[1])[0][0];
  }).join(''));
}
/** Thirteen pixels square with its outline. Small and large lures keep the same middle. */
export function tackleIcon(id: string, x: number, y: number, size: Size = 1): void {
  const key = id + size;
  let c = drawn.get(key);
  if (!c) {
    const kind = /^rod\d$/.test(id) ? 'rod' : id, main = kind === 'rod' ? RODS[+id[3] - 1].col : TACKLE_BY[id]?.col ?? EXTRA[id], col: Record<string, string> = { G: '#58b048', '#': main, o: mix(main, '#201830', 0.45), '+': mix(main, '#ffffff', 0.45), k: INK, g: '#a0a8b8', r: '#e04848', w: '#ffffff' }, n = [8, 11, 17][size];
    c = document.createElement('canvas'); c.width = c.height = n + 2;
    const q = c.getContext('2d')!, art = TACKLE_ART[kind].split('/'), rows = size === 1 ? art : resize(art, n), at = (i: number, j: number) => rows[j]?.[i] !== undefined && rows[j][i] !== '.';
    for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) { const v = rows[j]?.[i]; if (at(i, j)) { q.fillStyle = col[v]; q.fillRect(i + 1, j + 1, 1, 1); } else if (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) { q.fillStyle = INK; q.fillRect(i + 1, j + 1, 1, 1); } }
    drawn.set(key, c);
  }
  g.drawImage(c, Math.round(x) + ((13 - c.width) >> 1), Math.round(y) + ((13 - c.height) >> 1));
}
/** The five of an Alabama rig in the water, by how far behind the hub and how far above or below it they swim. */
const FIVE: [number, number][] = [[10, -13], [17, -6], [23, 1], [16, 8], [9, 14]];
/** One of them, nose to the left, its tail kicked up or down: small, medium and large. */
const BAIT5 = [['.oo.o/k##o./.ww..', '.oo../k##o./.ww.o'], ['.ooo..o/k####o./.www...', '.ooo.../k####o./.www..o'], ['..oooo..o/.######o./#k####o.o/..wwww...', '..oooo.../.######o.o/#k####o../..wwww..o']];
function bait5(size: Size, up: number, mid: boolean): HTMLCanvasElement {
  const key = `five${size}${up}${mid}`; let c = drawn.get(key);
  if (!c) {
    const rows = BAIT5[size][up].split('/'), w = rows[0].length, h = rows.length, main = mid ? '#f09848' : TACKLE_BY.alabama.col, col: Record<string, string> = { '#': main, o: mix(main, '#203058', 0.45), w: '#ffffff', k: INK }, at = (i: number, j: number) => (rows[j]?.[i] ?? '.') !== '.';
    c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2; const q = c.getContext('2d')!;
    for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (at(i, j) || at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) { q.fillStyle = at(i, j) ? col[rows[j][i]] : INK; q.fillRect(i + 1, j + 1, 1, 1); }
    drawn.set(key, c);
  }
  return c;
}
/** An Alabama rig: wires that spread from one hub, and a small paddle-tailed fish on each, nose to the rod. `limp` lets them hang when nobody reels, `gone` leaves out those that a fish has in its mouth. */
export function school5(x: number, y: number, t: number, o: { size?: Size; limp?: number; gone?: number } = {}): void {
  const limp = o.limp ?? 0; x = Math.round(x); y = Math.round(y);
  FIVE.forEach(([dx, dy], i) => {
    if (i < (o.gone ?? 0)) return;
    const X = x + Math.round(dx * (1 - limp * 0.35) + Math.sin(t * 3 + i * 1.9)), Y = y + Math.round(dy * (1 - limp * 0.25) + limp * 5 + Math.sin(t * 4.3 + i * 2.3) * 0.8), n = Math.max(X - x, Math.abs(Y - y), 1), c = bait5(o.size ?? 1, +(Math.sin(t * (12 - limp * 8) + i * 1.3) > 0), i === 2);
    for (let k = 1; k < n; k++) { g.fillStyle = k % 5 === 2 ? '#ffffff' : '#b8c4d4'; g.fillRect(Math.round(x + ((X - x) * k) / n), Math.round(y + ((Y - y) * k) / n), 1, 1); }
    g.drawImage(c, X - 1, Y - (c.height >> 1));
  });
  g.fillStyle = INK; g.fillRect(x - 2, y - 2, 3, 5); g.fillRect(x - 3, y - 1, 5, 3); g.fillStyle = '#d8dee8'; g.fillRect(x - 2, y - 1, 3, 3); g.fillStyle = '#ffffff'; g.fillRect(x - 2, y - 1, 1, 1);
}
/** Pictures of spots that are still to be made: one a frame, so a list never stutters. */
let made = 0;
/** A small picture of a spot for lists: its sky, shore and water. */
export function spotThumb(id: string, w: number, h: number): HTMLCanvasElement | null {
  const key = `thumb${id}${w}x${h}`;
  let c = drawn.get(key);
  if (!c) {
    const now = performance.now(); if (now - made < 12) return null;
    const p = paint(id, 'day', w * 2, h * 2, 0, 0, Math.round(h * 1.05), true), big = document.createElement('canvas'), q = big.getContext('2d')!;
    big.width = w * 2; big.height = h * 2;
    q.drawImage(p.sky, 0, 0); for (const k of p.clouds) q.drawImage(k.c, Math.round(k.x * 0.7 - 20), Math.round(k.y)); q.drawImage(p.far, 0, 0); q.drawImage(p.strip, 0, p.hz); q.drawImage(p.water, 0, p.surf); for (const k of p.plants) q.drawImage(k.c, 0, 0, k.w, k.h, k.x, k.y + p.surf, k.w, k.h);
    q.fillStyle = '#ffffff'; q.fillRect(0, p.surf, w * 2, 2);
    c = document.createElement('canvas'); c.width = w; c.height = h; const z = c.getContext('2d')!; z.imageSmoothingEnabled = true; z.imageSmoothingQuality = 'high'; z.drawImage(big, 0, 0, w, h);
    drawn.set(key, c); made = performance.now();
  }
  return c;
}
