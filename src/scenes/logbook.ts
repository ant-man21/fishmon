// The logbook on paper: what you found out about a fish, and what people told you.
// In Discovery its pages stand where the others have everything written down for you.
import { BY_HEART, facts, told, type Facts } from '../battle/log.ts';
import { local, sizeText, weightText, type Angler } from '../battle/fishing.ts';
import { DEX } from '../battle/mon.ts';
import type { Species } from '../data/species.ts';
import { COVER, placeOf } from '../data/places.ts';
import { SPOT_BY, TACKLE_BY, TIMES, TIME_INFO } from '../data/tackle.ts';
import { wrap } from '../gfx/font.ts';
import { tackleIcon } from '../gfx/shore.ts';
import { icon, silhouette } from '../gfx/sprites.ts';
import { DIM, INK, box, button, g, header, label, tiny, width, type Rect } from '../gfx/ui.ts';
import { records, saveAngler } from '../save.ts';
import type { Scene } from './app.ts';
import { portrait } from './rivals.ts';
import { area, catchCard, drawIcon, pageBg } from './widgets.ts';

const PENCIL = '#4c5c80', RED = '#c05048';
/** A leaf from the book: cream, ruled, with a red margin and the holes of the ring binder. Things are written from x + 20 on. */
export function paper(r: Rect, o: { held?: boolean; edge?: string; from?: number } = {}): void {
  const { x, y, w, h } = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) };
  box({ x, y, w, h }, o.held ? '#fffae0' : '#f8f0d8', o.edge ?? INK, { lo: 'rgba(128,88,40,0.2)' });
  g.fillStyle = 'rgba(96,144,192,0.3)'; for (let q = y + (o.from ?? 13); q < y + h - 4; q += 9) g.fillRect(x + 2, q, w - 4, 1);
  g.fillStyle = 'rgba(216,88,80,0.5)'; g.fillRect(x + 14, y + 2, 1, h - 4);
  for (let i = 0, n = Math.max(1, Math.floor(h / 26)); i < n; i++) { const q = Math.round(y + ((i + 0.5) * h) / n) - 2; g.fillStyle = '#c8b890'; g.fillRect(x + 5, q, 5, 5); g.fillStyle = '#50586c'; g.fillRect(x + 6, q, 3, 4); g.fillRect(x + 5, q + 1, 5, 2); }
}
/** The dark shape of a fish nobody has told you about. */
export function shade(id: string, x: number, y: number): void { const c = icon(id); if (c) g.drawImage(silhouette(c, '#34506c'), Math.round(x), Math.round(y)); }

const often = (n: number): string => (n ? `X${n}` : 'TOLD');
/** Times of day as four little boxes: coloured where it was caught or somebody said so, a question mark for the rest. */
export function dayRow(f: Facts, x: number, y: number, w: number): void {
  const tw = (w - 9) / 4;
  TIMES.forEach((t, i) => { const n = f.time.find((q) => q[0] === t), X = Math.round(x + i * (tw + 3)); box({ x: X, y, w: Math.floor(tw), h: 11 }, n ? TIME_INFO[t].col : '#e4dcc0', n ? INK : '#b8a880', { round: 1 }); tiny(n ? `${TIME_INFO[t].name}${n[1] > 1 ? ` ${n[1]}` : ''}` : '?', X + tw / 2, y + 3, n ? '#ffffff' : '#a89868', { align: 'center' }); });
}
/** What somebody told you, in their words and as notes. Returns its height. */
export function tipCard(f: Species, tip: NonNullable<Facts['tip']>, x: number, y: number, w: number): number {
  const say = wrap(local(f.hook.tip), w - 28), at = `${SPOT_BY[tip.spot].name}, ${placeOf(tip.spot, tip.place).name}`, h = 40 + say.length * 9;
  paper({ x, y, w, h }, { edge: '#8c6830', from: 24 });
  tiny(`${tip.who.toUpperCase()} SAYS`, x + 20, y + 7, RED); say.forEach((q, i) => label(q, x + 20, y + 16 + i * 9, INK));
  const Y = y + 21 + say.length * 9; tackleIcon(tip.bait, x + 19, Y - 1); tiny(`${TACKLE_BY[tip.bait].name.toUpperCase()}, ${tip.time ? TIME_INFO[tip.time].name.toUpperCase() : 'ANY TIME'}`, x + 36, Y, PENCIL); tiny(at.toUpperCase(), x + 36, Y + 8, PENCIL);
  return h;
}

/** The page of one fish, in place of `catchCard`. Returns its height. */
export function logCard(a: Angler, f: Species, x: number, y: number, w: number): number {
  const rec = records[f.id], p = facts(a, f.id, rec), y0 = y, n = rec?.caught ?? 0, L = x + 20, W = w - 28;
  if (p.whole) { paper({ x, y, w, h: 18 }); label('You know this one by heart', L, y + 6, '#2c7c58'); return 22 + catchCard(f, x, y + 22, w); }
  if (!n && !p.tip) {
    const l = wrap('Nothing written yet. Catch one, and what it took, when and where goes in here for good. Or beat somebody at the water: they always tell you about one of their fish.', W);
    paper({ x, y, w, h: 16 + l.length * 9 }); l.forEach((q, i) => label(q, L, y + 6 + i * 9, PENCIL));
    return 20 + l.length * 9;
  }
  if (p.tip) y += tipCard(f, p.tip, x, y, w) + 4;
  if (n) {
    const bait = p.bait.filter((q) => q[1]), at = p.at.filter((q) => q.n), rows = Math.ceil(bait.length / 2), half = Math.floor(W / 2), h = 78 + rows * 16 + at.length * 9 + (f.hook.teeth ? 9 : 0);
    paper({ x, y, w, h }); label(`Caught ${n}`, L, y + 6, INK); tiny(`${BY_HEART - n} MORE AND YOU KNOW IT BY HEART`, x + w - 8, y + 7, '#2c7c58', { align: 'right' });
    if (rec?.m) tiny(`YOUR BIGGEST: ${sizeText(rec.m)}, ${weightText(rec.kg ?? 0)}`, L, y + 17, PENCIL);
    let Y = y + 27; tiny('IT TOOK', L, Y, RED); Y += 8;
    bait.forEach(([b, k], i) => { const X = L + (i % 2) * half, q = Y + (i >> 1) * 16; tackleIcon(b, X - 1, q); label(TACKLE_BY[b].name, X + 16, q + 3, INK); tiny(often(k), X + 19 + width(TACKLE_BY[b].name), q + 5, DIM); }); Y += rows * 16 + 3;
    tiny('IT WAS FEEDING AT', L, Y, RED); dayRow({ ...p, time: p.time.filter((q) => q[1]) }, L, Y + 8, W); Y += 23;
    tiny('YOU FOUND IT AT', L, Y, RED); Y += 8; at.forEach((q, i) => { g.fillStyle = COVER[q.place.cover].col; g.fillRect(L, Y + i * 9 + 1, 4, 5); const s = `${SPOT_BY[q.spot].name}, ${q.place.name}`; label(s, L + 8, Y + i * 9, INK); tiny(often(q.n), L + 12 + width(s), Y + 2 + i * 9, DIM); }); Y += at.length * 9;
    if (f.hook.teeth) tiny('TEETH! ONLY A WIRE LEADER STOPS THEM', L, Y + 2, '#c05028');
    y += h + 4;
  }
  return y - y0;
}

/** Somebody tells you about a fish of their water, and it goes in the book. */
export class TipScene implements Scene {
  menu = true;
  music = 'win';
  private t = 0;
  private f: Species;
  private a: Angler;
  private who: string;
  private look: number;
  private then: () => void;
  constructor(a: Angler, id: string, who: string, look: number, spot: string, then: () => void) { this.a = a; this.f = DEX[id]; this.who = who; this.look = look; this.then = then; told(a, id, who, spot); saveAngler(a); icon(id); }
  frame(dt: number): void {
    this.t += dt; pageBg(this.t, '#c8a060', '#6c4438');
    const back = header('For your logbook', '#a86c28'), r = area(300), { f } = this, w = r.w, say = wrap(`You earned it. Let me tell you about the ${f.name.toLowerCase()} we have here.`, w - 50);
    let y = r.y; box({ x: r.x, y, w, h: 42 }, '#f4f4ea', INK); portrait(this.look, r.x + 4, y + 3, this.t); label(this.who, r.x + 42, y + 6, '#a05820'); say.slice(0, 2).forEach((q, i) => label(q, r.x + 42, y + 17 + i * 10, INK)); y += 46;
    paper({ x: r.x, y, w, h: 38 }); if (records[f.id]?.beat || records[f.id]?.caught) drawIcon(f.id, r.x + 20, y + 6, this.t); else shade(f.id, r.x + 20, y + 6); label(f.name, r.x + 60, y + 10, INK); tiny('NEW NOTES', r.x + 60, y + 22, '#2c7c58'); y += 42;
    y += tipCard(f, facts(this.a, f.id).tip!, r.x, y, w) + 6;
    if (button('noted', { x: r.x, y: Math.min(y, r.y + r.h - 26), w, h: 26 }, 'Write it down', { col: '#d8703c' }) || back) this.then();
  }
}
