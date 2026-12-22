// The dip net: a hoop on a long pole with a bag of mesh under it. The bag hangs,
// trails behind when the net moves, fills out when it is lifted, and a fish in it
// can be seen kicking behind the mesh.
import { mix } from '../art/color.ts';
import { INK, g } from './ui.ts';

const RIM = ['#4c5870', '#8c9cb4', '#d4e0ec', '#ffffff'], CORD = ['#2c5c64', '#7cb4a8', '#d0f0dc'];
/** Half the hoop's width and height, and how deep the bag hangs. */
export const RX = 15, RY = 4, BAG = 17;

export class NetArt {
  /** how far the bottom of the bag swings away from the middle, and how fast that changes */
  private sx = 0;
  private sy = 0;
  private vx = 0;
  private vy = 0;
  private last: [number, number] | null = null;
  /** The bag hangs on springs: it lags behind the hoop, then swings back. `wet` is in the water, where it moves slowly. */
  step(x: number, y: number, dt: number, wet: boolean): void {
    if (!dt) return;
    const [px, py] = this.last ?? [x, y], mx = (x - px) / dt, my = (y - py) / dt, k = wet ? 26 : 90, damp = wet ? 5 : 6;
    this.last = [x, y];
    this.vx += (-mx * (wet ? 1.3 : 0.5) * 4 - this.sx * k - this.vx * damp) * dt; this.vy += (-my * (wet ? 1 : 0.4) * 4 - this.sy * k - this.vy * damp) * dt;
    this.sx = Math.max(-13, Math.min(13, this.sx + this.vx * dt)); this.sy = Math.max(-11, Math.min(7, this.sy + this.vy * dt));
  }
  /** Draws the net with the middle of its hoop at x, y. `inside` draws what is in the bag. `sea` tints the part under water, below `surf`. */
  draw(x: number, y: number, t: number, o: { surf: number; sea: string; tilt?: number; inside?: (x: number, y: number) => void }): void {
    const X = Math.round(x), Y = Math.round(y), deep = Math.max(5, BAG + this.sy + (o.inside ? 3 : 0)), n = Math.round(deep), tilt = o.tilt ?? 0;
    const col = (c: string, yy: number) => (yy > o.surf ? mix(c, o.sea, 0.34) : c);
    const row = (j: number): [number, number] => { const k = j / n; return [X + this.sx * k * k + Math.sin(t * 2.4 + k * 3) * k * 0.8, RX * (1 - k ** 2.6 * 0.62) * Math.sqrt(Math.max(0, 1 - k ** 5))]; };
    const rim = (front: boolean): void => {
      for (let i = -RX * 2; i <= RX * 2; i++) {
        const u = i / (RX * 2), rx = Math.round(X + u * RX), ry = Math.round(Y + u * RX * tilt + Math.sqrt(1 - u * u) * RY * (front ? 1 : -1));
        g.fillStyle = INK; g.fillRect(rx, ry - 1, 1, front ? 4 : 3);
      }
      for (let i = -RX * 2 + 1; i < RX * 2; i++) {
        const u = i / (RX * 2), rx = Math.round(X + u * RX), ry = Math.round(Y + u * RX * tilt + Math.sqrt(1 - u * u) * RY * (front ? 1 : -1));
        g.fillStyle = col(front ? RIM[u < -0.35 && u > -0.75 ? 3 : 2] : RIM[1], ry); g.fillRect(rx, ry, 1, 1);
        if (front) { g.fillStyle = col(RIM[1], ry); g.fillRect(rx, ry + 1, 1, 1); }
      }
    };
    /** cords crossing each other, closer together where the bag narrows */
    const mesh = (front: boolean): void => {
      for (let j = 1; j <= n; j++) {
        const [cx, w] = row(j), yy = Y + j + 1;
        for (let i = -Math.floor(w); i <= w; i++) {
          const u = i / Math.max(1, w), rimY = Math.sqrt(Math.max(0, 1 - ((cx + i - X) / RX) ** 2)) * RY * (front ? 1 : -1);
          if (j < rimY + 1 + (cx + i - X) * tilt) continue;
          const a = u * 2.9 + (j / 17) * 3.6 + (front ? 0 : 0.5), b = u * 2.9 - (j / 17) * 3.6 + (front ? 0 : 0.5), on = Math.abs(a - Math.round(a)) < 0.17 || Math.abs(b - Math.round(b)) < 0.17;
          if (front || on) { g.globalAlpha = on ? (front ? (o.inside ? 0.5 : 0.92) : 0.42) : o.inside ? 0.05 : 0.1; g.fillStyle = col(on ? CORD[front ? (u < -0.2 ? 2 : 1) : 1] : CORD[2], yy); g.fillRect(Math.round(cx + i), yy, 1, 1); }
        }
        g.globalAlpha = 1;
        if (front && j > 2) { g.fillStyle = col(CORD[0], yy); g.fillRect(Math.round(cx - w) - 1, yy, 1, 1); g.fillRect(Math.round(cx + w), yy, 1, 1); if (j >= n - 1) g.fillRect(Math.round(cx - w), yy + (j === n ? 1 : 0), Math.max(1, Math.round(w * 2)), 1); }
      }
      g.globalAlpha = 1;
    };
    rim(false); mesh(false);
    if (o.inside) { g.save(); g.beginPath(); for (let j = -22; j <= n; j++) { const [cx, w] = row(Math.max(0, j)), more = j < 0 ? 12 : 0; g.rect(Math.round(cx - w) - more, Y + j + 1, Math.round(w * 2) + more * 2, 1); } g.clip(); o.inside(X + this.sx * 0.3, Y + n * 0.32); g.restore(); }
    mesh(true); rim(true);
  }
}
