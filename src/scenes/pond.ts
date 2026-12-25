// Your own fish at home: the team, the pond they swim in, and a list to find
// them again. The rules (keepers, spares, sorting) are in battle/pond.ts.
import { sfx } from '../audio.ts';
import { kinOf, KIN } from '../data/kin.ts';
import { placeOf } from '../data/places.ts';
import { SPOT_BY } from '../data/tackle.ts';
import { friend } from '../battle/bag.ts';
import { rodOf, sizeText, timeAt, weightText, type Angler, type Caught } from '../battle/fishing.ts';
import { DEX, spec } from '../battle/mon.ts';
import { ANY, SORTS, find, kinds, losing, mark, own, safeOf, share, tally, unsorted, waters, type Choice, type Find, type Own } from '../battle/pond.ts';
import { SWIMS, lengthPx } from '../art/size.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { angler, shoreBack, shoreFront, swimmer } from '../gfx/shore.ts';
import { Spray } from '../gfx/splash.ts';
import { swimming } from '../gfx/sprites.ts';
import { DIM, INK, box, button, clipped, face, g, goBack, header, hot, label, loose, mute, outline, panel, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { loadAngler, saveAngler } from '../save.ts';
import { go, type Scene } from './app.ts';
import { ShopScene } from './shop.ts';
import { SortScene } from './sorting.ts';
import { LegendsScene } from './legends.ts';
import { trophies } from '../battle/legends.ts';
import { RACK, rack } from '../gfx/trophies.ts';
import { Scroll, area, drawIcon, monRow, pageBg, summary } from './widgets.ts';

export type Tab = 'team' | 'pond' | 'list';
/** What was open and asked for last, for as long as the app is open. */
const last: { tab: Tab; find: Find } = { tab: 'pond', find: { ...ANY } };
const GOLD = '#f0b830', BG: [string, string] = ['#58b0a0', '#1c4c60'];
const STAR = ['    #    ', '   ###   ', '#########', ' ####### ', '  #####  ', ' ### ### ', ' #     # '];
/** A star: gold for a fish you keep, an empty one for the rest. */
export function star(x: number, y: number, on: boolean): void {
  const at = (dx: number, dy: number, c: string, s = STAR): void => { g.fillStyle = c; s.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') g.fillRect(x + i + dx, y + j + dy, 1, 1); }); };
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) at(dx, dy, on ? '#7c4c18' : '#8c98a4');
  at(0, 0, on ? GOLD : '#e8ece8'); if (on) { g.fillStyle = '#fce898'; g.fillRect(x + 4, y + 1, 1, 2); g.fillRect(x + 2, y + 2, 3, 1); }
}
/** Little labels that say why a fish matters. Returns how wide they are. */
export function tags(o: Own, x: number, y: number, max = 999): number {
  const l: [string, string][] = [];
  if (o.team) l.push(['TEAM', '#3c88b4']);
  if (o.trophy) l.push(['TROPHY', '#c88018']);
  if (o.only) l.push(['ONLY ONE', '#d05048']); if (o.big) l.push(['BIGGEST', '#2c8c68']); if (o.strong) l.push(['TOP LEVEL', '#8868b0']);
  if (friend(DEX[o.c.sp])) l.push(['FRIEND', '#c05888']);
  if (o.spare) l.push(o.c.sell ? ['FOR SALE', '#b0483c'] : ['SPARE', '#a86848']);
  let X = x; for (const [s, c] of l) { const w = width(s, TINY) + 5; if (X + w > x + max) break; box({ x: X, y, w, h: 9 }, c, INK, { round: 1 }); tiny(s, X + 3, y + 2, '#ffffff'); X += w + 2; }
  return X - x;
}
/** What stays of every kind when you sort: the only one always does, the biggest and the highest level as you like. 12 pixels high. True when something was changed. */
export function alwaysKeep(a: Angler, x: number, y: number, w: number): boolean {
  const s = safeOf(a), l: [string, string, boolean, string][] = [['only', 'ONLY ONES', true, '#d05048'], ['big', 'BIGGEST', s.big, '#2c8c68'], ['top', 'TOP LEVEL', s.top, '#8868b0']], name = w > 176 ? 'ALWAYS KEEP' : 'KEEP', x0 = x + width(name, TINY) + 5, gap = Math.min(7, (x + w - x0 - l.reduce((n, q) => n + width(q[1], TINY) + 16, 0)) / 2); let X = x0, hit = false;
  tiny(name, x + 1, y + 4, '#ffffff', { shadow: 'rgba(20,24,48,0.45)' });
  for (const [id, t, on, col] of l) {
    const ww = width(t, TINY) + 16, q: Rect = { x: Math.round(X), y, w: ww, h: 12 }, b = id === 'only' ? null : hot(`safe-${id}`, { ...q, y: y - 2, h: 16 }); X += ww + Math.max(1, gap);
    box(q, on ? col : b?.held ? '#dce8ec' : '#a0a8b4', b?.focus ? '#ffffff' : INK, { round: 1 }); g.fillStyle = on ? '#f8f8e8' : '#687488'; g.fillRect(q.x + 3, y + 2, 7, 7); if (on) { g.fillStyle = col; for (const [i, j] of [[4, 5], [5, 6], [6, 5], [7, 4], [8, 3]]) g.fillRect(q.x + i, y + j, 1, 2); }
    tiny(t, q.x + 13, y + 4, '#ffffff'); if (b?.focus) outline(q); if (b?.hit && id !== 'only') { a.safe = { ...s, [id]: !on }; hit = true; }
  }
  return hit;
}
const from = (c: Caught): string => (SPOT_BY[c.at]?.name ?? 'Far away').toUpperCase();

interface Swimmer { o: Own; i: number; px: number; x: number; y: number; dir: number; face: number; home: number; v: number; ph: number; z: number; wait: number }
interface Crumb { x: number; y: number; vx: number; age: number }

export class MyFishScene implements Scene {
  menu = true;
  private t = 0;
  private a = loadAngler();
  private all: Own[] = [];
  private hits: Own[] = [];
  private look: Caught | null = null;
  /** a fish waiting for a place in a full team */
  private swap: Caught | null = null;
  /** what was tapped once and wants a second tap */
  private sure: '' | 'free' | 'tag' = '';
  private sheet: '' | 'sort' | 'kin' | 'at' = '';
  private sc = new Scroll();
  private in = new Scroll();
  private pick = new Scroll();
  private done: () => void;
  private msg: string;
  // the pond
  private fish: Swimmer[] = [];
  private crumbs: Crumb[] = [];
  private fx = new Spray();
  private page = 0;
  private pages: Own[][] = [];
  private near: Caught | null = null;
  private size = '';
  constructor(done: () => void, msg = '', tab?: Tab) { this.done = done; this.msg = msg; if (tab) last.tab = tab; this.sort(); if (!this.a.tank.length && !tab) last.tab = this.a.team.length ? last.tab : 'pond'; }
  /** Look through the fish again, after a change to them or to what is asked for. */
  private sort(): void {
    this.all = own(this.a); const f = last.find;
    if (!find(this.all, { ...f, only: '' }).length) { f.kin = ''; f.at = ''; } // the last one of them is gone
    this.hits = find(this.all, f); this.pages = []; this.size = '';
  }
  private save(noise = 'splash'): void { saveAngler(this.a); sfx(noise); this.sort(); }
  private mark(o: Own, sell = false): void { const off = sell ? o.c.sell : o.kept; mark(o.c, off ? '' : sell ? 'sell' : 'keep'); this.save(off ? 'back' : sell ? 'tick' : 'shine'); }
  private want(f: Partial<Find>): void { Object.assign(last.find, f); this.page = 0; this.sc.y = 0; this.near = null; this.sort(); }

  frame(dt: number): void {
    this.t += dt; const { a, look, swap } = this, land = view.land;
    if (look) return this.detail(look);
    const tab: Tab = swap ? 'team' : last.tab, over = !!this.sheet;
    if (over) mute(true);
    if (tab === 'pond') this.water(dt); else pageBg(this.t, ...BG);
    const back = header(swap ? 'Swap with whom?' : land ? '' : 'My fish', '#2c7c58'), n = this.all.length;
    let y = view.top + 25; const x0 = view.left + 4, W = view.w - view.left - view.right - 8, max = Math.min(W, 480), X = Math.round(x0 + (W - max) / 2);
    if (!swap) { // the three pages
      const todo = unsorted(this.all).length, names: [Tab | 'sort', string][] = [['team', `TEAM ${a.team.length}/6`], ['pond', 'POND'], ['list', `LIST (${n})`], ['sort', `SORT (${todo})`]], tw = land ? 62 : Math.floor((W - 9) / 4), tx = land ? Math.round((view.w - 4 * 65) / 2) : x0;
      names.forEach(([id, s], i) => { if (button(`page-${id}`, { x: tx + i * (tw + 3), y: land ? view.top + 3 : y, w: tw, h: 16 }, s, { tiny: true, col: tab === id ? '#d8703c' : id === 'sort' ? (todo ? '#8868b0' : '#7c94a0') : '#48906c' })) { if (id === 'sort') { const { done } = this; go(new SortScene(() => go(new MyFishScene(done)))); return; } last.tab = id; this.sc.y = 0; this.msg = ''; } });
      if (!land) y += 19;
      if (tab !== 'team' && n) y = this.bar(X, y, max, land) + 3;
    }
    const r: Rect = { x: tab === 'team' && !land ? x0 : X, y, w: tab === 'team' && !land ? W : max, h: view.h - view.bottom - 4 - y };
    if (tab === 'team') this.team(r); else if (tab === 'list') this.list(r); else this.shore(r);
    if (over) { mute(false); this.choose(); return; }
    if (back) { if (swap) this.swap = null; else this.done(); return; }
    const tap = tab === 'pond' && !this.look ? loose() : null, { surf } = this.fx;
    if (tap && tap.y > surf - 12) { // a tap on the water: food for everybody
      if (this.near || this.msg) { this.near = null; this.msg = ''; }
      if (this.fish.length && this.crumbs.length < 24) { for (let i = 0; i < 5; i++) this.crumbs.push({ x: tap.x + (i - 2) * 7 + Math.random() * 4, y: surf + 2, vx: (i - 2) * 2.4, age: -i * 0.07 }); this.fx.splash(tap.x, 0.4); sfx('splash'); }
    }
  }

  /** What to show: all, keepers or spares; the order; the family; the water. Returns where it ends. */
  private bar(x: number, y: number, w: number, land: boolean): number {
    const f = last.find, cw = land ? 58 : Math.floor((w - 6) / 3), bw = land ? Math.floor((w - 3 * 61 - 6) / 3) : cw;
    ([['', 'ALL'], ['keep', 'KEEPERS'], ['spare', 'SPARES']] as [Find['only'], string][]).forEach(([id, s], i) => { if (button(`only-${id || 'all'}`, { x: x + i * (cw + 3), y, w: cw, h: 15 }, `${s} ${tally(this.all, f, id)}`, { tiny: true, col: f.only === id ? '#d89020' : '#5c7c94' })) this.want({ only: id }); });
    const y2 = land ? y : y + 18, x2 = land ? x + 3 * 61 : x, sort = SORTS.find((s) => s.id === f.sort)!, kin = f.kin ? KIN.find((k) => k.id === f.kin)?.short ?? DEX[f.kin].name.toUpperCase() : 'ANY FISH';
    ([['sort', sort.short[+f.down]], ['kin', kin], ['at', f.at ? SPOT_BY[f.at].name.toUpperCase() : 'ANY WATER']] as ['sort' | 'kin' | 'at', string][]).forEach(([id, s], i) => {
      const q: Rect = { x: x2 + i * (bw + 3), y: y2, w: bw, h: 15 }, b = hot(`pick-${id}`, q), on = id !== 'sort' && !!f[id]; let t = s; while (width(t, TINY) > bw - 15) t = t.slice(0, -1).trimEnd();
      box(q, on ? '#fce8a8' : b.held ? '#dce8ec' : '#f4f4ea', b.focus ? '#ffffff' : INK, { lo: 'rgba(40,60,100,0.16)' }); tiny(t, q.x + 5, q.y + 5, INK); g.fillStyle = '#d8703c'; for (let j = 0; j < 3; j++) g.fillRect(q.x + bw - 10 + j, q.y + 6 + j, 5 - j * 2, 1);
      if (b.focus) outline(q); if (b.hit) { this.sheet = id; this.pick.y = 0; }
    });
    return y2 + 15;
  }
  /** The list that opens from one of the three buttons. */
  private choose(): void {
    const id = this.sheet as 'sort' | 'kin' | 'at', f = last.find; g.fillStyle = 'rgba(16,28,48,0.6)'; g.fillRect(0, 0, view.w, view.h);
    const rows: (Choice & { sub?: boolean; on: boolean })[] = id === 'sort' ? SORTS.map((s) => ({ id: s.id, name: s.names[+(f.sort === s.id && f.down)], n: -1, on: f.sort === s.id }))
      : id === 'at' ? [{ id: '', name: 'ANY WATER', n: find(this.all, { ...f, at: '' }).length, on: !f.at }, ...waters(this.all, f).map((c) => ({ ...c, on: f.at === c.id }))]
        : [{ id: '', name: 'ANY FISH', n: find(this.all, { ...f, kin: '' }).length, on: !f.kin }, ...kinds(this.all, f).flatMap((c) => { const open = f.kin === c.id || c.of!.some((k) => k.id === f.kin); return [{ ...c, on: f.kin === c.id }, ...(open && c.of!.length > 1 ? c.of!.map((k) => ({ ...k, sub: true, on: f.kin === k.id })) : [])]; })];
    const w = Math.min(230, view.w - view.left - view.right - 20), H = rows.length * 19, top = view.top + 12, room = view.h - view.bottom - top - 12, h = Math.min(room, H + 26 + (id === 'sort' ? 9 : 0)), x = Math.round((view.w - w) / 2), y = Math.round(top + (room - h) / 2);
    panel({ x, y, w, h }, '#d89020'); label({ sort: 'Put first', kin: 'Which fish?', at: 'Caught where?' }[id], x + 8, y + 7, INK); if (id === 'sort') tiny('TAP THE SAME ONE AGAIN TO TURN IT ROUND', x + 8, y + h - 11);
    const q: Rect = { x: x + 6, y: y + 19, w: w - 12, h: h - 24 - (id === 'sort' ? 9 : 0) }; let got: string | null = null;
    clipped(q, () => rows.forEach((c, i) => {
      const inn = c.sub ? 12 : 0, r: Rect = { x: q.x + inn, y: q.y - Math.round(this.pick.y) + i * 19, w: q.w - inn - 4, h: 17 }, b = hot(`${id}-${c.id || 'any'}`, r, q);
      box(r, c.on ? '#fcd890' : b.held ? '#dce8ec' : c.sub ? '#ecf4ec' : '#ffffff', INK, { round: 1 }); tiny(c.name, r.x + 6, r.y + 6, INK); if (c.n >= 0) tiny(String(c.n), r.x + r.w - 6, r.y + 6, '#2c6c98', { align: 'right' }); if (b.focus) outline(r); if (b.hit) got = c.id;
    }));
    this.pick.run(q, H);
    const other = hot('shut', { x: 0, y: 0, w: view.w, h: view.h }).hit || goBack();
    if (got !== null) {
      if (id === 'sort') this.want({ sort: got as Find['sort'], down: f.sort === got ? !f.down : false }); else this.want({ [id]: got });
      const open = id === 'kin' && kinds(this.all, f).find((c) => c.id === got)?.of; // a family with several kinds in it opens up first
      if (!(open && open.length > 1)) this.sheet = '';
    } else if (other) this.sheet = '';
  }

  /** The team: who leads, and who makes room. */
  private team(r: Rect): void {
    const { a, swap: sw } = this, land = view.land, line = sw ? `Who goes to the pond so ${spec(sw).name} can join?` : this.msg || (a.team.length ? '' : 'No fish yet. Go and catch one!'); let y = r.y;
    if (line) { const l = wrap(line, r.w - 14); panel({ x: r.x, y, w: r.w, h: 11 + l.length * 10 }, '#48a068'); l.forEach((q, i) => label(q, r.x + 7, y + 7 + i * 10, INK)); y += 15 + l.length * 10; }
    const cols = land ? 2 : 1, w = Math.floor((r.w - (cols - 1) * 4) / cols), h = Math.min(40, Math.floor((r.y + r.h - y) / (6 / cols)) - 3);
    [...a.team].forEach((m, i) => {
      const hit = monRow(`team-${i}`, { x: r.x + (i % cols) * (w + 4), y: y + Math.floor(i / cols) * (h + 3), w, h }, m, { t: this.t + i, plain: true, act: sw ? 'SWAP' : i ? 'LEAD' : 'LEADS', actOff: !sw && !i, on: !i && !sw });
      if (hit === 'act') { if (sw) { a.tank = a.tank.filter((x) => x !== sw); a.tank.push(m); delete sw.sell; a.team[i] = sw; this.swap = null; } else a.team.unshift(...a.team.splice(i, 1)); this.save(); }
      if (hit === 'row' && !sw) this.open(m);
    });
  }
  private open(c: Caught): void { this.look = c; this.in.y = 0; this.sure = ''; }

  /** One fish as a row or as the card at the bottom of the pond. */
  private row(id: string, o: Own, q: Rect, clip?: Rect): void {
    const { c } = o, st = hot(`${id}-star`, { x: q.x + q.w - 24, y: q.y, w: 24, h: q.h }, clip), b = hot(id, q, clip), x = q.x + 38, end = q.x + q.w - 25;
    box(q, b.held ? '#dce8ec' : o.kept ? '#fcf4d0' : '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.16)' }); drawIcon(c.sp, q.x + 3, q.y + q.h / 2 - 12, this.t + c.lv); star(q.x + q.w - 17, q.y + (q.h >> 1) - 4, o.kept);
    label(spec(c).name, x, q.y + 4, INK); tiny(`LV${c.lv}`, end, q.y + 5, DIM, { align: 'right' });
    const kg = weightText(c.kg); label(kg, x, q.y + 14, '#2c6c98'); tiny(sizeText(c.m), x + width(kg) + 6, q.y + 15, DIM); tiny(from(c), end, q.y + 15, DIM, { align: 'right' });
    const by = last.find.sort === 'share' ? `${Math.round(share(c) * 100)}% OF RECORD` : o.coins ? `${o.coins} COIN${o.coins > 1 ? 'S' : ''}` : ''; tags(o, x, q.y + 24, end - x - width(by, TINY) - 3); tiny(by, end, q.y + 26, '#a87010', { align: 'right' });
    if (b.focus) outline(q); if (st.focus) outline({ x: q.x + q.w - 24, y: q.y, w: 24, h: q.h });
    if (st.hit) this.mark(o); else if (b.hit) this.open(c);
  }
  /** Everything that fits, one below the other. */
  private list(r: Rect): void {
    const { a } = this, f = last.find; if (f.only === 'spare' && a.tank.length) { if (alwaysKeep(a, r.x, r.y, Math.min(r.w, 240))) this.save('tick'); r = { ...r, y: r.y + 16, h: r.h - 16 }; }
    const { hits } = this, land = view.land, cols = land ? 2 : 1, w = Math.floor((r.w - 4 - (cols - 1) * 4) / cols), h = 36, spare = f.only === 'spare' && hits.length > 0, foot = a.tank.length ? 22 : 0, q: Rect = { ...r, h: r.h - foot };
    if (!hits.length) { const l = wrap(!this.all.length ? 'No fish yet. Go and catch one!' : f.only === 'spare' ? 'No spares here. What you always keep of every kind stays, and so do fish with a star. All others are spares.' : f.only === 'keep' ? 'No keepers here. Tap the star of a fish to keep it safe. Trophies get a star by themselves.' : 'No fish like that.', r.w - 16); panel({ x: r.x, y: r.y, w: r.w, h: 13 + l.length * 10 }, '#48a068'); l.forEach((s, i) => label(s, r.x + 8, r.y + 8 + i * 10, INK)); }
    clipped(q, () => { const y0 = q.y - Math.round(this.sc.y); [...hits].forEach((o, i) => { const y = y0 + Math.floor(i / cols) * (h + 3); if (y < q.y + q.h && y + h > q.y) this.row(`fish-${i}`, o, { x: q.x + (i % cols) * (w + 4), y, w, h }, q); }); });
    this.sc.run(q, Math.ceil(hits.length / cols) * (h + 3));
    if (!foot) return;
    const sum = hits.reduce((n, o) => n + o.coins, 0);
    if (button('old', { x: r.x, y: r.y + r.h - 19, w: r.w, h: 19 }, spare ? `SELL ${hits.length > 1 ? `THESE ${hits.length}` : 'THIS ONE'} (${sum} COINS) OR MAKE BAIT` : 'SELL FISH OR MAKE BAIT', { tiny: true, col: '#d09028' })) { const { done } = this; go(new ShopScene(() => go(new MyFishScene(done)), 'sell', spare ? hits.map((o) => a.tank.indexOf(o.c)) : [])); }
  }

  /** What stands in front of the pond: the fish you tapped, or a hint, and the next shoal. */
  private shore(r: Rect): void {
    const o = this.hits.find((q) => q.c === this.near), many = this.pages.length > 1, y = r.y + r.h, land = view.land, w = Math.min(r.w, land ? 270 : 300), x = Math.round(r.x + (r.w - w) / 2), feet = land ? 34 : 36;
    if (many) { const s = `${this.page + 1}/${this.pages.length}`, by = o && !land ? y - feet - 20 : y - 17, bx = r.x + r.w - 66; if (button('prev', { x: bx, y: by, w: 20, h: 16 }, '<', { col: '#5c7c94' })) this.turn(-1); face({ x: bx + 21, y: by, w: 24, h: 16 }, s, { tiny: true, col: '#3c5870' }); if (button('next', { x: bx + 46, y: by, w: 20, h: 16 }, '>', { col: '#5c7c94' })) this.turn(1); }
    if (o) { this.row('near', o, { x, y: y - feet, w, h: feet }); return; }
    const line = this.msg || (!this.all.length ? 'Fish you catch live here. Go and get one!' : !this.hits.length ? 'No fish like that in your pond.' : ''), say = line ? wrap(line, w - 16) : [];
    if (say.length) { const h = 11 + say.length * 10, Y = y - h - (many ? 20 : 0); panel({ x, y: Y, w, h }, '#48a068'); say.forEach((s, i) => label(s, x + 8, Y + 7 + i * 10, INK)); }
    else { const s = 'TAP A FISH TO MEET IT, THE WATER TO FEED THEM', ww = width(s, TINY) + 8, Y = many && !land ? y - 30 : y - 13; g.fillStyle = 'rgba(16,40,56,0.5)'; g.fillRect(Math.round(land ? r.x : view.w / 2 - ww / 2), Y, ww, 11); tiny(s, land ? r.x + 4 : view.w / 2, Y + 3, '#ffffff', land ? {} : { align: 'center' }); }
  }
  private turn(n: number): void { this.page = (this.page + n + this.pages.length) % this.pages.length; this.near = null; this.size = ''; }

  /** The pond, cut open: your fish swim in it in their real size. */
  private water(dt: number): void {
    const { a, t, fx } = this, { w: W, h: H } = view, land = view.land, n = this.all.length, top = land ? view.top + (n ? 34 : 22) : view.top + (n ? 46 : 40);
    const p = shoreBack('home', timeAt(a.clock), W, H, top, t, view.left), { surf } = p, x0 = view.left + 8, x1 = W - view.right - 8, y0 = surf + 12, y1 = Math.min(p.bed + 4, H - view.bottom - (land ? 26 : 34)), key = `${W}x${H}`;
    if (this.size !== key) { // who swims here now: as many as have room
      this.size = key; const room = ((x1 - x0) * (y1 - y0)) / 44; this.pages = []; let used = 1e9;
      for (const o of this.hits) { const l = lengthPx(o.c.m) + 14, s = l + (l * l) / 90; if (used + s > room || this.pages[this.pages.length - 1].length >= 14) { this.pages.push([]); used = 0; } this.pages[this.pages.length - 1].push(o); used += s; }
      this.page = Math.min(this.page, Math.max(0, this.pages.length - 1)); const now = this.pages[this.page] ?? [], was = this.fish, order = [...now].sort((p, q) => layer(p) - layer(q));
      this.fish = now.map((o, i) => {
        const old = was.find((f) => f.o.c === o.c); if (old) return { ...old, o, i };
        const px = lengthPx(o.c.m), k = (order.indexOf(o) + 0.5) / now.length, h = ((o.c.iv[0] * 7 + o.c.iv[1] * 3 + i * 13) % 31) / 31, dir = (i + o.c.iv[2]) % 2 ? 1 : -1; // surface fish on top, bottom fish below
        return { o, i, px, x: x0 + px / 2 + ((order.indexOf(o) * 0.618 + 0.2) % 1) * Math.max(1, x1 - x0 - px), y: 0, dir, face: -dir, home: k, v: 9 + h * 7 + px * 0.05, ph: h * 6 + i, z: (i * 0.382) % 1, wait: 0 };
      });
    }
    fx.surf = surf; fx.step(dt);
    for (const c of this.crumbs) { c.age += dt; if (c.y < p.bed + 6) { c.y += 15 * dt; c.x += (c.vx + Math.sin(c.age * 4 + c.vx) * 5) * dt; } }
    for (const f of this.fish) {
      const half = f.px / 2, lo = x0 + Math.min(half, (x1 - x0) / 2 - 1), hi = x1 - Math.min(half, (x1 - x0) / 2 - 1), home = Math.max(y0 + f.home * (y1 - y0), surf + 10 + f.px * 0.27); if (!f.y) f.y = home;
      let food: Crumb | null = null, far = 130; f.wait -= dt;
      for (const c of this.crumbs) { const d = Math.hypot(c.x - f.x, (c.y - f.y) * 1.4) - half; if (c.age > 0.25 && f.wait <= 0 && d < far) { far = d; food = c; } }
      if (food) { const c = food as Crumb, dx = c.x - f.x; if (Math.abs(dx) > 5) f.dir = Math.sign(dx); f.x += f.dir * Math.min(Math.abs(dx - f.dir * half * 0.8) * 4, 34 + f.v * 1.6) * Math.sign(Math.abs(dx) - half * 0.6 || 1) * dt; f.y += Math.max(-34, Math.min(34, (c.y - f.y) * 3)) * dt; if (Math.abs(c.x - (f.x + f.dir * half * 0.8)) < 8 && Math.abs(c.y - f.y) < 7) { this.crumbs.splice(this.crumbs.indexOf(c), 1); f.wait = 1.4; fx.bubble(c.x, c.y - 2); sfx('tick'); } }
      else { f.x += f.dir * f.v * (0.7 + 0.3 * Math.sin(t * 0.8 + f.ph)) * dt; f.y += (home + Math.sin(t * 0.55 + f.ph) * 6 - f.y) * Math.min(1, dt * 0.9); if (f.x > hi) f.dir = -1; else if (f.x < lo) f.dir = 1; else if (Math.random() < dt * 0.03) f.dir *= -1; }
      f.x = Math.max(lo - 2, Math.min(hi + 2, f.x)); f.face += Math.max(-dt * 4, Math.min(dt * 4, -f.dir - f.face));
    }
    this.crumbs = this.crumbs.filter((c) => c.age < 26);
    const back = [...this.fish].sort((p, q) => q.z - p.z), boxOf = (f: Swimmer): Rect => ({ x: f.x - Math.max(12, f.px / 2), y: f.y - Math.max(10, f.px * 0.24), w: Math.max(24, f.px), h: Math.max(20, f.px * 0.48) });
    const won = trophies(a).map((l) => l.id); if (won.length) { // what you won from the legends hangs on the bank
      const x = view.left + 37 + RACK / 2, y = surf - 2; rack(x, y, won, t, timeAt(a.clock));
      if (hot('rack', { x: x - RACK / 2, y: y - 28, w: RACK, h: 30 }).hit) go(new LegendsScene());
    }
    angler(p, t, { way: 'rod', rod: rodOf(a), cast: 99, pull: 0, reel: false, on: false, fight: false, happy: false }); // first, so that nobody hides behind the dock
    clipped({ x: 0, y: surf + 2, w: W, h: H - surf }, () => {
      for (const f of back) { const ph = t * (f.v / 13) + f.ph, c = swimming(f.o.c.sp, f.px, ph); if (c) swimmer(c, f.x, f.y, { face: f.face, haze: f.z * 0.2, al: 1, col: p.edge[3], t: ph, turn: 0, wriggle: f.px < SWIMS ? 0.5 + f.px / 26 : 0 }); }
      for (const c of this.crumbs) { g.fillStyle = '#6c3c20'; g.fillRect(Math.round(c.x) - 1, Math.round(c.y) - 1, 3, 2); g.fillStyle = '#e0a050'; g.fillRect(Math.round(c.x) - 1, Math.round(c.y) - 1, 2, 1); }
      for (const f of back) this.flag(f, boxOf(f));
    });
    shoreFront(p, t); fx.draw();
    // whoever is closest to the eye is asked first
    for (const f of [...back].reverse()) { const r = boxOf(f), floor = H - view.bottom - 40; if (hot(`swim-${f.i}`, r, { x: 0, y: surf, w: W, h: Math.max(20, (this.near ? floor : H) - surf) }).hit) { this.near = f.o.c; this.msg = ''; } }
  }
  /** Under the name of the order they are in: how heavy, how old, how much. */
  private flag(f: Swimmer, r: Rect): void {
    const { o } = f, by = last.find.sort, s = by === 'share' ? `${Math.round(share(o.c) * 100)}%` : by === 'lv' ? `LV${o.c.lv}` : by === 'coins' ? `${o.coins}` : by === 'kg' ? weightText(o.c.kg) : '', y = Math.max(this.fx.surf + 4, Math.round(r.y - 5)), sel = this.near === o.c, w = width(s, TINY), x = Math.round(f.x - w / 2);
    if (o.kept) star(Math.round(f.x) - 4 - (s ? w / 2 + 8 : 0), y - 1, true); tiny(s, x, y, sel ? '#fff0a0' : '#ffffff', { shadow: 'rgba(16,48,64,0.75)' });
    if (sel) { const k = Math.round(Math.sin(this.t * 6)); g.fillStyle = '#fff0a0'; for (let j = 0; j < 4; j++) g.fillRect(Math.round(f.x) - 3 + j, y - 9 + j + k, 7 - j * 2, 1); }
  }

  /** Everything about one fish, and what to do with it. */
  private detail(c: Caught): void {
    const { a } = this, o = this.all.find((q) => q.c === c); if (!o) { this.look = null; return; }
    pageBg(this.t, ...BG); const back = header(spec(c).name, '#2c7c58'), r = area(320, 28), y = r.y + r.h + 4, team = o.team, only = team && a.team.length === 1, close = (): void => { this.look = null; this.sure = ''; };
    summary(c, r, this.in, this.t, (x, Y, w) => this.story(o, x, Y, w));
    const w = Math.floor((r.w - 9) * 0.34), w2 = Math.floor((r.w - 9 - w) / 3), pal = !o.coins, why = losing(a, [c])[0]?.why, loss = why ? { only: 'ONLY ONE', big: 'BIGGEST', top: 'TOP LEVEL' }[why] : '', free = this.sure === 'free';
    if (button('move', { x: r.x, y, w, h: 24 }, team ? (only ? 'YOUR ONLY FISH' : 'TO THE POND') : a.team.length < 6 ? 'JOIN THE TEAM' : 'SWAP INTO TEAM', { tiny: true, col: '#d8703c', off: only })) {
      if (team) { a.team = a.team.filter((m) => m !== c); a.tank.push(c); this.save(); }
      else if (a.team.length < 6) { a.tank = a.tank.filter((m) => m !== c); delete c.sell; a.team.push(c); this.save(); }
      else { this.swap = c; sfx('tick'); }
      close(); return;
    }
    if (button('keep', { x: r.x + w + 3, y, w: w2, h: 24 }, o.kept ? 'KEEPER' : 'KEEP SAFE', { tiny: true, col: o.kept ? '#c88818' : '#48a068', sub: o.kept ? 'TAP TO UNDO' : undefined })) this.mark(o);
    if (button('tag', { x: r.x + w + w2 + 6, y, w: w2, h: 24 }, c.sell ? 'FOR SALE' : this.sure === 'tag' ? 'SURE?' : 'TO SELL', { tiny: true, col: c.sell || this.sure === 'tag' ? '#b0483c' : '#a86848', off: team || pal, sub: c.sell ? 'TAP TO UNDO' : pal ? undefined : this.sure === 'tag' ? loss : `+${o.coins}` })) { if (loss && !c.sell && this.sure !== 'tag') this.sure = 'tag'; else { this.sure = ''; this.mark(o, true); } }
    const stay = only || o.kept;
    if (button('free', { x: r.x + w + w2 * 2 + 9, y, w: w2, h: 24 }, free && !stay ? 'SURE?' : 'LET GO', { tiny: true, col: free && !stay ? '#b8485c' : '#687890', off: stay, sub: free && !stay && loss ? loss : undefined })) {
      if (!free) this.sure = 'free'; else { a.team = a.team.filter((m) => m !== c); a.tank = a.tank.filter((m) => m !== c); this.near = null; this.msg = `${spec(c).name} swam away.`; this.save(); close(); return; }
    }
    if (back) close();
  }
  /** Its size next to the record, where it is from, and what it is worth. Returns its height. */
  private story(o: Own, x: number, y: number, w: number): number {
    const { c } = o, s = DEX[c.sp], k = share(c), place = c.place ? `, ${placeOf(c.at, c.place).name.toUpperCase()}` : ''; panel({ x, y, w, h: 58 }, o.kept ? GOLD : '#48a068');
    const kg = weightText(c.kg); label(kg, x + 7, y + 7, '#2c6c98'); tiny(sizeText(c.m), x + 13 + width(kg), y + 8, INK); tiny(`RECORD ${weightText(s.kg)}`, x + w - 7, y + 8, DIM, { align: 'right' });
    g.fillStyle = '#c8d4d8'; g.fillRect(x + 7, y + 18, w - 14, 5); g.fillStyle = o.trophy ? GOLD : '#48a8b8'; g.fillRect(x + 7, y + 18, Math.round((w - 14) * Math.min(1, k)), 5); g.fillStyle = INK; g.fillRect(x + 7 + Math.round((w - 14) * 0.8), y + 17, 1, 7);
    tiny(`${Math.round(k * 100)}% OF THE RECORD LENGTH`, x + 7, y + 26, DIM); tiny(o.coins ? `WORTH ${o.coins}` : 'NOT FOR SALE', x + w - 7, y + 26, '#a87010', { align: 'right' });
    tags(o, x + 7, y + 34, w - 14); tiny(`${from(c)}${place}${c.on ? `, DAY ${Math.floor(c.on / 1440) + 1}` : ''}`, x + 7, y + 47, INK); return 62;
  }
}
/** Where it likes to swim: 0 just under the surface, 1 along the floor. */
function layer(o: Own): number { const s = DEX[o.c.sp], k = kinOf(s); return ['bottom', 'catfish', 'ray', 'eel'].includes(k) ? 1 : k === 'carp' || k === 'fossil' ? 0.75 : k === 'small' || k === 'tuna' ? 0.1 : 0.3 + (o.c.iv[3] / 31) * 0.4; }
