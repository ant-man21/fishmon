import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEX, NATURES, extraMoves, learnset } from '../src/battle/mon.ts';
import { beatPinchy, pinchyTeam } from '../src/battle/pinchy.ts';
import { newAngler, setMode } from '../src/battle/fishing.ts';
import { ITEMS } from '../src/data/items.ts';
import { PLACES } from '../src/data/places.ts';
import { PINCHY } from '../src/data/pinchy.ts';
import { STYLES } from '../src/data/styles.ts';

test('Pinchy brings the six fish the owner asked for, all at level 100, with moves they can really learn', () => {
  const l = pinchyTeam(); assert.deepEqual(l.map((m) => m.sp), ['largemouth-bass', 'bluegill', 'channel-catfish', 'mahi-mahi', 'taimen', 'oarfish']);
  for (const m of l) {
    const s = DEX[m.sp], can = new Set([...learnset(s).map(([, id]) => id), ...extraMoves(s)]);
    assert.equal(m.lv, 100); assert.ok(NATURES[m.nat], m.sp); assert.ok(s.abil.includes(m.abil), m.sp); assert.ok(m.item && ITEMS[m.item], m.sp); assert.ok(m.m! > s.m * 0.9, m.sp);
    assert.equal(new Set(m.moves.map((v) => v.id)).size, 4); for (const v of m.moves) assert.ok(can.has(v.id), `${m.sp} ${v.id}`);
  }
  assert.deepEqual(pinchyTeam(), l); assert.ok(STYLES[PINCHY.style]); assert.ok(PLACES[PINCHY.spot].some((q) => q.look === PINCHY.arena)); assert.match(PINCHY.code, /^[A-Z]{3,12}$/);
});
test('the first win pays well, later ones a little, and open water changes nothing', () => {
  const a = newAngler(), had = a.coins!; assert.deepEqual(beatPinchy(a), { first: true, coins: PINCHY.coins }); assert.deepEqual(beatPinchy(a), { first: false, coins: PINCHY.again }); assert.equal(a.coins, had + PINCHY.coins + PINCHY.again);
  setMode(a, 'open'); assert.equal(beatPinchy(a).coins, 0); assert.equal(a.pinchy, 2);
});
