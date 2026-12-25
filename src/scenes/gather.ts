// Gathering bait: a few seconds in a clearing or the shallows with small
// things that hop, dart and scuttle. Tap them before they are gone.
import { Hunt, gathered } from '../battle/bag.ts';
import { count, timeAt } from '../battle/fishing.ts';
import { Rng } from '../battle/rng.ts';
import { sfx } from '../audio.ts';
import { TACKLE_BY } from '../data/tackle.ts';
import { AREA } from '../data/world.ts';
import { clearing, ripple } from '../gfx/land.ts';
import { wrap } from '../gfx/font.ts';
import { tackleIcon } from '../gfx/shore.ts';
import { INK, box, button, clipped, g, header, label, panel, pressAt, pressed, tiny, view, type Rect } from '../gfx/ui.ts';
import { loadAngler, saveAngler } from '../save.ts';
import { go, type Scene } from './app.ts';
import { waterside } from './water.ts';
import { area, pageBg } from './widgets.ts';

const WET = ['minnow', 'shrimp', 'squid', 'crab'];
const HOW: Record<string, string> = {
  worm: 'Worms! Tap them before they slip back. A tap that misses scares them down.', cricket: 'Crickets! They sit still, then jump. Tap them!', corn: 'Pick the ripe cobs. Tap them!', minnow: 'Minnows in the shallows, and they are quick. Tap them!',
  shrimp: 'Shrimp flick away when you come close. Tap them!', squid: 'Squid come to your lamp. Tap them!', crab: 'Crabs run sideways. Tap them!',
};
/** A night crawler half out of its hole: `up` from 0 to 1, or pulled out and rising once it is `got`. */
function crawler(x: number, y: number, up: number, got: number, t: number): void {
  g.fillStyle = 'rgba(20,14,16,0.55)'; g.fillRect(x - 5, y + 3, 10, 3); g.fillRect(x - 3, y + 2, 6, 5); // the hole, with a rim of loose earth
  g.fillStyle = 'rgba(214,170,120,0.5)'; g.fillRect(x - 7, y + 4, 2, 2); g.fillRect(x + 5, y + 5, 3, 1); g.fillRect(x - 2, y + 7, 4, 1);
  if (got) { g.save(); g.translate(x, y - 4 - got * 50); g.globalAlpha = 1 - got * 2.6; g.scale(1 + got * 2, 1 + got * 2); tackleIcon('worm', -6, -6); g.restore(); return; }
  const n = Math.round(13 * up);
  for (let i = 0; i < n; i++) { // from the hole upwards, leaning and feeling about
    const k = i / 13, dx = Math.round(Math.sin(t * 3 + k * 3.4) * 5 * k), band = i === 7 || i === 8, tip = i > n - 3;
    g.fillStyle = INK; g.fillRect(x + dx - 2, y + 3 - i, 5, 1);
    g.fillStyle = band ? '#e8a898' : tip ? '#a05058' : '#c87868'; g.fillRect(x + dx - 1, y + 3 - i, 3, 1);
    g.fillStyle = band ? '#f8c8b8' : '#e09c88'; g.fillRect(x + dx - 1, y + 3 - i, 1, 1);
    if (i === n - 1) { g.fillStyle = INK; g.fillRect(x + dx - 1, y + 2 - i, 3, 1); }
  }
}
export class GatherScene implements Scene {
  music = 'calm';
  private t = 0;
  private a = loadAngler();
  readonly hunt: Hunt;
  private left = 1.1;
  /** where the critters are, on the canvas */
  field: Rect = { x: 0, y: 0, w: 1, h: 1 };
  private done = 0;
  private marks: { x: number; y: number; t: number; hit: boolean }[] = [];
  private bg: HTMLCanvasElement | null = null;
  constructor(id: string) { this.hunt = new Hunt(id, new Rng(Math.floor(Math.random() * 2 ** 31))); }
  get menu(): boolean { return this.done > 0; }
  private leave(msg: string): void { go(waterside(msg)); }
  frame(dt: number): void {
    this.t += dt;
    const { hunt, a } = this, { id } = hunt, k = TACKLE_BY[id], time = timeAt(a.clock), land = view.land, wet = WET.includes(id), r = area(land ? 480 : 320), msgH = 34;
    const f: Rect = land ? { x: r.x, y: r.y, w: r.w - 132, h: r.h } : { x: r.x, y: r.y + msgH + 4, w: r.w, h: Math.min(r.h - msgH - 4 - 40, r.w * 1.55) }, w = f.w - 4, h = f.h - 4;
    this.field = { x: f.x + 2, y: f.y + 2, w, h };
    pageBg(this.t, '#58b0b8', '#1c4c78');
    const back = header(`Gather: ${k.name}`, '#2c7c58');
    if (this.left > 0) this.left -= dt;
    else if (!this.done) {
      hunt.step(dt);
      if (pressed(f)) { const p = pressAt(); if (p) { const x = (p.x - f.x - 2) / w, y = (p.y - f.y - 2) / h, hit = hunt.tap(x, y, w, h); this.marks.push({ x, y, t: 0, hit }); sfx(hit ? 'tick' : wet ? 'bubble' : 'type'); } }
      if (hunt.over) { this.done = 0.01; gathered(a, id, hunt.worth); saveAngler(a); sfx(hunt.caught ? 'level' : 'shrink'); }
    } else this.done += dt;
    if (!this.bg || this.bg.width !== w || this.bg.height !== h) this.bg = clearing(id === 'corn' ? 'corn' : id === 'worm' ? 'soil' : wet ? 'shallows' : 'meadow', w, h, time, AREA[this.a.spot]?.clime);
    box(f, '#1c4c40', INK);
    clipped({ x: f.x + 2, y: f.y + 2, w, h }, () => {
      g.save(); g.translate(f.x + 2, f.y + 2); g.drawImage(this.bg!, 0, 0);
      if (wet) { g.save(); g.beginPath(); g.rect(0, 0, w, h - 36); g.clip(); const c = ripple('still', time, AREA[this.a.spot]?.clime)[Math.floor(this.t * 2.5) % 4]; g.globalAlpha = 0.6; for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) g.drawImage(c, x, y); g.restore(); }
      if (time === 'night') { const l = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, Math.max(w, h) * 0.55); l.addColorStop(0, 'rgba(255,240,170,0.34)'); l.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); } // your lamp
      for (const c of [...hunt.critters].sort((p, q) => p.y - q.y)) {
        if (c.got > 0.35) continue;
        if (id === 'worm') { crawler(Math.round(c.x * w), Math.round(c.y * h), c.hid ? 0 : Math.min(1, c.rest * 5), c.got, this.t + c.ph); continue; }
        const move = c.rest <= 0 && !c.got, x = Math.round(c.x * w), y = Math.round(c.y * h), jump = move && id === 'cricket' ? Math.sin(Math.max(0, Math.min(1, c.ph / 0.45)) * 3.1416) * 12 : 0, wig = move || id === 'corn' ? 0 : Math.round(Math.sin(this.t * 9 + c.x * 20)) * 0.6;
        g.fillStyle = wet ? 'rgba(20,60,110,0.35)' : 'rgba(16,40,40,0.3)'; g.fillRect(x - 6, y + 5, 12, 3);
        g.save(); g.translate(x, y - jump - c.got * 50 + wig); if (c.got) { g.globalAlpha = 1 - c.got * 2.6; g.scale(1 + c.got * 2, 1 + c.got * 2); } else if (c.vx > 0) g.scale(-1, 1);
        tackleIcon(id, -6, -6); g.restore();
      }
      for (const m of this.marks) { m.t += dt; if (m.t < 0.4) { const n = 3 + m.t * 26; g.globalAlpha = 1 - m.t * 2.4; g.fillStyle = m.hit ? '#fcf0a0' : '#ffffff'; for (let i = 0; i < 8; i++) { const an = (i / 8) * 6.283; g.fillRect(Math.round(m.x * w + Math.cos(an) * n), Math.round(m.y * h + Math.sin(an) * n * 0.8), 2, 2); } g.globalAlpha = 1; } }
      if (this.left > 0) label(this.left > 0.55 ? 'Ready...' : 'Go!', w / 2, h / 2 - 8, '#ffffff', { align: 'center', scale: 2, shadow: INK });
      g.restore();
    });
    const mr: Rect = land ? { x: f.x + f.w + 4, y: r.y, w: 128, h: 62 } : { x: r.x, y: r.y, w: r.w, h: msgH }, y1 = land ? mr.y + mr.h + 6 : f.y + f.h + 6;
    const say = this.done ? (hunt.caught ? `${hunt.worth} ${k.name}${hunt.worth > 1 && !/s$|Dough|Shrimp/.test(k.name) ? 's' : ''} for your bag!` : 'They were all too quick. Try again tomorrow.') : HOW[id];
    panel(mr, '#48a068'); wrap(say, mr.w - 14).forEach((q, i) => label(q, mr.x + 7, mr.y + 7 + i * 10, INK));
    const bx = land ? mr.x : r.x, bw = land ? mr.w : r.w;
    if (!this.done) {
      g.fillStyle = INK; g.fillRect(bx, y1, bw, 9); g.fillStyle = '#5a6478'; g.fillRect(bx + 1, y1 + 1, bw - 2, 7); g.fillStyle = hunt.time < 3 ? '#e84838' : '#f0b830'; g.fillRect(bx + 1, y1 + 1, Math.round((bw - 2) * (hunt.time / 9)), 7);
      for (let i = 0; i < hunt.critters.length; i++) { if (i >= hunt.caught) g.globalAlpha = 0.3; tackleIcon(id, bx + i * 15, y1 + 14); g.globalAlpha = 1; }
    } else {
      tiny(count(a, id) > 1e6 ? 'IT NEVER RUNS OUT ANYWAY' : `${count(a, id)} IN YOUR BAG NOW`, bx + bw / 2, y1 + 2, '#ffffff', { align: 'center', shadow: INK });
      if (button('done', { x: bx, y: y1 + 12, w: bw, h: 24 }, 'Back to the water', { col: '#d8703c', off: this.done < 0.3 })) this.leave(hunt.caught ? `${hunt.worth} more in the bag. That took half an hour.` : 'Better luck next time.');
    }
    if (back) { if (!this.done) { gathered(a, id, hunt.worth); saveAngler(a); } this.leave(hunt.caught ? `${hunt.worth} more in the bag.` : 'You went back to the water.'); }
  }
}
