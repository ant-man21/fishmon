// What a battle looks like: the two fish on their platforms, particles, move
// animations and weather. Animations are generators: each `yield` waits a frame
// and hands back the seconds that passed.
import { TYPE_INFO, type Type } from '../data/types.ts';
import type { Move, Status, Weather } from '../data/moves.ts';
import { DEX } from '../battle/mon.ts';
import type { Side } from '../battle/engine.ts';
import { backdrop } from '../gfx/backdrop.ts';
import { fish, silhouette } from '../gfx/sprites.ts';
import { g } from '../gfx/ui.ts';
import { circle, disc, line } from '../gfx/brush.ts';
import { mix } from '../art/color.ts';
import { cry, sfx } from '../audio.ts';
import { ROW } from '../gfx/props.ts';
import { Act, ease, TYPE_ROW, tween, wait, type Anim } from './act.ts';
import { SHOW, plain } from './shows.ts';

export { tween, wait, type Anim } from './act.ts';
const R = Math.random;

export interface Actor {
  id: string;
  on: boolean;
  /** 0 to 1 while appearing or shrinking away */
  size: number;
  /** squeezed or stretched, and turned (radians) */
  wide: number;
  rot: number;
  dx: number;
  dy: number;
  alpha: number;
  flash: string | null;
  gape: boolean;
  flip: boolean;
  hidden: boolean;
  st: Status | null;
  /** swim speed: goes up when it strains */
  pace: number;
  beat: number;
}
const actor = (): Actor => ({ id: '', on: false, size: 1, wide: 1, rot: 0, dx: 0, dy: 0, alpha: 1, flash: null, gape: false, flip: false, hidden: false, st: null, pace: 1, beat: 0 });

interface Bit { x: number; y: number; vx: number; vy: number; ay: number; t: number; life: number; col: string; r: number; k: 'dot' | 'ring' | 'bubble' | 'star' | 'leaf' | 'shard' | 'fish' | 'up' | 'down' | 'z' | 'dash'; spin?: number }
type Layer = (t: number) => void;

export class Stage {
  a: [Actor, Actor] = [actor(), actor()];
  w = 240; h = 220; top = 0; left = 0;
  /** a fishing spot */
  arena: string;
  weather: Weather | null = null;
  bits: Bit[] = [];
  layers: Layer[] = [];
  under: Layer[] = [];
  shake = 0;
  dim = 0;
  t = 0;
  constructor(arena: string) { this.arena = arena; }

  /** Where each fish floats, and where its platform is. */
  spot(s: Side): { x: number; y: number; pad: number } {
    const { h, top, left } = this, w = this.w - left;
    if (s === 0) return { x: Math.round(left + Math.max(66, Math.min(w * 0.29, 84))), y: h - 50, pad: h - 13 };
    const base = Math.round(Math.max(top + Math.max(76, (h - top) * 0.5), h - 152)); // never too far apart on a tall screen
    return { x: Math.round(left + Math.max(w * 0.7, w - 78)), y: base - 34, pad: base + 6 };
  }
  bit(b: Partial<Bit> & { x: number; y: number; col: string }): void {
    this.bits.push({ vx: 0, vy: 0, ay: 0, t: 0, life: 0.6, r: 1, k: 'dot', ...b });
  }
  puff(x: number, y: number, col: string[], n: number, sp: number, o: Partial<Bit> = {}): void {
    for (let i = 0; i < n; i++) { const a = R() * 6.283, v = sp * (0.4 + R() * 0.8); this.bit({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, col: col[i % col.length], life: 0.35 + R() * 0.35, r: 1 + R() * 2, ...o }); }
  }

  update(dt: number): void {
    this.t += dt;
    for (const a of this.a) a.beat += dt * a.pace * (a.st === 'slp' || a.st === 'frz' ? (a.st === 'frz' ? 0 : 0.3) : a.st === 'par' ? 0.55 : 1);
    for (const b of this.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.ay * dt; }
    this.bits = this.bits.filter((b) => b.t < b.life);
    this.shake = Math.max(0, this.shake - dt * 14);
    if (this.weather === 'rain' && R() < dt * 60) this.bit({ x: R() * this.w * 1.2, y: -4, vx: -60, vy: 330, col: '#d0e8ff', life: 0.8, k: 'dash', r: 1 });
    if (this.weather === 'hail' && R() < dt * 26) this.bit({ x: R() * this.w * 1.2, y: -4, vx: -40, vy: 170, col: '#f0fcff', life: 1.4, k: 'shard', r: 2 });
    if (this.weather === 'silt' && R() < dt * 70) this.bit({ x: this.w + 4, y: R() * this.h, vx: -190 - R() * 120, vy: R() * 20 - 10, col: R() < 0.5 ? '#c8a468' : '#a08048', life: 1.8, r: 1 + R() * 2 });
    if (R() < dt * 0.7) this.bit({ x: R() * this.w, y: this.h, vy: -26 - R() * 16, col: '#ffffff', life: 6, k: 'bubble', r: 1 + R() * 2 });
    for (const s of [0, 1] as Side[]) {
      const a = this.a[s], p = this.spot(s);
      if (!a.on || a.hidden) continue;
      if (a.st === 'slp' && R() < dt * 1.3) this.bit({ x: p.x + (s ? -20 : 24), y: p.y - 14, vx: 6, vy: -16, col: '#ffffff', life: 1.6, k: 'z' });
      if ((a.st === 'psn' || a.st === 'tox') && R() < dt * 2.5) this.bit({ x: p.x + R() * 50 - 25, y: p.y + R() * 20 - 10, vy: -16, col: '#b860d0', life: 0.9, k: 'bubble', r: 2 });
      if (a.st === 'brn' && R() < dt * 4) this.bit({ x: p.x + R() * 50 - 25, y: p.y + R() * 20 - 8, vy: -26, col: R() < 0.5 ? '#f88030' : '#f8c040', life: 0.5, r: 2 });
      if (a.st === 'par' && R() < dt * 2.5) this.bit({ x: p.x + R() * 56 - 28, y: p.y + R() * 26 - 13, col: '#f8e040', life: 0.16, k: 'star', r: 3 });
    }
  }

  draw(): void {
    const { w, h } = this, me = this.spot(0), foe = this.spot(1);
    const ox = this.shake ? Math.round((R() - 0.5) * this.shake) : 0, oy = this.shake ? Math.round((R() - 0.5) * this.shake) : 0;
    g.save();
    g.beginPath(); g.rect(0, 0, w, h); g.clip();
    g.translate(ox, oy);
    backdrop(this.arena, w, h, this.t, { foe: [foe.x, foe.pad], me: [me.x, me.pad] });
    if (this.weather === 'sun') { g.fillStyle = 'rgba(255,220,120,0.16)'; g.fillRect(0, 0, w, h); }
    if (this.weather === 'rain') { g.fillStyle = 'rgba(30,50,110,0.22)'; g.fillRect(0, 0, w, h); }
    if (this.weather === 'silt') { g.fillStyle = 'rgba(170,130,70,0.22)'; g.fillRect(0, 0, w, h); }
    if (this.dim) { g.fillStyle = `rgba(8,8,32,${this.dim.toFixed(2)})`; g.fillRect(-9, -9, w + 18, h + 18); }
    for (const l of this.under) l(this.t);
    this.drawActor(1); this.drawActor(0);
    for (const b of this.bits) this.drawBit(b);
    for (const l of this.layers) l(this.t);
    g.restore();
  }
  drawActor(s: Side): void {
    const a = this.a[s], p = this.spot(s);
    if (!a.on || !a.id) return;
    const c = fish(a.id, s ? 'front' : 'back', a.beat * 0.9, a.gape ? 22 : 0);
    if (!c) return;
    const bob = a.st === 'frz' ? 0 : Math.round(Math.sin(this.t * (s ? 1.7 : 1.5) + s * 2) * 2);
    const x = Math.round(p.x + a.dx), y = Math.round(p.y + a.dy + bob);
    if (!a.hidden) { // shadow on the platform
      const sw = Math.round((c.width * 0.32) * a.size * Math.max(0.3, 1 - Math.max(0, -a.dy) / 90));
      g.fillStyle = 'rgba(16,28,56,0.3)';
      for (let j = -3; j <= 3; j++) { const q = Math.round(Math.sqrt(1 - (j / 4) ** 2) * sw * 0.9); g.fillRect(x - q, p.pad - 2 + j, q * 2, 1); }
    }
    if (a.hidden || a.alpha <= 0) return;
    const cw = Math.round(c.width * a.size * a.wide), ch = Math.round(c.height * a.size);
    g.save();
    g.globalAlpha = a.alpha;
    g.translate(x, y);
    if (a.rot) g.rotate(a.rot);
    if (a.flip) g.scale(1, -1);
    const src = a.flash ? silhouette(c, a.flash) : c;
    g.drawImage(src, -Math.round(cw / 2), -Math.round(ch / 2), cw, ch);
    if (a.st === 'frz' && !a.flash) { g.globalAlpha = 0.45; g.drawImage(silhouette(c, '#90d8f8'), -Math.round(cw / 2), -Math.round(ch / 2), cw, ch); }
    g.restore();
  }
  private drawBit(b: Bit): void {
    const x = Math.round(b.x), y = Math.round(b.y), r = Math.max(1, Math.round(b.r)), k = b.t / b.life;
    g.fillStyle = b.col;
    if (b.k === 'dot') { const q = k > 0.7 ? Math.max(1, r - 1) : r; g.fillRect(x - (q >> 1), y - (q >> 1), q, q); }
    else if (b.k === 'dash') line(x, y, x - b.vx * 0.04, y - b.vy * 0.04, b.col, r);
    else if (b.k === 'bubble') { g.globalAlpha = 0.8; const d = r * 2 + 1; g.fillRect(x - r + 1, y - r, d - 2, 1); g.fillRect(x - r + 1, y + r, d - 2, 1); g.fillRect(x - r, y - r + 1, 1, d - 2); g.fillRect(x + r, y - r + 1, 1, d - 2); g.fillRect(x - r + 1, y - r + 1, 1, 1); g.globalAlpha = 1; }
    else if (b.k === 'star') { const q = Math.round(b.r * (1 - k * 0.5)); g.fillRect(x - q, y, q * 2 + 1, 1); g.fillRect(x, y - q, 1, q * 2 + 1); g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1); }
    else if (b.k === 'ring') { const q = b.r * (0.2 + k * 0.8); g.globalAlpha = 1 - k; circle(x, y, q, b.col); g.globalAlpha = 1; }
    else if (b.k === 'leaf') { const f = Math.round(Math.sin(b.t * 9 + b.x) * 2); g.fillRect(x - 2, y + f, 4, 2); g.fillRect(x - 1, y - 1 + f, 3, 1); }
    else if (b.k === 'shard') { g.fillRect(x, y - r, 1, r * 2 + 1); g.fillRect(x - 1, y - r + 1, 3, r * 2 - 1); }
    else if (b.k === 'fish') { const d = b.vx < 0 ? 1 : -1; g.fillRect(x - 3, y - 1, 6, 3); g.fillRect(x - 2, y - 2, 4, 5); g.fillRect(x + (d > 0 ? 3 : -5), y - 2, 2, 5); g.fillStyle = '#203050'; g.fillRect(x - d * 2, y - 1, 1, 1); }
    else if (b.k === 'up' || b.k === 'down') { const d = b.k === 'up' ? 1 : -1; for (let i = 0; i < 3; i++) g.fillRect(x - i, y + i * d, i * 2 + 1, 1); g.fillRect(x - 1, y + (d > 0 ? 3 : -5), 3, 3); }
    else if (b.k === 'z') { g.fillRect(x, y, 4, 1); g.fillRect(x + 2, y + 1, 1, 1); g.fillRect(x + 1, y + 2, 1, 1); g.fillRect(x, y + 3, 4, 1); }
  }

  // ---- things that happen ----
  /** A bubble floats in, pops, and the fish is there. */
  *enter(s: Side, id: string, st: Status | null, quiet = false): Anim {
    if (DEX[id].giant && !quiet) { yield* this.rise(s, id, st); return; }
    const a = Object.assign(this.a[s], actor(), { id, st }), p = this.spot(s);
    let k = 0;
    const bub: Layer = () => { const x = p.x + (s ? 60 : -60) * (1 - ease(k)), y = p.y - 60 * (1 - k) ** 2, r = 10 + k * 14; circle(x, y, r, '#ffffff'); circle(x, y, r - 1, '#c8ecff'); g.fillStyle = 'rgba(200,236,255,0.3)'; disc(x, y, r - 2); g.fillStyle = '#ffffff'; g.fillRect(Math.round(x - r * 0.5), Math.round(y - r * 0.5), 3, 2); };
    this.layers.push(bub);
    sfx('bubble');
    yield* tween(0.42, (x) => { k = x; });
    this.layers.splice(this.layers.indexOf(bub), 1);
    sfx('splash');
    this.puff(p.x, p.y, ['#ffffff', '#c8ecff', '#90d0f8'], 26, 120, { k: 'bubble', ay: -60 });
    a.on = true; a.flash = '#ffffff'; a.size = 0.2;
    yield* tween(0.24, (x) => { a.size = 0.2 + 0.8 * ease(x); });
    a.flash = null;
    if (!quiet) cry(id, DEX[id].m);
    yield* tween(0.2, (x) => { a.dy = -Math.sin(x * 3.14) * 5; });
  }
  /** A legend does not come in a bubble: a shadow grows out of the dark, and then the light falls on it. */
  *rise(s: Side, id: string, st: Status | null): Anim {
    const a: Actor = Object.assign(this.a[s], actor(), { id, st, on: true, flash: '#101c40', alpha: 0, size: 0.7 }), p = this.spot(s), d = s ? 1 : -1;
    sfx('dark');
    yield* tween(1.3, (k) => { const e = ease(k); this.dim = Math.min(1, k * 2.4) * 0.55; a.alpha = Math.min(1, k * 1.6); a.dx = d * 96 * (1 - e); a.dy = -10 * Math.sin(k * 3.14); a.size = 0.7 + 0.3 * e; });
    a.dx = a.dy = 0; a.size = 1; yield* wait(0.3);
    cry(id, DEX[id].m); sfx('quake'); this.shake = 12; a.gape = true;
    for (let i = 0; i < 3; i++) this.bit({ x: p.x, y: p.y, col: '#ffffff', k: 'ring', r: 40 + i * 26, life: 0.4 + i * 0.12 });
    this.puff(p.x, p.pad, ['#ffffff', '#c8ecff', '#90d0f8'], 22, 90, { k: 'bubble', ay: -50 });
    a.flash = '#ffffff'; yield* wait(0.1); a.flash = null;
    yield* tween(0.6, (k) => { this.dim = 0.55 * (1 - k); }); this.dim = 0; a.gape = false;
  }
  /** It roars: rings, a red shine, and everything shakes. */
  *temper(s: Side): Anim {
    const a = this.a[s], p = this.spot(s);
    cry(a.id, DEX[a.id].m); this.shake = 10; a.pace = 3; a.gape = true;
    for (let i = 0; i < 3; i++) this.bit({ x: p.x, y: p.y, col: i % 2 ? '#ffffff' : '#f86048', k: 'ring', r: 36 + i * 28, life: 0.35 + i * 0.14 });
    yield* tween(0.7, (k) => { a.flash = Math.floor(k * 7) % 2 ? null : '#f86048'; a.dx = Math.sin(k * 40) * 3 * (1 - k); });
    a.flash = null; a.dx = 0; a.pace = 1; a.gape = false;
  }
  /** Plates of bone break off and sink. */
  *crack(s: Side): Anim {
    const a = this.a[s], p = this.spot(s), w = DEX[a.id].giant ? 104 : 70;
    sfx('rock'); this.shake = 8;
    for (let i = 0; i < 13; i++) this.bit({ x: p.x + (i / 12 - 0.5) * w * 0.8, y: p.y - 12 + ((i * 5) % 9), vx: (i - 6) * 8 + R() * 12, vy: -60 - R() * 50, ay: 210, col: ['#f4ead0', '#d8c4a4', '#a87c58'][i % 3], life: 0.9, k: i % 2 ? 'shard' : 'dot', r: 3 });
    yield* this.tint(s, '#f4ead0', 0.5);
  }
  /** Gone into the dark, until `rise` brings it back. */
  *gone(s: Side): Anim {
    const a = this.a[s];
    cry(a.id, DEX[a.id].m, true); a.pace = 0.2; yield* wait(0.3); sfx('faint');
    yield* tween(0.9, (k) => { this.dim = 0.5 * k; a.alpha = 1 - k; a.dy = 14 * k; if (k > 0.4) a.flash = '#101c40'; });
    a.on = false; yield* wait(0.35);
  }
  /** The sea floor shakes under one of the two. */
  *quake(s: Side): Anim {
    const a = this.a[s], p = this.spot(s);
    sfx('quake'); this.shake = 18;
    for (let i = 0; i < 18; i++) this.bit({ x: p.x + (i - 8.5) * 7, y: p.pad - 1, vx: (i - 8.5) * 5, vy: -50 - R() * 70, ay: 150, col: ['#d8c090', '#a88858', '#f0e0b8'][i % 3], life: 0.8, r: 1 + (i % 3) });
    yield* tween(0.8, (k) => { a.dy = -Math.abs(Math.sin(k * 15)) * 9 * (1 - k); a.rot = Math.sin(k * 22) * 0.12 * (1 - k); if (k < 0.7) this.shake = Math.max(this.shake, 9); });
    a.dy = 0; a.rot = 0;
  }
  *leave(s: Side): Anim {
    const a = this.a[s], p = this.spot(s);
    sfx('shrink');
    a.flash = '#ffffff';
    yield* tween(0.24, (k) => { a.size = 1 - 0.9 * ease(k); });
    a.on = false; a.flash = null; a.size = 1;
    this.puff(p.x, p.y, ['#ffffff', '#c8ecff'], 12, 70, { k: 'bubble', ay: -50 });
    yield* wait(0.1);
  }
  *faint(s: Side): Anim {
    const a = this.a[s];
    cry(a.id, DEX[a.id].m, true);
    a.pace = 0; a.hidden = false;
    yield* wait(0.45);
    sfx('faint');
    a.flip = true;
    yield* tween(0.7, (k) => { a.dy = k * k * 46; a.alpha = 1 - Math.max(0, k - 0.35) / 0.65; });
    Object.assign(a, actor());
  }
  *hurt(s: Side, eff: number, crit: boolean, type: Type | null): Anim {
    const a = this.a[s], p = this.spot(s), big = eff > 1 || crit, col = type ? TYPE_INFO[type].col : '#ffffff';
    sfx(eff > 1 ? 'super' : eff < 1 ? 'weak' : 'hit');
    this.shake = big ? 9 : eff < 1 ? 0 : 4;
    this.puff(p.x, p.y, ['#ffffff', mix(col, '#ffffff', 0.4), col], big ? 26 : 12, big ? 150 : 90);
    this.bit({ x: p.x, y: p.y, col: '#ffffff', k: 'ring', r: big ? 34 : 20, life: 0.28 });
    a.hidden = false;
    yield* tween(big ? 0.42 : 0.3, (k) => { a.flash = Math.floor(k * (big ? 8 : 6)) % 2 ? null : '#ffffff'; a.dx = Math.sin(k * 26) * (big ? 5 : 3) * (1 - k); });
    a.flash = null; a.dx = 0;
  }
  *tint(s: Side, col: string, t = 0.4): Anim {
    const a = this.a[s];
    yield* tween(t, (k) => { a.flash = Math.floor(k * 6) % 2 ? null : col; });
    a.flash = null;
  }
  *arrows(s: Side, up: boolean): Anim {
    const p = this.spot(s);
    sfx(up ? 'up' : 'down');
    for (let i = 0; i < 9; i++) this.bit({ x: p.x - 32 + i * 8, y: p.y + (up ? 26 : -26) + R() * 14, vy: up ? -80 : 80, col: up ? (i % 2 ? '#f8a040' : '#f8d060') : i % 2 ? '#5888e8' : '#90b8f8', life: 0.6, k: up ? 'up' : 'down' });
    yield* wait(0.45);
  }
  *heal(s: Side): Anim {
    const p = this.spot(s);
    sfx('heal');
    for (let i = 0; i < 14; i++) this.bit({ x: p.x + R() * 70 - 35, y: p.y + R() * 36, vy: -34 - R() * 30, col: ['#80f0a0', '#c8ffd0', '#58d888'][i % 3], life: 0.8, k: i % 3 ? 'star' : 'bubble', r: 3 });
    yield* wait(0.35);
  }
  *guard(s: Side): Anim {
    const p = this.spot(s);
    let k = 0;
    const l: Layer = () => { g.globalAlpha = 0.9 * (1 - k * k); for (let i = 0; i < 3; i++) circle(p.x, p.y, 42 + i * 2 + Math.sin(k * 9) * 2, ['#ffffff', '#90f0d8', '#58c8c8'][i]); g.fillStyle = 'rgba(144,240,216,0.22)'; disc(p.x, p.y, 41); g.globalAlpha = 1; };
    this.layers.push(l); sfx('guard');
    yield* tween(0.6, (x) => { k = x; });
    this.layers.splice(this.layers.indexOf(l), 1);
  }
  *confused(s: Side): Anim {
    const p = this.spot(s);
    for (let i = 0; i < 10; i++) { this.bit({ x: p.x + Math.cos(i * 0.8) * 26, y: p.y - 26 + Math.sin(i * 0.8) * 7, col: i % 2 ? '#f8e060' : '#f890c0', life: 0.35, k: 'star', r: 3 }); if (i % 3 === 0) sfx('tick'); yield* wait(0.05); }
  }
  /** Urchins or poison settle on one side of the floor. */
  *scatter(s: Side, what: string): Anim {
    const p = this.spot(s), bad = what === 'toxin';
    sfx(bad ? 'poison' : 'rock');
    for (let i = 0; i < 12; i++) this.bit({ x: p.x + R() * 90 - 45, y: p.pad - 50 + R() * 12, vy: 90, col: bad ? ['#a04cb8', '#d888e8'][i % 2] : ['#383050', '#604c80'][i % 2], life: 0.5, k: bad ? 'bubble' : 'star', r: 4 });
    yield* wait(0.5);
  }
  *miss(s: Side): Anim {
    const a = this.a[s], d = s ? 1 : -1;
    if (a.hidden) { yield* wait(0.2); return; }
    yield* tween(0.34, (k) => { a.dx = Math.sin(k * 3.14) * 26 * d; a.alpha = 0.5 + 0.5 * Math.abs(1 - 2 * k); });
    a.dx = 0; a.alpha = 1;
  }

  /** Plays a move from side `s`. The hit itself is a separate event. */
  *move(s: Side, m: Move, charging = false): Anim {
    const a = this.a[s], u = this.spot(s);
    if (charging) {
      const pal = m.type ? TYPE_ROW[m.type] : ROW.water;
      if (m.charge === 'under') new Act(this, s, m).billow(u.x, u.pad, ROW.mud, { n: 9, wide: 34 }); else sfx('splash');
      this.puff(u.x, m.charge === 'under' ? u.pad : u.y, [pal[0], pal[1], pal[2]], 22, 90);
      const to = m.charge === 'up' ? -130 : m.charge === 'under' ? 46 : 0;
      yield* tween(0.4, (k) => { a.dy = to * ease(k); a.alpha = 1 - ease(k); });
      a.hidden = true; a.dy = 0; a.alpha = 1;
      return;
    }
    if (a.hidden) { a.hidden = false; a.alpha = 1; }
    a.pace = 3;
    const q = new Act(this, s, m);
    yield* (SHOW[m.id] ?? plain)(q);
    q.end();
  }
  /** Runs beside the main script. */
  side: Anim[] = [];
  after(a: Anim): void { a.next(); this.side.push(a); }
  runSide(dt: number): void { this.side = this.side.filter((a) => !a.next(dt).done); }
}
