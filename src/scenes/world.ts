// Walking about, tile by tile: tap or hold to go somewhere, or use the arrow
// keys. Next to the water a bubble offers to fish, and fishing ends back here.
import { duels, type Duel } from '../battle/anglers.ts';
import { toGather } from '../battle/bag.ts';
import { arrive, free, meets, route, shore } from '../battle/walk.ts';
import { clockText, sizeOf, timeAt, type Angler } from '../battle/fishing.ts';
import { sfx } from '../audio.ts';
import { SPOT_BY, TIME_INFO, type Time } from '../data/tackle.ts';
import { COLS, FINDS, PEOPLE, ROWS, STEP, TILE, placeAt, tile, wet, type Dir, type Walk } from '../data/world.ts';
import { LIGHT, land, ripple, thing } from '../gfx/land.ts';
import { hash } from '../gfx/pix.ts';
import { LIT_AIR } from '../gfx/nature.ts';
import { glow, tackleIcon } from '../gfx/shore.ts';
import { FEET, walker } from '../gfx/walker.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { INK, actionKey, arrows, box, button, finger, g, goBack, hot, label, outline, panel, pressAt, tiny, view, width } from '../gfx/ui.ts';
import { loadAngler, saveAngler } from '../save.ts';
import { MyFishScene, SpotsScene } from './angler.ts';
import { GatherScene } from './gather.ts';
import { FoeScene } from './rivals.ts';
import { go, type Scene } from './app.ts';
import { WaterScene, came } from './water.ts';

/** seconds from one tile to the next */
const PACE = 0.19, W = COLS * TILE, H = ROWS.length * TILE;
const px = (c: string, x: number, y: number, w = 1, h = 1): void => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
/** A ring on the water, seen from above. */
function ring(x: number, y: number, r: number): void { const n = Math.max(12, Math.round(r * 5)); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; px('#e8fcfc', x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6); } }
/** The middle of the river at a height on the map; it bends smoothly although its banks go in steps. */
const MID = ROWS.map((_, y) => { const xs = [...ROWS[y]].map((_c, x) => x).filter((x) => x > 28 && (wet(x, y) || tile(x, y) === 'B')); return ((xs[0] + xs.at(-1)! + 1) / 2) * TILE; });
const river = (y: number): number => { let n = 0; for (let k = -2; k <= 2; k++) n += MID[Math.max(0, Math.min(ROWS.length - 1, Math.floor(y / TILE + k * 0.75)))]; return n / 5; };
/** What stands on the map, from back to front. */
interface Item { kind: string; x: number; y: number; v: number; foot: number }
const ITEMS: Item[] = [];
for (let y = 0; y < ROWS.length; y++) for (let x = 0; x < COLS; x++) {
  const k = tile(x, y), first = tile(x - 1, y) !== k && tile(x, y - 1) !== k;
  if (k === 'T' ? x % 2 === 0 && y % 2 === 0 : k === 'H' ? first : 'b"*+cSFolr'.includes(k)) ITEMS.push({ kind: k, x, y, v: k === 'F' ? (tile(x - 1, y) !== 'F' ? 1 : tile(x + 1, y) !== 'F' ? 2 : 0) : k === 'l' ? (x + y) % 2 : 0, foot: 'lo"*+'.includes(k) ? y * TILE - 1 : (y + (k === 'T' ? 2 : k === 'H' ? 5 : 1)) * TILE - 2 });
}
ITEMS.sort((a, b) => a.foot - b.foot);

export class WorldScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private a: Angler = loadAngler();
  /** the tile you are on, or stepping on to */
  readonly me: Walk;
  /** how much of the step is still to go, and where it came from */
  private left = 0;
  private from: [number, number] = [0, 0];
  private way: Dir[] = [];
  private goal: { x: number; y: number; t: number } | null = null;
  /** seconds a finger has rested, tiles walked, seconds the arrow has turned you, and since when the bubble is up */
  private rest = 0;
  private gone = 0;
  private turn = 0;
  private up = 0;
  private place = '';
  private placeT = 9;
  private fresh: boolean;
  /** today's anglers by the water, and where some bait can be found */
  private folk: { spot: string; at: Walk; d: Duel }[];
  private find: { id: string; x: number; y: number } | null = null;
  /** `from` is the spot you were just fishing at. */
  constructor(from = '') { this.me = arrive(this.a.walk, from); this.fresh = !this.a.walk; this.place = placeAt(this.me.x, this.me.y); this.placeT = 0;
    this.folk = Object.entries(PEOPLE).flatMap(([spot, l]) => duels(this.a, spot).map((d) => ({ spot, at: l[d.n], d })));
    const f = toGather({ ...this.a, spot: 'pond' }), id = f ? f.ids[Math.floor(this.a.clock / 240) % f.ids.length] : '', l = f && !f.done && FINDS[id]; if (l) { const [x, y] = l[Math.floor(this.a.clock / 240) % l.length]; if (x !== this.me.x || y !== this.me.y) this.find = { id, x, y }; }
  }
  get walking(): boolean { return this.left > 0 || this.way.length > 0; }
  /** The spot you could fish at from here. */
  get spot(): string { return this.walking || meets(this.me) ? '' : shore(this.me)?.spot ?? ''; }
  /** Where your feet are, in pixels. */
  private get px(): number { return Math.round((this.me.x + (this.from[0] - this.me.x) * this.left) * TILE) + 8; }
  private get py(): number { return Math.round((this.me.y + (this.from[1] - this.me.y) * this.left) * TILE) + 13; }

  private save(): void { this.a.walk = { ...this.me }; saveAngler(this.a); }
  private leave(s: () => Scene): void { this.save(); go(s()); }
  private head(x: number, y: number, show: boolean): void { x = Math.floor(x / TILE); y = Math.floor(y / TILE); this.goal = { x, y, t: show ? 0 : 9 }; this.way = route(this.me, x, y); if (!this.way.length && !this.left) this.stop(); }
  /** Take a step, or only turn when something is in the way. */
  private step(dir: Dir): boolean {
    const { me } = this, [dx, dy] = STEP[dir];
    me.dir = dir;
    if (!free(me.x + dx, me.y + dy)) return false;
    this.from = [me.x, me.y]; me.x += dx; me.y += dy; this.left += 1; this.gone++; this.up = 0;
    return true;
  }
  private move(dt: number, cx: number, cy: number): void {
    const [kx, ky] = arrows(), key: Dir | '' = kx ? (kx > 0 ? 'right' : 'left') : ky ? (ky > 0 ? 'down' : 'up') : '', f = finger(), p = pressAt();
    if (p) { this.rest = 0; this.head(p.x + cx, p.y + cy, true); }
    else if (f && (this.rest += dt) > 0.25) { this.rest = 0.1; if (Math.hypot(f.x + cx - this.px, f.y + cy - this.py + 8) > 14) this.head(f.x + cx, f.y + cy, false); } // keep holding and you keep walking
    if (key) { this.way = []; this.goal = null; }
    const was = this.left > 0;
    this.left -= dt / PACE;
    while (this.left <= 0) {
      if (key) { // a short press only turns you round
        if (!was && this.me.dir !== key) { this.me.dir = key; this.turn = 0.09; this.up = 0; }
        if ((this.turn -= dt) <= 0 && this.step(key)) continue;
      } else if (this.way.length) { if (!this.step(this.way.shift()!)) this.way = []; else continue; }
      if (was) this.stop();
      this.left = 0; break;
    }
  }
  /** Turn to the water, or to what was tapped. */
  private stop(): void {
    const { me, goal } = this;
    if (goal) { const dx = goal.x - me.x, dy = goal.y - me.y; if (dx || dy) me.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; const s = shore(me); if (s && !free(goal.x, goal.y)) me.dir = s.dir; }
    this.save();
  }

  frame(dt: number): void {
    this.t += dt; this.placeT += dt; this.up += dt; if (this.goal) this.goal.t += dt;
    const v = view, { me, a } = this, time = timeAt(a.clock);
    const cam = () => [v.w >= W ? (W - v.w) >> 1 : Math.max(0, Math.min(W - v.w, this.px - (v.w >> 1))), v.h >= H ? (H - v.h) >> 1 : Math.max(0, Math.min(H - v.h, this.py - 8 - (v.h >> 1)))] as const;
    this.move(dt, ...cam());
    if (this.find && me.x === this.find.x && me.y === this.find.y && this.left < 0.2) { const { id } = this.find; this.find = null; a.spot = 'pond'; came.walking = came.direct = true; sfx('bubble'); this.leave(() => new GatherScene(id)); }
    const now = placeAt(me.x, me.y); if (now && now !== this.place) { this.place = now; this.placeT = 0; }
    const [cx, cy] = cam();
    g.save(); g.translate(-cx, -cy); this.draw(cx, cy, time); g.restore();
    this.hud(cx, cy, time);
  }

  /** The map and everything on it, in map pixels. */
  private draw(cx: number, cy: number, time: Time): void {
    const { t, me } = this, { w, h } = view, L = land(time), night = time === 'night', x0 = Math.max(0, cx), y0 = Math.max(0, cy), vw = Math.min(W - x0, w), vh = Math.min(H - y0, h), whole = (c: HTMLCanvasElement) => g.drawImage(c, x0, y0, vw, vh, x0, y0, vw, vh);
    if (vw < w || vh < h) px('#1c4c40', cx, cy, w, h);
    whole(L.deep);
    for (const run of [false, true]) { // waves only where there is water: the pond on the left, the river on the right
      const c = ripple(run, time)[Math.floor(t * (run ? 7 : 2.5)) % 4], a = run ? 28 * 16 : 160, b = run ? 37 * 16 : 23 * 16;
      for (let y = Math.max(run ? 0 : 320, y0 & ~31); y < Math.min(run ? H : 512, y0 + vh); y += 32) for (let x = a; x < b; x += 32) if (x > cx - 32 && x < cx + w) g.drawImage(c, x, y);
    }
    this.fish(night);
    whole(L.foam[Math.floor(t * 1.6) % 2]);
    whole(L.ground);
    const c = this.walking ? walker(me.dir, 1 + (Math.floor((this.gone * 2 + (1 - this.left) * 2)) % 4), night ? LIT_AIR : LIGHT[time], time) : walker(me.dir, 0, night ? LIT_AIR : LIGHT[time], time), X = this.px, Y = this.py;
    const you = () => {
      g.globalAlpha = 0.28; for (let j = -2; j <= 2; j++) px('#101c38', X - [4, 6, 7, 6, 4][j + 2], Y - 1 + j, [4, 6, 7, 6, 4][j + 2] * 2); g.globalAlpha = 1;
      g.drawImage(c, X - FEET[0], Y - FEET[1]);
      const [gx, gy] = this.left > 0.5 ? this.from : [me.x, me.y];
      if (tile(gx, gy) === '"') { const q = thing('"', 0, time), k = this.walking ? Math.floor(t * 9) % 2 : 0; g.drawImage(q, 0, 10, 16, 8, X - 8, Y - 6 + k, 16, 8); } // tall grass hides your feet
    };
    let drawn = false; const folk = [...this.folk].sort((p, q) => p.at.y - q.at.y);
    for (const q of ITEMS) {
      while (folk.length && q.foot > folk[0].at.y * TILE + 13) this.person(folk.shift()!, time);
      if (!drawn && q.foot > Y) { you(); drawn = true; }
      const x = q.x * TILE, y = q.y * TILE;
      if (x < cx - 100 || x > cx + w || y < cy - 100 || y > cy + h + 48) continue;
      const pic = thing(q.kind, q.kind === 'H' ? +(night || time === 'dusk') : q.kind === '*' || q.kind === '+' ? Math.floor(t * 1.6 + 0.5) % 2 : q.v, time), tall = q.kind === 'T' ? 2 : q.kind === 'H' ? 5 : 1, wide = q.kind === 'T' ? 2 : q.kind === 'H' ? 6 : 1;
      g.drawImage(pic, x + ((wide * TILE - pic.width) >> 1), y + tall * TILE - pic.height + ('SFb'.includes(q.kind) ? 0 : 1));
    }
    for (const p of folk) this.person(p, time);
    if (!drawn) you();
    this.hint();
    if (this.goal && this.goal.t < 0.7) { const k = 2 + Math.round(Math.abs(Math.sin(this.goal.t * 9)) * 2), gx = this.goal.x * TILE + 8, gy = this.goal.y * TILE + 8; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const qx = gx + a * (5 + k), qy = gy + b * (5 + k); px('#ffffff', a > 0 ? qx - 3 : qx, qy, 4); px('#ffffff', qx, b > 0 ? qy - 3 : qy, 1, 4); } }
    if (!night) return;
    g.globalCompositeOperation = 'lighter';
    const lamp = (x: number, y: number, k: number) => { g.globalAlpha = k; g.drawImage(glow(), x - 44, y - 44); };
    lamp(9 * TILE + 21, 10 * TILE - 2, 0.6); lamp(14 * TILE - 6, 10 * TILE - 2, 0.6); lamp(X, Y - 10, 0.6);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  /** Somebody fishing. A bubble over their head says that they want to battle. */
  private person(p: { at: Walk; d: Duel }, time: Time): void {
    const { t } = this, { at, d } = p, X = at.x * TILE + 8, Y = at.y * TILE + 13, me = this.me, near = Math.abs(me.x - at.x) + Math.abs(me.y - at.y) === 1 && !this.walking, dir: Dir = near ? (me.x < at.x ? 'left' : me.x > at.x ? 'right' : me.y < at.y ? 'up' : 'down') : at.dir, [dx, dy] = STEP[at.dir];
    g.globalAlpha = 0.28; for (let j = -2; j <= 2; j++) px('#101c38', X - [4, 6, 7, 6, 4][j + 2], Y - 1 + j, [4, 6, 7, 6, 4][j + 2] * 2); g.globalAlpha = 1;
    const rod = () => { // held out over the water, with a float that bobs
      const hx = X + dx * 6, hy = Y - 9, tx = X + dx * 17 + (dx ? 0 : 5), ty = Y - 20 + dy * 6, fx = X + dx * 28 + (dx ? 0 : 5), fy = Y - 4 + dy * 26 + Math.round(Math.sin(t * 2 + X) * 0.8), n = 14;
      for (let i = 0; i <= n; i++) px('#744c3c', hx + ((tx - hx) * i) / n, hy + ((ty - hy) * i) / n);
      g.globalAlpha = 0.75; for (let i = 0; i <= 18; i++) { const k = i / 18; px('#f4f4ec', tx + (fx - tx) * k, ty + (fy - ty) * k * k); } g.globalAlpha = 1;
      px(INK, fx - 1, fy - 1, 4, 4); px('#ec7060', fx, fy, 2, 1); px('#fffcec', fx, fy + 1, 2, 1);
    };
    if (at.dir === 'up') rod();
    g.drawImage(walker(dir, 0, time === 'night' ? LIT_AIR : LIGHT[time], time, d.look), X - FEET[0], Y - FEET[1]);
    if (at.dir !== 'up') rod();
    if (d.done || near) return;
    const y = Y - 38 - Math.round(Math.abs(Math.sin(t * 2.2 + X)) * 2); box({ x: X - 5, y, w: 11, h: 11 }, '#f8f8e8', INK); px('#f8f8e8', X - 1, y + 10, 3, 1); px(INK, X, y + 12, 1, 1); px(INK, X - 1, y + 11, 1, 1); px('#f8f8e8', X, y + 11, 1, 1); px(INK, X + 1, y + 11, 1, 1); px('#d83c30', X - 1, y + 2, 2, 4); px('#d83c30', X - 1, y + 7, 2, 2);
  }
  /** Where the grass rustles, or a ripe cob lies, there is bait. */
  private hint(): void {
    const { t, find } = this; if (!find) return;
    const X = find.x * TILE + 8, Y = find.y * TILE + 8;
    if (find.id === 'cricket') { const k = t % 1.6; if (k < 0.7) for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4; px(i % 2 ? '#b0e078' : '#6cb454', X + Math.cos(a) * (3 + k * 12), Y - 4 - Math.sin(k * 4.5) * 7 + (i % 3), 2, 1); } const h = k < 0.7 ? Math.round(Math.sin(k * 26)) : 0; g.drawImage(thing('"', 0, timeAt(this.a.clock)), X - 8 + h, Y - 10); }
    else tackleIcon(find.id, X - 6, Y - 6 - Math.round(Math.abs(Math.sin(t * 2)) * 2));
    if (t % 1.2 < 0.6) { px('#fffcec', X + 7, Y - 10, 1, 5); px('#fffcec', X + 5, Y - 8, 5, 1); }
  }
  /** Dark shapes under the surface, and rings where something rises. */
  private fish(night: boolean): void {
    const { t } = this, col = night ? '#142c5c' : '#205890';
    const swim = (x: number, y: number, dx: number, dy: number, n: number, ph: number) => { for (let i = 0; i < n; i++) { const k = i / n, wag = Math.sin(t * 5 + ph - k * 3) * k * k * 2.4, r = k < 0.76 ? Math.sin((k / 0.8) ** 0.7 * 3.1416) * n * 0.13 : (k - 0.7) * n * 0.42, q = Math.max(2, Math.round(r * 2)); px(col, x - dx * i - dy * wag - q / 2, y - dy * i + dx * wag - q / 2, q, q); } };
    for (let i = 0; i < 6; i++) { const v = (i % 2 ? 0.1 : -0.08) * (1 + (i % 3) * 0.3), an = t * v + i * 1.9, k = 0.35 + (i % 4) * 0.17, rx = 78 * k, ry = 54 * k, dx = -Math.sin(an) * rx * Math.sign(v), dy = Math.cos(an) * ry * Math.sign(v), n = Math.hypot(dx, dy); swim(264 + Math.cos(an) * rx, 412 + Math.sin(an) * ry, dx / n, dy / n, [12, 17, 10, 23][i % 4], i * 2); }
    for (let i = 0; i < 8; i++) { const y = 50 + i * 86 + Math.sin(t * 0.5 + i * 2) * 14, x = river(y) + (hash(i, 60) - 0.5) * 34 + Math.sin(t * 0.8 + i) * 4; swim(x, y, Math.sin(t * 0.8 + i) * 0.12, -0.99, [13, 18, 11, 25][(i * 3) % 4], i); }
    for (let i = 0; i < 4; i++) { const at = t * 0.17 + i * 0.29, k = at % 1, n = Math.floor(at), creek = i > 1, y = creek ? 80 + hash(n, i) * 560 : 412 + (hash(n, i) - 0.5) * 70, x = creek ? river(y) + (hash(n, i + 9) - 0.5) * 40 : 264 + (hash(n, i + 9) - 0.5) * 120; if (k < 0.28) { g.globalAlpha = night ? 0.5 : 1; ring(x, y, 2 + Math.floor(k * 14) * 2); if (k > 0.08 && k < 0.2) ring(x, y, 2); g.globalAlpha = 1; } }
  }

  /** Buttons, the sign with the name of the place, and the bubble. */
  private hud(cx: number, cy: number, time: Time): void {
    const v = view, { a } = this, spot = this.spot;
    const clock = `${TIME_INFO[time].name.toUpperCase()} ${clockText(a.clock)}`, kw = width(clock, TINY) + 10;
    box({ x: v.w - v.right - kw - 5, y: v.top + 5, w: kw, h: 14 }, TIME_INFO[time].col, INK); tiny(clock, v.w - v.right - kw, v.top + 10, '#ffffff');
    if (button('back', { x: v.left + 5, y: v.top + 4, w: 36, h: 17 }, 'MENU', { tiny: true, col: '#50647c' }) || goBack()) this.leave(() => new SpotsScene());
    if (this.placeT < 3 && this.place) { const k = Math.min(1, this.placeT / 0.3, (3 - this.placeT) / 0.3), w = width(this.place) + 22; panel({ x: v.left + 5 - (1 - k) * (w + 12 + v.left), y: v.top + 26, w, h: 21 }, '#48a068'); label(this.place, v.left + 16 - (1 - k) * (w + 12 + v.left), v.top + 33, INK); }
    const bw = 74, by = v.h - Math.max(v.bottom, 5) - 24;
    if (button('spots', { x: v.left + 5, y: by, w: bw, h: 22 }, 'ALL WATERS', { tiny: true, col: '#3c88b4' })) this.leave(() => new SpotsScene());
    if (button('mine', { x: v.w - v.right - 5 - bw, y: by, w: bw, h: 22 }, `MY FISH (${a.team.length + a.tank.length})`, { tiny: true, col: '#48a068' })) this.leave(() => new MyFishScene(() => go(new WorldScene())));
    if (this.fresh && this.gone < 5) { const s = wrap('Tap where you want to go. Walk up to the water to fish.', Math.min(210, v.w - 40)), w = Math.min(226, v.w - 20), r = { x: Math.round((v.w - w) / 2), y: by - 14 - s.length * 10, w, h: 12 + s.length * 10 }; panel(r); s.forEach((q, i) => label(q, v.w / 2, r.y + 7 + i * 10, INK, { align: 'center' })); }
    const who = this.walking ? null : meets(this.me), foe = who && this.folk.find((f) => f.spot === who.spot && f.d.n === who.n)!.d, gone = foe?.done;
    if ((!spot && !who) || this.up < 0.12) return;
    const k = Math.min(1, (this.up - 0.12) / 0.16), w = gone ? 66 : 78, h = Math.round(24 * k), x = Math.max(v.left + 4, Math.min(v.w - v.right - w - 4, this.px - cx - w / 2)), tip = this.py - cy - 27 - Math.round(Math.abs(Math.sin(this.t * 2.4)) * 2), y = Math.max(v.top + 50, tip - h), r = { x, y, w, h }, b = hot('fish', { x: x - 4, y: y - 6, w: w + 8, h: h + 14 });
    box(r, b.held ? '#dce8ec' : '#f8f8e8', INK, { lo: 'rgba(40,60,100,0.16)' });
    const tx = this.px - cx; px('#f8f8e8', tx - 3, y + h - 1, 6, 2); px(INK, tx - 4, y + h - 1, 1, 2); px(INK, tx + 3, y + h - 1, 1, 2); px('#f8f8e8', tx - 1, y + h + 1, 2, 2); px(INK, tx - 3, y + h + 1, 2, 1); px(INK, tx + 1, y + h + 1, 2, 1); px(INK, tx - 2, y + h + 2, 1, 1); px(INK, tx + 1, y + h + 2, 1, 1); px(INK, tx - 1, y + h + 3, 2, 1);
    if (k === 1) { if (who) label(gone ? 'Well fought!' : 'Battle me!', x + w / 2, y + 8, gone ? INK : '#b83828', { align: 'center' }); else { tackleIcon(a.bait, x + 5, y + 5, sizeOf(a)); label('Fish here', x + 21, y + 8, INK); } }
    if (b.focus) outline(r);
    if (b.hit || actionKey()) {
      came.walking = true; if (who) { if (gone) return; a.spot = who.spot; came.direct = true; this.leave(() => new FoeScene(SPOT_BY[who.spot], who.n)); return; }
      a.spot = spot; sfx('bite'); this.leave(() => new WaterScene()); }
  }
}
