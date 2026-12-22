// Around the fishing: the list of spots, the fish that live at one, your own fish
// at home and in the team, and the rival who opens the next spot.
import { RARITY, beatRival, clockText, grown, here, isOpen, order, rarity, rivalTeam, timeAt, waysOf, type Angler, type Caught } from '../battle/fishing.ts';
import { spec, type Mon } from '../battle/mon.ts';
import { rest } from '../battle/streak.ts';
import { sfx } from '../audio.ts';
import { FISH } from '../data/dex.ts';
import { SPOTS, SPOT_BY, TACKLE_BY, TIMES, TIME_INFO, type Spot } from '../data/tackle.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { spotThumb, tackleIcon } from '../gfx/shore.ts';
import { icon, silhouette } from '../gfx/sprites.ts';
import { DIM, INK, box, button, clipped, g, header, hot, label, outline, panel, tiny, view, type Rect } from '../gfx/ui.ts';
import { loadAngler, records, saveAngler, type BattleSave } from '../save.ts';
import { go, type Scene } from './app.ts';
import { BattleScene, type Outcome } from './battle.ts';
import { EntryScene } from './dex.ts';
import { grow } from './learn.ts';
import { WaterScene } from './water.ts';
import { WorldScene } from './world.ts';
import { Scroll, area, drawIcon, faceOff, monRow, pageBg, summary } from './widgets.ts';

const BG = ['#58b0b8', '#1c4c78'] as const;
/** Fish that grew in the last battle learn their moves before anything else. */
const settle = (a: Angler, then: () => void): void => grow(a, () => saveAngler(a), then);
const caughtAt = (s: Spot): [number, number] => { const l = here(s.id); return [l.filter((f) => records[f.id]?.caught).length, l.length]; };

const keepY = { y: 0 };
/** Every place to fish, in the order they open. */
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
    const back = header('All spots'), r = area(view.land ? 480 : 320), cols = view.land ? 2 : 1, w = Math.floor((r.w - 5 - (cols - 1) * 4) / cols), h = 46, got = FISH.filter((f) => records[f.id]?.caught).length;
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
        } else tiny(`BEAT ${SPOTS[i - 1].rival.toUpperCase()} FIRST`, q.x + 67, q.y + 19, '#48586c');
        if (b?.focus) outline(q);
        if (b?.hit) { a.spot = s.id; saveAngler(a); keepY.y = this.sc.y; go(new WaterScene()); }
      });
    });
    this.sc.run(top, Math.ceil(SPOTS.length / cols) * (h + 4));
    if (button('mine', { x: r.x, y: r.y + r.h - 24, w: r.w, h: 24 }, `My fish (${a.team.length + a.tank.length})`, { col: '#48a068' })) go(new MyFishScene(() => go(new SpotsScene())));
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
    const back = header(`Fish of ${s.name}`), r = area(view.land ? 480 : 320), cols = view.land ? 2 : 1, w = Math.floor((r.w - 5 - (cols - 1) * 4) / cols), h = 40, now = timeAt(a.clock), list = here(s.id).sort((x, y) => rarity(x) - rarity(y));
    clipped(r, () => {
      const y0 = r.y - Math.round(this.sc.y);
      list.forEach((f, i) => {
        const q: Rect = { x: r.x + (i % cols) * (w + 4), y: y0 + Math.floor(i / cols) * (h + 3), w, h };
        if (q.y > r.y + r.h || q.y + h < r.y) return;
        const b = hot(`f-${f.id}`, q, r), got = records[f.id]?.caught ?? 0, y = waysOf(f), c = icon(f.id);
        box(q, b.held ? '#dce8ec' : got ? '#f4f4ea' : '#ccd8dc', INK, { lo: 'rgba(40,60,100,0.16)' });
        if (c) g.drawImage(got ? c : silhouette(c, '#34506c'), q.x + 4, q.y + 8);
        label(f.name, q.x + 41, q.y + 5, INK);
        tiny(got ? `${got} CAUGHT` : RARITY[rarity(f)], q.x + w - 6, q.y + 6, got ? '#2c7c58' : DIM, { align: 'right' });
        y.bait.forEach((k, j) => { if (!a.tackle.includes(k)) g.globalAlpha = 0.35; tackleIcon(k, q.x + 40 + j * 15, q.y + 18); g.globalAlpha = 1; });
        TIMES.forEach((t, j) => { const on = y.time.includes(t); box({ x: q.x + w - 5 - (4 - j) * 24, y: q.y + 20, w: 23, h: 9 }, on ? TIME_INFO[t].col : '#b8c0c4', t === now ? '#e84838' : INK, { round: 1 }); tiny(TIME_INFO[t].name, q.x + w - 5 - (4 - j) * 24 + 12, q.y + 22, on ? '#ffffff' : '#98a0a8', { align: 'center' }); });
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

// ---- rivals ----
export function resumeRival(b: BattleSave): void { go(new BattleScene(b, (o) => after(b, o)), true); }
function after(b: BattleSave, o: Outcome): void {
  const a = loadAngler(), spot = b.spot ?? a.spot;
  a.grew = grown(a.team, o.team); // win or lose, they learned something
  rest(o.team);
  a.team = o.team as Caught[];
  const won = o.won ? beatRival(a, spot) : null;
  saveAngler(a);
  settle(a, () => go(new RivalDoneScene(SPOT_BY[spot], won)));
}

export class RivalScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private a = loadAngler();
  private s: Spot;
  private r;
  constructor(s: Spot) { this.s = s; this.r = rivalTeam(this.a, s.id); for (const m of this.r.team) icon(m.sp); }
  frame(dt: number): void {
    this.t += dt;
    const { a, s } = this, foe = this.r.team, won = a.beat[s.id] ?? 0, land = view.land, r = area(land ? 420 : 300, 34), W = land ? Math.round(r.w * 0.52) : r.w;
    pageBg(this.t, '#d88058', '#5c2850');
    const back = header(s.rival, '#a83c50'), next = SPOTS[order(s.id) + 1];
    const say = won ? 'Back for more? My fish have grown since last time!' : next && !isOpen(a, next.id) ? `Beat my team and I will show you the way to ${next.name}!` : next ? 'Beat my team and some of my best tackle is yours!' : 'You have come a long way. Show me what you caught!';
    let y = r.y;
    const l = wrap(say, W - 16);
    panel({ x: r.x, y, w: W, h: 13 + l.length * 10 }, '#c0584c'); l.forEach((q, i) => label(q, r.x + 8, y + 8 + i * 10, INK)); y += 17 + l.length * 10;
    const team = (name: string, list: Mon[], col: string) => {
      panel({ x: r.x, y, w: W, h: 50 }, col);
      tiny(name, r.x + 7, y + 6, INK);
      const st = Math.min(38, (W - 12) / Math.max(1, list.length));
      list.forEach((m, i) => { drawIcon(m.sp, r.x + 6 + i * st + (st - 32) / 2, y + 13, this.t + i); tiny(`LV${m.lv}`, r.x + 6 + (i + 0.5) * st, y + 39, INK, { align: 'center' }); });
      if (!list.length) label('Nobody yet', r.x + W / 2, y + 22, DIM, { align: 'center' });
      y += 54;
    };
    team(`${s.rival.toUpperCase()} BRINGS`, foe, '#c0584c');
    team('YOUR TEAM', a.team, '#4a90b8');
    if (!won && s.gift.length) { panel({ x: r.x, y, w: W, h: 26 }); tiny('PRIZE', r.x + 7, y + 10, '#b06820'); s.gift.forEach((k, i) => { const x = r.x + 34 + i * 92; tackleIcon(k, x, y + 6); label(TACKLE_BY[k].name, x + 17, y + 9, INK); }); y += 30; }
    const x = land ? r.x + W + 6 : r.x, top = land ? r.y : y;
    if (a.team.length) faceOff({ x, y: top, w: land ? r.w - W - 6 : r.w, h: r.y + r.h - top }, a.team[0].sp, foe[0].sp, s.id, this.t);
    const by = r.y + r.h + 4, bw = Math.floor((r.w - 4) * 0.36), avg = a.team.length ? a.team.reduce((n, m) => n + m.lv, 0) / a.team.length : 0, few = a.team.length < foe.length || avg < foe[0].lv - 3;
    if (button('team', { x: r.x, y: by, w: bw, h: 30 }, 'MY FISH', { tiny: true, col: '#48a068' })) go(new MyFishScene(() => go(new RivalScene(s))));
    if (button('fight', { x: r.x + bw + 4, y: by, w: r.w - bw - 4, h: 30 }, 'Battle!', { col: a.team.length ? '#d8503c' : '#98a4b0', off: !a.team.length, sub: !a.team.length ? 'CATCH SOMETHING FIRST' : few ? 'TOUGH! CATCH MORE FIRST?' : undefined }))
      resumeRival({ mode: 'rival', teams: [a.team, foe], seed: Math.floor(Math.random() * 2 ** 31), level: this.r.level, arena: s.id, foe: s.rival, log: [], spot: s.id });
    if (back) go(new WaterScene());
  }
}

class RivalDoneScene implements Scene {
  menu = true;
  music: string;
  private t = 0;
  private a = loadAngler();
  private s: Spot;
  private won: ReturnType<typeof beatRival> | null;
  constructor(s: Spot, won: ReturnType<typeof beatRival> | null) { this.s = s; this.won = won; this.music = won ? 'win' : 'calm'; }
  frame(dt: number): void {
    this.t += dt;
    const { s, won, a } = this, r = area(280), all = won && a.beat[s.id] === 1 && SPOTS.every((q) => a.beat[q.id]);
    pageBg(this.t, won ? '#e8b850' : '#5878a0', won ? '#a84830' : '#243058');
    const back = header(won ? 'You won!' : 'Not this time', won ? '#c07028' : '#48587c');
    let y = r.y;
    const l = wrap(!won ? `${s.rival} wins. Your fish still learned from it. Catch stronger ones, or fish at a different time, and try again.` : all ? 'You beat every rival from the farm pond to the deep. Now find every fish there is!' : `You beat ${s.rival}!`, r.w - 16);
    panel({ x: r.x, y, w: r.w, h: 13 + l.length * 10 }); l.forEach((q, i) => label(q, r.x + 8, y + 8 + i * 10, INK)); y += 18 + l.length * 10;
    for (const k of won?.gift ?? []) { const d = wrap(TACKLE_BY[k].about, r.w - 40, TINY); panel({ x: r.x, y, w: r.w, h: 22 + d.length * 7 }, '#d8a030'); tackleIcon(k, r.x + 9, y + 9); label(`New: ${TACKLE_BY[k].name}`, r.x + 30, y + 7, INK); d.forEach((q, i) => tiny(q, r.x + 30, y + 18 + i * 7, DIM)); y += 26 + d.length * 7; }
    if (won?.next) { panel({ x: r.x, y, w: r.w, h: 48 }, '#48a068'); const pic = spotThumb(won.next.id, 58, 40); if (pic) g.drawImage(pic, r.x + 4, y + 4); label('New spot open!', r.x + 68, y + 8, '#2c7c58'); label(won.next.name, r.x + 68, y + 20, INK); tiny(won.next.about, r.x + 68, y + 32, DIM); y += 53; }
    const st = Math.min(44, r.w / Math.max(1, a.team.length));
    a.team.forEach((m, i) => { const x = r.x + (r.w - st * a.team.length) / 2 + i * st; g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(Math.round(x + 1), y, Math.round(st - 2), 38); drawIcon(m.sp, x + (st - 32) / 2, y + 3, this.t + i); tiny(`LV${m.lv}`, x + st / 2, y + 30, '#ffffff', { align: 'center' }); });
    y += 44;
    const bh = Math.min(28, (r.y + r.h - y) / 2 - 3);
    if (won?.next) { if (button('next', { x: r.x, y, w: r.w, h: bh }, `Go to ${won.next.name}`, { col: '#d8703c' })) { a.spot = won.next.id; saveAngler(a); go(new WaterScene()); } }
    else if (button('again', { x: r.x, y, w: r.w, h: bh }, won ? 'Battle again' : 'Try again', { col: '#d8703c' })) go(new RivalScene(s));
    if (button('fish', { x: r.x, y: y + bh + 4, w: r.w, h: bh }, 'Back to fishing', { col: '#3c88c8' }) || back) go(new WaterScene());
  }
}
