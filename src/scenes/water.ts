// At the water: cast, wait for a bite, strike, and play the fish in.
import { CAST_MINUTES, Fight, advice, bestBait, cast, clockText, here, isOpen, keen, land as landFish, odds, power, rarity, timeAt, waitFor, waysOf, type Angler, type Caught } from '../battle/fishing.ts';
import { Rng } from '../battle/rng.ts';
import { sfx } from '../audio.ts';
import type { Species } from '../data/species.ts';
import { SPOTS, SPOT_BY, TACKLE, TACKLE_BY, TIMES, TIME_INFO, type Spot } from '../data/tackle.ts';
import { curve, diver, rod, shore, tackleIcon, tint } from '../gfx/shore.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { fish, icon, silhouette } from '../gfx/sprites.ts';
import { DIM, INK, box, button, clipped, dropTouch, g, header, hot, label, mute, outline, panel, pressed, pressing, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { loadAngler, records, saveAngler } from '../save.ts';
import { FishHereScene, MyFishScene, RivalScene, SpotsScene } from './angler.ts';
import { go, type Scene } from './app.ts';
import { CatchScene } from './catch.ts';
import { Scroll, pageBg } from './widgets.ts';

/** Three ways to fish share the same rules but not the same words. */
interface Words { cast: string; wait: string; bite: string; tap: string; hold: string; stop: string; early: string; late: string; snap: string; slack: string; bar: string }
const WORDS: Record<'rod' | 'net' | 'dive', Words> = {
  rod: { cast: 'Cast', wait: 'Wait for the float to go under...', bite: 'Fish on!', tap: 'STRIKE!', hold: 'HOLD TO REEL IN', stop: 'IT RUNS! LET GO!', early: 'Too soon! That was only a nibble.', late: 'Too slow! It spat out the hook.', snap: 'The line snapped! Let go when it runs.', slack: 'The line went slack and it shook the hook.', bar: 'LINE' },
  net: { cast: 'Dip the net', wait: 'Wading in quietly...', bite: 'There is one!', tap: 'NOW!', hold: 'HOLD TO CREEP UP', stop: 'IT LOOKS UP! STOP!', early: 'Too soon! You scared it away.', late: 'Too slow! It darted off.', snap: 'It saw you coming and fled. Stop when it looks up.', slack: 'It wandered off.', bar: 'ALARM' },
  dive: { cast: 'Dive in', wait: 'Swimming along...', bite: 'Something is here!', tap: 'SAY HELLO!', hold: 'HOLD TO SWIM CLOSER', stop: 'IT IS NERVOUS! STOP!', early: 'Too soon! It turned away.', late: 'Too slow! It swam off.', snap: 'You scared it away. Stop when it gets nervous.', slack: 'It lost interest and swam off.', bar: 'FEAR' },
};
type Phase = 'idle' | 'wait' | 'bite' | 'fight';

export class WaterScene implements Scene {
  music = 'calm';
  private t = 0;
  private a: Angler = loadAngler();
  private spot: Spot = SPOT_BY[this.a.spot];
  private rng = new Rng(Math.floor(Math.random() * 2 ** 31));
  phase: Phase = 'idle';
  /** time in this phase, and how long the wait will be */
  private pt = 0;
  private wait = 0;
  /** time since the cast */
  private ct = 0;
  private nibbles: number[] = [];
  private nib = 0;
  private s: Species | null = null;
  private c: Caught | null = null;
  private fight: Fight | null = null;
  private msg = '';
  private tip = '';
  private page: '' | 'tackle' | 'time' = '';
  private sc = new Scroll();
  private click = 0;
  private wasRunning = false;
  constructor(msg = '') { const all = here(this.spot.id); this.msg = msg || `${this.spot.about}. ${all.filter((f) => records[f.id]?.caught).length} of ${all.length} kinds caught here.`; for (const f of all) icon(f.id); }
  get menu(): boolean { return this.phase === 'idle'; }
  private get way(): 'rod' | 'net' | 'dive' { return this.a.bait === 'net' || this.a.bait === 'dive' ? this.a.bait : 'rod'; }

  private throw(): void {
    const { a, rng } = this, time = timeAt(a.clock);
    do this.s = cast(a.spot, a.bait, time, rng); while (!this.s && !a.team.length && odds(a.spot, a.bait, time).fish.length); // the very first fish always bites
    this.c = this.s && landFish(this.s, this.spot, rng);
    if (this.s) for (let f = 0; f < 8; f += 1) fish(this.s.id, 'side', f / 8);
    this.phase = 'wait'; this.pt = this.ct = 0; this.nib = 0;
    this.wait = this.s ? 1.6 + rng.next() * 2.6 : 3.4;
    this.nibbles = this.way === 'rod' && this.s ? Array.from({ length: rng.int(0, 2) }, () => 0.7 + rng.next() * (this.wait - 1.3)) : [];
    const all = here(a.spot), f = rng.pick(all.filter((x) => !records[x.id]?.caught).concat(rng.pick(all)));
    this.tip = `${f.name}: ${f.hook.tip}`;
    this.msg = WORDS[this.way].wait;
    sfx('slash'); setTimeout(() => sfx('splash'), 260);
  }
  private lose(msg: string, snd = 'down'): void { this.phase = 'idle'; this.a.clock += CAST_MINUTES; saveAngler(this.a); this.msg = msg; this.fight = null; sfx(snd); }
  private step(dt: number, water: Rect): void {
    this.pt += dt; this.ct += dt; this.nib = Math.max(0, this.nib - dt);
    const w = WORDS[this.way], tap = pressed(water);
    if (this.phase === 'wait') {
      if (this.nibbles.some((n) => n > this.pt - dt && n <= this.pt)) { this.nib = 0.4; sfx('bubble'); }
      if (tap && this.nib > 0) { this.lose(w.early); return; }
      if (this.pt > this.wait && (!this.s || fish(this.s.id, 'side', 0) || this.pt > this.wait + 4)) {
        if (!this.s) { this.lose(advice(this.a), 'shrink'); return; }
        this.phase = 'bite'; this.pt = 0; this.msg = w.bite; sfx('bite');
      }
    } else if (this.phase === 'bite') {
      if (tap) { this.phase = 'fight'; this.pt = 0; this.fight = new Fight(power(this.s!, this.c!), this.rng); this.msg = `${w.bite} ${this.way === 'rod' ? 'Hold to reel, let go when it runs.' : 'Hold to get closer, stop when it notices.'}`; sfx('splash'); }
      else if (this.pt > 1.5 - rarity(this.s!) * 0.12) this.lose(w.late);
    } else if (this.phase === 'fight') {
      const f = this.fight!, on = pressing(), r = f.step(dt, on);
      if (on && (this.click += dt) > 0.07) { this.click = 0; sfx('type'); }
      if (f.running !== this.wasRunning) { this.wasRunning = f.running; if (f.running) sfx('splash'); }
      if (r === 'in') { const { a, c } = this; a.clock += CAST_MINUTES; saveAngler(a); dropTouch(); this.fight = null; this.phase = 'idle'; sfx('level'); go(new CatchScene(a, c!)); }
      else if (r !== 'on') { dropTouch(); this.lose(r === 'snap' ? w.snap : w.slack, r === 'snap' ? 'weak' : 'down'); }
    }
  }

  frame(dt: number): void {
    this.t += dt;
    const v = view, land = v.land, { a, spot } = this, time = timeAt(a.clock), w = WORDS[this.way], over = this.page !== '';
    const side = land ? Math.round(Math.max(150, Math.min(200, v.w * 0.38)) + v.right) : 0, spare = land ? 0 : Math.max(0, v.h - v.top - v.bottom - 390), grow = Math.min(30, Math.round(spare * 0.3));
    const msgH = 47, ctl = land ? 0 : 50 + grow, tabs = 28, W = v.w - side, H = v.h - msgH - (land ? Math.min(v.bottom, 6) : ctl + tabs + Math.max(v.bottom, 4)), top = v.top + 22, left = land ? v.left : 0;
    this.step(dt, { x: 0, y: top, w: v.w, h: v.h - top });
    if (over) mute(true);
    this.draw(W, H, top, left);
    g.fillStyle = '#28405c'; g.fillRect(0, H, v.w, v.h - H); if (side) g.fillRect(W, 0, side, v.h);

    // the message box doubles as a place to learn while you wait
    const mr: Rect = { x: left + 4, y: H + 2, w: W - left - 8, h: msgH - 4 }, tip = this.phase === 'wait' && this.pt > 0.5;
    panel(mr, TIME_INFO[time].col);
    if (tip) tiny(this.msg.toUpperCase(), mr.x + 8, mr.y + 6, '#2c6c98');
    const lines = tip ? wrap(this.tip, mr.w - 14, TINY) : wrap(this.msg, mr.w - 16);
    if (tip) lines.slice(0, 4).forEach((q, i) => tiny(q, mr.x + 8, mr.y + 14 + i * 7, INK)); else lines.slice(0, 3).forEach((q, i) => label(q, mr.x + 8, mr.y + 7 + i * 11, INK));

    // controls
    const cr: Rect = land ? { x: W + 3, y: top + 4, w: side - v.right - 6, h: v.h - top - 8 - Math.min(v.bottom, 8) } : { x: 4, y: H + msgH, w: v.w - 8, h: ctl }, idle = this.phase === 'idle';
    const bw = land ? cr.w : Math.round(cr.w * 0.4), bh = land ? 34 : cr.h, cx = land ? cr.x : cr.x + bw + 4, cy = land ? cr.y + 38 : cr.y, cw = land ? cr.w : cr.w - bw - 4, ch = land ? cr.h - 38 - 2 * 25 : cr.h;
    const tk = TACKLE_BY[a.bait], tb: Rect = { x: cr.x, y: cr.y, w: bw, h: bh };
    if (button('tackle', tb, '', { col: '#48688c', off: !idle })) { this.page = 'tackle'; this.sc.y = 0; }
    const tall = bh > 44;
    if (tall) { tackleIcon(a.bait, tb.x + bw / 2 - 6, tb.y + 7); wrap(tk.name, bw - 8).slice(0, 2).forEach((q, i) => label(q, tb.x + bw / 2, tb.y + 24 + i * 9, '#ffffff', { align: 'center' })); if (bh > 58) tiny('TAP TO CHANGE', tb.x + bw / 2, tb.y + bh - 11, 'rgba(255,255,255,0.7)', { align: 'center' }); }
    else { tackleIcon(a.bait, tb.x + 7, tb.y + bh / 2 - 7); label(tk.name, tb.x + 26, tb.y + bh / 2 - 8, '#ffffff'); tiny('TAP TO CHANGE', tb.x + 26, tb.y + bh / 2 + 4, 'rgba(255,255,255,0.7)'); }
    const cb: Rect = { x: cx, y: cy, w: cw, h: ch };
    if (idle) { if (button('cast', cb, w.cast, { col: '#d8703c' })) this.throw(); }
    else {
      const f = this.fight, warn = !!f && (f.running || f.tension > 0.78), [txt, col] = this.phase === 'wait' ? ['...', '#50647c'] : this.phase === 'bite' ? [w.tap, '#e03c30'] : [warn ? w.stop : w.hold, warn ? '#c83838' : '#48a068'];
      if (this.phase === 'bite' || this.phase === 'fight') hot('act', cb);
      box(cb, col, this.phase === 'bite' && Math.floor(this.t * 12) % 2 ? '#ffffff' : INK, { hi: 'rgba(255,255,255,0.35)', lo: f && pressing() ? undefined : 'rgba(0,0,0,0.25)' });
      label(txt, cb.x + cb.w / 2, cb.y + cb.h / 2 - 4 + (f && pressing() ? 1 : 0), '#ffffff', { align: 'center', shadow: 'rgba(20,24,48,0.5)' });
    }
    const all = here(spot.id), done = !!a.beat[spot.id], row: [string, string, string, () => void][] = [
      ['here', `FISH ${all.filter((f) => records[f.id]?.caught).length}/${all.length}`, '#8868b0', () => go(new FishHereScene(spot))],
      ['mine', `TEAM ${a.team.length}`, '#48a068', () => go(new MyFishScene(() => go(new WaterScene())))],
      ['rival', 'RIVAL', done ? '#7890a4' : '#c8443c', () => go(new RivalScene(spot))],
      ['time', 'REST', '#5878c0', () => { this.page = 'time'; }],
    ];
    const n = land ? 2 : 4, rw = (cr.w - (n - 1) * 3) / n, ry = land ? cr.y + cr.h - 47 : cr.y + cr.h + 3;
    row.forEach(([id, name, col, f], i) => { if (button(id, { x: Math.round(cr.x + (i % n) * (rw + 3)), y: ry + Math.floor(i / n) * 25, w: Math.floor(rw), h: 22 }, name, { tiny: true, col: idle ? col : '#58687c', off: !idle })) f(); });

    const back = header(spot.name, '#2c6c98');
    const clock = `${TIME_INFO[time].name.toUpperCase()} ${clockText(a.clock)}`, kw = width(clock, TINY) + 10;
    box({ x: v.w - v.right - kw - 4, y: v.top + 4, w: kw, h: 14 }, TIME_INFO[time].col, INK); tiny(clock, v.w - v.right - kw + 1, v.top + 9, '#ffffff');
    if (over) { mute(false); this.popup(); } else if (back) { if (idle) go(new SpotsScene()); else this.lose('You reeled in and tried again later.', 'shrink'); }
  }

  /** The water, whatever swims in it, and the line. */
  private draw(W: number, H: number, top: number, left: number): void {
    const { t, a, spot, way } = this, time = timeAt(a.clock), all = here(spot.id), { surf, hand } = shore(spot, time, W, H, top, t, left), deep = H - surf;
    const shadow = (id: string, x: number, y: number, big: boolean, right: boolean, al: number, ph = t) => {
      const c = big ? fish(id, 'side', ph) : icon(id);
      if (!c) return;
      const q = silhouette(c, spot.water === 'DEEP' ? '#04060f' : '#102848');
      g.globalAlpha = al; g.save(); g.translate(Math.round(x), Math.round(y)); if (right) g.scale(-1, 1); g.drawImage(q, -(c.width >> 1), -(c.height >> 1)); g.restore(); g.globalAlpha = 1;
    };
    clipped({ x: 0, y: surf + 2, w: W, h: deep - 2 }, () => {
      for (let i = 0; i < 4; i++) { // locals passing by
        const f = all[(i * 5 + Math.floor((t * 0.03 + i * 0.27) % 97)) % all.length], k = (t * (0.028 + i * 0.006) + i * 0.27) % 1, right = i % 2 === 0;
        shadow(f.id, right ? k * (W + 60) - 30 : W + 30 - k * (W + 60), surf + deep * (0.3 + i * 0.17) + Math.sin(t + i * 2) * 3, false, right, 0.3);
      }
    });
    const on = this.phase !== 'idle', f = this.fight, pull = f ? 0.25 + f.tension * 0.75 : this.phase === 'bite' ? 0.35 : 0, sink = Math.min(1, this.ct / 1.1);
    const home: [number, number] = [Math.min(W - 40, Math.max(hand[0] + 62, W * 0.6)), surf + deep * 0.5];
    const s = this.s, big = !!s && (rarity(s) >= 3 || s.m > 1.4);
    let tip: [number, number] | null = null;
    if (way === 'rod') tip = rod(hand, pull);
    // the fish on its way in, or fighting
    let at: [number, number] = [home[0], home[1]], mouth: [number, number] | null = null;
    if (f && s) {
      at = [hand[0] + 52 + (W - 50 - hand[0] - 52) * f.line + Math.sin(t * 3) * 3, surf + 16 + (deep * 0.62 - 16) * f.line + Math.sin(t * 7) * (f.running ? 4 : 1.5)];
      shadow(s.id, at[0], at[1], big, f.running, 0.92, t * (f.running ? 3 : 1.6));
      mouth = [at[0] + (f.running ? 1 : -1) * (big ? 40 : 13), at[1]];
      if (f.running) for (let i = 0; i < 7; i++) { const k = (t * 1.8 + i / 7) % 1; g.fillStyle = `rgba(255,255,255,${0.8 * (1 - k)})`; g.fillRect(Math.round(at[0] - 10 + i * 5 - k * 22), Math.round(surf + 3 - Math.sin(k * 3.1) * 14), 2, 2); }
    } else if (s && (this.phase === 'bite' || (this.phase === 'wait' && this.pt > this.wait - 1.3))) {
      const k = this.phase === 'bite' ? 1 : Math.max(0, 1 - (this.wait - this.pt) / 1.3), gap = big ? 46 : 18;
      at = [home[0] + gap + (1 - k) * 90, home[1]];
      shadow(s.id, at[0], at[1], big, false, 0.35 + 0.5 * k, t);
    }
    if (way === 'rod' && tip) {
      if (!on) curve(tip, [tip[0] + 1, tip[1] + 14], 0, 'rgba(255,255,255,0.7)');
      else if (f && mouth) curve(tip, mouth, 0, f.tension > 0.78 && Math.floor(t * 14) % 2 ? '#ff6050' : '#ffffff');
      else {
        const k = Math.min(1, this.ct / 0.35), x = tip[0] + (home[0] - tip[0]) * k, under = this.phase === 'bite', y = this.phase === 'wait' && k < 1 ? tip[1] + (surf - tip[1]) * k - Math.sin(k * 3.1) * 24 : surf;
        const dip = under ? 7 + Math.sin(t * 30) : this.nib > 0 ? 3 : Math.sin(t * 2) * 0.8, hy = surf + (home[1] - surf) * (k < 1 ? 0 : sink);
        curve(tip, [x, y], 9 * k, 'rgba(255,255,255,0.75)');
        if (k >= 1) { curve([home[0], surf], [home[0], hy], 0, 'rgba(255,255,255,0.5)'); tackleIcon(a.bait, home[0] - 7, hy - 4); }
        g.fillStyle = INK; g.fillRect(Math.round(x) - 3, Math.round(y + dip) - 5, 6, 8); g.fillStyle = '#f04838'; g.fillRect(Math.round(x) - 2, Math.round(y + dip) - 4, 4, 3); g.fillStyle = '#ffffff'; g.fillRect(Math.round(x) - 2, Math.round(y + dip) - 1, 4, 3);
        if (this.nib > 0 || under) for (let i = 1; i < 3; i++) { g.fillStyle = 'rgba(255,255,255,0.6)'; const r = i * 5 + ((t * 20) % 5); g.fillRect(Math.round(x - r), surf + 1, 3, 1); g.fillRect(Math.round(x + r - 3), surf + 1, 3, 1); }
      }
    }
    if (way === 'net') {
      const k = f ? 1 - f.line : 0, x = on ? hand[0] + 34 : hand[0] + 22, y = on ? surf + 8 + k * 6 : hand[1] - 12;
      curve([hand[0], hand[1]], [x, y], on ? -4 : 0, '#8c6844', 2);
      for (let i = 0; i < 20; i++) { const an = (i / 20) * 6.283; g.fillStyle = '#d8dce8'; g.fillRect(Math.round(x + 9 + Math.cos(an) * 9), Math.round(y + Math.sin(an) * 4), 2, 1); }
      for (let j = 1; j < 11; j++) { const ww = Math.round(9 * Math.sqrt(1 - (j / 11) ** 2)); g.fillStyle = j % 2 ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.2)'; for (let i = -ww; i <= ww; i += 2) g.fillRect(Math.round(x + 10 + i + (j % 2)), Math.round(y + j), 1, 1); }
    }
    if (way === 'dive' && on) {
      const k = f ? 1 : sink, x = hand[0] - 10 + k * 14, y = surf + 6 + (deep * 0.4) * k + Math.sin(t * 2) * 2;
      diver(x, y);
      for (let i = 0; i < 4; i++) { const q = (t * 0.7 + i / 4) % 1; g.fillStyle = `rgba(255,255,255,${0.7 * (1 - q)})`; g.fillRect(Math.round(x + 22 + Math.sin(i * 3 + t) * 3), Math.round(y - 2 - q * (y - surf)), 2, 2); }
    }
    tint(time, W, H);
    if (this.phase === 'bite') { const y = way === 'rod' ? surf - 26 : home[1] - 34, x = Math.round(home[0]); box({ x: x - 7, y, w: 14, h: 17 }, '#f8f8e8'); label('!', x, y + 5, '#e03020', { align: 'center' }); }
    if (f) {
      const bw = Math.min(W - left - 16, 190), x = Math.round(left + (W - left - bw) / 2), y = top + 5, bar = (yy: number, name: string, k: number, col: string, back = '#5a6478') => { tiny(name, x + 6, yy + 1, INK); g.fillStyle = INK; g.fillRect(x + 32, yy, bw - 38, 7); g.fillStyle = back; g.fillRect(x + 33, yy + 1, bw - 40, 5); g.fillStyle = col; g.fillRect(x + 33, yy + 1, Math.round((bw - 40) * Math.max(0, Math.min(1, k))), 5); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 33, yy + 1, Math.round((bw - 40) * Math.max(0, Math.min(1, k))), 1); };
      box({ x, y, w: bw, h: 26 }, '#f8f8e8', INK);
      bar(y + 4, WORDS[way].bar, f.tension, f.tension > 0.78 ? '#e84838' : f.tension > 0.5 ? '#f0b830' : '#58c070');
      g.fillStyle = '#e84838'; g.fillRect(x + 33 + Math.round((bw - 40) * 0.78), y + 4, 1, 7);
      bar(y + 14, way === 'rod' ? 'REEL' : 'CLOSE', 1 - f.line, '#4890d8');
    }
  }

  /** Choosing tackle, or resting until another time of day. */
  private popup(): void {
    const v = view, { a, spot } = this, time = timeAt(a.clock);
    if (this.page === 'time') {
      g.fillStyle = 'rgba(16,24,56,0.6)'; g.fillRect(0, 0, v.w, v.h);
      const W = 188, r: Rect = { x: Math.round(v.w / 2 - W / 2), y: Math.round(v.h / 2 - 62), w: W, h: 124 };
      panel(r, TIME_INFO[time].col);
      label('Rest until...', v.w / 2, r.y + 9, INK, { align: 'center' });
      tiny('MOST FISH FEED AT CERTAIN TIMES', v.w / 2, r.y + 21, DIM, { align: 'center' });
      TIMES.forEach((q, i) => {
        const n = here(spot.id).filter((f) => waysOf(f).time.includes(q)).length;
        if (button(`until-${q}`, { x: r.x + 8 + (i % 2) * 87, y: r.y + 31 + (i >> 1) * 33, w: 84, h: 30 }, TIME_INFO[q].name, { col: q === time ? '#98a4b0' : TIME_INFO[q].col, off: q === time, sub: q === time ? 'NOW' : `${n} KINDS FEED` })) { a.clock = waitFor(a.clock, q); saveAngler(a); this.page = ''; this.msg = `You rested until ${q}. ${n} kinds of fish feed here now.`; sfx('heal'); }
      });
      if (button('close', { x: r.x + 8, y: r.y + 99, w: W - 17, h: 18 }, 'STAY HERE', { tiny: true, col: '#687890' })) this.page = '';
      return;
    }
    pageBg(this.t);
    if (header('Your tackle')) { this.page = ''; return; }
    const w = Math.min(v.w - v.left - v.right - 8, 320), r: Rect = { x: Math.round(v.left + (v.w - v.left - v.right - w) / 2), y: v.top + 26, w, h: v.h - v.top - 30 - v.bottom }, all = here(spot.id), best = bestBait(a);
    let H = 0;
    clipped(r, () => {
      const y0 = r.y - Math.round(this.sc.y);
      let y = y0;
      for (const k of [...TACKLE].sort((p, q) => +a.tackle.includes(q.id) - +a.tackle.includes(p.id))) {
        const own = a.tackle.includes(k.id), lines = wrap(k.about, w - 40, TINY), h = 27 + lines.length * 7, q: Rect = { x: r.x, y, w: w - 5, h }, b = own ? hot(`bait-${k.id}`, q, r) : null, eat = all.filter((f) => waysOf(f).bait.includes(k.id)), now = eat.filter((f) => keen(f, k.id, time) >= 0.6).length;
        box(q, !own ? '#a8b4bc' : k.id === a.bait ? '#bce4f0' : b!.held ? '#dce8ec' : '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.16)' });
        if (!own) g.globalAlpha = 0.5; tackleIcon(k.id, q.x + 8, y + h / 2 - 7); g.globalAlpha = 1;
        label(k.name, q.x + 29, y + 5, INK);
        if (own && k.id === best) { const bx = q.x + 34 + width(k.name); box({ x: bx, y: y + 4, w: 41, h: 9 }, '#d8703c', INK, { round: 1 }); tiny('BEST NOW', bx + 21, y + 6, '#ffffff', { align: 'center' }); }
        lines.forEach((s, i) => tiny(s, q.x + 29, y + 16 + i * 7, DIM));
        const from = SPOTS.find((s) => s.gift.includes(k.id));
        tiny(own ? (eat.length ? `${eat.length} KINDS HERE TAKE IT, ${now} FEEDING NOW` : 'NOTHING HERE TAKES IT') : `BEAT ${(from?.rival ?? '').toUpperCase()}${from && isOpen(a, from.id) ? ` AT ${from.name.toUpperCase()}` : ''} TO GET IT`, q.x + 29, y + h - 9, own && now ? '#2c7c58' : '#a05038');
        if (b?.focus) outline(q);
        if (b?.hit) { a.bait = k.id; saveAngler(a); this.page = ''; this.msg = `${k.name}. ${k.about}`; }
        y += h + 3;
      }
      H = y - y0;
    });
    this.sc.run(r, H);
  }
}
