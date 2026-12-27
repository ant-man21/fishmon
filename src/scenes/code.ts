// The secret code: some words lead somewhere (`SECRETS`); under any other a save may
// wait on the game's site, and that goes in save 1.
import { sfx } from '../audio.ts';
import { TALL, text, wrap } from '../gfx/font.ts';
import { DIM, INK, button, g, header, label, panel, view } from '../gfx/ui.ts';
import { PINCHY } from '../data/pinchy.ts';
import { fetchCode, moveIn, roomFor } from '../moving.ts';
import { go, type Scene } from './app.ts';
import { PinchyScene } from './pinchy.ts';
import { SavesScene } from './saves.ts';
import { area, pageBg } from './widgets.ts';

const KEYS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'], LONGEST = 12;
const SECRETS: Record<string, () => Scene> = { [PINCHY.code]: () => new PinchyScene() };
export class CodeScene implements Scene {
  music = 'title';
  private t = 0;
  private code = '';
  /** Safari and the app on the home screen each keep saves of their own */
  private msg = (navigator as { standalone?: boolean }).standalone === false ? 'First put the game on your home screen and open it there. Then type in your code.' : 'Type in your code.';
  private busy = false;
  frame(dt: number): void {
    this.t += dt; pageBg(this.t);
    const back = header('Secret code'), r = area(view.land ? 380 : 320);
    const land = view.land, kh = land ? 25 : 30, w = Math.floor((r.w - 18) / 10), kw = w * 10 + 18, x0 = Math.round(r.x + (r.w - kw) / 2), m = wrap(this.busy ? 'Looking for it...' : this.msg, r.w - 16), ph = (land ? 27 : 52) + m.length * 10;
    panel({ x: r.x, y: r.y, w: r.w, h: ph });
    const shown = this.code + (!this.busy && this.t % 1 < 0.6 && this.code.length < LONGEST ? '_' : ''), fw = 12, sx = Math.round(r.x + r.w / 2 - (Math.max(5, this.code.length + 1) * fw) / 2), sy = r.y + (land ? 7 : 13);
    [...shown].forEach((c, i) => text(g, c, sx + i * fw + fw / 2, sy, INK, { align: 'center', font: TALL }));
    m.forEach((s, i) => label(s, r.x + r.w / 2, r.y + (land ? 24 : 39) + i * 10, DIM, { align: 'center' }));
    let y = r.y + ph + 6; if (!land) y = Math.max(y, r.y + r.h - 4 * (kh + 3) - 24);
    KEYS.forEach((row, j) => {
      const rw = row.length * (w + 2) - 2, rx = Math.round(x0 + (kw - rw) / 2) - (j === 2 ? w : 0);
      [...row].forEach((c, i) => { if (button(`key-${c}`, { x: rx + i * (w + 2), y, w, h: kh }, c, { col: '#f4f4ea', ink: INK, off: this.busy }) && this.code.length < LONGEST) { this.code += c; this.t = 0; } });
      if (j === 2 && button('del', { x: rx + rw + 2, y, w: w * 2 + 2, h: kh }, 'DEL', { tiny: true, col: '#8894a4', off: this.busy })) this.code = this.code.slice(0, -1);
      y += kh + 3;
    });
    if (button('look', { x: x0, y, w: kw, h: kh }, 'OK', { col: '#48a068', off: this.busy || this.code.length < 3 })) void this.look();
    if (back) go(new SavesScene());
  }
  private async look(): Promise<void> {
    const { code } = this; if (SECRETS[code]) { sfx('level'); go(SECRETS[code]()); return; }
    this.busy = true; const p = await fetchCode(code), to = roomFor(); this.busy = false;
    if (p === 'none') this.no('Nothing is there under this code. Check the letters.'); else if (p === 'offline') this.no('No connection. Go online and try again.');
    else if (!to) this.no('All three saves are in use. Delete one you do not need first.'); else if (!moveIn(p)) this.no('This phone has no room left to store it. Nothing was changed.');
    else { sfx('level'); go(new SavesScene(`Hi ${code[0]}${code.slice(1).toLowerCase()}! Your save is in slot 1.${to > 1 ? ` The old one is in slot ${to}.` : ''}`)); }
  }
  private no(m: string): void { this.msg = m; sfx('weak'); }
}
