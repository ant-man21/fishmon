// Somebody at the edge of their water: the scenery of the fishing view, a piece
// of ground in front of it, and what is lying about there, all of it from the
// map. Everything has a place of its own (`SETS`), counted from the left, or from
// the right with a minus. The people are the small ones from the map too: large
// ones, drawn from close by, were turned down as uncanny.
import type { Time } from '../data/tackle.ts';
import { LIT_AIR } from './nature.ts';
import { LIGHT, thing } from './land.ts';
import { C, Pix } from './pix.ts';
import { paint, type Painted } from './scenery.ts';
import { P, at, tint, type Clime } from './tone.ts';
import { FEET, walker } from './walker.ts';
import { wrap } from './font.ts';
import { INK, box, clipped, g, label, type Rect } from './ui.ts';

type Ground = 'grass' | 'sand' | 'earth' | 'slab' | 'planks' | 'deck';
/** letter of world.ts, which picture, where its middle is, and how far down the ground its feet are; less than nothing is in the water */
type Prop = [kind: string, v: number, x: number, y: number];
interface Set { ground: Ground; clime?: Clime; props: Prop[] }
const SETS: Record<string, Set> = {
  pond: { ground: 'grass', props: [['c', 0, 6, 6], ['c', 0, 20, 7], ['F', 0, -56, 9], ['F', 0, -40, 9], ['F', 0, -24, 9], ['F', 0, -8, 9], ['*', 0, -30, 24], ['b', 0, -8, 25]] },
  creek: { ground: 'grass', props: [['r', 0, -72, -1], ['r', 0, -60, 1], ['O', 0, 10, 10], ['f', 0, 24, 13], ['E', 0, -34, 15], ['f', 0, -16, 12], ['O', 0, -9, 24]] },
  lake: { ground: 'planks', props: [['i', 1, 14, 6], ['U', 0, -58, 1], ['i', 1, -12, 8]] },
  pier: { ground: 'planks', props: [['i', 1, 10, 6], ['i', 1, -76, 6], ['i', 1, -14, 6]] },
  trout: { ground: 'grass', clime: 'mountain', props: [['T', 10, 4, 14], ['O', 0, -52, 7], ['*', 0, -34, 14], ['T', 40, -8, 18]] },
  rainy: { ground: 'grass', clime: 'rain', props: [['T', 0, 2, 13], ['f', 0, 22, 17], ['E', 0, -46, 11], ['f', 0, -30, 13], ['f', 0, -10, 20], ['O', 0, -20, 12]] },
  north: { ground: 'grass', clime: 'north', props: [['T', 10, 2, 13], ['E', 0, -52, 12], ['b', 0, -28, 11], ['T', 10, -6, 17]] },
  frozen: { ground: 'grass', clime: 'snow', props: [['Z', 0, 12, 10], ['J', 0, -28, 14], ['&', 0, -68, 18]] },
  river: { ground: 'grass', clime: 'muddy', props: [['L', 0, -60, 1], ['r', 0, 12, 1], ['r', 0, 22, 3], ['E', 0, -26, 14], ['"', 0, -8, 22]] },
  swamp: { ground: 'grass', clime: 'marsh', props: [['y', 0, 14, 0], ['r', 0, 26, 1], ['$', 0, -40, 6], ['f', 0, -10, 22]] },
  flats: { ground: 'sand', clime: 'beach', props: [['T', 70, 6, 14], ['a', 1, -30, 16], ['z', 0, -62, 20]] },
  jungle: { ground: 'earth', clime: 'rain', props: [['T', 70, 4, 12], ['f', 0, 22, 15], ['+', 0, -58, 12], ['f', 0, -38, 13], ['f', 0, -10, 19]] },
  reef: { ground: 'deck', clime: 'beach', props: [] },
  far: { ground: 'earth', clime: 'muddy', props: [['r', 0, 8, 1], ['r', 0, 20, 2], ['O', 0, -48, 9], ['"', 0, -26, 15], ['"', 0, -10, 13]] },
  kelp: { ground: 'slab', clime: 'north', props: [['O', 0, 8, 9], ['p', 0, -66, 1], ['p', 0, -50, 2], ['O', 0, -14, 12]] },
  ice: { ground: 'grass', clime: 'snow', props: [['Z', 0, 8, 9], ['Z', 0, -50, 8], ['^', 0, -26, 17]] },
  blue: { ground: 'deck', clime: 'beach', props: [] },
  deep: { ground: 'deck', props: [] },
};
/** How much of the picture is ground. */
const DEPTH = 30;
/** Marks on the ground, as [across from the left or right, down, which]. Few, and in little groups. */
const MARKS: [number, number, number][] = [[52, 12, 0], [58, 15, 1], [18, 29, 0], [25, 31, 1], [84, 24, 0], [-64, 28, 1], [-58, 26, 0], [-92, 15, 1], [-20, 30, 0], [118, 29, 1], [140, 13, 0]];

function ground(kind: Ground, w: number, clime?: Clime): Pix {
  const p = new Pix(w, DEPTH), row = kind === 'grass' ? P.grass : kind === 'slab' ? P.stone : kind === 'planks' || kind === 'deck' ? P.wood : P.path, k = kind === 'grass' ? 1 : kind === 'earth' ? 2 : 1;
  const edge = (x: number): number => (kind === 'planks' || kind === 'deck' ? 3 : Math.round(1 + 5 * Math.sin((x / w) * 3.1416) ** 0.7 + Math.sin(x * 0.12) * 0.8)); // a small bay in the middle
  for (let x = 0; x < w; x++) { const e = edge(x); for (let y = e; y < DEPTH; y++) p.dot(x, y, at(row, y === e ? 0 : k)); if (e > 0 && !(kind === 'planks' || kind === 'deck')) { p.dot(x, e - 1, at(P.water, 0)); if (x % 7 < 4) p.dot(x, e - 2, at(P.water, 1)); } }
  if (kind === 'planks' || kind === 'deck') { // boards across, wider the closer they are
    const pale = kind === 'deck', c = (i: number) => (pale ? at(P.wall, i) : at(P.wood, i)); let y = 3;
    for (const [i, h] of [4, 5, 6, 7, 9].entries()) { p.rect(0, y, w, h, c(1)); p.rect(0, y, w, 1, c(0)); p.rect(0, y + h - 1, w, 1, c(pale ? 2 : 3)); for (const s of [[30, 118, 206], [74, 162], [12, 96, 190], [52, 140, 232], [104, 200]][i]) { p.rect(s, y, 1, h, c(pale ? 2 : 3)); if (!pale) { p.dot(s - 2, y + 2, c(3)); p.dot(s + 2, y + 2, c(3)); } } y += h; }
    if (!pale) for (const [x, v] of [[40, 14], [126, 9], [68, 27], [170, 21]]) { p.rect(x, v, 9, 1, at(P.wood, 2)); p.rect(x + 3, v + 1, 4, 1, at(P.wood, 2)); } // the grain
  } else for (const [X, y, v] of MARKS) {
    const x = X < 0 ? w + X : X; if (x > w - 4 || x < 0 || y < edge(x) + 4) continue;
    if (kind === 'grass') { const t = clime === 'snow' ? 3 : 2; if (clime === 'snow') { p.rect(x, y, v ? 6 : 4, 1, at(P.grass, 2)); continue; } for (const [a, b] of v ? [[0, 0], [1, 1], [3, 0], [2, 1], [5, 1], [4, 1]] : [[0, 1], [1, 0], [2, 1], [3, 0]]) p.dot(x + a, y + b, at(P.grass, t)); }
    else if (kind === 'slab') { for (let i = 0; i < 9; i++) p.dot(x + i, y + (i >> 2) * (v ? 1 : -1), at(P.stone, 2)); }
    else { p.rect(x, y, v ? 7 : 5, 1, at(P.path, kind === 'earth' ? 3 : 2)); if (v) p.rect(x + 3, y + 2, 5, 1, at(P.path, kind === 'earth' ? 3 : 2)); }
  }
  return tint(p, clime);
}
/** The rail of a boat, with a ring to throw and a box of ice. */
function rail(w: number): Pix {
  const p = new Pix(w, 52), base = 22;
  for (let x = 14; x < w; x += 44) { p.rect(x, base - 18, 3, 20, at(P.iron, 0)); p.rect(x + 2, base - 18, 1, 20, at(P.iron, 1)); }
  for (const y of [base - 19, base - 9]) { p.rect(0, y, w, 2, at(P.iron, 0)); p.rect(0, y + 2, w, 1, at(P.iron, 2)); }
  const cx = w - 50, cy = base - 9; for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const d = Math.hypot(x, y); if (d < 8.4 && d > 3.6) p.dot(cx + x, cy + y, d > 7.6 || d < 4.4 ? C(P.ink) : Math.abs(Math.abs(x) - Math.abs(y)) < 2.4 ? at(P.red, y > 1 ? 2 : 1) : at(P.wall, y > 2 ? 2 : 0)); }
  const X = w - 30, Y = base + 6; p.rect(X, Y, 25, 16, C(P.ink)); p.rect(X + 1, Y + 1, 23, 5, at(P.wall, 0)); p.rect(X + 1, Y + 6, 23, 1, C(P.ink)); p.rect(X + 1, Y + 7, 23, 8, at(P.water, 3)); p.rect(X + 1, Y + 7, 3, 8, at(P.water, 2)); p.rect(X + 20, Y + 7, 4, 8, at(P.water, 4)); p.rect(X + 10, Y + 5, 5, 4, at(P.iron, 1)); // the ice box
  return p;
}
const made = new Map<string, { back: Painted; ground: HTMLCanvasElement; rail: HTMLCanvasElement | null }>();
/** The water of `spot`, painted from `place`, with ground in front. Everything in `r` is drawn. */
export function shoreline(r: Rect, spot: string, place: string, time: Time, t: number): void {
  const set = SETS[spot] ?? SETS.pond, w = Math.round(r.w), h = Math.round(r.h), surf = h - DEPTH + 1, key = `${place}${time}${w}x${h}`; let m = made.get(key);
  if (!m) { if (made.size > 8) made.delete(made.keys().next().value!); made.set(key, (m = { back: paint(place, time, w, surf + 60, 0, 0, surf, true), ground: ground(set.ground, w, set.clime).canvas(LIGHT[time]), rail: set.ground === 'deck' ? rail(w).canvas(LIGHT[time]) : null })); }
  const { back: p } = m;
  clipped(r, () => {
    g.save(); g.translate(Math.round(r.x), Math.round(r.y)); g.drawImage(p.sky, 0, 0);
    for (const c of p.clouds) g.drawImage(c.c, Math.round(((c.x + t * c.v) % (w + 100)) - 90), Math.round(c.y));
    g.drawImage(p.far, 0, 0); g.drawImage(p.strip, 0, p.hz); if (p.lid) g.drawImage(p.lid, 0, p.hz - 3); else if (p.near) g.drawImage(p.near, 0, 0);
    g.fillStyle = p.edge[2]; if (!p.lid) g.fillRect(0, surf, w, 12);
    if (!p.lid) for (let i = 0; i < 9; i++) { const k = (t * 0.4 + i * 0.37) % 1; g.globalAlpha = Math.sin(k * 3.1416) * 0.6; g.fillStyle = '#ffffff'; g.fillRect(Math.round((i * 0.618 % 1) * w), p.hz + 1 + ((i * 5) % 9), 4 + (i % 3) * 2, 1); } g.globalAlpha = 1;
    const y0 = h - DEPTH, put = ([kind, v, x, y]: Prop): void => { const c = thing(kind, kind === '&' ? Math.floor(t * 7) % 3 : kind === 'i' ? +(time === 'night') : v, time, set.clime); g.drawImage(c, Math.round((x < 0 ? w + x : x) - c.width / 2), y0 + 5 + y - c.height); };
    for (const q of set.props) if (q[3] < 3) put(q);
    g.drawImage(m.ground, 0, y0); if (m.rail) g.drawImage(m.rail, 0, y0 - 18);
    for (const q of set.props) if (q[3] >= 3) put(q);
    if (set.clime === 'rain' || set.clime === 'snow') for (let i = 0; i < 26; i++) { const wet = set.clime === 'rain', k = (t * (wet ? 1.7 : 0.16) + i * 0.618) % 1; g.fillStyle = wet ? 'rgba(216,236,244,0.55)' : 'rgba(255,255,255,0.9)'; g.fillRect(Math.round((((i * 0.381) % 1) * (w + 20) - k * (wet ? 14 : 4) + (wet ? 0 : Math.sin(t + i) * 4))), Math.round(k * h), 1, wet ? 6 : 1 + (i % 2)); }
    g.restore();
  });
}
/** Somebody from the map with their feet at (x, y). They face you, and now and then they look at the water. */
export function person(look: number, x: number, y: number, t: number, time: Time = 'day', warm = false): void {
  const c = walker(t % 6 > 4.8 ? 'right' : 'down', 0, time === 'night' ? LIT_AIR : LIGHT[time], time === 'night' ? 'lit' : time, look, warm);
  g.fillStyle = 'rgba(16,28,56,0.25)'; g.fillRect(Math.round(x) - 7, Math.round(y) - 1, 14, 3); g.drawImage(c, Math.round(x) - FEET[0], Math.round(y) - FEET[1]);
}
/** Somebody at a water, and what they say in a box below. `r.h` is for the picture alone; returns how high both are. */
export function meet(r: Rect, spot: string, time: Time, look: number, say: string, t: number, frame = '#c0584c'): number {
  const l = wrap(say, r.w - 18), h = 11 + l.length * 10, q = { x: r.x + 3, y: r.y + 3, w: r.w - 6, h: r.h - 3 };
  box({ ...r, h: r.h + h }, frame, INK, { round: 3 }); g.fillStyle = INK; g.fillRect(q.x - 1, q.y - 1, q.w + 2, q.h + 2);
  shoreline(q, spot, spot, time, t); person(look, q.x + 50, q.y + q.h - 9, t, time, SETS[spot]?.clime === 'snow');
  box({ x: r.x + 2, y: r.y + r.h, w: r.w - 4, h: h - 2 }, '#fffdf4', INK, { round: 2 }); l.forEach((v, i) => label(v, r.x + 9, r.y + r.h + 5 + i * 10, INK));
  return r.h + h;
}
