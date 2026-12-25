// The Fishdex: every fish in a grid, and a page for each one.
import { ABILITIES } from '../data/abilities.ts';
import { MOVES } from '../data/moves.ts';
import { SPOTS, SPOT_BY } from '../data/tackle.ts';
import { APEX, sizePower } from '../data/power.ts';
import type { Species } from '../data/species.ts';
import { TYPES, TYPE_INFO, effectiveness } from '../data/types.ts';
import { bst, extraMoves, learnset } from '../battle/mon.ts';
import { home, isOpen, local, sizeText, weightText } from '../battle/fishing.ts';
import { TINY, text, wrap } from '../gfx/font.ts';
import { backdrop } from '../gfx/backdrop.ts';
import { spotThumb } from '../gfx/shore.ts';
import { fish, icon, silhouette, trim } from '../gfx/sprites.ts';
import type { View } from '../art/render.ts';
import { DIM, INK, badge, box, button, clipped, g, header, hot, label, outline, panel, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { cry } from '../audio.ts';
import { known, tally } from '../battle/log.ts';
import { loadAngler, records } from '../save.ts';
import { go, type Scene } from './app.ts';
import { logCard, paper } from './logbook.ts';
import { TitleScene } from './title.ts';
import { Scroll, area, catchCard, drawIcon, moveCard, pageBg, statBars, tick } from './widgets.ts';

const num = (n: number) => String(n).padStart(3, '0');
const SHOW = [['all', 'ALL'], ['got', 'CAUGHT'], ['left', 'MISSING']] as const;
const title = (): void => go(new TitleScene());
/** which fish you look at, and where: '' everywhere, FRESH or SALT, or one water */
const keep = { y: 0, show: 0, at: '', back: title };
const whole = (at: string): string => ({ '': 'All waters', FRESH: 'Fresh water', SALT: 'Salt water' })[at] ?? SPOT_BY[at].name;
/** How far you are: a bar that fills up. */
function progress(r: Rect, n: number, of: number, more = ''): void {
  box(r, '#4c2444', INK, { round: 1 }); const w = n >= of ? r.w - 2 : Math.round(((r.w - 2) * n) / Math.max(1, of));
  if (w > 0) { g.fillStyle = n >= of ? '#d89020' : '#38a858'; g.fillRect(r.x + 1, r.y + 1, w, r.h - 2); g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(r.x + 1, r.y + 1, w, 2); }
  const say = `${n} OF ${of}${more}`, x = Math.round(r.x + r.w / 2), y = r.y + Math.ceil((r.h - 5) / 2); // outlined, as the end of the bar may run right through it
  for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) text(g, say, x + i, y + j, '#2c1830', { align: 'center', font: TINY }); text(g, say, x, y, '#ffffff', { align: 'center', font: TINY });
}

export class DexScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private sc = new Scroll();
  private a = loadAngler();
  /** choosing a water */
  private pick: Scroll | null = null;
  /** `back` is remembered while you look at one fish after another. */
  constructor(back: () => void = title) { this.sc.y = keep.y; keep.back = back; }
  frame(dt: number): void {
    this.t += dt;
    pageBg(this.t, '#c86878', '#5c2850');
    if (this.pick) { this.waters(this.pick); return; }
    const back = header('Fishdex', '#a83c50'), a = area(420), land = view.land, n = tally(keep.at, records), list = n[SHOW[keep.show][0]];
    const tabs = land ? Math.round(a.w * 0.68) : a.w, fw = Math.floor((tabs - 6) / 3), ww = land ? a.w - tabs - 3 : 98;
    SHOW.forEach(([k, name], i) => { if (button(`f-${name}`, { x: a.x + i * (fw + 3), y: a.y, w: fw, h: 18 }, `${name} ${n[k].length}`, { tiny: true, col: i === keep.show ? '#d8703c' : '#80506c' })) { keep.show = i; this.sc.y = 0; } });
    const wr: Rect = land ? { x: a.x + tabs + 3, y: a.y, w: ww, h: 18 } : { x: a.x + a.w - ww, y: a.y + 21, w: ww, h: 16 };
    if (button('where', wr, `${whole(keep.at).toUpperCase()}  `, { tiny: true, col: keep.at ? '#d8703c' : '#80506c' })) { this.pick = new Scroll(); return; }
    g.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) g.fillRect(wr.x + wr.w - 11 + i, wr.y + Math.floor(wr.h / 2) - 2 + i, 5 - i * 2, 1); // it opens a list
    progress(land ? { x: a.x, y: a.y + 21, w: a.w, h: 9 } : { x: a.x, y: a.y + 22, w: a.w - ww - 4, h: 14 }, n.got.length, n.all.length, ' CAUGHT');
    const top = land ? 33 : 41, r: Rect = { ...a, y: a.y + top, h: a.h - top }, per = Math.max(4, Math.floor((r.w - 4) / 54)), cw = Math.floor((r.w - 4 - (per - 1) * 3) / per), ch = 50;
    if (!list.length) { const l = wrap(keep.show === 1 ? 'You have not caught a fish here yet.' : keep.at ? 'You have caught every kind that lives here!' : 'You have caught every fish there is!', r.w - 40); panel({ x: r.x + 8, y: r.y + 14, w: r.w - 16, h: 16 + l.length * 10 }); l.forEach((s, i) => label(s, r.x + r.w / 2, r.y + 23 + i * 10, INK, { align: 'center' })); }
    clipped(r, () => {
      const y0 = r.y - Math.round(this.sc.y);
      list.forEach((f, i) => {
        const q: Rect = { x: r.x + (i % per) * (cw + 3), y: y0 + Math.floor(i / per) * (ch + 3), w: cw, h: ch };
        if (q.y > r.y + r.h || q.y + ch < r.y) return;
        const h = hot(`dex-${f.id}`, q, r), rec = records[f.id], met = known(this.a, f.id, rec) > 0, got = !!rec?.caught;
        if (got) { // a card in full colour, with a tick
          box(q, h.held ? '#fff4c8' : '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.14)' });
          g.fillStyle = TYPE_INFO[f.types[0]].col; g.fillRect(q.x + 1, q.y + 2, cw - 2, 3);
          if (f.types[1]) { g.fillStyle = TYPE_INFO[f.types[1]].col; g.fillRect(q.x + (cw >> 1), q.y + 2, cw - 1 - (cw >> 1), 3); }
          drawIcon(f.id, q.x + (cw - 32) / 2, q.y + 10, 0); tick(q.x + cw - 13, q.y + 7);
        } else { // an empty place, with the shape of what belongs there
          box(q, h.held ? '#8c4c68' : '#6c3454', '#3c1c38'); g.fillStyle = '#54264a'; g.fillRect(q.x + 2, q.y + 1, cw - 4, 2); g.fillRect(q.x + 1, q.y + 2, 1, ch - 4);
          const c = icon(f.id); if (c) g.drawImage(silhouette(c, '#34183a'), Math.round(q.x + (cw - 32) / 2), q.y + 10);
        }
        tiny(num(f.no), q.x + 3, q.y + 7, got ? undefined : '#b87c94');
        const nm = wrap(met ? f.name : '???', cw - 3, TINY).slice(0, 2);
        nm.forEach((s, k) => tiny(s, q.x + cw / 2, q.y + (nm.length > 1 ? 34 + k * 6 : 38), got ? INK : '#f0c8d0', { align: 'center' }));
        if (h.focus) outline(q);
        if (h.hit) { keep.y = this.sc.y; if (met) cry(f.id, f.m); go(new EntryScene(f, list, keep.show === 2 ? 1 : 0)); } // of one you miss, how to catch it comes first
      });
    });
    this.sc.run(r, Math.ceil(list.length / per) * (ch + 3));
    keep.y = this.sc.y;
    if (back) keep.back();
  }
  /** Every water and how much of it you have: a tap shows its fish. */
  private waters(sc: Scroll): void {
    const back = header('Where to look', '#a83c50'), r = area(420), cols = view.land ? 2 : 1, w = Math.floor((r.w - 5 - (cols - 1) * 4) / cols), h = 30, l = ['', 'FRESH', 'SALT', ...SPOTS.map((s) => s.id)];
    clipped(r, () => {
      const y0 = r.y - Math.round(sc.y);
      l.forEach((at, i) => {
        const q: Rect = { x: r.x + (i % cols) * (w + 4), y: y0 + Math.floor(i / cols) * (h + 3), w, h }; if (q.y > r.y + r.h || q.y + h < r.y) return;
        const s = SPOT_BY[at], open = !s || isOpen(this.a, at), b = open ? hot(`at-${at || 'all'}`, q, r) : null, n = tally(at, records), x = s ? q.x + 44 : q.x + 8;
        box(q, !open ? '#6c3454' : b!.held ? '#fff4c8' : '#f4f4ea', at === keep.at ? '#d8703c' : INK, { lo: 'rgba(40,60,100,0.14)' });
        if (s) { const c = spotThumb(s.id, 36, 24); if (!open) g.globalAlpha = 0.3; if (c) g.drawImage(c, q.x + 3, q.y + 3); g.globalAlpha = 1; }
        label(open ? whole(at) : '???', x, q.y + 5, open ? INK : '#f0c8d0');
        if (n.left.length) tiny(`${n.left.length} MISSING`, q.x + w - 7, q.y + 7, open ? '#b83828' : '#b87c94', { align: 'right' }); else tick(q.x + w - 17, q.y + 3);
        progress({ x, y: q.y + 17, w: q.x + w - 6 - x, h: 9 }, n.got.length, n.all.length);
        if (b?.focus) outline(q);
        if (b?.hit) { keep.at = at; this.sc.y = 0; this.pick = null; }
      });
    });
    sc.run(r, Math.ceil(l.length / cols) * (h + 3));
    if (back) this.pick = null;
  }
}

const TABS = ['INFO', 'CATCH', 'STATS', 'MOVES'] as const;
export class EntryScene implements Scene {
  menu = true;
  private t = 0;
  private f: Species;
  private list: Species[];
  private tab = 0;
  private face = 0;
  private sc = new Scroll();
  private leave: () => void;
  private a = loadAngler();
  /** what you know of it: see log.ts */
  private get lv(): number { return known(this.a, this.f.id, records[this.f.id]); }
  constructor(f: Species, list: Species[], tab = 0, leave: () => void = () => go(new DexScene(keep.back))) { this.f = f; this.list = list; this.tab = tab; this.leave = leave; }
  private show(f: Species): void { this.f = f; this.sc.y = 0; this.t = 0; trim(new Set([f.id])); if (this.lv) cry(f.id, f.m); }
  frame(dt: number): void {
    this.t += dt;
    const { f, lv } = this, v = view, land = v.land;
    pageBg(this.t, '#c86878', '#5c2850');
    const back = header(`${num(f.no)} ${lv ? f.name : '???'}`, '#a83c50');
    const a = area(land ? 460 : 320), pic: Rect = land ? { x: a.x, y: a.y, w: Math.round(a.w * 0.42), h: a.h } : { x: a.x, y: a.y, w: a.w, h: Math.min(124, Math.round(a.h * 0.32)) };
    // the fish in its own water
    const views: View[] = ['side', 'front', 'back'], c = fish(f.id, views[this.face], this.t * 0.9);
    box({ x: pic.x, y: pic.y, w: pic.w, h: pic.h }, '#1c4478');
    clipped({ x: pic.x + 2, y: pic.y + 2, w: pic.w - 4, h: pic.h - 4 }, () => {
      g.save(); g.translate(pic.x + 2, pic.y + 2);
      backdrop(home(f), pic.w - 4, pic.h - 4, this.t);
      if (c) g.drawImage(lv ? c : silhouette(c, '#183450'), Math.round((pic.w - 4) / 2 - c.width / 2), Math.round((pic.h - 4) / 2 - c.height / 2 + Math.sin(this.t * 2) * 2));
      g.restore();
    });
    const at = this.list.indexOf(f), step = (d: number) => this.show(this.list[(at + d + this.list.length) % this.list.length]);
    if (button('prev', { x: pic.x + 4, y: pic.y + pic.h - 22, w: 24, h: 18 }, '<', { col: '#50647c' })) { step(-1); return; }
    if (button('next', { x: pic.x + pic.w - 28, y: pic.y + pic.h - 22, w: 24, h: 18 }, '>', { col: '#50647c' })) { step(1); return; }
    if (button('turn', { x: pic.x + pic.w - 38, y: pic.y + 4, w: 34, h: 15 }, 'TURN', { tiny: true, col: '#50647c' })) this.face = (this.face + 1) % 3;
    if (lv) f.types.forEach((t, i) => badge(t, pic.x + 5, pic.y + 5 + i * 11));
    const n = records[f.id]?.caught ?? 0, say = n ? `CAUGHT ${n}` : 'NOT CAUGHT YET', sw = width(say, TINY) + (n ? 22 : 12), sx = Math.round(pic.x + (pic.w - sw) / 2), sy = pic.y + pic.h - 19;
    box({ x: sx, y: sy, w: sw, h: 13 }, n ? '#f4f4ea' : '#6c3454', INK, { round: 1 }); if (n) tick(sx + 2, sy + 1); tiny(say, sx + (n ? 16 : 6), sy + 4, n ? '#2c7c58' : '#f0c8d0');
    if (hot('cry', { x: pic.x + 40, y: pic.y + 20, w: pic.w - 80, h: pic.h - 44 }).hit && lv) cry(f.id, f.m);

    const right: Rect = land ? { x: pic.x + pic.w + 5, y: a.y, w: a.w - pic.w - 5, h: a.h } : { x: a.x, y: pic.y + pic.h + 4, w: a.w, h: a.h - pic.h - 4 };
    if (!lv) { // nobody has told you about this one, and you never met it
      const l = wrap(`You have not met this fish yet. It lives in ${{ FRESH: 'fresh water', SALT: 'salt water', BOTH: 'fresh and salt water' }[f.salt]}, that much is sure. Catch it, battle it, or hear about it from somebody at the water.`, right.w - 28);
      paper({ ...right, h: 16 + l.length * 9 }); l.forEach((s, i) => label(s, right.x + 20, right.y + 6 + i * 9, INK)); if (back) this.leave(); return;
    }
    const tw = Math.floor((right.w - 9) / 4);
    TABS.forEach((n, i) => { if (button(`tab-${n}`, { x: right.x + i * (tw + 3), y: right.y, w: tw, h: 17 }, n, { tiny: true, col: i === this.tab ? '#d8703c' : '#80506c' })) { this.tab = i; this.sc.y = 0; } });
    const r: Rect = { ...right, y: right.y + 20, h: right.h - 20 };
    let H = 0;
    clipped(r, () => { const y0 = r.y - Math.round(this.sc.y); H = [this.info, this.how, this.stats, this.moves][this.tab].call(this, r.x, y0, r.w - 5) - y0; });
    this.sc.run(r, H);
    if (back) this.leave();
  }

  private how(x: number, y: number, w: number): number { return y + (this.lv < 3 ? logCard(this.a, this.f, x, y, w) : catchCard(this.f, x, y, w)); }
  private info(x: number, y: number, w: number): number {
    const { f } = this, txt = wrap(local(f.dex), w - 14), rec = records[f.id], h = 42 + txt.length * 9;
    panel({ x, y, w, h }, TYPE_INFO[f.types[0]].col);
    label(`${f.kind} Fish`, x + 7, y + 6, INK);
    tiny(f.sci, x + 7, y + 17);
    tiny({ FRESH: 'FRESHWATER', SALT: 'SALTWATER', BOTH: 'FRESH AND SALT' }[f.salt], x + w - 7, y + 8, '#2c6c98', { align: 'right' });
    tiny(`UP TO ${sizeText(f.m)}, ${weightText(f.kg)}`, x + 7, y + 26, INK);
    tiny(`USED ${rec?.used ?? 0}  BEATEN ${rec?.beat ?? 0}`, x + w - 7, y + 17, DIM, { align: 'right' });
    txt.forEach((s, i) => label(s, x + 7, y + 36 + i * 9, INK));
    y += h + 4;
    // how big it is next to a diver (or a hand, for little ones)
    panel({ x, y, w, h: 62 });
    tiny(f.m < 0.4 ? 'NEXT TO A HAND' : 'NEXT TO A DIVER', x + 7, y + 6);
    const c = fish(f.id, 'side', 0), b = c && bounds(c), REF = f.m < 0.4 ? HAND : DIVER, tall = f.m < 0.4 ? 0.19 : 1.8;
    if (c && b) {
      const px = Math.min((w - 60) / f.m, 42 / tall, (42 * b.w) / b.h / f.m), rw = Math.max(1, (REF[0].length / REF.length) * tall * px), rh = Math.max(2, tall * px), base = y + 56;
      g.fillStyle = '#48688c';
      for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) if (REF[Math.floor((j / rh) * REF.length)][Math.floor((i / rw) * REF[0].length)] === '#') g.fillRect(Math.round(x + 12 + i), Math.round(base - rh + j), 1, 1);
      const fw = Math.max(1, Math.round(f.m * px)), fh = Math.max(1, Math.round((fw * b.h) / b.w));
      g.drawImage(silhouette(c, '#d8703c'), b.x, b.y, b.w, b.h, Math.round(x + 12 + rw + (w - 24 - rw - fw) / 2), Math.round(base - 4 - (42 - 4 + fh) / 2), fw, fh);
    }
    y += 66;
    return y;
  }
  private stats(x: number, y: number, w: number): number {
    const { f } = this;
    panel({ x, y, w, h: 80 }, TYPE_INFO[f.types[0]].col);
    statBars(f.base, x + 7, y + 6, w - 16, 150);
    tiny('TOTAL', x + 7, y + 69); tiny(String(bst(f)), x + 55, y + 69, INK, { align: 'right' });
    y += 84;
    const why: [string, string][] = [[String(sizePower(f.kg)), `for its size: up to ${weightText(f.kg).toLowerCase()}`]];
    if (f.apex) why.push([`+${APEX}`, 'Top predator of its own water']);
    if (f.edge) why.push([`${f.edge[0] > 0 ? '+' : ''}${f.edge[0]}`, f.edge[1]]);
    const text = why.map(([, t]) => wrap(t, w - 42)), wh = 18 + text.reduce((n, l) => n + l.length * 9 + 2, 0);
    panel({ x, y, w, h: wh });
    tiny('WHERE ITS STRENGTH COMES FROM', x + 7, y + 6);
    let wy = y + 15;
    why.forEach(([n], i) => { tiny(n, x + 27, wy + 1, n.startsWith('-') ? '#b83828' : '#2c7c58', { align: 'right' }); text[i].forEach((q, k) => label(q, x + 33, wy + k * 9, INK)); wy += text[i].length * 9 + 2; });
    y += wh + 4;
    for (const id of f.abil) { const ab = ABILITIES[id], l = wrap(ab.text, w - 14); panel({ x, y, w, h: 18 + l.length * 9 }); tiny('ABILITY', x + 7, y + 6); label(ab.name, x + 42, y + 5, '#2c6c98'); l.forEach((s, i) => label(s, x + 7, y + 15 + i * 9, INK)); y += 21 + l.length * 9; }
    const all = TYPES.map((t) => [t, effectiveness(t, f.types)] as const), n = Math.floor((w - 12) / 41);
    for (const [name, l] of [['TAKES EXTRA FROM', all.filter((e) => e[1] > 1)], ['TAKES LESS FROM', all.filter((e) => e[1] < 1 && e[1] > 0)], ['TAKES NOTHING FROM', all.filter((e) => e[1] === 0)]] as const) {
      if (!l.length) continue;
      const h = 19 + Math.ceil(l.length / n) * 11;
      panel({ x, y, w, h });
      tiny(name, x + 7, y + 6);
      l.forEach(([t, e], i) => { const X = x + 7 + (i % n) * 41, Y = y + 14 + Math.floor(i / n) * 11; badge(t, X, Y); if (e >= 4 || (e > 0 && e <= 0.25)) { g.fillStyle = '#ffffff'; g.fillRect(X + 32, Y - 1, 8, 7); tiny(e >= 4 ? 'x4' : '/4', X + 33, Y, e >= 4 ? '#d03020' : '#3060b0'); } });
      y += h + 3;
    }
    return y;
  }
  private moves(x: number, y: number, w: number): number {
    const seen = new Set<string>();
    for (const [lv, id] of learnset(this.f)) { seen.add(id); y += moveCard(MOVES[id], x, y, w, { lv: `LV${lv}` }) + 3; }
    const ex = extraMoves(this.f).filter((id) => !seen.has(id));
    if (ex.length) { tiny('ONLY ON RANDOM TEAMS', x + 3, y + 3, '#ffffff'); y += 11; for (const id of ex) y += moveCard(MOVES[id], x, y, w) + 3; }
    return y;
  }
}

const seen = new WeakMap<HTMLCanvasElement, Rect>();
/** The part of a sprite that is not empty. */
function bounds(c: HTMLCanvasElement): Rect {
  let r = seen.get(c);
  if (r) return r;
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  let x0 = 999, y0 = 999, x1 = 0, y1 = 0;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  r = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  seen.set(c, r);
  return r;
}
const DIVER = `
...####...
..######..
..######..
..#####.#.
...####.#.
....##..#.
..#######.
.#########
###########
##.######.##
##.######.##
##.######.##
##.######.##
##.######.##
.#.######.#.
...######...
...######...
...##..##...
...##..##...
...##..##...
...##..##...
...##..##...
...##..##...
...##..##...
...##..##...
...#....#...
..##....##..
.###....###.
###......###
##........##`.trim().split('\n').map((s) => s.padEnd(12, '.'));
const HAND = `
.....##.......
.....##.##....
..##.##.##....
..##.##.##....
..##.##.##.##.
..##.##.##.##.
..##.##.##.##.
..##.##.##.##.
..###########.
..###########.
#..##########.
##.##########.
###.#########.
.############.
..###########.
...##########.
...#########..
....########..
.....######...
.....######...`.trim().split('\n').map((s) => s.padEnd(14, '.'));
