import { mailbox } from './moving.ts';
import { unlock } from './audio.ts';
import { beginFrame, canvas, endFrame, fit, view, where } from './gfx/ui.ts';
import { busy, frame, go, scene } from './scenes/app.ts';
import { TitleScene } from './scenes/title.ts';
import { watchForUpdates } from './update.ts';

fit();
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', () => setTimeout(fit, 250));
for (const e of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(e, unlock, true);
go(new TitleScene());

/** For the smoke test: which screen is up, where a button or a place on the canvas is, and a way to hurry things along. */
const spot = (x: number, y: number): [number, number] => { const c = canvas.getBoundingClientRect(); return [c.left + (x * c.width) / view.w, c.top + (y * c.height) / view.h]; };
const at = (id: string): [number, number] | null => { const r = where(id); return r ? spot(r.x + r.w / 2, r.y + r.h / 2) : null; };
const test = { scene, busy, go, at, spot, mailbox, rate: 1, errors: 0 };
(window as unknown as { fishmon: typeof test }).fishmon = test;
window.addEventListener('error', () => { test.errors++; });

let last = performance.now(), n = 0;
function loop(now: number): void {
  requestAnimationFrame(loop);
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)) /* the first frame can be dated before the page was ready */;
  last = now;
  if (++n % 40 === 0) fit(); // iPhone settles the notch and home bar sizes a moment after opening, without telling anyone
  beginFrame();
  frame(dt * test.rate);
  endFrame();
}
requestAnimationFrame(loop);

watchForUpdates(() => !!scene()?.menu && !busy());
if ('serviceWorker' in navigator && !import.meta.env.DEV) navigator.serviceWorker.register('./sw.js').catch(() => { /* works without it */ });
