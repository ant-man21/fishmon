import { FISH } from '../data/dex.ts';
import { SPOT_BY } from '../data/tackle.ts';
import { DEX } from '../battle/mon.ts';
import { home } from '../battle/fishing.ts';
import { TALL, text, width } from '../gfx/font.ts';
import { fish, icon } from '../gfx/sprites.ts';
import { logo } from '../gfx/logo.ts';
import { backdrop } from '../gfx/backdrop.ts';
import { arrive, boardOf } from '../battle/walk.ts';
import { work } from '../gfx/land.ts';
import { spotThumb } from '../gfx/shore.ts';
import { INK, box, button, face, g, hot, tiny, view, type Rect } from '../gfx/ui.ts';
import { cry } from '../audio.ts';
import { tally } from '../battle/log.ts';
import { SLOTS, begun, loadBattle, peek, records, slotNow } from '../save.ts';
import { go, type Scene } from './app.ts';
import { DexScene } from './dex.ts';
import { ModesScene } from './modes.ts';
import { resumeLegend } from './legends.ts';
import { OptionsScene, TypesScene } from './options.ts';
import { resumePinchy } from './pinchy.ts';
import { resumeRival } from './rivals.ts';
import { SavesScene, dayOf, play } from './saves.ts';
import { resumeQuick } from './setup.ts';
import { resumeStreak } from './streak.ts';
import { askWay, wayOf } from './trip.ts';

const START = Math.floor(Math.random() * FISH.length);
export class TitleScene implements Scene {
  menu = true;
  music = 'title';
  private t = 0;
  private n = START;
  private at = 0;
  private quick = loadBattle();
  private save = peek(slotNow());
  private map = boardOf(this.save.a, arrive(this.save.a).area!);
  constructor() { for (const f of FISH) icon(f.id); } // drawn quietly in the background, so the Fishdex opens full
  frame(dt: number): void {
    this.t += dt; this.at += dt;
    if (this.t > 0.3) work(5, this.map); // the map to walk on, ready before it is asked for
    const v = view, land = v.land, id = FISH[this.n % FISH.length].id, w = home(DEX[id]), cw = land ? Math.round(v.w * 0.56) : v.w, menuW = land ? Math.min(190, v.w - cw - v.right - 8) : Math.min(210, v.w - 36);
    const name = logo();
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
    g.drawImage(name, Math.round(px - name.width / 2), Math.round(ly + Math.sin(this.t * 1.3) * 2));
    tiny('CATCH AND BATTLE REAL FISH', px, ly + 54, '#ffffff', { align: 'center', shadow: INK });

    const gap = 4, half = (menuW - gap) / 2, more = this.quick ? 1 : 0, small = 22, room = land ? v.h - v.top - v.bottom - 12 : v.h - floor - 20 - v.bottom;
    const h = Math.min(30, Math.floor((room - small - gap * (3 + more)) / (4 + more))), big = Math.min(62, room - small - (2 + more) * h - (3 + more) * gap), all = big + small + (2 + more) * h + (3 + more) * gap;
    const mx = Math.round(land ? cw + (v.w - v.right - cw - menuW) / 2 : (v.w - menuW) / 2);
    let y = Math.round(land ? v.top + (v.h - v.top - v.bottom - all) / 2 : floor + 16 + Math.max(0, (room - all) / 2));
    const sub = (s: string): string | undefined => (h >= 24 ? s : undefined);
    if (this.quick) { if (button('menu-Continue battle', { x: mx, y, w: menuW, h }, 'Continue battle', { col: '#d0503c', sub: sub(`VS ${this.quick.foe.toUpperCase()}`) })) ({ streak: resumeStreak, quick: resumeQuick, rival: resumeRival, legend: resumeLegend, angler: resumeRival, secret: resumePinchy })[this.quick.mode](this.quick); y += h + gap; }
    if (this.fishing({ x: mx, y, w: menuW, h: big })) { if (begun(slotNow())) play(); else askWay(slotNow(), play, () => go(new TitleScene())); }
    y += big + gap;
    const got = tally('', records).got.length;
    if (button('menu-Fishdex', { x: mx, y, w: half, h }, 'Fishdex', { col: '#c85870', sub: sub(got ? `${FISH.length - got} MISSING` : `${FISH.length} FISH`) })) go(new DexScene());
    if (button('menu-Saves', { x: mx + half + gap, y, w: half, h }, 'Saves', { col: '#48a068', sub: sub(`${SLOTS.filter(begun).length} OF ${SLOTS.length} IN USE`) })) go(new SavesScene());
    y += h + gap;
    if (button('menu-Battle modes', { x: mx, y, w: menuW, h }, 'Battle modes', { col: '#3c88c8', sub: sub('QUICK BATTLE AND STREAK') })) go(new ModesScene());
    y += h + gap;
    if (button('menu-types', { x: mx, y, w: half, h: small }, 'TYPE CHART', { tiny: true, col: '#8868b0' })) go(new TypesScene());
    if (button('menu-options', { x: mx + half + gap, y, w: half, h: small }, 'SETTINGS', { tiny: true, col: '#687890' })) go(new OptionsScene());
  }
  /** The way into the game: large, with a picture of where you stand. */
  private fishing(r: Rect): boolean {
    const b = hot('menu-Go fishing', r), { a, caught } = this.save, d = b.held ? 1 : 0, here = this.map.area.id, old = begun(slotNow()), tw = width('Go fishing', TALL) * 2, pw = Math.min(62, r.w - tw - 20), ph = r.h - 12, x = r.x + pw + 12, mid = x + (r.x + r.w - 6 - x) / 2, y = r.y + d + Math.round((r.h - 34) / 2);
    face(r, '', { col: '#e09828' }, b);
    box({ x: r.x + 5, y: r.y + d + 5, w: pw + 2, h: ph }, '#1c4478', INK, { round: 1 });
    const c = spotThumb(here, pw, ph - 2); if (c) g.drawImage(c, r.x + 6, r.y + d + 6);
    text(g, 'Go fishing', mid, y, '#ffffff', { align: 'center', scale: 2, shadow: 'rgba(20,24,48,0.45)' });
    tiny(old ? `${SPOT_BY[here].name.toUpperCase()}, DAY ${dayOf(a)}` : 'CATCH A TEAM', mid, y + 20, '#ffffff', { align: 'center' });
    tiny(old ? `${(a.mode ?? 'guided') === 'guided' ? `SAVE ${slotNow()}` : wayOf(a.mode).name.toUpperCase()}: ${caught} OF ${FISH.length} CAUGHT` : 'OF YOUR OWN', mid, y + 28, '#fff0c0', { align: 'center' });
    return b.hit;
  }
}
