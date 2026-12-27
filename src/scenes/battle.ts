// The battle screen. The engine decides what happens; this plays it out, one
// event at a time, and collects the player's choices.
import { PINCHY } from '../data/pinchy.ts';
import { person } from '../gfx/stand.ts';
import { ABILITIES } from '../data/abilities.ts';
import { LEGEND_BY } from '../data/legends.ts';
import { ITEMS } from '../data/items.ts';
import { STYLES, tipFor } from '../data/styles.ts';
import { climateAt } from '../battle/fishing.ts';
import { CLIMATE, MOVES, STAT_NAME, WEATHER_NAME, brief, type Move, type Stat } from '../data/moves.ts';
import { TYPE_INFO, effectiveness } from '../data/types.ts';
import { bestSwitch, chooseAI } from '../battle/ai.ts';
import { Battle, type Answer, type Choice, type Ev, type Side } from '../battle/engine.ts';
import { maxHp, spec, xpFor, type Mon } from '../battle/mon.ts';
import { Rng } from '../battle/rng.ts';
import { TINY, text, wrap } from '../gfx/font.ts';
import { ready, trim, warm } from '../gfx/sprites.ts';
import { DIM, INK, badge, box, button, clipped, g, goBack, held, hot, hpBar, label, mute, outline, panel, statusBadge, tapped, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { mix } from '../art/color.ts';
import { sfx } from '../audio.ts';
import { record, saveBattle, saveRecords, settings, totals, type BattleSave } from '../save.ts';
import { Stage, tween, wait, type Anim } from './stage.ts';
import { Scroll, monRow, moveCard, pageBg, summary } from './widgets.ts';
import type { Scene } from './app.ts';

export interface Outcome { won: boolean; quit: boolean; team: Mon[]; foes: Mon[]; turns: number }
type Tab = '' | 'team' | 'check' | 'moves' | 'run';

/** Run animations side by side; done when all are. */
function* together(...list: Anim[]): Anim {
  let on = list.filter((a) => !a.next(0).done);
  while (on.length) { const dt = yield; on = on.filter((a) => !a.next(dt).done); }
}

export class BattleScene implements Scene {
  music = 'battle';
  save: BattleSave;
  b: Battle;
  stage: Stage;
  t = 0;
  private script: Anim;
  private ai: Rng;
  private msg = '';
  private typed = 0;
  private hurry = false;
  private shown = [{ hp: 0, on: 0, xp: 0 }, { hp: 0, on: 0, xp: 0 }];
  private banner: { side: Side; text: string; t: number } | null = null;
  private asking: 'turn' | 'switch' | null = null;
  private pick: Choice | null = null;
  private tab: Tab = '';
  private look: Mon | null = null;
  private scroll = new Scroll();
  private used = new Set<string>();
  private beat: string[] = [];
  private onEnd: (o: Outcome) => void;
  private done = false;
  /** beating a fish at level 100 would teach a young team far too much */
  private get learns(): boolean { return this.save.mode !== 'quick' && this.save.mode !== 'secret'; }

  constructor(save: BattleSave, onEnd: (o: Outcome) => void) {
    this.save = save;
    this.onEnd = onEnd;
    const teams = JSON.parse(JSON.stringify(save.teams)) as [Mon[], Mon[]];
    this.b = new Battle(teams[0], teams[1], { seed: save.seed, names: ['You', save.foe], xp: !this.learns ? false : save.mode === 'streak' || 'road', climate: climateAt(save.arena) });
    this.stage = new Stage(save.arena);
    this.ai = new Rng(save.seed ^ 0x5bd1e995 ^ save.log.length * 7919);
    trim(new Set(teams.flat().map((m) => m.sp)));
    warm(teams[1][0].sp, 'front'); warm(teams[0][0].sp, 'back');
    for (const m of teams[0].slice(1)) warm(m.sp, 'back');
    for (const m of teams[1].slice(1)) warm(m.sp, 'front');
    saveBattle(save);
    this.script = this.play();
  }

  // ---- playing it out ----
  private *play(): Anim {
    const run = this.b.run();
    let r = run.next(), n = 0;
    // catch up with a saved battle: same choices, no pictures
    const log = this.save.log;
    while (!r.done && n < log.length) {
      const e: Ev = r.value;
      this.note(e);
      r = run.next(e.t === 'ask' ? log[n++] : [null, null]);
    }
    if (n) yield* this.appear();
    else { this.msg = ''; yield* wait(0.55); if (this.save.mode === 'secret') yield* this.guest(true); yield* this.say(this.save.mode === 'legend' ? 'The water goes quiet...' : `${this.save.foe} wants to battle!`); if (this.save.mode === 'secret') yield* this.guest(false); }
    while (!r.done) {
      const e: Ev = r.value;
      let a: Answer = [null, null];
      if (e.t === 'ask') { a = yield* this.ask(e); this.save.log.push(a); saveBattle(this.save); }
      else { this.note(e); yield* this.show(e); }
      r = run.next(a);
    }
    yield* this.finish();
  }
  /** Pinchy walks up to the far platform, or makes room for their fish. */
  private out = 1;
  private *guest(come: boolean): Anim {
    const st = this.stage, me = (t: number): void => { const p = st.spot(1), walk = this.out > 0 && this.out < 1; person(PINCHY.look, p.x + this.out * (st.w - p.x + 24), p.pad - (walk ? Math.round(Math.abs(Math.sin(t * 16)) * 2) : 0), t); };
    st.under = [me]; yield* tween(0.7, (k) => { this.out = come ? 1 - k : k; }); if (!come) st.under = [];
  }
  /** Bookkeeping that must also happen while catching up. */
  private note(e: Ev): void {
    if (e.t === 'send' && e.side === 0) this.used.add(this.b.mon(0).sp);
    if (e.t === 'faint' && e.side === 1) this.beat.push(LEGEND_BY[this.b.mon(1).sp]?.of ?? this.b.mon(1).sp); // a legend counts as one of its kind
  }
  private *appear(): Anim {
    this.stage.weather = this.b.weather;
    for (const s of [1, 0] as Side[]) {
      const m = this.b.mon(s);
      if (m.hp <= 0) continue;
      yield* this.until(m.sp, s);
      this.sync(s);
      yield* this.stage.enter(s, m.sp, m.st, true);
      this.stage.a[s].hidden = this.b.sides[s].v.charge !== null;
      this.shown[s].on = 1;
    }
  }
  private sync(s: Side): void {
    const m = this.b.mon(s);
    this.shown[s].hp = m.hp;
    this.shown[s].xp = m.lv >= 100 ? 1 : (m.xp - xpFor(m.lv)) / (xpFor(m.lv + 1) - xpFor(m.lv));
  }
  private *until(id: string, s: Side): Anim { let t = 0; while (!ready(id, s ? 'front' : 'back') && t < 6) t += yield; }

  private *say(s: string, hold = 0.62): Anim {
    this.msg = s; this.typed = 0; this.hurry = false;
    const rate = [48, 80, 140][settings.speed];
    let tick = 0;
    while (this.typed < s.length && !this.hurry) { const dt = yield; this.typed += dt * rate; if ((tick += dt) > 0.05) { tick = 0; sfx('type'); } }
    this.typed = 999; this.hurry = false;
    let t = hold * [1.5, 1, 0.55][settings.speed];
    while (t > 0 && !this.hurry) t -= yield;
    this.hurry = false;
  }
  private *drain(s: Side, to: number): Anim {
    const x = this.shown[s], from = x.hp, share = Math.abs(from - to) / maxHp(this.b.mon(s));
    yield* tween(0.18 + share * 0.75, (k) => { x.hp = Math.round(from + (to - from) * k); });
  }

  private *show(e: Ev): Anim {
    const st = this.stage, b = this.b;
    switch (e.t) {
      case 'msg': yield* this.say(e.text, e.quick ? 0.08 : undefined); break;
      case 'send': {
        const m = b.mon(e.side), nm = spec(m).name;
        this.sync(e.side);
        yield* together(this.say(e.side ? (spec(m).giant ? `${nm} is here!` : `${this.save.foe} sent out ${nm}!`) : `Go, ${nm}!`, 0.2), this.until(m.sp, e.side));
        yield* st.enter(e.side, m.sp, m.st);
        yield* tween(0.18, (k) => { this.shown[e.side].on = k; });
        break;
      }
      case 'recall': {
        const nm = spec(b.mon(e.side)).name;
        yield* tween(0.12, (k) => { this.shown[e.side].on = 1 - k; });
        yield* together(this.say(e.side ? `${this.save.foe} called back ${nm}!` : `${nm}, come back!`, 0.1), st.leave(e.side));
        break;
      }
      case 'move': yield* st.move(e.side, MOVES[e.move], e.charging); break;
      case 'miss': yield* st.miss(e.side); break;
      case 'hit': yield* together(st.hurt(e.side, e.eff, e.crit, e.type), this.drain(e.side, e.hp)); yield* wait(0.08); break;
      case 'hurt': {
        const col = { brn: '#f88030', psn: '#b860d0', tox: '#8030a0', quake: '#c8a468', seed: '#58a848', hail: '#a8e0f8', silt: '#c8a468', trap: '#b86850' }[e.why] ?? '#ffffff';
        sfx(e.why === 'brn' ? 'fire' : e.why === 'psn' || e.why === 'tox' ? 'poison' : 'weak');
        yield* together(st.tint(e.side, col), this.drain(e.side, e.hp));
        break;
      }
      case 'heal': yield* together(st.heal(e.side), this.drain(e.side, e.hp)); break;
      case 'faint':
        yield* st.faint(e.side);
        yield* tween(0.15, (k) => { this.shown[e.side].on = 1 - k; });
        break;
      case 'status':
        st.a[e.side].st = e.st;
        if (e.st) { sfx({ brn: 'fire', frz: 'ice', par: 'zap', psn: 'poison', tox: 'poison', slp: 'down' }[e.st]); yield* st.tint(e.side, { brn: '#f88030', frz: '#90e0f8', par: '#f8e040', psn: '#b860d0', tox: '#8030a0', slp: '#8890b8' }[e.st], 0.5); }
        break;
      case 'boost': yield* st.arrows(e.side, e.n > 0); break;
      case 'weather': st.weather = e.w; if (e.w) yield* wait(0.5); break;
      case 'fx':
        if (e.name === 'guard' || e.name === 'wall') yield* st.guard(e.side);
        else if (e.name === 'confuse') yield* st.confused(e.side);
        else if (e.name === 'par') { sfx('zap'); yield* st.tint(e.side, '#f8e040'); }
        else if (e.name === 'frozen') { sfx('ice'); yield* st.tint(e.side, '#90e0f8'); }
        else if (e.name === 'sleep') yield* wait(0.25);
        else if (e.name === 'quake') yield* st.quake(e.side);
        else if (e.name === 'temper') yield* st.temper(e.side);
        else if (e.name === 'crack') yield* st.crack(e.side);
        else if (e.name === 'gone') yield* st.gone(e.side);
        else if (e.name === 'back') yield* st.rise(e.side, spec(b.mon(e.side)).id, null);
        else yield* st.scatter(e.side, e.name);
        break;
      case 'ability':
        this.banner = { side: e.side, text: e.name, t: 0 };
        yield* wait(0.75);
        break;
      case 'xp':
        if (e.i === b.sides[0].active) {
          const x = this.shown[0], from = x.xp;
          yield* tween(0.35, (k) => { x.xp = from + (e.frac - from) * k; });
          if (e.up) { sfx('level'); this.sync(0); x.xp = 0; }
        } else if (e.up) sfx('level');
        break;
      case 'end': yield* wait(0.3); break;
    }
  }

  private *ask(e: Ev & { t: 'ask' }): Anim<Answer> {
    const b = this.b, foe: Choice | null = !e.who[1] ? null : e.kind === 'turn' ? chooseAI(b, 1, this.save.level, this.ai, this.save.style) : { k: 'switch', i: bestSwitch(b, 1, this.ai, this.save.level) };
    if (!e.who[0]) return [null, foe];
    this.pick = null;
    if (e.kind === 'turn' && b.sides[0].v.charge !== null) return [{ k: 'move', i: b.sides[0].v.charge }, foe]; // already committed
    this.asking = e.kind;
    this.typed = 999;
    this.msg = e.kind === 'turn' ? `What will ${spec(b.mon(0)).name} do?` : 'Who goes in next?';
    this.tab = e.kind === 'switch' ? 'team' : '';
    this.scroll.y = 0;
    while (!this.pick) yield;
    this.asking = null; this.tab = ''; this.look = null;
    return [this.pick, foe];
  }

  private *finish(): Anim {
    const won = this.b.over === 0, last = this.save.log.at(-1), quit = last?.[0]?.k === 'quit';
    for (const id of this.used) record(id, 'used');
    for (const id of this.beat) record(id, 'beat');
    if (won) totals.won++; else totals.lost++;
    saveRecords();
    saveBattle(null);
    if (won && this.save.mode === 'secret') yield* this.guest(true);
    yield* this.say(quit ? 'You left the battle.' : won ? `You beat ${this.save.foe}!` : this.save.mode === 'legend' ? `${this.save.foe} swims off.` : `${this.save.foe} wins this one.`, 0.9);
    this.done = true;
    this.onEnd({ won, quit, team: this.b.sides[0].team, foes: this.b.sides[1].team, turns: this.b.turn });
  }

  // ---- drawing ----
  frame(dt: number): void {
    const v = view, land = v.land, safeR = v.right, side = land ? Math.round(Math.max(150, Math.min(210, v.w * 0.4)) + safeR) : 0;
    // on tall phones, some of the spare height goes to bigger buttons
    const spare = land ? 0 : Math.max(0, v.h - v.top - v.bottom - 390), grow = Math.min(34, Math.round(spare * 0.4)), msgH = 38, movesH = land ? 0 : 76 + grow, rowH = 26 + Math.min(6, grow >> 2), pad = 4;
    const stageW = v.w - side, stageH = land ? v.h - msgH - Math.min(v.bottom, 6) : v.h - msgH - movesH - rowH - Math.max(v.bottom, 4) - 6;
    Object.assign(this.stage, { w: stageW, h: stageH, top: v.top + 4, left: land ? v.left : 0 });

    const over = this.tab !== '';
    if (over) mute(true);
    const k = [0.85, 1.1, 1.7][settings.speed] * (held() && !this.asking ? 2.2 : 1), q = dt * k;
    this.t += dt;
    if (!this.done) this.script.next(q);
    this.stage.runSide(q);
    this.stage.update(dt);
    if (this.banner && (this.banner.t += q) > 1.1) this.banner = null;

    this.stage.draw();
    this.drawBox(1); this.drawBox(0);
    if (this.banner) this.drawBanner();
    if (this.b.weather) { const s = `${WEATHER_NAME[this.b.weather]}${this.b.weatherT ? ` ${this.b.weatherT}` : ''}`, w = width(s, TINY) + 8; box({ x: stageW - w - 5, y: v.top + 6, w, h: 10 }, 'rgba(28,36,72,0.75)', INK, { round: 1 }); tiny(s, stageW - w - 1, v.top + 9, '#ffffff'); }

    // message box
    const mr: Rect = { x: (land ? v.left : 0) + pad, y: stageH + 2, w: stageW - (land ? v.left : 0) - pad * 2, h: msgH - 4 };
    g.fillStyle = '#28405c'; g.fillRect(0, stageH, v.w, v.h - stageH); g.fillRect(stageW, 0, side, v.h);
    panel(mr, '#4a90b8');
    let left = Math.floor(this.typed);
    wrap(this.msg, mr.w - 16).slice(0, 2).forEach((line, i) => { label(line.slice(0, Math.max(0, left)), mr.x + 8, mr.y + 7 + i * 12, INK); left -= line.length + 1; });

    // controls
    const cr: Rect = land ? { x: stageW + 3, y: v.top + 5, w: side - safeR - 6, h: v.h - 10 - v.top - Math.min(v.bottom, 8) } : { x: pad, y: stageH + msgH, w: v.w - pad * 2, h: movesH };
    this.drawMoves(cr, land);
    const tabs: [Tab, string, string][] = [['team', 'TEAM', '#48a068'], ['moves', 'MOVES', '#5878c0'], ['check', 'CHECK', '#8868b0'], ['run', 'RUN', '#a0606c']];
    const ty = land ? cr.y + cr.h - 24 : cr.y + movesH + 1, tw = (cr.w - 3 * 3) / 4;
    tabs.forEach(([id, name, col], i) => { if (button(`tab-${id}`, { x: cr.x + i * (tw + 3), y: ty, w: tw, h: land ? 22 : rowH - 4 }, name, { tiny: true, col: this.asking ? col : mix(col, '#40546c', 0.75), off: !this.asking })) { this.tab = id; this.scroll.y = 0; this.look = null; } });

    if (over) { mute(false); if (this.tab) this.drawTab(); } // a choice this frame may have closed it
    else if (!this.asking && tapped()) this.hurry = true;
  }

  private drawBox(s: Side): void {
    const m = this.b.mon(s), x = this.shown[s], st = this.stage, land = view.land;
    if (x.on <= 0) return;
    const sp = spec(m), xp = this.learns && s === 0, w = sp.giant ? Math.min(136, st.w - st.left - 12) : Math.max(112, width(sp.name) + 34), h = s ? (sp.giant ? 26 : 30) : xp ? 39 : 34, top = maxHp(m), hp = Math.min(x.hp, top);
    const slide = Math.round((1 - x.on) * 130), bx = s ? st.left + 5 - slide : st.w - w - 5 + slide, by = s ? (land ? view.top + 6 : Math.max(view.top + 8, st.spot(1).y - (sp.giant ? 84 : 34))) : st.h - h - (land ? 5 : 14);
    box({ x: bx + 1, y: by + 2, w, h }, 'rgba(20,28,60,0.35)', 'rgba(20,28,60,0.35)');
    box({ x: bx, y: by, w, h }, '#f8f8e8', INK, { lo: '#d0d4b8' });
    label(sp.name, bx + 5, by + 4, INK);
    tiny(`Lv${m.lv}`, bx + w - 5, by + 5, INK, { align: 'right' });
    if (m.st) statusBadge(m.st, bx + 5, by + 15); else tiny('HP', bx + 12, by + 16, '#d89020');
    hpBar(bx + 23, by + 15, w - 29, hp / top);
    if (sp.giant) for (const k of [1, 2]) { g.fillStyle = INK; g.fillRect(bx + 23 + Math.round(((w - 29) * k) / 3), by + 14, 1, 7); } // where it loses its temper
    if (!s) tiny(`${hp}/${top}`, bx + w - 6, by + 23, INK, { align: 'right' });
    if (xp) { g.fillStyle = '#b8c0b0'; g.fillRect(bx + 23, by + 31, w - 29, 2); g.fillStyle = '#4890d8'; g.fillRect(bx + 23, by + 31, Math.round((w - 29) * Math.max(0, Math.min(1, x.xp))), 2); }
    // one bubble for each fish on the team
    const team = this.b.sides[s].team, dy = s ? by + 24 : by + 25;
    if (team.length > 1) team.forEach((q, i) => { const X = bx + 6 + i * 6; g.fillStyle = q.hp <= 0 ? '#b0a8a0' : i === this.b.sides[s].active ? '#e87838' : '#4898c8'; g.fillRect(X, dy, 4, 2); g.fillRect(X + 1, dy - 1, 2, 4); });
    // raised and lowered stats
    let cx = bx + 2;
    for (const [key, n] of Object.entries(this.b.sides[s].v.boosts) as [Stat, number][]) {
      if (!n) continue;
      const t = `${SHORT[key]}${n > 0 ? '+' : '-'}${Math.abs(n)}`, tw = width(t, TINY) + 4, y = s ? by + h + 3 : by - 9;
      if (cx + tw > bx + w + 10) break;
      g.fillStyle = INK; g.fillRect(cx, y, tw, 7); g.fillStyle = n > 0 ? '#e07038' : '#4070c8'; g.fillRect(cx, y, tw - 1, 6);
      tiny(t, cx + 2, y + 1, '#ffffff'); cx += tw + 1;
    }
  }
  private drawBanner(): void {
    const b = this.banner!, w = Math.max(70, width(b.text) + 20), e = Math.min(1, b.t * 7, (1.1 - b.t) * 9), y = Math.round(this.stage.spot(b.side).y - 52);
    const x = b.side ? this.stage.w - w * e : -w * (1 - e) + this.stage.left;
    box({ x, y, w, h: 19 }, '#28304c', '#f8f8e8', { round: 1 });
    tiny('ABILITY', x + 7, y + 3, '#f8d060'); label(b.text, x + 7, y + 9, '#ffffff');
  }

  private hint(m: Move): [string, string] | null {
    if (!settings.hints || !m.pow || !m.type) return null;
    const foe = this.b.mon(1);
    if (foe.hp <= 0) return null;
    const e = effectiveness(m.type, spec(foe).types);
    return e === 0 ? ['NO EFFECT', '#303848'] : e >= 4 ? ['STRONG x4', '#d83020'] : e > 1 ? ['STRONG', '#e06028'] : e <= 0.25 ? ['VERY WEAK', '#506080'] : e < 1 ? ['WEAK', '#506080'] : null;
  }
  private drawMoves(r: Rect, land: boolean): void {
    const m = this.b.mon(0), ok = this.asking === 'turn' ? this.b.usable(0) : [], gap = 3;
    const bw = land ? r.w : (r.w - gap) / 2, bh = land ? (r.h - 28 - gap * 3) / 4 : (r.h - gap) / 2 - 1;
    if (this.asking === 'turn' && !ok.length) {
      if (button('flop', { x: r.x, y: r.y, w: r.w, h: bh }, 'Flop', { col: '#80889c', sub: 'It has no move it can use' })) this.pick = { k: 'move', i: 0 };
      return;
    }
    m.moves.forEach((v, i) => {
      const mv = MOVES[v.id], on = ok.includes(i), col = mv.type ? TYPE_INFO[mv.type].col : '#80889c';
      const q = { x: Math.round(r.x + (land ? 0 : (i % 2) * (bw + gap))), y: Math.round(r.y + (land ? i : i >> 1) * (bh + gap)), w: Math.floor(bw), h: Math.floor(bh) };
      const h = on ? hot(`move-${i}`, q) : { hit: false, held: false, focus: false }, d = h.held ? 1 : 0;
      box({ ...q, y: q.y + d, h: q.h - d }, on ? col : mix(col, '#58687c', 0.72), h.focus ? '#ffffff' : INK, { hi: on ? 'rgba(255,255,255,0.4)' : undefined, lo: d ? undefined : 'rgba(0,0,0,0.25)' });
      const a = on ? 1 : 0.55, y = q.y + d + (bh > 30 ? 5 : 3);
      g.globalAlpha = a;
      text(g, mv.name, q.x + 6, y, '#ffffff', { shadow: 'rgba(16,20,44,0.5)' });
      if (bh > 30) wrap(brief(mv), q.w - 10, TINY).slice(0, bh > 44 ? 2 : 1).forEach((s, k) => tiny(s, q.x + 6, y + 11 + k * 7, 'rgba(255,255,255,0.82)')); // what it does, in a few words
      tiny(mv.type ?? 'FLOP', q.x + 6, q.y + d + bh - 11, '#ffffff');
      tiny(`PP ${v.pp}`, q.x + q.w - 6, q.y + d + bh - 11, v.pp <= 2 ? '#f8d060' : 'rgba(255,255,255,0.9)', { align: 'right' });
      const e = on ? this.hint(mv) : null;
      if (e) { const w = width(e[0], TINY) + 4, X = bh > 30 ? q.x + Math.round((q.w - w) / 2) + 5 : q.x + q.w - w - 5; const Y = bh > 30 ? q.y + d + bh - 14 : q.y + d + 3; g.fillStyle = '#ffffff'; g.fillRect(X - 1, Y, w + 2, 9); g.fillStyle = e[1]; g.fillRect(X, Y + 1, w, 7); tiny(e[0], X + 2, Y + 2, '#ffffff'); }
      g.globalAlpha = 1;
      if (h.focus) outline(q);
      if (h.hit) this.pick = { k: 'move', i };
    });
  }

  /** The pop-up pages: team, check, moves, run. */
  private drawTab(): void {
    const v = view, forced = this.asking === 'switch', b = this.b;
    const close = () => { this.tab = ''; this.look = null; };
    if (this.tab === 'run') {
      g.fillStyle = 'rgba(16,24,56,0.6)'; g.fillRect(0, 0, v.w, v.h);
      const r = { x: v.w / 2 - 88, y: v.h / 2 - 38, w: 176, h: 76 };
      panel(r, '#a0606c');
      label('Leave this battle?', v.w / 2, r.y + 12, INK, { align: 'center' });
      tiny('It will count as a loss.', v.w / 2, r.y + 26, DIM, { align: 'center' });
      if (button('stay', { x: r.x + 10, y: r.y + 42, w: 74, h: 24 }, 'KEEP GOING', { tiny: true, col: '#48a068' }) || goBack()) close();
      if (button('leave', { x: r.x + 92, y: r.y + 42, w: 74, h: 24 }, 'LEAVE', { tiny: true, col: '#b8485c' })) this.pick = { k: 'quit' };
      return;
    }
    pageBg(this.t);
    const title = this.look ? spec(this.look).name : { team: forced ? 'Who goes in next?' : 'Your team', check: 'Check', moves: 'Moves' }[this.tab as 'team'];
    const hh = v.top + 22;
    g.fillStyle = '#2c6c98'; g.fillRect(0, 0, v.w, hh); g.fillStyle = INK; g.fillRect(0, hh - 1, v.w, 1);
    label(title, v.w / 2, v.top + 7, '#ffffff', { align: 'center', shadow: 'rgba(20,24,48,0.5)' });
    if (this.look || !forced) { if (button('close', { x: v.left + 4, y: v.top + 3, w: 36, h: 16 }, 'BACK', { tiny: true, col: '#50647c' }) || goBack()) { if (this.look) { this.look = null; this.scroll.y = 0; } else close(); return; } }
    const W = Math.min(v.w - v.left - v.right - 8, 320), r: Rect = { x: Math.round(v.left + (v.w - v.left - v.right - W) / 2), y: hh + 4, w: W, h: v.h - hh - 8 - v.bottom };
    if (this.tab === 'team') {
      const side = b.sides[0], can = (i: number) => side.team[i].hp > 0 && i !== side.active && (forced || !b.trapped(0));
      if (this.look) {
        const i = side.team.indexOf(this.look), foot = can(i) ? 30 : 0;
        summary(this.look, { ...r, h: r.h - foot }, this.scroll, this.t);
        if (foot && button('goin', { x: r.x, y: r.y + r.h - 26, w: r.w, h: 26 }, `SEND IN ${spec(this.look).name.toUpperCase()}`, { col: '#d8703c' })) this.pick = { k: 'switch', i };
        return;
      }
      const rh = Math.min(40, (r.h - 24) / side.team.length - 4);
      side.team.forEach((m, i) => {
        const hit = monRow(`mon-${i}`, { x: r.x, y: Math.round(r.y + i * (rh + 4)), w: r.w, h: Math.floor(rh) }, m, { t: this.t + i, act: can(i) ? (b.duo(0, i) && !forced ? 'STRIKE' : 'GO IN') : i === side.active ? 'IN PLAY' : m.hp <= 0 ? 'OUT' : 'HELD', actOff: !can(i), on: i === side.active });
        if (hit === 'act') this.pick = { k: 'switch', i };
        if (hit === 'row') { this.look = m; this.scroll.y = 0; }
      });
      tiny(b.trapped(0) && !forced ? `${spec(b.mon(0)).name} is trapped and cannot switch` : 'Tap a fish to see its moves and stats', v.w / 2, r.y + side.team.length * (rh + 4) + 4, '#ffffff', { align: 'center' });
      return;
    }
    let H = 0;
    clipped(r, () => {
      const w = r.w - 5, y0 = r.y - Math.round(this.scroll.y);
      let y = y0;
      if (this.tab === 'moves') for (const x of b.mon(0).moves) y += moveCard(MOVES[x.id], r.x, y, w, { pp: x.pp }) + 4;
      else for (const s of [1, 0] as Side[]) y += this.checkCard(s, r.x, y, w) + 4;
      H = y - y0;
    });
    this.scroll.run(r, H);
  }
  /** What can be known about a side: types, matchups, stat changes, hazards. */
  private checkCard(s: Side, x: number, y: number, w: number): number {
    const b = this.b, m = b.mon(s), sp = spec(m), d = b.sides[s], ab = ABILITIES[m.abil], rows: [string, string][] = [];
    const weak = (Object.keys(TYPE_INFO) as (keyof typeof TYPE_INFO)[]).map((t) => [t, effectiveness(t, sp.types)] as const);
    const bo = (Object.entries(d.v.boosts) as [Stat, number][]).filter(([, n]) => n).map(([k, n]) => `${STAT_NAME[k]} ${n > 0 ? '+' : ''}${n}`);
    rows.push(['STATS', bo.join(', ') || 'No changes']);
    const style = s && this.save.style ? STYLES[this.save.style] : null;
    if (b.weather) rows.push(['WEATHER', `${CLIMATE[b.weather].text}${b.weatherT ? ` ${b.weatherT} more turns.` : ''}`]);
    if (style) rows.push(['STYLE', `${style.about} ${tipFor(style, b.rules.climate)}`]);
    if (!s) rows.push(['ABILITY', `${ab.name}: ${ab.text}`]);
    if (!s && m.item) rows.push(['ITEM', `${ITEMS[m.item].name}: ${ITEMS[m.item].text}`]);
    const field = [d.urchin && `Urchins x${d.urchin}`, d.toxin && 'Poisoned floor', d.wallP && `Reef Wall (${d.wallP})`, d.wallS && `Kelp Curtain (${d.wallS})`, d.v.seed && 'Tangled', d.v.trap && 'Trapped', d.v.conf && 'Confused', d.v.goad && 'Can only attack'].filter(Boolean).join(', ');
    if (field) rows.push(['FIELD', field]);
    const spe = b.speed(0) - b.speed(1);
    if (!s) rows.push(['SPEED', spe > 0 ? 'You are faster right now' : spe < 0 ? 'The foe is faster right now' : 'You are equally fast']);
    const lines = rows.map(([k, t]) => [k, wrap(t, w - 58)] as const), wk = weak.filter(([, e]) => e > 1), rs = weak.filter(([, e]) => e < 1), per = Math.floor((w - 12) / 41);
    const gridH = (n: number) => Math.ceil(Math.max(1, n) / per) * 11, h = 34 + lines.reduce((n, [, l]) => n + l.length * 9 + 2, 0) + 10 + gridH(wk.length) + 11 + gridH(rs.length) + 4;
    panel({ x, y, w, h }, s ? '#c0584c' : '#4a90b8');
    tiny(s ? 'FOE' : 'YOU', x + 7, y + 7, s ? '#c0584c' : '#2c6c98'); label(sp.name, x + 26, y + 5, INK);
    sp.types.forEach((t, i) => badge(t, x + 7 + i * 41, y + 17));
    let yy = y + 31;
    for (const [k, l] of lines) { tiny(k, x + 7, yy + 1); l.forEach((t, i) => label(t, x + 48, yy + i * 9, INK)); yy += l.length * 9 + 2; }
    for (const [name, list] of [['TAKES EXTRA FROM', wk], ['TAKES LESS FROM', rs]] as const) {
      tiny(name, x + 7, yy + 1); yy += 9;
      list.forEach(([t, e], i) => { const X = x + 7 + (i % per) * 41, Y = yy + Math.floor(i / per) * 11; badge(t, X, Y); if (e >= 4 || e <= 0.25) { g.fillStyle = '#ffffff'; g.fillRect(X + 33, Y - 1, 7, 7); tiny(e === 0 ? '0' : '4', X + 35, Y, e === 0 ? INK : e > 1 ? '#d03020' : '#3060b0'); } });
      if (!list.length) tiny('NOTHING', x + 7, yy + 2, INK);
      yy += gridH(list.length) + 2;
    }
    return h;
  }
}
const SHORT: Record<Stat, string> = { atk: 'ATK', def: 'DEF', spa: 'SPA', spd: 'SPD', spe: 'SPE', acc: 'ACC', eva: 'EVA' };
