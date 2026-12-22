// The tackle shop: bait, lures and hooks for coins, and coins or bait for old fish.
import { asBait, add, buy, friend, goods, later, price, wanted } from '../battle/bag.ts';
import { count, rarity, waysOf, type Angler, type Caught } from '../battle/fishing.ts';
import { DEX } from '../battle/mon.ts';
import { sfx } from '../audio.ts';
import { CHUM, HOOKS, SHELVES, SPOT_BY, TACKLE_BY, WIRE, shelfOf } from '../data/tackle.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { tackleIcon } from '../gfx/shore.ts';
import { DIM, INK, box, button, clipped, g, header, hot, label, outline, panel, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { loadAngler, saveAngler } from '../save.ts';
import type { Scene } from './app.ts';
import { Scroll, area, drawIcon, pageBg } from './widgets.ts';

const INFO: Record<string, { name: string; about: string }> = { wire: WIRE, chum: CHUM, ...Object.fromEntries(HOOKS.map((h) => [h.id, { name: `${h.name} hook`, about: h.about }])) };
type Tab = 'bait' | 'plastics' | 'lures' | 'hooks' | 'sell';
const TABS: [Tab, string][] = [['bait', 'BAIT'], ['plastics', 'PLASTICS'], ['lures', 'LURES'], ['hooks', 'HOOKS'], ['sell', 'OLD FISH']];
const shelf = (id: string): Tab => (!TACKLE_BY[id] ? (id === 'chum' ? 'bait' : 'hooks') : shelfOf(id) === 'LURE' ? 'lures' : shelfOf(id) === 'PLASTIC' ? 'plastics' : 'bait');
const NOTE: Record<Exclude<Tab, 'sell'>, string> = { bait: 'Every bite uses one up. You can also find it at the water.', plastics: SHELVES.PLASTIC.about, lures: SHELVES.LURE.about, hooks: 'For bait and plastics. Lures come with their own.' };
const nameOf = (id: string): string => INFO[id]?.name ?? TACKLE_BY[id].name;

export class ShopScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private a: Angler = loadAngler();
  private sc = new Scroll();
  private tab: Tab;
  private picked = new Set<Caught>();
  private sure = false;
  private msg = '';
  private done: () => void;
  constructor(done: () => void, tab: Tab = 'bait') { this.done = done; this.tab = tab; }
  frame(dt: number): void {
    this.t += dt;
    const { a, tab } = this, r = area(view.land ? 480 : 320), tw = Math.floor((r.w - 3 * (TABS.length - 1)) / TABS.length);
    pageBg(this.t, '#d8a860', '#6c3c48');
    const back = header('Tackle shop', '#a86c28'), n = String(a.coins ?? 0), cw = width(n) + 24;
    box({ x: view.w - view.right - cw - 4, y: view.top + 3, w: cw, h: 16 }, '#f8f8e8', INK); tackleIcon('coin', view.w - view.right - cw - 1, view.top + 4); label(n, view.w - view.right - cw + 15, view.top + 7, INK);
    TABS.forEach(([k, name], i) => { if (button(`tab-${k}`, { x: r.x + i * (tw + 3), y: r.y, w: tw, h: 20 }, name, { tiny: true, col: tab === k ? '#d8703c' : '#98788c' })) { this.tab = k; this.sc.y = 0; this.msg = ''; } });
    const q: Rect = { x: r.x, y: r.y + 24, w: r.w, h: r.h - 24 };
    if (this.tab === 'sell') this.selling(q); else this.buying(q);
    if (back) this.done();
  }
  private buying(r: Rect): void {
    const { a } = this, cols = view.land ? 2 : 1, w = Math.floor((r.w - 5 - (cols - 1) * 4) / cols), h = 42, list = goods(a).filter((k) => shelf(k.id) === this.tab), locked = later(a).filter((k) => shelf(k.id) === this.tab);
    const note = wrap(NOTE[this.tab as Exclude<Tab, 'sell'>].toUpperCase(), r.w - 8, TINY), top = note.length * 8 + 3; note.forEach((s, i) => tiny(s, r.x + 4, r.y + 2 + i * 8, '#ffffff', { shadow: '#6c3c20' })); r = { ...r, y: r.y + top, h: r.h - top };
    clipped(r, () => {
      const y0 = r.y - Math.round(this.sc.y);
      list.forEach((k, i) => {
        const q: Rect = { x: r.x + (i % cols) * (w + 4), y: y0 + Math.floor(i / cols) * (h + 3), w, h }, have = count(a, k.id), poor = (a.coins ?? 0) < k.price || have >= 99, name = nameOf(k.id);
        box(q, '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.16)' }); tackleIcon(k.id, q.x + 7, q.y + 14); label(name, q.x + 26, q.y + 5, INK);
        tiny(`YOU HAVE ${have}`, q.x + w - 58, q.y + 6, have ? DIM : '#a03828', { align: 'right' });
        wrap((INFO[k.id]?.about ?? TACKLE_BY[k.id].about).toUpperCase(), w - 92, TINY).slice(0, 3).forEach((s, j) => tiny(s, q.x + 26, q.y + 16 + j * 7, DIM));
        const b: Rect = { x: q.x + w - 54, y: q.y + 5, w: 49, h: h - 11 };
        if (button(`buy-${k.id}`, b, '', { col: poor ? '#98a4b0' : '#48a068', off: poor, clip: r })) { buy(a, k.id); saveAngler(a); sfx('shine'); }
        tiny(`${k.n} FOR`, b.x + b.w / 2, b.y + 7, '#ffffff', { align: 'center' }); tackleIcon('coin', b.x + 8, b.y + 13); label(String(k.price), b.x + 24, b.y + 16, '#ffffff');
      });
      const y1 = y0 + Math.ceil(list.length / cols) * (h + 3); // what is worth beating the next rival for
      locked.forEach((k, i) => {
        const q: Rect = { x: r.x + (i % cols) * (w + 4), y: y1 + Math.floor(i / cols) * 27, w, h: 24 };
        box(q, '#b8a898', INK, { lo: 'rgba(40,40,60,0.2)' }); g.globalAlpha = 0.55; tackleIcon(k.id, q.x + 7, q.y + 5); g.globalAlpha = 1;
        label(nameOf(k.id), q.x + 26, q.y + 4, '#584838'); tiny(`WHEN YOU HAVE BEATEN ${k.rival.toUpperCase()}`, q.x + 26, q.y + 14, '#6c5844');
      });
    });
    this.sc.run(r, (Math.ceil(list.length / cols) * (h + 3)) + Math.ceil(locked.length / cols) * 27);
  }
  private selling(r: Rect): void {
    const { a, picked } = this, want = wanted(a), foot = 30, y1 = r.y + r.h - foot, land = view.land;
    const where = waysOf(want).at.map((s) => SPOT_BY[s].name)[0], bannerH = 34;
    panel({ x: r.x, y: r.y, w: r.w, h: bannerH }, '#d8a030'); drawIcon(want.id, r.x + 5, r.y + 4, this.t); label(`Wanted today: ${want.name}`, r.x + 41, r.y + 7, INK); tiny(this.msg ? this.msg.toUpperCase() : `THREE TIMES THE PRICE. LIVES IN ${where.toUpperCase()}`, r.x + 41, r.y + 20, this.msg ? '#2c7c58' : DIM);
    const y0 = r.y + bannerH + 4, best = new Map<string, Caught>(); for (const c of [...a.team, ...a.tank]) if (!best.has(c.sp) || best.get(c.sp)!.lv < c.lv) best.set(c.sp, c);
    const twice = a.tank.filter((c) => best.get(c.sp) !== c && !friend(DEX[c.sp]));
    tiny(a.tank.length ? 'TAP FISH FROM YOUR TANK' : 'SPARE FISH IN YOUR TANK CAN BE USED HERE', r.x + 2, y0 + 5, '#ffffff');
    if (twice.length && button('twice', { x: r.x + r.w - 82, y: y0, w: 82, h: 15 }, `PICK DOUBLES (${twice.length})`, { tiny: true, col: '#8868b0' })) { this.sure = false; if (twice.every((c) => picked.has(c))) picked.clear(); else for (const c of twice) picked.add(c); }
    const box2: Rect = { x: r.x, y: y0 + 18, w: r.w, h: y1 - y0 - 22 }, per = Math.floor((r.w - 4) / 44), cw = Math.floor((r.w - 4 - (per - 1) * 3) / per);
    clipped(box2, () => {
      const top = box2.y - Math.round(this.sc.y);
      a.tank.forEach((m, i) => {
        const q: Rect = { x: r.x + (i % per) * (cw + 3), y: top + Math.floor(i / per) * 46, w: cw, h: 43 };
        if (q.y > box2.y + box2.h || q.y + 43 < box2.y) return;
        const pal = friend(DEX[m.sp]), b = pal ? null : hot(`old-${i}`, q, box2), on = picked.has(m);
        box(q, on ? '#fcd890' : b?.held ? '#dce8ec' : pal ? '#c8d0d0' : '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.16)' });
        drawIcon(m.sp, q.x + (cw - 32) / 2, q.y + 1, this.t + i); tiny(`LV${m.lv}`, q.x + cw / 2, q.y + 26, DIM, { align: 'center' }); tiny(pal ? 'FRIEND' : `${price(a, m)}`, q.x + cw / 2, q.y + 34, pal ? '#a04870' : m.sp === want.id ? '#c05028' : '#a87010', { align: 'center' });
        if (on) { g.strokeStyle = '#d8703c'; g.lineWidth = 2; g.strokeRect(q.x + 1, q.y + 1, cw - 2, 41); }
        if (b?.focus) outline(q);
        if (b?.hit) { this.sure = false; if (on) picked.delete(m); else picked.add(m); }
      });
    });
    this.sc.run(box2, Math.ceil(a.tank.length / per) * 46);
    const list = [...picked], sum = list.reduce((t, c) => t + price(a, c), 0), bait: Record<string, number> = {}; for (const c of list) for (const b of asBait(c)) bait[b.id] = (bait[b.id] ?? 0) + b.n;
    const w = Math.floor((r.w - 4) / 2), away = (): void => { a.tank = a.tank.filter((c) => !picked.has(c)); picked.clear(); this.sure = false; saveAngler(a); }, rare = list.some((c) => rarity(DEX[c.sp]) > 2);
    const ask = (id: string, x: number, name: string, sub: string, col: string, f: () => void): void => { if (button(id, { x, y: y1, w, h: foot - 2 }, name, { tiny: true, col: list.length ? col : '#98a4b0', off: !list.length, sub })) { if (rare && !this.sure) { this.sure = true; this.msg = 'A rare one is among them. Tap again to go on'; } else f(); } };
    const got = Object.entries(bait).map(([id, n]) => `${n} ${id === 'cut' ? 'CUT BAIT' : id === 'chum' ? 'CHUM' : 'MINNOW'}`).join(', ');
    ask('sell', r.x, list.length ? `SELL ${list.length}` : 'SELL', list.length ? `+${sum} COINS` : 'PICK SOME FISH', '#48a068', () => { a.coins = (a.coins ?? 0) + sum; this.msg = `Sold for ${sum} coins`; away(); sfx('shine'); });
    ask('bait', r.x + w + 4, land || list.length < 1 ? 'MAKE BAIT' : `BAIT FROM ${list.length}`, list.length ? `+${got}` : 'OR A CHUM BUCKET', '#b0586c', () => { for (const [id, n] of Object.entries(bait)) add(a, id, n); this.msg = `Made ${got.toLowerCase()}`; away(); sfx('slash'); });
  }
}
