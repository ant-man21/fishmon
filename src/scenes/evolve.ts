// Evolution: the two shapes flicker faster and faster until the new fish stays.
import { DEX } from '../battle/mon.ts';
import { cry, music, sfx } from '../audio.ts';
import { ready, silhouette, fish, warm } from '../gfx/sprites.ts';
import { wrap } from '../gfx/font.ts';
import { INK, button, g, label, panel, tapped, view } from '../gfx/ui.ts';
import { TYPE_INFO } from '../data/types.ts';
import { bands } from '../gfx/backdrop.ts';
import type { Scene } from './app.ts';

export class EvolveScene implements Scene {
  music = '';
  private t = 0;
  private stage: 'wait' | 'before' | 'change' | 'after' | 'stopped' = 'wait';
  private phase = 0;
  private old = true;
  private bg: HTMLCanvasElement | null = null;
  private from: string;
  private to: string;
  private done: (evolved: boolean) => void;
  private canStop: boolean;
  constructor(from: string, to: string, done: (evolved: boolean) => void, canStop = false) { this.from = from; this.to = to; this.done = done; this.canStop = canStop; warm(from, 'front'); warm(to, 'front'); }

  frame(dt: number): void {
    this.t += dt;
    const v = view, cx = Math.round(v.w / 2), cy = Math.round((v.h - 44 - v.bottom) * 0.5), a = DEX[this.from], b = DEX[this.to];
    if (!this.bg || this.bg.width !== v.w || this.bg.height !== v.h) { this.bg = document.createElement('canvas'); this.bg.width = v.w; this.bg.height = v.h; bands(this.bg.getContext('2d')!, 0, 0, v.w, v.h, '#101c40', '#2c5c94', 9); }
    g.drawImage(this.bg, 0, 0);
    if (this.stage === 'wait' && this.t > 0.5 && ready(this.from, 'front') && ready(this.to, 'front')) { this.stage = 'before'; this.t = 0; cry(this.from, a.m); }
    if (this.stage === 'before' && this.t > 1.9) { this.stage = 'change'; this.t = 0; this.phase = 0; sfx('shine'); }
    const T = 5.2;
    if (this.stage === 'change') {
      const k = this.t / T, was = Math.floor(this.phase);
      this.phase += dt * (1.6 + k * k * 22);
      if (Math.floor(this.phase) !== was) { this.old = !this.old; if (k > 0.12) sfx('morph'); }
      if (k >= 1) { this.stage = 'after'; this.t = 0; sfx('level'); cry(this.to, b.m); music('win'); }
    }
    // rays and rings behind the fish
    const glow = this.stage === 'change' ? this.t / T : this.stage === 'after' ? 1 : 0;
    if (glow) for (let i = 0; i < 16; i++) {
      const an = (i / 16) * 6.283 + this.t * 0.5, r = 60 + glow * glow * 420;
      g.fillStyle = i % 2 ? `rgba(180,230,255,${0.1 * glow + 0.05})` : `rgba(255,250,210,${0.12 * glow + 0.05})`;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); g.lineTo(cx + Math.cos(an + 0.2) * r, cy + Math.sin(an + 0.2) * r); g.fill();
    }
    for (let i = 0; i < 26; i++) { // bubbles stream upward
      const s = (i * 0.618) % 1, k = (this.t * (0.2 + s * 0.3 + glow * 0.4) + s * 7) % 1, r = 1 + (i % 3);
      g.fillStyle = `rgba(200,236,255,${0.55 * (1 - k)})`;
      g.fillRect(Math.round(cx + (s - 0.5) * 190 + Math.sin(this.t * 2 + i) * 4), Math.round(cy + 80 - k * 190), r, r);
    }
    const showOld = this.stage === 'wait' || this.stage === 'before' || this.stage === 'stopped' || (this.stage === 'change' && this.old), id = showOld ? this.from : this.to;
    const c = fish(id, 'front', this.t * 0.8);
    if (c) {
      const fade = this.stage === 'before' ? Math.max(0, this.t - 1.3) / 0.6 : this.stage === 'change' ? 1 : this.stage === 'after' ? Math.max(0, 1 - this.t / 0.7) : 0;
      const bob = fade ? 0 : Math.round(Math.sin(this.t * 2) * 2), sz = this.stage === 'change' ? 0.86 + 0.14 * Math.abs(Math.cos(this.phase * 3.14)) : 1, w = Math.round(c.width * sz), h = Math.round(c.height * sz);
      g.drawImage(c, cx - (w >> 1), cy - (h >> 1) + bob, w, h);
      if (fade > 0) { g.globalAlpha = Math.min(1, fade); g.drawImage(silhouette(c, '#ffffff'), cx - (w >> 1), cy - (h >> 1) + bob, w, h); g.globalAlpha = 1; }
    }
    if (this.stage === 'after' && this.t < 0.35) { g.fillStyle = `rgba(255,255,255,${1 - this.t / 0.35})`; g.fillRect(0, 0, v.w, v.h); }

    const W = Math.min(v.w - 8, 300), r = { x: (v.w - W) / 2, y: v.h - 42 - Math.max(4, v.bottom), w: W, h: 38 };
    panel(r, TYPE_INFO[b.types[0]].col);
    const msg = this.stage === 'after' ? `${a.name} evolved into ${b.name}!` : this.stage === 'stopped' ? `${a.name} stayed as it is.` : this.stage === 'change' ? '...' : `What? ${a.name} is changing!`;
    wrap(msg, W - 16).slice(0, 2).forEach((s, i) => label(s, r.x + 8, r.y + 8 + i * 12, INK));
    if (this.stage === 'change' && this.canStop && button('stop', { x: v.w - v.right - 48, y: v.top + 6, w: 42, h: 18 }, 'STOP', { tiny: true, col: '#50647c' })) { this.stage = 'stopped'; this.t = 0; sfx('down'); }
    if ((this.stage === 'after' && this.t > 1.2) || (this.stage === 'stopped' && this.t > 0.4)) {
      if (Math.floor(this.t * 2) % 2) { g.fillStyle = INK; for (let i = 0; i < 3; i++) g.fillRect(r.x + W - 14 + i, r.y + 28 + i, 5 - i * 2, 1); }
      if (tapped()) this.done(this.stage === 'after');
    }
  }
}
