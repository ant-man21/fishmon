// Who wants to battle at the water: the rival who opens the next spot, and
// three anglers who are there today with fish they caught.
import { collect, duels, stake, unknown, winRival, type Duel, type Stake } from '../battle/anglers.ts';
import { alone, free, grown, isOpen, local, rivalTeam, wins, sizeText, timeAt, weightText, shutBy, type Angler, type Caught } from '../battle/fishing.ts';
import { DEX, type Mon } from '../battle/mon.ts';
import { rest } from '../battle/streak.ts';
import { placeOf } from '../data/places.ts';
import { AREA } from '../data/world.ts';
import { SPOTS, SPOT_BY, TACKLE_BY, type Spot } from '../data/tackle.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { LIGHT } from '../gfx/land.ts';
import { spotThumb, tackleIcon } from '../gfx/shore.ts';
import { icon } from '../gfx/sprites.ts';
import { DIM, INK, box, button, g, header, hot, label, outline, panel, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { FEET, walker } from '../gfx/walker.ts';
import { meet } from '../gfx/stand.ts';
import { loadAngler, records, saveAngler, type BattleSave } from '../save.ts';
import { settle } from './angler.ts';
import { MyFishScene } from './pond.ts';
import { go, type Scene } from './app.ts';
import { heard, told } from '../battle/log.ts';
import { BattleScene, type Outcome } from './battle.ts';
import { TipScene, tipCard } from './logbook.ts';
import { WaterScene, came, waterside } from './water.ts';
import { area, drawIcon, faceOff, pageBg, styleCard, styleTag } from './widgets.ts';
import { RIVALS, THEMES } from '../data/people.ts';
import { LEGENDS } from '../data/legends.ts';

const caught = (id: string): boolean => !!records[id]?.caught;
/** Where the battle is fought: the place you stand at. */
const arenaOf = (a: Angler, s: Spot): string => placeOf(s.id, a.place?.[s.id]).look;

/** A little picture of somebody, standing on grass. */
export function portrait(look: number, x: number, y: number, t = 0): void {
  box({ x, y, w: 30, h: 36 }, '#8ccc60', INK); g.fillStyle = '#6cb454'; g.fillRect(x + 1, y + 27, 28, 8);
  const c = walker(t % 5 > 4.2 ? 'left' : 'down', 0, LIGHT.day, 'day', look); g.fillStyle = 'rgba(16,28,56,0.25)'; g.fillRect(x + 8, y + 31, 14, 3);
  g.drawImage(c, x + 15 - FEET[0], y + 32 - FEET[1]);
}
const coins = (n: number, x: number, y: number, col = INK): void => { tackleIcon('coin', x, y); tiny(String(n), x + 15, y + 4, col); };

/** The waters that beating this rival would open right away. */
const opens = (a: Angler, s: Spot): Spot[] => SPOTS.filter((q) => !isOpen(a, q.id) && shutBy(a, q.id).every((z) => z === s) && q.after.includes(s.id));

/** Everyone who wants to battle here today. */
export class FoesScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private a = loadAngler();
  private s: Spot;
  private boss;
  private list: Duel[];
  constructor(s: Spot) { this.s = s; this.boss = rivalTeam(this.a, s.id); this.list = duels(this.a, s.id); for (const m of [...this.boss.team, ...this.list.flatMap((d) => d.team)]) icon(m.sp); }
  private card(id: string, r: Rect, col: string, team: Mon[], draw: (b: { held: boolean }) => void, off = false): boolean {
    const b = off ? { hit: false, held: false, focus: false } : hot(id, r);
    panel(r, off ? '#98a4b0' : col, b.held ? '#dce8ec' : off ? '#c8d0d0' : undefined); draw(b);
    const x0 = r.x + 41, st = Math.min(35, (r.x + r.w - 6 - x0) / team.length);
    team.forEach((m, i) => { if (off) g.globalAlpha = 0.5; drawIcon(m.sp, x0 + i * st + (st - 32) / 2, r.y + 29, off ? 0 : this.t + i); g.globalAlpha = 1; tiny(`LV${m.lv}`, x0 + (i + 0.5) * st, r.y + 55, off ? DIM : INK, { align: 'center' }); });
    if (b.focus) outline(r);
    return b.hit;
  }
  frame(dt: number): void {
    this.t += dt;
    const { s, a } = this, land = view.land, r = area(land ? 480 : 320), cols = land ? 2 : 1, w = Math.floor((r.w - (cols - 1) * 4) / cols), h = 65, next = opens(a, s);
    pageBg(this.t, '#d88058', '#5c2850');
    const back = header('Who wants to battle?', '#a83c50');
    tiny(land ? 'EVERY DAY OTHERS TURN UP, WITH FISH THEY CAUGHT HERE' : 'NEW ANGLERS EVERY DAY, WITH FISH FROM HERE', r.x + 2, r.y + 1, '#ffffff');
    const at = (i: number): Rect => ({ x: r.x + (i % cols) * (w + 4), y: r.y + 11 + Math.floor(i / cols) * (h + 4), w, h }), q = at(0), won = !!wins(a, s.id);
    if (this.card('rival', q, '#c84848', this.boss.team, () => {
      portrait(RIVALS[s.id].look, q.x + 6, q.y + 15, this.t); label(s.rival, q.x + 42, q.y + 8, INK); const k = styleTag(s.style, q.x + 42, q.y + 19); box({ x: q.x + 46 + k, y: q.y + 19, w: 27, h: 9 }, '#c84848', INK, { round: 1 }); tiny('RIVAL', q.x + 46 + k + 13.5, q.y + 21, '#ffffff', { align: 'center' });
      tiny(won ? 'BEATEN' : next.length > 1 ? 'OPENS TWO ROADS' : next.length ? `OPENS ${next[0].name.toUpperCase()}` : 'TOUGH', q.x + w - 8, q.y + 9, won ? '#2c7c58' : '#b83828', { align: 'right' });
    })) go(new FoeScene(s, -1));
    for (const d of this.list) {
      const c = at(d.n + 1);
      if (this.card(`duel-${d.n}`, c, '#e09848', d.team, () => { portrait(d.look, c.x + 6, c.y + 15, this.t + d.n * 1.7); const k = styleTag(d.style, c.x + 42, c.y + 19); if (d.theme) tiny(THEMES[d.theme].name, c.x + 47 + k, c.y + 21, DIM); label(d.name, c.x + 42, c.y + 8, d.done ? DIM : INK); if (d.done) tiny('BEATEN TODAY', c.x + w - 8, c.y + 9, '#2c7c58', { align: 'right' }); else coins(d.coins, c.x + w - 32, c.y + 5); }, d.done)) go(new FoeScene(s, d.n));
    }
    if (back) go(waterside());
  }
}

export function resumeRival(b: BattleSave): void { go(new BattleScene(b, (o) => after(b, o)), true); }
function after(b: BattleSave, o: Outcome): void {
  const a = loadAngler(), spot = b.spot ?? a.spot;
  a.grew = grown(a.team, o.team); // win or lose, they learned something
  rest(o.team);
  a.team = o.team as Caught[];
  let won: ReturnType<typeof winRival> | null = null;
  if (o.won && b.stake) collect(a, spot, b.stake); else if (o.won) { won = winRival(a, spot); if (free(a)) won = { ...won, gift: [], next: [], waits: null }; if (won.next.length || won.waits) came.opened = spot; }
  saveAngler(a);
  const s = SPOT_BY[spot], tip = won && alone(a) ? unknown(spot, (id) => heard(a, id, records[id])) : undefined, done = () => go(b.stake ? new DuelDoneScene(s, b.stake, o.won) : new RivalDoneScene(s, won));
  settle(a, () => (tip ? go(new TipScene(loadAngler(), tip, s.rival, RIVALS[spot].look, spot, done)) : done())); // a rival knows about the rare ones
}

/** One opponent up close: a rival, or number `n` of today's anglers. */
export class FoeScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private a = loadAngler();
  private s: Spot;
  private n: number;
  private r: { team: Mon[]; level: number; style: string };
  private d: Duel | null;
  constructor(s: Spot, n: number) { this.s = s; this.n = n; this.d = n < 0 ? null : duels(this.a, s.id)[n]; this.r = this.d ?? rivalTeam(this.a, s.id); for (const m of this.r.team) icon(m.sp); }
  frame(dt: number): void {
    this.t += dt;
    const { a, s, d } = this, foe = this.r.team, won = wins(a, s.id), land = view.land, r = area(land ? 420 : 300, 34), W = land ? Math.round(r.w * 0.52) : r.w, name = d?.name ?? s.rival, look = d?.look ?? RIVALS[s.id].look, time = timeAt(a.clock);
    pageBg(this.t, '#d88058', '#5c2850');
    const back = header(name, '#a83c50'), next = opens(a, s), on = SPOTS.some((q) => q.after.includes(s.id));
    const say = d ? d.hi : won ? 'Back for more? My fish have grown since last time!' : next.length ? `Beat my team and I will show you the way to ${next.map((q) => q.name).join(' and ')}!` : on ? 'Beat my team and I will tell the shop what I fish with!' : 'You have come a long way. Show me what you caught!';
    let y = r.y;
    if (!land) y += meet({ x: r.x, y, w: W, h: 64 }, s.id, time, look, say, this.t) + 4;
    if (!land) y += styleCard(this.r.style, d?.theme, r.x, y, W, s.climate) + 4;
    const team = (t: string, list: Mon[], col: string) => {
      panel({ x: r.x, y, w: W, h: 50 }, col);
      tiny(t, r.x + 7, y + 6, INK);
      const ace = list[list.length - 1]; if (list === foe && !d && ace.m) tiny(`ACE: ${sizeText(ace.m)}, ${weightText(ace.kg!)}`, r.x + W - 7, y + 6, '#b83828', { align: 'right' });
      const st = Math.min(38, (W - 12) / Math.max(1, list.length));
      list.forEach((m, i) => { drawIcon(m.sp, r.x + 6 + i * st + (st - 32) / 2, y + 13, this.t + i); tiny(`LV${m.lv}`, r.x + 6 + (i + 0.5) * st, y + 39, INK, { align: 'center' }); });
      if (!list.length) label('Nobody yet', r.x + W / 2, y + 22, DIM, { align: 'center' });
      y += 54;
    };
    team(`${name.toUpperCase()} BRINGS`, foe, '#c0584c');
    team('YOUR TEAM', a.team, '#4a90b8');
    if (d || (!won && s.gift.length)) { panel({ x: r.x, y, w: W, h: 26 }); const gear = TACKLE_BY[s.gift[0]]?.kind === 'GEAR'; tiny(d || gear ? 'PRIZE' : 'SHOP GETS', r.x + 7, y + 10, '#b06820'); if (d) { tackleIcon('coin', r.x + 34, y + 6); label(`${d.coins} coins and a tip`, r.x + 51, y + 9, INK); } else { let x = r.x + (gear ? 34 : 50); for (const k of s.gift) { tackleIcon(k, x, y + 6); label(TACKLE_BY[k].name, x + 17, y + 9, INK); x += 27 + width(TACKLE_BY[k].name); } } y += 30; }
    const x = r.x + W + 6, w2 = r.w - W - 6, arena = arenaOf(a, s);
    if (land) { const h = styleCard(this.r.style, d?.theme, x, r.y, w2, s.climate) + 4; meet({ x, y: r.y + h, w: w2, h: Math.min(76, r.h - h - 12 - wrap(say, w2 - 18).length * 10) }, s.id, time, look, say, this.t); }
    else if (a.team.length) faceOff({ x: r.x, y, w: r.w, h: r.y + r.h - y }, a.team[0].sp, foe[0].sp, arena, this.t);
    const by = r.y + r.h + 4, bw = Math.floor((r.w - 4) * 0.36), avg = a.team.length ? a.team.reduce((n, m) => n + m.lv, 0) / a.team.length : 0, few = a.team.length < foe.length || avg < foe[0].lv - (d ? 3 : 1);
    if (button('team', { x: r.x, y: by, w: bw, h: 30 }, 'MY FISH', { tiny: true, col: '#48a068' })) go(new MyFishScene(() => go(new FoeScene(s, this.n)), '', 'team'));
    if (button('fight', { x: r.x + bw + 4, y: by, w: r.w - bw - 4, h: 30 }, 'Battle!', { col: a.team.length ? '#d8503c' : '#98a4b0', off: !a.team.length || !!d?.done, sub: !a.team.length ? 'CATCH SOMETHING FIRST' : d?.done ? 'BEATEN TODAY' : few ? (d ? 'TOUGH! CATCH MORE FIRST?' : 'TOUGH! TRAIN ON THE OTHERS FIRST?') : undefined }))
      resumeRival({ mode: d ? 'angler' : 'rival', teams: [a.team, foe], seed: Math.floor(Math.random() * 2 ** 31), level: this.r.level, arena, foe: name, style: this.r.style, log: [], spot: s.id, ...(d && { stake: stake(a, s.id, d.n, alone(a) ? (id) => heard(a, id, records[id]) : caught) }) });
    if (back) go(came.direct ? waterside() : new FoesScene(s));
  }
}

class RivalDoneScene implements Scene {
  menu = true;
  music: string;
  private t = 0;
  private a = loadAngler();
  private s: Spot;
  private won: ReturnType<typeof winRival> | null;
  constructor(s: Spot, won: ReturnType<typeof winRival> | null) { this.s = s; this.won = won; this.music = won ? 'win' : 'calm'; }
  frame(dt: number): void {
    this.t += dt;
    const { s, won, a } = this, r = area(280), all = won && a.beat[s.id] === 1 && SPOTS.every((q) => a.beat[q.id]), giant = won && a.beat[s.id] === 1 && !free(a) && LEGENDS.some((l) => l.after === s.id);
    pageBg(this.t, won ? '#e8b850' : '#5878a0', won ? '#a84830' : '#243058');
    const back = header(won ? 'You won!' : 'Not this time', won ? '#c07028' : '#48587c');
    let y = r.y;
    if (!view.land && r.h > 380 && !(won?.waits || (won?.gift.length ?? 0) > 2)) y += meet({ x: r.x, y, w: r.w, h: 62 }, s.id, timeAt(a.clock), RIVALS[s.id].look, won ? RIVALS[s.id].lost : RIVALS[s.id].won, this.t, won ? '#d8a030' : '#6880a0') + 4;
    const l = wrap(!won ? `${s.rival} wins. Your fish still learned from it. Battle the others here to train, or catch stronger ones, and try again.` : all ? 'You beat every rival from the farm pond to the deep. Now find every fish there is!' : `You beat ${s.rival}!${giant ? ' Something huge was seen here. Look under Legends in the menu.' : ''}`, r.w - 16);
    panel({ x: r.x, y, w: r.w, h: 13 + l.length * 10 }); l.forEach((q, i) => label(q, r.x + 8, y + 8 + i * 10, INK)); if (won) { const n = `+${won.coins}`; tackleIcon('coin', r.x + r.w - 24 - width(n), y + 5); label(n, r.x + r.w - 8, y + 8, '#a87010', { align: 'right' }); } y += 18 + l.length * 10;
    for (const k of won?.gift ?? []) { const d = wrap(TACKLE_BY[k].about, r.w - 40, TINY); panel({ x: r.x, y, w: r.w, h: 22 + d.length * 7 }, '#d8a030'); tackleIcon(k, r.x + 9, y + 9); label(`${TACKLE_BY[k].kind === 'GEAR' ? 'New' : 'Now in the shop'}: ${TACKLE_BY[k].name}`, r.x + 30, y + 7, INK); d.forEach((q, i) => tiny(q, r.x + 30, y + 18 + i * 7, DIM)); y += 26 + d.length * 7; }
    const next = won?.next ?? [], nw = (r.w - 4 * (next.length - 1)) / Math.max(1, next.length), one = next.length === 1;
    next.forEach((n, i) => { // one new water with its picture, or a fork in the road
      const x = r.x + i * (nw + 4), pic = one ? spotThumb(n.id, 58, 40) : null, tx = x + (one ? 68 : 8);
      panel({ x, y, w: nw, h: one ? 48 : 40 }, '#48a068'); if (pic) g.drawImage(pic, x + 4, y + 4);
      tiny(one ? 'NEW WATER OPEN!' : n.road === 'north' ? 'THE ROAD NORTH' : 'THE ROAD SOUTH', tx, y + 9, '#2c7c58'); label(n.name, tx, y + 19, INK); tiny(one ? n.about : n.hard ? 'HARDER, BUT BETTER FISH' : 'THE EASIER WAY', tx, y + (one ? 33 : 30), n.hard ? '#b83828' : DIM);
    });
    if (next.length) y += one ? 53 : 45;
    if (won?.waits) { const q = wrap(`${won.waits.name} is a boat trip. The boat leaves when you have finished the other road too: ${shutBy(a, won.waits.id).map((z) => `beat ${z.rival}`).join(' and ')}.`, r.w - 16); panel({ x: r.x, y, w: r.w, h: 13 + q.length * 10 }, '#4a90b8'); q.forEach((z, i) => label(z, r.x + 8, y + 8 + i * 10, INK)); y += 18 + q.length * 10; }
    y = row(a, r, y, this.t);
    const bh = Math.min(28, (r.y + r.h - y) / 2 - 3);
    if (next.length && came.direct && AREA[s.id]?.gate) { if (button('next', { x: r.x, y, w: r.w, h: bh }, 'See the way open!', { col: '#d8703c' })) go(waterside()); } // back on the map
    else if (next.length) next.forEach((n, i) => { if (button(i ? `next-${i}` : 'next', { x: r.x + i * (nw + 4), y, w: nw, h: bh }, one ? `Go to ${n.name}` : n.name, { col: '#d8703c' })) { a.spot = n.id; saveAngler(a); came.walking = false; go(new WaterScene()); } });
    else if (button('again', { x: r.x, y, w: r.w, h: bh }, won ? 'Battle again' : 'Who else is here?', { col: '#d8703c' })) go(won ? new FoeScene(s, -1) : new FoesScene(s));
    if (button('fish', { x: r.x, y: y + bh + 4, w: r.w, h: bh }, came.direct ? 'Back to the map' : 'Back to the water', { col: '#3c88c8' }) || back) go(waterside());
  }
}
/** Your team after the battle. Returns where the next thing goes. */
export function row(a: Angler, r: Rect, y: number, t: number): number {
  const st = Math.min(44, r.w / Math.max(1, a.team.length));
  a.team.forEach((m, i) => { const x = r.x + (r.w - st * a.team.length) / 2 + i * st; g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(Math.round(x + 1), y, Math.round(st - 2), 38); drawIcon(m.sp, x + (st - 32) / 2, y + 3, t + i); tiny(`LV${m.lv}`, x + st / 2, y + 30, '#ffffff', { align: 'center' }); });
  return y + 44;
}

/** After a battle with one of today's anglers: what they say, coins, and how to catch one of their fish. */
class DuelDoneScene implements Scene {
  menu = true;
  music: string;
  private t = 0;
  private a = loadAngler();
  private s: Spot;
  private k: Stake;
  private won: boolean;
  constructor(s: Spot, k: Stake, won: boolean) { this.s = s; this.k = k; this.won = won; this.music = won ? 'win' : 'calm'; icon(k.tip); if (won) { told(this.a, k.tip, k.name, s.id); saveAngler(this.a); } }
  frame(dt: number): void {
    this.t += dt;
    const { s, k, won, a } = this, r = area(280), f = DEX[k.tip];
    pageBg(this.t, won ? '#e8b850' : '#5878a0', won ? '#a84830' : '#243058');
    const back = header(won ? 'You won!' : 'Not this time', won ? '#c07028' : '#48587c');
    let y = r.y;
    const l = wrap(won ? k.lost : `${k.name} wins. Your fish still learned from it.`, r.w - 50);
    if (!view.land && r.h > 380) y += meet({ x: r.x, y, w: r.w, h: 62 }, s.id, timeAt(a.clock), k.look, won ? k.lost : `${k.name} wins. Your fish still learned from it.`, this.t, won ? '#d8a030' : '#6880a0') + 4;
    else { panel({ x: r.x, y, w: r.w, h: 42 }); portrait(k.look, r.x + 4, y + 3, this.t); label(k.name, r.x + 42, y + 7, '#a05820'); l.slice(0, 2).forEach((q, i) => label(q, r.x + 42, y + 18 + i * 10, INK)); y += 46; }
    if (won) {
      if (k.coins) { panel({ x: r.x, y, w: r.w, h: 25 }, '#d8a030'); tackleIcon('coin', r.x + 9, y + 6); label(`${k.coins} coins`, r.x + 28, y + 9, INK); tiny(`${a.coins} IN ALL`, r.x + r.w - 9, y + 10, DIM, { align: 'right' }); y += 29; }
      const page = alone(a) && a.log?.[f.id]?.tip; if (page) { tiny(`${f.name.toUpperCase()}: IT IS IN YOUR LOGBOOK NOW`, r.x + 2, y + 1, '#ffffff'); y += 10; y += tipCard(f, page, r.x, y, r.w) + 4; }
      const d = wrap(local(f.hook.tip), r.w - 52, TINY), h = Math.max(38, 21 + d.length * 7); // a true tip, so the next one you hook could be theirs
      if (!page) { panel({ x: r.x, y, w: r.w, h }, '#48a068'); drawIcon(f.id, r.x + 6, y + 6, this.t); label(`${f.name}${caught(f.id) ? '' : ': not caught yet!'}`, r.x + 42, y + 7, '#2c7c58'); d.forEach((q, i) => tiny(q, r.x + 42, y + 18 + i * 7, INK)); y += h + 4; }
    }
    y = row(a, r, y, this.t);
    const bh = Math.max(18, Math.min(28, (r.y + r.h - y) / 2 - 3)), left = duels(a, s.id).some((d) => !d.done);
    if (button('again', { x: r.x, y, w: r.w, h: bh }, left ? 'Who is next?' : 'Battle the rival', { col: '#d8703c' })) go(left ? new FoesScene(s) : new FoeScene(s, -1));
    if (button('fish', { x: r.x, y: y + bh + 4, w: r.w, h: bh }, came.direct ? 'Back to the map' : 'Back to the water', { col: '#3c88c8' }) || back) go(waterside());
  }
}
