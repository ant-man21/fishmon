// What you caught: its size, whether it is a first or a record, and keep it or not.
import { NEW_KIND, friend, price } from '../battle/bag.ts';
import { CAST_MINUTES, TANK, local, timeAt, rarity, sizeText, weightText, type Angler, type Caught } from '../battle/fishing.ts';
import { DEX, bonus, bst } from '../battle/mon.ts';
import { jot } from '../battle/log.ts';
import { against, trophy } from '../battle/pond.ts';
import { snap, worth } from '../battle/photos.ts';
import { cry } from '../audio.ts';
import { placeOf } from '../data/places.ts';
import { ITEMS } from '../data/items.ts';
import { TYPE_INFO } from '../data/types.ts';
import { backdrop } from '../gfx/backdrop.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { tackleIcon } from '../gfx/shore.ts';
import { fish, ready, silhouette } from '../gfx/sprites.ts';
import { DIM, INK, badge, box, button, clipped, g, header, label, panel, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { recordCatch, saveAngler } from '../save.ts';
import { MyFishScene } from './pond.ts';
import { PhotoScene } from './photos.ts';
import { go, type Scene } from './app.ts';
import { EntryScene } from './dex.ts';
import { WaterScene } from './water.ts';
import { area, pageBg } from './widgets.ts';

/** Something is on land, or tagged. A big one gets its picture taken first. */
export function landed(a: Angler, c: Caught, note = '', next: Caught | null = null, said = ''): void {
  const s = new CatchScene(a, c, undefined, note, next, said); // this also writes it down
  if (!worth(c, s.first)) { go(s); return; }
  const p = snap(a, c, a.bait === 'dive'); saveAngler(a); go(new PhotoScene(p, trophy(c) ? 'TROPHY!' : 'YOUR FIRST ONE!', () => go(s)));
}
export class CatchScene implements Scene {
  music = 'win';
  private t = 0;
  private show = 0;
  private a: Angler;
  private c: Caught;
  readonly first: 'new' | 'best' | '';
  private note: string;
  /** a second tap before the only one of its kind goes */
  private sure = '';
  /** coins for a kind you never caught before */
  private prize: number;
  /** the other one that was on the rig, and what became of the first */
  private next: Caught | null;
  private said: string;
  /** `note` is something to say afterwards, such as that the bait ran out. */
  constructor(a: Angler, c: Caught, first?: 'new' | 'best' | '', note = '', next: Caught | null = null, said = '') {
    this.a = a; this.c = c; this.note = note; this.next = next; this.said = said; this.first = first ?? recordCatch(c.sp, c.m, c.kg); this.prize = this.first === 'new' ? rarity(DEX[c.sp]) * NEW_KIND : 0;
    if (first === undefined) { a.coins = (a.coins ?? 0) + this.prize; jot(a, c.sp, { bait: a.bait, time: timeAt(a.clock - CAST_MINUTES), spot: a.spot, place: placeOf(a.spot, a.place?.[a.spot]).id }); saveAngler(a); }
  }
  frame(dt: number): void {
    this.t += dt;
    const { a, c } = this, s = DEX[c.sp], dive = a.bait === 'dive', land = view.land, r = area(land ? 420 : 300);
    pageBg(this.t, '#58b0b8', '#1c4c78');
    header(this.next ? 'Two at once! The first:' : this.said ? 'And the second one:' : this.first === 'new' ? 'A new kind of fish!' : dive ? 'You tagged a fish!' : 'You caught a fish!', '#2c7c58', false);
    if (ready(c.sp, 'front')) { if (!this.show) cry(c.sp, s.m); this.show += dt; }
    const pw = land ? Math.round(r.w * 0.5) : r.w, ph = land ? r.h : Math.min(140, Math.round(r.h * 0.42)), pic: Rect = { x: r.x, y: r.y, w: pw, h: ph };
    box(pic, '#1c4478');
    clipped({ x: pic.x + 2, y: pic.y + 2, w: pw - 4, h: ph - 4 }, () => {
      g.save(); g.translate(pic.x + 2, pic.y + 2);
      backdrop(placeOf(a.spot, a.place?.[a.spot]).look, pw - 4, ph - 4, this.t);
      const mx = (pw - 4) / 2, my = (ph - 4) / 2;
      for (let i = 0; i < 14; i++) { const an = (i / 14) * 6.283 + this.t * 0.4; g.fillStyle = i % 2 ? 'rgba(255,255,255,0.13)' : 'rgba(255,240,160,0.18)'; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + Math.cos(an) * 260, my + Math.sin(an) * 260); g.lineTo(mx + Math.cos(an + 0.22) * 260, my + Math.sin(an + 0.22) * 260); g.fill(); }
      const f = fish(c.sp, 'front', this.t * 0.9);
      if (f && this.show) { const x = Math.round(mx - f.width / 2), y = Math.round(my - f.height / 2 + Math.sin(this.t * 2) * 2), k = 1 - this.show / 0.5; g.drawImage(f, x, y); if (k > 0) { g.globalAlpha = k; g.drawImage(silhouette(f, '#ffffff'), x, y); g.globalAlpha = 1; } }
      g.restore();
    });
    if (this.first) { const txt = this.first === 'new' ? 'NEW!' : 'YOUR BIGGEST!', w = this.first === 'new' ? 28 : 62; if (this.prize) { const n = `+${this.prize}`; box({ x: pic.x + pic.w - 44, y: pic.y + 6, w: 38, h: 15 }, '#f8f8e8', INK, { round: 1 }); tackleIcon('coin', pic.x + pic.w - 43, pic.y + 7); label(n, pic.x + pic.w - 28, pic.y + 10, '#a87010'); } box({ x: pic.x + 6, y: pic.y + 6, w, h: 13 }, '#e84838', '#ffffff', { round: 1 }); tiny(txt, pic.x + 6 + w / 2, pic.y + 10, '#ffffff', { align: 'center' }); }
    const { n: many, big, top } = against(a, c), has = !many ? 'YOU HAVE NO OTHER ONE' : `${big && top ? 'BIGGER, WITH A HIGHER LEVEL' : big ? 'BIGGER' : top ? 'HIGHER LEVEL' : 'NOT AS GOOD AS'}${big || top ? ' THAN' : ''} YOUR ${many > 1 ? `OTHER ${many}` : 'OTHER ONE'}`, hw = width(has, TINY) + 8;
    box({ x: pic.x + 5, y: pic.y + ph - 16, w: hw, h: 11 }, many ? (big || top ? '#c8f0d0' : '#f8f8e8') : '#fce0a0', INK, { round: 1 }); tiny(has, pic.x + 9, pic.y + ph - 13, INK);
    const x = land ? r.x + pw + 6 : r.x, w = land ? r.w - pw - 6 : r.w, full = a.team.length >= 6;
    let y = land ? r.y : r.y + ph + 5;
    const it = c.item ? ITEMS[c.item] : null, h = 58 + (it ? 11 : 0), more = bonus(c);
    panel({ x, y, w, h }, TYPE_INFO[s.types[0]].col);
    label(s.name, x + 8, y + 7, INK); tiny(`LV ${c.lv}`, x + w - 8, y + 8, INK, { align: 'right' });
    s.types.forEach((t, i) => badge(t, x + 8 + i * 41, y + 18));
    label(`${sizeText(c.m)}, ${weightText(c.kg)}`, x + 8, y + 32, '#2c6c98'); tiny(`${Math.round((c.m / s.m) * 100)}% OF THE RECORD`, x + w - 8, y + 33, DIM, { align: 'right' });
    const all = `STRENGTH ${bst(s) + more}`; tiny(all, x + 8, y + 45, INK); tiny(more ? `${more > 0 ? '+' : ''}${more} FOR ITS SIZE` : 'USUAL FOR ITS KIND', x + 13 + width(all, TINY), y + 45, more > 0 ? '#2c7c58' : more ? '#b83828' : DIM);
    if (it) tiny(`IT WAS HOLDING: ${it.name.toUpperCase()}`, x + 8, y + 56, '#b06820');
    y += h + 5;
    const foot = 2 * 30 + 20, room = r.y + r.h - foot - y, about = wrap(local(s.dex), w - 14);
    if (room > 20 + 18) { const n = Math.min(about.length, Math.floor((room - 12) / 9)); panel({ x, y, w, h: 12 + n * 9 }); about.slice(0, n).forEach((q, i) => label(q, x + 7, y + 7 + i * 9, INK)); }
    y = r.y + r.h - foot;
    const ok = this.t > 0.5, tank = full && a.tank.length >= TANK, back = (m: string) => this.next ? landed(a, this.next, this.note, null, m) : go(new WaterScene([this.said === m ? '' : this.said, m, this.said === m ? 'So did the other one.' : '', this.note].filter(Boolean).join(' ')));
    if (button('keep', { x, y, w, h: 27 }, tank ? 'Your pond is full' : dive ? 'It joins you' : 'Keep it', { col: '#d8703c', off: tank || !ok, sub: tank ? undefined : full ? 'GOES TO YOUR POND' : 'JOINS YOUR TEAM' })) {
      c.on = a.clock; c.place = placeOf(a.spot, a.place?.[a.spot]).id;
      (full ? a.tank : a.team).push(c); saveAngler(a);
      if (full && a.tank.length === 1 && !this.next) go(new MyFishScene(() => go(new WaterScene()), 'Your team is full, so it went to your pond at home. This is where the rest of your fish live.', 'pond')); else back(full ? `${s.name} went to your pond.` : `${s.name} joined your team!`);
    }
    const pal = friend(s), half = pal ? w : Math.floor((w - 4) / 2), space = a.tank.length < TANK;
    if (!pal && button('tag', { x, y: y + 30, w: half, h: 24 }, this.sure === 'tag' ? 'Sure?' : 'For the shop', { col: this.sure === 'tag' ? '#d02c2c' : '#a86848', off: !ok || !space, sub: this.sure === 'tag' ? 'YOUR ONLY ONE!' : space ? `WORTH ${price(a, c)} COIN${price(a, c) > 1 ? 'S' : ''}` : 'YOUR POND IS FULL' })) {
      if (!many && this.sure !== 'tag') this.sure = 'tag';
      else { c.on = a.clock; c.place = placeOf(a.spot, a.place?.[a.spot]).id; c.sell = true; a.tank.push(c); saveAngler(a); back(`${s.name} waits in your pond, tagged for the shop.`); }
    }
    if (button('free', { x: x + w - half, y: y + 30, w: half, h: 24 }, this.sure === 'free' ? 'Sure?' : 'Let it go', { col: this.sure === 'free' ? '#d02c2c' : '#48a068', off: !ok, sub: this.sure === 'free' ? 'YOU HAVE NO OTHER' : undefined })) { if (!many && this.sure !== 'free') this.sure = 'free'; else back(`${s.name} swam away.`); }
    if (button('entry', { x, y: y + 57, w, h: 17 }, 'SEE IT IN THE FISHDEX', { tiny: true, col: '#a83c50', off: !ok })) go(new EntryScene(s, [s], 0, () => go(new CatchScene(a, c, this.first, this.note, this.next, this.said))));
  }
}
