/** A small seeded random generator, so a battle can be replayed exactly. */
export class Rng {
  s: number;
  constructor(seed: number) { this.s = seed >>> 0; }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** whole number from a to b, both included */
  int(a: number, b: number): number { return a + Math.floor(this.next() * (b - a + 1)); }
  /** true `pct` percent of the time */
  pct(pct: number): boolean { return this.next() * 100 < pct; }
  pick<T>(list: readonly T[]): T { return list[Math.floor(this.next() * list.length)]; }
  shuffle<T>(list: readonly T[]): T[] {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
}
