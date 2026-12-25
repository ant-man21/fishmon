import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cast, here, castOnly, newAngler, odds, rarity, throughIce, waysOf } from '../src/battle/fishing.ts';
import { Jig } from '../src/battle/icefish.ts';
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
test('ice: what has to be cast is no use at a hole, and is taken off when you get there', () => {
  const no = TACKLE.filter((x) => castOnly('frozen', x.id)).map((x) => x.id);
  assert.deepEqual(no.sort(), ['alabama', 'crank', 'fly', 'jerk', 'skirt', 'spinner', 'topwater']);
  for (const id of no) { assert.equal(odds('frozen', id, 'day').bite, 0); assert.equal(cast('frozen', id, 'day', new Rng(1)), null); assert.equal(castOnly('lake', id), false); }
  assert.ok(odds('frozen', 'net', 'day').fish.length > 0, 'the free net always works'); assert.ok(newAngler().tackle.includes('net'));
  for (const s of here('frozen')) assert.ok(waysOf(s).bait.some((b) => !castOnly('frozen', b)), `${s.name} can be caught through the ice`);
  const a = { ...newAngler(), spot: 'frozen', bait: 'fly', stock: { fly: 2, jig: 1 }, tackle: ['fly', 'jig', 'net'] };
  assert.match(throughIce(a), /cannot cast a Fly.*Jig is on/); assert.equal(a.bait, 'jig'); assert.equal(throughIce(a), '');
  const none = { ...a, bait: 'fly', stock: { fly: 2, jig: 0 } }; throughIce(none); assert.equal(none.bait, 'net');
  const lake = { ...a, spot: 'lake', bait: 'fly' }; assert.equal(throughIce(lake), ''); assert.equal(lake.bait, 'fly');
});
