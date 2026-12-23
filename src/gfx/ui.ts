// The screen, input and the building blocks every scene uses. Buttons are
// "immediate": draw one each frame and it tells you if it was just tapped.
import { TINY, text, width, type TextOpt } from './font.ts';
import { TYPE_INFO, type Type } from '../data/types.ts';
import type { Status } from '../data/moves.ts';
import { sfx } from '../audio.ts';

export interface Rect { x: number; y: number; w: number; h: number }
export type Ctx = CanvasRenderingContext2D;

export const canvas = document.getElementById('game') as HTMLCanvasElement;
export const g: Ctx = canvas.getContext('2d')!;
/** Logical size in game pixels, with the parts hidden by a notch or home bar. */
export const view = { w: 240, h: 480, land: false, top: 0, bottom: 0, left: 0, right: 0 };

/** Every game pixel is a whole number of screen pixels, so nothing blurs or shimmers. */
export function fit(): void {
  const dpr = window.devicePixelRatio || 1, dw = Math.round(window.innerWidth * dpr), dh = Math.round(window.innerHeight * dpr), land = dw > dh * 1.05;
  const s = Math.max(1, Math.floor(land ? Math.min(dh / 200, dw / 396) : Math.min(dw / 228, dh / 380)));
  const css = getComputedStyle(document.documentElement), inset = (k: string) => Math.ceil((parseFloat(css.getPropertyValue(`--${k}`)) || 0) * dpr / s);
  view.w = Math.ceil(dw / s); view.h = Math.ceil(dh / s); view.land = land;
  view.top = inset('st'); view.bottom = inset('sb'); view.left = inset('sl'); view.right = inset('sr');
  if (canvas.width !== view.w || canvas.height !== view.h) { canvas.width = view.w; canvas.height = view.h; }
  canvas.style.width = `${(view.w * s) / dpr}px`;
  canvas.style.height = `${(view.h * s) / dpr}px`;
  g.imageSmoothingEnabled = false;
}

// ---- input ----
const ptr = { x: 0, y: 0, down: false, sx: 0, sy: 0, moved: false, id: -1 };
let click: { x: number; y: number } | null = null, keyClick = false;
let focus = '', useKeys = false, scrollBy = 0, fling = 0;
let seen: { id: string; r: Rect }[] = [], last: { id: string; r: Rect }[] = [];
let anyTap = false;
let backKey = false;
/** The action key is down; a press began this frame, and where. */
let keyDown = false, press: { x: number; y: number; key?: boolean } | null = null;
/** Arrow keys held down, and whether this screen walks with them instead of choosing buttons. */
const arrow = new Set<string>();
let walks = false;
const local = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * view.w, y: ((e.clientY - r.top) / r.height) * view.h }; };
canvas.addEventListener('pointerdown', (e) => {
  if (ptr.down) return;
  const p = local(e);
  Object.assign(ptr, p, { down: true, sx: p.x, sy: p.y, moved: false, id: e.pointerId });
  useKeys = false; fling = 0; press = p;
  canvas.setPointerCapture(e.pointerId);
  e.preventDefault();
});
canvas.addEventListener('pointermove', (e) => {
  if (!ptr.down || e.pointerId !== ptr.id) return;
  const p = local(e);
  if (Math.hypot(p.x - ptr.sx, p.y - ptr.sy) > 5) ptr.moved = true;
  if (ptr.moved) { scrollBy += ptr.y - p.y; fling = (ptr.y - p.y) * 0.6 + fling * 0.4; }
  ptr.x = p.x; ptr.y = p.y;
});
const up = (e: PointerEvent) => {
  if (e.pointerId !== ptr.id) return;
  if (ptr.down && e.type === 'pointerup' && !ptr.moved) { click = { x: ptr.x, y: ptr.y }; anyTap = true; }
  ptr.down = false;
};
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { scrollBy += e.deltaY / 4; e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('keydown', (e) => {
  const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (dir && walks) { arrow.add(e.key); e.preventDefault(); }
  else if (dir) {
    useKeys = true;
    const cur = last.find((b) => b.id === focus);
    if (!cur) focus = last[0]?.id ?? '';
    else {
      const cx = cur.r.x + cur.r.w / 2, cy = cur.r.y + cur.r.h / 2;
      let best = 1e9;
      for (const b of last) {
        const dx = b.r.x + b.r.w / 2 - cx, dy = b.r.y + b.r.h / 2 - cy, along = dx * dir[0] + dy * dir[1], off = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]);
        if (b !== cur && along > 1 && along + off * 2 < best) { best = along + off * 2; focus = b.id; }
      }
    }
    e.preventDefault();
  } else if (e.key === 'Enter' || e.key === ' ' || e.key === 'z') { if (!e.repeat) { keyClick = true; anyTap = true; keyDown = true; press = { x: view.w / 2, y: view.h / 2, key: true }; } e.preventDefault(); }
  else if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'x') backKey = true;
});
window.addEventListener('blur', () => arrow.clear());
window.addEventListener('keyup', (e) => { arrow.delete(e.key); if (e.key === 'Enter' || e.key === ' ' || e.key === 'z') keyDown = false; });

export function beginFrame(): void { last = seen; seen = []; muted = false; walks = false; }
export function endFrame(): void {
  click = null; keyClick = false; scrollBy = 0; anyTap = false; backKey = false; press = null;
  if (!ptr.down) fling *= 0.93;
  if (Math.abs(fling) < 0.1) fling = 0;
}
/** Where a button was last drawn. For the smoke test. */
export const where = (id: string): Rect | undefined => seen.find((b) => b.id === id)?.r ?? last.find((b) => b.id === id)?.r;
const hit = (p: { x: number; y: number }, r: Rect) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
/** While muted, buttons draw but do nothing: for the page underneath a pop-up. */
let muted = false;
export const mute = (b: boolean): void => { muted = b; };
/** A finger is resting on the screen. */
export const held = (): boolean => ptr.down && !ptr.moved;
/** For quick reactions: a press that began this very frame inside a rectangle, and whether one is being kept up. */
export const pressed = (r: Rect): boolean => press !== null && hit(press, r);
export const pressing = (): boolean => ptr.down || keyDown;
/** Where the finger rests, on a button or not. */
export const touch = (): { x: number; y: number } | null => (ptr.down ? { x: ptr.x, y: ptr.y } : null);
/** Forget the finger that is on the screen now, so that it does not press what comes next: not when it lifts, nor when it already did in this very frame. */
export function dropTouch(): void { ptr.down = false; ptr.id = -1; keyDown = false; click = null; keyClick = false; }
const onButton = (p: { x: number; y: number }): boolean => last.some((b) => hit(p, b.r));
/** For walking: where a finger came down this frame, or rests, unless it is on a button. */
export const pressAt = (): { x: number; y: number } | null => (press && !press.key && !onButton(press) ? press : null);
export const finger = (): { x: number; y: number } | null => (ptr.down && !onButton({ x: ptr.sx, y: ptr.sy }) ? { x: ptr.x, y: ptr.y } : null);
/** Which way the arrow keys point. A screen that asks takes them over; the action key then does its main thing. */
export function arrows(): [number, number] { walks = true; const on = (k: string) => +arrow.has(k); return [on('ArrowRight') - on('ArrowLeft'), on('ArrowDown') - on('ArrowUp')]; }
export function actionKey(): boolean { const k = keyClick; keyClick = false; return k; }
/** Where a tap landed that no button took. Ask last, after drawing the buttons. */
export function loose(): { x: number; y: number } | null { const c = click; if (c) { click = null; anyTap = false; } return c; }
/** Any tap this frame that no button took. */
export function tapped(): boolean { const t = anyTap; anyTap = false; return t; }
export const goBack = (): boolean => { const b = backKey; backKey = false; return b; };
/** How far a finger or wheel moved the list this frame. */
export const scrolled = (): number => { const d = scrollBy + (ptr.down ? 0 : fling); return d; };

/** An invisible button. */
export function hot(id: string, r: Rect, clip?: Rect): { hit: boolean; held: boolean; focus: boolean } {
  if (muted) return { hit: false, held: false, focus: false };
  if (!clip || (r.y + r.h > clip.y && r.y < clip.y + clip.h)) seen.push({ id, r });
  const inside = (p: { x: number; y: number }) => hit(p, r) && (!clip || hit(p, clip));
  const f = useKeys && focus === id;
  let h = false;
  if (click && inside(click)) { h = true; click = null; }
  else if (keyClick && f) { h = true; keyClick = false; }
  if (h) { anyTap = false; sfx('tick'); }
  return { hit: h, held: ptr.down && !ptr.moved && inside(ptr), focus: f };
}

// ---- drawing ----
export const INK = '#2c3450', PAPER = '#f4f4ea', DIM = '#7c8498';
export function box(r: Rect, fill: string, edge = INK, o: { hi?: string; lo?: string; round?: number } = {}): void {
  const { x, y, w, h } = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) };
  const c = (q: string, i: number, k = 1) => { g.fillStyle = q; g.fillRect(x + i + k, y + i, w - 2 * (i + k), h - 2 * i); g.fillRect(x + i, y + i + k, w - 2 * i, h - 2 * (i + k)); };
  c(edge, 0, o.round ?? 2);
  c(fill, 1, Math.max(1, (o.round ?? 2) - 1));
  if (o.hi) { g.fillStyle = o.hi; g.fillRect(x + 3, y + 1, w - 6, 1); }
  if (o.lo) { g.fillStyle = o.lo; g.fillRect(x + 2, y + h - 3, w - 4, 2); }
}
/** The cream window with a coloured frame that menus and messages sit in. */
export function panel(r: Rect, frame = '#4a90b8', fill = PAPER): void {
  box(r, frame, INK, { round: 3 });
  box({ x: r.x + 2, y: r.y + 2, w: r.w - 4, h: r.h - 4 }, fill, '#c8dce4', { round: 2 });
}
export interface Look { col?: string; ink?: string; off?: boolean; sub?: string; tiny?: boolean }
/** What a button looks like, without the tapping. */
export function face(r: Rect, label: string, o: Look = {}, b = { held: false, focus: false }): void {
  const col = o.off && !o.col ? '#a8b0b8' : o.col ?? '#3c88b4', d = b.held ? 1 : 0, q = { ...r, y: r.y + d, h: r.h - d };
  box(q, col, b.focus ? '#ffffff' : INK, { hi: 'rgba(255,255,255,0.35)', lo: d ? undefined : 'rgba(0,0,0,0.22)' });
  const mid = q.x + q.w / 2, y = q.y + q.h / 2 - (o.tiny ? 3 : 4) - (o.sub ? 4 : 0);
  text(g, label, mid, y, o.off ? 'rgba(255,255,255,0.55)' : o.ink ?? '#ffffff', { align: 'center', shadow: o.ink || o.off ? null : 'rgba(20,24,48,0.45)', font: o.tiny ? TINY : undefined });
  if (o.sub) text(g, o.sub, mid, y + 11, 'rgba(255,255,255,0.85)', { align: 'center', font: TINY });
  if (b.focus) outline(q);
}
export function button(id: string, r: Rect, label: string, o: Look & { clip?: Rect } = {}): boolean {
  const b = o.off ? { hit: false, held: false, focus: false } : hot(id, r, o.clip);
  face(r, label, o, b);
  return b.hit;
}
export function outline(r: Rect, col = '#f8e060'): void {
  g.strokeStyle = col; g.lineWidth = 1;
  g.strokeRect(Math.round(r.x) - 0.5, Math.round(r.y) - 0.5, Math.round(r.w) + 1, Math.round(r.h) + 1);
}
export function badge(t: Type, x: number, y: number, w = 38): void {
  box({ x, y, w, h: 9 }, TYPE_INFO[t].col, INK, { round: 1 });
  text(g, t, x + w / 2 + 0.5, y + 2, '#ffffff', { align: 'center', font: TINY });
}
export const STATUS: Record<Status, [string, string]> = { brn: ['BRN', '#e0602c'], frz: ['FRZ', '#58b8d8'], par: ['PAR', '#d0a010'], psn: ['PSN', '#a04cb8'], tox: ['TOX', '#782c90'], slp: ['SLP', '#7880a0'] };
export function statusBadge(st: Status, x: number, y: number): void {
  const [n, c] = STATUS[st];
  g.fillStyle = c; g.fillRect(x, y, 15, 7);
  text(g, n, x + 2, y + 1, '#ffffff', { font: TINY });
}
export function hpBar(x: number, y: number, w: number, f: number): void {
  g.fillStyle = INK; g.fillRect(x, y, w, 5);
  g.fillStyle = '#5a6478'; g.fillRect(x + 1, y + 1, w - 2, 3);
  const n = f > 0 ? Math.max(1, Math.round((w - 2) * f)) : 0, c = f > 0.5 ? ['#58d070', '#309848'] : f > 0.2 ? ['#f0c838', '#c08818'] : ['#f06048', '#b83028'];
  g.fillStyle = c[0]; g.fillRect(x + 1, y + 1, n, 2);
  g.fillStyle = c[1]; g.fillRect(x + 1, y + 3, n, 1);
}
export const label = (s: string, x: number, y: number, col = INK, o: TextOpt = {}) => text(g, s, x, y, col, o);
export const tiny = (s: string, x: number, y: number, col = DIM, o: TextOpt = {}) => text(g, s, x, y, col, { font: TINY, ...o });
export { TINY, width };
/** Draw something only inside a rectangle. */
export function clipped(r: Rect, f: () => void): void {
  g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip(); f(); g.restore();
}
/** The usual page heading with a back button. Returns true when going back. */
export function header(title: string, col = '#2c6c98', back = true): boolean {
  const h = view.top + 22;
  g.fillStyle = col; g.fillRect(0, 0, view.w, h);
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, h - 2, view.w, 1);
  g.fillStyle = INK; g.fillRect(0, h - 1, view.w, 1);
  label(title, view.w / 2, view.top + 7, '#ffffff', { align: 'center', shadow: 'rgba(20,24,48,0.5)' });
  if (!back) return false;
  return button('back', { x: view.left + 4, y: view.top + 3, w: 32, h: 16 }, 'BACK', { tiny: true, col: '#50647c' }) || goBack();
}
