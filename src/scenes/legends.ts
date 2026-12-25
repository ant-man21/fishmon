// The legends: a page with the six of them, one of them up close, and what
// happens when the fight is over. The rules are in battle/legends.ts.
import { beat, beaten, keeper, legendMon, shows, trophies } from '../battle/legends.ts';
import { alone, free, grown, sizeText, weightText, type Caught } from '../battle/fishing.ts';
import { rest } from '../battle/streak.ts';
import { LEGENDS, LEGEND_BY, type Legend } from '../data/legends.ts';
import { TINY, text, wrap } from '../gfx/font.ts';
import { backdrop } from '../gfx/backdrop.ts';
import { tackleIcon } from '../gfx/shore.ts';
import { silhouette, swimming } from '../gfx/sprites.ts';
import { trophy } from '../gfx/trophies.ts';
import { DIM, INK, badge, box, button, clipped, face, g, header, hot, label, panel, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { loadAngler, saveAngler, type BattleSave } from '../save.ts';
import { settle } from './angler.ts';
import { go, type Scene } from './app.ts';
import { BattleScene, type Outcome } from './battle.ts';
import { MenuScene } from './menu.ts';
import { MyFishScene } from './pond.ts';
import { row } from './rivals.ts';
import { area, drawIcon, pageBg } from './widgets.ts';

const BG: [string, string] = ['#4c6c98', '#101c40'], BAR = '#2c3c68';
/** A window on its water, and the fish in it: a shadow as long as nobody has told you where it lives. */
function lair(l: Legend, r: Rect, t: number, long: number, dark: boolean): void {
  box(r, '#1c4478', INK, { round: 1 });
  clipped({ x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 2 }, () => {
    g.save(); g.translate(r.x + 1, r.y + 1); const w = r.w - 2, h = r.h - 2, c = swimming(l.id, long, t * 0.55);
    backdrop(l.arena, w, h, t);
    if (dark) { g.fillStyle = 'rgba(8,16,48,0.45)'; g.fillRect(0, 0, w, h); }
    if (c) { const x = Math.round((w - c.width) / 2 + Math.sin(t * 0.35 + l.lv) * Math.max(3, (w - long) * 0.3)), y = Math.round((h - c.height) / 2 + Math.sin(t * 1.1 + l.lv) * 2); if (dark) g.globalAlpha = 0.8; g.drawImage(dark ? silhouette(c, '#0c1838') : c, x, y); g.globalAlpha = 1; }
    g.restore();
  });
}

export class LegendsScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private a = loadAngler();
  /** the pictures are painted one after the other, so the page opens at once */
  private painted = 0;
  frame(dt: number): void {
    this.t += dt; pageBg(this.t, ...BG);
    const back = header('Legends', BAR), { a } = this, land = view.land, r = area(land ? 480 : 320), cols = land ? 3 : 2, gap = 5, won = trophies(a).length;
    tiny(land ? 'SIX FISH EVERYBODY TALKS ABOUT. NOBODY HAS EVER LANDED ONE.' : 'SIX FISH NOBODY HAS EVER LANDED', r.x + 1, r.y + 2, '#ffffff'); tiny(`${won} OF ${LEGENDS.length} BEATEN`, r.x + r.w - 1, r.y + 2, '#f8d860', { align: 'right' });
    const y0 = r.y + 12, rows = LEGENDS.length / cols, w = Math.floor((r.w - (cols - 1) * gap) / cols), h = Math.min(132, Math.floor((r.h - 12 - (rows - 1) * gap) / rows));
    LEGENDS.forEach((l, i) => {
      const q: Rect = { x: r.x + (i % cols) * (w + gap), y: y0 + Math.floor(i / cols) * (h + gap), w, h }, open = shows(a, l), n = beaten(a, l.id), b = open ? hot(`legend-${l.id}`, q) : { hit: false, held: false, focus: false }, d = b.held ? 1 : 0, p: Rect = { x: q.x + 5, y: q.y + d + 5, w: w - 10, h: h - 34 };
      face(q, '', { col: open ? l.col : '#56607c' }, b);
      if (i < this.painted) lair(l, p, this.t, Math.min(w * 0.78, 120), !open); else box(p, '#1c3058', INK, { round: 1 });
      text(g, !open && alone(a) ? '???' : l.fish.name, q.x + w / 2, q.y + d + h - 24, '#ffffff', { align: 'center', shadow: 'rgba(20,24,48,0.45)' });
      tiny(open ? `LV ${l.lv}${n ? ', BEATEN' : ''}` : width(`BEAT ${keeper(l).toUpperCase()} FIRST`, TINY) < w - 6 ? `BEAT ${keeper(l).toUpperCase()} FIRST` : `BEAT ${keeper(l).toUpperCase()}`, q.x + w / 2, q.y + d + h - 12, n ? '#f8e890' : 'rgba(255,255,255,0.88)', { align: 'center' });
      if (n) { box({ x: p.x + p.w - 21, y: p.y + 2, w: 19, h: 20 }, 'rgba(16,28,64,0.6)', 'rgba(255,255,255,0.5)', { round: 1 }); trophy(l.id, p.x + p.w - 11.5, p.y + 4); }
      if (b.hit) go(new LegendScene(l));
    });
    if (this.painted < LEGENDS.length) this.painted++;
    if (back) go(new MenuScene());
  }
}

/** Lines under a small heading. Returns their height. */
function lines(head: string, s: string, x: number, y: number, w: number, col: string): number {
  const at = width(head, TINY) + 5, l = wrap(s, w - at, TINY); tiny(head, x, y, col); l.forEach((q, i) => tiny(q, x + at, y + i * 7, INK)); return l.length * 7;
}
/** One legend up close: what people say, what it does, and what helps. */
export class LegendScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private a = loadAngler();
  private l: Legend;
  constructor(l: Legend) { this.l = l; }
  frame(dt: number): void {
    this.t += dt; pageBg(this.t, ...BG);
    const { l, a } = this, f = l.fish, land = view.land, back = header(f.name, BAR), r = area(land ? 480 : 320, 34), n = beaten(a, l.id), met = a.legends?.[l.id] !== undefined || a.legendsAhead?.[l.id] !== undefined, W = land ? Math.round(r.w * 0.48) : r.w, X = land ? r.x + r.w - W : r.x;
    // whoever finds things out alone has to meet it first, and is never told what helps
    const lone = alone(a), does = lone && !met ? 'Nobody has come back to tell.' : l.does, tale = wrap(l.tale, W - 14), dh = wrap(does, W - 14 - width('TRICK', TINY) - 5, TINY).length * 7, tip = lone ? 0 : wrap(l.tip, W - 14 - width('TIP', TINY) - 5, TINY).length * 7 + 3, th = 11 + tale.length * 10 + 3 + dh + tip + 5;
    const rest = r.h - (land ? 0 : th + 4 + 26 + 4 + 46 + 4), p: Rect = land ? { x: r.x, y: r.y, w: r.w - W - 5, h: r.h } : { x: r.x, y: r.y, w: r.w, h: Math.max(58, Math.min(196, rest)) };
    lair(l, p, this.t, Math.min(p.w * 0.84, land ? 150 : 176), false);
    f.types.forEach((q, i) => badge(q, p.x + 5 + i * 41, p.y + 5)); label(`Lv${l.lv}`, p.x + p.w - 6, p.y + 5, '#ffffff', { align: 'right', shadow: INK });
    const s = `${sizeText(f.m)}, ${weightText(f.kg)}`; tiny(l.title.toUpperCase(), p.x + 6, p.y + p.h - 10, '#ffffff', { shadow: INK }); if (width(s, TINY) + width(l.title.toUpperCase(), TINY) + 18 < p.w) tiny(s, p.x + p.w - 6, p.y + p.h - 10, '#ffffff', { align: 'right', shadow: INK }); else tiny(s, p.x + 6, p.y + p.h - 18, '#ffffff', { shadow: INK });
    let y = land ? r.y : p.y + p.h + 4;
    panel({ x: X, y, w: W, h: th }, l.col); tale.forEach((q, i) => label(q, X + 7, y + 7 + i * 10, INK)); let yy = y + 11 + tale.length * 10; yy += lines('TRICK', does, X + 7, yy, W - 14, '#b83828') + 3; if (tip) lines('TIP', l.tip, X + 7, yy, W - 14, '#2c7c58');
    y += th + 4;
    panel({ x: X, y, w: W, h: 26 }, '#d8a030');
    if (n) { trophy(l.id, X + 15, y + 5); tiny(n === 1 ? 'BEATEN ONCE' : `BEATEN ${n} TIMES`, X + 29, y + 6, '#2c7c58'); tiny(free(a) ? 'NO COINS IN OPEN WATER' : `${Math.round(l.coins / 8)} COINS FOR ANOTHER WIN`, X + 29, y + 15, DIM); }
    else { tiny('PRIZE', X + 7, y + 10, '#b06820'); label('Something for your pond', X + 32, y + 5, INK); if (free(a)) tiny('AND A LOT TO TELL', X + 32, y + 16, DIM); else tiny(`AND ${l.coins} COINS`, X + 32, y + 16, DIM); }
    y += 30;
    const h = Math.min(46, r.y + r.h - y); if (h >= 40) { panel({ x: X, y, w: W, h }, '#4a90b8'); const st = Math.min(38, (W - 12) / Math.max(1, a.team.length)); a.team.forEach((m, i) => { drawIcon(m.sp, X + 6 + i * st + (st - 32) / 2, y + 7, this.t + i); tiny(`LV${m.lv}`, X + 6 + (i + 0.5) * st, y + 34, INK, { align: 'center' }); }); if (!a.team.length) label('Nobody on your team yet', X + W / 2, y + 18, DIM, { align: 'center' }); }
    const by = r.y + r.h + 4, bw = Math.floor((r.w - 4) * 0.36), avg = a.team.length ? a.team.reduce((q, m) => q + m.lv, 0) / a.team.length : 0;
    if (button('team', { x: r.x, y: by, w: bw, h: 30 }, 'MY FISH', { tiny: true, col: '#48a068' })) go(new MyFishScene(() => go(new LegendScene(l)), '', 'team'));
    if (button('fight', { x: r.x + bw + 4, y: by, w: r.w - bw - 4, h: 30 }, 'Face it!', { col: '#d8503c', off: !a.team.length, sub: !a.team.length ? 'CATCH SOMETHING FIRST' : a.team.length < 4 || avg < l.lv - 3 ? 'TOUGH! TRAIN SOME MORE FIRST?' : 'ALL OF YOUR TEAM AGAINST ONE' })) {
      const m = free(a) ? (a.legendsAhead ??= {}) : (a.legends ??= {}); m[l.id] ??= 0; saveAngler(a);
      resumeLegend({ mode: 'legend', teams: [a.team, [legendMon(l)]], seed: Math.floor(Math.random() * 2 ** 31), level: 2, arena: l.arena, foe: f.name, log: [] });
    }
    if (back) go(new LegendsScene());
  }
}

export function resumeLegend(b: BattleSave): void { go(new BattleScene(b, (o) => after(b, o)), true); }
function after(b: BattleSave, o: Outcome): void {
  const a = loadAngler(), l = LEGEND_BY[b.teams[1][0].sp];
  a.grew = grown(a.team, o.team); rest(o.team); a.team = o.team as Caught[];
  const won = o.won ? beat(a, l.id) : null;
  saveAngler(a);
  settle(a, () => go(new LegendDoneScene(l, won)));
}

class LegendDoneScene implements Scene {
  menu = true;
  music: string;
  private t = 0;
  private a = loadAngler();
  private l: Legend;
  private won: ReturnType<typeof beat> | null;
  constructor(l: Legend, won: ReturnType<typeof beat> | null) { this.l = l; this.won = won; this.music = won ? 'win' : 'calm'; }
  frame(dt: number): void {
    this.t += dt;
    const { l, won, a, t } = this, r = area(280), back = (pageBg(t, won ? '#e8b850' : BG[0], won ? '#a84830' : BG[1]), header(won ? `You beat ${l.fish.name}!` : 'Not this time', won ? '#c07028' : BAR)), bh = 26, foot = r.y + r.h - bh * 2 - 4, tall = foot - r.y > 250;
    let y = r.y;
    if (won?.first) { // it hangs in the light for a moment
      const h = Math.max(62, Math.min(104, foot - r.y - 142)), k = h > 80 ? 4 : 3, cx = r.x + r.w / 2, e = Math.min(1, t / 0.5);
      box({ x: r.x, y, w: r.w, h }, '#5c2c30'); clipped({ x: r.x + 1, y: y + 1, w: r.w - 2, h: h - 2 }, () => {
        for (let i = 0; i < 12; i++) { const q = (i / 12) * Math.PI * 2 + t * 0.25; g.fillStyle = i % 2 ? '#8c4438' : '#a85c40'; g.beginPath(); g.moveTo(cx, y + h / 2); g.lineTo(cx + Math.cos(q) * 260, y + h / 2 + Math.sin(q) * 260); g.lineTo(cx + Math.cos(q + 0.3) * 260, y + h / 2 + Math.sin(q + 0.3) * 260); g.fill(); }
        trophy(l.id, cx, y + (h - 16 * k) / 2 - (1 - e) * 60 + Math.sin(t * 2) * 1.5, k);
        for (let i = 0; i < 6; i++) { const s = (t * 0.7 + i / 6) % 1, x = cx + Math.cos(i * 2.4) * (30 + i * 5), Y = y + h / 2 + Math.sin(i * 2.4) * (h * 0.3), z = Math.round(Math.sin(s * 3.14) * 3); g.fillStyle = '#fff8d0'; g.fillRect(Math.round(x) - z, Math.round(Y), z * 2 + 1, 1); g.fillRect(Math.round(x), Math.round(Y) - z, 1, z * 2 + 1); }
      });
      y += h + 4;
    }
    const say = won ? (won.first ? `${l.prize}! ${l.prizeAbout} It hangs at your pond now.` : `${l.fish.name} swims off, slower than before. It will be back.`) : `${l.fish.name} swims off. Your fish still learned from it.`, s = wrap(say, r.w - 16 - (won?.coins ? 40 : 0));
    panel({ x: r.x, y, w: r.w, h: 13 + s.length * 10 }, won ? '#d8a030' : '#6880a0'); s.forEach((q, i) => label(q, r.x + 8, y + 8 + i * 10, INK)); if (won?.coins) { const n = `+${won.coins}`; tackleIcon('coin', r.x + r.w - 24 - width(n), y + 5); label(n, r.x + r.w - 8, y + 8, '#a87010', { align: 'right' }); }
    y += 17 + s.length * 10;
    const [head, body] = won ? ['IN REAL LIFE', l.real] : ['TRICK', l.does], q = wrap(body, r.w - 16), tip = won || alone(a) ? [] : wrap(l.tip, r.w - 16), h = 18 + (q.length + tip.length) * 10 + (tip.length ? 11 : 0);
    if (y + h < foot - (tall ? 40 : 0)) { panel({ x: r.x, y, w: r.w, h }, l.col); tiny(head, r.x + 8, y + 7, won ? '#2c6c98' : '#b83828'); q.forEach((z, i) => label(z, r.x + 8, y + 15 + i * 10, INK)); if (tip.length) { const Y = y + 18 + q.length * 10; tiny('TIP', r.x + 8, Y, '#2c7c58'); tip.forEach((z, i) => label(z, r.x + 8, Y + 8 + i * 10, INK)); } y += h + 4; }
    if (foot - y >= 40) row(a, r, y, t);
    if (won?.first) { if (button('hang', { x: r.x, y: foot, w: r.w, h: bh }, 'See it at your pond', { col: '#48a068' })) go(new MyFishScene(() => go(new LegendsScene()), '', 'pond')); }
    else if (button('again', { x: r.x, y: foot, w: r.w, h: bh }, won ? 'Face it again' : 'Try again', { col: '#d8703c' })) go(new LegendScene(l));
    if (button('all', { x: r.x, y: foot + bh + 4, w: r.w, h: bh }, 'All legends', { col: '#3c88c8' }) || back) go(new LegendsScene());
  }
}
