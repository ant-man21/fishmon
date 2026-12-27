// The three saves: play on in one, start a new one, or empty one.
import { arrive, boardOf } from '../battle/walk.ts';
import type { Angler } from '../battle/fishing.ts';
import { FISH } from '../data/dex.ts';
import { SPOT_BY } from '../data/tackle.ts';
import { work } from '../gfx/land.ts';
import { spotThumb } from '../gfx/shore.ts';
import { DIM, INK, box, button, g, header, hot, label, outline, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { SLOTS, begun, erase, loadAngler, peek, slotNow, useSlot } from '../save.ts';
import { wrapUp } from '../moving.ts';
import { settle } from './angler.ts';
import { go, type Scene } from './app.ts';
import { CodeScene } from './code.ts';
import { TitleScene } from './title.ts';
import { askWay, wayOf } from './trip.ts';
import { area, drawIcon, pageBg } from './widgets.ts';
import { WorldScene } from './world.ts';

export const dayOf = (a: Angler): number => Math.floor(a.clock / 1440) + 1;
/** Out on the map, where you stood last. Fish that grew just before the app was closed learn their moves first. */
export function play(n = slotNow()): void {
  if (n !== slotNow()) useSlot(n);
  const a = loadAngler(), out = () => go(new WorldScene());
  if (a.grew?.length) settle(a, out); else out();
}

export class SavesScene implements Scene {
  menu = true;
  music = 'title';
  private t = 0;
  /** the save that is about to be emptied, once that is said twice */
  private sure = 0;
  /** what just happened to a save, said below them */
  private note: string;
  private list = this.look();
  constructor(note = '') { this.note = note; }
  private look() { return SLOTS.map((n) => { const s = begun(n) ? peek(n) : null; return { n, s, map: s && boardOf(s.a, arrive(s.a).area!) }; }); }
  frame(dt: number): void {
    this.t += dt;
    pageBg(this.t);
    const back = header('Saves'), r = area(420), h = Math.min(r.w >= 400 ? 62 : 84, Math.floor((r.h - 8) / SLOTS.length));
    work(4, ...this.list.flatMap((q) => q.map ?? []));
    this.list.forEach((_, i) => this.card(i, { x: r.x, y: r.y + i * (h + 4), w: r.w, h }));
    wrap(this.note, r.w).forEach((m, i) => label(m, r.x + r.w / 2, r.y + SLOTS.length * (h + 4) + 4 + i * 10, '#ffffff', { align: 'center', shadow: 'rgba(20,24,48,0.5)' }));
    if (button('code', { x: view.w - view.right - 62, y: view.top + 3, w: 58, h: 16 }, 'SECRET CODE', { tiny: true, col: '#48a068' })) go(new CodeScene());
    if (back) go(new TitleScene());
  }
  private card(i: number, r: Rect): void {
    const { n, s, map } = this.list[i], { x, y, w, h } = r, on = n === slotNow();
    if (s && this.sure === n) {
      const bw = Math.min(120, (w - 18) / 2), by = y + h - 26;
      box(r, '#f8e4dc', INK, { lo: 'rgba(160,40,40,0.18)' });
      label(`Delete save ${n} for good?`, x + w / 2, y + Math.round((h - 26 - 20) / 2), INK, { align: 'center' }); tiny(`DAY ${dayOf(s.a)}, ${s.caught} CAUGHT. YOU CANNOT GET IT BACK.`, x + w / 2, y + Math.round((h - 26 - 20) / 2) + 13, '#b83828', { align: 'center' });
      if (button('keep', { x: x + w / 2 - bw - 3, y: by, w: bw, h: 21 }, 'KEEP IT', { tiny: true, col: '#48a068' })) this.sure = 0;
      if (button('erase', { x: x + w / 2 + 3, y: by, w: bw, h: 21 }, 'DELETE', { tiny: true, col: '#c04838' })) { erase(n); this.sure = 0; this.list = this.look(); }
      return;
    }
    const cut = s ? 64 : 0, wide = w >= 400, b = hot(`slot-${n}`, { x, y, w: w - cut, h }), ph = Math.min(42, h - 8);
    box(r, b.held ? '#dce8ec' : s ? '#f4f4ea' : '#c4d4dc', on ? '#c87820' : INK, { lo: 'rgba(40,60,100,0.16)' });
    if (b.focus) outline(r);
    if (!s || !map) { label('New game', x + w / 2, y + h / 2 - 9, INK, { align: 'center' }); tiny(`SAVE ${n} IS EMPTY`, x + w / 2, y + h / 2 + 4, '#48586c', { align: 'center' }); if (b.hit) askWay(n, () => play(n), () => go(new SavesScene())); return; }
    const { a, caught } = s, tx = x + 68, won = Object.values(a.beat).filter(Boolean).length, py = wide ? y + Math.round((h - ph) / 2) : y + 4;
    box({ x: x + 4, y: py, w: 58, h: ph }, '#1c4478', INK, { round: 1 });
    const c = spotThumb(map.area.id, 56, ph - 2); if (c) g.drawImage(c, x + 5, py + 1);
    const way = wayOf(a.mode), ww = width(way.name.toUpperCase(), TINY) + 6; label(`Save ${n}`, tx, py + 1, INK); box({ x: tx + 38, y: py, w: ww, h: 9 }, way.col, INK, { round: 1 }); tiny(way.name.toUpperCase(), tx + 38 + ww / 2, py + 2, '#ffffff', { align: 'center' }); if (on) tiny('LAST PLAYED', tx + 42 + ww, py + 3, '#b86818');
    tiny(`${SPOT_BY[map.area.id].name.toUpperCase()}, DAY ${dayOf(a)}`, tx, py + 13, INK);
    tiny(`${caught} OF ${FISH.length} CAUGHT`, tx, py + 22, caught ? '#2c7c58' : DIM);
    tiny(`${won} RIVAL${won === 1 ? '' : 'S'} BEATEN`, tx, py + 31, won ? '#b83828' : DIM);
    const step = Math.min(34, ((wide ? w - cut - 172 : w - 12) - 32) / 5); // the team, one behind the other when there is little room
    a.team.forEach((m, k) => drawIcon(m.sp, (wide ? x + 168 : x + 6) + k * step, wide ? y + h / 2 - 12 : y + h - 30, this.t + k));
    if (!a.team.length) tiny('NO FISH YET', wide ? x + 172 : x + 7, wide ? y + h / 2 - 3 : y + h - 20, DIM);
    const by = wide ? y + Math.round(h / 2) - 20 : y + 14;
    if (button(`file-${n}`, { x: x + w - 61, y: by, w: 56, h: 18 }, 'SAVE TO FILE', { tiny: true, col: '#3c88b4' })) this.file(n);
    else if (button(`drop-${n}`, { x: x + w - 61, y: by + 21, w: 56, h: 18 }, 'DELETE', { tiny: true, col: '#8894a4' })) this.sure = n;
    else if (b.hit) play(n);
  }
  /** Through the phone's own way of sharing, to keep or to send; where there is none, it is downloaded. */
  private file(n: number): void {
    const name = `fishmon-save-${n}.txt`, f = new File([wrapUp(n)], name, { type: 'text/plain' }), down = (): void => {
      const u = URL.createObjectURL(f), l = document.createElement('a'); l.href = u; l.download = name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); this.note = `Saved in your downloads as ${name}.`;
    };
    if (navigator.canShare?.({ files: [f] })) navigator.share({ files: [f] }).then(() => { this.note = `Save ${n} is in the file.`; }, (e: Error) => { if (e.name !== 'AbortError') down(); }); else down();
  }
}
