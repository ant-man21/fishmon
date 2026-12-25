// The menu behind the map: everything that is not fishing, on large buttons with
// a picture each, and the way out.
import { SPOTS } from '../data/tackle.ts';
import { FISH } from '../data/dex.ts';
import { free, isOpen, type Photo } from '../battle/fishing.ts';
import { DEX } from '../battle/mon.ts';
import { own, unsorted } from '../battle/pond.ts';
import { lengthPx } from '../art/size.ts';
import { backdrop } from '../gfx/backdrop.ts';
import { TINY, text, width as wide } from '../gfx/font.ts';
import { logo } from '../gfx/logo.ts';
import { shopRoom } from '../gfx/rooms.ts';
import { spotThumb } from '../gfx/shore.ts';
import { icon, silhouette, swimming } from '../gfx/sprites.ts';
import { LEGENDS } from '../data/legends.ts';
import { shows, trophies } from '../battle/legends.ts';
import { INK, box, clipped, face, g, header, hot, tiny, view, type Rect } from '../gfx/ui.ts';
import { loadAngler, records, slotNow } from '../save.ts';
import { go, type Scene } from './app.ts';
import { SpotsScene } from './angler.ts';
import { DexScene } from './dex.ts';
import { LegendsScene } from './legends.ts';
import { paper, shade } from './logbook.ts';
import { AlbumScene } from './photos.ts';
import { album } from '../battle/photos.ts';
import { framed } from '../gfx/photo.ts';
import { OptionsScene } from './options.ts';
import { MyFishScene } from './pond.ts';
import { ShopScene } from './shop.ts';
import { TitleScene } from './title.ts';
import { WorldScene } from './world.ts';
import { area, drawIcon, pageBg } from './widgets.ts';

interface Tile { id: string; name: string; sub: string; col: string; to: () => Scene; pic: (w: number, h: number) => void; news?: number }

/** A toothed wheel of steel, turned by `a`. Drawn dot by dot, so it stays crisp. */
function gear(cx: number, cy: number, r: number, teeth: number, a: number, col: [string, string, string]): void {
  const on = (x: number, y: number, more: number): boolean => { const d = Math.hypot(x, y), k = ((Math.atan2(y, x) - a) * teeth) / (Math.PI * 2), f = Math.abs(k - Math.round(k)); return d > r * 0.34 - more && d < (f < 0.25 + more * 0.03 ? r : r * 0.74) + more; };
  for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) {
    if (!on(x, y, 1)) continue; const d = Math.hypot(x, y); g.fillStyle = !on(x, y, 0) ? INK : d < r * 0.52 && d > r * 0.44 ? col[2] : x + y < -r * 0.5 ? col[0] : x + y > r * 0.6 ? col[2] : col[1]; g.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1);
  }
}

export class MenuScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private a = loadAngler();
  private tiles: Tile[];
  constructor() {
    const { a } = this, all = own(a), back = (): void => go(new MenuScene()), got = FISH.filter((f) => records[f.id]?.caught), open = SPOTS.filter((s) => isOpen(a, s.id)), pages = got.length ? got : FISH.slice(0, 5), shots = album(a);
    for (const f of pages.slice(0, 12)) icon(f.id);
    this.tiles = [
      { id: 'waters', name: 'All waters', sub: `${open.length} OF ${SPOTS.length} OPEN`, col: '#3c88c8', to: () => new SpotsScene('menu'), pic: (w, h) => { const l = open.length, i = Math.floor(this.t / 3.2) % l, c = spotThumb(open[(l - 1 + i) % l].id, w, h), k = Math.min(1, (this.t % 3.2) / 0.4); if (this.t > 3.2 && k < 1) { const b = spotThumb(open[(l - 2 + i + l) % l].id, w, h); if (b) g.drawImage(b, 0, 0); } g.globalAlpha = this.t > 3.2 ? k : 1; if (c) g.drawImage(c, 0, 0); g.globalAlpha = 1; } },
      { id: 'mine', name: 'My fish', sub: `${all.length} IN ALL`, news: unsorted(all).length, col: '#48a068', to: () => new MyFishScene(back), pic: (w, h) => { backdrop('home', w, h, this.t); a.team.slice(0, 4).forEach((m, i) => { const L = Math.min(w * 0.6, lengthPx(m.m ?? DEX[m.sp].m * 0.6)), v = 7 + i * 2.6, W = w + L * 2, x = ((this.t * v + L * 1.4 + i * W * 0.29) % W) - L, d = i % 2 ? 1 : -1, c = swimming(m.sp, L, this.t * 0.8 + i * 0.3); if (!c) return; g.save(); g.translate(Math.round(d > 0 ? x : w - x), Math.round(h * [0.5, 0.32, 0.7, 0.42][i])); g.scale(-d, 1); g.drawImage(c, -(c.width >> 1), -(c.height >> 1)); g.restore(); }); } },
      { id: 'shop', name: 'Shop', sub: `${a.coins ?? 0} COIN${a.coins === 1 ? '' : 'S'}`, col: '#d09028', to: () => new ShopScene(back), pic: (w, h) => { g.translate(-4, 0); shopRoom({ x: 0, y: 0, w: Math.max(w + 4, 150), h }, this.t, [['topwater', true], ['crank', true], ['spinner', true], ['spoon', true]]); } },
      { id: 'dex', name: 'Fishdex', sub: `${got.length} OF ${FISH.length} CAUGHT`, col: '#c85870', to: () => new DexScene(back), pic: (w, h) => this.book(w, h, pages) },
      { id: 'legends', name: 'Legends', sub: `${trophies(a).length} OF ${LEGENDS.length} BEATEN`, news: LEGENDS.filter((l) => shows(a, l) && (free(a) ? a.legendsAhead : a.legends)?.[l.id] === undefined).length, col: '#5c50a0', to: () => new LegendsScene(), pic: (w, h) => { backdrop('deep-mid', w, h, this.t); this.shadow(w, h); } },
      { id: 'photos', name: 'Photos', sub: shots.length ? `${shots.length} BIG ONE${shots.length > 1 ? 'S' : ''}` : 'OF YOUR BIGGEST', col: '#a8684c', to: () => new AlbumScene(), pic: (w, h) => this.wall(w, h, shots) },
      { id: 'settings', name: 'Settings', sub: 'SOUND, SPEED, MODES', col: '#687890', to: () => new OptionsScene(back), pic: (w, h) => { g.fillStyle = '#33506c'; g.fillRect(0, 0, w, h); g.fillStyle = '#3c5c7c'; for (let y = 0; y < h; y += 12) g.fillRect(0, y, w, 6); const x = Math.round(w * 0.42), y = Math.round(h * 0.54), n = Math.floor(this.t * 5) / 5; gear(x, y, 17, 9, n * 0.35, ['#f0f4fc', '#b4bed0', '#7c88a4']); gear(x + 25, y - 13, 10, 6, -n * 0.35 * 1.5 + 0.3, ['#fce8a0', '#e8b448', '#b07828']); } },
      { id: 'home', name: 'Main menu', sub: `SAVE ${slotNow()}, BATTLE MODES`, col: '#50647c', to: () => new TitleScene(), pic: (w, h) => { backdrop('blue', w, h, this.t); const c = logo(2); g.drawImage(c, Math.round((w - c.width) / 2), Math.round((h - c.height) / 2 + Math.sin(this.t * 1.3))); } },
    ];
  }
  /** The newest picture, pinned to a wall of boards. */
  private wall(w: number, h: number, l: Photo[]): void {
    for (let y = 0; y < h; y += 9) { g.fillStyle = y % 18 ? '#a87048' : '#b07850'; g.fillRect(0, y, w, 9); g.fillStyle = '#8c5838'; g.fillRect(0, y + 8, w, 1); }
    const p = l.at(-1), q: Rect = { x: Math.round(w * 0.1), y: 5, w: Math.round(w * 0.8), h: h - 11 }; if (p) framed(p, q, 0.4, 6); else { box(q, '#fcfaf0', INK); g.fillStyle = '#90b8c8'; g.fillRect(q.x + 5, q.y + 5, q.w - 10, q.h - 11); shade(FISH[0].id, w / 2 - 16, h / 2 - 14); }
    g.fillStyle = INK; g.fillRect((w >> 1) - 2, 2, 5, 6); g.fillStyle = '#e84838'; g.fillRect((w >> 1) - 1, 3, 3, 3); g.fillStyle = '#ffb0a0'; g.fillRect((w >> 1) - 1, 3, 1, 1);
  }
  /** The shadow of one legend after another, from close by. */
  private shadow(w: number, h: number): void {
    const T = 7, n = Math.floor(this.t / T), k = (this.t % T) / T, l = LEGENDS[n % LEGENDS.length], long = Math.min(120, w), c = swimming(l.id, long, this.t * 0.4); if (!c) return;
    g.globalAlpha = 0.85; g.drawImage(silhouette(c, '#081430'), Math.round(w - (w + long) * k), Math.round(h * 0.52 - c.height / 2 + Math.sin(this.t) * 2)); g.globalAlpha = 1;
  }
  /** An open book with one fish after another. */
  private book(w: number, h: number, l: typeof FISH): void {
    const f = l[Math.floor(this.t / 1.8) % l.length], k = (this.t % 1.8) / 0.3, pw = Math.min(46, (w >> 1) - 5), ph = h - 9, x = w >> 1, y = 4;
    g.fillStyle = '#8c3448'; g.fillRect(0, 0, w, h); g.fillStyle = '#a03c50'; for (let i = -h; i < w; i += 14) for (let j = 0; j < h; j += 2) g.fillRect(i + j, j, 6, 2);
    box({ x: x - pw - 3, y: y - 2, w: pw * 2 + 6, h: ph + 5 }, '#d8506c', INK, { round: 1 });
    paper({ x: x - pw, y, w: pw, h: ph }); paper({ x, y, w: pw, h: ph });
    drawIcon(f.id, x - pw + (pw - 32) / 2, y + (ph - 24) / 2 - 2, 0); g.fillStyle = '#4c5c80'; for (let i = 0; i * 5 + 12 < ph; i++) g.fillRect(x + 6, y + 7 + i * 5, [22, 30, 26, 14, 28, 20, 24, 12][(i + f.no) % 8] * (pw / 46), 1);
    if (k < 1) { const e = Math.cos(k * Math.PI), W = Math.round(Math.abs(e) * pw); if (W > 1) paper({ x: e > 0 ? x : x - W, y: y - 1, w: W, h: ph + 1 }); } // the page turns
  }
  frame(dt: number): void {
    this.t += dt; pageBg(this.t, '#58b0b8', '#1c4c78');
    const back = header('Menu'), land = view.land, r = area(land ? 480 : 320), { tiles } = this, cols = land ? 4 : 2, rows = Math.ceil(tiles.length / cols), w = Math.floor((r.w - (cols - 1) * 5) / cols), h = Math.min(112, Math.floor((r.h - (rows - 1) * 5) / rows)), y0 = r.y + Math.min(8, (r.h - rows * h - (rows - 1) * 5) >> 1);
    tiles.forEach((k, i) => { if (this.tile(k, { x: r.x + (i % cols) * (w + 5), y: y0 + Math.floor(i / cols) * (h + 5), w, h })) go(k.to()); });
    if (back) go(new WorldScene());
  }
  private tile(k: Tile, r: Rect): boolean {
    const b = hot(`tile-${k.id}`, r), d = b.held ? 1 : 0, p: Rect = { x: r.x + 5, y: r.y + d + 5, w: r.w - 10, h: r.h - 34 };
    face(r, '', { col: k.col }, b); box(p, '#1c4478', INK, { round: 1 });
    clipped({ x: p.x + 1, y: p.y + 1, w: p.w - 2, h: p.h - 2 }, () => { g.save(); g.translate(p.x + 1, p.y + 1); k.pic(p.w - 2, p.h - 2); g.restore(); });
    text(g, k.name, r.x + r.w / 2, r.y + d + r.h - 24, '#ffffff', { align: 'center', shadow: 'rgba(20,24,48,0.45)' }); tiny(k.sub, r.x + r.w / 2, r.y + d + r.h - 12, 'rgba(255,255,255,0.88)', { align: 'center' });
    if (k.news) { const s = `${k.news} NEW`, n = wide(s, TINY) + 7; box({ x: p.x + p.w - n - 3, y: p.y + 3, w: n, h: 11 }, '#e84838', '#ffffff', { round: 1 }); tiny(s, p.x + p.w - 3 - n / 2, p.y + 6, '#ffffff', { align: 'center' }); }
    return b.hit;
  }
}
