// Fish in the water are drawn by their length, and what you see is what you land.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderFish } from '../src/art/render.ts';
import { lengthPx, stepPx } from '../src/art/size.ts';
import { here, land } from '../src/battle/fishing.ts';
import { DEX } from '../src/battle/mon.ts';
import { FITS } from '../src/battle/net.ts';
import { Rng } from '../src/battle/rng.ts';
import { SPOTS, SPOT_BY } from '../src/data/tackle.ts';

test('a longer fish is never drawn smaller, whatever kind it is', () => {
  let was = 0;
  for (let m = 0.01; m < 14; m *= 1.04) { const px = stepPx(lengthPx(m)); assert.ok(px >= was, `${m.toFixed(2)} m: ${px} after ${was}`); was = px; }
  const wide = (id: string, m: number): number => { const px = stepPx(lengthPx(m)), s = renderFish(DEX[id].art, { view: 'icon', px, w: px + 8, h: px + 8 }); let a = s.w, b = 0; for (let i = 0; i < s.w * s.h; i++) if (s.data[i * 4 + 3]) { a = Math.min(a, i % s.w); b = Math.max(b, i % s.w); } return b - a; };
  assert.ok(wide('guppy', 0.04) < wide('bluegill', 0.2) && wide('bluegill', 0.2) < wide('largemouth-bass', 0.5) && wide('largemouth-bass', 0.5) < wide('northern-pike', 1));
});
test('the same luck gives the same length, and a net only holds small ones', () => {
  for (const s of SPOTS) for (const f of here(s.id)) {
    const rng = new Rng(f.no), luck = rng.next();
    assert.equal(land(f, s, rng, 0, 1, luck).m, land(f, s, rng, 0, 1, luck).m);
    assert.ok(land(f, s, rng, 0, 1, luck).m <= land(f, s, rng, 1, 1, luck).m, `${f.id}: a lure worked well never brings a shorter one`);
    assert.ok(land(f, s, rng, 1, 1, 0.99, FITS).m <= FITS * 1.05, f.id);
  }
  assert.ok(land(DEX['great-white'], SPOT_BY.blue, new Rng(1)).m > 1);
});
