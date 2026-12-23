// Around the fishing: the list of waters with everything that starts from there,
// the fish that live at one, and your own fish at home and in the team.
import { RARITY, clockText, here, isOpen, needs, rarity, rodOf, stays, timeAt, waysOf, type Angler, type Caught } from '../battle/fishing.ts';
import { waiting } from '../battle/anglers.ts';
import { spec } from '../battle/mon.ts';
import { sfx } from '../audio.ts';
import { FISH } from '../data/dex.ts';
import { COVER, PLACES, placeOf } from '../data/places.ts';
import { SPOTS, TIMES, TIME_INFO, type Spot } from '../data/tackle.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { spotThumb, tackleIcon } from '../gfx/shore.ts';
import { icon, silhouette } from '../gfx/sprites.ts';
import { DIM, INK, box, button, clipped, g, header, hot, label, outline, panel, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { loadAngler, records, saveAngler } from '../save.ts';
import { go, type Scene } from './app.ts';
import { EntryScene } from './dex.ts';
import { grow } from './learn.ts';
import { ShopScene } from './shop.ts';
import { TitleScene } from './title.ts';
import { WaterScene, came } from './water.ts';
import { WorldScene } from './world.ts';
import { Scroll, area, drawIcon, monRow, pageBg, summary } from './widgets.ts';

const BG = ['#58b0b8', '#1c4c78'] as const;
/** Fish that grew in the last battle learn their moves before anything else. */
export const settle = (a: Angler, then: () => void): void => grow(a, () => saveAngler(a), then);
const caughtAt = (s: Spot): [number, number] => { const l = here(s.id); return [l.filter((f) => records[f.id]?.caught).length, l.length]; };

const keepY = { y: 0 };
/** Every place to fish, in the order they open: the menu behind the map. */
export class SpotsScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private a = loadAngler();
  private sc = new Scroll();
  constructor() { this.sc.y = keepY.y; }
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
        label(open ? s.name : '???', q.x + 67, q.y + 6, INK);
        if (open) {
          tiny(s.about, q.x + 67, q.y + 17, DIM);
          tiny(`FISH LV${s.lv}`, q.x + 67, q.y + 27, INK);
          tiny(`${n}/${all} CAUGHT`, q.x + w - 6, q.y + 27, n === all ? '#2c7c58' : INK, { align: 'right' });
          tiny(a.beat[s.id] ? 'RIVAL BEATEN' : `RIVAL: ${s.rival.toUpperCase()}`, q.x + 67, q.y + 35, a.beat[s.id] ? '#2c7c58' : '#b83828');
          const wait = waiting(a, s.id); tiny(wait ? `${wait} TO BATTLE` : 'ALL BEATEN', q.x + w - 6, q.y + 35, wait ? '#c07020' : DIM, { align: 'right' });
        } else tiny(`BEAT ${SPOTS[i - 1].rival.toUpperCase()} FIRST`, q.x + 67, q.y + 19, '#48586c');
        if (b?.focus) outline(q);
        if (b?.hit) { a.spot = s.id; saveAngler(a); keepY.y = this.sc.y; came.walking = false; go(new WaterScene()); }
      });
    });
    this.sc.run(top, Math.ceil(SPOTS.length / cols) * (h + 4));
    const bw = Math.floor((r.w - 8) / 3), foot = (i: number): Rect => ({ x: r.x + i * (bw + 4), y: r.y + r.h - 25, w: bw, h: 25 });
    if (button('mine', foot(0), 'MY FISH', { tiny: true, col: '#48a068', sub: `${a.team.length + a.tank.length} IN ALL` })) go(new MyFishScene(() => go(new SpotsScene())));
    if (button('shop', foot(1), 'SHOP', { tiny: true, col: '#d09028', sub: `${a.coins ?? 0} COINS` })) go(new ShopScene(() => go(new SpotsScene())));
    if (button('home', foot(2), 'MAIN MENU', { tiny: true, col: '#687890', sub: 'SAVES, FISHDEX' })) go(new TitleScene());
    if (back) go(new WorldScene());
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
    const back = header(`Fish of ${s.name}`), r = area(view.land ? 480 : 320), cols = view.land ? 2 : 1, w = Math.floor((r.w - 5 - (cols - 1) * 4) / cols), h = 48, now = timeAt(a.clock), at = placeOf(s.id, a.place?.[s.id]), list = here(s.id).sort((x, y) => +(stays(y, at) >= 0.6) - +(stays(x, at) >= 0.6) || rarity(x) - rarity(y)); // those at this place first
    clipped(r, () => {
      const y0 = r.y - Math.round(this.sc.y);
      list.forEach((f, i) => {
        const q: Rect = { x: r.x + (i % cols) * (w + 4), y: y0 + Math.floor(i / cols) * (h + 3), w, h };
        if (q.y > r.y + r.h || q.y + h < r.y) return;
        const b = hot(`f-${f.id}`, q, r), got = records[f.id]?.caught ?? 0, y = waysOf(f), c = icon(f.id);
        box(q, b.held ? '#dce8ec' : got ? '#f4f4ea' : '#ccd8dc', INK, { lo: 'rgba(40,60,100,0.16)' });
        if (c) g.drawImage(got ? c : silhouette(c, '#34506c'), q.x + 4, q.y + 12);
        if (f.hook.teeth) tiny('TEETH', q.x + 20, q.y + 39, '#c05028', { align: 'center' });
        label(f.name, q.x + 41, q.y + 5, INK);
        const far = needs(f) > rodOf(a); tiny(got ? `${got} CAUGHT` : far ? `NEEDS ROD ${needs(f)}` : RARITY[rarity(f)], q.x + w - 6, q.y + 6, got ? '#2c7c58' : far ? '#b83828' : DIM, { align: 'right' });
        let px = q.x + 41;
        for (const p of PLACES[s.id].filter((z) => stays(f, z) >= 0.6).sort((m, n) => stays(f, n) - stays(f, m))) { const n = p.name.toUpperCase(), pw = width(n, TINY) + 6; if (px + pw > q.x + w - 4) break; box({ x: px, y: q.y + 15, w: pw, h: 9 }, COVER[p.cover].col, p === at ? '#e84838' : INK, { round: 1 }); tiny(n, px + pw / 2, q.y + 17, '#ffffff', { align: 'center' }); px += pw + 2; } // where it likes to be
        y.bait.forEach((k, j) => { if (!a.tackle.includes(k)) g.globalAlpha = 0.35; tackleIcon(k, q.x + 40 + j * 15, q.y + 29); g.globalAlpha = 1; });
        TIMES.forEach((t, j) => { const on = y.time.includes(t); box({ x: q.x + w - 5 - (4 - j) * 24, y: q.y + 31, w: 23, h: 9 }, on ? TIME_INFO[t].col : '#b8c0c4', t === now ? '#e84838' : INK, { round: 1 }); tiny(TIME_INFO[t].name, q.x + w - 5 - (4 - j) * 24 + 12, q.y + 33, on ? '#ffffff' : '#98a0a8', { align: 'center' }); });
        if (b.focus) outline(q);
        if (b.hit) { const y1 = this.sc.y; go(new EntryScene(f, list, 1, () => go(new FishHereScene(s, y1)))); }
      });
    });
    this.sc.run(r, Math.ceil(list.length / cols) * (h + 3));
    if (back) go(new WaterScene());
  }
}

/** The team and the tank at home. */
export class MyFishScene implements Scene {
  menu = true;
  private t = 0;
  private a = loadAngler();
  private look: Caught | null = null;
  /** a tank fish waiting for a place in a full team */
  private swap: Caught | null = null;
  private sure = false;
  private sc = new Scroll();
  private in = new Scroll();
  private done: () => void;
  private msg: string;
  constructor(done: () => void, msg = '') { this.done = done; this.msg = msg; }
  private save(): void { saveAngler(this.a); sfx('splash'); }
  frame(dt: number): void {
    this.t += dt;
    const { a, look } = this;
    pageBg(this.t, ...BG);
    const back = header(look ? spec(look).name : this.swap ? 'Swap with whom?' : 'My fish', '#2c7c58');
    if (look) {
      const r = area(320, 28), inTeam = a.team.includes(look), y = r.y + r.h + 4, w = Math.floor((r.w - 8) / 3), close = () => { this.look = null; this.sure = false; this.in.y = 0; };
      summary(look, r, this.in, this.t);
      if (back) { close(); return; }
      const last = inTeam && a.team.length === 1;
      if (button('move', { x: r.x, y, w: w * 2 + 4, h: 24 }, inTeam ? (last ? 'YOUR ONLY FISH' : 'SEND TO THE TANK') : a.team.length < 6 ? 'JOIN THE TEAM' : 'SWAP INTO THE TEAM', { tiny: true, col: '#d8703c', off: last })) {
        if (inTeam) { a.team = a.team.filter((m) => m !== look); a.tank.unshift(look); this.save(); }
        else if (a.team.length < 6) { a.tank = a.tank.filter((m) => m !== look); a.team.push(look); this.save(); }
        else this.swap = look;
        close();
      }
      if (button('free', { x: r.x + w * 2 + 8, y, w, h: 24 }, this.sure ? 'SURE?' : 'LET GO', { tiny: true, col: this.sure ? '#b8485c' : '#687890', off: last })) {
        if (!this.sure) this.sure = true;
        else { a.team = a.team.filter((m) => m !== look); a.tank = a.tank.filter((m) => m !== look); this.save(); this.msg = `${spec(look).name} swam away.`; close(); }
      }
      return;
    }
    if (back) { if (this.swap) this.swap = null; else this.done(); return; }
    const land = view.land, r = area(land ? 480 : 320), W = land ? Math.round(r.w * 0.55) : r.w, sw = this.swap;
    let y = r.y;
    const line = sw ? `Who goes to the tank so ${spec(sw).name} can join?` : this.msg || (a.team.length ? '' : 'No fish yet. Go and catch one!');
    if (line) { const l = wrap(line, W - 14); panel({ x: r.x, y, w: W, h: 11 + l.length * 10 }, '#48a068'); l.forEach((q, i) => label(q, r.x + 7, y + 7 + i * 10, INK)); y += 15 + l.length * 10; }
    const rh = Math.min(38, Math.floor(((land ? r.h - (y - r.y) : (r.h - (y - r.y)) * 0.62) - 10) / Math.max(a.team.length, land ? 5 : 6)) - 3);
    tiny(`TEAM ${a.team.length}/6`, r.x + 2, y, '#ffffff'); y += 9;
    a.team.forEach((m, i) => {
      const hit = monRow(`team-${i}`, { x: r.x, y, w: W, h: rh }, m, { t: this.t + i, plain: true, act: sw ? 'SWAP' : i ? 'LEAD' : 'LEADS', actOff: !sw && !i, on: !i && !sw });
      if (hit === 'act') { if (sw) { a.tank = a.tank.filter((x) => x !== sw); a.tank.unshift(m); a.team[i] = sw; this.swap = null; } else a.team.unshift(...a.team.splice(i, 1)); this.save(); }
      if (hit === 'row' && !sw) { this.look = m; this.in.y = 0; }
      y += rh + 3;
    });
    const tx = land ? r.x + W + 6 : r.x, tw = land ? r.w - W - 6 : r.w, ty = land ? r.y : y + 4, box2: Rect = { x: tx, y: ty + 9, w: tw, h: r.y + r.h - ty - 9 };
    tiny(`TANK ${a.tank.length}`, tx + 2, ty, '#ffffff');
    if (a.tank.length && !sw && button('old', { x: tx + tw - 78, y: ty - 8, w: 78, h: 14 }, 'USE OLD FISH', { tiny: true, col: '#d09028' })) { const { done } = this; go(new ShopScene(() => go(new MyFishScene(done)), 'sell')); }
    if (!a.tank.length) tiny('SPARE FISH LIVE HERE', tx + tw / 2, ty + 24, 'rgba(255,255,255,0.7)', { align: 'center' });
    const per = Math.floor((tw - 4) / 44), cw = Math.floor((tw - 4 - (per - 1) * 3) / per);
    clipped(box2, () => {
      const y0 = box2.y - Math.round(this.sc.y);
      a.tank.forEach((m, i) => {
        const q: Rect = { x: tx + (i % per) * (cw + 3), y: y0 + Math.floor(i / per) * 40, w: cw, h: 37 };
        if (q.y > box2.y + box2.h || q.y + 37 < box2.y) return;
        const b = hot(`tank-${i}`, q, box2);
        box(q, b.held ? '#dce8ec' : '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.16)' });
        drawIcon(m.sp, q.x + (cw - 32) / 2, q.y + 2, this.t + i); tiny(`LV${m.lv}`, q.x + cw / 2, q.y + 28, INK, { align: 'center' });
        if (b.focus) outline(q);
        if (b.hit && !sw) { this.look = m; this.in.y = 0; }
      });
    });
    this.sc.run(box2, Math.ceil(a.tank.length / per) * 40);
  }
}
