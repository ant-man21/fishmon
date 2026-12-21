// The Fishdex: every fish in a grid, and a page for each one.
import { ABILITIES } from '../data/abilities.ts';
import { FISH } from '../data/dex.ts';
import { MOVES } from '../data/moves.ts';
import type { Species } from '../data/species.ts';
import { TYPES, TYPE_INFO, effectiveness } from '../data/types.ts';
import { bst, extraMoves, learnset } from '../battle/mon.ts';
import { family } from '../battle/streak.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { backdrop } from '../gfx/backdrop.ts';
import { fish, silhouette, trim } from '../gfx/sprites.ts';
import type { View } from '../art/render.ts';
import { DIM, INK, badge, box, button, clipped, g, header, hot, label, outline, panel, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { cry } from '../audio.ts';
import { records } from '../save.ts';
import { go, type Scene } from './app.ts';
import { EvolveScene } from './evolve.ts';
import { TitleScene } from './title.ts';
import { Scroll, area, drawIcon, moveCard, pageBg, statBars } from './widgets.ts';

const num = (n: number) => String(n).padStart(3, '0');
const FILTERS = ['ALL', 'FRESH', 'SALT', 'EVOLVES'] as const;
const keep = { y: 0, filter: 0 };

export class DexScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private sc = new Scroll();
  constructor() { this.sc.y = keep.y; }
  frame(dt: number): void {
    this.t += dt;
    pageBg(this.t, '#c86878', '#5c2850');
    const back = header('Fishdex', '#a83c50'), a = area(420), beat = FISH.filter((f) => records[f.id]?.beat).length;
    const list = FISH.filter((f) => [true, f.salt !== 'SALT', f.salt !== 'FRESH', family(f).length > 1][keep.filter]);
    const fw = Math.floor((a.w - 9) / 4);
    FILTERS.forEach((f, i) => { if (button(`f-${f}`, { x: a.x + i * (fw + 3), y: a.y, w: fw, h: 16 }, f, { tiny: true, col: i === keep.filter ? '#d8703c' : '#80506c' })) { keep.filter = i; this.sc.y = 0; } });
    tiny(`${list.length} FISH, ${beat} OF ${FISH.length} BEATEN`, a.x + 1, a.y + 20, '#ffffff');
    const r: Rect = { ...a, y: a.y + 28, h: a.h - 28 }, per = Math.max(4, Math.floor((r.w - 4) / 54)), cw = Math.floor((r.w - 4 - (per - 1) * 3) / per), ch = 50;
    clipped(r, () => {
      const y0 = r.y - Math.round(this.sc.y);
      list.forEach((f, i) => {
        const q: Rect = { x: r.x + (i % per) * (cw + 3), y: y0 + Math.floor(i / per) * (ch + 3), w: cw, h: ch };
        if (q.y > r.y + r.h || q.y + ch < r.y) return;
        const h = hot(`dex-${f.id}`, q, r), rec = records[f.id];
        box(q, h.held ? '#fff4c8' : '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.14)' });
        g.fillStyle = TYPE_INFO[f.types[0]].col; g.fillRect(q.x + 1, q.y + 2, cw - 2, 3);
        if (f.types[1]) { g.fillStyle = TYPE_INFO[f.types[1]].col; g.fillRect(q.x + (cw >> 1), q.y + 2, cw - 1 - (cw >> 1), 3); }
        tiny(num(f.no), q.x + 3, q.y + 7);
        if (rec?.beat) { g.fillStyle = '#e8a020'; g.fillRect(q.x + cw - 8, q.y + 7, 5, 3); g.fillRect(q.x + cw - 7, q.y + 10, 3, 1); }
        drawIcon(f.id, q.x + (cw - 32) / 2, q.y + 10, 0);
        const nm = wrap(f.name, cw - 3, TINY).slice(0, 2);
        nm.forEach((s, k) => tiny(s, q.x + cw / 2, q.y + (nm.length > 1 ? 34 + k * 6 : 38), INK, { align: 'center' }));
        if (h.focus) outline(q);
        if (h.hit) { keep.y = this.sc.y; cry(f.id, f.m); go(new EntryScene(f, list)); }
      });
    });
    this.sc.run(r, Math.ceil(list.length / per) * (ch + 3));
    keep.y = this.sc.y;
    if (back) go(new TitleScene());
  }
}
/** Long names lose their first words, which are usually the describing ones. */
function short(s: string, w: number): string {
  let t = s;
  while (width(t, TINY) > w && t.includes(' ')) t = t.slice(t.indexOf(' ') + 1);
  while (width(t, TINY) > w) t = t.slice(0, -1);
  return t;
}

const TABS = ['INFO', 'STATS', 'MOVES'] as const;
export class EntryScene implements Scene {
  menu = true;
  private t = 0;
  private f: Species;
  private list: Species[];
  private tab = 0;
  private face = 0;
  private sc = new Scroll();
  constructor(f: Species, list: Species[], tab = 0) { this.f = f; this.list = list; this.tab = tab; }
  private show(f: Species): void { this.f = f; this.sc.y = 0; this.t = 0; trim(new Set([f.id])); cry(f.id, f.m); }
  frame(dt: number): void {
    this.t += dt;
    const { f } = this, v = view, land = v.land;
    pageBg(this.t, '#c86878', '#5c2850');
    const back = header(`${num(f.no)} ${f.name}`, '#a83c50');
    const a = area(land ? 460 : 320), pic: Rect = land ? { x: a.x, y: a.y, w: Math.round(a.w * 0.42), h: a.h } : { x: a.x, y: a.y, w: a.w, h: Math.min(124, Math.round(a.h * 0.32)) };
    // the fish in its own water
    const views: View[] = ['side', 'front', 'back'], c = fish(f.id, views[this.face], this.t * 0.9);
    box({ x: pic.x, y: pic.y, w: pic.w, h: pic.h }, '#1c4478');
    clipped({ x: pic.x + 2, y: pic.y + 2, w: pic.w - 4, h: pic.h - 4 }, () => {
      g.save(); g.translate(pic.x + 2, pic.y + 2);
      backdrop(g, f.water, pic.w - 4, pic.h - 4, this.t);
      if (c) g.drawImage(c, Math.round((pic.w - 4) / 2 - c.width / 2), Math.round((pic.h - 4) / 2 - c.height / 2 + Math.sin(this.t * 2) * 2));
      g.restore();
    });
    const at = this.list.indexOf(f), step = (d: number) => this.show(this.list[(at + d + this.list.length) % this.list.length]);
    if (button('prev', { x: pic.x + 4, y: pic.y + pic.h - 22, w: 24, h: 18 }, '<', { col: '#50647c' })) { step(-1); return; }
    if (button('next', { x: pic.x + pic.w - 28, y: pic.y + pic.h - 22, w: 24, h: 18 }, '>', { col: '#50647c' })) { step(1); return; }
    if (button('turn', { x: pic.x + pic.w - 38, y: pic.y + 4, w: 34, h: 15 }, 'TURN', { tiny: true, col: '#50647c' })) this.face = (this.face + 1) % 3;
    f.types.forEach((t, i) => badge(t, pic.x + 5, pic.y + 5 + i * 11));
    if (hot('cry', { x: pic.x + 40, y: pic.y + 20, w: pic.w - 80, h: pic.h - 44 }).hit) cry(f.id, f.m);

    const right: Rect = land ? { x: pic.x + pic.w + 5, y: a.y, w: a.w - pic.w - 5, h: a.h } : { x: a.x, y: pic.y + pic.h + 4, w: a.w, h: a.h - pic.h - 4 };
    const tw = Math.floor((right.w - 6) / 3);
    TABS.forEach((n, i) => { if (button(`tab-${n}`, { x: right.x + i * (tw + 3), y: right.y, w: tw, h: 17 }, n, { tiny: true, col: i === this.tab ? '#d8703c' : '#80506c' })) { this.tab = i; this.sc.y = 0; } });
    const r: Rect = { ...right, y: right.y + 20, h: right.h - 20 };
    let H = 0;
    clipped(r, () => { const y0 = r.y - Math.round(this.sc.y); H = [this.info, this.stats, this.moves][this.tab].call(this, r.x, y0, r.w - 5, r) - y0; });
    this.sc.run(r, H);
    if (back) go(new DexScene());
  }

  private info(x: number, y: number, w: number, clip: Rect): number {
    const { f } = this, txt = wrap(f.dex, w - 14), rec = records[f.id], h = 42 + txt.length * 9;
    panel({ x, y, w, h }, TYPE_INFO[f.types[0]].col);
    label(`${f.kind} Fish`, x + 7, y + 6, INK);
    tiny(f.sci, x + 7, y + 17);
    tiny({ FRESH: 'FRESHWATER', SALT: 'SALTWATER', BOTH: 'FRESH AND SALT' }[f.salt], x + w - 7, y + 8, '#2c6c98', { align: 'right' });
    tiny(`UP TO ${f.m < 1 ? `${Math.round(f.m * 100)} CM` : `${f.m} M`}, ${f.kg < 1 ? `${Math.round(f.kg * 1000)} G` : `${f.kg.toLocaleString('en')} KG`}`, x + 7, y + 26, INK);
    tiny(`USED ${rec?.used ?? 0}   BEATEN ${rec?.beat ?? 0}`, x + w - 7, y + 17, DIM, { align: 'right' });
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
    const fam = family(f);
    if (fam.length > 1) {
      panel({ x, y, w, h: 66 });
      tiny('EVOLUTION', x + 7, y + 6);
      const st = (w - 10) / fam.length;
      fam.forEach((s, i) => {
        const q: Rect = { x: Math.round(x + 5 + i * st), y: y + 13, w: Math.floor(st), h: 34 }, h2 = hot(`fam-${s.id}`, q, clip);
        if (s === f) { g.fillStyle = '#d4ecf4'; g.fillRect(q.x + 2, q.y, q.w - 4, 34); }
        drawIcon(s.id, q.x + (st - 32) / 2, q.y + 1, this.t + i);
        tiny(short(s.name, st - 4), q.x + st / 2, q.y + 27, INK, { align: 'center' });
        if (i) { const lv = fam[i - 1].evo!.lv; label('>', q.x - 2, q.y + 9, '#d8703c'); tiny(`LV${lv}`, q.x, q.y + 19, '#d8703c', { align: 'center' }); }
        if (h2.focus) outline(q);
        if (h2.hit && s !== f) this.show(s);
      });
      const i = fam.indexOf(f), [p, q] = f.evo ? [f, fam[i + 1]] : [fam[i - 1], f];
      if (button('watch', { x: x + w / 2 - 50, y: y + 49, w: 100, h: 14 }, 'WATCH IT EVOLVE', { tiny: true, col: '#8868b0', clip })) go(new EvolveScene(p.id, q.id, () => go(new EntryScene(q, this.list.includes(q) ? this.list : FISH))));
      y += 70;
    }
    return y;
  }
  private stats(x: number, y: number, w: number): number {
    const { f } = this;
    panel({ x, y, w, h: 80 }, TYPE_INFO[f.types[0]].col);
    statBars(f.base, x + 7, y + 6, w - 16, 150);
    tiny('TOTAL', x + 7, y + 69); tiny(String(bst(f)), x + 55, y + 69, INK, { align: 'right' });
    y += 84;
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
