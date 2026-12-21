// Streak: raise one team through battle after battle. Fish gain levels, learn
// moves and evolve along the way; the first loss ends it.
import { MOVES } from '../data/moves.ts';
import { spec, type Mon } from '../battle/mon.ts';
import { JOIN_AFTER, canEvolve, draft, evolve, foeSmarts, foes, learn, offers, rest, toLearn } from '../battle/streak.ts';
import { INK, button, g, header, hot, label, outline, panel, box, tiny, view, clipped } from '../gfx/ui.ts';
import { loadStreak, saveRecords, saveStreak, totals, type BattleSave, type Streak } from '../save.ts';
import { sfx } from '../audio.ts';
import { wrap } from '../gfx/font.ts';
import { go, type Scene } from './app.ts';
import { BattleScene, type Outcome } from './battle.ts';
import { EvolveScene } from './evolve.ts';
import { TitleScene } from './title.ts';
import { Scroll, area, drawIcon, faceOff, monRow, moveCard, pageBg, summary } from './widgets.ts';

export function resumeStreak(b: BattleSave): void { go(new BattleScene(b, after), true); }
function fight(s: Streak): void {
  const f = foes(s.seed, s.wins);
  resumeStreak({ mode: 'streak', teams: [s.team, f.team], seed: (s.seed ^ (s.wins * 15485863)) >>> 0, level: foeSmarts(s.wins), arena: f.arena, foe: f.name, log: [] });
}
/** A battle is over: bank the result, then deal with anything that grew. */
function after(o: Outcome): void {
  const s = loadStreak();
  if (!s) { go(new TitleScene()); return; }
  if (!o.won) { s.done = true; saveStreak(s); go(new StreakScene()); return; }
  s.grew = o.team.flatMap((m) => { const old = s.team.find((x) => x.sp === m.sp && x.iv.join() === m.iv.join()); return old && m.lv > old.lv ? [{ i: o.team.indexOf(m), from: old.lv }] : []; });
  rest(o.team);
  s.team = o.team;
  s.wins++;
  if (JOIN_AFTER.includes(s.wins) && s.team.length < 6) s.picks = 1;
  totals.best = Math.max(totals.best, s.wins);
  saveRecords(); saveStreak(s);
  grow();
}
/** One thing at a time: evolutions and new moves. Saved after each, so nothing is lost. */
export function grow(): void {
  const s = loadStreak(), x = s?.grew?.[0];
  if (!s || !x) { go(new StreakScene()); return; }
  const m = s.team[x.i], to = x.kept ? null : canEvolve(m);
  if (to) {
    go(new EvolveScene(m.sp, to, (yes) => {
      if (yes) { x.from = Math.min(x.from, spec(m).evo!.lv - 1); evolve(m, to); rest([m]); } else x.kept = true;
      saveStreak(s); grow();
    }, true));
    return;
  }
  const id = toLearn(m, x.from).find((q) => !x.skip?.includes(q));
  if (id) {
    go(new LearnScene(m, id, (slot) => {
      if (slot >= 0) learn(m, id, slot);
      (x.skip ??= []).push(id); // settled either way
      saveStreak(s); grow();
    }));
    return;
  }
  s.grew!.shift(); saveStreak(s); grow();
}

/** Four moves is the limit: which one goes? */
class LearnScene implements Scene {
  private t = 0;
  private sc = new Scroll();
  private m: Mon;
  private id: string;
  private done: (slot: number) => void;
  constructor(m: Mon, id: string, done: (slot: number) => void) { this.m = m; this.id = id; this.done = done; sfx('level'); }
  frame(dt: number): void {
    this.t += dt;
    pageBg(this.t, '#58a878', '#1c4c60');
    header('New move', '#2c7c58');
    const r = area(320, 28), free = this.m.moves.length < 4, nm = spec(this.m).name;
    let H = 0;
    clipped(r, () => {
      const y0 = r.y - Math.round(this.sc.y), w = r.w - 5;
      let y = y0;
      const line = wrap(free ? `${nm} learned ${MOVES[this.id].name}!` : `${nm} wants to learn ${MOVES[this.id].name}, but it already knows four moves.`, w - 48), h = Math.max(32, 12 + line.length * 10);
      panel({ x: r.x, y, w, h }); drawIcon(this.m.sp, r.x + 6, y + h / 2 - 12, this.t); line.forEach((s, i) => label(s, r.x + 42, y + 7 + i * 10, INK));
      y += h + 4;
      y += moveCard(MOVES[this.id], r.x, y, w) + 6;
      if (!free) {
        tiny('TAP THE MOVE TO REPLACE', r.x + 2, y, '#ffffff'); y += 9;
        this.m.moves.forEach((v, i) => {
          const ch = moveCard(MOVES[v.id], r.x, y, w, { draw: false }), q = { x: r.x, y, w, h: ch }, hit = hot(`old-${i}`, q, r);
          moveCard(MOVES[v.id], r.x, y, w);
          if (hit.held || hit.focus) outline(q);
          if (hit.hit) { sfx('level'); this.done(i); }
          y += ch + 3;
        });
      }
      H = y - y0;
    });
    this.sc.run(r, H);
    if (free ? button('ok', { x: r.x, y: r.y + r.h + 4, w: r.w, h: 24 }, 'Great!', { col: '#48a068' }) : button('no', { x: r.x, y: r.y + r.h + 4, w: r.w, h: 24 }, 'Keep the old moves', { col: '#687890' })) this.done(free ? this.m.moves.length : -1);
  }
}

export class StreakScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private s: Streak | null = loadStreak();
  private seed = Math.floor(Math.random() * 2 ** 31);
  private pool: Mon[] = [];
  private chosen: Mon[] = [];
  private look: Mon | null = null;
  private sc = new Scroll();
  private sure = false;
  constructor() {
    if (!this.s) this.pool = draft(this.seed);
    else if (this.s.picks) this.pool = offers(this.s.team, this.s.seed, this.s.wins);
  }
  frame(dt: number): void {
    this.t += dt;
    const s = this.s;
    if (s?.grew?.length && !this.look) { this.s = null; grow(); return; } // the app closed part-way through
    pageBg(this.t, '#58a878', '#1c4c60');
    const back = header(this.look ? spec(this.look).name : s ? (s.done ? 'Streak over' : `Streak: ${s.wins} won`) : 'New streak', '#2c7c58');
    if (this.look) { if (back) { this.look = null; this.sc.y = 0; } else summary(this.look, area(320), this.sc, this.t); return; }
    if (back) { go(new TitleScene()); return; }
    if (!s) this.draft(); else if (s.done) this.over(s); else if (s.picks) this.join(s); else this.camp(s);
  }
  private open(m: Mon): void { this.look = m; this.sc.y = 0; }
  private intro(lines: string, y: number, x: number, w: number): number { const l = wrap(lines, w - 14); panel({ x, y, w, h: 11 + l.length * 10 }, '#48a068'); l.forEach((q, i) => label(q, x + 7, y + 7 + i * 10, INK)); return y + 15 + l.length * 10; }

  private draft(): void {
    const r = area(view.land ? 420 : 320, 30), y = this.intro('Pick three young fish. They keep growing, learning and evolving until you lose.', r.y, r.x, r.w), cols = view.land ? 2 : 1, rows = 6 / cols, rh = Math.min(42, Math.floor((r.y + r.h - y) / rows) - 3), w = Math.floor((r.w - (cols - 1) * 4) / cols);
    this.pool.forEach((m, i) => {
      const on = this.chosen.includes(m), hit = monRow(`d-${i}`, { x: r.x + (i % cols) * (w + 4), y: y + Math.floor(i / cols) * (rh + 3), w, h: rh }, m, { t: this.t + i, plain: true, on, act: on ? 'PICKED' : 'PICK', actOff: !on && this.chosen.length >= 3 });
      if (hit === 'act') { if (on) this.chosen = this.chosen.filter((x) => x !== m); else this.chosen.push(m); }
      if (hit === 'row') this.open(m);
    });
    const n = this.chosen.length;
    if (button('go', { x: r.x, y: r.y + r.h + 4, w: r.w, h: 26 }, n < 3 ? `Pick ${3 - n} more` : 'Start the streak!', { col: n < 3 ? '#7c9488' : '#d8503c', off: n < 3 })) { this.s = { team: this.chosen, wins: 0, seed: this.seed, picks: 0 }; saveStreak(this.s); }
  }
  private camp(s: Streak): void {
    const f = foes(s.seed, s.wins), r = area(view.land ? 420 : 320), land = view.land, W = land ? Math.round(r.w * 0.58) : r.w, foeH = 46, n = s.team.length;
    const rh = Math.min(40, Math.floor((land ? r.h - 10 : r.h - foeH - 34 - 26) / n) - 3);
    tiny('YOUR TEAM, RESTED AND READY', r.x + 2, r.y, '#ffffff');
    s.team.forEach((m, i) => {
      const hit = monRow(`c-${i}`, { x: r.x, y: r.y + 9 + i * (rh + 3), w: W, h: rh }, m, { t: this.t + i, plain: true, act: i ? 'LEAD' : 'LEADS', actOff: !i, on: !i });
      if (hit === 'act') { s.team.unshift(...s.team.splice(i, 1)); saveStreak(s); }
      if (hit === 'row') this.open(m);
    });
    const x = land ? r.x + W + 6 : r.x, w = land ? r.w - W - 6 : r.w;
    let y = land ? r.y + 9 : r.y + r.h - foeH - 34 - 14;
    const top = r.y + 10 + n * (rh + 3);
    if (!land) faceOff({ x, y: top, w, h: y - 4 - top }, s.team[0].sp, f.team[0].sp, f.arena, this.t);
    panel({ x, y, w, h: foeH }, '#c0584c');
    tiny(`NEXT: ${f.name}`, x + 7, y + 6, INK); if (!land) tiny(`LV ${f.team[0].lv}`, x + w - 7, y + 6, undefined, { align: 'right' });
    const st = Math.min(38, (w - 12) / f.team.length);
    f.team.forEach((m, i) => drawIcon(m.sp, x + 6 + i * st + (st - 32) / 2, y + 16, this.t + i));
    y += foeH + 4;
    if (button('fight', { x, y, w, h: 30 }, `Battle ${s.wins + 1}`, { col: '#d8503c' })) fight(s);
    y += 33;
    if (button('drop', { x: x + w / 2 - 50, y, w: 100, h: 13 }, this.sure ? 'TAP AGAIN TO END IT' : 'START OVER', { tiny: true, col: this.sure ? '#b8485c' : '#50647c' })) { if (this.sure) { s.done = true; saveStreak(s); } else this.sure = true; }
  }
  private join(s: Streak): void {
    const r = area(320, 24);
    let y = this.intro(`${s.wins} ${s.wins === 1 ? 'win' : 'wins'}! A new fish wants to join. Who will it be?`, r.y, r.x, r.w);
    this.pool.forEach((m, i) => {
      const hit = monRow(`j-${i}`, { x: r.x, y, w: r.w, h: 40 }, m, { t: this.t + i, plain: true, act: 'JOIN' });
      if (hit === 'act') { s.team.push(m); s.picks = 0; saveStreak(s); sfx('level'); }
      if (hit === 'row') this.open(m);
      y += 43;
    });
  }
  private over(s: Streak): void {
    const r = area(280), best = s.wins >= totals.best && s.wins > 0;
    let y = r.y;
    box({ x: r.x, y, w: r.w, h: 46 }, '#f4f4ea', INK);
    label(`${s.wins} ${s.wins === 1 ? 'win' : 'wins'} in a row`, r.x + r.w / 2, y + 10, INK, { align: 'center' });
    tiny(best ? 'YOUR BEST YET!' : `BEST: ${totals.best}`, r.x + r.w / 2, y + 26, best ? '#d8703c' : undefined, { align: 'center' });
    y += 52;
    const st = Math.min(44, r.w / s.team.length);
    s.team.forEach((m, i) => { const x = r.x + (r.w - st * s.team.length) / 2 + i * st; g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(Math.round(x + 1), y, Math.round(st - 2), 38); drawIcon(m.sp, x + (st - 32) / 2, y + 3, this.t + i); tiny(`LV${m.lv}`, x + st / 2, y + 30, '#ffffff', { align: 'center' }); });
    y += 48;
    if (button('fresh', { x: r.x, y, w: r.w, h: 30 }, 'New streak', { col: '#d8503c' })) { saveStreak(null); go(new StreakScene()); }
    if (button('home', { x: r.x, y: y + 34, w: r.w, h: 26 }, 'Main menu', { col: '#687890' })) { saveStreak(null); go(new TitleScene()); }
  }
}
