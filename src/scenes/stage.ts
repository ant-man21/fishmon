// What a battle looks like: the two fish on their platforms, particles, move
// animations and weather. Animations are generators: each `yield` waits a frame
// and hands back the seconds that passed.
import { TYPE_INFO, type Type } from '../data/types.ts';
import { MOVES, type Move, type Status, type Weather } from '../data/moves.ts';
import type { Water } from '../data/species.ts';
import { DEX } from '../battle/mon.ts';
import type { Side } from '../battle/engine.ts';
import { backdrop } from '../gfx/backdrop.ts';
import { fish, silhouette } from '../gfx/sprites.ts';
import { g } from '../gfx/ui.ts';
import { mix } from '../art/color.ts';
import { cry, sfx } from '../audio.ts';

export type Anim<T = void> = Generator<void, T, number>;
export function* wait(t: number): Anim { while (t > 0) t -= yield; }
export function* tween(t: number, f: (k: number) => void): Anim { let k = 0; while (k < 1) { k = Math.min(1, k + (yield) / t); f(k); } }
const ease = (k: number) => k * k * (3 - 2 * k);
const R = Math.random;

export interface Actor {
  id: string;
  on: boolean;
  /** 0 to 1 while appearing or shrinking away */
  size: number;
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
const actor = (): Actor => ({ id: '', on: false, size: 1, dx: 0, dy: 0, alpha: 1, flash: null, gape: false, flip: false, hidden: false, st: null, pace: 1, beat: 0 });

interface Bit { x: number; y: number; vx: number; vy: number; ay: number; t: number; life: number; col: string; r: number; k: 'dot' | 'ring' | 'bubble' | 'star' | 'leaf' | 'shard' | 'fish' | 'up' | 'down' | 'z'; spin?: number }
type Layer = (t: number) => void;

/** How each move plays. Anything not listed falls back on its type and category. */
const STYLE: Record<string, string> = {
  'vacuum-maw': 'vacuum', 'implosion-gulp': 'vacuum', undertow: 'whirl', 'death-roll': 'whirl', 'serpent-coil': 'whirl',
  'quick-nip': 'bite', 'fin-nip': 'bite', slingjaw: 'bite', 'feeding-frenzy': 'frenzy', 'relic-nip': 'bite', 'gloom-nip': 'bite', 'coral-crunch': 'bite', 'static-nip': 'bite', 'lightless-lunge': 'dark-bite', 'weedbed-ambush': 'bite', 'primeval-rage': 'frenzy',
  'spiny-dorsal': 'slash', 'kelp-cutter': 'slash', 'bill-slash': 'slash', 'sail-slash': 'slash', 'venom-spines': 'slash', 'spine-jab': 'slash', 'ice-fin': 'slash', 'flash-fin': 'slash', 'weed-whip': 'slash', 'frond-flurry': 'slash',
  'rogue-wave': 'wave', 'tidal-cannon': 'beam', riptide: 'wave', mudslide: 'wave', 'red-tide': 'wave', 'green-water': 'wave',
  'jet-spit': 'stream', 'ember-spit': 'stream', 'toxic-mucus': 'stream', 'mud-puff': 'stream', 'root-drain': 'drain', necrotize: 'cloud', 'air-glide': 'gust', 'spray-gale': 'gust', 'polar-gale': 'gust',
  'throat-flare': 'roar', 'sonic-grunt': 'roar', startle: 'roar', 'ancestral-pulse': 'roar', 'fossil-force': 'fall',
  'black-smoker': 'erupt', 'vent-eruption': 'erupt', brinicle: 'spear', 'bloom-burst': 'burst', 'seabed-slam': 'quake', 'quake-omen': 'quake', 'atoll-crash': 'fall', rockfall: 'fall', 'floe-crash': 'fall', 'pebble-flick': 'stream',
  'shock-pulse': 'bolt', '860-volt-jolt': 'bolt', 'volt-slip': 'bolt', 'numbing-field': 'bolt',
  'crush-depth': 'dark', 'midnight-zone': 'dark', 'deep-grudge': 'dark', 'blank-stare': 'dark', glimmer: 'stars', starfield: 'stars', 'photophore-flash': 'flash', 'prism-beam': 'beam', 'coral-beam': 'beam', 'mirror-scale': 'beam', 'hypnotic-lure': 'lure', 'silver-scatter': 'stars',
  swarm: 'swarm', 'school-rush': 'swarm', 'spore-cloud': 'cloud', tetrodotoxin: 'cloud', sear: 'erupt', tangle: 'cloud', 'fan-display': 'roar', 'numbing-cold': 'gust',
  'bubble-nest': 'heal', 'marine-snow': 'heal', 'sun-soak': 'heal', 'mucus-cocoon': 'heal', 'cleaning-station': 'heal',
};

export class Stage {
  a: [Actor, Actor] = [actor(), actor()];
  w = 240; h = 220; top = 0; left = 0;
  arena: Water;
  weather: Weather | null = null;
  bits: Bit[] = [];
  layers: Layer[] = [];
  under: Layer[] = [];
  shake = 0;
  dim = 0;
  t = 0;
  constructor(arena: Water) { this.arena = arena; }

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
    if (this.weather === 'rain' && R() < dt * 60) this.bit({ x: R() * this.w * 1.2, y: -4, vx: -60, vy: 330, col: '#d0e8ff', life: 0.8, k: 'dot', r: 1 });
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
    backdrop(g, this.arena, w, h, this.t, { foe: [foe.x, foe.pad], me: [me.x, me.pad] });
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
    const cw = Math.round(c.width * a.size), ch = Math.round(c.height * a.size);
    g.save();
    g.globalAlpha = a.alpha;
    g.translate(x, y);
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
    const a = this.a[s], u = this.spot(s), v = this.spot((1 - s) as Side), dir = s ? -1 : 1;
    const base = m.type ? TYPE_INFO[m.type].col : '#a0a0a0', pal = PALETTE[m.type ?? 'SCHOOL'] ?? [base, mix(base, '#ffffff', 0.5), '#ffffff'];
    if (charging) {
      sfx('splash');
      this.puff(u.x, u.y, pal, 22, 90);
      const to = m.charge === 'up' ? -130 : m.charge === 'under' ? 46 : 0;
      yield* tween(0.4, (k) => { a.dy = to * ease(k); a.alpha = 1 - ease(k); });
      a.hidden = true; a.dy = 0; a.alpha = 1;
      return;
    }
    if (a.hidden) { a.hidden = false; a.alpha = 1; }
    if (m.cat === '-' && !STYLE[m.id]) { yield* this.aura(s, pal, m); return; }
    const lunge = function* (reach: number, t: number): Anim { yield* tween(t, (k) => { const e = Math.sin(ease(k) * 3.14); a.dx = (v.x - u.x) * reach * e; a.dy = (v.y - u.y) * reach * e; }); };
    const style = STYLE[m.id] ?? (m.cat === 'P' ? (m.charge === 'under' ? 'erupt' : 'ram') : 'stream');
    const back = () => { a.dx = 0; a.dy = 0; a.gape = false; a.pace = 1; };
    a.pace = 3;
    switch (style) {
      case 'ram': {
        yield* tween(0.14, (k) => { a.dx = -10 * dir * k; });
        sfx('splash');
        yield* tween(0.16, (k) => { a.dx = -10 * dir + ((v.x - u.x) * 0.72 + 10 * dir) * k * k; a.dy = (v.y - u.y) * 0.72 * k * k; if (R() < 0.8) this.bit({ x: u.x + a.dx, y: u.y + a.dy + R() * 20 - 10, col: '#ffffff', k: 'bubble', r: 2, life: 0.4 }); });
        this.puff(v.x - 14 * dir, v.y, pal, 16, 130, { k: 'star', r: 5 });
        this.after(tween(0.22, (k) => { a.dx = (v.x - u.x) * 0.72 * (1 - ease(k)); a.dy = (v.y - u.y) * 0.72 * (1 - ease(k)); if (k === 1) back(); }));
        return;
      }
      case 'bite': case 'dark-bite': case 'frenzy': {
        const n = style === 'frenzy' ? 3 : 1;
        if (style === 'dark-bite') yield* tween(0.25, (k) => { this.dim = 0.6 * k; a.alpha = 1 - k * 0.9; });
        a.gape = true;
        for (let i = 0; i < n; i++) {
          yield* tween(n > 1 ? 0.11 : 0.17, (k) => { a.dx = (v.x - u.x) * 0.66 * k * k; a.dy = (v.y - u.y) * 0.66 * k * k; });
          yield* this.jaws(v.x + (i - (n - 1) / 2) * 14, v.y, pal[0], n > 1 ? 0.13 : 0.2);
          this.puff(v.x, v.y, ['#ffffff', pal[1]], 8, 100);
          if (i < n - 1) yield* tween(0.07, (k) => { a.dx = (v.x - u.x) * 0.66 * (1 - k * 0.5); a.dy = (v.y - u.y) * 0.66 * (1 - k * 0.5); });
        }
        a.gape = false; a.alpha = 1; this.dim = 0;
        this.after(tween(0.2, (k) => { a.dx = (v.x - u.x) * 0.66 * (1 - ease(k)); a.dy = (v.y - u.y) * 0.66 * (1 - ease(k)); if (k === 1) back(); }));
        return;
      }
      case 'slash': {
        const n = m.hits ? 1 : 2;
        this.after(lunge(0.6, 0.45));
        yield* wait(0.16);
        for (let i = 0; i < n; i++) { sfx('slash'); let k = 0; const f = i ? -1 : 1, l: Layer = () => { for (let j = 0; j < 3; j++) for (let q = 0; q < 26; q++) { const w = q / 26; if (w > k * 1.6 || w < k * 1.6 - 0.75) continue; g.fillStyle = [pal[1], '#ffffff', pal[0]][j]; g.fillRect(Math.round(v.x + (w - 0.5) * 56 * f), Math.round(v.y + (w - 0.5) * 44 + j * 6 - 6), 3, 2); } }; this.layers.push(l); yield* tween(0.15, (x) => { k = x; }); this.layers.splice(this.layers.indexOf(l), 1); }
        this.puff(v.x, v.y, pal, 10, 90);
        break;
      }
      case 'vacuum': { // the bass special: open wide, everything rushes in
        a.gape = true; sfx('suck');
        const b = this.a[1 - s], mx = u.x + 42 * dir, my = u.y - (s ? -4 : 14);
        let q0 = 0;
        const rings: Layer = () => { for (let i = 0; i < 5; i++) { const q = 1 - ((q0 * 2.4 + i / 5) % 1), x = mx + (v.x - mx) * q, y = my + (v.y - my) * q; g.globalAlpha = 0.75 * (1 - q * 0.7); circle(x, y, 4 + q * 26, i % 2 ? '#ffffff' : '#a8dcf8'); } g.globalAlpha = 1; };
        this.under.push(rings);
        yield* tween(0.75, (k) => {
          q0 = k;
          for (let i = 0; i < 6; i++) { const an = R() * 6.28, r = 0.5 + R() * 0.6, px = v.x + Math.cos(an) * 46 * r, py = v.y + Math.sin(an) * 34 * r, life = 0.2 + R() * 0.12; this.bit({ x: px, y: py, vx: (mx - px) / life, vy: (my - py) / life, col: ['#ffffff', '#c8ecff', '#80c0e8'][i % 3], life, k: i % 3 ? 'dot' : 'bubble', r: 1 + R() * 2 }); }
          const e = ease(k); this.shake = 3 * k;
          b.dx = (mx - v.x) * 0.55 * e + Math.sin(k * 40) * 2; b.dy = (my - v.y) * 0.55 * e; b.size = 1 - 0.3 * e;
        });
        this.under.splice(this.under.indexOf(rings), 1);
        yield* this.jaws(v.x + b.dx, v.y + b.dy, pal[0], 0.16);
        this.after(tween(0.25, (k) => { b.dx *= 1 - k; b.dy *= 1 - k; b.size = Math.min(1, b.size + k * 0.2); if (k === 1) { b.dx = 0; b.dy = 0; b.size = 1; } }));
        break;
      }
      case 'whirl': {
        sfx('wave');
        const b = this.a[1 - s];
        yield* tween(0.8, (k) => { for (let i = 0; i < 3; i++) { const an = k * 16 + i * 2.1, r = 40 * (1 - k * 0.5); this.bit({ x: v.x + Math.cos(an) * r, y: v.y + Math.sin(an) * r * 0.45 + (i - 1) * 6, col: pal[i], life: 0.25, r: 3 }); } b.dx = Math.sin(k * 25) * 5; });
        b.dx = 0;
        break;
      }
      case 'wave': { // steep front, long back, foam curling over the top
        let k = 0; sfx('wave');
        const W = 130, dark = mix(pal[0], '#101c40', 0.25), l: Layer = () => {
          const front = s ? this.w + 20 - k * (this.w + W + 30) : -20 + k * (this.w + W + 30), H = 84 * Math.min(1, k * 4) * (k > 0.8 ? (1 - k) * 5 : 1), base = Math.round(v.y + (u.y - v.y) * (s ? k : 1 - k) * 0.7 + 42);
          for (let i = 0; i < W; i += 2) {
            const q = i / W, hh = Math.round(H * Math.min(1, q * 7) ** 0.6 * (1 - q) ** 0.9 + Math.sin(i * 0.3 + k * 30) * 2), x = Math.round(front - dir * i);
            if (hh < 2) continue;
            g.fillStyle = pal[0]; g.fillRect(x, base - hh, 2, hh);
            g.fillStyle = dark; g.fillRect(x, base - Math.round(hh * 0.45), 2, Math.round(hh * 0.45));
            g.fillStyle = pal[1]; g.fillRect(x, base - Math.round(hh * 0.78), 2, 3);
            g.fillStyle = '#ffffff'; g.fillRect(x, base - hh - 2, 2, i < 30 ? 7 : 3);
          }
          g.fillStyle = '#ffffff';
          for (let i = 0; i < 5; i++) disc(front + dir * (2 + i * 2) - dir * 8, base - H * 0.86 + i * 5, 7 - i);
        };
        this.layers.push(l);
        yield* tween(0.95, (x) => { k = x; const fx = s ? this.w + 20 - k * (this.w + W) : -20 + k * (this.w + W); for (let i = 0; i < 2; i++) this.bit({ x: fx, y: v.y - 30 + R() * 60, vx: dir * 60, vy: -50 - R() * 50, ay: 160, col: i ? '#ffffff' : pal[1], k: i ? 'bubble' : 'dot', r: 2 }); });
        this.layers.splice(this.layers.indexOf(l), 1);
        break;
      }
      case 'stream': case 'drain': {
        const from = style === 'drain' ? v : u, to = style === 'drain' ? u : v, d2 = style === 'drain' ? -dir : dir;
        a.gape = style === 'stream';
        const stone = m.type === 'REEF';
        for (let i = 0; i < (stone ? 7 : 18); i++) for (let n = 0; n < (stone ? 1 : 3); n++) { if (i % 4 === 0 && !n) sfx(m.type === 'VENT' ? 'fire' : m.type === 'VENOM' ? 'poison' : 'bubble'); const life = 0.34, x = from.x + 34 * d2, y = from.y - 8 + R() * 12; this.bit({ x, y, vx: (to.x + R() * 16 - 8 - x) / life, vy: (to.y + R() * 16 - 8 - y) / life - 40, ay: 230, col: pal[(i + n) % 3], life, k: m.type === 'KELP' ? 'leaf' : (i + n) % 3 ? 'dot' : 'bubble', r: stone ? 5 : 2 + R() * 3 }); if (stone || n === 2) yield* wait(stone ? 0.07 : 0.03); }
        yield* wait(0.28);
        this.puff(to.x, to.y, pal, 10, 70);
        break;
      }
      case 'beam': {
        a.gape = true;
        let k = 0; sfx(m.type === 'TIDE' ? 'wave' : 'shine');
        const l: Layer = () => { const x0 = u.x + 34 * dir, y0 = u.y - 6, e = Math.min(1, k * 3), n = 40, wd = (m.type === 'TIDE' ? 9 : 6) * (k > 0.8 ? (1 - k) * 5 : 1); for (let i = 0; i < n * e; i++) { const q = i / n, x = x0 + (v.x - x0) * q, y = y0 + (v.y - y0) * q; const c = m.type === 'LUMEN' ? ['#f87890', '#f8c050', '#f8f880', '#70e890', '#70c8f8', '#c088f8'][Math.floor(q * 10 + k * 20) % 6] : pal[(i + Math.floor(k * 30)) % 2]; const ww = wd + Math.sin(i * 0.9 + k * 40) * 1.5; g.fillStyle = c; g.fillRect(Math.round(x) - 2, Math.round(y - ww / 2), 6, Math.round(ww)); g.fillStyle = '#ffffff'; g.fillRect(Math.round(x) - 2, Math.round(y - ww / 6), 6, Math.max(1, Math.round(ww / 3))); } };
        this.layers.push(l);
        yield* tween(0.65, (x) => { k = x; if (x > 0.35) this.puff(v.x, v.y, [pal[1], '#ffffff'], 1, 110, { k: 'star', r: 4 }); });
        this.layers.splice(this.layers.indexOf(l), 1);
        break;
      }
      case 'gust': {
        sfx('wave');
        yield* tween(0.75, () => { for (let i = 0; i < 3; i++) this.bit({ x: s ? this.w + 5 : -5, y: v.y - 40 + R() * 90, vx: dir * (330 + R() * 160), vy: R() * 40 - 20, col: pal[i], life: 0.8, k: m.type === 'FROST' ? 'shard' : 'dot', r: 1 + R() * 2 }); });
        break;
      }
      case 'roar': {
        a.gape = true; cry(a.id, DEX[a.id].m); sfx('quake');
        for (let i = 0; i < 4; i++) { this.bit({ x: u.x + 26 * dir, y: u.y - 6, col: pal[i % 2], k: 'ring', r: 60, life: 0.5, vx: (v.x - u.x) * 1.4, vy: (v.y - u.y) * 1.4 }); this.shake = 3; yield* wait(0.12); }
        yield* wait(0.2);
        break;
      }
      case 'erupt': {
        sfx('fire'); this.shake = 6;
        yield* tween(0.65, () => { for (let i = 0; i < 3; i++) this.bit({ x: v.x + R() * 34 - 17, y: v.pad, vx: R() * 40 - 20, vy: -170 - R() * 110, ay: 130, col: pal[i], life: 0.5, r: 2 + R() * 4 }); });
        break;
      }
      case 'spear': {
        let k = 0; sfx('ice');
        const l: Layer = () => { const H = Math.round((v.y + 16) * Math.min(1, k * 1.7)); for (let y = 0; y < H; y++) { const w = Math.max(1, Math.round(9 * (1 - y / (v.y + 26)) + Math.sin(y * 0.5) * 1.5)); g.fillStyle = pal[0]; g.fillRect(v.x - w, y, w * 2, 1); g.fillStyle = '#ffffff'; g.fillRect(v.x - w + 1, y, 2, 1); g.fillStyle = pal[1]; g.fillRect(v.x - w + 3, y, w, 1); } };
        this.layers.push(l);
        yield* tween(0.6, (x) => { k = x; });
        this.layers.splice(this.layers.indexOf(l), 1);
        this.puff(v.x, v.y, pal, 18, 120, { k: 'shard', ay: 160 });
        break;
      }
      case 'burst': {
        sfx('fire');
        for (let i = 0; i < 5; i++) { this.puff(v.x + R() * 50 - 25, v.y + R() * 36 - 18, pal, 14, 100, { k: 'leaf' }); this.bit({ x: v.x, y: v.y, k: 'ring', r: 26 + i * 6, col: pal[1], life: 0.35 }); this.shake = 5; yield* wait(0.1); }
        break;
      }
      case 'fall': {
        for (let i = 0; i < 9; i++) { if (i % 2 === 0) sfx('rock'); this.bit({ x: v.x + R() * 60 - 30, y: v.y - 95, vy: 210 + R() * 60, ay: 200, col: pal[i % 3], life: 0.42, k: m.type === 'FROST' ? 'shard' : 'dot', r: m.type === 'FROST' ? 7 : 5 + R() * 6 }); this.shake = 3; yield* wait(0.06); }
        yield* wait(0.2);
        break;
      }
      case 'quake': {
        sfx('quake');
        this.after(lunge(0.05, 0.3));
        yield* tween(0.8, () => { this.shake = 11; if (R() < 0.6) this.bit({ x: R() * this.w, y: v.pad + R() * 50, vy: -70 - R() * 50, ay: 260, col: pal[Math.floor(R() * 3)], life: 0.5, r: 3 + R() * 2 }); });
        break;
      }
      case 'bolt': {
        for (let n = 0; n < 4; n++) {
          sfx('zap');
          const pts: [number, number][] = Array.from({ length: 9 }, (_, i) => { const q = i / 8; return [u.x + 30 * dir + (v.x - u.x - 30 * dir) * q + (i % 8 ? R() * 18 - 9 : 0), u.y - 6 + (v.y - u.y + 6) * q + (i % 8 ? R() * 22 - 11 : 0)]; });
          const l: Layer = () => { for (const [c, w] of [[pal[0], 3], ['#ffffff', 1]] as [string, number][]) for (let i = 0; i < 8; i++) for (let j = 0; j < 12; j++) { const q = j / 12; g.fillStyle = c; g.fillRect(Math.round(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * q - w / 2), Math.round(pts[i][1] + (pts[i + 1][1] - pts[i][1]) * q - w / 2), w, w); } };
          this.layers.push(l); this.dim = 0.3; yield* wait(0.08); this.layers.splice(this.layers.indexOf(l), 1); this.dim = 0;
          this.puff(v.x, v.y, ['#f8f080', '#ffffff'], 4, 110, { k: 'star', r: 4 });
          yield* wait(0.05);
        }
        break;
      }
      case 'dark': {
        sfx('dark');
        let k = 0;
        const l: Layer = () => { const r = 46 * (1 - k * 0.75); for (let i = 0; i < 3; i++) circle(v.x, v.y, r + i * 4, ['#6858c0', '#383070', '#181438'][i]); if (k < 0.85) for (const d of [-9, 9]) { g.fillStyle = '#c8f0f0'; const e = Math.round(3 + Math.sin(k * 3.14) * 4); g.fillRect(v.x + d - 3, v.y - 26 - (e >> 1), 6, e); g.fillStyle = '#101020'; g.fillRect(v.x + d - 1, v.y - 27, 2, 3); } };
        this.under.push(l);
        yield* tween(0.8, (x) => { k = x; this.dim = 0.72 * Math.sin(x * 3.14) ** 0.6; if (R() < 0.6) { const an = R() * 6.28; this.bit({ x: v.x + Math.cos(an) * 46, y: v.y + Math.sin(an) * 40, vx: -Math.cos(an) * 120, vy: -Math.sin(an) * 105, col: pal[1], life: 0.35, r: 2 }); } });
        this.under.splice(this.under.indexOf(l), 1); this.dim = 0;
        break;
      }
      case 'stars': {
        for (let i = 0; i < 12; i++) { if (i % 4 === 0) sfx('shine'); const life = 0.36, x = u.x + 24 * dir + R() * 20 - 10, y = u.y - 20 + R() * 34; this.bit({ x, y, vx: (v.x + R() * 40 - 20 - x) / life, vy: (v.y + R() * 30 - 15 - y) / life, col: pal[i % 3], life, k: 'star', r: 5 }); yield* wait(0.04); }
        yield* wait(0.3);
        break;
      }
      case 'flash': {
        sfx('shine');
        let k = 0; const l: Layer = () => { g.fillStyle = `rgba(255,255,255,${(Math.sin(k * 3.14) * 0.9).toFixed(2)})`; g.fillRect(-9, -9, this.w + 18, this.h + 18); };
        this.layers.push(l);
        yield* tween(0.5, (x) => { k = x; });
        this.layers.splice(this.layers.indexOf(l), 1);
        break;
      }
      case 'lure': {
        let k = 0;
        const l: Layer = () => { const x = v.x - 34 * dir + Math.sin(k * 14) * 12, y = v.y - 16 + Math.cos(k * 9) * 6; for (let i = 3; i > 0; i--) { g.globalAlpha = 0.25; g.fillStyle = '#90f8e0'; disc(x, y, 4 + i * 4 + Math.sin(k * 30) * 2); } g.globalAlpha = 1; g.fillStyle = '#ffffff'; disc(x, y, 3); };
        this.layers.push(l); sfx('shine');
        yield* tween(1, (x) => { k = x; this.dim = 0.6 * Math.sin(x * 3.14) ** 0.5; });
        this.layers.splice(this.layers.indexOf(l), 1); this.dim = 0;
        break;
      }
      case 'swarm': {
        for (let i = 0; i < 26; i++) { if (i % 6 === 0) sfx('splash'); this.bit({ x: s ? this.w + 8 : -8, y: v.y + 30 - R() * 60 + (s ? 0 : 20), vx: dir * (300 + R() * 90), vy: (s ? 1 : -1) * (10 + R() * 30), col: ['#d8e4ec', '#a8b8c8', pal[1]][i % 3], life: 0.9, k: 'fish' }); yield* wait(0.018); }
        yield* wait(0.3);
        break;
      }
      case 'cloud': {
        sfx(m.type === 'VENOM' ? 'poison' : 'bubble');
        yield* tween(0.7, () => { this.bit({ x: v.x + R() * 64 - 32, y: v.y - 34 + R() * 20, vy: 38, col: pal[Math.floor(R() * 3)], life: 0.8, k: m.type === 'KELP' ? 'leaf' : 'bubble', r: 3 }); });
        break;
      }
      case 'heal': yield* this.aura(s, ['#80f0a0', '#c8ffd0', '#ffffff'], m); break;
    }
    back();
  }
  /** Runs beside the main script. */
  side: Anim[] = [];
  after(a: Anim): void { a.next(); this.side.push(a); }
  runSide(dt: number): void { this.side = this.side.filter((a) => !a.next(dt).done); }

  private *aura(s: Side, pal: string[], m: Move): Anim {
    const a = this.a[s], p = this.spot(s);
    sfx(m.weather === 'rain' ? 'wave' : m.hazard ? 'rock' : m.heal ? 'heal' : 'shine');
    for (let i = 0; i < 3; i++) { this.bit({ x: p.x, y: p.y, k: 'ring', r: 44, col: pal[i % 2], life: 0.45 }); for (let j = 0; j < 6; j++) this.bit({ x: p.x + R() * 76 - 38, y: p.y + 26, vy: -70 - R() * 40, col: pal[j % 3], life: 0.6, k: j % 2 ? 'star' : 'dot', r: 3 }); a.dy = i % 2 ? 0 : -3; yield* wait(0.13); }
    a.dy = 0; a.pace = 1;
  }
  private *jaws(x: number, y: number, col: string, t: number): Anim {
    let k = 0; sfx('bite');
    const l: Layer = () => {
      const gap = 24 * (1 - Math.min(1, k * 1.6));
      for (const d of [-1, 1]) for (let i = -3; i <= 3; i++) for (let j = 0; j < 11; j++) { const w = Math.max(1, Math.round((11 - j) * 0.42)); g.fillStyle = j < 2 ? col : i % 2 ? '#e8e8d8' : '#ffffff'; g.fillRect(Math.round(x + i * 8 - w), Math.round(y + d * (gap + 11 - j) + (d > 0 ? -1 : 0)), w * 2, 1); }
    };
    this.layers.push(l);
    yield* tween(t, (q) => { k = q; });
    this.layers.splice(this.layers.indexOf(l), 1);
  }
}
const PALETTE: Partial<Record<Type, string[]>> = {
  TIDE: ['#3f86e0', '#a8dcf8', '#ffffff'], KELP: ['#4ba046', '#a8d860', '#e0f8a0'], VENT: ['#e8522c', '#f8a030', '#f8e868'], VOLT: ['#f8d830', '#f8f8a0', '#ffffff'], FROST: ['#78c8e8', '#c8f0fc', '#ffffff'], VENOM: ['#a04cb8', '#d888e8', '#70b850'],
  ABYSS: ['#383068', '#7868c0', '#1c1838'], LUMEN: ['#f078a8', '#f8f090', '#90f0f0'], ARMOR: ['#8a93a8', '#d8e0ec', '#ffffff'], SILT: ['#a87c40', '#d8b878', '#785830'], REEF: ['#b87058', '#e0b090', '#806050'], HUNTER: ['#7a3038', '#e85048', '#ffffff'], BRAWL: ['#e06038', '#f8c060', '#ffffff'], GLIDE: ['#90b0f0', '#d8e8fc', '#ffffff'], ANCIENT: ['#5a58c8', '#a8a0f8', '#f8d878'], SCHOOL: ['#c0c8a8', '#f0f4e0', '#ffffff'],
};

export function circle(x: number, y: number, r: number, col: string): void {
  g.fillStyle = col;
  const n = Math.max(8, Math.round(r * 7));
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1); }
}
export function disc(x: number, y: number, r: number): void {
  const R0 = Math.round(r);
  for (let j = -R0; j <= R0; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - j * j))); g.fillRect(Math.round(x - w), Math.round(y + j), w * 2, 1); }
}
export const movesHaveStyles = (): string[] => Object.keys(STYLE).filter((k) => !MOVES[k]);
