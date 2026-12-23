import { FISH } from '../data/dex.ts';
import { LEGENDS } from '../data/legends.ts';
import { DEX } from '../battle/mon.ts';
import { home } from '../battle/fishing.ts';
import { TALL, text, width } from '../gfx/font.ts';
import { fish, icon, silhouette } from '../gfx/sprites.ts';
import { backdrop } from '../gfx/backdrop.ts';
import { arrive, boardOf } from '../battle/walk.ts';
import { work } from '../gfx/land.ts';
import { INK, button, g, tiny, view } from '../gfx/ui.ts';
import { cry } from '../audio.ts';
import { loadAngler, loadBattle, loadStreak, records, totals } from '../save.ts';
import { SpotsScene } from './angler.ts';
import { go, type Scene } from './app.ts';
import { DexScene } from './dex.ts';
import { OptionsScene, TypesScene } from './options.ts';
import { LegendsScene, beaten, resumeLegend } from './legends.ts';
import { resumeRival } from './rivals.ts';
import { SetupScene, resumeQuick } from './setup.ts';
import { StreakScene, resumeStreak } from './streak.ts';

let logo: HTMLCanvasElement | null = null;
/** FISHMON in chunky letters: gradient, highlight, thick outline. */
function makeLogo(): HTMLCanvasElement {
  const k = 5, s = 'FISHMON', w = width(s, TALL) * k, h = 7 * k, c = document.createElement('canvas'), a = document.createElement('canvas');
  a.width = w; a.height = h;
  const q = a.getContext('2d')!;
  q.imageSmoothingEnabled = false;
  text(q, s, 0, 0, '#ffffff', { scale: k });
  q.globalCompositeOperation = 'source-atop';
  ['#fff8b8', '#ffe868', '#ffd040', '#ffb428', '#f89020', '#f07020', '#e05820'].forEach((col, i) => { q.fillStyle = col; q.fillRect(0, i * k, w, k); });
  for (let x = 0; x < w; x++) { const y = 17 + Math.round(Math.sin(x * 0.09) * 3); q.fillStyle = 'rgba(255,255,255,0.35)'; q.fillRect(x, y, 1, 2); }
  c.width = w + 10; c.height = h + 14;
  const o = c.getContext('2d')!, dark = silhouette(a, '#1c2c5c'), mid = silhouette(a, '#2c64a8');
  for (let y = 0; y <= 5; y++) for (const [dx, dy] of [[-3, -1], [3, -1], [-2, -3], [2, -3], [0, -3], [-3, 1], [3, 1], [-2, 3], [2, 3], [0, 3]]) o.drawImage(dark, 5 + dx, 4 + dy + y);
  for (let y = 1; y <= 4; y++) o.drawImage(mid, 5, 4 + y);
  o.drawImage(a, 5, 4);
  return c;
}

const START = Math.floor(Math.random() * FISH.length);
export class TitleScene implements Scene {
  menu = true;
  music = 'title';
  private t = 0;
  private n = START;
  private at = 0;
  private quick = loadBattle();
  private streak = loadStreak();
  private map = boardOf(loadAngler(), arrive(loadAngler()).area!);
  constructor() { for (const f of FISH) icon(f.id); } // drawn quietly in the background, so the Fishdex opens full
  frame(dt: number): void {
    this.t += dt; this.at += dt;
    if (this.t > 0.8) work(3, this.map); // the map to walk on, ready before it is asked for
    const v = view, land = v.land, id = FISH[this.n % FISH.length].id, w = home(DEX[id]), cw = land ? Math.round(v.w * 0.56) : v.w, menuW = land ? Math.min(190, v.w - cw - v.right - 8) : Math.min(210, v.w - 36);
    logo ??= makeLogo();
    const floor = land ? v.h - 26 : Math.round(v.h * 0.5), px = Math.round(v.left + (cw - v.left) / 2);
    backdrop(w, v.w, v.h, this.t, { foe: [px, floor], me: [-200, floor] });
    // one fish after another swims through
    const T = 6.2, c = fish(id, 'side', this.t * 1.1), nx = FISH[(this.n + 7) % FISH.length].id;
    fish(nx, 'side', this.t);
    if (c) {
      const inK = Math.min(1, this.at / 0.9), outK = Math.max(0, this.at - T + 0.9) / 0.9, e = 1 - (1 - inK) ** 3, x = px + (1 - e) * (v.w * 0.9) - outK * outK * v.w, y = floor - 42 + Math.sin(this.t * 1.7) * 3;
      g.fillStyle = 'rgba(16,28,56,0.25)'; const sw = Math.round(c.width * 0.32); for (let j = -2; j <= 2; j++) g.fillRect(Math.round(x - sw + j * j * 3), floor - 3 + j, sw * 2 - j * j * 6, 1);
      g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2));
      if (this.at < 0.05) cry(id, DEX[id].m);
      if (this.at > T) { this.at = 0; this.n += 7; }
    }
    const ly = v.top + (land ? 12 : Math.max(10, Math.round(v.h * 0.07)));
    g.drawImage(logo, Math.round(px - logo.width / 2), Math.round(ly + Math.sin(this.t * 1.3) * 2));
    tiny('CATCH AND BATTLE REAL FISH', px, ly + 54, '#ffffff', { align: 'center', shadow: INK });

    const items: [string, string, string, () => void][] = [];
    if (this.quick) items.push(['Continue battle', `VS ${this.quick.foe}`, '#d8703c', () => ({ streak: resumeStreak, quick: resumeQuick, rival: resumeRival, angler: resumeRival, legend: resumeLegend })[this.quick!.mode](this.quick!)]);
    const got = FISH.filter((f) => records[f.id]?.caught).length;
    items.push(['Go fishing', got ? `${got} OF ${FISH.length} CAUGHT` : 'CATCH A TEAM OF YOUR OWN', '#e09828', () => go(new SpotsScene())]);
    items.push(['Quick battle', 'RANDOM TEAMS', '#3c88c8', () => go(new SetupScene())]);
    items.push(['Streak', this.streak && !this.streak.done ? `${this.streak.wins} WON SO FAR` : totals.best ? `BEST ${totals.best}` : 'HOW FAR CAN ONE TEAM GO?', '#48a068', () => go(new StreakScene())]);
    const down = LEGENDS.filter((l) => beaten(l)).length;
    items.push(['Legends', down ? `${down} OF ${LEGENDS.length} BEATEN` : 'ONE GIANT AGAINST YOUR TEAM', '#7c58b0', () => go(new LegendsScene())]);
    items.push(['Fishdex', `${FISH.length} FISH`, '#c85870', () => go(new DexScene())]);
    const small = 24, gap = 4, room = land ? v.h - v.top - v.bottom - 12 : v.h - floor - 20 - v.bottom, bh = Math.min(38, Math.floor((room - small - gap * items.length) / items.length));
    const mx = Math.round(land ? cw + (v.w - v.right - cw - menuW) / 2 : (v.w - menuW) / 2);
    let y = Math.round(land ? v.top + (v.h - v.top - v.bottom - (items.length * (bh + gap) + small)) / 2 : floor + 16 + Math.max(0, (room - (items.length * (bh + gap) + small)) / 2));
    for (const [name, sub, col, f] of items) { if (button(`menu-${name}`, { x: mx, y, w: menuW, h: bh }, name, { col, sub: bh >= 28 ? sub : undefined })) f(); y += bh + gap; }
    const half = (menuW - gap) / 2;
    if (button('menu-types', { x: mx, y, w: half, h: small }, 'TYPE CHART', { tiny: true, col: '#8868b0' })) go(new TypesScene());
    if (button('menu-options', { x: mx + half + gap, y, w: half, h: small }, 'OPTIONS', { tiny: true, col: '#687890' })) go(new OptionsScene());
  }
}
