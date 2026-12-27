// Pinchy, the lobster behind the secret code: who they are, the battle, and what
// they say when it is over. The rules are in battle/pinchy.ts.
import { beatPinchy, pinchyTeam } from '../battle/pinchy.ts';
import { free, timeAt } from '../battle/fishing.ts';
import type { Mon } from '../battle/mon.ts';
import { PINCHY } from '../data/pinchy.ts';
import { wrap } from '../gfx/font.ts';
import { tackleIcon } from '../gfx/shore.ts';
import { icon } from '../gfx/sprites.ts';
import { meet } from '../gfx/stand.ts';
import { DIM, INK, button, header, label, panel, tiny, view } from '../gfx/ui.ts';
import { loadAngler, saveAngler, type BattleSave } from '../save.ts';
import { go, type Scene } from './app.ts';
import { BattleScene, type Outcome } from './battle.ts';
import { MyFishScene } from './pond.ts';
import { row } from './rivals.ts';
import { SavesScene, play } from './saves.ts';
import { area, drawIcon, faceOff, pageBg, styleCard } from './widgets.ts';

const BG: [string, string] = ['#d86c58', '#38204c'], BAR = '#a83c50';
export class PinchyScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private a = loadAngler();
  private foe = pinchyTeam();
  constructor() { for (const m of this.foe) icon(m.sp); }
  frame(dt: number): void {
    this.t += dt; pageBg(this.t, ...BG);
    const { a, foe, t } = this, back = header(PINCHY.name, BAR), land = view.land, r = area(land ? 420 : 300, 34), W = land ? Math.round(r.w * 0.52) : r.w, time = timeAt(a.clock), say = a.pinchy ? PINCHY.back : PINCHY.hi;
    let y = r.y; const pic = r.h > 330 ? 64 : 50;
    if (!land) { y += meet({ x: r.x, y, w: W, h: pic }, PINCHY.spot, time, PINCHY.look, say, t) + 4; y += styleCard(PINCHY.style, undefined, r.x, y, W) + 4; }
    const team = (s: string, l: Mon[], col: string): void => {
      panel({ x: r.x, y, w: W, h: 50 }, col); tiny(s, r.x + 7, y + 6, INK); const st = Math.min(38, (W - 12) / Math.max(1, l.length));
      l.forEach((m, i) => { drawIcon(m.sp, r.x + 6 + i * st + (st - 32) / 2, y + 13, t + i); tiny(`LV${m.lv}`, r.x + 6 + (i + 0.5) * st, y + 39, INK, { align: 'center' }); }); if (!l.length) label('Nobody yet', r.x + W / 2, y + 22, DIM, { align: 'center' }); y += 54;
    };
    team(`${PINCHY.name.toUpperCase()} BRINGS`, foe, '#c0584c'); team('YOUR TEAM', a.team, '#4a90b8');
    if (y + 26 <= r.y + r.h) { panel({ x: r.x, y, w: W, h: 26 }); if (free(a)) tiny('NO COINS IN OPEN WATER', r.x + 7, y + 10, DIM); else { tiny('PRIZE', r.x + 7, y + 10, '#b06820'); tackleIcon('coin', r.x + 34, y + 6); label(`${a.pinchy ? PINCHY.again : PINCHY.coins} coins, but no XP`, r.x + 51, y + 9, INK); } y += 30; }
    if (land) { const x = r.x + W + 6, w = r.w - W - 6, h = styleCard(PINCHY.style, undefined, x, r.y, w) + 4; meet({ x, y: r.y + h, w, h: Math.min(76, r.h - h - 12 - wrap(say, w - 18).length * 10) }, PINCHY.spot, time, PINCHY.look, say, t); }
    else if (a.team.length) faceOff({ x: r.x, y, w: r.w, h: r.y + r.h - y }, a.team[0].sp, foe[0].sp, PINCHY.arena, t);
    const by = r.y + r.h + 4, bw = Math.floor((r.w - 4) * 0.36), low = a.team.length < 6 || a.team.some((m) => m.lv < 85);
    if (button('team', { x: r.x, y: by, w: bw, h: 30 }, 'MY FISH', { tiny: true, col: '#48a068' })) go(new MyFishScene(() => go(new PinchyScene()), '', 'team'));
    if (button('fight', { x: r.x + bw + 4, y: by, w: r.w - bw - 4, h: 30 }, 'Battle!', { col: a.team.length ? '#d8503c' : '#98a4b0', off: !a.team.length, sub: !a.team.length ? 'CATCH SOMETHING FIRST' : low ? 'THIS IS GOING TO HURT' : undefined }))
      resumePinchy({ mode: 'secret', teams: [a.team, foe], seed: Math.floor(Math.random() * 2 ** 31), level: 2, arena: PINCHY.arena, foe: PINCHY.name, style: PINCHY.style, log: [] });
    if (back) go(new SavesScene());
  }
}

export function resumePinchy(b: BattleSave): void { go(new BattleScene(b, after), true); }
/** Nothing that happens here stays with your fish, so only a win is written down. */
function after(o: Outcome): void {
  const a = loadAngler(), won = o.won ? beatPinchy(a) : null;
  if (won) saveAngler(a);
  go(new PinchyDoneScene(won));
}

class PinchyDoneScene implements Scene {
  menu = true;
  music: string;
  private t = 0;
  private a = loadAngler();
  private won: ReturnType<typeof beatPinchy> | null;
  constructor(won: ReturnType<typeof beatPinchy> | null) { this.won = won; this.music = won ? 'win' : 'calm'; }
  frame(dt: number): void {
    this.t += dt;
    const { won, a, t } = this; pageBg(t, won ? '#e8b850' : BG[0], won ? '#a84830' : BG[1]);
    const back = header(won ? 'You beat Pinchy!' : 'Snip!', won ? '#c07028' : BAR), r = area(280), bh = 26, foot = r.y + r.h - bh * 2 - 4;
    let y = r.y + meet({ x: r.x, y: r.y, w: r.w, h: Math.max(44, Math.min(84, foot - r.y - 118)) }, PINCHY.spot, timeAt(a.clock), PINCHY.look, won ? PINCHY.lost : PINCHY.won, t, won ? '#d8a030' : '#c0584c') + 4;
    if (won?.coins) { panel({ x: r.x, y, w: r.w, h: 25 }, '#d8a030'); tackleIcon('coin', r.x + 9, y + 6); label(`${won.coins} coins`, r.x + 28, y + 9, INK); tiny(`${a.coins} IN ALL`, r.x + r.w - 9, y + 10, DIM, { align: 'right' }); y += 29; }
    if (foot - y >= 40) row(a, r, y, t);
    if (button('again', { x: r.x, y: foot, w: r.w, h: bh }, won ? 'Battle again' : 'Try again', { col: '#d8703c' }) || back) go(new PinchyScene());
    if (button('fish', { x: r.x, y: foot + bh + 4, w: r.w, h: bh }, 'Go fishing', { col: '#3c88c8' })) play();
  }
}
