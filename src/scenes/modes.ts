// The other ways to play, away from the fishing.
import { FISH } from '../data/dex.ts';
import { text, wrap } from '../gfx/font.ts';
import { DIM, INK, box, g, header, hot, label, outline, tiny, view, type Rect } from '../gfx/ui.ts';
import { loadStreak, totals } from '../save.ts';
import { go, type Scene } from './app.ts';
import { SetupScene } from './setup.ts';
import { StreakScene } from './streak.ts';
import { TitleScene } from './title.ts';
import { area, drawIcon, pageBg } from './widgets.ts';

export class ModesScene implements Scene {
  menu = true;
  music = 'title';
  private t = 0;
  private streak = loadStreak();
  /** who swims across the cards */
  private at = Math.floor(Math.random() * FISH.length);
  frame(dt: number): void {
    this.t += dt;
    pageBg(this.t);
    const back = header('Battle modes'), land = view.land, r = area(land ? 420 : 320), w = land ? Math.floor((r.w - 6) / 2) : r.w, s = this.streak && !this.streak.done ? this.streak : null, some = (n: number, k: number) => Array.from({ length: n }, (_, i) => FISH[(this.at + k + i * 37 + Math.floor(this.t / 3) * 11) % FISH.length].id);
    if (this.card('Quick battle', { x: r.x, y: r.y, w, h: 112 }, '#3c88c8', 'Two random teams, one battle. You choose how many fish, their level and how hard it gets.', totals.won + totals.lost ? `ALL TIME: ${totals.won} WON, ${totals.lost} LOST` : 'STRAIGHT INTO A BATTLE', some(4, 0), true)) go(new SetupScene());
    if (this.card('Streak', land ? { x: r.x + w + 6, y: r.y, w, h: 112 } : { x: r.x, y: r.y + 118, w, h: 112 }, '#48a068', 'Start with three small fish, trade up after every win, and see how far one team can go.', s ? `${s.wins} WON SO FAR` : totals.best ? `BEST ${totals.best}` : 'ONE LOSS ENDS IT', s ? s.team.map((m) => m.sp) : some(3, 90), false)) go(new StreakScene());
    if (back) go(new TitleScene());
  }
  private card(name: string, r: Rect, col: string, about: string, note: string, fish: string[], vs: boolean): boolean {
    const b = hot(`mode-${name}`, r), { x, w } = r, y = r.y + (b.held ? 1 : 0), mid = x + w / 2, step = Math.min(38, (w - 16) / fish.length);
    box({ ...r, y }, '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.16)' }); box({ x, y, w, h: 18 }, col, INK, { hi: 'rgba(255,255,255,0.35)' });
    label(name, x + 8, y + 5, '#ffffff', { shadow: 'rgba(20,24,48,0.45)' }); tiny(note, x + w - 8, y + 7, '#ffffff', { align: 'right' });
    wrap(about, w - 16).forEach((q, i) => label(q, x + 8, y + 24 + i * 10, INK));
    const gap = vs ? 20 : 0, x0 = mid - (fish.length * step + gap) / 2;
    fish.forEach((id, i) => drawIcon(id, x0 + i * step + (step - 32) / 2 + (vs && i >= fish.length / 2 ? gap : 0), y + r.h - 36, this.t + i));
    if (vs) text(g, 'VS', mid, y + r.h - 27, DIM, { align: 'center' });
    if (b.focus) outline(r);
    return b.hit;
  }
}
