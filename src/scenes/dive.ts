// The tag gun: down there with the fish. Drag to swim, hold still to aim, tag
// one. A small one is yours at once; a big one takes you for a ride first.
import { CAST_MINUTES, alone, land, rarity, school, sizeText, spotFor, timeAt, type Angler, type Caught } from '../battle/fishing.ts';
import { DEX } from '../battle/mon.ts';
import { Rng } from '../battle/rng.ts';
import { CAVE, Dive, HUSH, TAGS, Tow, mannerOf, tows, type Prey, type Swimmer } from '../battle/tag.ts';
import { sfx } from '../audio.ts';
import { divePx } from '../art/size.ts';
import { BLOCKS, BURROW, HOW, PACK, type Block } from '../data/dive.ts';
import { placeOf, type Place } from '../data/places.ts';
import type { Spot, Time } from '../data/tackle.ts';
import { BODY, MORE, blockArt, coneArt, dark, diverArt, jellyArt, lairArt, openOf, poolArt, subArt, tagPix } from '../gfx/dive.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { angler, curve, lamps, shoreBack, shoreFront, sway, swimmer, waveAt, type Painted } from '../gfx/shore.ts';
import { mix } from '../art/color.ts';
import type { Under } from '../gfx/nature.ts';
import { lookOf, paint } from '../gfx/scenery.ts';
import { Spray } from '../gfx/splash.ts';
import { swimming } from '../gfx/sprites.ts';
import { DIM, INK, actionKey, arrows, box, button, clipped, dropTouch, finger, g, header, label, loose, panel, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { known } from '../battle/log.ts';
import { records, saveAngler } from '../save.ts';
import { go, type Scene } from './app.ts';
import { CatchScene } from './catch.ts';
import { WaterScene } from './water.ts';

type Phase = 'in' | 'swim' | 'tow' | 'tagged' | 'up';
/** how far you drag for a full kick */
const PULL = 46;
/** seconds to sink in, to show off a tag, and to swim back up */
const DROP = 0.9, SHOW = 1.7, RISE = 0.9;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

export class DiveScene implements Scene {
  music = 'calm';
  private t = 0;
  private a: Angler; private spot: Spot; private place: Place; private rng = new Rng(Math.floor(Math.random() * 2 ** 31));
  phase: Phase = 'in';
  private pt = 0;
  /** the fish down here, as you would catch them */
  readonly all: Caught[] = [];
  dive!: Dive; tow: Tow | null = null;
  private look: string; private sub: boolean; /** the hour you went in */ private time: Time;
  private sea!: Painted; private size = { w: 0, h: 0, surf: 0, bed: 0, x0: 0 };
  private cam: [number, number] = [0, 0];
  private from: { x: number; y: number } | null = null; private stick: [number, number] = [0, 0];
  private beat = 0; private kick = 0; private click = 0; private flash = 0; private shake = 0; private pitch = 0;
  private fx = new Spray(); private msg = ''; private bye = '';
  constructor(a: Angler, ids: { id: string }[]) {
    this.a = a; this.spot = spotFor(a, a.spot); this.place = placeOf(a.spot, a.place?.[a.spot]); this.look = this.place.look; this.time = timeAt(a.clock); this.sub = this.look.startsWith('deep');
    const prey: Prey[] = [], { rng } = this;
    ids.forEach(({ id }, pack) => { for (let i = 0; i < (PACK[id] ?? 1); i++) { const c = land(DEX[id], this.spot, rng, 0.5); this.all.push(c); prey.push({ m: c.m, px: divePx(c.m), rarity: rarity(DEX[id]), manner: mannerOf(id, c.m), pack, burrow: BURROW.includes(id) }); } });
    this.build(); const { w, bed, x0 } = this.size, low = this.sea.look.ground === 'none' ? 0 : 13; this.dive = new Dive({ w, bed, x0, floor: (x) => this.sea.foot(Math.round(x)) + low }, prey, rng); this.dive.x = x0 + 40; this.dive.y = 20;
    this.all.forEach((c) => { for (let f = 0; f < 8; f++) swimming(c.sp, divePx(c.m), f / 8, true); });
    this.cam = [0, -this.size.surf]; this.fx.surf = 0; setTimeout(() => sfx('splash'), 120);
    this.msg = this.sub ? 'Too deep for a diver, so you take the submarine.' : 'Drag far to swim fast, only a little to sneak. Fish hear hard kicks!';
  }
  private get foot(): number { return Math.max(view.bottom, 4) + 46; }
  /** The fishing view once more, but wider, and as deep as it takes. */
  private build(): void {
    const v = view, w = Math.round(Math.max(470, v.w * 1.9)), surf = v.top + (v.land ? 78 : 92), h = Math.max(v.h, surf + 330), look = lookOf(this.look);
    this.sea = this.paint(w, h, surf); this.size = { w, h, surf, bed: this.sea.bed - surf, x0: look.stand === 'boat' ? 0 : v.left + 34 };
  }
  private more = (u: Under): void => MORE[this.look]?.(u);
  private paint(w = this.size.w, h = this.size.h, surf = this.size.surf): Painted { return paint(this.look, this.time, w, h, view.top, view.left, surf, false, this.more); }
  /** Ends the dive. */
  private leave(why: string, snd = 'down'): void { if (this.phase === 'up') return; this.phase = 'up'; this.pt = 0; this.bye = why; this.msg = 'Up you go!'; dropTouch(); sfx(snd); }

  frame(dt: number): void {
    dt = Math.min(dt, 0.05); this.t += dt; this.pt += dt; this.kick = Math.max(0, this.kick - dt * 5); this.flash = Math.max(0, this.flash - dt * 2.4); this.shake = Math.max(0, this.shake - dt * 3);
    const v = view, ride = this.phase === 'tow' || (this.phase === 'tagged' && !!this.tow);
    this.steer();
    if (this.phase === 'in') { this.dive.y += dt * 55; if (this.pt < dt * 1.5 && !this.sub) for (let i = 0; i < 26; i++) this.fx.bubble(this.dive.x + (Math.random() - 0.5) * 30, 8 + Math.random() * 40); if (this.pt > DROP) { this.phase = 'swim'; this.pt = 0; } }
    else if (this.phase === 'swim') this.swim(dt); else if (this.phase === 'tow') this.ride(dt);
    else if (this.phase === 'tagged') { if (this.pt > SHOW && this.pt - dt <= SHOW) { this.a.clock += CAST_MINUTES; saveAngler(this.a); dropTouch(); sfx('level'); go(new CatchScene(this.a, this.all[this.dive.got])); } }
    else if (this.pt > RISE && this.pt - dt <= RISE) { this.a.clock += CAST_MINUTES; saveAngler(this.a); go(new WaterScene(this.bye)); }
    g.save(); if (this.shake > 0) g.translate(Math.round(Math.sin(this.t * 70) * this.shake * 3), Math.round(Math.cos(this.t * 60) * this.shake * 2));
    if (ride) this.drawTow(dt); else this.drawSea(dt);
    g.restore();
    if (this.flash > 0) { g.globalAlpha = this.flash * 0.7; g.fillStyle = '#ffffff'; g.fillRect(0, 0, v.w, v.h); g.globalAlpha = 1; }
    this.hud();
  }

  // ---- what you do ----
  /** Where the finger pulls you: from where it came down, half way is still quiet. */
  private steer(): void {
    const f = finger(), [kx, ky] = arrows(); if (!f) this.from = null; else if (!this.from) this.from = { ...f };
    if (f && this.from) { const d = Math.hypot(f.x - this.from.x, f.y - this.from.y); if (d > PULL * 1.15) { const k = 1 - (PULL * 1.15) / d; this.from.x += (f.x - this.from.x) * k; this.from.y += (f.y - this.from.y) * k; } this.stick = d < 4 ? [0, 0] : [(f.x - this.from.x) / PULL, (f.y - this.from.y) / PULL]; }
    else { const n = Math.hypot(kx, ky) || 1; this.stick = [(kx / n) * 0.5, (ky / n) * 0.5]; }
  }
  private shoot(): void { if (this.phase === 'swim' && this.dive.shoot()) { this.kick = 1; sfx('slash'); } }
  private swim(dt: number): void {
    const { dive: d, fx } = this, r = d.step(dt, this.stick[0], this.stick[1]), name = (i: number) => DEX[this.all[i].sp].name;
    if (d.kick > 0.15 && (this.click += dt) > 0.24 - d.kick * 0.1) { this.click = 0; sfx('bubble'); }
    for (const n of d.news.splice(0)) {
      const f = d.fish[n.i];
      if (n.k === 'flee') { this.say(`${name(n.i)}: gone! Swim gently, and stop now and then.`); for (let i = 0; i < 6; i++) fx.bubble(f.x + (i - 3) * 3, f.y); sfx('shrink'); }
      if (n.k === 'duck') { this.say('It ducked into its hole. Stay close and do not move.'); sfx('shrink'); fx.puff(f.x, f.y - 2, '#f0e4c0', 5); }
      if (n.k === 'spot') { this.say(`There! A ${name(n.i)}, looking just like the sea floor.`); sfx('up'); fx.star(f.x, f.y); }
      if (n.k === 'miss') { this.say(d.tags ? `Missed! ${d.tags === 1 ? 'One tag' : `${d.tags} tags`} left. Wait until the ring is small.` : 'Missed, and that was the last tag.'); sfx('weak'); fx.bubble(f.x, f.y); }
      if (n.k === 'warn') { this.say('It turns to you! Do not swim away. Hold still!'); sfx('dark'); }
      if (n.k === 'bluff') { this.say('Only testing you. It swims on, a little calmer now.'); sfx('heal'); }
      if (n.k === 'bump') { this.say('Bumped! That cost you a lot of air.'); sfx('hit'); this.shake = 1; for (let i = 0; i < 14; i++) fx.bubble(d.x + (Math.random() - 0.5) * 20, d.y); }
    }
    if (r === 'hit') {
      const f = d.fish[d.got], [mx, my] = d.mid(f); sfx('bite'); fx.star(mx, my); this.shake = 0.5; dropTouch(); this.from = null;
      if (tows(f)) { this.tow = new Tow(f.rarity, f.manner, this.rng); this.phase = 'tow'; this.pt = 0; this.flash = 1; this.msg = 'It takes you for a ride! Drag up and down, and stay in its bubbles.'; sfx('wave'); } else this.tagged();
    } else if (r === 'air') this.leave('Your air ran low, so you came up. Hard kicks use it up fast.'); else if (r === 'spent') this.leave('Out of tags. Get close, hold still, and shoot when the ring is small.');
  }
  private say(m: string): void { this.msg = m; this.pt = 0; this.hint = false; }
  private tagged(): void { this.phase = 'tagged'; this.pt = 0; this.msg = `Tagged! ${DEX[this.all[this.dive.got].sp].name} can be found anywhere now.`; sfx('shine'); }
  private ride(dt: number): void {
    const w = this.tow!, r = w.step(dt, clamp(this.stick[1] * 1.7, -1, 1)); if (Math.floor(w.time * 1.6) !== Math.floor((w.time - dt) * 1.6)) sfx('type');
    if (r === 'bump') { sfx('hit'); this.shake = 1; this.say(w.grip > 0.4 ? 'Ouch! Follow its bubbles, it knows the way.' : 'You can hardly hold on!'); }
    if (r === 'done') this.tagged(); if (r === 'lost') this.leave('You lost the line before the tag knew it. Stay right behind the fish: it knows the way.', 'faint');
  }

  // ---- what you see ----
  private fishAt(i: number, x: number, y: number, face: number, turn = 0, haze = 0, al = 1): void {
    const c = this.all[i], px = divePx(c.m), f = this.dive.fish[i], s = swimming(c.sp, px, this.t * (px > 120 ? 0.35 : 0.8) + i * 0.3, true), night = this.gloom(x, y);
    if (s) swimmer(s, x, y, { face, haze: Math.max(haze, night), al, col: night > haze ? mix(this.sea.edge[2], this.sea.edge[3], 0.55) : this.sea.look.water[1], t: this.t + i, turn, wriggle: px < 44 && f.manner !== 'hide' ? 1.1 : 0 });
  }
  /** Where it is dark, only what your lamp reaches has its colours. */
  private gloom(x: number, y: number): number { if (!this.dim) return 0; const [a, b, dir] = this.at, dx = (x - a) * dir, d = Math.hypot(x - a, (y - b) * 1.2) * (dx > 0 ? 0.62 : 1); return this.dim * clamp((d - 46) / 60, 0, 0.85); }
  /** how dark it is here, 0 to 1; and where your lamp is and which way it points */
  private dim = 0; private at: [number, number, number] = [0, 0, 1];
  /** A fish that lives in a hole: only as much of it as has come out. */
  private holed(i: number, f: Swimmer, front: boolean): void {
    const c = this.all[i], px = divePx(c.m), sand = f.burrow, s = swimming(c.sp, px, 0, true), wob = Math.sin(this.t * 1.7 + i * 1.3), flip = f.face < 0;
    if (sand) {
      if (front) { const l = lairArt('sand', this.sea.look.floor); g.drawImage(l, Math.round(f.x - 6), Math.round(f.y - 1)); return; }
      if (s && f.out > 0.04) clipped({ x: f.x - 40, y: f.y - 80, w: 80, h: 81 }, () => { g.save(); g.translate(Math.round(f.x), Math.round(f.y + px * 0.5 - px * 0.86 * f.out)); if (flip) g.scale(-1, 1); g.rotate((c.sp === 'garden-eel' ? 0 : 1.2) + wob * 0.07); g.drawImage(s, -(s.width >> 1), -(s.height >> 1)); g.restore(); });
    } else if (!front) { // out of a cave to the left
      g.save(); g.translate(Math.round(f.x), Math.round(f.y)); if (flip) g.scale(-1, 1); const l = lairArt('cave', ''); g.drawImage(l, 4, -31); if (s && f.out > 0.04) { g.beginPath(); g.rect(-80, -40, 104, 48); g.clip(); g.drawImage(s, Math.round(CAVE - px * 0.8 * f.out + (px / 2 - s.width / 2)), Math.round(-9 - (s.height >> 1) + wob)); } g.restore();
    }
  }
  private me(x: number, y: number, o: { dir: number; vx: number; vy: number; aim?: [number, number]; hold?: boolean; dt: number }): [number, number] {
    const sp = Math.hypot(o.vx, o.vy), amp = Math.min(1, 0.1 + sp / 60), dy = o.aim ? o.aim[1] - y - 4 : 0, dx = o.aim ? Math.max(8, Math.abs(o.aim[0] - x) - 12) : 1, want = sp > 9 ? clamp(-o.vy / Math.max(20, Math.abs(o.vx)), -1, 1) : 0.34; this.pitch += (want - this.pitch) * Math.min(1, o.dt * 7);
    this.beat += o.dt * (0.5 + sp / 32); const a = o.aim ? clamp(Math.atan2(dy, dx), -1.1, 1.1) : 0, at = Math.round(a / 0.3927) * 0.3927, Y = Math.round(y + Math.sin(this.t * 1.5) * 1.2), X = Math.round(x); this.at = [x, y, o.dir];
    g.save(); g.translate(X, Y); if (o.dir < 0) g.scale(-1, 1);
    if (this.sub) g.drawImage(subArt(this.t * (0.5 + sp / 20), at, this.kick), -BODY - 4, -BODY);
    else g.drawImage(diverArt({ tilt: this.pitch, beat: this.beat, amp, aim: o.aim && !o.hold ? at : undefined, kick: this.kick, hold: o.hold }), -BODY, -BODY);
    g.restore();
    if ((this.click2 -= o.dt) < 0) { this.click2 = sp > 50 ? 0.16 : 1.5 + Math.random() * 0.5; for (let i = 0; i < (sp > 50 ? 1 : 4); i++) this.fx.bubble(x + o.dir * 14 + i * 2 - 2, y - 2 - i * 2); }
    return this.sub ? [X + o.dir * (17 + 14 * Math.cos(at)), Y + 11 + Math.sin(at) * 17] : o.hold ? [X + o.dir * 19, Y + 4] : [X + o.dir * (12 + Math.cos(at) * 13), Y + 4 + Math.sin(at) * 19];
  }
  private click2 = 1;
  /** Your lamp, where it is dark: a pool of light round you, and a beam ahead. */
  private lamp(x: number, y: number, dir: number, ang: number): void {
    if (this.dim < 0.1) return; const c = coneArt(132), p = poolArt(30); g.globalCompositeOperation = 'lighter'; g.save(); g.translate(Math.round(x), Math.round(y)); if (dir < 0) g.scale(-1, 1); if (this.sub) g.translate(12, -14);
    g.globalAlpha = 0.16 * this.dim; g.drawImage(p, -30, -30); g.rotate(Math.round(clamp(ang, -0.9, 0.9) * 6) / 6); g.globalAlpha = 0.2 * this.dim; g.drawImage(c, 6, -(c.height >> 1)); g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  private drawSea(dt: number): void {
    const { dive: d, size, fx, t } = this, { w: W, h: H } = view, f = this.phase === 'tagged' ? d.fish[d.got] : d.aim, up = this.phase === 'up' ? Math.min(1, this.pt / RISE) : 0;
    if (up) { d.y = Math.max(-6, d.y - dt * (90 + up * 200)); d.vy = -60; d.vx *= 0.96; }
    // the view leads a little, and takes in what you aim at
    const lo = -size.surf, hi = size.h - size.surf - H, tx = clamp((f ? (d.x + d.mid(f)[0]) / 2 + d.dir * 6 : d.x + d.dir * 22 + d.vx * 0.3) - W / 2, 0, size.w - W), ty = clamp((f ? (d.y + d.mid(f)[1]) / 2 : d.y + d.vy * 0.3) - (H - this.foot + view.top + 40) / 2, lo, hi), k = Math.min(1, dt * 2.6);
    this.cam[0] += (tx - this.cam[0]) * k; this.cam[1] += (ty - this.cam[1]) * k; const cx = Math.round(clamp(this.cam[0], 0, size.w - W)), cy = Math.round(clamp(this.cam[1], lo, hi)), { dir } = d, { time } = this;
    this.dim = this.look.startsWith('deep') ? (time === 'night' ? 1 : clamp((d.y / size.bed - 0.25) * 2.4, 0, 1)) : dark(this.look, time) ? 1 : 0;
    g.save(); g.translate(-cx, -cy - size.surf); const p = shoreBack(this.look, time, size.w, size.h, view.top, t, view.left, this.phase === 'swim' ? d.loud : 0, size.surf, this.more); this.sea = p;
    angler(p, t, { way: 'dive', rod: 1, cast: 9, pull: 0, reel: false, on: true, fight: false }); g.translate(0, size.surf);
    d.fish.forEach((q, i) => { if (q.manner === 'hole') this.holed(i, q, false); });
    const order = d.fish.map((_, i) => i).filter((i) => d.fish[i].manner !== 'hole').sort((a, b) => d.fish[b].px - d.fish[a].px);
    for (const i of order) { const q = d.fish[i], hid = q.manner === 'hide' ? 1 - q.seen : 0, sp = Math.hypot(q.vx, q.vy); this.fishAt(i, q.x, q.y + (q.manner === 'hide' ? 0 : Math.sin(t * 1.4 + i * 2) * 1.2), q.face, sp > 4 && q.manner !== 'hide' ? clamp(q.vy / Math.max(30, Math.abs(q.vx)), -0.5, 0.5) * -Math.sign(q.face || 1) : 0, hid * 0.55, 1 - hid * 0.5); }
    d.fish.forEach((q, i) => { if (q.manner === 'hole') this.holed(i, q, true); if (this.phase === 'swim') this.mood(q); });
    const go2 = f && this.phase !== 'up' ? Math.atan2(d.mid(f)[1] - d.y, Math.abs(d.mid(f)[0] - d.x)) : -this.pitch * 0.5; this.lamp(d.x, d.y, dir, go2);
    const target: [number, number] | undefined = f ? d.mid(f) : undefined, hand = this.me(d.x, d.y, { dir, vx: d.vx, vy: d.vy, aim: this.phase === 'swim' || this.phase === 'tagged' ? target ?? [d.x + d.dir * 40, d.y + 8] : undefined, dt });
    if (d.dart) { const { x0, y0, x1, y1, k: q } = d.dart, x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q; curve(hand, [x, y], 5 * (1 - q), '#f8f4e0'); g.save(); g.translate(Math.round(x), Math.round(y)); if (x1 < x0) g.scale(-1, 1); g.drawImage(tagPix(true), -6, -3); g.restore(); }
    if (this.phase === 'tagged') { const [x, y] = d.mid(d.fish[d.got]), blink = this.pt % 0.5 < 0.25; g.drawImage(tagPix(blink), Math.round(x - 4), Math.round(y - 6)); this.pulse(x, y - 3); }
    fx.step(dt); fx.draw(); g.translate(0, -size.surf); shoreFront(p, t); lamps(p, t);
    g.restore();
    if (this.phase === 'swim') { this.ring(cx, cy); this.arrow(cx, cy); }
  }
  /** Rings of radio from a tag that works. */
  private pulse(x: number, y: number): void { for (let i = 0; i < 3; i++) { const k = (this.pt * 1.1 + i / 3) % 1; g.globalAlpha = (1 - k) * 0.9; g.strokeStyle = '#f8e880'; g.lineWidth = 1; g.beginPath(); g.arc(Math.round(x) + 0.5, Math.round(y) + 0.5, 4 + k * 26, 0, 6.3); g.stroke(); } g.globalAlpha = 1; }
  /** What a fish thinks of you: an eye on you, or about to be gone. */
  private mood(q: Swimmer): void {
    const x = Math.round(q.x - q.face * q.px * 0.3), y = Math.round(q.y - q.px * 0.16 - 14); if (q.state === 'warn' || q.state === 'charge') { const j = Math.floor(this.t * 10) % 2; box({ x: x - 6, y: y - 6 - j, w: 12, h: 14 }, '#f04438', '#ffffff', { round: 1 }); label('!', x, y - 3 - j, '#ffffff', { align: 'center' }); return; }
    if (q.alarm < 0.12 || q.state === 'flee' || q.manner === 'hide' || q.manner === 'hole') return;
    const n = Math.round(clamp(q.alarm, 0, 1) * 12); g.fillStyle = INK; g.fillRect(x - 7, y + 4, 14, 4); g.fillStyle = q.alarm > 0.7 ? '#f04438' : q.alarm > 0.4 ? '#f8b838' : '#58d070'; g.fillRect(x - 6, y + 5, n, 2);
  }
  /** Where the tag would go. Small and green is good. */
  private ring(cx: number, cy: number): void {
    const { dive: d } = this, p = d.dot; if (!p || d.dart) return; const x = Math.round(p[0] - cx), y = Math.round(p[1] - cy), r = Math.round(4 + d.shake * 9), col = d.sure ? (d.shake < 0.45 ? '#68f088' : '#f8e060') : '#ffffff';
    g.lineWidth = 1; for (const [c, o] of [[INK, 1], [col, 0]] as const) { g.strokeStyle = c; g.beginPath(); g.arc(x + 0.5, y + 0.5 + o, r, 0, 6.3); g.stroke(); } g.fillStyle = col; g.fillRect(x, y, 1, 1); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.fillRect(x + a * (r + 2) - (a < 0 ? 1 : 0), y + b * (r + 2) - (b < 0 ? 1 : 0), a ? 2 : 1, b ? 2 : 1);
  }
  /** Nobody in sight: which way the nearest is. */
  private arrow(cx: number, cy: number): void {
    const { dive: d } = this, { w: W, h: H } = view, lo = view.top + 50, hi = H - this.foot - 8, see = (q: Swimmer) => q.x - cx > 4 && q.x - cx < W - 4 && q.y - cy > lo - 6 && q.y - cy < hi + 10; if (d.aim || d.fish.some((q) => see(q) && (q.manner !== 'hide' || q.seen > 0.5) && (q.manner !== 'hole' || q.out > 0.3))) return;
    const q = [...d.fish].filter((x) => !see(x)).sort((a, b) => d.gap(a) - d.gap(b))[0]; if (!q) return; const a = Math.atan2(q.y - d.y, q.x - d.x), x = clamp(d.x - cx + Math.cos(a) * 400, view.left + 12, W - view.right - 12), y = clamp(d.y - cy + Math.sin(a) * (Math.abs(Math.cos(a)) > 0.3 ? 60 : 400), lo + 6, hi - 6), z = Math.floor(this.t * 4) % 2;
    g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(Math.round(a / 0.7854) * 0.7854); g.fillStyle = INK; for (let i = 0; i < 7; i++) g.fillRect(z + 4 - i, -i - 1, 2, i * 2 + 3); g.fillStyle = '#f8e880'; for (let i = 0; i < 6; i++) g.fillRect(z + 3 - i, -i, 1, i * 2 + 1); g.restore();
  }

  /** Behind a big fish: the sea floor rushes by. */
  private drawTow(dt: number): void {
    const { dive: d, size, fx, t } = this, p = this.sea, w = this.tow!, { w: W, h: H } = view, f = d.fish[d.got], x0 = view.left + Math.round(W * 0.15) + 14, kind = BLOCKS[this.look] ?? BLOCKS[this.look.split('-')[0]] ?? BLOCKS.reef;
    // upright you see the sky as well; sideways only the water, with the floor along the bottom
    const cy = clamp(size.surf + size.bed - (H - this.foot - 26), 0, size.h - H), top = size.surf - cy, lo = Math.max(view.top + 60, top + 24), hi = Math.min(H - this.foot - 14, top + size.bed + 8), Y = (y: number) => lo + y * (hi - lo), sky = size.w;
    const tiles = (c: HTMLCanvasElement, y: number, far: number, n = sky, sway2 = false): void => { const s = w.s * far + d.x; for (let i = Math.floor(s / n); i * n < s + W; i++) { const x = Math.round(i * n - s); g.save(); if (i % 2) { g.translate(x + n, y); g.scale(-1, 1); } else g.translate(x, y); g.drawImage(c, 0, 0, n, c.height, 0, 0, n, c.height); if (sway2) { g.translate(0, -p.surf); sway(p.plants.filter((q) => q.x > 0 && q.x + q.w < n), t); } g.restore(); } };
    if (top > 0) { g.drawImage(p.sky, 0, -cy); for (const c of p.clouds) g.drawImage(c.c, Math.round((((c.x + t * c.v - w.s * 0.03) % (sky + 100)) + sky + 100) % (sky + 100) - 90), Math.round(c.y - cy)); tiles(p.far, -cy, 0.08); g.drawImage(p.strip, 0, p.hz - cy); }
    tiles(p.water, top, 0.62, Math.round(sky * openOf(this.look)), true); this.dim = this.look.startsWith('deep') || this.time === 'night' ? 1 : 0;
    if (top > 0) for (let x = 0; x < W; x += 2) { const y = Math.round(top + waveAt(p, x + w.s * 0.62, t)); g.globalAlpha = 0.5; g.fillStyle = p.edge[1]; g.fillRect(x, y + 1, 2, 2); g.globalAlpha = 1; if (y > top) { g.fillStyle = p.edge[2]; g.fillRect(x, top, 2, y - top); } g.fillStyle = p.edge[0]; g.fillRect(x, y, 2, 1); }
    for (let i = 0; i < 16; i++) { const k = ((i * 0.618) % 1) * W * 1.3, x = W + 20 - ((w.s * (1 + (i % 3) * 0.25) + k * 3) % (W + 60)), y = lo + 6 + ((i * 0.377) % 1) * (hi - lo); g.globalAlpha = 0.22 + (i % 3) * 0.1; g.fillStyle = '#ffffff'; g.fillRect(Math.round(x), Math.round(y), 7 + (i % 3) * 5, 1); } g.globalAlpha = 1; // water rushing past
    const show = this.phase === 'tagged' ? Math.min(1, this.pt / 0.5) : 0, ahead = Math.round(48 + f.px * 0.5 - show * Math.max(0, x0 + 48 + f.px * 0.5 - W * 0.56)), fy = Y(w.path(w.s + ahead)) + Math.sin(t * 3) * 2, slope = clamp((w.path(w.s + ahead + 26) - w.path(w.s + ahead - 26)) * (hi - lo) / 100, -0.28, 0.28);
    for (let i = 0; i < 12; i++) { const q = (i * 11 - (w.s % 11)) + 4; if (q < ahead - f.px * 0.35) { const y = Y(w.path(w.s + q)); g.globalAlpha = 0.85; g.fillStyle = '#e8fcff'; const z = i % 3 ? 2 : 3; g.fillRect(Math.round(x0 + q), Math.round(y + Math.sin(i * 2.4 + t * 3) * 4), z, z); g.globalAlpha = 0.45; g.fillRect(Math.round(x0 + q + 4), Math.round(y + Math.cos(i * 1.7) * 7), 1, 1); } } g.globalAlpha = 1;
    this.at = [x0, Y(w.y), 1]; this.fishAt(d.got, x0 + ahead, fy, -1, slope);
    const mine = Y(w.y), hurt = w.hurt < 0.7 && Math.floor(t * 20) % 2, tag: [number, number] = [x0 + ahead + f.px * 0.04, fy - f.px * 0.05];
    for (const h of w.hurdles) { const x = Math.round(x0 + h.at - w.s); if (x < -70 || x > W + 70) continue; this.block(kind[h.top ? 1 : 0], x, h, lo, hi, top); }
    this.lamp(x0, mine, 1, slope * 0.6);
    if (!hurt) { const hand = this.me(x0, mine, { dir: 1, vx: 46, vy: w.vy * 60, aim: this.sub ? tag : undefined, hold: !this.sub, dt }); curve(hand, tag, 3 + Math.sin(t * 9), '#f8f4e0'); }
    g.drawImage(tagPix(t % (0.7 - w.signal * 0.5) < 0.12), Math.round(tag[0]) - 4, Math.round(tag[1]) - 4); if (this.phase === 'tagged') this.pulse(tag[0], tag[1]);
    if (w.wake && this.phase === 'tow' && Math.random() < dt * 14) fx.bubble(x0 + 20, mine - 3); fx.surf = top; fx.drift(-w.v * dt); fx.step(dt); fx.draw();
  }
  private block(kind: Block, x: number, h: { a: number; b: number; w: number; top: boolean; seed: number }, lo: number, hi: number, surf: number): void {
    const w = Math.round(h.w), sea = this.sea.look.water[1]; if (kind === 'jelly') { const y0 = h.top ? lo - 20 : lo + h.a * (hi - lo), H = Math.round((h.top ? lo + h.b * (hi - lo) - y0 : view.h - y0) / 6) * 6, c = jellyArt(w, H, h.seed, Math.floor(this.t * 6)); g.drawImage(c, Math.round(x - c.width / 2), y0 + Math.round(Math.sin(this.t * 1.6 + h.seed) * 2)); return; }
    if (h.top) { const y0 = Math.max(surf, -20), H = Math.round((lo + h.b * (hi - lo) - y0) / 6) * 6, c = blockArt(kind, w * 2, H, h.seed, sea); g.drawImage(c, Math.round(x - c.width / 2), y0); }
    else { const H = Math.round((hi + 14 - (lo + h.a * (hi - lo))) / 6) * 6, c = blockArt(kind, w * 2, H, h.seed, sea); g.drawImage(c, Math.round(x - c.width / 2), hi + 14 - c.height + 3); }
  }

  // ---- the frame around it ----
  private meter(r: Rect, name: string, v: number, col: string, low = 0.25): void { const bad = v < low && Math.floor(this.t * 5) % 2; tiny(name, r.x, r.y + 1, '#ffffff', { shadow: INK }); const x = r.x + width(name, TINY) + 4, w = r.x + r.w - x; box({ x, y: r.y - 1, w, h: 9 }, '#28304c', INK, { round: 1 }); const n = Math.round((w - 4) * clamp(v, 0, 1)); g.fillStyle = bad ? '#ffffff' : v < low ? '#f04438' : col; g.fillRect(x + 2, r.y + 1, n, 5); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x + 2, r.y + 1, n, 2); }
  private hud(): void {
    const v = view, { dive: d, phase } = this, y0 = v.top + 26, L = v.left + 6, R = v.w - v.right - 6, tow = this.tow, ride = !!tow, half = Math.min(170, Math.floor((R - L - 6) / 2));
    if (this.from && (phase === 'swim' || phase === 'tow')) { const { x, y } = this.from, n = Math.hypot(...this.stick), k = Math.min(1, n) / (n || 1), loud = n > 0.55 && !ride; g.globalAlpha = 0.3; g.strokeStyle = '#ffffff'; g.lineWidth = 1; for (const r of ride ? [PULL * 0.6] : [PULL * 0.52, PULL]) { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.stroke(); } g.globalAlpha = 0.6; g.fillStyle = loud ? '#f86048' : '#ffffff'; g.beginPath(); g.arc(ride ? x : x + this.stick[0] * k * PULL, y + this.stick[1] * k * PULL * (ride ? 0.6 : 1), 9, 0, 6.3); g.fill(); g.globalAlpha = 1; }
    g.globalAlpha = 0.45; g.fillStyle = '#142444'; g.fillRect(0, v.top + 22, v.w, 14); g.globalAlpha = 1;
    if (ride) { this.meter({ x: L, y: y0, w: half, h: 9 }, 'GRIP', tow.grip, '#58d070', 0.4); this.meter({ x: R - half, y: y0, w: half, h: 9 }, 'TAG', tow.signal, tow.wake ? '#f8d848' : '#b89838', 0); }
    else { this.meter({ x: L, y: y0, w: half, h: 9 }, 'AIR', d.air, '#58c0f0'); const n = R - TAGS * 13; tiny('TAGS', n - width('TAGS', TINY) - 4, y0 + 1, '#ffffff', { shadow: INK }); for (let i = 0; i < TAGS; i++) { g.globalAlpha = i < d.tags ? 1 : 0.22; g.drawImage(tagPix(false), n + i * 13, y0 - 1); } g.globalAlpha = 1; }
    // what is in front of you, and what to do
    const fy = v.h - this.foot + 2, bw = v.land ? 84 : 62, pr: Rect = { x: v.left + 4, y: fy, w: Math.min(R - L - bw - 2, 300), h: 42 }, f = phase === 'swim' ? d.aim : null, fresh = this.pt < 2.6, c = f && this.all[d.fish.indexOf(f)];
    panel(pr, '#3c88b4'); const near = phase === 'swim' && d.fish.some((q) => q.state === 'warn' || q.state === 'charge');
    if (c && f && (!fresh || this.hint) && !near) { const s = DEX[c.sp], lv = known(this.a, c.sp, records[c.sp]), q = lv > 1 ? wrap(HOW[f.manner], pr.w - 14, TINY) : []; const size = sizeText(c.m), fresh1 = !records[c.sp]?.caught; label(lv ? s.name : '???', pr.x + 7, pr.y + 6, INK); q.slice(0, 2).forEach((l, i) => tiny(l, pr.x + 7, pr.y + 29 - (q.length > 1 ? 1 : 0) + i * 7 - (q.length > 1 ? 1 : 0), DIM));
      tiny(size, pr.x + 7, pr.y + 18, '#2c6c98'); if (fresh1) { const x = pr.x + 11 + width(size, TINY); box({ x, y: pr.y + 16, w: 21, h: 9 }, '#f8d048', INK, { round: 1 }); tiny('NEW', x + 5, pr.y + 18, INK); } }
    else wrap(phase === 'swim' && !fresh && !near ? this.idle() : this.msg, pr.w - 14).slice(0, 3).forEach((l, i) => label(l, pr.x + 7, pr.y + 6 + i * 11, INK));
    const br: Rect = { x: R - bw + 2, y: fy, w: bw, h: 42 }, ok = phase === 'swim' && !!d.aim && !d.dart;
    if (phase === 'swim') { const sure = d.sure && d.shake < 0.45, press = button('tag', br, 'TAG', { col: sure ? (Math.floor(this.t * 8) % 2 ? '#48b868' : '#38a058') : ok ? '#d8703c' : '#687890', off: !ok, sub: alone(this.a) && ok ? 'IN REACH' : ok ? (sure ? 'NOW!' : d.shake > 0.45 ? 'HOLD STILL' : 'WAIT') : 'GET CLOSER' }); if (press || (actionKey() && ok)) this.shoot(); }
    else { box(br, ride && phase === 'tow' ? (tow!.wake ? '#38a058' : '#c87838') : '#687890', INK, { hi: 'rgba(255,255,255,0.3)', lo: 'rgba(0,0,0,0.22)' }); const q = phase === 'tow' ? (tow!.wake ? ['GOOD!', 'STAY THERE'] : tow!.path(tow!.s) < tow!.y ? ['UP!', 'FOLLOW IT'] : ['DOWN!', 'FOLLOW IT']) : phase === 'tagged' ? ['TAGGED!', ''] : ['...', '']; label(q[0], br.x + bw / 2, br.y + (q[1] ? 13 : 17), '#ffffff', { align: 'center', shadow: 'rgba(20,24,48,0.5)' }); if (q[1]) tiny(q[1], br.x + bw / 2, br.y + 25, '#ffffff', { align: 'center' }); }
    if (header(this.place.name, '#2c6c98', phase === 'swim')) this.leave('You came back up for some fresh air.', 'splash');
    const tap = phase === 'swim' ? loose() : null; if (tap && d.dot) { const [x, y] = d.dot, q = d.aim!; if (Math.hypot(tap.x + this.cam[0] - x, tap.y + this.cam[1] - y) < 26 + q.px * 0.4) this.shoot(); } // or tap the fish itself
  }
  /** the first words are only a hint, and make way for a fish in front of you */
  private hint = true;
  private idle(): string { const { dive: d } = this; return d.loud > 0.45 ? 'Easy! They hear you from far away.' : d.fish.some((q) => q.manner === 'hide' && q.seen < 0.5) && d.fish.length === 1 ? 'Look closely: something hides on the floor.' : d.loud > HUSH ? 'Now let it drift. Quiet hands, quiet fins.' : 'Swim to a fish. The arrow shows the way.'; }
  /** For the smoke test and pictures. */
  get state(): { x: number; y: number; cam: [number, number] } { return { x: this.dive.x, y: this.dive.y, cam: this.cam }; }
}
/** Down you go, if there is anybody to meet. */
export function diveIn(a: Angler): Scene | null { const s = school(a, new Rng(Math.floor(Math.random() * 2 ** 31)), 'dive'); return s.length ? new DiveScene(a, s) : null; }
