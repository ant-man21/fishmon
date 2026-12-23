// Legends: named fish out of real stories, each alone against your whole team.
// You meet them here and nowhere else. A list, a page for each of them where you
// choose who fights, and what happened.
import { borrow, chance, levelOf, summon, SMART } from '../battle/legend.ts';
import { grown, local, sizeText, weightText, type Caught } from '../battle/fishing.ts';
import { spec, type Mon } from '../battle/mon.ts';
import { rest } from '../battle/streak.ts';
import { LEGENDS, LEGEND_BY, type Legend } from '../data/legends.ts';
import { MOVES, describe } from '../data/moves.ts';
import { STYLES } from '../data/styles.ts';
import { TYPE_INFO } from '../data/types.ts';
import { backdrop } from '../gfx/backdrop.ts';
import { wrap } from '../gfx/font.ts';
import { fish, icon, pictured } from '../gfx/sprites.ts';
import { DIM, INK, badge, box, button, clipped, g, header, hot, label, outline, panel, tiny, view, type Rect } from '../gfx/ui.ts';
import { mix } from '../art/color.ts';
import { loadAngler, records, saveAngler, type BattleSave } from '../save.ts';
import { sfx } from '../audio.ts';
import { settle } from './angler.ts';
import { go, type Scene } from './app.ts';
import { BattleScene, type Outcome } from './battle.ts';
import { MyFishScene, star } from './pond.ts';
import { ModesScene } from './modes.ts';
import { TitleScene } from './title.ts';
import { Scroll, area, drawIcon, moveCard, pageBg, styleTag, summary } from './widgets.ts';

const BG: [string, string] = ['#6c5ca8', '#1c1840'], HEAD = '#584890', GOLD = '#c88c20', seed = () => Math.floor(Math.random() * 2 ** 31);
export const beaten = (l: Legend): number => records[l.id]?.beat ?? 0;
const what = (l: Legend): string => `${l.of.name}, ${weightText(l.fish.kg)}`;
/** The colour of its water: the thumb and the big picture sit in a frame of it. */
const tint = (l: Legend): string => TYPE_INFO[l.fish.types[0]].col;

export function resumeLegend(b: BattleSave): void { go(new BattleScene(b, (o) => after(b, o)), true); }
function after(b: BattleSave, o: Outcome): void {
  const l = LEGEND_BY[b.teams[1][0].sp], next = () => go(o.quit ? new LegendScene(l, b.loan) : new DoneScene(l, b, o));
  if (b.loan) { next(); return; }
  const a = loadAngler();
  a.grew = grown(a.team, o.team); // win or lose, they learned something
  rest(o.team); a.team = o.team as Caught[]; saveAngler(a);
  settle(a, next);
}

/** All of them, the easiest first. */
export class LegendsScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private static sc = new Scroll(); // where you were in the list
  private a = loadAngler();
  frame(dt: number): void {
    this.t += dt;
    pageBg(this.t, ...BG);
    if (header('Legends', HEAD)) { go(new ModesScene()); return; }
    const r = area(view.land ? 420 : 320), cols = view.land ? 2 : 1, gap = 4, w = Math.floor((r.w - 4 - gap * (cols - 1)) / cols), n = LEGENDS.filter((l) => beaten(l)).length;
    const say = wrap(n === LEGENDS.length ? 'You have beaten every one of them. They have grown since, and would like a word.' : 'Fish that people tell stories about. Each one takes on your whole team, alone.', r.w - 14), top = 11 + say.length * 10;
    panel({ x: r.x, y: r.y, w: r.w, h: top }, HEAD); say.forEach((q, i) => label(q, r.x + 7, r.y + 7 + i * 10, INK));
    const list: Rect = { ...r, y: r.y + top + 4, h: r.h - top - 4 }, ch = 50, sc = LegendsScene.sc;
    clipped(list, () => { LEGENDS.forEach((l, i) => { if (this.card(l, { x: r.x + (i % cols) * (w + gap), y: list.y + Math.floor(i / cols) * (ch + gap) - Math.round(sc.y), w, h: ch }, list)) go(new LegendScene(l)); }); });
    sc.run(list, Math.ceil(LEGENDS.length / cols) * (ch + gap));
  }
  private card(l: Legend, q: Rect, clip: Rect): boolean {
    if (q.y > clip.y + clip.h || q.y + q.h < clip.y) return false;
    const h = hot(l.id, q, clip), won = beaten(l), pw = 78;
    box(q, h.held ? '#dcd8ec' : won ? '#fcf4d0' : '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.16)' });
    const p = { x: q.x + 3, y: q.y + 3, w: pw, h: q.h - 6 };
    window_(l, p, this.t + LEGENDS.indexOf(l), clip);
    const x = p.x + pw + 6;
    label(l.fish.name, x, q.y + 6, INK);
    if (won) star(q.x + q.w - 14, q.y + 5, true);
    tiny(what(l).toUpperCase(), x, q.y + 18, DIM);
    const k = styleTag(l.style, x, q.y + 26);
    tiny(`LV${levelOf(l, this.a.team, !!won)}`, x + k + 5, q.y + 28, INK);
    tiny(won ? (won > 1 ? `BEATEN ${won} TIMES` : 'BEATEN') : records[l.id]?.used ? '' : 'NOT BEATEN YET', x, q.y + 39, won ? GOLD : '#a8a0c0');
    if (h.focus) outline(q);
    return h.hit;
  }
}
/** A small picture: the fish in the colours of its water. */
function window_(l: Legend, p: Rect, t: number, clip: Rect): void {
  const col = tint(l), c = pictured(l.id, p.w - 12, t * 0.8);
  box(p, INK);
  const y0 = Math.max(p.y + 1, clip.y), y1 = Math.min(p.y + p.h - 1, clip.y + clip.h);
  if (y1 <= y0) return;
  g.save(); g.beginPath(); g.rect(p.x + 1, y0, p.w - 2, y1 - y0); g.clip();
  [0.35, 0.5, 0.65, 0.78].forEach((k, i) => { g.fillStyle = mix(col, '#141838', k); g.fillRect(p.x + 1, Math.round(p.y + 1 + ((p.h - 2) * i) / 4), p.w - 2, Math.ceil(p.h / 4) + 1); });
  if (c) g.drawImage(c, Math.round(p.x + (p.w - c.width) / 2), Math.round(p.y + (p.h - c.height) / 2 + Math.sin(t * 1.8) * 1.5));
  g.restore();
}

/** One legend: its story, how it battles, and who you send. */
export class LegendScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private l: Legend;
  private a = loadAngler();
  private loan: boolean;
  private lent: Mon[];
  private look: Mon | null = null;
  private sc = new Scroll();
  private in = new Scroll();
  constructor(l: Legend, loan = false, lent?: Mon[]) {
    this.l = l; this.loan = loan || !this.a.team.length; this.lent = lent ?? borrow(l, seed());
    if (lent) rest(this.lent);
    for (const m of [...this.lent, ...this.a.team]) icon(m.sp);
  }
  private get team(): Mon[] { return this.loan ? this.lent : this.a.team; }
  /** It only grows for your own fish. */
  private get level(): number { return this.loan ? this.l.lv : levelOf(this.l, this.a.team, beaten(this.l) > 0); }
  frame(dt: number): void {
    this.t += dt;
    const { l, team } = this, land = view.land;
    pageBg(this.t, ...BG);
    const back = header(this.look ? spec(this.look).name : l.fish.name, HEAD);
    if (this.look) { this.close(back); return; }
    if (back) { go(new LegendsScene()); return; }
    const r = area(land ? 420 : 320), left = land ? Math.round(r.w * 0.5) : r.w, foot = 84, pic: Rect = { x: r.x, y: r.y, w: left, h: land ? r.h - foot - 4 : Math.max(84, Math.min(136, Math.round(r.h * 0.3))) };
    this.picture(pic);
    this.pick({ x: r.x, y: r.y + r.h - foot, w: left, h: foot }, team);
    const s: Rect = land ? { x: r.x + left + 5, y: r.y, w: r.w - left - 5, h: r.h } : { x: r.x, y: pic.y + pic.h + 4, w: r.w, h: r.h - pic.h - foot - 8 };
    this.facts(s);
  }
  private picture(q: Rect): void {
    const { l, t } = this, c = fish(l.id, 'front', t * 0.8), won = beaten(l);
    box(q, '#1c4478');
    clipped({ x: q.x + 2, y: q.y + 2, w: q.w - 4, h: q.h - 4 }, () => {
      g.save(); g.translate(q.x + 2, q.y + 2);
      backdrop(l.at, q.w - 4, q.h - 4, t);
      if (c) g.drawImage(c, Math.round((q.w - 4 - c.width) / 2), Math.round((q.h - 14 - c.height) / 2 + Math.sin(t * 1.7) * 2));
      g.restore();
      g.fillStyle = 'rgba(16,20,48,0.72)'; g.fillRect(q.x + 2, q.y + q.h - 13, q.w - 4, 11);
      tiny(`${l.of.name}, ${sizeText(l.fish.m)}, ${weightText(l.fish.kg)}`.toUpperCase(), q.x + 7, q.y + q.h - 10, '#ffffff');
      tiny(`LV${this.level}`, q.x + q.w - 7, q.y + q.h - 10, '#f8d060', { align: 'right' });
      l.fish.types.forEach((ty, i) => badge(ty, q.x + 6 + i * 41, q.y + 6));
      if (won) star(q.x + q.w - 17, q.y + 7, true);
    });
  }
  /** Its story, how it battles, the rule of the health bars and its own move. */
  private facts(q: Rect): void {
    const { l } = this;
    let H = 0;
    clipped(q, () => {
      const w = q.w - 5, y0 = q.y - Math.round(this.in.y);
      let y = y0;
      const story = wrap(local(l.fish.dex), w - 14);
      panel({ x: q.x, y, w, h: 11 + story.length * 10 }, tint(l)); story.forEach((s, i) => label(s, q.x + 7, y + 7 + i * 10, INK)); y += 14 + story.length * 10;
      const a = wrap(l.plan, w - 14), b = wrap(l.tip, w - 14), h = 33 + (a.length + b.length) * 9;
      panel({ x: q.x, y, w, h }, STYLES[l.style].col); styleTag(l.style, q.x + 7, y + 5);
      a.forEach((s, i) => label(s, q.x + 7, y + 17 + i * 9, INK));
      tiny('BEAT IT', q.x + 7, y + 20 + a.length * 9, '#2c7c58'); b.forEach((s, i) => label(s, q.x + 7, y + 28 + (a.length + i) * 9, INK)); y += h + 3;
      const rule = wrap(`When one breaks, all stat changes are gone, and the move that broke it is only half as strong from then on. It uses ${MOVES[l.rage].name}: ${describe(MOVES[l.rage]).replace("User's", 'Its').replace('foes that switch in', 'fish you send in').replace(/^./, (c) => c.toLowerCase())}`, w - 14);
      panel({ x: q.x, y, w, h: 21 + rule.length * 9 }, GOLD); tiny(`${l.bars} HEALTH BARS`, q.x + 7, y + 7, GOLD); rule.forEach((s, i) => label(s, q.x + 7, y + 16 + i * 9, INK)); y += 24 + rule.length * 9;
      tiny('ITS OWN MOVE', q.x + 2, y + 1, '#ffffff'); y += 9;
      y += moveCard(MOVES[l.moves[0]], q.x, y, w) + 3;
      H = y - y0;
    });
    this.in.run(q, H);
  }
  /** Your fish or borrowed ones, and off you go. */
  private pick(q: Rect, team: Mon[]): void {
    const { l } = this, half = Math.floor((q.w - 3) / 2), own = this.a.team;
    if (button('own', { x: q.x, y: q.y, w: half, h: 16 }, 'YOUR FISH', { tiny: true, col: this.loan ? '#5c5c88' : '#d8703c', off: !own.length })) this.loan = false;
    if (button('loan', { x: q.x + half + 3, y: q.y, w: q.w - half - 3, h: 16 }, 'BORROWED FISH', { tiny: true, col: this.loan ? '#d8703c' : '#5c5c88' })) this.loan = true;
    panel({ x: q.x, y: q.y + 17, w: q.w, h: 37 }, this.loan ? '#8868b0' : '#4a90b8');
    const st = Math.min(38, (q.w - 12) / Math.max(1, team.length));
    team.forEach((m, i) => {
      const c = { x: Math.round(q.x + 6 + i * st), y: q.y + 19, w: Math.floor(st), h: 33 }, h = hot(`m-${i}`, c);
      drawIcon(m.sp, c.x + (st - 32) / 2, c.y + 1, this.t + i); tiny(`LV${m.lv}`, c.x + st / 2, c.y + 26, i ? DIM : INK, { align: 'center' });
      if (h.focus) outline(c);
      if (h.hit) { this.look = m; this.sc.y = 0; }
    });
    const y = q.y + 56, bw = Math.floor((q.w - 4) * 0.36), hard = chance(l, team) < -2;
    if (this.loan) { if (button('other', { x: q.x, y, w: bw, h: 28 }, 'OTHERS', { tiny: true, col: '#8868b0' })) { this.lent = borrow(l, seed()); for (const m of this.lent) icon(m.sp); sfx('splash'); } }
    else if (button('team', { x: q.x, y, w: bw, h: 28 }, 'MY FISH', { tiny: true, col: '#48a068' })) go(new MyFishScene(() => go(new LegendScene(l, false, this.lent)), '', 'team'));
    if (button('fight', { x: q.x + bw + 4, y, w: q.w - bw - 4, h: 28 }, 'Battle!', { col: '#d8503c', sub: hard && !beaten(l) ? `TOUGH! MADE FOR SIX FISH OF LV${l.fit}` : undefined })) challenge(l, team, this.loan, this.level);
  }
  /** A closer look at one of the team, and the button to send it out first. */
  private close(back: boolean): void {
    const m = this.look!, team = this.team, i = team.indexOf(m), r = area(320, i ? 28 : 0);
    if (back) { this.look = null; return; }
    summary(m, r, this.sc, this.t);
    if (i > 0 && button('lead', { x: r.x, y: r.y + r.h + 4, w: r.w, h: 24 }, 'SEND IT OUT FIRST', { tiny: true, col: '#5878c0' })) { team.unshift(...team.splice(i, 1)); if (!this.loan) saveAngler(this.a); this.look = null; }
  }
}
function challenge(l: Legend, team: Mon[], loan: boolean, lv: number): void {
  rest(team);
  resumeLegend({ mode: 'legend', teams: [team, [summon(l, lv)]], seed: seed(), level: SMART, arena: l.at, foe: l.fish.name, style: l.style, log: [], ...(loan && { loan }) });
}

/** How it went. */
class DoneScene implements Scene {
  menu = true;
  music: string;
  private t = 0;
  private l: Legend;
  private b: BattleSave;
  private o: Outcome;
  constructor(l: Legend, b: BattleSave, o: Outcome) { this.l = l; this.b = b; this.o = o; this.music = o.won ? 'win' : 'calm'; }
  frame(dt: number): void {
    this.t += dt;
    const { l, o, b, t } = this, land = view.land, r = area(land ? 420 : 280), n = LEGENDS.filter((x) => beaten(x)).length, first = o.won && beaten(l) === 1, broke = l.bars - 1 - (o.foes[0].bars ?? 0);
    pageBg(t, ...(o.won ? ['#e8b850', '#7c3c68'] as const : BG));
    const back = header(o.won ? 'You beat a legend!' : 'Not this time', o.won ? '#c07028' : '#48587c');
    if (o.won) for (let i = 0; i < 40; i++) { const k = (t * (0.15 + (i % 7) * 0.02) + i * 0.137) % 1; g.fillStyle = ['#ffe060', '#ff8060', '#80e0ff', '#ffffff'][i % 4]; g.fillRect(Math.round(((i * 0.618) % 1) * view.w + Math.sin(t * 3 + i) * 5), Math.round(k * view.h), 2, 3); }
    const w = land ? Math.round(r.w * 0.5) : r.w, q: Rect = { x: r.x, y: r.y, w, h: land ? r.h - 46 : Math.min(140, Math.round(r.h * 0.34)) }, c = fish(l.id, 'front', t * 0.8);
    box(q, '#1c4478');
    clipped({ x: q.x + 2, y: q.y + 2, w: q.w - 4, h: q.h - 4 }, () => { g.save(); g.translate(q.x + 2, q.y + 2); backdrop(l.at, q.w - 4, q.h - 4, t); if (c) g.drawImage(c, Math.round((q.w - 4 - c.width) / 2), Math.round((q.h - 4 - c.height) / 2 + Math.sin(t * 1.7) * 2)); g.restore(); if (o.won) star(q.x + q.w - 17, q.y + 7, true); });
    // the team that was there
    const st = Math.min(44, w / o.team.length), ty = q.y + q.h + 4;
    o.team.forEach((m, i) => { const x = q.x + (w - st * o.team.length) / 2 + i * st; g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(Math.round(x + 1), ty, Math.round(st - 2), 38); drawIcon(m.sp, x + (st - 32) / 2, ty + 3, t + i); tiny(`LV${m.lv}`, x + st / 2, ty + 30, '#ffffff', { align: 'center' }); });
    const x = land ? r.x + w + 5 : r.x, W = land ? r.w - w - 5 : r.w;
    let y = land ? r.y : ty + 42;
    const say = o.won
      ? `${l.fish.name} swims off, and will remember you. ${first ? (n === LEGENDS.length ? 'That was the last one. You have beaten them all!' : `That makes ${n} of ${LEGENDS.length} legends.`) : `You have beaten it ${beaten(l)} times.`}`
      : `${broke ? `You broke ${broke} of its ${l.bars} health bars.` : 'You did not break a single health bar.'} ${l.tip}`;
    const lines = wrap(say, W - 14);
    panel({ x, y, w: W, h: 22 + lines.length * 10 }, o.won ? GOLD : HEAD); tiny(`${o.turns} TURNS${b.loan ? '' : o.won ? ', AND YOUR FISH LEARNED FROM IT' : ', BUT YOUR FISH LEARNED FROM IT'}`, x + 7, y + 7, o.won ? GOLD : DIM); lines.forEach((s, i) => label(s, x + 7, y + 17 + i * 10, INK)); y += 26 + lines.length * 10;
    const bh = Math.max(18, Math.min(28, Math.floor((r.y + r.h - y) / 3) - 4));
    if (button('again', { x, y, w: W, h: bh }, o.won ? 'Battle it again' : 'Try again', { col: '#d8703c' })) go(new LegendScene(l, b.loan, b.loan ? b.teams[0] : undefined));
    if (button('list', { x, y: y + bh + 4, w: W, h: bh }, 'All legends', { col: '#7c58b0' }) || back) go(new LegendsScene());
    if (button('menu', { x, y: y + (bh + 4) * 2, w: W, h: bh }, 'Main menu', { col: '#687890' })) go(new TitleScene());
  }
}
