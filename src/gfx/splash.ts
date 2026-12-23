// Water in motion: drops that fly and fall, rings that spread on the surface,
// bubbles that rise, puffs of silt. Things happen, then this looks after them.
import { g } from './ui.ts';

interface Bit { k: 'drop' | 'ring' | 'bubble' | 'puff' | 'star'; x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; col: string }
export class Spray {
  private bits: Bit[] = [];
  surf = 0;
  foam = '#ffffff';
  private add(b: Partial<Bit> & Pick<Bit, 'k' | 'x' | 'y'>): void { if (this.bits.length < 160) this.bits.push({ vx: 0, vy: 0, age: 0, life: 1, size: 1, col: this.foam, ...b }); }
  /** Something breaks the surface. Size 1 is a small lure, 4 a big fish. */
  splash(x: number, size: number): void {
    for (let i = 0; i < 5 + size * 6; i++) { const a = -1.57 + (Math.random() - 0.5) * 1.5, v = (34 + Math.random() * 42) * (0.75 + size * 0.24); this.add({ k: 'drop', x: x + (Math.random() - 0.5) * size * 4, y: this.surf, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 2, size: Math.random() < 0.16 * size ? 2 : 1 }); }
    for (let i = 0; i < 1 + Math.min(2, size); i++) this.ring(x, 7 + size * 5, i * 0.13);
    for (let i = 0; i < 2 + size * 2; i++) this.bubble(x + (Math.random() - 0.5) * size * 7, this.surf + 4 + Math.random() * size * 6);
  }
  /** Water running off something that was lifted out. */
  drip(x: number, y: number): void { this.add({ k: 'drop', x, y, vy: 12 + Math.random() * 20, life: 3 }); }
  ring(x: number, size = 9, wait = 0): void { this.add({ k: 'ring', x, y: 0, age: -wait, life: 0.9, size }); }
  bubble(x: number, y: number, size = Math.random() < 0.3 ? 3 : Math.random() < 0.5 ? 2 : 1): void { this.add({ k: 'bubble', x, y, vy: -14 - Math.random() * 16, vx: Math.random() * 6, life: 5, size }); }
  puff(x: number, y: number, col: string, n = 6): void { for (let i = 0; i < n; i++) this.add({ k: 'puff', x: x + (Math.random() - 0.5) * 7, y, vx: (Math.random() - 0.5) * 16, vy: -3 - Math.random() * 7, life: 0.7 + Math.random() * 0.4, size: 2 + Math.floor(Math.random() * 3), col }); }
  /** The jolt of a bite. */
  star(x: number, y: number): void { for (let i = 0; i < 8; i++) this.add({ k: 'star', x, y, vx: Math.cos(i * 0.785 + 0.2) * 74, vy: Math.sin(i * 0.785 + 0.2) * 74, life: 0.26, size: 2, col: i % 2 ? '#fff8b0' : '#ffffff' }); }
  step(dt: number): void {
    const more: number[] = [];
    this.bits = this.bits.filter((b) => {
      b.age += dt; if (b.age < 0) return true;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.k === 'drop') { b.vy += 190 * dt; if (b.vy > 0 && b.y > this.surf) { if (Math.random() < 0.3) more.push(b.x); return false; } }
      if (b.k === 'puff') { b.vx *= 1 - dt * 3; b.vy *= 1 - dt * 2; }
      return b.age < b.life && !(b.k === 'bubble' && b.y < this.surf + 1);
    });
    for (const x of more) this.ring(x, 4);
  }
  /** Everything falls behind, because the view races on. */
  drift(dx: number): void { for (const b of this.bits) b.x += dx; }
  draw(): void {
    for (const b of this.bits) {
      if (b.age < 0) continue;
      const k = b.age / b.life, x = Math.round(b.x), y = Math.round(b.y);
      g.fillStyle = b.col; g.globalAlpha = 1;
      if (b.k === 'drop') { g.globalAlpha = 0.95; g.fillRect(x, y, b.size, b.size + (Math.abs(b.vy) > 50 ? 1 : 0)); }
      else if (b.k === 'star') g.fillRect(x, y, b.size, b.size);
      else if (b.k === 'puff') { g.globalAlpha = 0.5 * (1 - k); g.fillRect(x - (b.size >> 1), y - (b.size >> 1), b.size + Math.round(k * 2), b.size); }
      else if (b.k === 'ring') ring(b.x, this.surf, 2 + b.size * Math.sqrt(k), 0.85 * (1 - k));
      else { const wx = x + Math.round(Math.sin(b.age * 5 + b.x)); g.globalAlpha = 0.75; if (b.size < 3) g.fillRect(wx, y, b.size, b.size); else { g.fillRect(wx, y - 1, 2, 1); g.fillRect(wx, y + 2, 2, 1); g.fillRect(wx - 1, y, 1, 2); g.fillRect(wx + 2, y, 1, 2); } }
    }
    g.globalAlpha = 1;
  }
}
/** A ring on the surface, seen from low above the water. */
export function ring(x: number, surf: number, r: number, al: number): void {
  g.globalAlpha = Math.max(0, al);
  const ry = Math.min(4, r * 0.26), n = Math.max(10, Math.round(r * 2.4));
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, y = Math.sin(a) * ry; if (y < 0.9) g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(surf - 1 + y), Math.abs(Math.cos(a)) < 0.8 ? 2 : 1, 1); }
  g.globalAlpha = 1;
}
