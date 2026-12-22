// Walking about: tap or hold to go somewhere, or use the arrow keys. Next to the
// water a bubble offers to fish, and fishing ends back here.
import { arrive, route, shore, slide } from '../battle/walk.ts';
import { clockText, sizeOf, timeAt, type Angler } from '../battle/fishing.ts';
import { sfx } from '../audio.ts';
import { TIME_INFO, type Time } from '../data/tackle.ts';
import { MAP, POND, THINGS, placeAt, riverHalf, riverX, rnd, type Dir, type Walk } from '../data/world.ts';
import { LIGHT, N, cloudShade, land, moving, thing } from '../gfx/land.ts';
import { BIRD, DUCKLING, LIT_AIR } from '../gfx/scenery.ts';
import { art, glow, tackleIcon } from '../gfx/shore.ts';
import { FEET, walker } from '../gfx/walker.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { INK, actionKey, arrows, box, button, finger, g, goBack, hot, label, outline, panel, pressAt, tiny, view, width } from '../gfx/ui.ts';
import { loadAngler, saveAngler } from '../save.ts';
import { MyFishScene, SpotsScene } from './angler.ts';
import { go, type Scene } from './app.ts';
import { TitleScene } from './title.ts';
import { WaterScene } from './water.ts';

/** pixels a second on foot, and pixels per step of the walk */
const SPEED = 88, STEP = 9;
const px = (c: string, x: number, y: number, w = 1, h = 1): void => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
/** A ring on the water or the ground, seen from above. */
function ring(x: number, y: number, r: number, al: number): void { g.globalAlpha = Math.max(0, al); const n = Math.max(12, Math.round(r * 5)); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.6), 1, 1); } g.globalAlpha = 1; }
const HEN = ['..rr..../..wwo.../.kww..w./..wwwww./..wwwww./...www../...o.o..', '......../..rr..../..wwo..w/.kwwwww./..wwwww./...www../..o..o..'], CHEN: Record<string, string> = { r: '#e04838', w: '#fcf4e8', o: '#f0a030', k: '#282028' };
const MALLARD = '.......ggg../......ggkgg./.b....ggggyy/bbbbb..www../bBBBbbbbbb../.bbBBBBbbb../..bbbbbbb...';
const FLAP = ['w.w/www/.w.', '.../.w./.w.'];

export class WorldScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private a: Angler = loadAngler();
  /** where you are */
  readonly me: Walk;
  private way: [number, number][] = [];
  private goal: { x: number; y: number; t: number } | null = null;
  /** seconds a finger has rested, how far you have walked, and since when the bubble is up */
  private rest = 0;
  private gone = 0;
  private up = 0;
  private place = '';
  private placeT = 9;
  private fresh: boolean;
  /** `from` is the spot you were just fishing at. */
  constructor(from = '') { this.me = arrive(this.a.walk, from); this.fresh = !this.a.walk; this.place = placeAt(this.me.x, this.me.y); this.placeT = 0; }
  get walking(): boolean { return this.way.length > 0; }
  /** The spot you could fish at from here. */
  get spot(): string { return this.walking ? '' : shore(this.me)?.spot ?? ''; }

  private save(): void { this.a.walk = { ...this.me }; saveAngler(this.a); }
  private leave(s: () => Scene): void { this.save(); go(s()); }
  private head(x: number, y: number): void { this.goal = { x, y, t: 0 }; this.way = route(this.me, x, y); }
  private move(dt: number, cx: number, cy: number): void {
    const { me } = this, [kx, ky] = arrows(), f = finger(), p = pressAt();
    if (kx || ky) {
      const n = SPEED * dt * (kx && ky ? 0.707 : 1), x = me.x, y = me.y;
      this.way = []; this.goal = null;
      slide(me, kx * n, ky * n); me.dir = kx ? (kx > 0 ? 'right' : 'left') : ky > 0 ? 'down' : 'up';
      this.gone += Math.hypot(me.x - x, me.y - y); this.up = 0;
      return;
    }
    if (p) { this.rest = 0; this.head(p.x + cx, p.y + cy); }
    else if (f && (this.rest += dt) > 0.22) { this.rest = 0.1; if (Math.hypot(f.x + cx - me.x, f.y + cy - me.y) > 12) this.head(f.x + cx, f.y + cy); } // keep holding and you keep walking
    let left = SPEED * dt;
    while (left > 0 && this.way.length) {
      const [x, y] = this.way[0], dx = x - me.x, dy = y - me.y, d = Math.hypot(dx, dy);
      if (d > 0.5) me.dir = Math.abs(dx) > Math.abs(dy) * 0.9 ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      const n = Math.min(left, d); me.x += d ? (dx / d) * n : 0; me.y += d ? (dy / d) * n : 0; left -= Math.max(n, 0.01); this.gone += n; this.up = 0;
      if (n >= d) this.way.shift();
      if (!this.way.length) this.stop();
    }
  }
  /** Turn to what was tapped, so a tap on the water ends facing it. */
  private stop(): void {
    const { me, goal } = this;
    if (goal) { const dx = goal.x - me.x, dy = goal.y - me.y; if (Math.hypot(dx, dy) > 8) me.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; }
    const s = shore(me); if (s) me.dir = s.dir;
    this.save();
  }

  frame(dt: number): void {
    this.t += dt; this.placeT += dt; this.up += dt; if (this.goal) this.goal.t += dt;
    const v = view, { me, a } = this, time = timeAt(a.clock);
    const cam = () => [v.w >= MAP.w ? (MAP.w - v.w) >> 1 : Math.max(0, Math.min(MAP.w - v.w, Math.round(me.x) - (v.w >> 1))), v.h >= MAP.h ? (MAP.h - v.h) >> 1 : Math.max(0, Math.min(MAP.h - v.h, Math.round(me.y) - 8 - (v.h >> 1)))] as const;
    this.move(dt, ...cam());
    const now = placeAt(me.x, me.y); if (now && now !== this.place) { this.place = now; this.placeT = 0; }
    const [cx, cy] = cam();
    g.save(); g.translate(-cx, -cy); this.draw(cx, cy, time); g.restore();
    this.hud(cx, cy, time);
  }

  /** The map and everything on it, in map pixels. */
  private draw(cx: number, cy: number, time: Time): void {
    const { t, me } = this, { w, h } = view, L = land(time), M = moving(), night = time === 'night', x0 = Math.max(0, cx), y0 = Math.max(0, cy), vw = Math.min(MAP.w - x0, w), vh = Math.min(MAP.h - y0, h), whole = (c: HTMLCanvasElement) => g.drawImage(c, x0, y0, vw, vh, x0, y0, vw, vh), dim = night ? 0.45 : time === 'dusk' ? 0.75 : 1, G = LIGHT[time], inView = (x: number, y: number, m = 60) => x > cx - m && x < cx + w + m && y > cy - 20 && y < cy + h + m + 30;
    px('#1c4030', cx, cy, w, h);
    whole(L.water);
    // the river runs, faster and whiter over the stones
    const run = Math.floor(t * 30);
    if (cx + w > 480) for (let y = y0 & ~3; y < y0 + vh; y += 4) {
      const hw = Math.round(riverHalf(y)), x = Math.round(riverX(y)) - hw, wild = Math.max(0, 1 - Math.abs(y - 372) / 62);
      g.globalAlpha = dim; g.drawImage(M.river, N - hw, (((y - run) % N) + N) % N, hw * 2, 4, x, y, hw * 2, 4);
      if (wild) { g.globalAlpha = wild * dim; g.drawImage(M.river, N - hw + 17, (((y - run * 2 + 40) % N) + N) % N, hw * 2 - 20, 4, x + 6, y, hw * 2 - 20, 4); g.drawImage(M.river, N - hw + 5, (((y - run * 2 + 71) % N) + N) % N, hw * 2 - 20, 4, x + 12, y, hw * 2 - 20, 4); }
    }
    g.globalAlpha = dim;
    if (cx < 420) { const f = M.glint[Math.floor(t * 5) % 8]; for (let y = 336; y < 540; y += N) for (let x = 108; x < 396; x += N) g.drawImage(f, x, y); }
    g.globalAlpha = 1;
    this.fish(time);
    for (const q of THINGS) if (q.kind === 'rock' && riverHalf(q.y) > Math.abs(q.x - riverX(q.y)) && inView(q.x, q.y)) { // white water round the boulders
      g.globalAlpha = 0.75 * dim; for (let i = -12; i <= 12; i++) { const k = Math.abs(i) / 12, y = q.y - 1 + (1 - k * k) * 2 - k * 4 + Math.sin(t * 5 + i) * 0.7; px('#ffffff', q.x - 1 + i, y, 1, 1 + (i & 1)); }
      for (const s of [-1, 1]) for (let j = 0; j < 14; j++) if ((j + Math.floor(t * 14)) % 5 < 3) { g.globalAlpha = 0.6 * (1 - j / 14) * dim; px('#ffffff', q.x - 1 + s * (11 + Math.sin(j * 0.6 + t * 3) - j * 0.25), q.y - 3 + j * 1.6, 1, 2); }
      g.globalAlpha = 1;
    }
    whole(L.foam[Math.floor(t * 3) % 4]);
    whole(L.ground);
    if (this.goal && this.goal.t < 0.6) { const k = this.goal.t / 0.6; g.globalAlpha = 1 - k; g.fillStyle = '#ffffff'; ring(this.goal.x, this.goal.y, 3 + k * 7, 1); g.globalAlpha = 1; }
    // whatever stands up, from back to front
    const list: [number, () => void][] = [], wind = (x: number, y: number) => Math.sin(t * 1.1 - x * 0.02 + y * 0.013) + Math.sin(t * 0.43 + x * 0.01) * 0.6 > 0.9 ? 1 : 0;
    for (const q of THINGS) {
      if (!inView(q.x, q.y, q.kind === 'corn' ? 90 : 60)) continue;
      const c = thing(q.kind, q.v, time), x = q.x - (c.width >> 1), y = q.y - c.height + 2, soft = q.kind === 'oak' || q.kind === 'birch' || q.kind === 'reeds' || q.kind === 'pine' || q.kind === 'corn' || q.kind === 'flowers', off = soft ? wind(q.x, q.y) : 0;
      const hides = soft && q.y > me.y && q.y - c.height + 12 < me.y && Math.abs(q.x - me.x) < (c.width >> 1) - 2; // a crown in front of you turns glassy
      list.push([q.kind === 'lily' || q.kind === 'boat' ? 0 : q.y, () => {
        const bob = q.kind === 'boat' ? Math.round(Math.sin(t * 1.4) * 0.7) : q.kind === 'lily' ? Math.round(Math.sin(t * 1.1 + q.x) * 0.6) : 0;
        if (hides) g.globalAlpha = 0.55;
        if (off) { const m = Math.round(c.height * 0.62); g.drawImage(c, 0, 0, c.width, m, x + 1, y, c.width, m); g.drawImage(c, 0, m, c.width, c.height - m, x, y + m, c.width, c.height - m); } else g.drawImage(c, x, y + bob);
        g.globalAlpha = 1;
        if (q.kind === 'mill') for (let i = 0; i < 10; i++) { const an = t * 1.3 + i * 0.628; for (let r = 2; r < 12; r++) px(night ? '#485478' : i % 2 ? '#e0e4ec' : '#a4acb8', q.x + Math.cos(an) * r, q.y - 53 + Math.sin(an) * r, r > 6 ? 2 : 1); }
        if (q.kind === 'fire') this.flame(q.x, q.y - 5);
        if (q.kind === 'barn' && (night || time === 'dusk')) for (const s of [-31, 25]) px('#fce078', q.x + s, q.y - 20, 7, 6);
      }]);
    }
    list.push([284 + 2, () => g.drawImage(thing('bridge', 0, time), 574, 284 - 12)]);
    const lit = night ? LIT_AIR : G, step = this.walking || arrows().some(Boolean) ? 1 + (Math.floor(this.gone / STEP) % 4) : 0, c = walker(me.dir, step, lit, time), up = me.x > 574 && me.x < 696 && me.y > 258 && me.y < 288 ? Math.round(Math.sin(((me.x - 574) / 122) * Math.PI) * 4) : 0;
    list.push([me.y, () => { const x = Math.round(me.x), y = Math.round(me.y) - up; g.globalAlpha = 0.3; for (let j = -2; j <= 2; j++) { const q = Math.round(7 * Math.sqrt(1 - (j / 2.6) ** 2)); px('#102030', x - q + 1, y + j, q * 2); } g.globalAlpha = 1; g.drawImage(c, x - FEET[0], y - FEET[1]); }]);
    if (!night) for (let i = 0; i < 4; i++) { // hens peck about in front of the barn
      const k = t * 0.12 + i * 7.3, n = Math.floor(k), f = Math.min(1, (k - n) * 3), at = (j: number): [number, number] => [130 + rnd(j, i) * 88, 254 + rnd(j, i + 40) * 24], [ax, ay] = at(n), [bx, by] = at(n + 1), x = ax + (bx - ax) * f, y = ay + (by - ay) * f, moving = f < 1, pic = art(HEN[(moving ? Math.floor(t * 8) : Math.floor(t * 2 + i) % 3 === 0 ? 1 : 0) % 2], CHEN, time, G);
      list.push([y, () => this.flip(pic, x - 4, y - 7, bx > ax)]);
    }
    for (const [, f] of list.sort((p, q) => p[0] - q[0])) f();
    this.air(time);
  }
  private flip(c: HTMLCanvasElement, x: number, y: number, on: boolean): void { if (!on) { g.drawImage(c, Math.round(x), Math.round(y)); return; } g.save(); g.translate(Math.round(x) + c.width, Math.round(y)); g.scale(-1, 1); g.drawImage(c, 0, 0); g.restore(); }
  /** Dark shapes under the surface, ducks on it, and rings where something rises. */
  private fish(time: Time): void {
    const { t } = this, night = time === 'night';
    const shape = (x: number, y: number, dx: number, dy: number, n: number, ph: number) => { for (let i = 0; i < n; i++) { const k = i / n, wag = Math.sin(t * 5 + ph - k * 3) * k * k * 2.6, r = k < 0.76 ? Math.sin((k / 0.8) ** 0.7 * 3.1416) * n * 0.12 : (k - 0.7) * n * 0.42, q = Math.max(n > 14 ? 2 : 1, Math.round(r * 2)); px('#0c3038', x - dx * i - dy * wag - q / 2, y - dy * i + dx * wag - q / 2, q, q); } };
    g.globalAlpha = night ? 0.5 : 0.4;
    for (let i = 0; i < 8; i++) { const v = (i % 2 ? 0.09 : -0.07) * (1 + (i % 3) * 0.3), an = t * v + i * 1.9, k = 0.3 + (i % 4) * 0.13, x = POND.x + 8 + Math.cos(an) * POND.rx * k, y = POND.y + 4 + Math.sin(an) * POND.ry * k, dx = -Math.sin(an) * POND.rx * Math.sign(v), dy = Math.cos(an) * POND.ry * Math.sign(v), n = Math.hypot(dx, dy); shape(x, y, dx / n, dy / n, [11, 17, 9, 25][i % 4], i * 2); }
    for (let i = 0; i < 10; i++) { const y = 40 + i * 70 + Math.sin(t * 0.5 + i * 2) * 14 + (Math.sin(t * 0.21 + i) > 0.93 ? -18 : 0), x = riverX(y) + (rnd(i, 60) - 0.5) * 52 + Math.sin(t * 0.8 + i) * 4; shape(x, y, Math.sin(t * 0.8 + i) * 0.12, -0.99, [13, 19, 10, 28][(i * 3) % 4], i); }
    g.globalAlpha = 1; g.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) { const k = (t * 0.17 + i * 0.29) % 1, n = Math.floor(t * 0.17 + i * 0.29), creek = i > 1, y = creek ? 80 + rnd(n, i) * 600 : POND.y + (rnd(n, i) - 0.5) * 90, x = creek ? riverX(y) + (rnd(n, i + 9) - 0.5) * 50 : POND.x + (rnd(n, i + 9) - 0.5) * 150; if (k < 0.3) { ring(x, y, 2 + k * 30, 0.8 * (1 - k / 0.3)); if (k < 0.25) ring(x, y, 1 + k * 15, 0.7); } }
    if (night) return;
    const G = LIGHT[time], an = t * 0.045, right = Math.sin(an) < 0, duck = art(MALLARD, { g: '#2c7c54', k: '#101820', y: '#f0b838', b: '#a08464', B: '#745c48', w: '#f0e8d8' }, time, G), baby = art(DUCKLING[0], { y: '#f8dc68', k: '#282028', o: '#f08c38' }, time, G);
    const swim = (c: HTMLCanvasElement, x: number, y: number) => { g.globalAlpha = 0.5; px('#ffffff', x - 1, y + c.height - 1, c.width + 2); px('#ffffff', right ? x - 6 : x + c.width + 1, y + c.height, 5); g.globalAlpha = 1; this.flip(c, x, y + Math.round(Math.sin(t * 2 + x) * 0.5), !right); };
    for (const i of Math.cos(an) < 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]) { const b = an - i * 0.21 - (i ? 0.12 : 0); swim(i ? baby : duck, POND.x + 42 + Math.cos(b) * 52, POND.y - 3 + Math.sin(b) * 26 - (i ? 0 : 2)); }
  }
  private flame(x: number, y: number): void { const { t } = this; for (let i = 0; i < 9; i++) { const k = (t * 1.7 + i / 9) % 1, w = Math.round((1 - k) * 5) + 1; px(['#fcf4b0', '#f8c848', '#f08838', '#d84c30'][Math.min(3, Math.floor(k * 4))], x - w / 2 + Math.sin(k * 7 + i) * 1.4, y - k * 12, w, 2); } for (let i = 0; i < 4; i++) { const k = (t * 0.3 + i / 4) % 1; g.globalAlpha = 0.3 * (1 - k); px('#d8dce4', x + Math.sin(k * 5 + i) * 3 + k * 9 - 1, y - 12 - k * 26, 2 + k * 3, 2 + k * 3); } g.globalAlpha = 1; }
  /** Over everything: shadows of clouds, birds and butterflies by day, lamps and fireflies by night. */
  private air(time: Time): void {
    const { t, me } = this, night = time === 'night';
    if (time === 'day' || time === 'dawn') {
      for (let i = 0; i < 5; i++) g.drawImage(cloudShade(i), Math.round(((t * 9 + i * 233) % (MAP.w + 200)) - 195), Math.round(i * 150 + rnd(i, 2) * 40));
      for (let i = 0; i < 6; i++) { const X = [420, 60, 300, 740, 210, 470][i], Y = [312, 392, 602, 412, 308, 362][i]; g.drawImage(art(FLAP[Math.floor(t * 8 + i) % 2], { w: ['#fcf0a0', '#f8b0d0', '#c0dcfc'][i % 3] }, time, LIGHT[time]), Math.round(X + Math.sin(t * 0.7 + i * 2) * 18), Math.round(Y + Math.sin(t * 1.3 + i) * 9)); }
      for (let i = 0; i < 3; i++) { const x = ((t * 24 + i * 11) % (MAP.w + 500)) - 60, y = 150 + i * 9 + x * 0.22, c = art(BIRD[Math.floor(t * 5 + i) % 2], { k: '#3c4468' }, time, LIGHT[time]); g.globalAlpha = 0.2; g.drawImage(c, Math.round(x + 14), Math.round(y + 44)); g.globalAlpha = 1; g.drawImage(c, Math.round(x), Math.round(y)); }
    }
    if (!night && time !== 'dusk') return;
    const lamp = (x: number, y: number, k: number, z = 1) => { g.globalAlpha = k * (0.95 + Math.sin(t * 9 + x) * 0.05); g.drawImage(glow(), x - 44 * z, y - 44 * z, 88 * z, 88 * z); };
    g.globalCompositeOperation = 'lighter';
    lamp(452, 618, night ? 0.9 : 0.5, 1); lamp(147, 220, night ? 0.4 : 0.2); lamp(204, 220, night ? 0.4 : 0.2); if (night) lamp(Math.round(me.x), Math.round(me.y) - 12, 0.6);
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 40; i++) { const al = Math.sin(t * 1.5 + i * 1.9), x = rnd(i, 80) * MAP.w + Math.sin(t * 0.4 + i) * 12, y = 60 + rnd(i, 81) * (MAP.h - 100) + Math.sin(t * 0.7 + i * 3) * 6; if (al > 0) { g.globalAlpha = al; px('#e0fc70', x, y, i % 4 ? 1 : 2, 1); } }
    g.globalAlpha = 1;
  }

  /** Buttons, the sign with the name of the place, and the bubble. */
  private hud(cx: number, cy: number, time: Time): void {
    const v = view, { me, a } = this, spot = this.spot;
    const clock = `${TIME_INFO[time].name.toUpperCase()} ${clockText(a.clock)}`, kw = width(clock, TINY) + 10;
    box({ x: v.w - v.right - kw - 5, y: v.top + 5, w: kw, h: 14 }, TIME_INFO[time].col, INK); tiny(clock, v.w - v.right - kw, v.top + 10, '#ffffff');
    if (button('back', { x: v.left + 5, y: v.top + 4, w: 36, h: 17 }, 'MENU', { tiny: true, col: '#50647c' }) || goBack()) this.leave(() => new TitleScene());
    if (this.placeT < 3 && this.place) { const k = Math.min(1, this.placeT / 0.3, (3 - this.placeT) / 0.3), w = width(this.place) + 22; panel({ x: v.left + 5 - (1 - k) * (w + 12 + v.left), y: v.top + 26, w, h: 21 }, '#48a068'); label(this.place, v.left + 16 - (1 - k) * (w + 12 + v.left), v.top + 33, INK); }
    const bw = 74, by = v.h - Math.max(v.bottom, 5) - 24;
    if (button('spots', { x: v.left + 5, y: by, w: bw, h: 22 }, 'ALL SPOTS', { tiny: true, col: '#3c88b4' })) this.leave(() => new SpotsScene());
    if (button('mine', { x: v.w - v.right - 5 - bw, y: by, w: bw, h: 22 }, `MY FISH (${a.team.length + a.tank.length})`, { tiny: true, col: '#48a068' })) this.leave(() => new MyFishScene(() => go(new WorldScene())));
    if (this.fresh && this.gone < 90) { const s = wrap('Tap where you want to go. Walk up to the water to fish.', Math.min(210, v.w - 40)), w = Math.min(226, v.w - 20), r = { x: Math.round((v.w - w) / 2), y: by - 14 - s.length * 10, w, h: 12 + s.length * 10 }; panel(r); s.forEach((q, i) => label(q, v.w / 2, r.y + 7 + i * 10, INK, { align: 'center' })); }
    if (!spot || this.up < 0.12) return;
    const k = Math.min(1, (this.up - 0.12) / 0.16), w = 78, h = Math.round(24 * k), x = Math.max(v.left + 4, Math.min(v.w - v.right - w - 4, Math.round(me.x) - cx - w / 2)), tip = Math.round(me.y) - cy - 40 - Math.round(Math.abs(Math.sin(this.t * 2.4)) * 2), y = Math.max(v.top + 50, tip - h), r = { x, y, w, h }, b = hot('fish', { x: x - 4, y: y - 6, w: w + 8, h: h + 14 });
    box(r, b.held ? '#dce8ec' : '#f8f8e8', INK, { lo: 'rgba(40,60,100,0.16)' });
    const tx = Math.round(me.x) - cx; px('#f8f8e8', tx - 3, y + h - 1, 6, 2); px(INK, tx - 4, y + h - 1, 1, 2); px(INK, tx + 3, y + h - 1, 1, 2); px('#f8f8e8', tx - 1, y + h + 1, 2, 2); px(INK, tx - 3, y + h + 1, 2, 1); px(INK, tx + 1, y + h + 1, 2, 1); px(INK, tx - 2, y + h + 2, 1, 1); px(INK, tx + 1, y + h + 2, 1, 1); px(INK, tx - 1, y + h + 3, 2, 1);
    if (k === 1) { tackleIcon(a.bait, x + 5, y + 5, sizeOf(a)); label('Fish here', x + 21, y + 8, INK); }
    if (b.focus) outline(r);
    if (b.hit || actionKey()) { a.spot = spot; sfx('bite'); this.leave(() => new WaterScene()); }
  }
}
export type { Dir };
