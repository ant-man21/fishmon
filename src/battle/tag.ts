// The tag gun: a dive among fish you can see. You swim up to one without a
// fuss, hold still until your aim is steady, and tag it. Small ones are yours
// at once. A big one tows you along on the line until the tag knows it.
// Everything is measured in pixels of the painted sea floor. No drawing here.
import { CRUISES, MANNER, type Manner } from '../data/dive.ts';
import type { Rng } from './rng.ts';

/** How far the dart carries, and how fast it flies (pixels a second). */
export const RANGE = 72, DART = 260;
/** Seconds of air when you take it easy, and how many tags you carry. */
export const AIR = 55, TAGS = 3;
/** From this length on, in metres, a tagged fish takes you for a ride, unless it sits in its hole. */
export const TOWS = 1.5;
export const tows = (f: Prey): boolean => f.m >= TOWS && f.manner !== 'hole' && f.manner !== 'hide';
/** the fastest you swim slowly, and flat out */
const EASY = 40, HARD = 96;
/** Louder than this and a fish notices. */
export const HUSH = 0.12;
export const mannerOf = (id: string, m: number): Manner => MANNER[id] ?? (m >= CRUISES ? 'cruise' : 'shy');

export interface Sea { /** where the open water starts, beside the bank */ x0?: number; w: number; /** the surface is at 0 */ bed: number; floor: (x: number) => number }
export interface Prey { m: number; /** its length on screen */ px: number; rarity: number; manner: Manner; /** which group it belongs to */ pack: number; /** its hole is a burrow in the sand, not a cave */ burrow?: boolean }
export interface Swimmer extends Prey {
  x: number; y: number; vx: number; vy: number; /** 1 faces left, -1 right */ face: number;
  home: [number, number]; to: [number, number];
  state: 'swim' | 'flee' | 'warn' | 'charge'; /** seconds in this state */ st: number;
  /** 0 calm, 1 gone */ alarm: number; rest: number;
  /** how far it has come out of its hole, and how well you have spotted it: 0 to 1 */ out: number; seen: number;
  /** seconds until it may do its thing again */ cool: number; ph: number; dir: number;
}
export interface Dart { x0: number; y0: number; x1: number; y1: number; k: number; t: number; i: number }
/** Something that just happened, for sounds and bubbles. */
export interface News { k: 'flee' | 'miss' | 'hit' | 'bump' | 'warn' | 'bluff' | 'duck' | 'spot' | 'shot'; i: number }
/** How far into its cave a fish sits, in pixels. */
export const CAVE = 22;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

export class Dive {
  x: number; y = 30; vx = 0; vy = 0;
  /** which way you look: 1 right, -1 left */
  dir = 1;
  /** how hard you kick, how loud that is, and how unsteady your hand is: 0 to 1 */
  kick = 0; loud = 0; shake = 0.6;
  air = 1; tags = TAGS; time = 0;
  dart: Dart | null = null;
  /** the fish that carries your tag, or -1 */
  got = -1;
  news: News[] = [];
  readonly fish: Swimmer[];
  private sea: Sea; private rng: Rng; private x0: number;
  constructor(sea: Sea, prey: Prey[], rng: Rng) {
    this.sea = sea; this.rng = rng; this.x0 = sea.x0 ?? 0; this.x = Math.max(sea.w * 0.1, this.x0 + 24); const packs = [...new Set(prey.map((p) => p.pack))], off = rng.next() * 0.2;
    this.fish = prey.map((p, i) => {
      const n = packs.indexOf(p.pack), j = i - prey.findIndex((q) => q.pack === p.pack), low = p.manner === 'hide' || p.manner === 'hole', step = p.manner === 'hole' ? 17 : 13 + p.px * 0.5;
      const x = clamp(sea.w * (0.3 + 0.62 * ((n * 0.618 + off) % 1)) + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * step, 30, sea.w - 30), deep = p.manner === 'cruise' || p.manner === 'hunter' ? 0.34 + 0.3 * rng.next() : p.manner === 'curious' ? 0.72 : 0.62 + 0.24 * rng.next();
      const y = low ? this.ground(x, p) : clamp(sea.bed * deep + (j % 3) * 9, 26, sea.bed - 12 - p.px * 0.2), dir = rng.next() < 0.5 ? -1 : 1;
      return { ...p, x, y, vx: 0, vy: 0, face: -dir, home: [x, y] as [number, number], to: [x, y] as [number, number], state: 'swim' as const, st: 0, alarm: 0, rest: rng.next() * 2, out: p.manner === 'hole' ? 0.8 : 1, seen: p.manner === 'hide' ? 0 : 1, cool: 2 + rng.next() * 2, ph: rng.next() * 6, dir };
    });
  }
  /** Where a fish that lies on the floor has its middle. */
  private ground(x: number, p: Prey): number { return this.sea.floor(x) - (p.manner === 'hide' ? p.px * 0.16 + 2 : 0); }
  /** The middle of what you see of a fish: some of it may still be in its hole. */
  mid(f: Swimmer): [number, number] { return f.manner !== 'hole' ? [f.x, f.y] : f.burrow ? [f.x, f.y - f.px * 0.44 * f.out] : [f.x + Math.sign(f.face || 1) * (CAVE - f.px * 0.4 * f.out), f.y - 9]; }
  /** From your hand to its flank. */
  gap(f: Swimmer): number { const [x, y] = this.mid(f); return Math.max(0, Math.hypot(x - this.x, (y - this.y) * 1.1) - f.px * (f.manner === 'hole' ? 0.2 : 0.42)); }
  private there(f: Swimmer): boolean { return (f.manner !== 'hole' || f.out > 0.35) && (f.manner !== 'hide' || f.seen > 0.5); }
  /** The fish the gun points at. */
  get aim(): Swimmer | null { let best: Swimmer | null = null, d = RANGE; for (const f of this.fish) if (this.there(f)) { const q = this.gap(f) + ((f.x - this.x) * this.dir < -f.px * 0.3 ? 30 : 0); if (q < d) { best = f; d = q; } } return best; }
  /** Where the dart would go now: it circles the fish, in smaller rings the steadier you are. */
  get dot(): [number, number] | null {
    const f = this.aim; if (!f) return null; const [x, y] = this.mid(f), d = this.gap(f), t = d / DART, r = 2.4 + this.shake * 26 + d * 0.13, q = this.time;
    return [x + f.vx * t + (Math.sin(q * 2.3) * 0.7 + Math.sin(q * 3.7 + 1) * 0.3) * r, y + f.vy * t + (Math.cos(q * 2.9 + 0.6) * 0.7 + Math.sin(q * 4.3) * 0.3) * r * 0.8];
  }
  private on(f: Swimmer, x: number, y: number, slack = 0): boolean { const [a, b] = this.mid(f), long = f.px * (f.manner === 'hole' ? 0.4 * f.out : 0.43), flat = f.px * 0.13 + 3; return Math.abs(x - a) < (f.burrow ? flat : long) + slack && Math.abs(y - b) < (f.burrow ? long : flat) + slack; }
  /** Would it hit if you shot now? */
  get sure(): boolean { const f = this.aim, p = this.dot; return !!f && !!p && this.on(f, p[0], p[1]); }
  /** What to do now. */
  get cue(): { text: string; do: 'swim' | 'rest' | 'shoot' } {
    const f = this.aim, near = this.fish.find((q) => q.state === 'warn' || q.state === 'charge');
    if (near) return near.state === 'warn' ? { text: 'IT TURNS TO YOU! HOLD STILL', do: 'rest' } : { text: 'LOOK OUT!', do: 'swim' };
    if (this.dart) return { text: '...', do: 'rest' };
    if (f) return this.sure && this.shake < 0.45 ? { text: 'TAG IT!', do: 'shoot' } : { text: 'HOLD STILL TO AIM', do: 'rest' };
    return { text: this.loud > 0.5 ? 'EASY! YOU SCARE THEM' : 'DRAG TO SWIM', do: 'swim' };
  }
  shoot(): boolean {
    const f = this.aim, p = this.dot; if (!f || !p || this.dart || !this.tags || this.got >= 0) return false;
    this.dart = { x0: this.x + this.dir * 16, y0: this.y + 2, x1: p[0], y1: p[1], k: 0, t: Math.max(0.1, this.gap(f) / DART), i: this.fish.indexOf(f) }; this.news.push({ k: 'shot', i: this.dart.i }); return true;
  }
  /** `ix`, `iy`: where you want to go, 1 long at most. Up to half of it is quiet. */
  step(dt: number, ix: number, iy: number): 'on' | 'hit' | 'air' | 'spent' {
    if (dt <= 0) return 'on'; this.time += dt;
    const { sea } = this, l = Math.min(1, Math.hypot(ix, iy)), n = Math.hypot(ix, iy) || 1, v = l <= 0.5 ? l * 2 * EASY : EASY + (l - 0.5) * 2 * (HARD - EASY), e = Math.min(1, dt * (l ? 3.4 : 2));
    this.kick = Math.max(0, (l - 0.5) * 2); this.vx += ((ix / n) * v - this.vx) * e; this.vy += ((iy / n) * v - this.vy) * e;
    this.x = clamp(this.x + this.vx * dt, this.x0 + 14, sea.w - 14); this.y = clamp(this.y + this.vy * dt, 9, sea.floor(this.x) - 10);
    this.loud += (this.kick - this.loud) * Math.min(1, dt * (this.kick > this.loud ? 5 : 1.8)); if (this.loud < 0.02) this.loud = 0;
    const s = Math.min(1, Math.hypot(this.vx, this.vy) / 44); this.shake = clamp(this.shake + (s > this.shake ? (s - this.shake) * dt * 4 : -dt * 0.75), 0, 1);
    this.air = Math.max(0, this.air - dt * (1 / AIR + this.kick / 27));
    const f = this.aim; if (Math.abs(ix) > 0.15) this.dir = Math.sign(ix); else if (f && Math.abs(f.x - this.x) > 6) this.dir = Math.sign(f.x - this.x);
    if (this.got < 0) this.fish.forEach((q, i) => this.live(q, i, dt));
    const out = this.fly(dt); if (out) return out;
    return this.got >= 0 ? 'on' : this.air <= 0 ? 'air' : !this.tags && !this.dart ? 'spent' : 'on';
  }
  private fly(dt: number): 'hit' | null {
    const d = this.dart; if (!d || (d.k += dt / d.t) < 1) return null; const f = this.fish[d.i]; this.dart = null;
    if (this.on(f, d.x1, d.y1, 1.5) && this.there(f)) { this.got = d.i; this.news.push({ k: 'hit', i: d.i }); return 'hit'; }
    this.tags--; this.news.push({ k: 'miss', i: d.i });
    this.fish.forEach((q, i) => { const near = this.gap(q); if (near > 110) return; if (q.manner === 'hole') { q.out = 0; q.cool = 1.6; } else if (q.manner === 'hide') { if (i === d.i) { q.x = clamp(q.x + (q.x > this.x ? 1 : -1) * 64, this.x0 + 24, this.sea.w - 24); q.y = this.ground(q.x, q); q.seen = 0.2; } } else if (q.manner === 'shy' || q.manner === 'curious') q.alarm += i === d.i ? 1 : 0.4; });
    return null;
  }
  private live(f: Swimmer, i: number, dt: number): void {
    const { sea, rng } = this, d = this.gap(f), dx = this.x - f.x, quiet = this.loud < HUSH, was = f.out, e = Math.min(1, dt * 3), half = f.px / 2; f.st += dt; f.cool -= dt;
    const go = (tx: number, ty: number, v: number, k = e): void => { const a = tx - f.x, b = ty - f.y, n = Math.hypot(a, b) || 1, s = Math.min(v, n * 2); f.vx += ((a / n) * s - f.vx) * k; f.vy += ((b / n) * s - f.vy) * k; };
    const turn = (dir: number, k = 5): void => { f.face += (-dir - f.face) * Math.min(1, dt * k); };
    if (f.manner === 'hide') { const s = f.seen; f.seen = clamp(f.seen + dt * (d < 60 ? 1.1 : -0.12), 0, 1); if (s <= 0.5 && f.seen > 0.5) this.news.push({ k: 'spot', i }); return; }
    if (f.manner === 'hole') { // in when it hears you or you come too close; out again once it is quiet
      if ((d < 110 && !quiet) || d < 13) { if (f.out > 0.3) f.cool = 1.1 + f.rarity * 0.15; f.out = Math.max(0, f.out - dt * 6); } else if (f.cool <= 0) f.out = Math.min(1, f.out + dt * 0.5);
      if (was > 0.35 && f.out <= 0.35) this.news.push({ k: 'duck', i }); if (f.burrow) turn(Math.sign(dx) || 1, 2); return;
    }
    if (f.state === 'warn') { f.vx *= 1 - e; f.vy *= 1 - e; turn(Math.sign(dx) || 1, 7); if (f.st > 1.15) { if (this.loud < 0.25) { f.state = 'swim'; f.cool = 8; f.dir = -Math.sign(dx) || 1; this.news.push({ k: 'bluff', i }); } else { f.state = 'charge'; f.st = 0; f.to = [this.x + this.vx * 0.25, this.y + this.vy * 0.25]; } } }
    else if (f.state === 'charge') {
      go(f.to[0] + Math.sign(f.to[0] - f.x) * 60, f.to[1], 175, Math.min(1, dt * 7)); turn(Math.sign(f.vx) || 1, 9); const nose = f.x - f.face * half * 0.8;
      if (Math.hypot(nose - this.x, f.y - this.y) < 17) { this.air = Math.max(0.02, this.air - 0.17); this.vx = Math.sign(f.vx) * 130; this.vy = -40; this.shake = 1; this.news.push({ k: 'bump', i }); f.state = 'swim'; f.cool = 7; f.dir = Math.sign(f.vx) || 1; } else if (f.st > 1.1) { f.state = 'swim'; f.cool = 6; f.dir = Math.sign(f.vx) || 1; }
    } else if (f.manner === 'cruise' || f.manner === 'hunter') { // up and down the whole place, whatever you do
      if (f.x > sea.w - half * 0.7 - 10) f.dir = -1; else if (f.x < this.x0 + half * 0.7 + 10) f.dir = 1;
      const v = (17 + f.rarity * 2.5) * (f.manner === 'cruise' && d < 60 && this.loud > 0.4 ? 1.9 : 1); f.vx += (f.dir * v - f.vx) * Math.min(1, dt * 1.6); f.vy += ((clamp(f.home[1] + Math.sin(this.time * 0.4 + f.ph) * 26, 20, sea.bed - 16 - f.px * 0.16) - f.y) * 0.8 - f.vy) * e; turn(f.dir, 3);
      if (f.manner === 'hunter' && f.cool <= 0 && d < 120 && (this.loud > 0.3 || d < 34)) { f.state = 'warn'; f.st = 0; this.news.push({ k: 'warn', i }); }
    } else {
      const shy = (f.manner === 'curious' ? 0.45 : 0.85) + f.rarity * 0.13;
      // noise carries far; close by it also sees you move, so the last stretch goes in little steps
      const moves = Math.min(1, Math.hypot(this.vx, this.vy) / EASY); f.alarm = Math.max(0, f.alarm + dt * (this.loud * Math.max(0, 1 - d / 140) * 2.6 * shy + (moves > 0.25 ? moves * Math.max(0, 1 - d / 84) * 1.25 * shy : quiet ? -0.42 : 0) + (d < 13 && f.manner === 'shy' ? 0.6 : 0)));
      if (f.state === 'flee') { f.vx *= 1 - dt * 0.7; f.vy *= 1 - dt; if (f.st > 1.3 || f.x < this.x0 + half + 6 || f.x > sea.w - half - 6) { f.state = 'swim'; f.alarm = 0.35; f.home = [clamp(f.x, this.x0 + 40, sea.w - 40), f.home[1]]; f.to = f.home; f.rest = 0; } }
      else if (f.alarm >= 1) { // off to somewhere else; never past the end of the world, so round you if need be
        const a = f.x - this.x > 0 ? 1 : -1, way = a > 0 ? sea.w - f.x < 110 : f.x - this.x0 < 110; const dir = way ? -a : a; f.state = 'flee'; f.st = 0; f.vx = dir * (125 + f.rarity * 10); f.vy = -14 - rng.next() * 26; f.face = -dir; f.alarm = 1; this.news.push({ k: 'flee', i });
      } else if (f.manner === 'curious' && quiet && d < 150) { const side = f.x > this.x ? 1 : -1, tx = this.x + side * (half + 26); go(tx, clamp(this.y + 4, 16, sea.floor(f.x) - 8 - f.px * 0.16), 21 + f.rarity); turn(Math.abs(tx - f.x) > 12 ? Math.sign(tx - f.x) : -side, 3); }
      else if (f.rest > 0) { f.rest -= dt; f.vx *= 1 - e; f.vy *= 1 - e; if (f.rest <= 0) f.to = [clamp(f.home[0] + (rng.next() - 0.5) * 110, this.x0 + half + 8, sea.w - half - 8), clamp(f.home[1] + (rng.next() - 0.5) * 60, 22, sea.bed - 12 - f.px * 0.16)]; }
      else { go(f.to[0], f.to[1], 17 + f.rarity * 2); if (Math.abs(f.vx) > 3) turn(Math.sign(f.vx)); if (Math.hypot(f.to[0] - f.x, f.to[1] - f.y) < 5) f.rest = 1.4 + rng.next() * 2; }
    }
    f.x = clamp(f.x + f.vx * dt, this.x0 + half * 0.5, sea.w - half * 0.5); f.y = clamp(f.y + f.vy * dt, 14, sea.floor(f.x) - 6 - f.px * 0.12);
  }
}

// ---- the ride ----
/** Something in the way: `at` is how far along, `a` to `b` the heights it takes up, 0 at the top and 1 at the floor. */
export interface Hurdle { at: number; a: number; b: number; w: number; top: boolean; seed: number; hit: boolean }
/** On the line behind a big fish. It knows its way through; stay in its trail of bubbles. */
export class Tow {
  /** how far you have come, in pixels, and how fast it is now */
  s = 0; v: number;
  y = 0.5; vy = 0;
  /** 1 is a firm grip, 0 and you let go; the tag needs to listen until `signal` is 1 */
  grip = 1; signal = 0; time = 0;
  /** seconds since the last bump */
  hurt = 9;
  readonly hurdles: Hurdle[] = [];
  private speed: number; private need: number; private room: number; private rng: Rng; private next = 300; private last = false;
  /** the way it swims: heights at certain distances */
  private way: [number, number][] = [[0, 0.5], [160, 0.5]];
  constructor(rarity: number, manner: Manner, rng: Rng) {
    this.rng = rng; const calm = manner === 'cruise' ? 0.8 : manner === 'hunter' ? 1.12 : 1; this.speed = (112 + rarity * 9) * calm; this.v = this.speed * 0.5; this.need = 7 + rarity * 0.8; this.room = 0.46 - rarity * 0.018;
  }
  /** Its height at a distance along the way. */
  path(s: number): number { const w = this.way; let i = 0; while (i < w.length - 2 && w[i + 1][0] < s) i++; const [a, y0] = w[i], [b, y1] = w[i + 1], k = clamp((s - a) / (b - a), 0, 1); return y0 + (y1 - y0) * k * k * (3 - 2 * k); }
  /** Right in its trail: easy to hold on, and the tag hears best. */
  get wake(): boolean { return Math.abs(this.y - this.path(this.s)) < 0.12; }
  /** Without a finger: which way to steer. */
  get steer(): number { const d = this.path(this.s + 34) - this.y; return clamp(d * 9, -1, 1); }
  private grow(): void { // something new far ahead, now from the floor, now from above
    while (this.next < this.s + 700) {
      const { rng } = this, top = this.last ? rng.next() < 0.3 : rng.next() < 0.7, h = clamp(0.36 + rng.next() * 0.22, 0, 1 - this.room - 0.04), mid = top ? h + this.room / 2 + 0.03 : 1 - h - this.room / 2 - 0.03; this.last = top;
      this.hurdles.push({ at: this.next, a: top ? -0.2 : 1 - h, b: top ? h : 1.3, w: 15 + rng.next() * 9, top, seed: Math.floor(rng.next() * 997), hit: false }); this.way.push([this.next - 26, mid], [this.next + 26, mid]); this.next += 175 + rng.next() * 70;
    }
  }
  /** `iy`: up is below 0. */
  step(dt: number, iy: number): 'on' | 'bump' | 'done' | 'lost' {
    if (dt <= 0) return 'on'; this.time += dt; this.hurt += dt; this.grow();
    const surge = 1 + 0.12 * Math.sin(this.time * 0.9); this.v += (this.speed * surge * (this.hurt < 0.5 ? 0.55 : 1) - this.v) * Math.min(1, dt * 2); this.s += this.v * dt;
    this.vy += (clamp(iy, -1, 1) * 0.95 + (this.path(this.s) - this.y) * 0.35 - this.vy) * Math.min(1, dt * 7); this.y = clamp(this.y + this.vy * dt, 0.03, 0.97);
    this.signal = Math.min(1, this.signal + (dt / this.need) * (this.wake ? 1 : 0.45)); if (this.wake) this.grip = Math.min(1, this.grip + dt * 0.025);
    let out: 'on' | 'bump' = 'on';
    for (const h of this.hurdles) if (!h.hit && this.hurt > 0.9 && Math.abs(h.at - this.s) < h.w * 0.6 && this.y > h.a + 0.03 && this.y < h.b - 0.03) { h.hit = true; this.hurt = 0; this.grip -= 0.34; this.vy = h.top ? 0.7 : -0.7; out = 'bump'; }
    if (this.grip <= 0) return 'lost'; return this.signal >= 1 ? 'done' : out;
  }
}
