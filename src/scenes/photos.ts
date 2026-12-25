// The moment a big one is held up, and the album with all the pictures.
import { sfx } from '../audio.ts';
import { ALBUM, album } from '../battle/photos.ts';
import { sizeText, weightText, type Photo } from '../battle/fishing.ts';
import { DEX } from '../battle/mon.ts';
import { TROPHY } from '../battle/pond.ts';
import { SPOT_BY } from '../data/tackle.ts';
import { TALL, text, wrap } from '../gfx/font.ts';
import { framed } from '../gfx/photo.ts';
import { INK, box, button, g, goBack, header, hot, label, outline, panel, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { loadAngler, saveAngler } from '../save.ts';
import { go, type Scene } from './app.ts';
import { MenuScene } from './menu.ts';
import { area, pageBg } from './widgets.ts';

const share = (p: Photo): number => p.m / DEX[p.sp].m;
const where = (p: Photo): string => `${SPOT_BY[p.spot]?.name.toUpperCase() ?? 'FAR AWAY'}${p.at === undefined ? '' : `, DAY ${Math.floor(p.at / 1440) + 1}`}`;
/** One picture as large as it fits, and what is written under it. Returns where the page goes on. */
function large(p: Photo, r: Rect, t: number, hop = 0): Rect {
  const f = DEX[p.sp], q: Rect = { x: Math.round(r.x + (r.w - Math.min(r.w, 330)) / 2), y: Math.round(r.y), w: Math.min(r.w, 330), h: Math.min(r.h, 172) }, y = q.y + q.h - 25;
  framed(p, q, t, 30, hop); text(g, f.name, q.x + 9, y, INK, { font: TALL }); tiny(where(p), q.x + 9, y + 14, '#7c7468');
  label(weightText(p.kg), q.x + q.w - 9, y + 1, '#a85820', { align: 'right' }); tiny(sizeText(p.m), q.x + q.w - 9, y + 14, '#7c7468', { align: 'right' });
  return q;
}
/** A stamp in red, a little askew: two rows, the second one a pixel lower. */
function stamp(s: string, x: number, y: number, k: number): void {
  const w = width(s, TALL) + 14, z = Math.round((1 - Math.min(1, k)) * 14), r: Rect = { x: Math.round(x - w / 2 - z), y: Math.round(y - z), w: w + z * 2, h: 19 + z * 2 };
  box(r, '#e84838', '#ffffff', { round: 1 }); outline({ x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 2 }, '#a82c30'); text(g, s, r.x + r.w / 2, r.y + (r.h - 11) / 2, '#ffffff', { align: 'center', font: TALL, shadow: '#a82c30' });
}

/** Smile! The angler hops about with the fish, then there is a flash, and the picture is yours. */
export class PhotoScene implements Scene {
  music = 'win';
  private t = 0;
  private p: Photo;
  private why: string;
  private done: () => void;
  constructor(p: Photo, why: string, done: () => void) { this.p = p; this.why = why; this.done = done; }
  frame(dt: number): void {
    const was = this.t, CLICK = 1.5; this.t += dt; const { t, p } = this, shot = t >= CLICK, r = area(view.land ? 420 : 300, 34);
    pageBg(t, '#f0b848', '#b04838');
    const cx = view.w / 2, cy = view.h * 0.42; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832 + t * 0.18; g.fillStyle = 'rgba(255,240,180,0.16)'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 600, cy + Math.sin(a) * 600); g.lineTo(cx + Math.cos(a + 0.2) * 600, cy + Math.sin(a + 0.2) * 600); g.fill(); }
    header(shot ? 'What a fish!' : 'Hold it up...', '#a8542c', false);
    if (was < CLICK && shot) sfx('shutter'); if (was < CLICK + 0.45 && t >= CLICK + 0.45) sfx('level');
    const tall = !view.land, say = `${Math.round(share(p) * 100)}% as long as the longest ${DEX[p.sp].name.toLowerCase()} ever caught.`, l = wrap(say, r.w - 18), below = tall ? 15 + l.length * 10 : 0, drop = shot ? Math.abs(Math.cos(Math.min(1, (t - CLICK) / 0.4) * 1.5708)) * 7 : 0;
    const room = r.h - below - 14, q = large(p, { x: r.x, y: r.y + 6 + (tall ? Math.max(0, (room - 172) * 0.3) : 0) + drop, w: r.w, h: room }, shot ? CLICK : t, shot ? 3 : Math.abs(Math.sin(t * 7)) * 3);
    if (!shot) { // through the camera
      const z = { x: q.x + 5, y: q.y + 5, w: q.w - 10, h: q.h - 35 }; g.fillStyle = '#ffffff'; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = i ? z.x + z.w - 8 : z.x + 6, Y = j ? z.y + z.h - 8 : z.y + 6; g.fillRect(i ? X - 10 : X, Y, 12, 2); g.fillRect(X, j ? Y - 10 : Y, 2, 12); }
      if (Math.floor(t * 4) % 2) { g.fillStyle = '#f04838'; g.fillRect(z.x + z.w - 22, z.y + 12, 4, 4); }
    }
    const k = (t - CLICK - 0.45) / 0.16; if (k > 0) stamp(this.why, q.x + q.w / 2, q.y - 6, k);
    if (tall && shot) { panel({ x: q.x, y: q.y + q.h + 6, w: q.w, h: below - 3 }, '#d8a030'); l.forEach((s, i) => label(s, q.x + 9, q.y + q.h + 13 + i * 10, INK)); }
    if (shot && t < CLICK + 0.35) { g.globalAlpha = 1 - (t - CLICK) / 0.35; g.fillStyle = '#ffffff'; g.fillRect(0, 0, view.w, view.h); g.globalAlpha = 1; }
    if (button('album', { x: r.x, y: r.y + r.h + 4, w: r.w, h: 30 }, 'Put it in the album', { col: '#48a068', off: t < CLICK + 0.5 })) this.done();
  }
}

/** The album: a few pictures to a page, the newest first. */
export class AlbumScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private a = loadAngler();
  private l: Photo[];
  private page = 0;
  private open: Photo | null = null;
  /** pictures are drawn one after the other */
  private ready = 0;
  constructor() { this.l = [...album(this.a)].reverse(); saveAngler(this.a); }
  frame(dt: number): void {
    this.t += dt; pageBg(this.t, '#b88458', '#583038');
    const land = view.land, { l } = this, r = area(land ? 460 : 320, 28), cols = land ? 3 : 2, rows = land ? (r.h > 200 ? 2 : 1) : r.h > 400 ? 4 : 3, per = cols * rows, pages = Math.max(1, Math.ceil(l.length / per)), by = r.y + r.h + 4;
    this.page = Math.min(this.page, pages - 1);
    const back = header('Photos', '#8c4c38'), turn = (n: number): void => { this.page = (this.page + n + pages) % pages; this.ready = 0; };
    box({ x: r.x, y: r.y, w: r.w, h: r.h }, '#8c5838', INK, { round: 1 }); box({ x: r.x + 3, y: r.y + 3, w: r.w - 6, h: r.h - 6 }, '#3c3440', '#28243c', { round: 1 }); // black pages, as in old albums
    if (!l.length) { const s = wrap(`No pictures yet. Land a giant, at least ${Math.round(TROPHY * 100)}% as long as the longest of its kind, and somebody takes one.`, Math.min(200, r.w - 40)); s.forEach((q, i) => label(q, r.x + r.w / 2, r.y + r.h / 2 - s.length * 5 + i * 10, '#f0e8d8', { align: 'center' })); }
    const w = Math.floor((r.w - 12 - (cols - 1) * 5) / cols), h = Math.floor((r.h - 12 - (rows - 1) * 5) / rows), H = Math.min(h, Math.round(w * 0.94));
    if (!this.open) l.slice(this.page * per, (this.page + 1) * per).forEach((p, i) => {
      const q: Rect = { x: r.x + 6 + (i % cols) * (w + 5), y: r.y + 6 + Math.floor(i / cols) * (h + 5) + ((h - H) >> 1), w, h: H }, b = hot(`photo-${i}`, q), d = b.held ? 1 : 0, z = { ...q, y: q.y + d };
      if (i < this.ready) framed(p, z, 0.4, 20); else { box(z, '#fcfaf0', INK); g.fillStyle = '#5c86a8'; g.fillRect(z.x + 5, z.y + 5, z.w - 10, z.h - 25); }
      const kg = weightText(p.kg); tiny(kg, z.x + z.w / 2, z.y + z.h - 9, '#a85820', { align: 'center' }); tiny(DEX[p.sp].name.toUpperCase(), z.x + z.w / 2, z.y + z.h - 16, INK, { align: 'center' });
      if (b.focus) outline(z); if (b.hit) this.open = p;
    });
    if (!this.open && l.length) for (let i = l.length - this.page * per; i < per; i++) { // room for more: only the paper corners
      const x = r.x + 6 + (i % cols) * (w + 5) + 4, y = r.y + 6 + Math.floor(i / cols) * (h + 5) + ((h - H) >> 1) + 4, W = w - 8, V = H - 8; g.fillStyle = '#5c5068'; for (let j = 0; j < 7; j++) for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g.fillRect(u ? x + W - 7 + j : x, v ? y + V - 1 - j : y + j, 7 - j, 1);
    }
    if (this.ready < per) this.ready++;
    if (this.open) {
      const q = large(this.open, { x: r.x + 6, y: r.y + Math.max(6, (r.h - 172) * 0.36), w: r.w - 12, h: r.h - 12 }, 0.4), s = `${Math.round(share(this.open) * 100)}% OF THE LONGEST EVER CAUGHT`; if (q.y + q.h + 14 < r.y + r.h) tiny(s, r.x + r.w / 2, q.y + q.h + 9, '#f0e8d8', { align: 'center' });
      const i = l.indexOf(this.open), step = (n: number): void => { this.open = l[(i + n + l.length) % l.length]; };
      if (button('prev', { x: r.x, y: by, w: 40, h: 24 }, '<', { col: '#a86848', off: l.length < 2 })) step(-1); if (button('next', { x: r.x + r.w - 40, y: by, w: 40, h: 24 }, '>', { col: '#a86848', off: l.length < 2 })) step(1);
      if (button('close', { x: r.x + 44, y: by, w: r.w - 88, h: 24 }, 'All pictures', { col: '#8c5c88' }) || back || goBack()) { this.open = null; this.ready = 0; }
      return;
    }
    if (pages > 1) { if (button('prev', { x: r.x, y: by, w: 40, h: 24 }, '<', { col: '#a86848' })) turn(-1); if (button('next', { x: r.x + r.w - 40, y: by, w: 40, h: 24 }, '>', { col: '#a86848' })) turn(1); }
    tiny(`${pages > 1 ? `PAGE ${this.page + 1} OF ${pages}, ` : ''}${l.length} OF ${ALBUM} PICTURES`, r.x + r.w / 2, by + 9, '#f0e0d0', { align: 'center' });
    if (back) go(new MenuScene());
  }
}
