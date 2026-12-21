// Fish sprites as canvases. A worker draws them so the game never stutters;
// ask for one with fish(), and until it is ready you get null (or frame 0).
import type { Sprite, View } from '../art/render.ts';

export const FRAMES = 8;
interface Slot { c: HTMLCanvasElement | null }
const bank = new Map<string, Slot>();
let worker: Worker | null = null;
let waiting = 0;
export const pendingSprites = (): number => waiting;

export interface Job { key: string; id: string; view: View; frame: number; gape: number }
function toCanvas(s: Sprite): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = s.w; c.height = s.h;
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(s.data), s.w, s.h), 0, 0);
  return c;
}
function done(key: string, s: Sprite): void { const x = bank.get(key); if (x) { x.c = toCanvas(s); waiting--; } }
const failed: Job[] = [];
async function slow(j: Job): Promise<void> { // no worker: draw here, a few per frame
  failed.push(j);
  if (failed.length > 1) return;
  const [{ renderFish }, { DEX }] = await Promise.all([import('../art/render.ts'), import('../battle/mon.ts')]);
  const step = () => {
    const x = failed.shift();
    if (x) done(x.key, renderFish(DEX[x.id].art, { view: x.view, phase: x.frame / FRAMES, gape: x.gape }));
    if (failed.length) setTimeout(step, 0);
  };
  step();
}
function send(j: Job): void {
  waiting++;
  if (!worker) {
    try {
      worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (e: MessageEvent<{ key: string; s: Sprite }>) => done(e.data.key, e.data.s);
      worker.onerror = () => { const jobs = [...bank].filter(([, v]) => !v.c).map(([k]) => parseKey(k)); worker = { postMessage: slow } as unknown as Worker; jobs.forEach(slow); };
    } catch { worker = { postMessage: slow } as unknown as Worker; }
  }
  worker.postMessage(j);
}
const keyOf = (id: string, view: View, frame: number, gape: number) => `${id}|${view}|${frame}|${gape}`;
const parseKey = (key: string): Job => { const [id, view, f, g] = key.split('|'); return { key, id, view: view as View, frame: +f, gape: +g }; };

function get(id: string, view: View, frame: number, gape = 0): HTMLCanvasElement | null {
  const key = keyOf(id, view, frame, gape), s = bank.get(key);
  if (s) return s.c;
  bank.set(key, { c: null });
  send({ key, id, view, frame, gape });
  return null;
}
/** The fish at a moment of its swim cycle (t in cycles). */
export function fish(id: string, view: View, t = 0, gape = 0): HTMLCanvasElement | null {
  if (gape) return get(id, view, 0, gape) ?? get(id, view, 0);
  const f = Math.floor((((t % 1) + 1) % 1) * FRAMES) % FRAMES;
  return get(id, view, f) ?? get(id, view, 0);
}
export const icon = (id: string): HTMLCanvasElement | null => get(id, 'icon', 0);
/** Queue everything one fish needs in battle. */
export function warm(id: string, view: 'front' | 'back'): void {
  for (let f = 0; f < FRAMES; f++) get(id, view, f);
  get(id, view, 0, 22);
  get(id, 'icon', 0);
}
/** Ready to appear: its first frame exists. */
export const ready = (id: string, view: View): boolean => !!get(id, view, 0);
/** Let go of big frames that are no longer needed, to keep memory low on phones. */
export function trim(keep: Set<string>): void {
  for (const [k, v] of bank) if (v.c && !k.includes('|icon|') && !keep.has(k.split('|')[0])) bank.delete(k);
}

const sil = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();
/** The same shape filled with one colour, for flashes, shadows and evolution. */
export function silhouette(c: HTMLCanvasElement, col: string): HTMLCanvasElement {
  let m = sil.get(c);
  if (!m) sil.set(c, (m = new Map()));
  let s = m.get(col);
  if (!s) {
    s = document.createElement('canvas');
    s.width = c.width; s.height = c.height;
    const x = s.getContext('2d')!;
    x.drawImage(c, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = col;
    x.fillRect(0, 0, s.width, s.height);
    m.set(col, s);
  }
  return s;
}
