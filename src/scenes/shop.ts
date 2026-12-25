// The tackle shop: bait, lures and hooks for coins, and coins or bait for old fish.
import { asBait, add, buy, buyRod, friend, goods, later, price, wanted } from '../battle/bag.ts';
import { count, needs, rarity, rodOf, waysOf, weightText, type Angler, type Caught } from '../battle/fishing.ts';
import { DEX } from '../battle/mon.ts';
import { losing, lossText, own, type Own } from '../battle/pond.ts';
import { sfx } from '../audio.ts';
import { FISH } from '../data/dex.ts';
import { CHUM, HOOKS, RODS, SPOT_BY, TACKLE, TACKLE_BY, WIRE, shelfOf } from '../data/tackle.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { boards, shopRoom } from '../gfx/rooms.ts';
import { tackleIcon } from '../gfx/shore.ts';
import { DIM, INK, box, button, clipped, g, header, hot, label, outline, panel, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { loadAngler, saveAngler } from '../save.ts';
import type { Scene } from './app.ts';
import { star } from './pond.ts';
import { Scroll, area, drawIcon } from './widgets.ts';

const INFO: Record<string, { name: string; about: string }> = { wire: WIRE, chum: CHUM, ...Object.fromEntries(HOOKS.map((h) => [h.id, { name: `${h.name} hook`, about: h.about }])) };
type Tab = 'bait' | 'plastics' | 'lures' | 'hooks' | 'rod' | 'sell';
const TABS: [Tab, string][] = [['bait', 'BAIT'], ['plastics', 'PLASTICS'], ['lures', 'LURES'], ['hooks', 'HOOKS'], ['rod', 'ROD'], ['sell', 'OLD FISH']];
const shelf = (id: string): Tab => (!TACKLE_BY[id] ? (id === 'chum' ? 'bait' : 'hooks') : shelfOf(id) === 'LURE' ? 'lures' : shelfOf(id) === 'PLASTIC' ? 'plastics' : 'bait');
/** What the keeper says about each shelf. */
const SAY: Record<Tab, string> = { bait: 'Every bite uses one up. You can find some at the water, too.', plastics: 'Soft ones go on a hook. Every fish you catch tears one up.', lures: 'They last for years, until your line breaks.', hooks: 'For bait and plastics. Lures come with their own.', rod: 'One rod is all you need. I make it cast farther and hold more fish.', sell: 'Too many fish at home? I buy the spares.' };
const nameOf = (id: string): string => INFO[id]?.name ?? TACKLE_BY[id].name;

/** Why a fish matters, in a corner of its picture: the only one, the biggest, the highest level. */
function corner(o: Own, x: number, y: number): void { for (const [on, s, c] of [[o.only, 'ONLY', '#d05048'], [o.big, 'BIG', '#2c8c68'], [o.strong, 'LV', '#8868b0']] as [boolean, string, string][]) if (on) { const w = width(s, TINY) + 3; g.fillStyle = c; g.fillRect(x, y, w, 7); tiny(s, x + 2, y + 1, '#ffffff'); x += w + 1; } }

/** What lies in the cupboard: all lures, soft ones first. */
const WARES = TACKLE.filter((k) => k.kind === 'LURE').map((k) => k.id);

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
  /** The fish of your pond in the order they are shown: spares first, keepers last. */
  private old: Own[] = [];
  /** lures that are not sold yet */
  private shut = new Set(later(this.a).map((k) => k.id));
  /** `take`: fish of your pond that are picked from the start, by their place in it. */
  constructor(done: () => void, tab: Tab = 'bait', take: number[] = []) { this.done = done; this.tab = tab; for (const i of take) if (this.a.tank[i]) this.picked.add(this.a.tank[i]); this.sort(); }
  private sort(): void { const k = (o: Own): number => (o.kept || !o.coins ? 2 : o.spare ? 0 : 1); this.old = own(this.a).filter((o) => !o.team).sort((p, q) => k(p) - k(q) || q.coins - p.coins); }
  frame(dt: number): void {
    this.t += dt;
    const { a, tab } = this, land = view.land, full = area(land ? 480 : 320), side = land ? Math.round(Math.min(172, full.w * 0.37)) : full.w, said = wrap((tab !== 'sell' && this.msg) || SAY[tab], side - 18), textH = 11 + said.length * 10, picH = land ? full.h - textH : 72;
    const r: Rect = land ? { ...full, x: full.x + side + 6, w: full.w - side - 6 } : { ...full, y: full.y + picH + textH + 4, h: full.h - picH - textH - 4 }, pad = (r.w - 3 * (TABS.length - 1) - TABS.reduce((n, [, s]) => n + width(s, TINY), 0)) / TABS.length, next = RODS[rodOf(a)];
    boards('shop');
    const back = header('Tackle shop', '#a86c28'), n = String(a.coins ?? 0), cw = width(n) + 24;
    box({ x: view.w - view.right - cw - 4, y: view.top + 3, w: cw, h: 16 }, '#f8f8e8', INK); tackleIcon('coin', view.w - view.right - cw - 1, view.top + 4); label(n, view.w - view.right - cw + 15, view.top + 7, INK);
    box({ x: full.x, y: full.y, w: side, h: picH + textH }, '#c87838', INK, { round: 3 }); g.fillStyle = INK; g.fillRect(full.x + 2, full.y + 2, side - 4, picH); // the shop itself, and what the keeper has to say
    shopRoom({ x: full.x + 3, y: full.y + 3, w: side - 6, h: picH - 3 }, this.t, WARES.map((k) => [k, !this.shut.has(k)]));
    box({ x: full.x + 2, y: full.y + picH, w: side - 4, h: textH - 2 }, '#fffdf4', INK, { round: 2 }); said.forEach((q, i) => label(q, full.x + 9, full.y + picH + 5 + i * 10, INK));
    let tx = r.x; // as wide as its word; green when there is money for a better rod
    TABS.forEach(([k, name]) => { const x = Math.round(tx), w = Math.round((tx += width(name, TINY) + pad)) - x; tx += 3; if (button(`tab-${k}`, { x, y: r.y, w, h: 20 }, name, { tiny: true, col: tab === k ? '#d8703c' : k === 'rod' && next && (a.coins ?? 0) >= next.price ? '#48a068' : '#98788c' })) { this.tab = k; this.sc.y = 0; this.msg = ''; } });
    const q: Rect = { x: r.x, y: r.y + 24, w: r.w, h: r.h - 24 };
    if (this.tab === 'sell') this.selling(q); else if (this.tab === 'rod') this.rods(q); else this.buying(q);
    if (back) this.done();
  }
  private buying(r: Rect): void {
    const { a } = this, cols = 1, w = r.w - 5, h = 42, list = goods(a).filter((k) => shelf(k.id) === this.tab), locked = later(a).filter((k) => shelf(k.id) === this.tab);
    clipped(r, () => {
      const y0 = r.y - Math.round(this.sc.y);
      list.forEach((k, i) => {
        const q: Rect = { x: r.x + (i % cols) * (w + 4), y: y0 + Math.floor(i / cols) * (h + 3), w, h }, have = count(a, k.id), poor = (a.coins ?? 0) < k.price || have >= 99, name = nameOf(k.id);
        box(q, '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.16)' }); tackleIcon(k.id, q.x + 7, q.y + 14); label(name, q.x + 26, q.y + 5, INK);
        tiny(have > 1e6 ? 'NEVER RUNS OUT' : `YOU HAVE ${have}`, q.x + w - 58, q.y + 6, have ? DIM : '#a03828', { align: 'right' });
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
  /** Your rod, the next one up, and what comes after that. */
  private rods(r: Rect): void {
    const { a } = this, mine = rodOf(a), cols = 1, w = r.w - 5, h = 46;
    const rest = RODS.length - mine - 1, y1 = Math.ceil(Math.min(2, RODS.length - mine + 1) / cols) * (h + 3);
    clipped(r, () => {
      const y0 = r.y - Math.round(this.sc.y);
      for (let n = mine; n <= RODS.length; n++) {
        const k = RODS[n - 1], i = n - mine, big = i < 2, j = big ? i : i - 2, q: Rect = { x: r.x + (j % cols) * (w + 4), y: y0 + (big ? Math.floor(j / cols) * (h + 3) : y1 + Math.floor(j / cols) * 27), w, h: big ? h : 24 }, more = `${FISH.filter((f) => needs(f) === n).length} MORE KINDS`;
        box(q, !i ? '#bce4f0' : big ? '#f4f4ea' : '#b8a898', INK, { lo: big ? 'rgba(40,60,100,0.16)' : 'rgba(40,40,60,0.2)' }); if (!big) g.globalAlpha = 0.6; tackleIcon(`rod${n}`, q.x + 7, q.y + (big ? 15 : 5)); g.globalAlpha = 1;
        label(`${n} ${k.name}`, q.x + 26, q.y + (big ? 6 : 4), big ? INK : '#584838');
        if (!big) { tiny(more, q.x + 26, q.y + 14, '#6c5844'); tackleIcon('coin', q.x + w - 46, q.y + 5); label(String(k.price), q.x + w - 30, q.y + 8, '#584838'); continue; }
        wrap(k.about.toUpperCase(), w - (i ? 92 : 34), TINY).slice(0, 2).forEach((s, z) => tiny(s, q.x + 26, q.y + 17 + z * 7, DIM));
        if (!i) { tiny(rest < 0 ? 'THE BEST THERE IS' : 'YOUR ROD', q.x + w - 7, q.y + 7, '#2c6c98', { align: 'right' }); continue; }
        const poor = (a.coins ?? 0) < k.price, b: Rect = { x: q.x + w - 54, y: q.y + 7, w: 49, h: h - 15 };
        tiny(more, q.x + 26, q.y + 35, '#2c7c58');
        if (button('buy-rod', b, '', { col: poor ? '#98a4b0' : '#48a068', off: poor, clip: r }) && buyRod(a)) { saveAngler(a); sfx('shine'); this.msg = `The ${k.name} is yours! ${more.toLowerCase()} are within reach.`; }
        tiny('UPGRADE', b.x + b.w / 2, b.y + 7, '#ffffff', { align: 'center' }); tackleIcon('coin', b.x + 6, b.y + 13); label(String(k.price), b.x + 21, b.y + 16, '#ffffff');
      }
    });
    this.sc.run(r, y1 + Math.max(0, Math.ceil(rest / cols)) * 27);
  }
  private selling(r: Rect): void {
    const { a, picked } = this, want = wanted(a), foot = 30, y1 = r.y + r.h - foot, land = view.land;
    const where = waysOf(want).at.map((s) => SPOT_BY[s].name)[0], bannerH = 34;
    panel({ x: r.x, y: r.y, w: r.w, h: bannerH }, '#d8a030'); drawIcon(want.id, r.x + 5, r.y + 4, this.t); label(`Wanted today: ${want.name}`, r.x + 41, r.y + 7, INK); tiny(this.msg ? this.msg.toUpperCase() : `THREE TIMES THE PRICE. LIVES IN ${where.toUpperCase()}`, r.x + 41, r.y + 20, this.sure ? '#d02c2c' : this.msg ? '#2c7c58' : DIM);
    const y0 = r.y + bannerH + 4, { old } = this, twice = old.filter((o) => o.spare).map((o) => o.c);
    tiny(old.length ? 'TAP FISH FROM YOUR POND' : 'SPARE FISH IN YOUR POND CAN BE USED HERE', r.x + 2, y0 + 5, '#ffffff'); 
    if (twice.length && button('twice', { x: r.x + r.w - 82, y: y0, w: 82, h: 15 }, `PICK SPARES (${twice.length})`, { tiny: true, col: '#8868b0' })) { this.sure = false; if (twice.every((c) => picked.has(c))) picked.clear(); else for (const c of twice) picked.add(c); }
    const box2: Rect = { x: r.x, y: y0 + 18, w: r.w, h: y1 - y0 - 22 }, per = Math.floor((r.w - 4) / 44), cw = Math.floor((r.w - 4 - (per - 1) * 3) / per);
    clipped(box2, () => {
      const top = box2.y - Math.round(this.sc.y);
      old.forEach((o, i) => {
        const m = o.c, q: Rect = { x: r.x + (i % per) * (cw + 3), y: top + Math.floor(i / per) * 46, w: cw, h: 43 };
        if (q.y > box2.y + box2.h || q.y + 43 < box2.y) return;
        const pal = friend(DEX[m.sp]), no = pal || o.kept, b = no ? null : hot(`old-${i}`, q, box2), on = picked.has(m);
        box(q, on ? '#fcd890' : b?.held ? '#dce8ec' : pal ? '#c8d0d0' : o.kept ? '#e8dcb0' : '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.16)' });
        drawIcon(m.sp, q.x + (cw - 32) / 2, q.y + 1, this.t + i); if (o.kept) star(q.x + cw - 12, q.y + 3, true); else if (!pal && (o.only || o.big || o.strong)) corner(o, q.x + 2, q.y + 2); tiny(weightText(m.kg), q.x + cw / 2, q.y + 26, DIM, { align: 'center' }); tiny(pal ? 'FRIEND' : o.kept ? 'KEEPER' : `${o.coins}`, q.x + cw / 2, q.y + 34, pal ? '#a04870' : o.kept ? '#8c6818' : m.sp === want.id ? '#c05028' : '#a87010', { align: 'center' });
        if (on) { g.strokeStyle = '#d8703c'; g.lineWidth = 2; g.strokeRect(q.x + 1, q.y + 1, cw - 2, 41); }
        if (b?.focus) outline(q);
        if (b?.hit) { if (this.sure) this.msg = ''; this.sure = false; if (on) picked.delete(m); else picked.add(m); }
      });
    });
    this.sc.run(box2, Math.ceil(old.length / per) * 46);
    const list = [...picked], sum = list.reduce((t, c) => t + price(a, c), 0), bait: Record<string, number> = {}; for (const c of list) for (const b of asBait(c)) bait[b.id] = (bait[b.id] ?? 0) + b.n;
    const w = Math.floor((r.w - 4) / 2), away = (): void => { a.tank = a.tank.filter((c) => !picked.has(c)); picked.clear(); this.sure = false; saveAngler(a); this.sort(); }, lost = lossText(losing(a, picked)), rare = old.find((o) => picked.has(o.c) && !o.spare && rarity(DEX[o.c.sp]) > 2), risk = lost || (rare ? `a rare ${DEX[rare.c.sp].name}` : ''); // other spares never need a second thought
    const ask = (id: string, x: number, name: string, sub: string, col: string, f: () => void): void => { if (button(id, { x, y: y1, w, h: foot - 2 }, name, { tiny: true, col: list.length ? col : '#98a4b0', off: !list.length, sub })) { if (risk && !this.sure) { this.sure = true; this.msg = `With ${risk}! Tap again to go on`; } else f(); } };
    const got = Object.entries(bait).map(([id, n]) => `${n} ${id === 'cut' ? 'CUT' : id === 'chum' ? 'CHUM' : 'MINNOW'}`).join(', ');
    ask('sell', r.x, list.length ? `SELL ${list.length}` : 'SELL', list.length ? `+${sum} COINS` : 'PICK SOME FISH', '#48a068', () => { a.coins = (a.coins ?? 0) + sum; this.msg = `Sold for ${sum} coins`; away(); sfx('shine'); });
    ask('bait', r.x + w + 4, land || list.length < 1 ? 'MAKE BAIT' : `BAIT FROM ${list.length}`, list.length ? `+${got}` : 'OR A CHUM BUCKET', '#b0586c', () => { for (const [id, n] of Object.entries(bait)) add(a, id, n); this.msg = `Made ${got.toLowerCase().replace(' cut', ' cut bait')}`; away(); sfx('slash'); });
  }
}
