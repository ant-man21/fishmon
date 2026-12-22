// Contact sheet of every fish, for judging the art:
//   npm run sheet                  all of them -> sheets/all.png
//   npm run sheet -- koi oscar     just these, larger -> sheets/some.png
import { mkdirSync } from 'node:fs';
import { FISH } from '../src/data/dex.ts';
import { renderFish } from '../src/art/render.ts';
import { Canvas } from './png.ts';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const list = args.length ? FISH.filter((f) => args.some((a) => f.id === a || (/^\d+-\d+$/.test(a) && f.no >= +a.split('-')[0] && f.no <= +a.split('-')[1]))) : FISH;
const k = args.length ? 3 : 2, cw = (120 + 136 + 32) * k + 8, ch = 106 * k, cols = args.length ? 2 : 3;
const c = new Canvas(cw * cols, ch * Math.ceil(list.length / cols), [146, 188, 200]);
let ms = 0;
list.forEach((f, i) => {
  const x = (i % cols) * cw, y = Math.floor(i / cols) * ch, t = performance.now();
  c.blit(renderFish(f.art, { view: 'front' }), x, y + 6 * k, k);
  c.blit(renderFish(f.art, { view: 'back' }), x + 120 * k, y, k);
  c.blit(renderFish(f.art, { view: 'icon' }), x + 256 * k, y + 4 * k, k);
  ms += performance.now() - t;
});
mkdirSync('sheets', { recursive: true });
const out = args.length ? 'sheets/some.png' : 'sheets/all.png';
c.save(out);
console.log(`${list.length} fish -> ${out} (${c.w}x${c.h}), ${(ms / list.length).toFixed(0)} ms each`);
