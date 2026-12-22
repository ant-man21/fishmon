// After a battle: fish that grew may have new moves to learn.
import type { Grew } from '../battle/fishing.ts';
import { spec, type Mon } from '../battle/mon.ts';
import { learn, toLearn } from '../battle/streak.ts';
import { MOVES } from '../data/moves.ts';
import { sfx } from '../audio.ts';
import { wrap } from '../gfx/font.ts';
import { INK, button, clipped, header, hot, label, outline, panel, tiny } from '../gfx/ui.ts';
import { go, type Scene } from './app.ts';
import { Scroll, area, drawIcon, moveCard, pageBg } from './widgets.ts';

/** One new move at a time, saved after each, so closing the app loses nothing. */
export function grow(s: { team: Mon[]; grew?: Grew[] }, save: () => void, done: () => void): void {
  for (;;) {
    const x = s.grew?.[0], m = x && s.team[x.i];
    if (!x) { done(); return; }
    const id = m && toLearn(m, x.from).find((q) => !x.skip?.includes(q));
    if (!m || !id) { s.grew!.shift(); save(); continue; }
    go(new LearnScene(m, id, (slot) => {
      if (slot >= 0) learn(m, id, slot);
      (x.skip ??= []).push(id); // settled either way
      save(); grow(s, save, done);
    }));
    return;
  }
}

/** Four moves is the limit: which one goes? */
class LearnScene implements Scene {
  private t = 0;
  private sc = new Scroll();
  private m: Mon;
  private id: string;
  private done: (slot: number) => void;
  constructor(m: Mon, id: string, done: (slot: number) => void) { this.m = m; this.id = id; this.done = done; sfx('level'); }
  frame(dt: number): void {
    this.t += dt;
    pageBg(this.t, '#58a878', '#1c4c60');
    header('New move', '#2c7c58', false);
    const r = area(320, 28), free = this.m.moves.length < 4, nm = spec(this.m).name;
    let H = 0;
    clipped(r, () => {
      const y0 = r.y - Math.round(this.sc.y), w = r.w - 5;
      let y = y0;
      const line = wrap(free ? `${nm} learned ${MOVES[this.id].name}!` : `${nm} wants to learn ${MOVES[this.id].name}, but it already knows four moves.`, w - 48), h = Math.max(32, 12 + line.length * 10);
      panel({ x: r.x, y, w, h }); drawIcon(this.m.sp, r.x + 6, y + h / 2 - 12, this.t); line.forEach((s, i) => label(s, r.x + 42, y + 7 + i * 10, INK));
      y += h + 4;
      y += moveCard(MOVES[this.id], r.x, y, w) + 6;
      if (!free) {
        tiny('TAP THE MOVE TO REPLACE', r.x + 2, y, '#ffffff'); y += 9;
        this.m.moves.forEach((v, i) => {
          const ch = moveCard(MOVES[v.id], r.x, y, w, { draw: false }), q = { x: r.x, y, w, h: ch }, hit = hot(`old-${i}`, q, r);
          moveCard(MOVES[v.id], r.x, y, w);
          if (hit.held || hit.focus) outline(q);
          if (hit.hit) { sfx('level'); this.done(i); }
          y += ch + 3;
        });
      }
      H = y - y0;
    });
    this.sc.run(r, H);
    if (free ? button('ok', { x: r.x, y: r.y + r.h + 4, w: r.w, h: 24 }, 'Great!', { col: '#48a068' }) : button('no', { x: r.x, y: r.y + r.h + 4, w: r.w, h: 24 }, 'Keep the old moves', { col: '#687890' })) this.done(free ? this.m.moves.length : -1);
  }
}
