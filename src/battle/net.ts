// The dip net. No line and no bite: you see the fish, move the net below one,
// and lift. Water carries every quick movement to a fish, so slow is quiet, and
// now and then a fish looks around: then even slow is too much.
// Places run from 0 to 1: x from the bank outwards, y from the surface down.
import type { Rng } from './rng.ts';

/** Faster than this (reaches per second) and fish begin to notice. */
export const QUIET = 0.26;
/** the same while one is looking, and how long the warning lasts before it counts */
const STILL = 0.07, WARN = 0.35;
const TOP_SPEED = 1.7;
/** half the width of the hoop, and how far above the net a fish may be for a good scoop */
export const HOOP = 0.13, ABOVE = 0.3;
/** the longest fish that fits into the bag, in metres: of the big kinds only young ones */
export const FITS = 0.5;
/** seconds until the fish have had enough */
const STAY = 32;
export interface Prey { x: number; y: number; vx: number; vy: number; /** 1 faces left, -1 right */ face: number; /** 0 calm, 1 gone */ alarm: number; rest: number; to: [number, number]; state: 'swim' | 'flee' | 'gone' | 'caught'; /** seconds until it looks around, below 0 while it does */ look: number; /** seconds until it reacts to a scoop */ react: number; rarity: number; ph: number }

export class Dip {
  x = 0.08;
  y = 0.1;
  vx = 0;
  vy = 0;
  time = 0;
  tries = 3;
  /** seconds since the net began to rise, or -1 */
  lift = -1;
  /** index of the fish in the net, or -1 */
  got = -1;
  readonly fish: Prey[];
  /** where the hand wants the net */
  private want = { x: 0.08, y: 0.1 };
  private down = false;
  private rng: Rng;
  /** one fish for each rarity in the list */
  constructor(rarities: number[], rng: Rng) {
    this.rng = rng;
    this.fish = rarities.map((r, i) => ({ x: 0.56 + ((i * 0.31 + rng.next() * 0.2) % 0.42), y: 0.3 + ((i * 0.29 + rng.next() * 0.2) % 0.42), vx: 0, vy: 0, face: 1, alarm: 0, rest: 0.4 + rng.next(), to: [0.6, 0.5], state: 'swim', look: 1.2 + rng.next() * 2, react: 0, rarity: r, ph: rng.next() * 6 }));
  }
  get speed(): number { return Math.hypot(this.vx, this.vy); }
  get left(): Prey[] { return this.fish.filter((f) => f.state === 'swim'); }
  /** The fish closest to the net, and how close: 1 is right on it. */
  get near(): { f: Prey | null; k: number } {
    let f: Prey | null = null, k = 0;
    for (const q of this.left) { const n = this.close(q); if (n > k || !f) { f = q; k = n; } }
    return { f, k };
  }
  private close(q: Prey): number { return Math.max(0, 1 - Math.hypot(q.x - this.x, (q.y - this.y) * 0.7) / 0.5); }
  /** Looking around right now, or frightened enough to stare at the net. */
  watches(f: Prey): boolean { return f.state === 'swim' && (f.look < 0 || f.alarm > 0.5); }
  /** Is a fish right above the net? */
  get ready(): boolean { return this.lift < 0 && this.left.some((q) => Math.abs(q.x - this.x) < HOOP * 0.85 && this.y - q.y > 0.02 && this.y - q.y < ABOVE); }
  /** What the hand should do now. */
  get cue(): { text: string; do: 'drag' | 'rest' | 'lift' } {
    const { f, k } = this.near;
    if (this.lift >= 0) return { text: 'UP!', do: 'rest' };
    if (this.ready) return { text: 'LET GO TO SCOOP!', do: 'lift' };
    if (f && k > 0.1 && this.watches(f)) return { text: 'IT LOOKS! HOLD STILL', do: 'rest' };
    return { text: this.down ? 'SLOWLY, BELOW A FISH' : 'DRAG THE NET SLOWLY', do: 'drag' };
  }
  /** The finger moved this far. */
  pull(dx: number, dy: number): void { const w = this.want; w.x = Math.max(0, Math.min(1, w.x + dx)); w.y = Math.max(0.06, Math.min(1, w.y + dy)); }
  /** Without a finger to follow, the net creeps below the nearest fish by itself. */
  creep(dt: number): void {
    const { f, k } = this.near; if (!f || (k > 0.05 && this.watches(f))) return;
    const dx = f.x - this.want.x, dy = Math.min(1, f.y + 0.17) - this.want.y, d = Math.hypot(dx, dy) || 1, s = Math.min(d, dt * QUIET * 0.9);
    this.pull((dx / d) * s, (dy / d) * s);
  }
  /** `down` is a finger on the screen. Letting go lifts the net, if there is anything near enough to try for. */
  step(dt: number, down: boolean): 'on' | 'got' | 'miss' | 'over' {
    if (dt <= 0) return 'on';
    this.time += dt;
    let out: 'on' | 'got' | 'miss' | 'over' = 'on';
    const was = this.y;
    if (this.lift >= 0) out = this.rise(dt);
    else {
      if (this.down && !down && this.near.k > 0.35 && this.y > 0.12) { this.lift = 0; for (const f of this.left) f.react = Math.max(0.05, (0.3 - f.rarity * 0.04 + this.rng.next() * 0.08) * (1 - f.alarm * 0.6)); }
      const w = this.want, ease = Math.min(1, dt * 9); let vx = ((w.x - this.x) * ease) / dt, vy = ((w.y - this.y) * ease) / dt; const s = Math.hypot(vx, vy);
      if (s > TOP_SPEED) { vx *= TOP_SPEED / s; vy *= TOP_SPEED / s; }
      this.vx = vx; this.vy = vy; this.x += vx * dt; this.y += vy * dt;
    }
    this.down = down;
    this.fish.forEach((f, i) => this.live(f, i, dt, was));
    if (this.got >= 0 && this.y <= -0.2) return 'got';
    if (out === 'on' && this.lift < 0 && (!this.tries || !this.left.length || this.time > STAY)) return 'over';
    return out;
  }
  private rise(dt: number): 'on' | 'miss' {
    this.lift += dt;
    const up = 0.7 + this.lift * 7;
    this.vx *= 1 - Math.min(1, dt * 6); this.vy = -up; this.x += this.vx * dt; this.y -= up * dt;
    if (this.y > -0.2 || this.got >= 0) return 'on';
    this.lift = -1; this.tries--; this.want = { x: this.x, y: 0.1 }; this.vy = 0;
    for (const f of this.left) f.alarm = Math.min(0.8, f.alarm + 0.3 * this.close(f));
    return 'miss';
  }
  private live(f: Prey, i: number, dt: number, was: number): void {
    if (f.state === 'gone') return;
    if (f.state === 'caught') { f.x += (this.x - f.x) * Math.min(1, dt * 14); f.y = this.y + 0.06; return; }
    if (f.state === 'flee') { f.vx *= 1 + dt * 0.6; f.x += f.vx * dt; f.y = Math.min(1.1, f.y + f.vy * dt); if (f.x > 1.6 || f.x < -0.5) f.state = 'gone'; return; }
    const near = this.close(f), shy = 0.75 + f.rarity * 0.25;
    if (this.lift >= 0) {
      if (this.got < 0 && Math.abs(f.x - this.x) < HOOP && f.y <= was + 0.02 && f.y >= this.y - 0.02) { f.state = 'caught'; this.got = i; return; }
      if ((f.react -= dt) <= 0 && near > 0.15) { this.flee(f); return; }
      return;
    }
    if ((f.look -= dt) < -1.1 - f.rarity * 0.12) f.look = 1.9 + this.rng.next() * 2.2 - f.rarity * 0.2;
    const wide = f.look < -WARN, loud = this.y < 0.05 ? 0 : Math.max(0, this.speed - (wide ? STILL : QUIET));
    f.alarm = Math.max(0, f.alarm + dt * (near * loud * (wide ? 12 : 5) * shy - (loud ? 0 : 0.3)));
    if (f.alarm >= 1) { this.flee(f); return; }
    if (this.watches(f)) { f.vx *= 1 - Math.min(1, dt * 8); f.vy *= 1 - Math.min(1, dt * 8); f.face += ((this.x < f.x ? 1 : -1) - f.face) * Math.min(1, dt * 8); } // it stops and looks
    else if (f.rest > 0) { f.rest -= dt; f.vx *= 1 - Math.min(1, dt * 3); f.vy *= 1 - Math.min(1, dt * 3); if (f.rest <= 0) f.to = [0.3 + this.rng.next() * 0.66, 0.16 + this.rng.next() * 0.56]; }
    else {
      const dx = f.to[0] - f.x, dy = f.to[1] - f.y, d = Math.hypot(dx, dy), s = 0.1 + f.rarity * 0.035;
      if (d < 0.03) f.rest = 1.5 + this.rng.next() * 1.6 - f.rarity * 0.2;
      else { const e = Math.min(1, dt * 3); f.vx += ((dx / d) * s - f.vx) * e; f.vy += ((dy / d) * s - f.vy) * e; f.face += ((dx < 0 ? 1 : -1) - f.face) * Math.min(1, dt * 6); }
    }
    f.x += f.vx * dt; f.y += f.vy * dt;
  }
  private flee(f: Prey): void { const away = f.x >= this.x || f.x < 0.25 ? 1 : -1; f.state = 'flee'; f.vx = away * (1.3 + this.rng.next() * 0.5); f.vy = 0.15 + this.rng.next() * 0.3; f.face = -away; f.alarm = 1; }
}
