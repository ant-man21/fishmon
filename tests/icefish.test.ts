import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cast, here, newAngler, odds, rarity, tops } from '../src/battle/fishing.ts';
import { Jig, SEATS, drawn, iceKey, newIce } from '../src/battle/icefish.ts';
import { Rng } from '../src/battle/rng.ts';
import { TACKLE } from '../src/data/tackle.ts';

/** Somebody jigs until it bites or leaves. `hand` says how far to move the rod this moment. */
function play(seed: number, hand: (j: Jig, t: number) => number): { r: string; t: number; q: number } {
  const j = new Jig(new Rng(seed)), all = here('frozen'), s = all[seed % all.length], dt = 1 / 60;
  let t = 0;
  for (; t < 60; t += dt) { if (t > 2 && !j.fish) j.meet(s, rarity(s)); j.pull(hand(j, t)); const r = j.step(dt); if (r !== 'on') return { r, t, q: j.quality }; }
  return { r: 'on', t, q: j.quality };
}
const wave = (t: number, a: number, w: number): number => (Math.sin(t * w) - Math.sin((t - 1 / 60) * w)) * a;
const seek = (j: Jig): number => (j.fish && !j.near ? Math.max(-0.012, Math.min(0.012, (j.deep - 0.08 - j.y) * 0.1)) : 0);

test('ice: dance until it comes, then hold still, and it bites', () => {
  const runs = Array.from({ length: 40 }, (_, i) => play(i, (j, t) => (j.near ? 0 : wave(t, 0.07, 9) + seek(j))));
  assert.ok(runs.filter((x) => x.r === 'bite').length >= 37, runs.map((x) => x.r).join(' '));
  assert.ok(runs.filter((x) => x.r === 'bite').every((x) => x.t < 20 && x.q > 0.4), JSON.stringify(runs));
});
test('ice: a hook that never moves, or never stops, catches next to nothing', () => {
  const still = Array.from({ length: 30 }, (_, i) => play(i, (j) => seek(j) * 0.2)), wild = Array.from({ length: 30 }, (_, i) => play(i, (j, t) => wave(t, 0.09, 12) + seek(j)));
  assert.ok(still.filter((x) => x.r === 'bite').length <= 4, still.map((x) => x.r).join(' '));
  assert.ok(wild.filter((x) => x.r === 'bite').length <= 2, wild.map((x) => x.r).join(' '));
});
test('ice: some holes are busy and some are quiet, and you are told which way to go', () => {
  for (let i = 0; i < 20; i++) {
    const ice = newIce(iceKey('frozen', 'huts', 600), new Rng(i)), best = ice.busy.indexOf(Math.max(...ice.busy));
    assert.equal(ice.holes.length, SEATS); assert.ok(ice.busy[best] > 1);
    for (let n = 0; n < SEATS; n++) { const d = drawn(ice); if (!d) break; assert.equal(d, Math.sign(best - ice.at)); ice.at += d; }
    assert.ok(ice.busy[ice.at] + 0.2 >= ice.busy[best]);
  }
  assert.notEqual(iceKey('frozen', 'huts', 0), iceKey('frozen', 'huts', 300));
});
test('ice: nothing that swims on top works under a lid', () => {
  const top = TACKLE.filter((x) => tops('frozen', x.id)).map((x) => x.id);
  assert.deepEqual(top.sort(), ['fly', 'skirt', 'topwater']);
  for (const id of top) { assert.equal(odds('frozen', id, 'day').bite, 0); assert.equal(cast('frozen', id, 'day', new Rng(1)), null); assert.equal(tops('lake', id), false); }
  assert.ok(odds('frozen', 'net', 'day').fish.length > 0, 'the free net always works'); assert.ok(newAngler().tackle.includes('net'));
});
