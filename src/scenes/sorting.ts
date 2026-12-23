// Going through your catch, the newest first: one fish at a time beside the
// biggest and the highest level of its kind, to keep or for the shop, or all of
// them in one go. What always stays, and what spares are, is in battle/pond.ts.
import { sfx } from '../audio.ts';
import { sizeText, weightText, type Caught } from '../battle/fishing.ts';
import { DEX, bonus, bst } from '../battle/mon.ts';
import { losing, mark, own, rivalsOf, share, sortAll, unsorted, type Own } from '../battle/pond.ts';
import { placeOf } from '../data/places.ts';
import { SPOT_BY } from '../data/tackle.ts';
import { TYPE_INFO } from '../data/types.ts';
import { backdrop } from '../gfx/backdrop.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { tackleIcon } from '../gfx/shore.ts';
import { fish } from '../gfx/sprites.ts';
import { DIM, INK, badge, box, button, clipped, g, header, label, panel, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { loadAngler, saveAngler } from '../save.ts';
import { go, type Scene } from './app.ts';
import { alwaysKeep, star, tags } from './pond.ts';
import { ShopScene } from './shop.ts';
import { area, drawIcon, pageBg } from './widgets.ts';

interface Past { c: Caught; keep?: boolean; sell?: boolean; seen?: boolean; as: string }
const GOOD = '#2c7c58', KEEP = '#c88818', SELL = '#b0483c';
const day = (c: Caught): number => Math.floor((c.on ?? 0) / 1440) + 1;
export class SortScene implements Scene {
  menu = true;
  private t = 0;
  private a = loadAngler();
  private all: Own[] = own(this.a);
  /** who is still to be looked at, and what was decided so far, to take it back */
  queue: Caught[] = unsorted(this.all).map((o) => o.c);
  private past: Past[][] = [];
  /** the last one slides out to this side, while the next one comes in */
  private out = 0;
  private slide = 1;
  /** a fish you would lose for good, waiting for a second tap */
  private sure: Caught | null = null;
  private done: () => void;
  constructor(done: () => void) { this.done = done; }
  private note(c: Caught, as: string): Past { return { c, keep: c.keep, sell: c.sell, seen: c.seen, as }; }
  private save(): void { saveAngler(this.a); this.all = own(this.a); this.sure = null; }
  private decide(as: 'keep' | 'sell' | 'later'): void {
    const c = this.queue[0]; if (as === 'sell' && this.sure !== c && this.risk(c)) { this.sure = c; sfx('back'); return; }
    this.queue.shift(); this.past.push([this.note(c, as)]); this.out = as === 'sell' ? -1 : as === 'keep' ? 1 : 0; this.slide = 0;
    if (as !== 'later') mark(c, as); this.save();
    sfx(as === 'keep' ? 'shine' : as === 'sell' ? 'splash' : 'tick');
  }
  /** What goes with this one, if it is one of those that always stay. Fish that wait for the shop are as good as gone. */
  private risk(c: Caught): '' | 'only' | 'big' | 'top' { return losing(this.a, [c, ...this.a.tank.filter((q) => q.sell)]).find((q) => q.c === c)?.why ?? ''; }
  /** Everybody who is left: spares for the shop, the others stay. */
  private rest(): void {
    const l = this.queue.map((c) => this.all.find((o) => o.c === c)!); this.past.push(l.map((o) => this.note(o.c, o.spare ? 'sell' : 'stay'))); sortAll(l); this.queue = []; this.save(); sfx('shine');
  }
  private undo(): void {
    const l = this.past.pop(); if (!l) return;
    for (const p of l) for (const k of ['keep', 'sell', 'seen'] as const) if (p[k] === undefined) delete p.c[k]; else p.c[k] = p[k];
    this.queue.unshift(...l.map((p) => p.c)); this.out = 0; this.slide = 0; this.save(); sfx('back');
  }
  frame(dt: number): void {
    this.t += dt; this.slide = Math.min(1, this.slide + dt * 5);
    pageBg(this.t, '#7c88c0', '#2c3464');
    const back = header('Keep or sell?', '#5c4c94'), c = this.queue[0], o = c && this.all.find((q) => q.c === c);
    if (o) this.one(o); else this.end();
    if (back) this.done();
  }
  private one(o: Own): void {
    const { c } = o, { slide } = this, s = DEX[c.sp], land = view.land, r = area(land ? 440 : 300), tip = o.spare ? 'sell' : 'keep', low = 20 + 17, more = this.queue.filter((q) => q !== c && day(q) === day(c) && q.at === c.at).length;
    tiny(`${this.queue.length} TO GO`, view.w - view.right - 8, view.top + 9, '#ffffff', { align: 'right' });
    const pw = land ? Math.round(r.w * 0.48) : r.w, foot = 62, ph = land ? r.h - low : Math.max(60, Math.min(240, r.h - foot - low - 131)), pic: Rect = { x: r.x, y: r.y, w: pw, h: ph };
    box(pic, '#1c4478');
    clipped({ x: pic.x + 2, y: pic.y + 2, w: pw - 4, h: ph - 4 }, () => {
      g.save(); g.translate(pic.x + 2, pic.y + 2); backdrop(placeOf(SPOT_BY[c.at] ? c.at : 'pond', c.place).look, pw - 4, ph - 4, this.t);
      const show = (x: Caught, dx: number): void => { const f = fish(x.sp, 'front', this.t * 0.9); if (f) g.drawImage(f, Math.round((pw - 4 - f.width) / 2 + dx), Math.round((ph - 4 - f.height) / 2 + Math.sin(this.t * 2) * 2)); }, k = slide * slide * (3 - 2 * slide), last = this.past.at(-1)?.[0].c;
      if (k < 1 && last && this.out) show(last, this.out * pw * k);
      show(c, k < 1 ? -(this.out || 1) * pw * (1 - k) : 0); g.restore();
    });
    const when = `${(SPOT_BY[c.at]?.name ?? 'Far away').toUpperCase()}${c.on === undefined ? '' : `, DAY ${day(c)}`}${more && c.on !== undefined ? `. ${more} MORE THAT DAY` : ''}`, ww = width(when, TINY) + 8;
    box({ x: pic.x + 5, y: pic.y + ph - 16, w: ww, h: 11 }, '#f8f8e8', INK, { round: 1 }); tiny(when, pic.x + 9, pic.y + ph - 13, INK);
    // what always stays, and everybody at once
    const y2 = land ? pic.y + ph + 4 : r.y + r.h - foot - low, go = this.queue.filter((q) => this.all.find((p) => p.c === q)!.spare).length, all = this.queue.length;
    if (alwaysKeep(this.a, r.x, y2, pw)) { this.save(); sfx('tick'); }
    if (button('sort-rest', { x: r.x, y: y2 + 15, w: pw, h: 18 }, `SORT ALL ${all}: ${go} FOR THE SHOP, ${all - go} STAY`, { tiny: true, col: '#48906c' })) { this.rest(); return; }
    const x = land ? r.x + pw + 6 : r.x, w = land ? r.w - pw - 6 : r.w; let y = land ? r.y : r.y + ph + 4;
    panel({ x, y, w, h: 46 }, TYPE_INFO[s.types[0]].col); label(s.name, x + 8, y + 6, INK); tiny(`STRENGTH ${bst(s) + bonus(c)}`, x + w - 8, y + 7, DIM, { align: 'right' }); s.types.forEach((t, i) => badge(t, x + 8 + i * 41, y + 17));
    tags(o, x + 8, y + 31, w - 44); tackleIcon('coin', x + w - 34, y + 27); label(String(o.coins), x + w - 8, y + 31, '#a87010', { align: 'right' }); y += 50;
    // this one beside the biggest and the highest level of the others
    const others = rivalsOf(this.all, o), n = others.length, h = n ? 39 + n * 14 : 30; panel({ x, y, w, h }, tip === 'keep' ? KEEP : SELL);
    const many = this.all.filter((q) => q.c.sp === c.sp).length - 1; label({ only: many ? 'The last one, the others are for sale.' : 'The only one of its kind you have.', both: 'Your biggest, with the highest level.', big: 'Your biggest one.', top: 'Your highest level.', best: 'Your best fighter of its kind.', '': n > 1 ? 'You have a bigger one and a higher level.' : n ? 'You have a better one.' : 'You have another one.' }[o.stays], x + 8, y + 7, INK);
    if (n) {
      const col = [x + 8, x + w * 0.5, x + w * 0.76, x + w - 8], rows = [o, ...others], kg = Math.max(...rows.map((q) => q.c.kg)), lv = Math.max(...rows.map((q) => q.c.lv));
      rows.forEach((p, i) => { const Y = y + 21 + i * 14; if (!i) { g.fillStyle = 'rgba(80,120,160,0.12)'; g.fillRect(x + 4, Y - 3, w - 8, 13); } tiny(i ? (p.team ? 'IN YOUR TEAM' : n > 1 ? (i > 1 ? 'TOP LEVEL ONE' : 'BIGGEST ONE') : 'YOUR OTHER ONE') : 'THIS ONE', col[0], Y + 1, i ? DIM : INK); tiny(`LV${p.c.lv}`, col[1], Y + 1, p.c.lv === lv ? GOOD : INK, { align: 'center' }); label(weightText(p.c.kg), col[2], Y, p.c.kg === kg ? GOOD : INK, { align: 'center' }); tiny(`${Math.round(share(p.c) * 100)}%`, col[3], Y + 1, DIM, { align: 'right' }); });
    } else tiny(`LV${c.lv}, ${weightText(c.kg)}, ${sizeText(c.m)}`, x + 8, y + 18, DIM);
    // left for the shop, right to keep
    const y1 = r.y + r.h - foot, half = Math.floor((w - 4) / 2), hint = (bx: number): void => { box({ x: bx + half - 27, y: y1 - 5, w: 23, h: 10 }, '#f8f0a0', INK, { round: 1 }); tiny('TIP', bx + half - 15, y1 - 2, INK, { align: 'center' }); };
    const ask = this.sure === c, why = ask ? this.risk(c) : '';
    if (button('sort-sell', { x, y: y1, w: half, h: 38 }, ask ? 'Sure?' : 'For the shop', { col: ask ? '#d02c2c' : SELL, sub: why ? { only: 'YOUR ONLY ONE!', big: 'YOUR BIGGEST!', top: 'YOUR TOP LEVEL!' }[why] : `+${o.coins} COIN${o.coins > 1 ? 'S' : ''}` })) this.decide('sell');
    else if (button('sort-keep', { x: x + w - half, y: y1, w: half, h: 38 }, 'Keep it', { col: KEEP, sub: 'GETS A STAR' })) this.decide('keep');
    hint(tip === 'sell' ? x : x + w - half);
    if (button('sort-undo', { x, y: y1 + 42, w: half, h: 19 }, 'UNDO', { tiny: true, col: '#5c6c94', off: !this.past.length })) this.undo();
    else if (button('sort-later', { x: x + w - half, y: y1 + 42, w: half, h: 19 }, 'DECIDE LATER', { tiny: true, col: '#5c6c94' })) this.decide('later');
  }
  /** Nobody left: what became of them, and the way to the shop. */
  private end(): void {
    const { a } = this, past = this.past.flat(), r = area(view.land ? 360 : 300), kept = past.filter((p) => p.as === 'keep').length, sale = this.all.filter((o) => o.c.sell && !o.team), sum = sale.reduce((n, o) => n + o.coins, 0), later = past.filter((p) => p.as === 'later').length, stay = past.filter((p) => p.as === 'stay').length;
    const line = wrap(!past.length && !sale.length ? 'Nothing to sort. Every fish in your pond is decided about. New ones wait here after you catch them.' : `All sorted!${kept ? ` You keep ${kept}.` : ''}${stay ? ` ${stay} ${stay > 1 ? 'stay' : 'stays'}: your only ones and your best ones.` : ''}${later ? ` You will decide about ${later} later.` : ''}${sale.length ? ` ${sale.length} ${sale.length > 1 ? 'wait' : 'waits'} for the shop.` : ''}`, r.w - 40); let y = r.y + 6;
    panel({ x: r.x, y, w: r.w, h: 16 + line.length * 11 }, '#48a068'); star(r.x + 10, y + 9, true); line.forEach((q, i) => label(q, r.x + 28, y + 9 + i * 11, INK)); y += 22 + line.length * 11;
    if (sale.length) {
      const per = Math.floor((r.w - 12) / 34), show = sale.slice(0, per * 3), h = Math.ceil(show.length / per) * 27 + 10; panel({ x: r.x, y, w: r.w, h }, SELL); show.forEach((o, i) => drawIcon(o.c.sp, r.x + 6 + (i % per) * 34, y + 5 + Math.floor(i / per) * 27, this.t + i)); y += h + 6;
      if (button('sort-shop', { x: r.x, y, w: r.w, h: 32 }, 'To the shop', { col: '#d8703c', sub: `${sale.length} FISH, ${sum} COINS, OR MAKE BAIT` })) { const { done } = this; go(new ShopScene(done, 'sell', sale.map((o) => a.tank.indexOf(o.c)))); return; } y += 37;
    }
    if (button('sort-done', { x: r.x, y, w: r.w, h: 26 }, 'Back to the pond', { col: '#48906c' })) { this.done(); return; }
    if (past.length && button('sort-undo', { x: r.x, y: y + 31, w: r.w, h: 19 }, this.past.at(-1)!.length > 1 ? 'UNDO SORTING THEM ALL' : 'UNDO THE LAST ONE', { tiny: true, col: '#5c6c94' })) this.undo();
  }
}
