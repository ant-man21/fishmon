// Fish in the water are drawn by their length, and what you see is what you land.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderFish } from '../src/art/render.ts';
import { closePx, lengthPx, netPx, stepPx } from '../src/art/size.ts';
import { here, land, newAngler, rivalTeam, sized } from '../src/battle/fishing.ts';
import { DEX, NATURES, bonus, bst, makeMon, regrow, stats, type Mon } from '../src/battle/mon.ts';
import { FITS } from '../src/battle/net.ts';
import { Rng } from '../src/battle/rng.ts';
import { FISH } from '../src/data/dex.ts';
import { SPOTS, SPOT_BY } from '../src/data/tackle.ts';

test('a longer fish is never drawn smaller, whatever kind it is', () => {
  let was = 0;
  for (let m = 0.01; m < 14; m *= 1.04) { const px = stepPx(lengthPx(m)); assert.ok(px >= was, `${m.toFixed(2)} m: ${px} after ${was}`); was = px; }
  for (const px of [closePx, netPx]) { was = 0; for (let m = 0.01; m < 14; m *= 1.04) { const q = stepPx(px(m)); assert.ok(q >= was && q >= 14 && (px === netPx || (q >= stepPx(lengthPx(m)) && q < 146)), `${m.toFixed(2)} m: ${q}`); was = q; } }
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
const sum = (l: readonly number[]): number => l.reduce((a, b) => a + b, 0);
test('a big one is stronger than a small one of its kind, for good, but not absurdly so', () => {
  const at = (id: string, k: number, seed = 1): Mon => sized(makeMon(id, 40), k, new Rng(seed));
  for (const f of FISH) for (let seed = 0; seed < 5; seed++) {
    const l = [0.3, 0.55, 0.77, 0.95].map((k) => bonus(at(f.id, k, seed)) / bst(f));
    assert.ok(l[0] < l[1] && l[1] < l[2] && l[2] < l[3], `${f.id} ${l}`);
    assert.ok(Math.abs(l[1]) < 0.02 && l[2] > 0.05 && l[2] < 0.11 && l[3] < 0.18 && l[0] > -0.13, `${f.id} ${l}`);
    assert.ok(stats(at(f.id, 0.24, seed)).every((v) => v > 0), f.id);
  }
  const bass = (k: number) => sum(stats(at('largemouth-bass', k)));
  assert.ok(bass(0.77) > bass(0.55) * 1.05, 'ten pounds is worth something');
  assert.ok(bonus(at('largemouth-bass', 0.77)) + bst(DEX['largemouth-bass']) <= bst(DEX['northern-pike']), 'but does not make it another fish');
});
test('fish caught before size counted get their due once, and lose nothing', () => {
  const s = DEX['largemouth-bass'], old = (k: number, iv: number): Mon => ({ ...makeMon(s.id, 20), iv: Array(6).fill(iv), m: +(s.m * k).toPrecision(2) });
  const big = old(0.9, 12), was = [...big.iv]; regrow(big); assert.ok(bonus(big) > 40 && big.iv.every((v, i) => v > was[i]));
  const once = [...big.iv]; regrow(big); assert.deepEqual(big.iv, once);
  const lucky = old(0.3, 31); regrow(lucky); assert.deepEqual(lucky.iv, Array(6).fill(31));
  for (let seed = 0; seed < 40; seed++) { const c = land(s, SPOT_BY.lake, new Rng(seed), 0.5), iv = [...c.iv]; regrow(c); assert.deepEqual(c.iv, iv, 'a new catch is left alone'); }
});
test('the ace of every rival is a giant of its kind, and grows', () => {
  for (const s of SPOTS) {
    const a = newAngler(), one = rivalTeam(a, s.id).team, ace = one.at(-1)!, f = DEX[ace.sp];
    assert.ok(ace.m! > f.m * 0.8 && ace.m! < f.m && ace.kg! < f.kg && bonus(ace) > bst(f) * 0.07 && ace.hp === stats(ace)[0], s.id);
    assert.ok(one.slice(0, -1).every((m) => !m.m)); assert.ok(NATURES[ace.nat]);
    a.beat[s.id] = 4; assert.ok(rivalTeam(a, s.id).team.at(-1)!.m! > ace.m!, s.id);
  }
});
