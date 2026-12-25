import { refreshMusic } from '../audio.ts';
import { TINY, text, wrap } from '../gfx/font.ts';
import { TRIANGLES, TYPES, TYPE_INFO, WHY, eff1, type Type } from '../data/types.ts';
import { DIM, INK, badge, button, clipped, g, header, hot, label, outline, panel, tiny, view } from '../gfx/ui.ts';
import { setMode } from '../battle/fishing.ts';
import { loadAngler, records, saveAngler, saveRecords, saveSettings, settings, slotNow, totals } from '../save.ts';
import { mix } from '../art/color.ts';
import { go, type Scene } from './app.ts';
import { TitleScene } from './title.ts';
import { WAYS, wayOf } from './trip.ts';
import { Scroll, area, pageBg } from './widgets.ts';

declare const __BUILD__: string;

export class OptionsScene implements Scene {
  menu = true;
  private t = 0;
  private sure = false;
  private a = loadAngler();
  private sc = new Scroll();
  private leave: () => void;
  constructor(leave: () => void = () => go(new TitleScene())) { this.leave = leave; }
  frame(dt: number): void {
    this.t += dt;
    pageBg(this.t);
    const back = header('Settings'), land = view.land, r = area(land ? 480 : 260), cols = land ? 2 : 1;
    const q = { ...r, h: r.h - 10 }, iw = r.w - 5, bw = Math.floor((iw - (cols - 1) * 4) / cols), y0 = q.y - Math.round(this.sc.y), way = wayOf(this.a.mode), about = wrap(way.about, iw - 14), top = 45 + about.length * 9;
    let n = 0;
    const pick = (name: string, opts: string[], cur: number, set: (i: number) => void, x: number, y: number, w0: number, col = '#d8703c') => {
      tiny(name, x + 7, y + 6);
      const w = (w0 - 12 - (opts.length - 1) * 3) / opts.length;
      opts.forEach((o, i) => { if (button(`${name}${i}`, { x: Math.round(x + 6 + i * (w + 3)), y: y + 14, w: Math.floor(w), h: 20 }, o, { tiny: true, col: i === cur ? col : '#7890a4', clip: q })) set(i); });
    };
    const row = (name: string, opts: string[], cur: number, set: (i: number) => void) => {
      const X = r.x + (n % cols) * (bw + 4), y = y0 + top + Math.floor(n++ / cols) * 44; panel({ x: X, y, w: bw, h: 40 });
      pick(name, opts, cur, (i) => { set(i); saveSettings(); }, X, y, bw);
    };
    clipped(q, () => {
      panel({ x: r.x, y: y0, w: iw, h: top - 4 }, way.col); // belongs to the save that was played last
      pick('HOW YOU PLAY', WAYS.map((w) => w.name.toUpperCase()), WAYS.indexOf(way), (i) => { this.a = loadAngler(); setMode(this.a, WAYS[i].id); saveAngler(this.a); }, r.x, y0, iw, way.col); tiny(`IN SAVE ${slotNow()}`, r.x + iw - 7, y0 + 6, DIM, { align: 'right' });
      about.forEach((s, i) => label(s, r.x + 7, y0 + 38 + i * 9, INK));
      row('SOUND EFFECTS', ['ON', 'OFF'], settings.sound ? 0 : 1, (i) => { settings.sound = i === 0; });
      row('MUSIC', ['ON', 'OFF'], settings.music ? 0 : 1, (i) => { settings.music = i === 0; refreshMusic(); });
      row('BATTLE SPEED', ['RELAXED', 'NORMAL', 'FAST'], settings.speed, (i) => { settings.speed = i; });
      row('SHOW STRONG AND WEAK MOVES', ['ON', 'OFF'], settings.hints ? 0 : 1, (i) => { settings.hints = i === 0; });
      row('WEIGHTS AND SIZES', ['FREEDOM: LB, FT', 'NERD: KG, M'], settings.lb ? 0 : 1, (i) => { settings.lb = i === 0; });
      const y = y0 + top + (land ? Math.floor(n / cols) : n) * 44 + (land ? 10 : 0), cx = land ? r.x + bw + 4 + bw / 2 : r.x + iw / 2, b = { x: cx - 60, y: y + 2, w: 120, h: 18 };
      if (!this.sure) { if (button('clear', b, `CLEAR RECORDS OF SAVE ${slotNow()}`, { tiny: true, col: '#50647c', clip: q })) this.sure = true; }
      else if (button('clear2', b, 'TAP AGAIN TO CLEAR', { tiny: true, col: '#b8485c', clip: q })) { this.sure = false; for (const k of Object.keys(records)) delete records[k]; totals.won = totals.lost = totals.best = 0; saveRecords(); }
    });
    this.sc.run(q, top + (land ? Math.ceil(n / cols) * 44 : n * 44 + 22));
    tiny(`BUILD ${__BUILD__}`, view.w / 2, view.h - view.bottom - 9, 'rgba(255,255,255,0.6)', { align: 'center' });
    if (back) this.leave();
  }
}

/** The matchups, one type at a time, and the whole chart below. */
export class TypesScene implements Scene {
  menu = true;
  private t = 0;
  private sel: Type = 'TIDE';
  private sc = new Scroll();
  private back: () => void;
  constructor(back: () => void = () => go(new TitleScene())) { this.back = back; }
  frame(dt: number): void {
    this.t += dt;
    pageBg(this.t);
    const back = header('Type chart'), r = area(330), T = this.sel, C = TYPE_INFO[T].col;
    let H = 0;
    clipped(r, () => {
      const y0 = r.y - Math.round(this.sc.y), w = r.w - 5, per = w > 290 ? 8 : 4, cw = Math.floor((w - (per - 1) * 2) / per);
      let y = y0;
      TYPES.forEach((t, i) => {
        const q = { x: r.x + (i % per) * (cw + 2), y: y + Math.floor(i / per) * 17, w: cw, h: 15 }, h = hot(`t-${t}`, q, r);
        g.fillStyle = INK; g.fillRect(q.x, q.y, q.w, q.h); g.fillStyle = TYPE_INFO[t].col; g.fillRect(q.x + 1, q.y + 1, q.w - 2, q.h - 2);
        text(g, t, q.x + cw / 2, q.y + 5, '#ffffff', { align: 'center', font: TINY });
        if (t === T) { outline(q, '#ffffff'); outline({ x: q.x + 1, y: q.y + 1, w: q.w - 2, h: q.h - 2 }, '#ffffff'); }
        if (h.hit) this.sel = t;
      });
      y += Math.ceil(16 / per) * 17 + 3;
      const hits = (e: number) => TYPES.filter((d) => eff1(T, d) === e), takes = (e: number) => TYPES.filter((a) => eff1(a, T) === e);
      // the strong and useless matchups come with their reason, the others are just listed
      const rows: { name: string; l: Type[]; why?: string[][] }[] = [
        { name: 'ITS MOVES HIT HARD (X2)', l: hits(2), why: [] }, { name: 'ITS MOVES DO NOTHING TO', l: hits(0), why: [] }, { name: 'ITS MOVES HIT SOFTLY (X1/2)', l: hits(0.5) },
        { name: 'IT IS WEAK TO (X2)', l: takes(2), why: [] }, { name: 'IT IGNORES (X0)', l: takes(0), why: [] }, { name: 'IT RESISTS (X1/2)', l: takes(0.5) },
      ].filter((x) => x.l.length);
      for (const q of rows) if (q.why) q.why = q.l.map((t) => wrap(WHY[q.name.startsWith('ITS') ? `${T}>${t}` : `${t}>${T}`].toUpperCase(), w - 60, TINY));
      const n = Math.floor((w - 12) / 41), about = wrap(TYPE_INFO[T].about, w - 14), tall = (q: string[]) => Math.max(11, q.length * 7 + 3);
      const h = 22 + about.length * 9 + rows.reduce((s, q) => s + 13 + (q.why ? q.why.reduce((k, x) => k + tall(x), 0) : Math.ceil(q.l.length / n) * 11), 0);
      panel({ x: r.x, y, w, h }, C);
      label(T, r.x + 7, y + 6, mix(C, '#101830', 0.25));
      about.forEach((s, i) => label(s, r.x + 7, y + 17 + i * 9, INK));
      let yy = y + 19 + about.length * 9;
      for (const q of rows) {
        tiny(q.name, r.x + 7, yy + 2, DIM); yy += 10;
        if (q.why) q.why.forEach((x, i) => { badge(q.l[i], r.x + 7, yy); x.forEach((s, k) => tiny(s, r.x + 51, yy + 2 + k * 7, INK)); yy += tall(x); });
        else { q.l.forEach((t, i) => badge(t, r.x + 7 + (i % n) * 41, yy + Math.floor(i / n) * 11)); yy += Math.ceil(q.l.length / n) * 11; }
        yy += 3;
      }
      y += h + 4;
      panel({ x: r.x, y, w, h: 58 });
      tiny('ROCK, PAPER, SCISSORS: EACH BEATS THE NEXT', r.x + 7, y + 6);
      TRIANGLES.forEach((tri, i) => { let x = r.x + 7; [...tri, tri[0]].forEach((t, k) => { badge(t, x, y + 16 + i * 13); x += 39; if (k < 3) { label('>', x + 2, y + 17 + i * 13, INK); x += 9; } }); });
      y += 62;
      // whole chart: attack down the side, defence along the top
      const cell = Math.min(14, Math.floor((w - 48) / 16)), h2 = 34 + 16 * cell;
      panel({ x: r.x, y, w, h: h2 });
      tiny('MOVE TYPE DOWN THE SIDE, TARGET ALONG THE TOP', r.x + 7, y + 6);
      const gx = r.x + 42, gy = y + 27;
      TYPES.forEach((d, i) => { [...d.slice(0, 2)].forEach((c, k) => tiny(c, gx + i * cell + cell / 2, y + 14 + k * 6, d === T ? '#c03020' : DIM, { align: 'center' })); });
      TYPES.forEach((a, j) => {
        tiny(a, gx - 3, gy + j * cell + (cell - 5) / 2, a === T ? '#c03020' : INK, { align: 'right' });
        TYPES.forEach((d, i) => { const e = eff1(a, d); g.fillStyle = e === 2 ? '#58b868' : e === 0.5 ? '#e09070' : e === 0 ? '#404858' : (i + j) % 2 ? '#e4e8e0' : '#dce0d8'; g.fillRect(gx + i * cell, gy + j * cell, cell - 1, cell - 1); if (e !== 1 && cell >= 8) tiny(e === 2 ? '2' : e === 0 ? '0' : '-', gx + i * cell + (cell - 1) / 2 + 0.5, gy + j * cell + (cell - 6) / 2, '#ffffff', { align: 'center' }); });
      });
      y += h2 + 4;
      H = y - y0;
    });
    this.sc.run(r, H);
    if (back) this.back();
  }
}
