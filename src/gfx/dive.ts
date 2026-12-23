// Everything the tag gun needs on screen: the angler as a diver, straw hat and
// all, the little submarine for places no diver can go, the tag, the lamp, what
// a dive adds to the fishing view, and what you dodge behind a big fish. The
// water itself is the fishing view, painted wider.
import type { Block } from '../data/dive.ts';
import { boulder, chimney, coral, plant, type CoralKind, type Under } from './nature.ts';
import { C, Pix, T, dither, stamp } from './pix.ts';
import { cobble, deadTree, mossy, rock, wood } from './stone.ts';
import { MAN } from './shore.ts';

// ---- the diver ----
type V = [number, number];
/** The angler's own colours, and what goes on for a dive. */
const KIT: Record<string, string> = { ...MAN, c: '#a4ecfc', C: '#58c0e8', W: '#ffffff', y: '#f0b838', Y: '#fce078', T: '#b87c28', f: '#f08838', F: '#fcb868', D: '#b85428', g: '#98a4b8', G: '#e4ecf4', m: '#48506c' };
/** The other leg and arm are further away, so darker. */
const FAR: Record<string, string> = { ...KIT, p: KIT.P, P: '#243c6c', f: KIT.D, F: KIT.f, D: '#883c20', s: KIT.S, b: KIT.B };
const HAT = `
.....kkkkkk.....
....khHHhhdk....
...khHHhhhhdk...
...krrrrrrrrk...
.kkhHHHhhhhhdkk.
khhHHhhhhhhhhhdk
.kkkddddddddkkk.`;
const FACE = `
.knnkkkkkkkk
.kkkkWcccccck
.knnkccckckck
.kSskcccccCck
..kSskkkkkkk.
...kSsssmmk..
....kkkkkk...`;
const TRUNK = `
.........kkkkkkk.
....kkkkkvvvvbbbk
..kkvvvvvvvvvbbbk
.kvvvwwvvvvvvbbBk
kvvvvwwvvvvvbbBk.
kVvvvvvvvvvVBBk..
.kVVVVVVVVVkkk...
..kkkkkkkkk......`;
const TANK = `
.kkkkkkkkkkk..
kyYYYYYYYyykkk
kyyyyyyyyyykGk
kTTTTTTTTTTkkk
.kkkkkkkkkkk..`;
/** Trousers, a bare ankle and a long fin; the hip is on the right. */
const LEG = `
..kkkk...............
.kFFFfkkk....kkkkkkkk
.kFfffffFkkkkpppppppp
..kfffffffksspppppppp
..kDffffffkSsPPPPPPPP
...kDDDDDkkkkkkkkkkkk
....kkkkk............`;
export interface DiverPose { /** 1 swims steeply up, -1 down */ tilt: number; /** the beat of the fins, in turns, and how wide it is: 0 to 1 */ beat: number; amp: number; /** where the gun points, in radians below the way it swims; none: arms at its side */ aim?: number; /** 1 right after a shot */ kick?: number; /** both hands on a line ahead */ hold?: boolean }
/** Half the side of the square a diver is painted in. */
export const BODY = 32;
/** A picture whose columns slide up and down on their own: so legs bend and a body leans without one torn pixel. */
function bent(p: Pix, map: string, col: Record<string, string>, x: number, y: number, dy: (x: number) => number): void { map.trim().split('\n').forEach((r, j) => [...r].forEach((c, i) => { if (col[c]) p.dot(x + i, y + j + Math.round(dy(x + i)), C(col[c])); })); }
/** A line of square dabs, thick as you like. */
function bar(p: Pix, [x0, y0]: V, [x1, y1]: V, w: number, col: string): void { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) p.rect(Math.round(x0 + ((x1 - x0) * i) / n - (w - 1) / 2), Math.round(y0 + ((y1 - y0) * i) / n - (w - 1) / 2), w, w, C(col)); }
/** The tag gun, from the hand forward. */
function gun(p: Pix, hand: V, a: number, kick: number): void {
  const at = (d: number, up = 0): V => [hand[0] + Math.cos(a) * (d - kick * 3) + Math.sin(a) * up, hand[1] + Math.sin(a) * (d - kick * 3) - Math.cos(a) * up];
  bar(p, at(-3, 1), at(9, 1), 4, KIT.k); bar(p, at(1, -2), at(4, -2), 3, KIT.k); bar(p, at(-2, 1), at(8, 1), 2, KIT.g); bar(p, at(-2, 1.6), at(7, 1.6), 1, KIT.G); bar(p, at(-2, 1), at(1, 1), 2, KIT.r); bar(p, at(1, -2), at(4, -2), 1, KIT.y); if (!kick) bar(p, at(11, 1), at(12, 1), 2, KIT.f);
}
/** The angler from the bank, straw hat and all, under water. Swims to the right; mirror it for the other way. */
export function diverPix(o: DiverPose): Pix {
  const p = new Pix(BODY * 2, BODY * 2), ph = o.beat * 6.2832, hx = BODY + 2, hy = BODY + 1, { tilt, amp } = o, lean = (x: number): number => (hx + 6 - x) * tilt * 0.42;
  const leg = (far: boolean, dx: number, dy: number): void => { const s = far ? 3.1416 : 0; bent(p, LEG, far ? FAR : KIT, hx - 29 + dx, hy - 1 + dy, (x) => { const k = Math.max(0, (hx - 9 - x) / 20); return lean(x) + Math.sin(ph + s - k * 1.5) * k * (1.4 + 5.2 * amp) + k * k * (1 - amp) * 3; }); };
  leg(true, 1, -1); const sh: V = [hx + 1, hy + 2];
  if (o.hold || o.aim !== undefined) { const h: V = o.hold ? [hx + 17, hy + 1] : [hx + 11, hy + 3 + Math.round(Math.sin(o.aim!) * 6)]; bar(p, [sh[0] + 3, sh[1] - 1], h, 4, KIT.k); bar(p, [sh[0] + 3, sh[1] - 1], h, 2, KIT.B); }
  bent(p, TANK, KIT, hx - 13, hy - 7, lean); bent(p, TRUNK, KIT, hx - 13, hy - 3, lean); leg(false, 0, 0);
  const bob = Math.round(Math.sin(ph * 0.5 + 0.6) * 0.5 - 0.2); bent(p, FACE, KIT, hx + 1, hy - 7, () => 0); bent(p, HAT, KIT, hx - 1, hy - 13 + bob, () => 0); bar(p, [hx - 1, hy - 4], [hx + 1, hy - 1], 1, KIT.m); bar(p, [hx + 1, hy - 1], [hx + 7, hy], 1, KIT.m);
  if (o.aim !== undefined) { const a = o.aim, h: V = [hx + 9 + Math.cos(a) * 2, hy + 4 + Math.sin(a) * 7]; bar(p, sh, h, 4, KIT.k); gun(p, [h[0] + 1, h[1]], a, o.kick ?? 0); bar(p, sh, h, 2, KIT.b); p.rect(Math.round(h[0]) - 1, Math.round(h[1]) - 1, 4, 4, C(KIT.k)); p.rect(Math.round(h[0]), Math.round(h[1]), 2, 2, C(KIT.s)); }
  else { const h: V = o.hold ? [hx + 15, hy + 4] : [hx - 7, hy + 5 + lean(hx - 7)]; bar(p, sh, h, 4, KIT.k); bar(p, sh, h, 2, KIT.b); p.rect(Math.round(h[0]) - 1, Math.round(h[1]) - 2, 4, 4, C(KIT.k)); p.rect(Math.round(h[0]), Math.round(h[1]) - 1, 2, 2, C(KIT.s)); }
  return p;
}
let mine: { key: string; c: HTMLCanvasElement } | null = null;
/** The diver as a picture; drawn anew only when it moved enough to see. */
export function diverArt(o: DiverPose): HTMLCanvasElement {
  const q = { ...o, tilt: Math.round(o.tilt * 3) / 3, beat: (Math.floor(o.beat * 8) % 8) / 8, amp: Math.round(o.amp * 3) / 3, aim: o.aim === undefined ? undefined : Math.round(o.aim / 0.3927) * 0.3927, kick: Math.round((o.kick ?? 0) * 2) / 2 }, key = JSON.stringify(q);
  if (mine?.key !== key) mine = { key, c: diverPix(q).canvas() };
  return mine.c;
}

// ---- the submarine ----
const subs = new Map<string, HTMLCanvasElement>();
/** Small, yellow and round, with a dome of glass and the tag gun on an arm. `aim` as for the diver. */
export function subArt(spin: number, aim = 0, kick = 0): HTMLCanvasElement {
  const f = Math.floor(spin * 6) % 4, a = Math.round(Math.max(-1.2, Math.min(1.2, aim)) / 0.3927) * 0.3927, key = `${f}|${a}|${kick > 0.3}`, had = subs.get(key); if (had) return had;
  const p = new Pix(BODY * 2 + 12, BODY * 2), o = BODY + 4, y = BODY - 2, k = C(KIT.k), hull = T('#f0b838'), red = T('#e4604c');
  const egg = (X: number, Y: number, rx: number, ry: number, t: number[]): void => { for (let j = -ry - 1; j <= ry + 1; j++) for (let i = -rx - 1; i <= rx + 1; i++) { const d = (i / (rx + 0.3)) ** 2 + (j / (ry + 0.3)) ** 2; if (d <= 1) { const l = -i / rx * 0.35 - j / ry * 0.9; p.dot(X + i, Y + j, t[l > 0.62 ? 5 : l > 0.25 ? 4 : l > -0.4 ? 3 : 2]); } else if ((i / (rx + 1.3)) ** 2 + (j / (ry + 1.3)) ** 2 <= 1) p.dot(X + i, Y + j, k); } };
  const h = [7, 5, 2, 5][f]; p.rect(o - 27, y - h, 4, h * 2 + 1, k); p.rect(o - 26, y - h + 1, 2, h * 2 - 1, C(f % 2 ? KIT.G : KIT.g)); p.rect(o - 24, y - 2, 5, 5, k); p.rect(o - 24, y - 1, 5, 3, C(KIT.m)); // the screw
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { p.rect(o - 21 + (i >> 1), y + s * (15 - i), 8, 1, k); if (i) p.rect(o - 20 + (i >> 1), y + s * (15 - i), 6, 1, red[s < 0 ? (i < 3 ? 5 : 3) : 2]); } // fins
  p.rect(o - 8, y - 16, 9, 6, k); p.rect(o - 7, y - 15, 7, 6, red[3]); p.rect(o - 7, y - 15, 7, 1, red[5]); p.rect(o - 5, y - 21, 3, 6, k); p.rect(o - 4, y - 20, 1, 5, C(KIT.g)); p.rect(o - 5, y - 21, 6, 3, k); p.rect(o - 4, y - 20, 4, 1, C(KIT.g)); // tower and periscope
  for (const x of [-9, 5]) { p.rect(o + x, y + 10, 4, 6, k); p.rect(o + x + 1, y + 10, 2, 5, C(KIT.m)); } p.rect(o - 14, y + 15, 27, 4, k); p.rect(o - 13, y + 16, 25, 2, C(KIT.g)); p.rect(o - 13, y + 16, 25, 1, C(KIT.G)); // runners
  egg(o - 3, y, 19, 11, hull); for (let i = -20; i < 15; i++) { const X = o + i, v = Math.abs(i + 3) / 19; if (v < 0.97) p.rect(X, y + 5, 1, 2, red[v > 0.8 ? 2 : 3]); } for (const x of [-14, -7]) { p.rect(o + x - 2, y - 3, 5, 5, k); p.rect(o + x - 1, y - 2, 3, 3, C(KIT.C)); p.rect(o + x - 1, y - 2, 1, 1, C(KIT.W)); } // hull, stripe, portholes
  // the dome, with you in it: the hat only just fits
  for (let j = -13; j <= 13; j++) for (let i = -13; i <= 13; i++) { const d = Math.hypot(i, j), X = o + 11 + i, Y = y - 2 + j; if (d < 10.6) p.dot(X, Y, C(d > 9 && i - j > 4 ? KIT.c : KIT.C)); else if (d < 12) p.dot(X, Y, C(i + j < 0 ? KIT.G : KIT.g)); else if (d < 13.1) p.dot(X, Y, k); }
  const inn = (map: string, X: number, Y: number) => map.trim().split('\n').forEach((r, j) => [...r].forEach((c, i) => { if (KIT[c] && Math.hypot(X + i - o - 11, Y + j - y + 2) < 10.6) p.dot(X + i, Y + j, C(KIT[c])); }));
  inn('..kkkkkkkk..\n.kvvvvbbvvk.\nkvvvwvbbbvvk\nkvvvwvbbbvvk', o + 5, y + 4); inn('knnsssssk\nknsssksks\nksSsssssSk\n.kSsssskk\n..kkkkkk', o + 7, y - 1); inn(HAT, o + 3, y - 8); for (const [i, j] of [[-7, -4], [-6, -5], [-6, -6], [-5, -6], [-7, -3]]) p.dot(o + 11 + i, y - 2 + j, C(KIT.W));
  p.rect(o + 4, y - 18, 7, 5, k); p.rect(o + 5, y - 17, 5, 3, C(KIT.g)); p.rect(o + 9, y - 17, 2, 3, C('#fcf4b0')); // the lamp
  const e: V = [o + 6, y + 13], w: V = [e[0] + 5 + Math.cos(a) * 3, e[1] + Math.sin(a) * 5]; bar(p, [o + 1, y + 10], e, 4, KIT.k); bar(p, e, w, 4, KIT.k); bar(p, [o + 1, y + 10], e, 2, KIT.g); bar(p, e, w, 2, KIT.g); gun(p, [w[0] + 2, w[1]], a, kick > 0.3 ? 1 : 0);
  const c = p.canvas(); subs.set(key, c); return c;
}

// ---- the tag ----
/** The dart in the air, and on a fish: an orange float on a short leash with a light that blinks. */
export function tagPix(on: boolean): HTMLCanvasElement {
  const key = `tag${on}`; let c = subs.get(key); if (c) return c;
  const p = new Pix(9, 7); stamp(p, '.........\n.kkkkkk..\nkoooOOlk.\nkroooolkw\n.kkkkkk..\n.........', { k: '#2c2434', o: '#f08848', O: '#fcc088', r: '#c04c34', l: on ? '#ffffff' : '#f8e060', w: '#e8f0f8' }, 0, 0);
  c = p.canvas(); subs.set(key, c); return c;
}

// ---- light and dark ----
const torch = new Map<string, HTMLCanvasElement>();
/** A cone of light, `long` pixels, to the right of its left edge's middle. White with stepped edges. */
export function coneArt(long: number): HTMLCanvasElement {
  const key = `c${long}`; let c = torch.get(key); if (c) return c;
  const h = Math.round(long * 0.92), p = new Pix(long, h); for (let x = 0; x < long; x++) for (let y = 0; y < h; y++) { const k = x / long, w = 5 + k * h * 0.47, d = Math.abs(y - h / 2) / w, a = Math.floor(Math.min(1, (1 - d) * 2.4) * Math.min(1, (1 - k) * 1.9) * 6 + dither(x, y) * 0.9) / 6; if (d < 1 && a > 0) p.dot(x, y, ((Math.round(Math.min(1, a) * 255) << 24) | 0xffffff) >>> 0); }
  c = p.canvas(); torch.set(key, c); return c;
}
/** A round pool of light. */
export function poolArt(r: number): HTMLCanvasElement {
  const key = `p${r}`; let c = torch.get(key); if (c) return c;
  const p = new Pix(r * 2, r * 2); for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const a = Math.floor((1 - Math.hypot(x - r, y - r) / r) * 1.5 * 6 + dither(x, y) * 0.9) / 6; if (a > 0) p.dot(x, y, ((Math.round(Math.min(1, a) * 255) << 24) | 0xffffff) >>> 0); }
  c = p.canvas(); torch.set(key, c); return c;
}

// ---- what stands on the sea floor ----
const HUES = ['#f07c98', '#f4a848', '#b878dc', '#f0dc68', '#58c8a8', '#f0685c', '#78a8f0'];
/** The round lumps of a coral head, back to front: across and up (shares of its size), half as wide, half as high. */
const HEAD: [number, number, number, number][] = [[0.06, 0.86, 0.4, 0.13], [-0.26, 0.66, 0.5, 0.17], [0.36, 0.56, 0.46, 0.17], [-0.06, 0.42, 0.68, 0.18], [0.6, 0.2, 0.5, 0.19], [-0.6, 0.17, 0.52, 0.17], [0.02, 0.12, 0.6, 0.15]];
/** What grows on it: across, up, kind, size, colour. */
const GROWN: [number, number, CoralKind, number, number][] = [[0.08, 0.97, 'fan', 17, 2], [-0.5, 0.79, 'knobs', 10, 5], [0.62, 0.7, 'brain', 12, 4], [-0.74, 0.3, 'table', 13, 1], [0.12, 0.62, 'horn', 13, 0], [0.92, 0.36, 'tubes', 11, 6], [-0.2, 0.34, 'brain', 13, 3], [-1.08, 0.02, 'fan', 13, 0], [0.44, 0.12, 'knobs', 12, 2], [1.1, 0.02, 'horn', 12, 5]];
/** A coral head like the edge of the reef on the fishing view: a few round lumps, grown over. A tall one is two of them, the smaller on top. */
function head(u: Under, x: number, hw: number, h: number, seed = 0, col = '#a88494'): void {
  const y0 = u.floor(Math.round(x)) + 3, side = seed % 2 ? -1 : 1, t = T(col), tall = h > hw * 3.2, HS: [number, number, number, number][] = tall ? [[x + hw * 0.12 * side, y0 - h * 0.43, hw * 0.74, h * 0.57], [x, y0, hw, h * 0.55]] : [[x, y0, hw, h]];
  HS.forEach(([X, y, W, H], n) => HEAD.forEach(([a, b, rx, ry], i) => u.p.blob(X + a * W * side * (n ? 1 : tall ? -1 : 1), y - b * H, rx * W * (1 + ((seed + i) % 3) * 0.05), Math.max(6, ry * H), t, { rough: 0.16, tex: 0.22, seed: seed * 9 + i + n * 20, floor: y0 + 2 })));
  GROWN.forEach(([a, b, kind, s, c]) => { if (h < 70 && b > 0.35 && b < 0.75) return; coral(u, x + a * hw * side * (tall && b > 0.5 ? 0.76 : 1), kind, s * Math.min(1, 0.55 + hw / 60), HUES[(c + seed) % 7], u.p, y0 - b * h); });
}
/** How much of a sea, from the left, a ride repeats: only the open part, or its wall or log jam would stand there twice, back to back. */
const OPEN: Record<string, number> = { river: 0.88, 'river-jam': 0.48, 'river-dam': 0.38, flats: 0.82, 'flats-roots': 0.8, 'far-asia': 0.96, 'reef-lagoon': 0.96, reef: 0.95, 'reef-wall': 0.68, 'blue-mount': 0.36 };
export const openOf = (look: string): number => OPEN[look] ?? 1;
/** What a dive adds to the fishing view: it is twice as wide down here, and somebody has to live in it. All placed by hand. */
export const MORE: Record<string, (u: Under) => void> = {
  reef: (u) => { head(u, u.w * 0.31, 38, 104, 0); head(u, u.w * 0.72, 30, 56, 3); coral(u, u.w * 0.4, 'tubes', 17, HUES[2]); coral(u, u.w * 0.5, 'brain', 14, HUES[4]); coral(u, u.w * 0.61, 'fan', 19, HUES[0]); coral(u, u.w * 0.82, 'table', 19, HUES[3]); coral(u, u.w * 0.89, 'horn', 20, HUES[5]); },
  'reef-lagoon': (u) => { head(u, u.w * 0.55, 32, 62, 1, '#c0a49c'); coral(u, u.w * 0.31, 'horn', 18, HUES[0]); coral(u, u.w * 0.36, 'brain', 15, HUES[3]); coral(u, u.w * 0.47, 'tubes', 14, HUES[6]); coral(u, u.w * 0.65, 'fan', 17, HUES[2]); },
  kelp: (u) => { boulder(u, u.w * 0.16, 15, '#84848c', '#8c5c74'); boulder(u, u.w * 0.57, 19, '#7c7c80', '#a8646c'); plant(u, 'arms', u.w * 0.2, 14, '#f0b8d8', 0, u.plants, u.floor(Math.round(u.w * 0.2)) + 8); plant(u, 'arms', u.w * 0.63, 13, '#f8d088', 0, u.plants, u.floor(Math.round(u.w * 0.63)) + 6); plant(u, 'kelp', u.w * 0.12, u.floor(Math.round(u.w * 0.12)) - 2, '#a8a430'); plant(u, 'kelp', u.w * 0.24, u.bed * 0.5, '#b8cc3c'); },
  'kelp-forest': (u) => { boulder(u, u.w * 0.42, 16, '#7c7c80', '#a8646c'); plant(u, 'arms', u.w * 0.29, 13, '#f0b8d8', 0, u.plants, u.floor(Math.round(u.w * 0.29)) + 7); plant(u, 'kelp', u.w * 0.16, u.floor(Math.round(u.w * 0.16)) - 2, '#b0ac38'); },
  'kelp-bay': (u) => { boulder(u, u.w * 0.27, 17, '#8c8c88', '#8c5c74'); boulder(u, u.w * 0.6, 12, '#989890', '#a8646c'); for (const [x, h, c] of [[0.23, 0.98, '#a8a430'], [0.31, 0.62, '#b8b438'], [0.58, 0.8, '#98983c'], [0.95, 0.99, '#a8a430']] as const) plant(u, 'kelp', u.w * x, u.bed * h, c); plant(u, 'arms', u.w * 0.41, 13, '#f0b8d8', 0, u.plants, u.floor(Math.round(u.w * 0.41)) + 8); },
  'blue-mount': (u) => { coral(u, u.w * 0.29, 'horn', 15, '#c878a0'); coral(u, u.w * 0.37, 'fan', 16, '#8c9ce8'); },
};

// ---- homes in the floor ----
/** A burrow in the sand, or one round stone with a cave in it. The fish comes out of its middle. */
export function lairArt(kind: 'sand' | 'cave', sand: string): HTMLCanvasElement {
  const key = `${kind}${sand}`; let c = subs.get(key); if (c) return c;
  const p = new Pix(kind === 'sand' ? 13 : 56, kind === 'sand' ? 6 : 34), t = T(sand);
  if (kind === 'sand') { for (let x = 0; x < 13; x++) for (let y = 0; y < 6; y++) { const d = ((x - 6) / 6.4) ** 2 + ((y - 3) / 2.8) ** 2; if (d < 1) p.dot(x, y, d < 0.28 ? t[1] : t[y < 3 ? 5 : 3]); } }
  else { rock(p, 'round', 29, 32, 22, 28, '#8c8c94', { moss: '#a8646c' }); for (let y = 0; y < 14; y++) for (let x = 0; x < 20; x++) { const d = ((x - 9.5) / 9.5) ** 2 + ((y - 7) / 6.6) ** 2; if (d < 1) p.dot(x + 12, y + 17, C(d > 0.72 ? '#484858' : y < 4 ? '#181c30' : '#242c44')); } const s = T('#9c9ca4'); for (const [x, r] of [[6, 4], [48, 4.6], [53, 2.6]]) cobble(p, x, 32 - r * 0.4, r, r * 0.8, s); }
  c = p.canvas(); subs.set(key, c); return c;
}

// ---- in the way ----
/** Roots that hang in the water, each a bent line: across and down, then how long and how thick it is. */
const ROOTS: [V[], number, number][] = [[[[-0.1, -0.02], [-0.42, 0.2], [-0.6, 0.5], [-0.5, 0.76], [-0.66, 1]], 0.72, 5], [[[0.16, -0.02], [0.5, 0.16], [0.68, 0.44], [0.54, 0.7], [0.62, 1]], 0.84, 5], [[[0.02, -0.02], [-0.16, 0.24], [0.12, 0.5], [-0.08, 0.76], [0.04, 1]], 1, 6], [[[0.12, 0], [0.3, 0.3], [0.18, 0.64], [0.36, 1]], 0.6, 3.4], [[[-0.14, 0], [-0.3, 0.36], [-0.22, 0.7], [-0.36, 1]], 0.5, 3]];
/** Something as tall as `h` that stands on the floor, or hangs down from above. */
export function blockArt(kind: Block, w: number, h: number, seed: number, sea: string): HTMLCanvasElement {
  const key = [kind, w, h, seed % 6, sea].join(); let c = subs.get(key); if (c) return c;
  const s = seed % 6, W = w + (kind === 'stump' ? 96 : 50), p = new Pix(W, h + 14), x = W / 2, y = h + 11, u = { p, w: W, h: h + 14, k: 1, floor: () => y - 3 } as unknown as Under;
  if (kind === 'coral' || kind === 'rock') head(u, x, w * 0.66, h, s, kind === 'rock' ? '#8c8c94' : '#a88494');
  if (kind === 'chimney') chimney(p, x, y + 2, h - 2, w / 26);
  if (kind === 'stump') deadTree(p, s % 2 ? 'oak' : 'birch', x, y, h * 0.98, T('#7c5c40'), s > 2, 0, 1.5);
  if (kind === 'roots') { const t = T('#8c6848'), m = s % 2 ? -1 : 1; for (const [q, l, z] of ROOTS) wood(p, q.map(([a, b]): V => [x + a * w * m, b * h * l]), z, 1.4, t); mossy(p, x - w * 0.5, x + w * 0.5, () => 1, '#6c9c48'); }
  if (kind === 'raft') { const t = [T('#c8963c'), T('#a87828'), T('#e4bc54')]; for (let i = 0; i < 11; i++) { const X = x + (i / 10 - 0.5) * w * 1.25, L = h * (0.98 - Math.abs(i - 5 + (s % 3) - 1) * 0.1), q = t[(i * 2) % 3]; for (let j = 0; j < L; j++) { const Z = X + Math.sin(j * 0.16 + i) * 3; p.dot(Z, j, q[2]); if (j % 4 === 0) { const d = j % 8 ? 1 : -1; for (let e = 1; e < 5; e++) p.dot(Z + e * d, j - (e >> 1), q[e > 2 ? 4 : 3]); p.rect(Z - d * 2, j, 2, 2, q[5]); } } } }
  c = p.canvas(); subs.set(key, c); return c;
}
/** A jellyfish the size of a barrel, its arms trailing: a few frames in a loop. */
export function jellyArt(w: number, h: number, seed: number, frame: number): HTMLCanvasElement {
  const f = frame % 6, key = ['j', w, h, seed % 3, f].join(); let c = subs.get(key); if (c) return c;
  const t = T(['#f0a0c8', '#a8a8f4', '#f8b878'][seed % 3]), W = w * 2 + 10, p = new Pix(W, h + 6), x = W >> 1, puls = Math.sin((f / 6) * 6.2832), r = Math.round(w * 0.95 + puls * 1.4), H = Math.round(Math.min(h * 0.44, w * 0.92) - puls * 1.4), k = t[1];
  for (let i = 0; i < 5; i++) { const X = x + (i - 2) * r * 0.38 - 1, L = h * [0.8, 0.96, 0.86, 1, 0.76][i]; for (let j = H; j < L; j++) { const q = Math.round(X + Math.sin(j * 0.17 - (f / 6) * 6.2832 + i) * (1 + j * 0.02)); p.rect(q, j, j > L * 0.75 ? 1 : 2, 1, t[i % 2 ? 4 : 3]); } } // five arms
  for (let j = 0; j <= H; j++) { const e = Math.round(r * Math.sqrt(1 - ((H - j) / (H + 0.5)) ** 2)); for (let i = -e; i <= e; i++) { const l = -i / r * 0.5 + (H - j) / H * 0.8; p.dot(x + i, j + 1, i === -e || i === e || j === 0 ? k : t[l > 0.72 ? 5 : l > 0.3 ? 4 : l > -0.12 ? 3 : 2]); } } // the bell
  for (let i = -r; i <= r; i++) { const d = Math.floor((i + r) / 4) % 2; p.rect(x + i, H + 1, 1, 2 + d, t[d ? 5 : 4]); p.dot(x + i, H + 3 + d, k); } for (const [a, b, z] of [[-0.4, 0.62, 3], [0.05, 0.5, 4], [0.48, 0.66, 3]]) p.rect(x + a * r - z / 2, H * b, z, z - 1, t[5]); p.rect(x - r * 0.42, H * 0.24, 3, 2, C('#ffffff'));
  c = p.canvas(); subs.set(key, c); return c;
}
/** Is it dark down here? Then fish show only near your lamp. */
export const dark = (look: string, time: string): boolean => look.startsWith('deep') || time === 'night';
