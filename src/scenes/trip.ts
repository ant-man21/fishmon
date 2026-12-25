// How do you want to play? The three ways, for a new game and in the settings.
import { setMode, type Mode } from '../battle/fishing.ts';
import { sfx } from '../audio.ts';
import { wrap } from '../gfx/font.ts';
import { backdrop } from '../gfx/backdrop.ts';
import { tackleIcon } from '../gfx/shore.ts';
import { fish, silhouette } from '../gfx/sprites.ts';
import { INK, box, clipped, g, header, hot, label, outline, tiny, view, type Rect } from '../gfx/ui.ts';
import { loadAngler, saveAngler, useSlot, slotNow } from '../save.ts';
import { go, type Scene } from './app.ts';
import { paper } from './logbook.ts';
import { area, pageBg } from './widgets.ts';

export interface Way { id: Mode; name: string; col: string; about: string; note: string }
export const WAYS: Way[] = [
  { id: 'guided', name: 'Guided Trip', col: '#48a068', about: 'A guide shows you the ropes: what bites here, on which bait and when, and how to work a lure.', note: 'ALL THE HELP THERE IS' },
  { id: 'discovery', name: 'Discovery', col: '#a87030', about: 'Find it out yourself, or win battles and be told. It all goes in your logbook. Rare fish bite more often.', note: 'NO TIPS, JUST YOUR LOGBOOK' },
  { id: 'open', name: 'Open Water', col: '#3c80c0', about: 'Every water and every rival is open, with all the tackle and the best rod. Nothing ever runs out.', note: 'EVERYTHING UNLOCKED' },
];
export const wayOf = (m?: Mode): Way => WAYS.find((w) => w.id === (m ?? 'guided'))!;

/** A little view of each: a fish in plain sight, dark shapes and an open book, and the wide sea. */
function picture(w: Way, r: Rect, t: number): void {
  box(r, '#1c4478'); const W = r.w - 4, H = r.h - 4;
  clipped({ x: r.x + 2, y: r.y + 2, w: W, h: H }, () => {
    g.save(); g.translate(r.x + 2, r.y + 2); backdrop({ guided: 'pond', discovery: 'creek', open: 'blue' }[w.id], W, H, t);
    const swim = (id: string, x: number, y: number, k: number, dark = false): void => { const c = fish(id, 'side', t * 0.9 + x); if (!c) return; g.save(); g.translate(Math.round(x), Math.round(y + Math.sin(t * 1.8 + x) * 2)); g.scale(k, Math.abs(k)); g.drawImage(dark ? silhouette(c, '#183450') : c, -(c.width >> 1), -(c.height >> 1)); g.restore(); };
    if (w.id === 'guided') {
      swim('largemouth-bass', W * 0.42, H * 0.56, 1); const x = Math.round(W * 0.78), y = Math.round(H * 0.3); // what it likes, for everybody to see
      box({ x: x - 13, y: y - 11, w: 27, h: 22 }, '#f8f8e8', INK, { round: 2 }); g.fillStyle = '#f8f8e8'; g.fillRect(x - 10, y + 10, 5, 2); g.fillStyle = INK; g.fillRect(x - 10, y + 12, 3, 1); tackleIcon('worm', x - 6, y - 7);
    } else if (w.id === 'discovery') {
      swim('walleye', W * 0.3, H * 0.5, 1, true); label('?', W * 0.3, H * 0.5 - 4, '#d8f0f8', { align: 'center', shadow: '#183450' });
      const x = W - 66, y = Math.round(H * 0.16), b: Rect = { x, y, w: 30, h: 38 }; paper(b); paper({ ...b, x: x + 29 }); tackleIcon('minnow', x + 16, y + 6); g.fillStyle = '#4c5c80'; for (const [i, l] of [10, 7, 9].entries()) g.fillRect(x + 17, y + 22 + i * 4, l, 1); for (const [i, l] of [9, 11, 6, 9].entries()) g.fillRect(x + 46, y + 9 + i * 6, l, 1);
    } else { swim('yellowfin-tuna', W * 0.2, H * 0.3, 0.5); swim('wahoo', W * 0.86, H * 0.76, -0.5); swim('blue-marlin', W * 0.54, H * 0.5, 1); }
    g.restore();
  });
}

/** A new game: first the way you want to play it. */
export class TripScene implements Scene {
  menu = true;
  music = 'title';
  private t = 0;
  private n: number;
  private then: () => void;
  private leave: () => void;
  constructor(n: number, then: () => void, leave: () => void) { this.n = n; this.then = then; this.leave = leave; }
  frame(dt: number): void {
    this.t += dt; pageBg(this.t);
    const back = header('How do you want to play?'), land = view.land, r = area(land ? 480 : 300), foot = 12, cols = land ? 3 : 1, w = Math.floor((r.w - (cols - 1) * 5) / cols), h = land ? r.h - foot : Math.min(150, Math.floor((r.h - foot - 8) / 3));
    WAYS.forEach((k, i) => {
      const q: Rect = { x: r.x + (land ? i * (w + 5) : 0), y: r.y + (land ? 0 : i * (h + 4)), w, h }, b = hot(`way-${k.id}`, q), about = wrap(k.about, w - 14), top = 17, ph = h - top - 15 - about.length * 9, d = b.held ? 1 : 0;
      box({ ...q, y: q.y + d }, '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.16)' }); box({ x: q.x, y: q.y + d, w, h: top }, k.col, INK, { hi: 'rgba(255,255,255,0.35)' });
      label(k.name, q.x + (land ? w / 2 : 7), q.y + d + 5, '#ffffff', { align: land ? 'center' : 'left', shadow: 'rgba(20,24,48,0.45)' }); if (!land) tiny(k.note, q.x + w - 7, q.y + d + 6, '#ffffff', { align: 'right' });
      if (ph > 20) picture(k, { x: q.x + 4, y: q.y + d + top + 3, w: w - 8, h: ph }, this.t + i * 3);
      about.forEach((s, j) => label(s, q.x + 7, q.y + d + h - 8 - (about.length - j) * 9, INK));
      if (b.focus) outline(q);
      if (b.hit) { if (this.n !== slotNow()) useSlot(this.n); const a = loadAngler(); setMode(a, k.id); saveAngler(a); sfx('shine'); this.then(); }
    });
    tiny('YOU CAN CHANGE THIS AT ANY TIME IN THE SETTINGS', r.x + r.w / 2, r.y + r.h - 6, '#ffffff', { align: 'center' });
    if (back) this.leave();
  }
}
/** Ask first, when nothing has been played in this save yet. */
export const askWay = (n: number, then: () => void, leave: () => void): void => go(new TripScene(n, then, leave));

