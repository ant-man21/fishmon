// When the hook catches on something. Weeds have to be picked off by hand;
// a snag has to be worked loose without breaking the line. No drawing here.
import type { Rng } from './rng.ts';

/** Strands of weed around the lure: tap each one, thick ones twice. Positions run from -1 to 1. */
export class Gunk {
  readonly strands: { x: number; y: number; a: number; left: number; gone: number }[];
  /** `n` strands; the places are fixed, so they never cover each other */
  constructor(rng: Rng, n = rng.int(3, 5)) {
    const at = rng.shuffle([[-0.5, -0.16], [-0.24, 0.2], [0.02, -0.24], [0.26, 0.2], [0.52, -0.12]]);
    this.strands = at.slice(0, n).map(([x, y], i) => ({ x, y, a: (x < 0 ? 1 : -1) * (0.3 + rng.next() * 0.35), left: i ? 1 : 2, gone: 0 }));
  }
  get clean(): boolean { return this.strands.every((s) => !s.left); }
  step(dt: number): void { for (const s of this.strands) if (!s.left) s.gone += dt; }
  tap(x: number, y: number): boolean {
    const s = this.strands.filter((q) => q.left).map((q) => ({ q, d: Math.hypot(q.x - x, q.y - y) })).sort((a, b) => a.d - b.d)[0];
    if (!s || s.d > 0.4) return false;
    s.q.left--; return true;
  }
}

/** The rod bends back and forth: pull while the line has the right angle. Twice right and it is free, three times wrong and it breaks. */
export class Snag {
  /** where the needle is, and the angle that works; both 0 to 1 */
  k = 0;
  lo: number;
  hi: number;
  right = 0;
  wrong = 0;
  private t: number;
  private rng: Rng;
  constructor(rng: Rng) { this.rng = rng; this.t = rng.next(); this.lo = 0; this.hi = 0; this.move(); }
  private move(): void { const w = 0.27 - this.right * 0.05; this.lo = 0.08 + this.rng.next() * (0.84 - w); this.hi = this.lo + w; }
  step(dt: number): void { this.t += dt * 0.62; const p = this.t % 2; this.k = p < 1 ? p : 2 - p; }
  tap(): 'on' | 'free' | 'broke' {
    if (this.k >= this.lo && this.k <= this.hi) { if (++this.right >= 2) return 'free'; this.move(); return 'on'; }
    return ++this.wrong >= 3 ? 'broke' : 'on';
  }
}
