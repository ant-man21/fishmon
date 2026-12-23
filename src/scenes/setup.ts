// Quick battle: roll two random teams, look them over, choose who leads, go.
import { randomMon, randomTeam, fairLevel } from '../battle/teams.ts';
import { challenger, lineUp, train } from '../battle/crew.ts';
import type { Person } from '../data/people.ts';
import { STYLES } from '../data/styles.ts';
import { FISH } from '../data/dex.ts';
import { DEX, spec, type Mon } from '../battle/mon.ts';
import { home } from '../battle/fishing.ts';
import { Rng } from '../battle/rng.ts';
import { icon } from '../gfx/sprites.ts';
import { INK, box, button, g, header, hot, label, outline, panel, tiny, view } from '../gfx/ui.ts';
import { saveSettings, settings, totals, type BattleSave } from '../save.ts';
import { sfx } from '../audio.ts';
import { go, type Scene } from './app.ts';
import { BattleScene, type Outcome } from './battle.ts';
import { ModesScene } from './modes.ts';
import { TitleScene } from './title.ts';
import { Scroll, area, drawIcon, faceOff, monRow, pageBg, styleTag, summary } from './widgets.ts';

const seed = () => Math.floor(Math.random() * 2 ** 31);
export const LEVELS = ['EASY', 'NORMAL', 'HARD'];

export function resumeQuick(b: BattleSave): void { go(new BattleScene(b, (o) => go(new ResultScene(b, o))), true); }

export class SetupScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private rng = new Rng(seed());
  private teams: [Mon[], Mon[]];
  private foe!: Person;
  private look: Mon | null = null;
  private sc = new Scroll();
  constructor() { this.teams = [this.roll(), this.meet()]; }
  /** Somebody new, with a team that suits them. */
  private meet(): Mon[] {
    const { p, team } = challenger(FISH, settings.size, this.rng, (s) => (s.legend ? 0.3 : 1)), t = train(lineUp(team).map((s) => ({ s, lv: fairLevel(s) })), STYLES[p.style], this.rng, { wary: settings.size > 2 });
    this.foe = p; t.forEach((m) => icon(m.sp));
    return t;
  }
  private roll(): Mon[] { const t = randomTeam(settings.size, this.rng); t.forEach((m) => icon(m.sp)); return t; }
  private reroll(i: number): void {
    const t = this.teams[0], s = this.rng.pick(FISH.filter((f) => !t.some((m) => m.sp === f.id)));
    t[i] = randomMon(s, fairLevel(s), this.rng);
  }

  frame(dt: number): void {
    this.t += dt;
    pageBg(this.t, '#58b0b8', '#1c4c78');
    const v = view, mine = this.teams[0];
    const back = header(this.look ? spec(this.look).name : 'Quick battle');
    if (this.look) {
      const r = area(320, 28), i = mine.indexOf(this.look), foot = r.y + r.h + 4;
      if (back) { this.look = null; return; }
      summary(this.look, r, this.sc, this.t);
      if (i >= 0 && button('swap', { x: r.x, y: foot, w: r.w, h: 24 }, 'SWAP FOR ANOTHER FISH', { tiny: true, col: '#5878c0' })) { this.reroll(i); this.look = mine[i]; this.sc.y = 0; sfx('splash'); }
      return;
    }
    if (back) { go(new ModesScene()); return; }
    const land = v.land, full = area(land ? 420 : 320), n = mine.length, colW = land ? Math.round(full.w * 0.56) : full.w;
    // your team
    const optH = 25, foeH = 44, goH = 32, listTop = land ? full.y : full.y + optH + 4, listH = land ? full.h - 9 : full.h - optH - foeH - goH - 14 - 12;
    const rh = Math.floor(Math.min(42, listH / n - 3));
    tiny('YOUR TEAM - TAP A FISH FOR DETAILS', full.x + 2, listTop, '#ffffff');
    mine.forEach((m, i) => {
      const hit = monRow(`mine-${i}`, { x: full.x, y: listTop + 8 + i * (rh + 3), w: colW, h: rh }, m, { t: this.t + i, plain: true, act: i ? 'LEAD' : 'LEADS', actOff: !i, on: !i });
      if (hit === 'act') { mine.unshift(...mine.splice(i, 1)); }
      if (hit === 'row') { this.look = m; this.sc.y = 0; }
    });
    // options, the rival and the start button
    const ox = land ? full.x + colW + 6 : full.x, ow = land ? full.w - colW - 6 : full.w;
    let y = full.y;
    const pickRow = (name: string, opts: string[], cur: number, x: number, w: number, yy: number, set: (i: number) => void) => {
      const bw = Math.floor((w - (opts.length - 1) * 2) / opts.length);
      tiny(name, x + 1, yy, '#ffffff');
      opts.forEach((o, i) => { if (button(`${name}-${o}`, { x: x + i * (bw + 2), y: yy + 7, w: bw, h: 17 }, o, { tiny: true, col: i === cur ? '#d8703c' : '#5c7c98' }) && i !== cur) { set(i); saveSettings(); } });
    };
    const sizes = [1, 3, 6], w1 = land ? ow : Math.round(ow * 0.38);
    pickRow('FISH EACH', sizes.map(String), sizes.indexOf(settings.size), ox, w1, y, (i) => { settings.size = sizes[i]; this.teams = [this.roll(), this.meet()]; });
    pickRow('RIVAL', LEVELS, settings.level, land ? ox : ox + w1 + 6, land ? ow : ow - w1 - 6, land ? y + 28 : y, (i) => { settings.level = i; });
    y = land ? y + 58 : full.y + full.h - foeH - goH - 4;
    const top = land ? y + foeH + 4 : listTop + 8 + n * (rh + 3) + 1;
    faceOff({ x: ox, y: top, w: ow, h: (land ? full.y + full.h - goH : y) - 4 - top }, mine[0].sp, this.teams[1][0].sp, home(DEX[this.teams[1][0].sp]), this.t);
    panel({ x: ox, y, w: ow, h: foeH }, '#c0584c');
    tiny(land ? this.foe.name : `${this.foe.name} BRINGS`, ox + 7, y + 6); styleTag(this.foe.style, ox + ow - 5, y + 4, true);
    const step = Math.min(38, (ow - 14) / this.teams[1].length);
    this.teams[1].forEach((m, i) => {
      const q = { x: Math.round(ox + 6 + i * step), y: y + 14, w: Math.round(step), h: 27 }, h = hot(`foe-${i}`, q);
      drawIcon(m.sp, q.x + (step - 32) / 2, q.y + 1, this.t + i * 0.7);
      if (h.focus) outline(q);
      if (h.hit) { this.look = m; this.sc.y = 0; }
    });
    y = land ? full.y + full.h - goH : y + foeH + 4;
    const rw = Math.round(ow * 0.34);
    if (button('reroll', { x: ox, y, w: rw, h: goH }, 'NEW TEAMS', { tiny: true, col: '#5878c0' })) { this.teams = [this.roll(), this.meet()]; sfx('splash'); }
    if (button('battle', { x: ox + rw + 4, y, w: ow - rw - 4, h: goH }, 'BATTLE!', { col: '#d8503c' })) start({ mode: 'quick', teams: this.teams, seed: seed(), level: settings.level, arena: home(DEX[this.teams[1][0].sp]), foe: this.foe.name, style: this.foe.style, log: [] });
  }
}
function start(b: BattleSave): void { go(new BattleScene(b, (o) => go(new ResultScene(b, o))), true); }

export class ResultScene implements Scene {
  menu = true;
  music: string;
  private t = 0;
  private b: BattleSave;
  private o: Outcome;
  constructor(b: BattleSave, o: Outcome) { this.b = b; this.o = o; this.music = o.won ? 'win' : 'calm'; }
  frame(dt: number): void {
    this.t += dt;
    const { o, b } = this;
    pageBg(this.t, o.won ? '#e8b850' : '#5878a0', o.won ? '#a84830' : '#243058');
    const back = header(o.won ? 'Victory!' : 'Defeat', o.won ? '#c07028' : '#48587c'), r = area(280);
    if (o.won) for (let i = 0; i < 40; i++) { const k = (this.t * (0.15 + (i % 7) * 0.02) + i * 0.137) % 1; g.fillStyle = ['#ffe060', '#ff8060', '#80e0ff', '#ffffff'][i % 4]; g.fillRect(Math.round(((i * 0.618) % 1) * view.w + Math.sin(this.t * 3 + i) * 5), Math.round(k * view.h), 2, 3); }
    let y = r.y + 2;
    for (const [name, team] of [['You', o.team], [b.foe, o.foes]] as [string, Mon[]][]) {
      panel({ x: r.x, y, w: r.w, h: 50 }, team === o.team ? '#4a90b8' : '#c0584c');
      const up = team.filter((m) => m.hp > 0).length;
      label(name, r.x + 7, y + 6, INK); tiny(`${up} OF ${team.length} LEFT`, r.x + r.w - 7, y + 7, undefined, { align: 'right' });
      const step = Math.min(38, (r.w - 14) / team.length);
      team.forEach((m, i) => { drawIcon(m.sp, r.x + 6 + i * step + (step - 32) / 2, y + 18, m.hp > 0 ? this.t + i : 0, m.hp <= 0); if (m.hp <= 0) tiny('OUT', r.x + 6 + i * step + step / 2, y + 28, '#b83828', { align: 'center' }); });
      y += 54;
    }
    box({ x: r.x, y, w: r.w, h: 16 }, 'rgba(24,32,64,0.55)', INK, { round: 1 });
    tiny(`${o.turns} TURNS     ALL TIME: ${totals.won} WON, ${totals.lost} LOST`, r.x + r.w / 2, y + 6, '#ffffff', { align: 'center' });
    y += 22;
    const bh = Math.min(28, (r.y + r.h - y) / 3 - 4);
    if (button('again', { x: r.x, y, w: r.w, h: bh }, 'Rematch', { col: '#d8703c' })) start({ ...b, seed: seed(), log: [] });
    if (button('new', { x: r.x, y: y + bh + 4, w: r.w, h: bh }, 'New teams', { col: '#3c88c8' })) go(new SetupScene());
    if (button('menu', { x: r.x, y: y + (bh + 4) * 2, w: r.w, h: bh }, 'Main menu', { col: '#687890' }) || back) go(new TitleScene());
  }
}
