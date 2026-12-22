// At the water: cast, wait for a bite or work the lure, strike, and play the fish in.
import { CAST_MINUTES, Fight, advice, bestBait, cast, clockText, fits, here, isOpen, keen, land as landFish, odds, power, rarity, sizeOf, timeAt, waitFor, waysOf, type Angler, type Caught } from '../battle/fishing.ts';
import { Work } from '../battle/lure.ts';
import { Rng } from '../battle/rng.ts';
import { sfx } from '../audio.ts';
import type { Species } from '../data/species.ts';
import { SIZES, SPOTS, SPOT_BY, TACKLE, TACKLE_BY, TIMES, TIME_INFO, type Size, type Spot } from '../data/tackle.ts';
import { LANDING } from '../data/world.ts';
import { CAST, angler, bobber, curve, diver, lamps, line, seat, shoreBack, shoreFront, swimmer, tackleIcon, waveAt, type Painted } from '../gfx/shore.ts';
import { Spray, ring } from '../gfx/splash.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { fish, icon } from '../gfx/sprites.ts';
import { DIM, INK, box, button, clipped, dropTouch, g, header, hot, label, mute, outline, panel, pressed, pressing, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { loadAngler, records, saveAngler } from '../save.ts';
import { FishHereScene, MyFishScene, RivalScene, SpotsScene } from './angler.ts';
import { go, type Scene } from './app.ts';
import { CatchScene } from './catch.ts';
import { WorldScene } from './world.ts';
import { Scroll, pageBg } from './widgets.ts';

/** Three ways to fish share the same rules but not the same words. */
interface Words { cast: string; wait: string; bite: string; tap: string; hold: string; stop: string; early: string; late: string; snap: string; slack: string; bar: string }
const WORDS: Record<'rod' | 'net' | 'dive', Words> = {
  rod: { cast: 'Cast', wait: 'Wait for the float to go under...', bite: 'Fish on!', tap: 'STRIKE!', hold: 'HOLD TO REEL IN', stop: 'IT RUNS! LET GO!', early: 'Too soon! That was only a nibble.', late: 'Too slow! It spat out the hook.', snap: 'The line snapped! Let go when it runs.', slack: 'The line went slack and it shook the hook.', bar: 'LINE' },
  net: { cast: 'Dip the net', wait: 'Wading in quietly...', bite: 'There is one!', tap: 'NOW!', hold: 'HOLD TO CREEP UP', stop: 'IT LOOKS UP! STOP!', early: 'Too soon! You scared it away.', late: 'Too slow! It darted off.', snap: 'It saw you coming and fled. Stop when it looks up.', slack: 'It wandered off.', bar: 'ALARM' },
  dive: { cast: 'Dive in', wait: 'Swimming along...', bite: 'Something is here!', tap: 'SAY HELLO!', hold: 'HOLD TO SWIM CLOSER', stop: 'IT IS NERVOUS! STOP!', early: 'Too soon! It turned away.', late: 'Too slow! It swam off.', snap: 'You scared it away. Stop when it gets nervous.', slack: 'It lost interest and swam off.', bar: 'FEAR' },
};
type Phase = 'idle' | 'wait' | 'work' | 'bite' | 'fight' | 'land';
/** seconds for the cast, until a lure has settled */
const FLIGHT = 1.05;
/** seconds in the air when a hooked fish leaps, and when it comes in */
const LEAP = 0.85, HAUL = 0.8;
/** Fish that really jump when hooked. */
const leaper = (s: Species): boolean => s.types.includes('GLIDE') || /leap-strike|breach/.test(s.learn);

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
  /** the lure being worked, and where it is */
  work: Work | null = null;
  private lure: [number, number] = [0, 0];
  private msg = '';
  private tip = '';
  private page: '' | 'tackle' | 'time' = '';
  private sc = new Scroll();
  private click = 0;
  private wasRunning = false;
  /** splashes and bubbles; which way the hooked fish faces (1 towards the rod); time since its last leap */
  private fx = new Spray();
  private face = 1;
  private leap = 9;
  /** what the picture showed a moment ago, to notice what happens */
  private was = { ct: 0, pops: 0, k: 0, phase: 'idle' as Phase, trail: 0 };
  constructor(msg = '') { const all = here(this.spot.id); this.msg = msg || `${this.spot.about}. ${all.filter((f) => records[f.id]?.caught).length} of ${all.length} kinds caught here.`; for (const f of all) icon(f.id); }
  get menu(): boolean { return this.phase === 'idle'; }
  private get way(): 'rod' | 'net' | 'dive' { return this.a.bait === 'net' || this.a.bait === 'dive' ? this.a.bait : 'rod'; }

  private throw(): void {
    const { a, rng } = this, time = timeAt(a.clock);
    do this.s = cast(a.spot, a.bait, time, rng, sizeOf(a)); while (!this.s && !a.team.length && odds(a.spot, a.bait, time, sizeOf(a)).fish.length); // the very first fish always bites
    this.c = this.s && landFish(this.s, this.spot, rng, 0, sizeOf(a));
    this.ready();
    const act = TACKLE_BY[a.bait].action;
    this.work = act ? new Work(act, this.s ? rarity(this.s) : 0, rng) : null;
    this.phase = act ? 'work' : 'wait'; this.pt = this.ct = 0; this.nib = 0;
    this.wait = this.s ? 1.9 + rng.next() * 2.6 : 3.6;
    this.nibbles = this.way === 'rod' && this.s ? Array.from({ length: rng.int(0, 2) }, () => 1.1 + rng.next() * (this.wait - 1.7)) : [];
    const all = here(a.spot), f = rng.pick(all.filter((x) => !records[x.id]?.caught).concat(rng.pick(all)));
    this.tip = `${f.name}: ${f.hook.tip}`;
    this.msg = act ? act.how : WORDS[this.way].wait;
    setTimeout(() => sfx('slash'), CAST.back * 1000); setTimeout(() => sfx('splash'), CAST.land * 1000);
  }
  /** Have the pictures of the fish drawn before it shows up. */
  private ready(): void { if (this.s) for (let f = 0; f < 8; f += 1) fish(this.s.id, 'side', f / 8); }
  private hook(): void {
    const { work, way } = this;
    this.phase = 'fight'; this.pt = 0; this.leap = 9; this.face = 1; this.fight = new Fight(power(this.s!, this.c!), this.rng, work ? Math.max(0.45, work.out) : 1); this.work = null;
    this.msg = `${WORDS[way].bite} ${way === 'rod' ? 'Hold to reel, let go when it runs.' : 'Hold to get closer, stop when it notices.'}`; sfx('splash');
  }
  /** One moment of working a lure. */
  private play(dt: number, tap: boolean): void {
    const w = this.work!, { a } = this, act = w.act, on = pressing();
    if (this.ct < FLIGHT) return;
    const e = w.step(dt, on, tap);
    if (tap && act.style === 'pop') sfx(act.deep ? 'bubble' : 'splash');
    if (on && act.style !== 'pop' && act.style !== 'drift' && (this.click += dt) > 0.11) { this.click = 0; sfx('type'); }
    if (w.look()) {
      this.s = cast(a.spot, a.bait, timeAt(a.clock), this.rng, sizeOf(a));
      if (this.s) { w.fish = rarity(this.s); this.ready(); }
    }
    if (e === 'bite') { this.c = landFish(this.s!, this.spot, this.rng, w.quality, sizeOf(a)); this.phase = 'bite'; this.pt = 0; this.msg = act.hold ? 'It blew up on it! Wait until it has it...' : act.style === 'steady' ? 'It hit! Keep reeling!' : WORDS.rod.bite; sfx(act.hold ? 'splash' : 'bite'); }
    else if (e === 'in') { const near = this.s ? `Something followed the ${TACKLE_BY[a.bait].name}, then turned away.` : ''; this.lose(this.s ? `${near} ${w.advice}`.trim() : advice(a), 'shrink'); }
  }
  /** The cast is over. The finger may still be down, on the spot where the cast button comes back. */
  private lose(msg: string, snd = 'down'): void { dropTouch(); this.work = null; this.phase = 'idle'; this.a.clock += CAST_MINUTES; saveAngler(this.a); this.msg = msg; this.fight = null; sfx(snd); }
  private step(dt: number, water: Rect): void {
    this.pt += dt; this.ct += dt; this.nib = Math.max(0, this.nib - dt);
    const w = WORDS[this.way], tap = pressed(water);
    if (this.phase === 'work') this.play(dt, tap);
    else if (this.phase === 'wait') {
      if (this.nibbles.some((n) => n > this.pt - dt && n <= this.pt)) { this.nib = 0.4; sfx('bubble'); }
      if (tap && this.nib > 0) { this.lose(w.early); return; }
      if (this.pt > this.wait && (!this.s || fish(this.s.id, 'side', 0) || this.pt > this.wait + 4)) {
        if (!this.s) { this.lose(advice(this.a), 'shrink'); return; }
        this.phase = 'bite'; this.pt = 0; this.msg = w.bite; sfx('bite');
      }
    } else if (this.phase === 'bite') {
      const act = this.work?.act, early = act?.hold ?? 0;
      if (tap && this.pt < early) { this.phase = 'work'; this.pt = 0; this.work!.miss(); this.msg = 'Too soon! You pulled it away. Keep going, it may come back.'; sfx('weak'); }
      else if (tap || (act?.style === 'steady' && pressing() && this.pt > 0.3)) this.hook(); // on a straight retrieve the fish hooks itself
      else if (this.pt > 1.5 + early - rarity(this.s!) * 0.12) this.lose(w.late);
    } else if (this.phase === 'fight') {
      const f = this.fight!, on = pressing(), r = f.step(dt, on);
      if (on && (this.click += dt) > 0.07) { this.click = 0; sfx('type'); }
      if (f.running !== this.wasRunning) { this.wasRunning = f.running; if (f.running) { sfx('splash'); if (this.way === 'rod' && leaper(this.s!) && f.line < 0.92 && Math.random() < 0.75) this.leap = 0; } }
      if (r === 'in') { this.a.clock += CAST_MINUTES; saveAngler(this.a); dropTouch(); this.fight = null; this.phase = 'land'; this.pt = 0; this.msg = this.way === 'rod' ? 'Here it comes!' : 'Got it!'; sfx('splash'); }
      else if (r !== 'on') this.lose(r === 'snap' ? w.snap : w.slack, r === 'snap' ? 'weak' : 'down');
    } else if (this.phase === 'land' && this.pt > HAUL && this.pt - dt <= HAUL) { sfx('level'); go(new CatchScene(this.a, this.c!)); }
  }

  frame(dt: number): void {
    this.t += dt;
    const v = view, land = v.land, { a, spot } = this, time = timeAt(a.clock), w = WORDS[this.way], over = this.page !== '';
    const side = land ? Math.round(Math.max(150, Math.min(200, v.w * 0.38)) + v.right) : 0, spare = land ? 0 : Math.max(0, v.h - v.top - v.bottom - 390), grow = Math.min(30, Math.round(spare * 0.3));
    const msgH = 47, ctl = land ? 0 : 50 + grow, tabs = 28, W = v.w - side, H = v.h - msgH - (land ? Math.min(v.bottom, 6) : ctl + tabs + Math.max(v.bottom, 4)), top = v.top + 22, left = land ? v.left : 0;
    this.step(dt, { x: 0, y: top, w: v.w, h: v.h - top });
    if (over) mute(true);
    this.draw(W, H, top, left, dt);
    g.fillStyle = '#28405c'; g.fillRect(0, H, v.w, v.h - H); if (side) g.fillRect(W, 0, side, v.h);

    // the message box doubles as a place to learn while you wait
    const mr: Rect = { x: left + 4, y: H + 2, w: W - left - 8, h: msgH - 4 }, tip = this.phase === 'wait' && this.pt > 0.5;
    panel(mr, TIME_INFO[time].col);
    if (tip) tiny(this.msg.toUpperCase(), mr.x + 8, mr.y + 6, '#2c6c98');
    const lines = tip ? wrap(this.tip, mr.w - 14, TINY) : wrap(this.msg, mr.w - 16);
    const wk = this.phase === 'work' ? this.work : null;
    if (wk && this.ct > FLIGHT) { const n = wk.interest; tiny(!wk.fish || n < 0.05 ? 'NOTHING BEHIND IT YET' : n < 0.45 ? 'SOMETHING IS FOLLOWING IT...' : n < 0.8 ? 'IT IS GETTING CLOSER!' : 'IT IS RIGHT BEHIND IT!', mr.x + 8, mr.y + mr.h - 10, n < 0.45 ? DIM : '#c05028'); }
    if (tip) lines.slice(0, 4).forEach((q, i) => tiny(q, mr.x + 8, mr.y + 14 + i * 7, INK)); else lines.slice(0, wk ? 2 : 3).forEach((q, i) => label(q, mr.x + 8, mr.y + 7 + i * 11, INK));

    // controls
    const cr: Rect = land ? { x: W + 3, y: top + 4, w: side - v.right - 6, h: v.h - top - 8 - Math.min(v.bottom, 8) } : { x: 4, y: H + msgH, w: v.w - 8, h: ctl }, idle = this.phase === 'idle';
    const bw = land ? cr.w : Math.round(cr.w * 0.4), bh = land ? 34 : cr.h, cx = land ? cr.x : cr.x + bw + 4, cy = land ? cr.y + 38 : cr.y, cw = land ? cr.w : cr.w - bw - 4, ch = land ? cr.h - 38 - 2 * 25 : cr.h;
    const tk = TACKLE_BY[a.bait], tb: Rect = { x: cr.x, y: cr.y, w: bw, h: bh };
    if (button('tackle', tb, '', { col: '#48688c', off: !idle })) { this.page = 'tackle'; this.sc.y = 0; }
    const tall = bh > 44, more = `${tk.action ? `${SIZES[sizeOf(a)].name.toUpperCase()}, ` : ''}TAP TO CHANGE`;
    if (tall) { tackleIcon(a.bait, tb.x + bw / 2 - 6, tb.y + 7, sizeOf(a)); wrap(tk.name, bw - 8).slice(0, 2).forEach((q, i) => label(q, tb.x + bw / 2, tb.y + 24 + i * 9, '#ffffff', { align: 'center' })); if (bh > 58) tiny(more, tb.x + bw / 2, tb.y + bh - 11, 'rgba(255,255,255,0.7)', { align: 'center' }); }
    else { tackleIcon(a.bait, tb.x + 7, tb.y + bh / 2 - 7, sizeOf(a)); label(tk.name, tb.x + 26, tb.y + bh / 2 - 8, '#ffffff'); tiny(bw > 110 ? more : tk.action ? SIZES[sizeOf(a)].name : 'TAP TO CHANGE', tb.x + 26, tb.y + bh / 2 + 4, 'rgba(255,255,255,0.7)'); }
    const cb: Rect = { x: cx, y: cy, w: cw, h: ch };
    if (idle) { if (button('cast', cb, w.cast, { col: '#d8703c' })) this.throw(); }
    else {
      const f = this.fight, warn = !!f && (f.running || f.tension > 0.78), cue = this.ct < FLIGHT ? null : wk?.cue, holdOn = this.phase === 'bite' && this.pt < (this.work?.act.hold ?? 0);
      const [txt, col] = this.phase === 'wait' || this.phase === 'land' || (wk && !cue) || holdOn ? [holdOn ? 'WAIT FOR IT...' : '...', '#50647c'] : cue ? [cue.text, cue.do === 'rest' ? '#4870a0' : '#48a068'] : this.phase === 'bite' && this.work?.act.style === 'steady' ? ['KEEP REELING!', '#e03c30'] : this.phase === 'bite' ? [w.tap, '#e03c30'] : [warn ? w.stop : w.hold, warn ? '#c83838' : '#48a068'];
      if (this.phase !== 'wait' && this.phase !== 'land') hot('act', cb);
      box(cb, col, this.phase === 'bite' && !holdOn && Math.floor(this.t * 12) % 2 ? '#ffffff' : INK, { hi: 'rgba(255,255,255,0.35)', lo: (f || wk) && pressing() ? undefined : 'rgba(0,0,0,0.25)' });
      label(txt, cb.x + cb.w / 2, cb.y + cb.h / 2 - 4 + ((f || wk) && pressing() ? 1 : 0), '#ffffff', { align: 'center', shadow: 'rgba(20,24,48,0.5)' });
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
    if (over) { mute(false); this.popup(); } else if (back) { if (idle) go(LANDING[spot.id] ? new WorldScene(spot.id) : new SpotsScene()); else if (this.phase !== 'land') this.lose('You reeled in and tried again later.', 'shrink'); }
  }

  /** Where the lure is: it comes back as you work it, and moves the way its kind does. */
  private swim(w: Work, x0: number, x1: number, surf: number, deep: number): [number, number] {
    const { t, lure } = this, { style, deep: d } = w.act, bed = surf + deep * 0.74, live = this.phase === 'work' && this.ct > FLIGHT, sink = Math.min(1, Math.max(0, (this.ct - CAST.land) / 0.45));
    let x = x0 + (x1 - x0) * w.out, y = surf + (bed - surf) * d;
    if (style === 'steady') y += (0.5 - w.k) * (bed - surf) * (d > 0.55 ? -0.35 : 0.3) * (d < 0.1 ? 0.3 : 1) + Math.sin(t * (6 + w.k * 14)) * 1.2;
    if (style === 'pop') { const s = w.pops ? w.k * 2.2 : 0; x += Math.max(0, 0.14 - s) * 40; y += d ? (w.pops % 2 ? -1 : 1) * Math.max(0, 0.3 - s) * 22 + Math.min(10, s * (d < 0.32 ? 6 : 2)) : 0; }
    if (style === 'hop') y = bed - w.k * (bed - surf) * 0.62;
    if (style === 'drift') y = surf - 1;
    y = surf + (y - surf) * sink;
    const ease = live ? 0.35 : 1; // glide towards the new place, so a pop is a dart and not a jump
    lure[0] += (x - lure[0]) * ease; lure[1] += (y - lure[1]) * ease;
    return [lure[0], lure[1]];
  }
  private bend(w: Work): number { return w.act.style === 'pop' ? (w.pops && w.k < 0.08 ? 0.34 : 0.04) : w.act.style === 'drift' ? w.k * 0.12 : pressing() && this.ct > FLIGHT ? 0.2 : 0.05; }
  /** Something flying from the rod to the water. */
  private flying(p: Painted, tip: [number, number], x1: number, put: (x: number, y: number) => void): boolean {
    if (this.ct >= CAST.land) return false;
    if (this.ct < CAST.fly) { const x = tip[0] - 1, y = tip[1] + 9; line(tip, [x, y], 0, p.surf); put(x, y); return true; }
    const k = (this.ct - CAST.fly) / (CAST.land - CAST.fly), x = tip[0] + (x1 - tip[0]) * k, y = tip[1] + (p.surf - tip[1]) * k * k - Math.sin(k * 3.1416) * 17;
    line(tip, [x, y], 6 * k, p.surf);
    for (let i = 1; i < 4; i++) { const q = Math.max(0, k - i * 0.05); g.globalAlpha = 0.5 - i * 0.12; g.fillStyle = '#ffffff'; g.fillRect(Math.round(tip[0] + (x1 - tip[0]) * q), Math.round(tip[1] + (p.surf - tip[1]) * q * q - Math.sin(q * 3.1416) * 17), 2, 1); } g.globalAlpha = 1;
    put(x, y);
    return true;
  }
  /** The line, the lure on the end of it, and rings where it breaks the surface. */
  private retrieve(p: Painted, w: Work, tip: [number, number], at: [number, number]): void {
    const { t, a, fx, was } = this, { style, deep } = w.act, { surf } = p;
    if (this.flying(p, tip, at[0], (x, y) => tackleIcon(a.bait, x - 6, y - 6, sizeOf(a)))) return;
    const y = deep < 0.1 ? at[1] + waveAt(p, at[0], t) : at[1], reel = pressing() && style !== 'pop', wag = style === 'steady' && this.phase === 'work' ? Math.sin(t * (6 + w.k * 14)) * 0.16 : style === 'pop' && w.pops && w.k < 0.1 ? 0.5 : style === 'hop' ? -w.k * 0.7 : 0;
    line(tip, [at[0] - 5, y], style === 'drift' ? 4 + w.k * 22 : reel ? 1 : 7, surf, style === 'drift' && w.k > w.act.hi ? '#ffb060' : '#ffffff');
    if (deep >= 0.1 && this.ct > FLIGHT) { const k = Math.max(0, Math.min(1, (surf - tip[1]) / Math.max(1, y - tip[1]))), x = tip[0] + (at[0] - 5 - tip[0]) * k; g.fillStyle = '#ffffff'; ring(x, surf, 2 + ((t * 5) % 3), reel ? 0.8 : 0.4); }
    g.save(); g.translate(Math.round(at[0]), Math.round(y)); g.scale(-1, 1); if (wag) g.rotate(-wag); tackleIcon(a.bait, -6, -6, sizeOf(a)); g.restore(); // nose to the rod
    if (this.phase !== 'work' || this.ct < FLIGHT) return;
    if (style === 'pop' && w.pops && (w.pops !== was.pops || w.k < was.k - 0.05)) { if (deep < 0.1) fx.splash(at[0] - 5, 1.1); else for (let i = 0; i < 4; i++) fx.bubble(at[0] + i * 2, y); }
    if (style === 'hop' && w.k < 0.05 && was.k >= 0.05) fx.puff(at[0], p.bed - 1, '#e8dcb8', 8);
    if (style === 'steady' && reel && (was.trail -= w.k) < 0) { was.trail = 5; if (deep < 0.1) fx.splash(at[0] + 3, 0.4); else fx.bubble(at[0] + 6, y, 1); }
    if (deep < 0.1 && style !== 'pop' && Math.floor(t * 1.6) !== Math.floor((t - 0.02) * 1.6)) fx.ring(at[0], 6);
  }

  /** The water, whatever swims in it, and the line. */
  private draw(W: number, H: number, top: number, left: number, dt: number): void {
    const { t, a, spot, way, fx, was, phase } = this, time = timeAt(a.clock), all = here(spot.id), f = this.fight, s = this.s, work = this.work, on = phase !== 'idle';
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    const p = shoreBack(spot.id, time, W, H, top, t, left, f?.running ? 1 : phase === 'bite' ? 0.6 : 0), { surf } = p, deep = H - surf, hand = seat(p).hand, seen = !!s && !!records[s.id]?.caught;
    fx.surf = surf; fx.step(dt); if (phase !== was.phase) was.trail = 0; else if (this.nib > 0) was.trail = Math.min(was.trail, 0.2);
    const big = !!s && (rarity(s) >= 3 || s.m > 1.4), heft = !s ? 1 : Math.max(1, Math.min(4, 1.5 + Math.log10(s.kg + 0.1) * 0.9));
    const swim = (id: string, x: number, y: number, z: boolean, face: number, haze: number, al: number, ph: number, turn = 0): number => {
      const c = z ? fish(id, 'side', ph) ?? icon(id) : icon(id);
      if (c) swimmer(c, x, y, { face, haze, al, col: p.edge[3], t: ph, turn, wriggle: z ? 0 : 1.7 });
      return c ? c.width / 2 : 12;
    };
    clipped({ x: 0, y: surf + 2, w: W, h: deep - 2 }, () => {
      for (let i = 0; i < 4; i++) { // locals passing by: the kinds you have caught show their colours
        const q = all[(i * 5 + Math.floor((t * 0.03 + i * 0.27) % 97)) % all.length], k = (t * (0.028 + i * 0.006) + i * 0.27) % 1, right = i % 2 === 0, known = !!records[q.id]?.caught;
        swim(q.id, right ? k * (W + 60) - 30 : W + 30 - k * (W + 60), surf + deep * (0.24 + i * 0.14) + Math.sin(t + i * 2) * 3, false, right ? -1 : 1, known ? 0.35 : 1, known ? 0.8 : 0.34, t + i);
      }
    });
    const pull = f ? 0.25 + f.tension * 0.75 : phase === 'bite' ? 0.35 : work ? this.bend(work) : phase === 'land' ? 0.5 : 0, sink = Math.min(1, Math.max(0, (this.ct - CAST.land) / 0.7));
    const x0 = hand[0] + 52, home: [number, number] = work ? this.swim(work, x0, W - 50, surf, deep) : [Math.min(W - 40, Math.max(hand[0] + 62, W * 0.6)), surf + deep * 0.5];
    if (on && was.ct < CAST.land && this.ct >= CAST.land) fx.splash(way === 'rod' ? home[0] : hand[0] + (way === 'net' ? 44 : 34), way === 'dive' ? 3.4 : way === 'net' ? 1.4 : 1);

    // the fish on its way in, or fighting
    let at: [number, number] = [home[0], home[1]], mouth: [number, number] | null = null, over = false;
    if (f && s) {
      at = [x0 + (W - 50 - x0) * f.line + Math.sin(t * 3) * 3, surf + 16 + (deep * 0.62 - 16) * f.line + Math.sin(t * 7) * (f.running ? 4 : 1.5)];
      this.face += Math.max(-dt * 9, Math.min(dt * 9, (f.running ? -1 : 1) - this.face));
      const lk = (this.leap += dt) / LEAP; let turn = 0;
      if (lk < 1) { const up = Math.sin(Math.min(1, lk * 1.02) * 3.1416), peak = 20 + heft * 5; over = up > 0.18; at[1] = over ? surf - (up - 0.18) * peak : at[1] + (surf - at[1]) * (up / 0.18); turn = (0.5 - lk) * 1.9; this.face = 1; if (lk - dt / LEAP < 0.06 && lk >= 0.06) fx.splash(at[0], heft); if (lk - dt / LEAP < 0.94 && lk >= 0.94) { fx.splash(at[0], heft + 0.6); sfx('splash'); } if (over && Math.random() < 0.5) fx.splash(at[0], 0.05); }
      const half = over ? ((big ? fish(s.id, 'side', t * 3) : null) ?? icon(s.id))?.width! / 2 || 12 : swim(s.id, at[0], at[1], big, this.face, seen ? 0.3 * f.line : 0.08 + 0.75 * f.line ** 1.6, 1, t * (f.running ? 3 : 1.6), turn);
      mouth = [at[0] - this.face * (half - 3 || 10), at[1]];
      if (over) mouth = [at[0] - (half - 4) * Math.cos(turn), at[1] - (half - 4) * Math.sin(turn)];
      if (f.running && !over && (was.trail -= dt) < 0) { was.trail = 0.16; fx.splash(at[0] + (Math.random() - 0.5) * 12, at[1] - surf < 34 ? heft * 0.5 : 0.3); fx.bubble(at[0] - this.face * 9, at[1]); }
    } else if (s && work && this.ct > FLIGHT) {
      const n = phase === 'bite' ? 1 : work.interest, gap = big ? 46 : 18, lunge = phase === 'bite' ? Math.max(0, 1 - this.pt * 6) * 9 : 0;
      at = [home[0] + gap + 6 + (1 - n) * 64 + lunge, Math.max(surf + (big ? 24 : 9), home[1] + (1 - n) * 16) + Math.sin(t * 2.3) * 3 * (1 - n)];
      if (n > 0.02) swim(s.id, at[0], at[1], big, 1, seen ? 0.55 : 0.92, 0.12 + 0.78 * n, t * (1 + n));
    } else if (s && (phase === 'bite' || (phase === 'wait' && this.pt > this.wait - 1.3))) {
      const k = phase === 'bite' ? 1 : Math.max(0, 1 - (this.wait - this.pt) / 1.3), gap = big ? 46 : 18;
      at = [home[0] + gap + (1 - k) * (1 - k) * 90, home[1] + (1 - k) * 12];
      swim(s.id, at[0], at[1], big, 1, seen ? 0.5 : 0.9, 0.35 + 0.5 * k, t * (1.6 - k * 0.4));
    }
    if (phase === 'bite' && was.phase !== 'bite') { fx.star(home[0], home[1]); for (let i = 0; i < 6; i++) fx.bubble(home[0] + 4, home[1]); if (work && work.act.deep < 0.12) fx.splash(home[0], heft); }

    const tip = angler(p, t, { way, cast: on ? this.ct : 99, pull, reel: (phase === 'fight' || phase === 'work') && pressing() && this.ct > FLIGHT && work?.act.style !== 'pop', on: on && !(way === 'dive' && this.ct < 0.12) && phase !== 'land', fight: phase === 'fight', happy: phase === 'land' });
    if (way === 'rod') {
      if (!on) { line(tip, [tip[0] + Math.sin(t * 1.7) * 1.4, tip[1] + 14], 0, surf); tackleIcon(a.bait, tip[0] + Math.sin(t * 1.7) * 1.4 - 6, tip[1] + 11 + [-2, 0, 3][sizeOf(a)], sizeOf(a)); }
      else if (f && mouth) { const hard = f.tension > 0.78, hum = hard ? Math.sin(t * 60) * 1.5 : 0; line(tip, mouth, hum, surf, hard && Math.floor(t * 14) % 2 ? '#ff6050' : '#ffffff'); if (!over) { const k = Math.max(0, Math.min(1, (surf - tip[1]) / Math.max(1, mouth[1] - tip[1]))); g.fillStyle = '#ffffff'; ring(tip[0] + (mouth[0] - tip[0]) * k, surf, 2 + ((t * 9) % 4), 0.8); } }
      else if (work) this.retrieve(p, work, tip, home);
      else if (phase !== 'land' && !this.flying(p, tip, home[0], (x, y) => { bobber(x, y, this.ct * 9); tackleIcon(a.bait, x - 7, y + 4); })) {
        const x = home[0], under = phase === 'bite', y = surf + waveAt(p, x, t) + (under ? 8 + Math.sin(t * 30) * 1.5 : this.nib > 0 ? 3 + Math.sin(t * 24) : 0), hy = surf + (home[1] - surf) * sink;
        line(tip, [x, y - 6], under ? 0 : 9, surf); line([x, y + 4], [x, hy], 0, surf); tackleIcon(a.bait, x - 7, hy - 4 + Math.sin(t * 1.8));
        bobber(x, y, under ? 0.3 : Math.sin(t * 1.4) * 0.12 + (this.nib > 0 ? Math.sin(t * 26) * 0.25 : 0));
        if ((was.trail -= dt) < 0) { was.trail = under ? 0.14 : this.nib > 0 ? 0.2 : 1.5; fx.ring(x, under ? 13 : this.nib > 0 ? 10 : 6); if (under) fx.splash(x, 0.4); }
      }
    }
    if (way === 'net') {
      const k = f ? 1 - f.line : phase === 'land' ? 1 : 0, dip = on ? Math.min(1, this.ct / CAST.land) : 0, x = hand[0] + 20 + dip * 14, y = (hand[1] - 14) * (1 - dip) + (surf + 6 + k * 6) * dip - (phase === 'land' ? Math.min(1, this.pt * 3) * 26 : 0);
      curve([hand[0] - 5, hand[1] + 2], [x, y], on ? -4 : 0, '#3c2820', 3); curve([hand[0] - 5, hand[1] + 2], [x, y], on ? -4 : 0, '#b07c48', 1);
      for (let j = 1; j < 12; j++) { const ww = Math.round(10 * Math.sqrt(1 - (j / 12) ** 2)); for (let i = -ww; i <= ww; i++) if ((i + j) % 3 === 0 || (i - j + 60) % 3 === 0) { g.fillStyle = 'rgba(240,248,252,0.6)'; g.fillRect(Math.round(x + 10 + i + Math.sin(t * 2 + j * 0.3) * j * 0.1), Math.round(y + j), 1, 1); } }
      for (let i = 0; i < 26; i++) { const an = (i / 26) * 6.283; g.fillStyle = Math.sin(an) > 0 ? '#e8ecf4' : '#98a4b8'; g.fillRect(Math.round(x + 10 + Math.cos(an) * 10), Math.round(y + Math.sin(an) * 4), 2, 1); }
    }
    if (way === 'dive' && on) {
      const j = Math.min(1, this.ct / CAST.land), k = f ? 1 : sink, x = hand[0] - 14 + j * 34 + (f ? (1 - f.line) * 8 : 0), y = j < 1 ? hand[1] - 6 + (surf - hand[1] + 6) * j - Math.sin(j * 3.1416) * 15 : surf + 6 + deep * 0.4 * k + Math.sin(t * 2) * 2;
      if (this.ct > 0.12) diver(x, y, t, j < 1 ? 0.3 + j * 0.8 : 0.9 * (1 - k));
      if (j === 1 && (was.trail -= dt) < 0) { was.trail = 0.32; fx.bubble(x + 23, y - 1); if (Math.random() < 0.5) fx.bubble(x + 25, y - 3, 1); }
    }
    shoreFront(p, t);
    if (f && s && over) { const lk = this.leap / LEAP; swim(s.id, at[0], at[1], big, 1, 0, 1, t * 3, (0.5 - lk) * 1.9); }
    if (phase === 'land' && s) { // out of the water and into the angler's arms
      const k = Math.min(1, this.pt / HAUL), x = x0 + (hand[0] + 6 - x0) * k, y = surf + 6 + (hand[1] - 4 - surf - 6) * k - Math.sin(k * 3.1416) * (30 + heft * 3);
      if (was.phase !== 'land') { fx.splash(x0, heft + 1); fx.splash(x0 + 8, heft); }
      if (Math.random() < 0.6) fx.splash(x, 0.05);
      if (way === 'dive') swim(s.id, hand[0] + 44 - k * 6, surf + 6 + deep * 0.4 + Math.sin(t * 4) * 3, big, 1, 0, 1, t * 1.6);
      else { if (way === 'rod') line(tip, [x, y], 0, surf); swim(s.id, x, y, big, 1, 0, 1, t * 3, 0.9 - k * 1.5); }
      if (k > 0.75) { g.globalAlpha = (k - 0.75) * 3; g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    }
    fx.draw(); lamps(p, t);
    if (work && phase === 'work' && work.wordAge < 0.9 && this.ct > FLIGHT) tiny(work.word, home[0], Math.max(surf - 8, home[1] - 16) - work.wordAge * 10, work.nice ? '#a8f880' : '#ffc070', { align: 'center', shadow: '#182038' });
    if (phase === 'bite') { const k = Math.min(1, this.pt / 0.14), y = Math.round((way === 'rod' && !(work && work.act.deep > 0.1) ? surf - 30 : home[1] - 36) + (1 - k) * 8 - Math.abs(Math.sin(this.pt * 11)) * 3 * k), x = Math.round(home[0]), hh = Math.max(5, Math.round(17 * k)); box({ x: x - 7, y: y + 17 - hh, w: 14, h: hh }, '#f8f8e8'); g.fillStyle = '#f8f8e8'; g.fillRect(x - 2, y + 16, 4, 2); g.fillStyle = INK; g.fillRect(x - 1, y + 18, 2, 1); if (k === 1) label('!', x, y + 5, '#e03020', { align: 'center' }); }
    if (f || (work && phase === 'work')) {
      const bw = Math.min(W - left - 16, 190), x = Math.round(left + (W - left - bw) / 2), y = top + 5, X = x + 33, L = bw - 40, px = (k: number) => Math.round(L * Math.max(0, Math.min(1, k)));
      const bar = (yy: number, name: string, k: number, col: string) => { tiny(name, x + 6, yy + 1, INK); g.fillStyle = INK; g.fillRect(X - 1, yy, L + 2, 7); g.fillStyle = '#5a6478'; g.fillRect(X, yy + 1, L, 5); g.fillStyle = col; g.fillRect(X, yy + 1, px(k), 5); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(X, yy + 1, px(k), 1); };
      box({ x, y, w: bw, h: 26 }, '#f8f8e8', INK);
      if (f) {
        bar(y + 4, WORDS[way].bar, f.tension, f.tension > 0.78 ? '#e84838' : f.tension > 0.5 ? '#f0b830' : '#58c070');
        g.fillStyle = '#e84838'; g.fillRect(X + px(0.78), y + 4, 1, 7);
        bar(y + 14, way === 'rod' ? 'REEL' : 'CLOSE', 1 - f.line, '#4890d8');
      } else if (work) {
        const { lo, hi, style } = work.act, live = work.k >= lo && work.k <= hi;
        bar(y + 4, { steady: 'SPEED', pop: 'PAUSE', hop: 'LIFT', drift: 'DRAG' }[style], 0, '#58c070');
        g.fillStyle = live ? '#70e080' : '#48a068'; g.fillRect(X + px(lo), y + 5, px(hi) - px(lo), 5);
        const nx = X + Math.min(L - 3, px(work.k)); g.fillStyle = INK; g.fillRect(nx - 1, y + 2, 5, 11); g.fillStyle = live ? '#ffffff' : '#f0b830'; g.fillRect(nx, y + 3, 3, 9);
        bar(y + 14, 'FISH', work.interest, work.interest > 0.75 ? '#e84838' : '#f0b830');
      }
    }
    g.restore();
    was.ct = this.ct; was.phase = phase; was.pops = work?.pops ?? 0; was.k = work?.k ?? 0;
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
      const y0 = r.y - Math.round(this.sc.y), size = a.size ?? 1;
      let y = y0;
      for (const s of wrap('BAIT IS EASY: CAST AND WAIT. A LURE TAKES WORK, BUT WORKED WELL IT PASSES MORE FISH AND DRAWS BIGGER ONES.', w - 14, TINY)) { tiny(s, r.x + 4, y + 2, '#ffffff', { shadow: '#183858' }); y += 8; }
      y += 3;
      panel({ x: r.x, y, w: w - 5, h: 47 }, '#8868b0'); label('Lure size', r.x + 8, y + 7, INK); tiny(SIZES[size].about, r.x + w - 13, y + 9, '#6848a0', { align: 'right' });
      SIZES.forEach((z, i) => { const bw = Math.floor((w - 5 - 16 - 8) / 3), q: Rect = { x: r.x + 8 + i * (bw + 4), y: y + 18, w: bw, h: 23 }; if (button(`size-${i}`, q, '', { col: i === size ? '#d8703c' : '#98a4b0', clip: r })) { a.size = i as Size; saveAngler(a); } tackleIcon('swim', q.x + 7, q.y + 5, i as Size); label(z.name, q.x + 28, q.y + 8, '#ffffff'); });
      y += 51;
      for (const k of [...TACKLE].sort((p, q) => +a.tackle.includes(q.id) - +a.tackle.includes(p.id))) {
        const own = a.tackle.includes(k.id), lines = wrap(k.about, w - 40, TINY), how = k.action ? wrap(k.action.how.toUpperCase(), w - 40, TINY) : k.kind === 'BAIT' ? ['CAST IT AND WAIT.'] : [], h = 27 + (lines.length + how.length) * 7, q: Rect = { x: r.x, y, w: w - 5, h }, b = own ? hot(`bait-${k.id}`, q, r) : null, eat = all.filter((f) => waysOf(f).bait.includes(k.id) && (!k.action || fits(f, size))), now = eat.filter((f) => keen(f, k.id, time) >= 0.6).length;
        box(q, !own ? '#a8b4bc' : k.id === a.bait ? '#bce4f0' : b!.held ? '#dce8ec' : '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.16)' });
        if (!own) g.globalAlpha = 0.5; tackleIcon(k.id, q.x + 8, y + h / 2 - 7, k.action ? size : 1); g.globalAlpha = 1;
        label(k.name, q.x + 29, y + 5, INK);
        if (own && k.id === best) { const bx = q.x + 34 + width(k.name); box({ x: bx, y: y + 4, w: 41, h: 9 }, '#d8703c', INK, { round: 1 }); tiny('BEST NOW', bx + 21, y + 6, '#ffffff', { align: 'center' }); }
        lines.forEach((s, i) => tiny(s, q.x + 29, y + 16 + i * 7, DIM)); how.forEach((s, i) => tiny(s, q.x + 29, y + 16 + (lines.length + i) * 7, '#6848a0'));
        const from = SPOTS.find((s) => s.gift.includes(k.id));
        tiny(own ? (eat.length ? `${eat.length === 1 ? '1 KIND HERE TAKES' : `${eat.length} KINDS HERE TAKE`} IT, ${now} FEEDING NOW` : k.action && size === 2 ? 'NOTHING HERE TAKES IT THAT BIG' : 'NOTHING HERE TAKES IT') : `BEAT ${(from?.rival ?? '').toUpperCase()}${from && isOpen(a, from.id) ? ` AT ${from.name.toUpperCase()}` : ''} TO GET IT`, q.x + 29, y + h - 9, own && now ? '#2c7c58' : '#a05038');
        if (b?.focus) outline(q);
        if (b?.hit) { a.bait = k.id; saveAngler(a); this.page = ''; this.msg = `${k.name}. ${k.action?.how ?? k.about}`; }
        y += h + 3;
      }
      H = y - y0;
    });
    this.sc.run(r, H);
  }
}
