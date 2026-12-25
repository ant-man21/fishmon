// Walking about, tile by tile: tap or hold to go somewhere, or use the arrow
// keys. Every water is an area with its places in it, the anglers of the day
// and the rival, who has to be beaten before the way on opens. The buttons
// below run you to a place, or straight to the next area.
import { duels, type Duel } from '../battle/anglers.ts';
import { toGather } from '../battle/bag.ts';
import { arrive, back, beside, boardOf, enter, facing, leads, meets, onward, route, shore } from '../battle/walk.ts';
import { clockText, sizeOf, timeAt, wins, type Angler } from '../battle/fishing.ts';
import { sfx } from '../audio.ts';
import { COVER, PLACES } from '../data/places.ts';
import { SPOT_BY, TIME_INFO, type Time } from '../data/tackle.ts';
import { STEP, TILE, board, free, inside, placeAt, rivalAt, shopDoor, tile, under, type Board, type Area, type Dir, type Walk } from '../data/world.ts';
import { HOUSES } from '../gfx/houses.ts';
import { LIGHT, SPAN, land, ripple, thing, treeOf, work, type Flow, type Land } from '../gfx/land.ts';
import { graded, hash } from '../gfx/pix.ts';
import { hue } from '../gfx/tone.ts';
import { TREE } from '../gfx/wilds.ts';
import { LIT_AIR } from '../gfx/nature.ts';
import { glow, tackleIcon } from '../gfx/shore.ts';
import { FEET, walker } from '../gfx/walker.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { INK, actionKey, arrows, box, button, finger, g, goBack, hot, label, mute, outline, panel, pressAt, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { loadAngler, saveAngler } from '../save.ts';
import { SpotsScene } from './angler.ts';
import { MenuScene } from './menu.ts';
import { MyFishScene } from './pond.ts';
import { GatherScene } from './gather.ts';
import { FoeScene } from './rivals.ts';
import { ShopScene } from './shop.ts';
import { go, type Scene } from './app.ts';
import { WaterScene, came } from './water.ts';

/** seconds from one tile to the next: walking, and running to where a button sends you */
const PACE = 0.19, RUN = 0.085;
const px = (c: string, x: number, y: number, w = 1, h = 1): void => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
/** A ring on the water, seen from above. */
function ring(x: number, y: number, r: number): void { const n = Math.max(12, Math.round(r * 5)); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; px('#e8fcfc', x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6); } }

/** What stands on the map, from back to front, and what the drawing needs to know about an area. */
export interface Item { kind: string; x: number; y: number; v: number; foot: number }
interface Stage { items: Item[]; rapids: [number, number, Flow][]; lamps: [number, number, number][]; middle: number[] }
const stages = new Map<Board, Stage>();
export function stageOf(b: Board): Stage {
  let s = stages.get(b); if (s) return s;
  const { flow } = b.area, stream = flow.find((f) => f.kind === 'south'), middle: number[] = [];
  s = { items: [], rapids: [], lamps: [], middle };
  /** How many tiles of the same kind lie before this one: wide things can stand side by side. */
  const run = (x: number, y: number, dx: number, dy: number): number => { const k = b.rows[y][x]; let n = 0; while (b.rows[y + dy * (n + 1)]?.[x + dx * (n + 1)] === k) n++; return n; };
  for (let y = 0; y < b.rows.length; y++) {
    for (let x = 0; x < b.cols; x++) {
      const k = tile(b, x, y), [w, h] = SPAN[k] ?? [1, 1], first = 'TYtu'.includes(k) ? !(x % 2) && !(y % 2) : w === 1 && h === 1 ? true : !(run(x, y, -1, 0) % w) && !(run(x, y, 0, -1) % h);
      if ('W|'.includes(k)) s.rapids.push([x, y, k === '|' ? 'fall' : flow.find((f) => inside(x, y, f.box))?.kind === 'east' ? 'whiteeast' : 'white']);
      if (!first || !(SPAN[k] || 'b"*+cSFolrOnmpigXGyfE%Zz&V149'.includes(k))) continue;
      const even = ((x >> 1) + (y >> 1)) % 2, n = 'TY'.includes(k) ? treeOf(b, k) : -1;
      s.items.push({ kind: k, x, y, v: k === 'F' ? (tile(b, x - 1, y) !== 'F' ? 1 : tile(b, x + 1, y) !== 'F' ? 2 : 0) : k === 'l' ? (x + y) % 2 : k === 'g' ? [0, 2, 1, 3, 2, 0, 3][(x * 2 + y * 3) % 7] * 2 : n >= 0 ? (n + 1) * 10 + (n === TREE.palm ? even : 0) : k === 'J' ? (x * 3 + y) % 5 : 'uya'.includes(k) ? even : 0, foot: 'lo"*+gL'.includes(k) ? y * TILE - 1 : (y + h) * TILE - 2 });
      if (HOUSES[k]) for (const i of k === 'M' ? [24, 74] : [21, 75]) s.lamps.push([x * TILE + i, y * TILE + 60, 0.6]); if (k === 'i') s.lamps.push([x * TILE + 8, y * TILE - 8, 0.55]); if (k === '&') s.lamps.push([x * TILE + 8, y * TILE + 4, 0.75]); if (k === 'J') s.lamps.push([x * TILE + 38, y * TILE + 30, 0.45]);
    }
    if (stream) { const xs = b.rows[y].split('').map((_, x) => x).filter((x) => inside(x, y, stream.box) && under(b, x, y)); middle.push(xs.length ? ((xs[0] + xs.at(-1)! + 1) / 2) * TILE : -1); }
  }
  s.items.sort((p, q) => p.foot - q.foot); stages.set(b, s); return s;
}
/** The middle of a river at a height on the map; it bends smoothly although its banks go in steps. */
function river(m: number[], y: number): number { let n = 0, k = 0; for (let i = -2; i <= 2; i++) { const v = m[Math.max(0, Math.min(m.length - 1, Math.floor(y / TILE + i * 0.75)))]; if (v > 0) { n += v; k++; } } return k ? n / k : -1; }

/** The first of the people who build where the map ends, as a number of somebody. */
const CREW = 10;
/** What a fire, a digger, a sleeper or the reeds do in time: which picture of it is up. */
function frameOf(k: string, x: number, t: number): number | null { return k === '&' ? Math.floor(t * 8 + x) % 3 : k === 'A' ? [0, 0, 1, 1, 2, 2, 2, 3, 3, 3, 0][Math.floor(t * 2.4 + x) % 11] : k === 'N' ? Math.floor(t * 0.8) % 2 : k === '%' ? Math.floor(t * 1.4 + x * 0.3) % 2 : k === '4' ? +((t * 0.09 + x * 0.37) % 1 < 0.4) : k === '9' ? Math.floor(t * 4 + x) % 2 : null; }
/** Somebody on the map: one of today's anglers, the rival, or one of those who build. */
interface Folk { n: number; at: Walk; look: number; done: boolean; d: Duel | null }

export class WorldScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private a: Angler = loadAngler();
  readonly b: Board;
  /** the tile you are on, or stepping on to */
  readonly me: Walk;
  /** how much of the step is still to go, and where it came from */
  private left = 0;
  private from: [number, number] = [0, 0];
  private way: Dir[] = [];
  private goal: { x: number; y: number; t: number } | null = null;
  /** sent by a button: faster, and which way to look at the end */
  private run: { dir: Dir } | null = null;
  /** seconds a finger has rested, tiles walked, seconds the arrow has turned you, and since when the bubble is up */
  private rest = 0;
  private gone = 0;
  private turn = 0;
  private up = 0;
  private place: string;
  private placeT = 0;
  private fresh: boolean;
  /** on the way to another screen */
  private off = false;
  private folk: Folk[];
  /** where some bait can be found */
  private find: { id: string; x: number; y: number } | null = null;
  private note = '';
  private noteT = 9;
  /** seconds since the way on began to open, while you watch */
  private gate = -1;
  /** talking to the people who build */
  private talk = false;
  /** `from` is the water you were just fishing at. */
  constructor(from = '') {
    const a = this.a, me = arrive(a, from), id = me.area!;
    this.fresh = !a.walk; this.me = me; this.b = boardOf(a, id); this.place = placeAt(this.b, me.x, me.y);
    const { people, rival, finds, gate } = this.b.area;
    this.folk = [...duels(a, id).map((d) => ({ n: d.n, at: people[d.n], look: d.look, done: d.done, d })), { n: -1, at: rivalAt(this.b), look: rival.look, done: !!wins(a, id), d: null }, ...(this.b.area.end?.crew ?? []).map((q, i) => ({ n: CREW + i, at: q, look: q.look, done: true, d: null }))];
    const turn = Math.floor(a.clock / 240), f = toGather({ ...a, spot: id }), bait = f ? f.ids[turn % f.ids.length] : '', l = f && !f.done && finds[bait]; if (l) { const [x, y] = l[turn % l.length]; if (x !== me.x || y !== me.y) this.find = { id: bait, x, y }; }
    if (came.opened === id && gate) { this.gate = 0; this.placeT = 9; } came.opened = '';
  }
  get walking(): boolean { return this.left > 0 || this.way.length > 0; }
  get area(): string { return this.b.area.id; }
  /** The place you could fish at from here, also with somebody next to you. */
  get spot(): string { return this.walking || this.off || this.gate >= 0 || this.shop || !shore(this.b, this.me) ? '' : this.place; }
  private get shop(): boolean { const { me } = this; return me.dir === 'up' && shopDoor(this.b, me.x, me.y - 1); }
  /** Where your feet are, in pixels. */
  private get px(): number { return Math.round((this.me.x + (this.from[0] - this.me.x) * this.left) * TILE) + 8; }
  private get py(): number { return Math.round((this.me.y + (this.from[1] - this.me.y) * this.left) * TILE) + 13; }

  private save(): void { if (this.off) return; this.a.walk = { ...this.me, area: this.area }; saveAngler(this.a); }
  private leave(s: () => Scene): void { this.save(); this.off = true; go(s()); }
  /** Off to the area next door. */
  private travel(to: string, at?: Walk): void { if (this.off) return; this.off = true; this.a.walk = enter(to, this.area, at); this.a.spot = to; saveAngler(this.a); sfx('wave'); go(new WorldScene()); }
  private tell(s: string): void { this.note = s; this.noteT = 0; }
  private head(x: number, y: number, show: boolean): void { this.run = null; x = Math.floor(x / TILE); y = Math.floor(y / TILE);
    const { cols, rows, area } = this.b, out = area.exits.find(({ box: [l, u, r, d] }) => inside(x, y, [l - 1, u - 1, r + 1, d + 1])); if (out) { const [l, u, r, d] = out.box; x = Math.max(l, Math.min(r, x)); y = Math.max(u, Math.min(d, y)); } // a tap next to the way out is meant for it
    x = Math.max(0, Math.min(cols - 1, x)); y = Math.max(0, Math.min(rows.length - 1, y)); this.goal = { x, y, t: show ? 0 : 9 }; this.way = route(this.b, this.me, x, y); if (!this.way.length && !this.left) this.stop(); }
  /** Who a finger is on: a good deal more than their tile, from the feet to the bubble over the head. */
  private touched(x: number, y: number): Folk | undefined { return this.folk.find(({ at, done }) => Math.abs(x - at.x * TILE - 8) <= 12 && y <= at.y * TILE + 19 && y >= at.y * TILE - (done ? 15 : 29)); }
  /** Standing next to this one? */
  private next(f: Folk): boolean { return !this.walking && beside(this.b, this.me)?.n === f.n; }
  /** Walk up to somebody. */
  private visit(f: Folk, show: boolean): void { this.run = null; this.goal = { x: f.at.x, y: f.at.y, t: show ? 0 : 9 }; this.way = route(this.b, this.me, f.at.x, f.at.y); if (!this.way.length && !this.left) this.stop(); }
  /** Run somewhere by yourself. */
  private send(p: Walk): void { this.goal = null; this.way = route(this.b, this.me, p.x, p.y); this.run = { dir: p.dir }; if (!this.way.length && !this.left) this.stop(); }
  /** Something bars this tile: say what, and how to get past it. */
  private bars(x: number, y: number): boolean {
    const { gate, end } = this.b.area;
    const note = this.b.area.signs?.find((q) => q[0] === x && q[1] === y);
    if (gate && !this.b.open && inside(x, y, gate.box)) this.tell(`${gate.say} Beat ${SPOT_BY[this.area].rival} to go on!`); else if (end && 'XVAPqK!'.includes(tile(this.b, x, y))) this.tell(`${end.say} All waters takes you farther.`); else if (note) this.tell(note[2]); else if (tile(this.b, x, y) === 'S') { const p = PLACES[this.area].find((q) => q.id === placeAt(this.b, x, y))!; this.tell(`${p.name}: ${p.about[0].toLowerCase()}${p.about.slice(1)}.`); } else return false; // or a sign to read
    return true;
  }
  /** Take a step, or only turn when something is in the way. */
  private step(dir: Dir): boolean {
    const { me, b } = this, [dx, dy] = STEP[dir];
    me.dir = dir;
    if (!free(b, me.x + dx, me.y + dy)) { const out = leads(b, me); if (out) this.travel(out.to, me); else if (this.noteT > 1) this.bars(me.x + dx, me.y + dy); return false; }
    this.from = [me.x, me.y]; me.x += dx; me.y += dy; this.left += 1; this.gone++; this.up = 0;
    return true;
  }
  private move(dt: number, cx: number, cy: number): void {
    const [kx, ky] = arrows(), key: Dir | '' = kx ? (kx > 0 ? 'right' : 'left') : ky ? (ky > 0 ? 'down' : 'up') : '', f = finger(), p = pressAt();
    if (p) { this.rest = 0; const q = this.touched(p.x + cx, p.y + cy); if (!q) this.head(p.x + cx, p.y + cy, true); else if (!this.next(q)) this.visit(q, true); else this.meet(q); }
    else if (f && !this.run && (this.rest += dt) > 0.25) { this.rest = 0.1; const q = this.touched(f.x + cx, f.y + cy); if (q) { if (!this.next(q)) this.visit(q, false); } else if (Math.hypot(f.x + cx - this.px, f.y + cy - this.py + 8) > 14) this.head(f.x + cx, f.y + cy, false); } // keep holding and you keep walking
    if (key) { this.way = []; this.goal = this.run = null; }
    const was = this.left > 0;
    this.left -= dt / (this.run ? RUN : PACE);
    while (this.left <= 0) {
      if (was) { const out = leads(this.b, this.me); if (out && (key || !this.way.length)) { this.left = 0; this.way = []; this.travel(out.to, this.me); return; } }
      if (key) { // a short press only turns you round
        if (!was && this.me.dir !== key) { this.me.dir = key; this.turn = 0.09; this.up = 0; }
        if ((this.turn -= dt) <= 0 && this.step(key)) continue;
      } else if (this.way.length) { if (!this.step(this.way.shift()!)) this.way = []; else continue; }
      if (was) this.stop();
      this.left = 0; break;
    }
  }
  /** Turn to whoever is there, to the water, or to what was tapped. */
  private stop(): void {
    const { me, goal, b } = this;
    if (this.run) { me.dir = this.run.dir; this.run = null; }
    else if (goal) {
      me.dir = facing(b, me, goal); if (this.folk.some(({ at }) => at.x === goal.x && at.y === goal.y)) { this.save(); return; }
      const out = b.area.exits.find((e) => inside(goal.x, goal.y, e.box) && inside(me.x, me.y, e.box)); if (out) { this.travel(out.to, me); return; }
      if (goal.x !== me.x || goal.y !== me.y) this.bars(goal.x, goal.y);
    }
    this.save();
  }

  frame(dt: number): void {
    this.t += dt; this.placeT += dt; this.up += dt; this.noteT += dt; if (this.goal) this.goal.t += dt;
    const v = view, { me, a, b } = this, time = timeAt(a.clock), W = b.cols * TILE, H = b.rows.length * TILE, { gate } = b.area, k = this.gate;
    const end = this.shown, pan = k < 0.75 ? 0 : k < 1.4 ? (k - 0.75) / 0.65 : k < end ? 1 : Math.max(0, 1 - (k - end) / 0.7), e = pan * pan * (3 - 2 * pan), look = (p: number, q: number) => (gate ? p + (q - p) * e : p);
    const cam = () => { const x = look(this.px, ((gate?.box[0] ?? 0) + (gate?.box[2] ?? 0) + 1) * 8), y = look(this.py - 8, ((gate?.box[1] ?? 0) + (gate?.box[3] ?? 0) + 1) * 8); return [v.w >= W ? (W - v.w) >> 1 : Math.round(Math.max(0, Math.min(W - v.w, x - (v.w >> 1)))), v.h >= H ? (H - v.h) >> 1 : Math.round(Math.max(0, Math.min(H - v.h, y - (v.h >> 1))))] as const; };
    if (k >= 0) this.opens(dt); else if (!this.off && !this.talk) this.move(dt, ...cam());
    if (this.find && !this.off && me.x === this.find.x && me.y === this.find.y && this.left < 0.2) { const { id } = this.find; this.find = null; a.spot = this.area; came.walking = came.direct = true; sfx('bubble'); this.leave(() => new GatherScene(id)); }
    const now = placeAt(b, me.x, me.y); if (now !== this.place) { this.place = now; this.placeT = 0; }
    const [cx, cy] = cam();
    g.save(); g.translate(-cx, -cy); this.draw(cx, cy, time); g.restore();
    if (this.talk) mute(true); this.hud(cx, cy); if (this.talk) { mute(false); this.crew(); }
    if (!this.off) work(2, ...[...onward(this.area), ...back(this.area)].map((q) => boardOf(a, q.id)), board(this.area, true)); // the neighbours, before you get there
  }
  /** Until when the open way is shown, in seconds. */
  private get shown(): number { const { gate } = this.b.area; return gate ? 2.7 + (gate.box[2] - gate.box[0] + 1) * 0.28 : 0; }
  /** The rival steps aside, and the gate opens, the bridge is mended or the stones come up, one after the other. */
  private opens(dt: number): void {
    const { gate } = this.b.area, n = gate!.box[2] - gate!.box[0] + 1, was = Math.floor((this.gate - 1.5) / 0.28), now = Math.floor(((this.gate += dt) - 1.5) / 0.28);
    if (now !== was && now >= 0 && now < n) sfx(gate!.open[0].includes('s') ? 'bubble' : 'rock'); if (this.gate > 0.15 && this.gate - dt <= 0.15) sfx('tick');
    if (now >= n && was < n) { this.tell(gate!.done); sfx('level'); }
    if (this.gate > this.shown + 0.7) this.gate = -1;
  }

  /** The water and the ground of an area, in map pixels. */
  private base(b: Board, L: Land, x0: number, y0: number, w: number, h: number, time: Time, fish = true): void {
    const { t } = this, night = time === 'night', whole = (c: HTMLCanvasElement) => g.drawImage(c, x0, y0, w, h, x0, y0, w, h), S = stageOf(b);
    whole(L.deep);
    for (const { kind, box: [l, u, r, d] } of b.area.flow) { // waves only where there is water
      const c = ripple(kind, time, b.area.clime)[Math.floor(t * (kind === 'still' ? 2.5 : kind === 'sea' ? 2 : 7)) % 4];
      for (let y = Math.max(u * 16, y0) & ~31; y < Math.min((d + 1) * 16, y0 + h); y += 32) for (let x = Math.max(l * 16, x0) & ~31; x < Math.min((r + 1) * 16, x0 + w); x += 32) g.drawImage(c, x, y);
    }
    for (const [x, y, flow] of S.rapids) if (x * 16 > x0 - 16 && x * 16 < x0 + w && y * 16 > y0 - 16 && y * 16 < y0 + h) g.drawImage(ripple(flow, time, b.area.clime)[Math.floor(t * 9) % 4], (x % 2) * 16, (y % 2) * 16, 16, 16, x * 16, y * 16, 16, 16);
    if (fish) this.fish(night, S.middle);
    whole(L.foam[Math.floor(t * 1.6) % 2]);
    whole(L.ground);
  }
  /** The map and everything on it, in map pixels. */
  private draw(cx: number, cy: number, time: Time): void {
    const { t, me, b } = this, { w, h } = view, W = b.cols * TILE, H = b.rows.length * TILE, night = time === 'night', { gate } = b.area, busy = this.gate >= 0, now = busy ? board(this.area, false) : b, L = land(now, time), x0 = Math.max(0, cx), y0 = Math.max(0, cy), vw = Math.min(W - x0, w), vh = Math.min(H - y0, h);
    if (vw < w || vh < h) px(hue('grass', 4, b.area.clime), cx, cy, w, h);
    this.base(now, L, x0, y0, vw, vh, time);
    let { items } = stageOf(now);
    if (busy) { // what is there already is drawn from the open map, column by column
      const M = land(b, time), [l, u, r, d] = gate!.box, k = (this.gate - 1.5) / 0.28, y = u * 16 - 1, hh = (d - u + 1) * 16 + 7, sink = gate!.open[0].includes('s') ? 5 : -9;
      for (let i = 0; i <= r - l; i++) { const q = Math.min(1, k - i); if (q <= 0) break; const s = 1 - q, dy = Math.round(sink * s * s), X = (l + i) * 16, x = i ? X : X - 16, w = 16 + (i ? 0 : 16) + (i === r - l ? 16 : 0); g.save(); g.beginPath(); g.rect(x, y - 10, w, hh + 10); g.clip(); g.drawImage(M.deep, x, y, w, hh, x, y, w, hh); g.globalAlpha = Math.min(1, q * 3); g.drawImage(M.ground, x, y, w, hh, x, y + dy, w, hh); g.restore(); if (q < 1 && now.rows[u][l + i] !== 'G') for (let j = 0; j < 8; j++) px('#ffffff', X + 8 + (j - 3.5) * (2 + q * 5), y + hh - 6 - Math.sin(q * 3.1) * (4 + (j % 3) * 4), 2, 2); }
      items = items.filter((q) => !(inside(q.x, q.y, gate!.box) && ('NQv'.includes(q.kind) ? k > 4 : q.x - l < k - (q.kind === 'G' ? 1 : 0))));
    }
    const G = night ? LIT_AIR : LIGHT[time], clime = b.area.clime, warm = clime === 'snow', c = this.walking ? walker(me.dir, 1 + (Math.floor((this.gone * 2 + (1 - this.left) * 2)) % 4), G, time, 0, warm) : walker(me.dir, 0, G, time, 0, warm), X = this.px, Y = this.py;
    const you = () => {
      g.globalAlpha = 0.28; for (let j = -2; j <= 2; j++) px('#101c38', X - [4, 6, 7, 6, 4][j + 2], Y - 1 + j, [4, 6, 7, 6, 4][j + 2] * 2); g.globalAlpha = 1;
      g.drawImage(c, X - FEET[0], Y - FEET[1]);
      const [gx, gy] = this.left > 0.5 ? this.from : [me.x, me.y];
      if (tile(b, gx, gy) === '"') { const q = thing('"', 0, time, clime), k = this.walking ? Math.floor(t * 9) % 2 : 0; g.drawImage(q, 0, 10, 16, 8, X - 8, Y - 6 + k, 16, 8); } // tall grass hides your feet
    };
    let drawn = false; const folk = [...this.folk].sort((p, q) => p.at.y - q.at.y);
    for (const q of items) {
      while (folk.length && q.foot > folk[0].at.y * TILE + 13) this.person(folk.shift()!, time);
      if (!drawn && q.foot > Y) { you(); drawn = true; }
      const x = q.x * TILE, y = q.y * TILE, k = q.kind;
      if (x < cx - 100 || x > cx + w || y < cy - 100 || y > cy + h + 48) continue;
      const [wide, tall] = SPAN[k] ?? [1, 1], sway = Math.floor(t * 1.6 + 0.5 + (k === 'g' ? (q.x * 5 + q.y * 3) % 7 * 0.29 : 0)) % 2, pic = thing(k, HOUSES[k] || k === 'i' ? +(night || time === 'dusk') : '*+'.includes(k) ? sway : k === 'g' ? q.v + sway : frameOf(k, q.x, t) ?? q.v, time, clime);
      const big = 'NQv'.includes(k), swing = busy && (k === 'G' || big) ? Math.max(0, Math.min(1, (this.gate - 1.5) / (big ? 1.1 : 0.28))) : 0, off = k === 'N' ? 46 : k === 'v' ? 0 : 12; if (swing) g.globalAlpha = 1 - swing ** (big ? 3 : 1);
      g.drawImage(pic, x + ((wide * TILE - pic.width) >> 1) + Math.round(swing * off), y + tall * TILE - pic.height + ('SFbOXG'.includes(k) ? 0 : 1) + (big ? Math.round(swing * (k === 'v' ? 30 : 4)) : 0)); if (swing) g.globalAlpha = 1;
    }
    for (const p of folk) this.person(p, time);
    if (!drawn) you();
    this.skaters(cx, cy, time);
    this.hint();
    this.life(cx, cy, night);
    this.sky(cx, cy, night);
    if (this.goal && this.goal.t < 0.7) { const k = 2 + Math.round(Math.abs(Math.sin(this.goal.t * 9)) * 2), gx = this.goal.x * TILE + 8, gy = this.goal.y * TILE + 8; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const qx = gx + a * (5 + k), qy = gy + b * (5 + k); px('#ffffff', a > 0 ? qx - 3 : qx, qy, 4); px('#ffffff', qx, b > 0 ? qy - 3 : qy, 1, 4); } }
    if (!night) return;
    g.globalCompositeOperation = 'lighter';
    const blink = t % 1.4 < 0.7 ? 0.5 : 0, crew = b.area.end ? stageOf(b).items.filter((q) => q.kind === 'X').map((q): [number, number, number] => [q.x * TILE + 8, q.y * TILE - 2, blink]) : [];
    for (const [x, y, k] of [...stageOf(b).lamps, ...crew, [X, Y - 10, 0.6]]) if (x > cx - 44 && x < cx + w + 44 && y > cy - 44 && y < cy + h + 44) { g.globalAlpha = k; g.drawImage(glow(), x - 44, y - 44); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  /** What always falls here: rain with drops that burst on the ground, a few flakes, or a sun so hot that everything glitters. */
  private sky(cx: number, cy: number, night: boolean): void {
    const { t } = this, { w, h } = view, { sky } = this.b.area; if (!sky) return;
    if (sky === 'rain') {
      g.globalAlpha = night ? 0.1 : 0.17; px('#2c4868', cx, cy, w, h);
      for (let i = 0; i < 46; i++) { const n = Math.floor(t * 2.6 + i * 0.37), k = (t * 2.6 + i * 0.37) % 1, x = Math.floor((hash(i, n) * (w + 60)) + cx) - 30, y = Math.floor(hash(i + 50, n) * h + cy); g.globalAlpha = 0.7 * (1 - k); const q = 1 + Math.round(k * 3); px('#e8f4f8', x - q, y, 1, 1); px('#e8f4f8', x + q, y, 1, 1); px('#e8f4f8', x - q + 1, y - 1, Math.max(1, q * 2 - 1), 1); if (k < 0.4) px('#ffffff', x, y - 3 - q, 1, 2); }
      for (let i = 0; i < 130; i++) { const v = 330 + (i % 4) * 46, len = 8 + (i % 3) * 4, y = ((hash(i, 3) * 900 + t * v) % (h + 30)) - 15, x = (((hash(i, 7) * (w + 90) - y * 0.22) % (w + 60)) + w + 60) % (w + 60) - 20; g.globalAlpha = 0.42 + (i % 3) * 0.16; for (let j = 0; j < len; j++) px('#dcecf4', cx + x - j * 0.22, cy + y + j); }
    } else if (sky === 'snow') for (let i = 0; i < 44; i++) { const y = ((hash(i, 3) * 700 + t * (15 + (i % 5) * 5)) % (h + 12)) - 6, x = ((hash(i, 7) * w + Math.sin(t * 0.8 + i) * 9 + t * 5) % (w + 12)) - 6, q = i % 3 ? 1 : 2; g.globalAlpha = 0.9; px(night ? '#5874a0' : '#a4c4e4', cx + x + 1, cy + y + 1, q, q); px('#ffffff', cx + x, cy + y, q, q); }
    else if (!night) for (let i = 0; i < 26; i++) { const n = Math.floor(t * 0.7 + i * 0.31), k = (t * 0.7 + i * 0.31) % 1, x = Math.floor((hash(i, n) * w + cx) / 2) * 2, y = Math.floor((hash(i + 40, n) * h + cy) / 2) * 2, q = k < 0.5 ? k * 2 : 2 - k * 2; if (!under(this.b, x >> 4, y >> 4)) continue; g.globalAlpha = q; px('#ffffff', x, y); if (q > 0.45) { px('#ffffff', x - 1, y, 3); px('#ffffff', x, y - 1, 1, 3); } }
    g.globalAlpha = 1;
  }
  /** Somebody fishing, or the rival with folded arms. A bubble over their head says that they want to battle; the rival's is gold. */
  private person(p: Folk, time: Time): void {
    const { t, me, b } = this, { at, d } = p, was = b.area.rival, hop = p.n < 0 && this.gate >= 0 ? Math.max(0, Math.min(1, (this.gate - 0.15) / 0.5)) : 1; // out of the way, over whoever stands there
    const X = Math.round((at.x + (was.x - at.x) * (1 - hop)) * TILE) + 8, Y = Math.round((at.y + (was.y - at.y) * (1 - hop)) * TILE) + 13, air = hop < 1 ? Math.round(Math.sin(hop * Math.PI) * 14) : 0, near = Math.abs(me.x - at.x) + Math.abs(me.y - at.y) === 1 && !this.walking, dir: Dir = near ? (me.x < at.x ? 'left' : me.x > at.x ? 'right' : me.y < at.y ? 'up' : 'down') : at.dir, [dx, dy] = STEP[at.dir];
    g.globalAlpha = 0.28; for (let j = -2; j <= 2; j++) px('#101c38', X - [4, 6, 7, 6, 4][j + 2], Y - 1 + j, [4, 6, 7, 6, 4][j + 2] * 2); g.globalAlpha = 1;
    const rod = () => { // held out over the water, with a float that bobs
      const hx = X + dx * 6, hy = Y - 9, tx = X + dx * 17 + (dx ? 0 : 5), ty = Y - 20 + dy * 6, fx = X + dx * 28 + (dx ? 0 : 5), fy = Y - 4 + dy * 26 + Math.round(Math.sin(t * 2 + X) * 0.8), n = 14;
      for (let i = 0; i <= n; i++) px('#744c3c', hx + ((tx - hx) * i) / n, hy + ((ty - hy) * i) / n);
      g.globalAlpha = 0.75; for (let i = 0; i <= 18; i++) { const k = i / 18; px('#f4f4ec', tx + (fx - tx) * k, ty + (fy - ty) * k * k); } g.globalAlpha = 1;
      px(INK, fx - 1, fy - 1, 4, 4); px('#ec7060', fx, fy, 2, 1); px('#fffcec', fx, fy + 1, 2, 1);
    }, fishes = under(b, at.x + dx, at.y + dy);
    if (fishes && at.dir === 'up') rod();
    g.drawImage(walker(dir, 0, time === 'night' ? LIT_AIR : LIGHT[time], time, p.look, b.area.clime === 'snow' && p.n < CREW), X - FEET[0], Y - FEET[1] - air);
    if (p.n >= CREW && b.area.end!.crew[p.n - CREW].hammer && !near) this.hammer(X, Y, dir);
    if (fishes && at.dir !== 'up') rod();
    if (p.n === CREW && !near) { const y = Y - 40 - Math.round(Math.abs(Math.sin(t * 2.2)) * 2), n = Math.floor(t * 2.5) % 4; box({ x: X - 8, y, w: 17, h: 11 }, '#f8f8e8', INK); px('#f8f8e8', X - 1, y + 10, 3, 1); px(INK, X, y + 12, 1, 1); px(INK, X - 1, y + 11, 1, 1); px('#f8f8e8', X, y + 11, 1, 1); px(INK, X + 1, y + 11, 1, 1); for (let i = 0; i < 3; i++) if (n > i) px('#d8703c', X - 5 + i * 4, y + 5, 2, 2); }
    if (p.done || near) return;
    const boss = !d, y = Y - 38 - Math.round(Math.abs(Math.sin(t * 2.2 + X)) * 2), c = boss ? '#f8d050' : '#f8f8e8', m = boss ? '#8c3048' : '#d83c30', s = boss ? 1 : 0; box({ x: X - 5 - s, y: y - s * 2, w: 11 + s * 2, h: 11 + s * 2 }, c, INK); px(c, X - 1, y + 10, 3, 1); px(INK, X, y + 12, 1, 1); px(INK, X - 1, y + 11, 1, 1); px(c, X, y + 11, 1, 1); px(INK, X + 1, y + 11, 1, 1); px(m, X - 1, y + 2 - s * 2, 2 + s, 4 + s * 2); px(m, X - 1, y + 7, 2 + s, 2);
  }
  /** Two on skates, always round the same swept rink, one of them the other way about and faster. They glide more than they step. */
  private skaters(cx: number, cy: number, time: Time): void {
    const { t, b } = this, { ice } = b.area; if (!ice) return;
    const [mx, my, rx, ry] = ice.rink.map((v) => v * TILE); if (mx < cx - 110 || mx > cx + view.w + 110 || my < cy - 90 || my > cy + view.h + 90) return;
    const G = time === 'night' ? LIT_AIR : LIGHT[time], two = [[26, 0.52, 0.72, 0], [22, -0.78, 0.5, 2.4]].map(([look, v, k, at]) => { const a = t * v + at, dx = -Math.sin(a) * rx * k * v, dy = Math.cos(a) * ry * k * v; return { look, x: Math.round(mx + Math.cos(a) * rx * k), y: Math.round(my + Math.sin(a) * ry * k), dir: (Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up') as Dir, step: [0, 1, 0, 3][Math.floor(t * Math.abs(v) * 3.4) % 4], n: Math.hypot(dx, dy), dx, dy }; });
    for (const s of two.sort((p, q) => p.y - q.y)) {
      if (Math.abs(s.x - this.px) < 14 && Math.abs(s.y - this.py) < 12) s.y += this.py > s.y ? -12 : 12; // round you, not through you
      g.globalAlpha = 0.6; for (let i = 5; i < 20; i++) px('#ffffff', s.x - (s.dx / s.n) * i, s.y + 1 - (s.dy / s.n) * i, 1, 1); // the cut of the blade
      g.globalAlpha = 0.24; for (let j = -2; j <= 2; j++) px('#101c38', s.x - [4, 6, 7, 6, 4][j + 2], s.y - 1 + j, [4, 6, 7, 6, 4][j + 2] * 2); g.globalAlpha = 1;
      g.drawImage(walker(s.dir, s.step, G, time, s.look, true), s.x - FEET[0], s.y - FEET[1] - 1); px('#e8f4fc', s.x - 4, s.y, 8, 1);
    }
  }
  /** Up goes the hammer, and down, with a spark. */
  private hammer(X: number, Y: number, dir: Dir): void {
    const k = (this.t * 1.7 + X) % 1, d = dir === 'left' ? -1 : 1, an = k < 0.55 ? -1.9 + Math.sin((k / 0.55) * 1.57) * -0.5 : k < 0.68 ? -2.4 + ((k - 0.55) / 0.13) * 2.7 : 0.3 - ((k - 0.68) / 0.32) * 2.2, hx = X + d * 6, hy = Y - 9, x = hx + d * Math.cos(an) * 9, y = hy + Math.sin(an) * 9;
    for (let i = 0; i <= 8; i++) px('#744c3c', hx + ((x - hx) * i) / 8, hy + ((y - hy) * i) / 8, 2, 2); px(INK, x - 3, y - 3, 7, 6); px('#a0a8b8', x - 2, y - 2, 5, 4); px('#d0d4d8', x - 2, y - 2, 5, 1);
    if (k > 0.66 && k < 0.8) for (const [a, b] of [[-3, -5], [3, -6], [6, -2], [-6, -1]]) px('#f8d050', x + a * (1 + (k - 0.66) * 6), y + 3 + b * (1 + (k - 0.66) * 4), 1, 1);
  }
  /** Where the grass rustles, or a ripe cob lies, there is bait. */
  private hint(): void {
    const { t, find } = this; if (!find) return;
    const X = find.x * TILE + 8, Y = find.y * TILE + 8;
    if (find.id === 'cricket') { const k = t % 1.6; if (k < 0.7) for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4; px(i % 2 ? '#b0e078' : '#6cb454', X + Math.cos(a) * (3 + k * 12), Y - 4 - Math.sin(k * 4.5) * 7 + (i % 3), 2, 1); } const h = k < 0.7 ? Math.round(Math.sin(k * 26)) : 0; g.drawImage(thing('"', 0, timeAt(this.a.clock), this.b.area.clime), X - 8 + h, Y - 10); }
    else tackleIcon(find.id, X - 6, Y - 6 - Math.round(Math.abs(Math.sin(t * 2)) * 2));
    if (t % 1.2 < 0.6) { px('#fffcec', X + 7, Y - 10, 1, 5); px('#fffcec', X + 5, Y - 8, 5, 1); }
  }
  /** Butterflies over the flowers by day, fireflies over the tall grass at night, and gulls by the sea. */
  private life(cx: number, cy: number, night: boolean): void {
    const { t, b } = this, { w, h } = view;
    let last = -99;
    for (const { kind, x, y } of stageOf(b).items) {
      if (kind !== (night ? '"' : '*') || x * 16 < cx - 30 || x * 16 > cx + w + 30 || y * 16 < cy - 30 || y * 16 > cy + h + 30 || (x * 7 + y * 3) % 5) continue;
      const s = x + y * 5, X = x * 16 + 8 + Math.sin(t * 0.9 + s) * 14 + Math.sin(t * 2.3 + s) * 4, Y = y * 16 - 2 + Math.cos(t * 1.1 + s * 2) * 8;
      if (night) { const k = Math.sin(t * 1.7 + s); if (k > 0) { g.globalAlpha = k * 0.35; px('#f8f070', X - 1, Y - 1, 3, 3); g.globalAlpha = k; px('#fcffb0', X, Y); g.globalAlpha = 1; } continue; }
      if (s === last) continue; last = s;
      const open = Math.floor(t * 9 + s) % 3, c = s % 2 ? '#fffcec' : '#f8d050'; px(INK, X, Y, 1, 3); if (open) { px(c, X - open, Y - 1, open, 2); px(c, X + 1, Y - 1, open, 2); px(c, X - 1, Y + 1); px(c, X + 1, Y + 1); } else { px(c, X, Y - 1); }
    }
    if (night || !b.area.flow.some((f) => f.kind === 'sea')) return;
    const W = b.cols * TILE + 160;
    for (let i = 0; i < 3; i++) { // they glide, then beat their wings a few times
      const v = [22, -17, 27][i], X = ((((t * v + i * 260) % W) + W) % W) - 80, Y = [250, 420, 560][i] + Math.sin(t * 0.5 + i * 2) * 26, beat = (t + i * 1.7) % 5 < 1.6 ? Math.round(Math.sin(t * 13) * 3) : -1, d = v > 0 ? 1 : -1;
      g.globalAlpha = 0.2; px('#101c38', X - 6, Y + 34, 13, 2); px('#101c38', X - 3, Y + 33, 7, 4); g.globalAlpha = 1;
      for (const s of [-1, 1]) for (let j = 0; j < 11; j++) { const wy = Math.round(j < 5 ? -j * 0.6 + beat * j * 0.3 : -3 + beat * 1.5 + (j - 5) * 0.7 - beat * (j - 5) * 0.1), wx = X + s * (j + 1), n = j < 6 ? 3 : 2; px(INK, wx, Y + wy - 1, 1, n + 2); px(j > 8 ? '#505870' : '#ffffff', wx, Y + wy, 1, n - 1); px(j > 8 ? '#28304c' : '#a0a8b8', wx, Y + wy + n - 1); }
      px(INK, X - 2, Y - 2, 5, 6); px('#ffffff', X - 1, Y - 1, 3, 3); px('#d0d4d8', X - 1, Y + 2, 3, 1); px(INK, X + d * 3, Y - 2, 1, 4); px('#ffffff', X + d * 2, Y - 1, 1, 2); px('#e0a038', X + d * 3, Y, 1, 1); px('#e0a038', X + d * 4, Y, 1, 1);
    }
  }
  /** Dark shapes under the surface, and rings where something rises. */
  private fish(night: boolean, middle: number[]): void {
    const { t } = this, { fish } = this.b.area, col = night ? '#142c5c' : this.b.area.clime ? graded(hue('water', 5, this.b.area.clime), [0.8, 0.84, 0.9, 0, 0, 0]) : '#205890', rise: [number, number][] = [];
    const swim = (x: number, y: number, dx: number, dy: number, n: number, ph: number) => { for (let i = 0; i < n; i++) { const k = i / n, wag = Math.sin(t * 5 + ph - k * 3) * k * k * 2.4, r = k < 0.76 ? Math.sin((k / 0.8) ** 0.7 * 3.1416) * n * 0.13 : (k - 0.7) * n * 0.42, q = Math.max(2, Math.round(r * 2)); px(col, x - dx * i - dy * wag - q / 2, y - dy * i + dx * wag - q / 2, q, q); } };
    fish.forEach(([mx, my, wide, high, count], j) => {
      for (let i = 0; i < count; i++) { const v = (i % 2 ? 0.1 : -0.08) * (1 + (i % 3) * 0.3), an = t * v + i * 1.9 + j, k = 0.35 + (i % 4) * 0.17, rx = wide * 16 * k, ry = high * 16 * k, dx = -Math.sin(an) * rx * Math.sign(v), dy = Math.cos(an) * ry * Math.sign(v), n = Math.hypot(dx, dy); swim(mx * 16 + 8 + Math.cos(an) * rx, my * 16 + 8 + Math.sin(an) * ry, dx / n, dy / n, [12, 17, 10, 23][(i + j) % 4], i * 2); }
      const at = t * 0.13 + j * 0.37, n = Math.floor(at); rise.push([(mx + (hash(n, j) - 0.5) * wide) * 16, (my + (hash(n, j + 9) - 0.5) * high) * 16]);
    });
    if (middle.filter((m) => m > 0).length > 20) for (let i = 0; i < 9; i++) { const y = 40 + i * 74 + Math.sin(t * 0.5 + i * 2) * 14, m = river(middle, y); if (m > 0) swim(m + (hash(i, 60) - 0.5) * 40 + Math.sin(t * 0.8 + i) * 4, y, Math.sin(t * 0.8 + i) * 0.12, -0.99, [13, 18, 11, 25][(i * 3) % 4], i); if (i % 4 === 0) { const n = Math.floor(t * 0.13 + i * 0.37), Y = (0.1 + 0.8 * hash(n, i)) * middle.length * 16, M = river(middle, Y); if (M > 0) rise.push([M + (hash(n, i + 9) - 0.5) * 50, Y]); } }
    rise.forEach(([x, y], i) => { const k = (t * 0.13 + i * 0.37) % 1; if (k > 0.26) return; g.globalAlpha = night ? 0.5 : 1; ring(x, y, 2 + Math.floor(k * 14) * 2); if (k > 0.08 && k < 0.2) ring(x, y, 2); g.globalAlpha = 1; });
  }

  /** Buttons, the sign with the name of the place, what is in the way, and the bubble. */
  private hud(cx: number, cy: number): void {
    const v = view, { a } = this, time = timeAt(a.clock), s = SPOT_BY[this.area], x0 = v.left + 5, x1 = v.w - v.right - 5;
    const clock = `${TIME_INFO[time].name.toUpperCase()} ${clockText(a.clock)}`, kw = width(clock, TINY) + 10;
    box({ x: x1 - kw, y: v.top + 5, w: kw, h: 14 }, TIME_INFO[time].col, INK); tiny(clock, x1 - kw + 5, v.top + 10, '#ffffff');
    if (this.gate >= 0) { this.says(v.h - Math.max(v.bottom, 5) - 24); return; }
    if (button('back', { x: x0, y: v.top + 4, w: 52, h: 26 }, 'Menu', { col: '#50647c' }) || goBack()) this.leave(() => new MenuScene());
    if (button('mine', { x: x0 + 55, y: v.top + 4, w: 58, h: 26 }, 'My fish', { col: '#48a068' })) this.leave(() => new MyFishScene(() => go(new WorldScene())));
    const p = PLACES[this.area].find((q) => q.id === this.place)!;
    if (this.placeT < 3) { const k = Math.min(1, this.placeT / 0.3, (3 - this.placeT) / 0.3), w = Math.max(width(p.name), width(s.name.toUpperCase(), TINY)) + 22, x = x0 - (1 - k) * (w + 12 + v.left); panel({ x, y: v.top + 35, w, h: 29 }, '#48a068'); tiny(s.name.toUpperCase(), x + 11, v.top + 41, '#2c7c58'); label(p.name, x + 11, v.top + 50, INK); }
    const top = this.nav(x0, x1);
    if (this.fresh && this.gone < 5) this.tell('Tap where you want to go. Walk up to the water to fish, or to people to battle.');
    this.says(top);
    this.bubble(cx, cy);
  }
  /** Where the buttons lead: every place here in the middle, the areas next door to the sides, two of them where the road forks. Returns where they begin. */
  private nav(x0: number, x1: number): number {
    const v = view, { b } = this, from = back(this.area)[0], ways: (Area | undefined)[] = onward(this.area), list = PLACES[this.area], bottom = v.h - Math.max(v.bottom, 5), wide = v.land, h = 24, n = Math.max(1, ways.length), bw = wide ? 64 : Math.floor((x1 - x0 - 4 * n) / (n + 1)), y = bottom - h;
    if (!ways.length) ways.push(undefined);
    const next = (to: Area | undefined, k: number, id: string, r: Rect) => {
      const name = to ? SPOT_BY[to.id].name.toUpperCase() : 'ALL WATERS', shut = k > 0 && !!to && !b.open, l = wrap(name, r.w - 18, TINY), y0 = r.y + Math.round((r.h - l.length * 7) / 2) + 1;
      if (button(to ? id : 'spots', r, '', { col: !to ? '#50647c' : shut ? '#98a4b0' : k > 0 && SPOT_BY[to.id].hard && !SPOT_BY[this.area].hard ? '#c03c48' : '#d8703c' })) {
        if (!to) this.leave(() => new SpotsScene('map'));
        else if (!shut) this.travel(to.id);
        else { const { gate } = b.area, rival = rivalAt(b), [dx, dy] = STEP[rival.dir]; this.bars(gate!.box[0], gate!.box[1]); if (free(b, rival.x + dx, rival.y + dy)) this.send({ x: rival.x + dx, y: rival.y + dy, dir: ({ down: 'up', up: 'down', left: 'right', right: 'left' } as const)[rival.dir] }); }
      }
      l.forEach((q, j) => tiny(q, r.x + r.w / 2 + (to ? -k * 4 : 0), y0 + j * 7, '#ffffff', { align: 'center' }));
      if (!to) return;
      const ax = k > 0 ? r.x + r.w - 10 : r.x + 5, ay = r.y + (r.h >> 1) - 1;
      if (shut) { px('#ffffff', ax, ay, 6, 5); px('#ffffff', ax + 1, ay - 3, 1, 3); px('#ffffff', ax + 4, ay - 3, 1, 3); px('#ffffff', ax + 2, ay - 4, 2, 1); px('#68747c', ax + 2, ay + 1, 2, 2); } // a padlock
      else for (let j = 0; j < 4; j++) px('#ffffff', k > 0 ? ax + j + 1 : ax + 4 - j, ay - 3 + j, 1, 7 - j * 2);
    };
    next(from, -1, 'prev', { x: x0, y, w: bw, h }); ways.forEach((to, i) => next(to, 1, i ? `next-${i}` : 'next', { x: x1 - bw - (ways.length - 1 - i) * (bw + 4), y, w: bw, h }));
    const l0 = wide ? x0 + bw + 4 : x0, l1 = wide ? x1 - (bw + 4) * ways.length : x1, py = wide ? y : y - h - 3, w = Math.floor((l1 - l0 - 3 * (list.length - 1)) / list.length);
    list.forEach((p, j) => {
      const q: Rect = { x: l0 + j * (w + 3), y: py, w, h }, on = p.id === this.place, l = wrap(p.name.toUpperCase(), w - 4, TINY).slice(0, 2);
      if (button(`go-${p.id}`, q, '', { col: on ? '#f4f4ea' : '#48688c' })) { const { at } = b.area.places.find((z) => z.id === p.id)!; sfx('tick'); this.send(at); }
      l.forEach((z, n) => tiny(z, q.x + w / 2, q.y + 5 + (2 - l.length) * 3 + n * 7, on ? INK : '#ffffff', { align: 'center' })); px(COVER[p.cover].col, q.x + 4, q.y + h - 5, w - 8, 2);
    });
    return py;
  }
  /** What is in the way, or how this works. */
  private says(top: number): void {
    if (this.noteT > 4.5 || !this.note) return;
    const v = view, w = Math.min(226, v.w - 20), s = wrap(this.note, w - 16), r = { x: Math.round((v.w - w) / 2), y: top - 18 - s.length * 10, w, h: 12 + s.length * 10 };
    panel(r); s.forEach((q, i) => label(q, v.w / 2, r.y + 7 + i * 10, INK, { align: 'center' }));
  }
  /** A word with the people who build: from here on the list of all waters takes you farther. */
  private crew(): void {
    const v = view, { end } = this.b.area, W = Math.min(226, v.w - 20), s = wrap(`${end!.say} Until we are done, take the list of all waters. It gets you everywhere you may go!`, W - 20), H = 34 + s.length * 11 + 28, r: Rect = { x: Math.round((v.w - W) / 2), y: Math.round((v.h - H) / 2), w: W, h: H }, bw = (W - 21) >> 1;
    g.fillStyle = 'rgba(16,24,56,0.5)'; g.fillRect(0, 0, v.w, v.h); panel(r, '#e8902c'); label('Work in progress!', v.w / 2, r.y + 10, INK, { align: 'center' });
    s.forEach((q, i) => label(q, r.x + 10, r.y + 27 + i * 11, INK));
    if (button('stay', { x: r.x + 8, y: r.y + H - 30, w: bw, h: 22 }, 'Stay here', { col: '#687890' }) || goBack()) this.talk = false;
    if (button('all', { x: r.x + 13 + bw, y: r.y + H - 30, w: bw, h: 22 }, 'All waters', { col: '#d8703c' })) this.leave(() => new SpotsScene('map'));
  }
  /** Off to battle somebody, or a word with those who build. */
  private meet(f: Folk): void {
    if (f.n >= CREW) { sfx('type'); this.talk = true; return; }
    if (f.done && f.d) { this.tell('Well fought! Others come by tomorrow.'); return; }
    came.walking = came.direct = true; this.a.spot = this.area; this.a.place = { ...this.a.place, [this.area]: this.place };
    this.leave(() => new FoeScene(SPOT_BY[this.area], f.n));
  }
  /** What can be done from here, over your head: battle whoever is next to you, whichever way you look, and fish, or go into the shop. */
  private bubble(cx: number, cy: number): void {
    if (this.walking || this.off || this.up < 0.12) return;
    const { a, me, b } = this, near = beside(b, me), foe = near && this.folk.find((f) => f.n === near.n), door = this.shop, water = !!this.spot, gone = !!foe?.done && !!foe.d;
    const act = (): void => { came.walking = true; a.spot = this.area; a.place = { ...a.place, [this.area]: this.place }; if (door) this.leave(() => new ShopScene(() => go(new WorldScene()))); else { sfx('bite'); this.leave(() => new WaterScene()); } };
    const list: [string, string, string, string, () => void][] = [];
    if (foe && !(gone && water)) list.push(['meet', foe.n >= CREW ? 'Hello there!' : gone ? 'Well fought!' : foe.done ? 'Battle again?' : foe.d ? 'Battle me!' : 'Battle the rival!', '', gone || foe.n >= CREW ? INK : '#b83828', () => this.meet(foe)]);
    if (door || water) list.push(['fish', door ? 'Tackle shop' : 'Fish here', door ? 'coin' : a.bait, INK, act]);
    if (!list.length) return;
    const v = view, k = Math.min(1, (this.up - 0.12) / 0.16), h = Math.round(24 * k), tip = this.py - cy - 27 - Math.round(Math.abs(Math.sin(this.t * 2.4)) * 2), y0 = Math.max(v.top + 34 + (list.length - 1) * 27, tip - h), key = actionKey(), first = list.length > 1 && meets(b, me) === null ? 1 : 0; // the action key goes by the way you look
    list.forEach(([id, text, icon, col, then], i) => {
      const w = width(text) + (icon ? 30 : 16), x = Math.max(v.left + 4, Math.min(v.w - v.right - w - 4, this.px - cx - w / 2)), y = y0 - i * 27, r = { x, y, w, h }, q = hot(id, { x: x - 4, y: y - (i === list.length - 1 ? 6 : 1), w: w + 8, h: h + (i === list.length - 1 ? 6 : 1) + (i ? 1 : 8) });
      box(r, q.held ? '#dce8ec' : '#f8f8e8', INK, { lo: 'rgba(40,60,100,0.16)' });
      if (!i) { const tx = this.px - cx; px('#f8f8e8', tx - 3, y + h - 1, 6, 2); px(INK, tx - 4, y + h - 1, 1, 2); px(INK, tx + 3, y + h - 1, 1, 2); px('#f8f8e8', tx - 1, y + h + 1, 2, 2); px(INK, tx - 3, y + h + 1, 2, 1); px(INK, tx + 1, y + h + 1, 2, 1); px(INK, tx - 2, y + h + 2, 1, 1); px(INK, tx + 1, y + h + 2, 1, 1); px(INK, tx - 1, y + h + 3, 2, 1); }
      if (k === 1) { if (icon) tackleIcon(icon, x + 5, y + 5, door ? undefined : sizeOf(a)); label(text, x + (icon ? 21 : 8), y + 8, col); }
      if (q.focus) outline(r);
      if ((q.hit || (key && i === first)) && !this.off) then();
    });
  }
}
