// What a move can do on the stage: swim over and back, bite, hit, splash, send
// waves and lightning. shows.ts puts these together, one show for every move.
import type { Move } from '../data/moves.ts';
import type { Type } from '../data/types.ts';
import type { Side } from '../battle/engine.ts';
import { DEX } from '../battle/mon.ts';
import { mix } from '../art/color.ts';
import { sfx } from '../audio.ts';
import { circle, cloud, disc, line, put, ribbon, zap, type Pt, type Row } from '../gfx/brush.ts';
import { hash } from '../gfx/pix.ts';
import { breaker, jaw, ROW, spark, stone, tail, type Bite } from '../gfx/props.ts';
import { fish, silhouette } from '../gfx/sprites.ts';
import { g } from '../gfx/ui.ts';
import type { Actor, Stage } from './stage.ts';

export type Anim<T = void> = Generator<void, T, number>;
export function* wait(t: number): Anim { while (t > 0) t -= yield; }
export function* tween(t: number, f: (k: number) => void): Anim { let k = 0; while (k < 1) { k = Math.min(1, k + (yield) / t); f(k); } }
export const ease = (k: number): number => k * k * (3 - 2 * k);
const R = Math.random, { sin, cos, PI, min, max } = Math;

/** The colours of every type, light to dark. */
export const TYPE_ROW: Record<Type, Row> = { TIDE: ROW.water, KELP: ROW.leaf, VENT: ROW.fire, VOLT: ROW.volt, FROST: ROW.ice, VENOM: ROW.venom, ABYSS: ROW.dark, LUMEN: ROW.light, ARMOR: ROW.iron, SILT: ROW.mud, REEF: ROW.reef, HUNTER: ROW.red, BRAWL: ['#fff4d0', '#f8c060', '#e07038', '#904030'], GLIDE: ROW.air, ANCIENT: ['#fcf0a0', '#a8a0f8', '#5a58c8', '#343078'], SCHOOL: ROW.silver };
type Draw = (k: number) => void;

export class Act {
  st: Stage; m: Move; s: Side;
  /** who does it, and who gets it; where they are; which way it goes: 1 to the right, -1 to the left */
  a: Actor; b: Actor; u: { x: number; y: number; pad: number }; v: { x: number; y: number; pad: number }; d: number;
  /** the angle from one to the other */
  ang: number;
  row: Row;
  /** the attacker's own colours, for its fins */
  skin: Row;
  /** how far it is on its way over, 0 to 1 */
  f = 0;
  private offs: (() => void)[] = [];
  constructor(st: Stage, s: Side, m: Move) {
    this.st = st; this.s = s; this.m = m; this.a = st.a[s]; this.b = st.a[1 - s]; this.u = st.spot(s); this.v = st.spot((1 - s) as Side); this.d = s ? -1 : 1; this.ang = Math.atan2(this.v.y - this.u.y, this.v.x - this.u.x);
    this.row = m.type ? TYPE_ROW[m.type] : ROW.silver; const art = DEX[this.a.id]?.art; this.skin = art ? [mix(art.belly, '#ffffff', 0.25), mix(art.side, '#ffffff', 0.2), art.side, mix(art.back, '#182038', 0.35)] : ROW.silver;
  }
  /** Something drawn over the fish, or under them, until it is taken away or the move ends. */
  over(l: () => void): () => void { return this.lay(this.st.layers, l); }
  under(l: () => void): () => void { return this.lay(this.st.under, l); }
  private lay(list: ((t: number) => void)[], l: () => void): () => void { list.push(l); const off = () => { const i = list.indexOf(l); if (i >= 0) list.splice(i, 1); }; this.offs.push(off); return off; }
  /** `f` runs for `t` seconds from 0 to 1, with something drawn over and under it all the while. */
  *run(t: number, f: Draw | null, over?: Draw, under?: Draw): Anim {
    let k = 0; const a = over && this.over(() => over(k)), b = under && this.under(() => under(k));
    yield* tween(t, (q) => { k = q; f?.(q); }); a?.(); b?.();
  }
  /** The same beside whatever comes next. */
  beside(t: number, f: Draw | null, over?: Draw, under?: Draw): void { this.st.after(this.run(t, f, over, under)); }
  /** A point on the way over: 0 is here, 1 there. */
  mid(k: number, arc = 0): Pt { return [this.u.x + (this.v.x - this.u.x) * k, this.u.y + (this.v.y - this.u.y) * k - sin(min(1, max(0, k)) * PI) * arc]; }
  /** Where the attacker's mouth is. */
  get mouth(): Pt { return [this.u.x + this.a.dx + 34 * this.d, this.u.y + this.a.dy - (this.s ? -3 : 7)]; }
  go(k: number, arc = 0): void { const [x, y] = this.mid(k, arc); this.f = k; this.a.dx = x - this.u.x; this.a.dy = y - this.u.y; }
  /** Swim over to `k` of the way, in an arc if it leaps. */
  *to(k: number, t: number, arc = 0, e: (k: number) => number = ease): Anim { const f0 = this.f; yield* tween(t, (q) => { const z = f0 + (k - f0) * e(q); this.go(z); if (arc) this.a.dy -= sin(q * PI) * arc; }); this.f = k; }
  /** Draw back a little before the rush. */
  *ready(t = 0.14, far = 0.1): Anim { yield* this.to(-far, t); }
  /** Pictures of itself that stay behind for a moment. */
  trail(col: string = this.row[1], n = 4): void {
    const h: { x: number; y: number; z: number; w: number; r: number; t: number }[] = []; let last = -1;
    this.under(() => { const { a, u, st } = this, c = this.pic(); if (st.t - last > 0.022) { last = st.t; h.push({ x: a.dx, y: a.dy, z: a.size, w: a.wide, r: a.rot, t: st.t }); } while (h.length && st.t - h[0].t > 0.04 + n * 0.03) h.shift(); if (c) for (const q of h) if (Math.hypot(q.x - a.dx, q.y - a.dy) > 9) put(silhouette(c, col), u.x + q.x, u.y + q.y, { alpha: 0.5 * (1 - (st.t - q.t) / (0.05 + n * 0.03)), size: q.z, wide: q.w, turn: q.r }); });
  }
  /** The picture of a fish as it is now. */
  pic(s: Side = this.s): HTMLCanvasElement | null { const a = this.st.a[s]; return fish(a.id, s ? 'front' : 'back', a.beat * 0.9, a.gape ? 22 : 0); }
  private solid: { w: number; h: number; at: (x: number, y: number) => boolean } | null = null;
  /** What of the attacker's picture is fish, from its middle. */
  private body(): NonNullable<Act['solid']> {
    if (this.solid) return this.solid; const c = this.pic(); if (!c) return { w: 100, h: 50, at: (x, y) => (x / 46) ** 2 + (y / 16) ** 2 < 1 };
    const { width: w, height: h } = c, D = c.getContext('2d')!.getImageData(0, 0, w, h).data;
    return (this.solid = { w, h, at: (x, y) => { const i = Math.round(x + w / 2), j = Math.round(y + h / 2); return i >= 0 && j >= 0 && i < w && j < h && D[(j * w + i) * 4 + 3] > 99; } });
  }
  /** Where its back is over a place left or right of its middle, and with `way` 1 its belly: a pike is not as tall as a bass. */
  back(x: number, way: 1 | -1 = -1): number { const { h, at } = this.body(); for (let y = h >> 1; y > 0; y--) if (at(x, y * way)) return y * way; return way * 8; }
  /** The edge of its body at an angle from its middle. */
  rim(a: number): Pt { const { w, at } = this.body(), c = cos(a), e = sin(a); for (let r = w >> 1; r > 6; r--) if (at(c * r, e * r)) return [c * r, e * r]; return [c * 12, e * 8]; }
  /** A spark where it hits. */
  pow(r = 17, x = this.v.x - 10 * this.d, y = this.v.y, row: Row = this.row): void {
    this.beside(0.17, null, (k) => put(spark(row, r, k > 0.5 ? 1 : 0), x, y, { size: 0.55 + k * 0.6 }));
    this.st.puff(x, y, [row[0], row[1], row[2]], Math.round(r * 0.8), r * 7, { k: 'star', r: 3 });
  }
  /** The one that is hit is pushed away. */
  shove(far = 14, t = 0.24): void { const { b, d } = this; this.beside(t, (k) => { b.dx = sin(k * PI) * far * d; }); }
  /** Jaws come together. `turn` is how they are held. */
  *chomp(kind: Bite, o: { x?: number; y?: number; t?: number; size?: number; turn?: number; gap?: number } = {}): Anim {
    const { x = this.v.x, y = this.v.y, t = 0.2, size = 1, turn = 0, gap = 30 } = o, c = () => jaw(kind); let shut = false;
    yield* this.run(t, (k) => { if (k > 0.55 && !shut) { shut = true; sfx('bite'); } }, (k) => {
      const q = gap * (1 - min(1, k / 0.55) ** 2) + 1, h = c().height * size * 0.5, off = q + h * 0.62, sh = k > 0.55 ? Math.round(sin(k * 70)) : 0;
      put(c(), x - sin(turn) * -off + sh, y - cos(turn) * off, { size, turn }); put(c(), x + sin(turn) * -off + sh, y + cos(turn) * off, { size, turn, over: true });
      if (k > 0.55 && k < 0.85) for (const s of [-1, 1]) for (const e of [-0.5, 0, 0.5]) line(x + s * 26 * size, y + e * 14, x + s * (34 + k * 12) * size, y + e * 34, '#ffffff');
    });
  }
  /** Water thrown up in a crown. */
  splash(x: number, y: number, size = 1, row: Row = ROW.water, t = 0.42): void {
    sfx('splash'); this.beside(t, null, (k) => {
      circle(x, y, (10 + k * 34) * size, row[0], 0.3); circle(x, y, (5 + k * 24) * size, row[1], 0.3);
      cloud(Array.from({ length: 9 }, (_, i) => { const a = -PI * (0.12 + (0.76 * i) / 8), v = (i % 2 ? 58 : 76) * size; return [x + cos(a) * v * k * 0.8, y + sin(a) * v * k * 1.3 + 96 * size * k * k, (i % 2 ? 3 : 4.4) * size * (1 - k * 0.65)] as [number, number, number]; }), row);
      if (k < 0.6) cloud([[x, y - 26 * size * sin(k * 5), 6 * size * (1 - k)]], row);
    });
  }
  /** Mud, smoke or snow that wells up and thins out. */
  billow(x: number, y: number, row: Row, o: { n?: number; size?: number; t?: number; up?: number; wide?: number } = {}): void {
    const { n = 7, size = 9, t = 0.55, up = 26, wide = 22 } = o, q = Array.from({ length: n }, (_, i) => ({ x: (i / (n - 1) - 0.5) * 2 * wide, y: hash(i, n) * up * 0.4, r: size * (0.6 + hash(i + 3, n) * 0.6), v: 0.5 + hash(i + 7, n) * 0.7, at: hash(i + 5, n) * 0.25 }));
    this.beside(t, null, (k) => cloud(q.map((b) => { const z = max(0, (k - b.at) / (1 - b.at)); return [x + b.x * (0.5 + z * 0.7), y - b.y - up * b.v * z, b.r * sin(min(1, z * 1.05) * PI) ** 0.55]; }), row));
  }
  /** A wave rolls over the whole stage, breaks, and passes the target at 0.6 or so. */
  *crest(t: number, H: number, row: Row, o: { stones?: number; low?: number; wide?: number } = {}): Anim {
    const { st, u, v, s, d } = this, W = o.wide ?? 128, foam = row === ROW.water || row === ROW.deep ? '#ffffff' : row[0], c = breaker(row, foam, W, H), way = st.w + W + 30, front = (k: number) => (s ? st.w + 16 - k * way : -16 + k * way); sfx('wave');
    yield* this.run(t, (k) => { const x = front(k), y = this.v.pad + (u.pad - v.pad) * (1 - min(1, max(0, (s ? st.w - x : x) / st.w))); if (R() < 0.8) st.bit({ x: x - d * 10, y: y - H * 0.7, vx: d * (60 + R() * 60), vy: -40 - R() * 50, ay: 230, col: R() < 0.6 ? foam : row[1], k: R() < 0.4 ? 'bubble' : 'dot', r: 2 }); }, (k) => {
      const x = front(k), up = min(1, k * 4.5) ** 0.7 * (k > 0.84 ? (1 - k) / 0.16 : 1), on = min(1, max(0, (s ? st.w - x : x) / st.w)), base = Math.round(u.pad + (v.pad - u.pad) * on + (o.low ?? 4)), h = Math.round(c.height * up), bob = Math.round(sin(k * 30));
      g.save(); g.translate(Math.round(x), base - h + bob); if (d < 0) g.scale(-1, 1); if (h > 0) g.drawImage(c, 0, 0, c.width, h, -c.width, 0, c.width, h); g.restore();
      for (let i = 0; i < (o.stones ?? 0); i++) put(stone(i, row), x - d * (22 + i * 21), base - 10 - abs(sin(k * 13 + i * 2)) * 15 * up, { turn: d * k * 9 + i, snap: true, size: up > 0.5 ? 1 : up });
      const at = (i: number, j: number, r: number): [number, number, number] => [x - d * i, base - j * up + sin(k * 26 + i) * 1.4, r * up];
      cloud([at(3, H * 0.6, 4), at(8, H * 0.68, 6), at(16, H * 0.77, 5), at(1, H * 0.5, 2.4)], [foam, foam, row[1], row[2]]);
      disc(x - d * W * 0.47, base - 1, W * 0.57, foam, 0.045);
      cloud([[2, 0, 6], [10, -2, 9], [19, 1, 6], [25, 0, 4], [47, 0, 5], [55, -2, 7.5], [63, 1, 4.5], [92, 0, 4], [99, -1, 6], [106, 1, 3.5]].filter(([i]) => i < W - 8).map(([i, j, r]) => at(i, j, r)), [foam, foam, row[1], row[2]]);
    });
  }
  /** The tail fin, close up, sweeps from one angle to the other and drags water along. */
  *sweep(from: number, to: number, t: number, o: { size?: number; row?: Row; wake?: Row; wide?: number } = {}): Anim {
    const { v, d } = this, c = tail(o.row ?? this.skin), x = v.x - 46 * d, y = v.y, w = o.wide ?? 3, wake = o.wake ?? ROW.air; sfx('slash');
    const arc = (a: number, b: number, thick: number, r: number) => ribbon(Array.from({ length: 14 }, (_, i): Pt => { const e = a + ((b - a) * i) / 13; return [x + cos(e) * r * d, y + sin(e) * r]; }), (z) => thick * z ** 0.7 * (z > 0.92 ? 0.6 : 1), wake, wake[3]);
    yield* this.run(t, null, (k) => { const e = from + (to - from) * ease(k), back = from + (to - from) * ease(max(0, k - 0.5)); if (k > 0.1) { arc(back, e, w, 58); arc(back + (e - back) * 0.3, e, w * 0.6, 40); } for (let i = 2; i >= 0; i--) { const a = e - (to - from) * i * 0.1 * (k < 1 ? 1 : 0); put(c, x + cos(a) * 26 * d, y + sin(a) * 26, { turn: a * d, flip: d < 0, alpha: i ? 0.18 : 1, size: o.size ?? 1 }); } });
    this.beside(0.14, null, (k) => arc(from + (to - from) * (0.35 + k * 0.6), to, w * (1 - k), 58));
  }
  /** A jagged way for lightning; new every few frames. */
  jag(x0: number, y0: number, x1: number, y1: number, wild = 9, n = 8, seed = 0): Pt[] { const s = Math.floor(this.st.t * 22) * 7 + seed; return Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n + (i % n ? (hash(i, s) - 0.5) * 2 * wild : 0), y0 + ((y1 - y0) * i) / n + (i % n ? (hash(i + 40, s) - 0.5) * 2 * wild : 0)] as Pt); }
  /** Small sparks of lightning around a fish. */
  crackle(x: number, y: number, r = 34, n = 3, cols?: string[]): void { const s = Math.floor(this.st.t * 18); for (let i = 0; i < n; i++) { const a = hash(i, s) * 6.283, b = a + 0.7 + hash(i + 5, s); zap(this.jag(x + cos(a) * r, y + sin(a) * r * 0.7, x + cos(b) * r * 0.8, y + sin(b) * r * 0.6, 5, 4, i * 9), cols); } }
  /** The water darkens, or takes on a colour, and clears up again. */
  *mood(t: number, col: string, deep: number, f: Draw | null = null, over?: Draw, under?: Draw): Anim { const { st } = this; let q = 0; const l = () => { g.globalAlpha = deep * min(1, sin(min(1, q) * PI) * 2.2); g.fillStyle = col; g.fillRect(-9, -9, st.w + 18, st.h + 18); g.globalAlpha = 1; }; st.under.unshift(l); this.offs.push(() => { const i = st.under.indexOf(l); if (i >= 0) st.under.splice(i, 1); }); yield* this.run(t, (k) => { q = k; f?.(k); }, over, under); }
  /** Lines of speed that rush past. */
  rush(n = 2, col = '#ffffff'): void { const { st, v, u, ang } = this; for (let i = 0; i < n; i++) { const k = R(), w = (R() - 0.5) * 84; st.bit({ x: u.x + (v.x - u.x) * k - sin(ang) * w, y: u.y + (v.y - u.y) * k + cos(ang) * w, vx: -cos(ang) * 420, vy: -sin(ang) * 420, col, life: 0.13, r: i % 3 ? 1 : 2, k: 'dash' }); } }
  /** Everything back to where it was; the attacker swims home by itself. */
  end(): void {
    const { a, b, st } = this; for (const f of this.offs) f(); this.offs = []; st.dim = 0;
    a.gape = false; a.flash = null; a.hidden = false; a.pace = 1; const x = a.dx, y = a.dy, z = a.size, w = a.wide, r = a.rot % (2 * PI), al = a.alpha, by = b.dy, bz = b.size, bw = b.wide, br = b.rot % (2 * PI), ba = b.alpha; b.hidden = false; b.dx = 0;
    if (![x, y, z - 1, w - 1, r, al - 1, by, bz - 1, bw - 1, br, ba - 1].some((q) => Math.abs(q) > 0.01)) return;
    st.after(tween(0.22, (k) => { const q = 1 - ease(k), n = (p: number) => 1 + (p - 1) * q; a.dx = x * q; a.dy = y * q; a.size = n(z); a.wide = n(w); a.rot = r * q; a.alpha = n(al); b.dy = by * q; b.size = n(bz); b.wide = n(bw); b.rot = br * q; b.alpha = n(ba); }));
  }
}
const abs = Math.abs;
export { circle, cloud, disc, line, put, zap };
