// Moving to a new phone: upload a save from the old one under a word, and type in the
// same word on the new one.
import { sfx } from '../audio.ts';
import { TALL, text, wrap } from '../gfx/font.ts';
import { DIM, INK, box, button, g, header, label, panel, tiny, type Rect, view } from '../gfx/ui.ts';
import { FISH } from '../data/dex.ts';
import { fetchCode, roomFor, sendCode, settleIn, unwrap, wrapUp, type Parcel } from '../moving.ts';
import { SLOTS, begun } from '../save.ts';
import { go, type Scene } from './app.ts';
import { SavesScene, play } from './saves.ts';
import { area, drawIcon, pageBg } from './widgets.ts';

const BG = ['#58b0b8', '#1c4c78'] as const;
/** Safari and the app on the home screen each keep saves of their own. */
const inSafari = (): boolean => (navigator as { standalone?: boolean }).standalone === false;

export class MovingScene implements Scene {
  music = 'title';
  private t = 0;
  private list = SLOTS.filter(begun).flatMap((n) => { const p = unwrap(wrapUp(n)); return p ? [{ n, p }] : []; });
  frame(dt: number): void {
    this.t += dt; pageBg(this.t, ...BG);
    const back = header('To a new phone'), land = view.land, r = area(land ? 480 : 320), w = land ? Math.floor((r.w - 6) / 2) : r.w, l = this.list;
    const a = wrap(l.length ? 'Upload your save under a word of your own. All of it goes along: fish, Fishdex, coins, tackle and photos. This phone keeps it too.' : 'There is no save on this phone yet.', w - 16), ah = 24 + a.length * 9 + l.length * 30 + (l.length ? 3 : 0);
    panel({ x: r.x, y: r.y, w, h: ah }, '#d09028'); tiny('1. ON THE OLD PHONE', r.x + 8, r.y + 7, '#a87010'); a.forEach((s, i) => label(s, r.x + 8, r.y + 17 + i * 9, INK));
    l.forEach(({ n, p }, i) => { if (button(`send-${n}`, { x: r.x + 7, y: r.y + 21 + a.length * 9 + i * 30, w: w - 14, h: 27 }, l.length > 1 ? `Upload save ${n}` : 'Upload my save', { col: '#d8703c', sub: `${p.caught} CAUGHT, DAY ${p.day}` })) go(new CodeScene(n)); });
    const x = land ? r.x + w + 6 : r.x, y = land ? r.y : r.y + ah + 6, b = wrap(inSafari() ? 'Put the game on your home screen first and open it from there. Safari keeps saves of its own.' : 'Type in the same word, and your save comes to this phone.', w - 16), bh = 24 + b.length * 9 + 33;
    panel({ x, y, w, h: bh }, '#48a068'); tiny('2. ON THE NEW PHONE', x + 8, y + 7, '#2c7c58'); b.forEach((s, i) => label(s, x + 8, y + 17 + i * 9, INK));
    if (button('code', { x: x + 7, y: y + 21 + b.length * 9, w: w - 14, h: 27 }, 'I have a code', { col: '#48a068' })) go(new CodeScene());
    if (back) go(new SavesScene());
  }
}

const KEYS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'], LONGEST = 12;
const OOPS = { offline: 'No connection. Go online and try again.', shut: 'The mailbox does not answer right now. Try again later.' } as const;
const cap = (s: string): string => s[0] + s.slice(1).toLowerCase();
/** Type in a word: to send save `n` under it, or to look at what is there and put it in the first save. */
export class CodeScene implements Scene {
  music = 'title';
  private t = 0;
  private code = '';
  private n: number;
  private msg: string;
  private busy = false;
  private got: { p: Parcel; key: string } | null = null;
  private sent = false;
  constructor(n = 0) { this.n = n; this.msg = n ? 'Make up a word, or take your name. You need it on the new phone.' : 'What is your code?'; }
  frame(dt: number): void {
    this.t += dt; pageBg(this.t, ...BG);
    const back = header(this.sent ? 'It is up there!' : this.got ? 'Here it is!' : this.n ? 'Upload my save' : 'Type in your code'), r = area(view.land ? 380 : 320);
    if (this.sent) { this.done(r); if (back) go(new SavesScene()); return; }
    if (this.got) { this.show(this.got.p, r); if (back) { this.got = null; this.msg = 'What is your code?'; } return; }
    const land = view.land, kh = land ? 25 : 30, w = Math.floor((r.w - 18) / 10), kw = w * 10 + 18, x0 = Math.round(r.x + (r.w - kw) / 2), m = wrap(this.busy ? (this.n ? 'Uploading...' : 'Looking for it...') : this.msg, r.w - 16), ph = (land ? 27 : 52) + m.length * 10;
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
    if (button('look', { x: x0, y, w: kw, h: kh }, this.n ? 'Upload' : 'Get my save', { col: this.n ? '#d8703c' : '#48a068', off: this.busy || this.code.length < 3 })) void (this.n ? this.send() : this.look());
    if (back) go(new MovingScene());
  }
  private async look(): Promise<void> {
    this.busy = true; const l = await fetchCode(this.code); this.busy = false;
    if (typeof l === 'object') { this.got = l; sfx('level'); } else this.no(l === 'none' ? 'Nothing is there under this word. Check the letters, and that it was uploaded on the old phone.' : OOPS[l === 'offline' ? l : 'shut']);
  }
  private async send(): Promise<void> {
    this.busy = true; const l = await sendCode(this.code, this.n); this.busy = false;
    if (l === 'sent') { this.sent = true; sfx('level'); } else this.no(l === 'taken' ? 'Somebody else has this word already. Take another one, or add some letters.' : OOPS[l === 'offline' ? l : 'shut']);
  }
  private no(m: string): void { this.msg = m; sfx('weak'); }
  /** It is uploaded: what to do on the new phone. */
  private done(r: Rect): void {
    const l = wrap('Open the game on your new phone. Tap Saves, then NEW PHONE?, then I HAVE A CODE, and type in this word.', r.w - 18), m = wrap('What you play here after this does not come along. Upload it again under the same word if you play on.', r.w - 18), h = 62 + (l.length + m.length) * 9;
    panel({ x: r.x, y: r.y, w: r.w, h }, '#48a068'); tiny('YOUR CODE', r.x + r.w / 2, r.y + 9, '#2c7c58', { align: 'center' });
    [...this.code].forEach((c, i) => text(g, c, r.x + r.w / 2 + (i - (this.code.length - 1) / 2) * 12, r.y + 19, INK, { align: 'center', font: TALL }));
    l.forEach((s, i) => label(s, r.x + 9, r.y + 39 + i * 9, INK)); m.forEach((s, i) => label(s, r.x + 9, r.y + 46 + (l.length + i) * 9, DIM));
    if (button('done', { x: r.x, y: r.y + h + 6, w: r.w, h: 30 }, 'Got it', { col: '#48a068' })) go(new SavesScene());
  }
  /** A look at the save before it moves in. */
  private show(p: Parcel, r: Rect): void {
    const to = roomFor(), more = to === 1 ? 'It goes in save 1.' : to ? `It goes in save 1. The game that is there now moves to save ${to}, so nothing is lost.` : 'All three saves on this phone are in use. Delete one you do not need on the Saves page, then type in the code again.', l = wrap(more, r.w - 18), h = 84 + l.length * 9;
    panel({ x: r.x, y: r.y, w: r.w, h }, '#48a068'); text(g, `Hi ${cap(this.code)}!`, r.x + r.w / 2, r.y + 9, INK, { align: 'center', font: TALL });
    box({ x: r.x + 8, y: r.y + 27, w: r.w - 16, h: 30 }, '#c4dce4', INK, { round: 1 }); const step = Math.min(40, (r.w - 24 - 32) / 5), x0 = r.x + (r.w - ((p.team.length - 1) * step + 32)) / 2; p.team.forEach((id, i) => drawIcon(id, x0 + i * step, r.y + 30, this.t + i));
    tiny(`${p.caught} OF ${FISH.length} CAUGHT`, r.x + 10, r.y + 62, '#2c7c58'); tiny(`DAY ${p.day}`, r.x + r.w / 2 + 14, r.y + 62, INK); tiny(`${p.coins} COINS`, r.x + r.w - 10, r.y + 62, '#a87010', { align: 'right' });
    l.forEach((s, i) => label(s, r.x + 9, r.y + 74 + i * 9, to ? INK : '#b83828'));
    if (button('move-in', { x: r.x, y: r.y + h + 6, w: r.w, h: 32 }, 'Move in and play', { col: '#48a068', off: !to })) { if (settleIn(this.code, this.got!)) { sfx('shine'); play(1); } else { this.got = null; this.no('This phone has no room left to store it. Nothing was changed.'); } }
  }
}
