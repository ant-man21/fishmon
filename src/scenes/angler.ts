// Around the fishing: the list of waters with everything that starts from there,
// and the fish that live at one.
import { RARITY, alone, clockText, has, wins, here, isOpen, lvAt, needs, rarity, rodOf, shutBy, stays, timeAt, waysOf, type Angler } from '../battle/fishing.ts';
import { waiting } from '../battle/anglers.ts';
import { facts, known } from '../battle/log.ts';
import { FISH } from '../data/dex.ts';
import type { Species } from '../data/species.ts';
import { COVER, PLACES, placeOf } from '../data/places.ts';
import { SPOTS, TIMES, TIME_INFO, type Spot } from '../data/tackle.ts';
import { TINY } from '../gfx/font.ts';
import { spotThumb, tackleIcon } from '../gfx/shore.ts';
import { icon, silhouette } from '../gfx/sprites.ts';
import { DIM, INK, box, button, clipped, g, header, hot, label, outline, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { loadAngler, records, saveAngler } from '../save.ts';
import { go, type Scene } from './app.ts';
import { EntryScene } from './dex.ts';
import { grow } from './learn.ts';
import { paper, shade } from './logbook.ts';
import { MenuScene } from './menu.ts';
import { MyFishScene } from './pond.ts';
import { ShopScene } from './shop.ts';
import { WaterScene, came } from './water.ts';
import { WorldScene } from './world.ts';
import { Scroll, area, climateTag, pageBg, tick } from './widgets.ts';

const BG = ['#58b0b8', '#1c4c78'] as const;
/** Fish that grew in the last battle learn their moves before anything else. */
export const settle = (a: Angler, then: () => void): void => grow(a, () => saveAngler(a), then);
const caughtAt = (s: Spot): [number, number] => { const l = here(s.id); return [l.filter((f) => records[f.id]?.caught).length, l.length]; };

const keepY = { y: 0, from: 'map' };
/** Every place to fish, in the order they open: the menu behind the map. */
export class SpotsScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private a = loadAngler();
  private sc = new Scroll();
  /** Where it was opened from is remembered while you look around: going back leads there. */
  constructor(from?: 'map' | 'menu') { this.sc.y = keepY.y; if (from) keepY.from = from; }
  frame(dt: number): void {
    this.t += dt;
    const { a } = this;
    pageBg(this.t, ...BG);
    if (a.grew?.length) { settle(a, () => go(new SpotsScene())); a.grew = []; return; }
    const back = header('All waters'), r = area(view.land ? 480 : 320), cols = view.land ? 2 : 1, w = Math.floor((r.w - 5 - (cols - 1) * 4) / cols), h = 46, got = FISH.filter((f) => records[f.id]?.caught).length;
    tiny(`${TIME_INFO[timeAt(a.clock)].name.toUpperCase()} ${clockText(a.clock)}`, r.x + 2, r.y + 1, '#ffffff'); tiny(`${got} OF ${FISH.length} KINDS CAUGHT`, r.x + r.w - 6, r.y + 1, '#ffffff', { align: 'right' });
    const top: Rect = { x: r.x, y: r.y + 10, w: r.w, h: r.h - 10 - 28 };
    clipped(top, () => {
      const y0 = top.y - Math.round(this.sc.y);
      SPOTS.forEach((s, i) => {
        const q: Rect = { x: r.x + (i % cols) * (w + 4), y: y0 + Math.floor(i / cols) * (h + 4), w, h }, open = isOpen(a, s.id);
        if (q.y > top.y + top.h || q.y + h < top.y) return;
        const b = open ? hot(`spot-${s.id}`, q, top) : null, [n, all] = caughtAt(s);
        box(q, !open ? '#90a0ac' : b!.held ? '#dce8ec' : '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.16)' });
        const c = spotThumb(s.id, 58, 40);
        if (!open) g.globalAlpha = 0.3; if (c) g.drawImage(c, q.x + 3, q.y + 3); g.globalAlpha = 1;
        label(open ? s.name : '???', q.x + 67, q.y + 6, INK); if (open && s.climate) climateTag(s.climate, q.x + w - 5, q.y + 5, true); else if (open && s.road) tiny(s.hard ? 'HARD, BETTER FISH' : `${s.road.toUpperCase()} ROAD`, q.x + w - 6, q.y + 8, s.hard ? '#b83828' : DIM, { align: 'right' });
        if (open) {
          tiny(s.about, q.x + 67, q.y + 17, DIM);
          tiny(`FISH LV${lvAt(a, s.id)}`, q.x + 67, q.y + 27, INK);
          tiny(`${n}/${all} CAUGHT`, q.x + w - 6, q.y + 27, n === all ? '#2c7c58' : INK, { align: 'right' });
          tiny(wins(a, s.id) ? 'RIVAL BEATEN' : `RIVAL: ${s.rival.toUpperCase()}`, q.x + 67, q.y + 35, wins(a, s.id) ? '#2c7c58' : '#b83828');
          const wait = waiting(a, s.id); tiny(wait ? `${wait} TO BATTLE` : 'ALL BEATEN', q.x + w - 6, q.y + 35, wait ? '#c07020' : DIM, { align: 'right' });
        } else shutBy(a, s.id).forEach((z, k, l) => tiny(`${k ? 'AND ' : 'BEAT '}${z.rival.toUpperCase()}${k === l.length - 1 ? ' FIRST' : ''}`, q.x + 67, q.y + 19 + k * 8, '#48586c'));
        if (b?.focus) outline(q);
        if (b?.hit) { a.spot = s.id; saveAngler(a); keepY.y = this.sc.y; came.walking = false; go(new WaterScene()); }
      });
    });
    this.sc.run(top, Math.ceil(SPOTS.length / cols) * (h + 4));
    const bw = Math.floor((r.w - 8) / 3), foot = (i: number): Rect => ({ x: r.x + i * (bw + 4), y: r.y + r.h - 25, w: bw, h: 25 });
    if (button('mine', foot(0), 'MY FISH', { tiny: true, col: '#48a068', sub: `${a.team.length + a.tank.length} IN ALL` })) go(new MyFishScene(() => go(new SpotsScene())));
    if (button('shop', foot(1), 'SHOP', { tiny: true, col: '#d09028', sub: `${a.coins ?? 0} COINS` })) go(new ShopScene(() => go(new SpotsScene())));
    if (button('menu', foot(2), 'MENU', { tiny: true, col: '#50647c', sub: 'EVERYTHING ELSE' })) go(new MenuScene());
    if (back) go(keepY.from === 'menu' ? new MenuScene() : new WorldScene());
  }
}

/** Who lives here, what they eat and when. */
export class FishHereScene implements Scene {
  menu = true;
  private t = 0;
  private s: Spot;
  private a = loadAngler();
  private sc = new Scroll();
  constructor(s: Spot, y = 0) { this.s = s; this.sc.y = y; }
  frame(dt: number): void {
    this.t += dt;
    const { s, a } = this;
    pageBg(this.t, ...BG);
    const lone = alone(a), lvl = (f: Species): number => known(a, f.id, records[f.id]), back = header(lone ? `Logbook: ${s.name}` : `Fish of ${s.name}`, lone ? '#a86c28' : undefined), r = area(view.land ? 480 : 320), cols = view.land ? 2 : 1, w = Math.floor((r.w - 5 - (cols - 1) * 4) / cols), h = 48, now = timeAt(a.clock), at = placeOf(s.id, a.place?.[s.id]), list = here(s.id).sort((x, y) => (lone ? lvl(y) - lvl(x) : +(stays(y, at) >= 0.6) - +(stays(x, at) >= 0.6)) || rarity(x) - rarity(y)); // those at this place first, or those you know
    clipped(r, () => {
      const y0 = r.y - Math.round(this.sc.y);
      list.forEach((f, i) => {
        const q: Rect = { x: r.x + (i % cols) * (w + 4), y: y0 + Math.floor(i / cols) * (h + 3), w, h };
        if (q.y > r.y + r.h || q.y + h < r.y) return;
        const b = hot(`f-${f.id}`, q, r), got = records[f.id]?.caught ?? 0, y = waysOf(f), c = icon(f.id);
        if (lone) { this.notes(f, q, b.held); if (b.focus) outline(q); if (b.hit) { const y1 = this.sc.y; go(new EntryScene(f, list, 1, () => go(new FishHereScene(s, y1)))); } return; }
        box(q, b.held ? '#dce8ec' : got ? '#f4f4ea' : '#ccd8dc', INK, { lo: 'rgba(40,60,100,0.16)' });
        if (c) g.drawImage(got ? c : silhouette(c, '#34506c'), q.x + 4, q.y + 12);
        if (got) tick(q.x + 2, q.y + 2);
        if (f.hook.teeth) tiny('TEETH', q.x + 20, q.y + 39, '#c05028', { align: 'center' });
        label(f.name, q.x + 41, q.y + 5, INK);
        const far = needs(f) > rodOf(a); tiny(got ? `${got} CAUGHT` : far ? `NEEDS ROD ${needs(f)}` : RARITY[rarity(f)], q.x + w - 6, q.y + 6, got ? '#2c7c58' : far ? '#b83828' : DIM, { align: 'right' });
        let px = q.x + 41;
        for (const p of PLACES[s.id].filter((z) => stays(f, z) >= 0.6).sort((m, n) => stays(f, n) - stays(f, m))) { const n = p.name.toUpperCase(), pw = width(n, TINY) + 6; if (px + pw > q.x + w - 4) break; box({ x: px, y: q.y + 15, w: pw, h: 9 }, COVER[p.cover].col, p === at ? '#e84838' : INK, { round: 1 }); tiny(n, px + pw / 2, q.y + 17, '#ffffff', { align: 'center' }); px += pw + 2; } // where it likes to be
        y.bait.slice(0, Math.floor((w - 141) / 15)).forEach((k, j) => { if (!has(a, k)) g.globalAlpha = 0.35; tackleIcon(k, q.x + 40 + j * 15, q.y + 29); g.globalAlpha = 1; });
        TIMES.forEach((t, j) => { const on = y.time.includes(t); box({ x: q.x + w - 5 - (4 - j) * 24, y: q.y + 31, w: 23, h: 9 }, on ? TIME_INFO[t].col : '#b8c0c4', t === now ? '#e84838' : INK, { round: 1 }); tiny(TIME_INFO[t].name, q.x + w - 5 - (4 - j) * 24 + 12, q.y + 33, on ? '#ffffff' : '#98a0a8', { align: 'center' }); });
        if (b.focus) outline(q);
        if (b.hit) { const y1 = this.sc.y; go(new EntryScene(f, list, 1, () => go(new FishHereScene(s, y1)))); }
      });
    });
    this.sc.run(r, Math.ceil(list.length / cols) * (h + 3));
    if (back) go(new WaterScene());
  }
  /** A line in the logbook: what it took and when, as far as you know. */
  private notes(f: Species, q: Rect, held: boolean): void {
    const { a, s } = this, rec = records[f.id], lv = known(a, f.id, rec), p = facts(a, f.id, rec), got = rec?.caught ?? 0, y = waysOf(f);
    paper(q, { held, from: 14 }); if (lv > 1) { const c = icon(f.id); if (c) g.drawImage(c, q.x + 18, q.y + 12); } else shade(f.id, q.x + 18, q.y + 12);
    if (got) tick(q.x + 15, q.y + 2); label(lv ? f.name : '???', q.x + 54, q.y + 5, INK); tiny(lv === 3 ? 'BY HEART' : got ? `${got} CAUGHT` : p.tip ? `TOLD BY ${p.tip.who.toUpperCase()}` : lv ? 'SEEN IN A BATTLE' : 'NOT MET YET', q.x + q.w - 6, q.y + 6, got ? '#2c7c58' : p.tip ? '#c05048' : DIM, { align: 'right' });
    const bait = lv === 3 ? y.bait : p.bait.map((b) => b[0]), time = lv === 3 ? y.time : p.time.map((t) => t[0]), at = lv === 3 ? PLACES[s.id].filter((z) => stays(f, z) >= 0.6).sort((m, n) => stays(f, n) - stays(f, m)) : p.at.filter((z) => z.spot === s.id).map((z) => z.place);
    if (!bait.length && !at.length) { tiny(lv ? 'NO NOTES ON HOW TO CATCH IT' : 'NOBODY TOLD YOU ABOUT IT', q.x + 54, q.y + 22, '#98885c'); return; }
    let px = q.x + 54; for (const z of at) { const n = z.name.toUpperCase(), pw = width(n, TINY) + 6; if (px + pw > q.x + q.w - 4) break; box({ x: px, y: q.y + 15, w: pw, h: 9 }, COVER[z.cover].col, INK, { round: 1 }); tiny(n, px + pw / 2, q.y + 17, '#ffffff', { align: 'center' }); px += pw + 2; }
    bait.slice(0, 5).forEach((k, j) => tackleIcon(k, q.x + 53 + j * 15, q.y + 29));
    TIMES.forEach((t, j) => { const on = time.includes(t), X = q.x + q.w - 5 - (4 - j) * 24; box({ x: X, y: q.y + 31, w: 23, h: 9 }, on ? TIME_INFO[t].col : '#e4dcc0', on ? INK : '#b8a880', { round: 1 }); tiny(on ? TIME_INFO[t].name : '?', X + 12, q.y + 33, on ? '#ffffff' : '#a89868', { align: 'center' }); });
  }
}
