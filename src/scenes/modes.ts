// The other ways to play, away from the fishing.
import { FISH } from '../data/dex.ts';
import { LEGENDS } from '../data/legends.ts';
import { TINY, text, width, wrap } from '../gfx/font.ts';
import { DIM, INK, box, g, header, hot, label, outline, tiny, view, type Rect } from '../gfx/ui.ts';
import { loadStreak, totals } from '../save.ts';
import { go, type Scene } from './app.ts';
import { LegendsScene, beaten } from './legends.ts';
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
    const back = header('Battle modes'), land = view.land, r = area(land ? 420 : 320), w = land ? Math.floor((r.w - 12) / 3) : r.w, h = land ? Math.min(150, r.h) : Math.min(112, Math.floor((r.h - 12) / 3)), at = (i: number): Rect => ({ x: r.x + (land ? i * (w + 6) : 0), y: r.y + (land ? 0 : i * (h + 6)), w, h }), down = LEGENDS.filter((l) => beaten(l)).length, s = this.streak && !this.streak.done ? this.streak : null, some = (n: number, k: number) => Array.from({ length: n }, (_, i) => FISH[(this.at + k + i * 37 + Math.floor(this.t / 3) * 11) % FISH.length].id);
    if (this.card('Quick battle', at(0), '#3c88c8', 'Two random teams, one battle. You choose how many fish, their level and how hard it gets.', totals.won + totals.lost ? `ALL TIME: ${totals.won} WON, ${totals.lost} LOST` : 'STRAIGHT INTO A BATTLE', some(land ? 2 : 4, 0), true)) go(new SetupScene());
    if (this.card('Streak', at(1), '#48a068', 'Start with three small fish, trade up after every win, and see how far one team can go.', s ? `${s.wins} WON SO FAR` : totals.best ? `BEST ${totals.best}` : 'ONE LOSS ENDS IT', s ? s.team.map((m) => m.sp) : some(3, 90), false)) go(new StreakScene());
    if (this.card('Legends', at(2), '#7c58b0', 'Ten fish out of real stories. Each takes on your whole team, alone.', down ? `${down} OF ${LEGENDS.length} BEATEN` : 'YOUR FISH OR BORROWED ONES', Array.from({ length: land ? 3 : 5 }, (_, i) => LEGENDS[(this.at + i * 2 + Math.floor(this.t / 3)) % LEGENDS.length].id), false)) go(new LegendsScene());
    if (back) go(new TitleScene());
  }
  private card(name: string, r: Rect, col: string, about: string, note: string, fish: string[], vs: boolean): boolean {
    const b = hot(`mode-${name}`, r), { x, w } = r, y = r.y + (b.held ? 1 : 0), mid = x + w / 2, step = Math.min(38, (w - 16) / fish.length);
    box({ ...r, y }, '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.16)' }); box({ x, y, w, h: 18 }, col, INK, { hi: 'rgba(255,255,255,0.35)' });
    label(name, x + 8, y + 5, '#ffffff', { shadow: 'rgba(20,24,48,0.45)' });
    const fits = width(name) + width(note, TINY) + 24 < w; // sideways the cards are narrow
    if (fits) tiny(note, x + w - 8, y + 7, '#ffffff', { align: 'right' }); else tiny(note, x + 8, y + 23, DIM);
    wrap(about, w - 16).forEach((q, i) => label(q, x + 8, y + (fits ? 24 : 33) + i * 10, INK));
    const gap = vs ? 20 : 0, x0 = mid - (fish.length * step + gap) / 2;
    fish.forEach((id, i) => drawIcon(id, x0 + i * step + (step - 32) / 2 + (vs && i >= fish.length / 2 ? gap : 0), y + r.h - 36, this.t + i));
    if (vs) text(g, 'VS', mid, y + r.h - 27, DIM, { align: 'center' });
    if (b.focus) outline(r);
    return b.hit;
  }
}
