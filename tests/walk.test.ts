import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SPOT_BY } from '../src/data/tackle.ts';
import { COLS, LANDING, ROWS, START, STEP, tile, wet, type Walk, PEOPLE, FINDS } from '../src/data/world.ts';
import { arrive, free, meets, route, shore } from '../src/battle/walk.ts';

/** Walks a route tile by tile and says where it ends. */
function follow(from: { x: number; y: number }, x: number, y: number): [number, number] {
  const at: [number, number] = [from.x, from.y];
  for (const d of route(from, x, y)) { at[0] += STEP[d][0]; at[1] += STEP[d][1]; assert.ok(free(...at), `through something solid at ${at}, on the way to ${x},${y}`); }
  return at;
}
test('the map is drawn right: rows of the same length, whole trees and a whole house', () => {
  for (const [y, r] of ROWS.entries()) { assert.equal(r.length, COLS, `row ${y}`); assert.match(r, /^[.T#~"*+bFDBHcSolr]+$/, `row ${y}`); }
  for (let y = 0; y < ROWS.length; y++) for (let x = 0; x < COLS; x++) if (tile(x, y) === 'T') for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) assert.equal(tile((x & ~1) + i, (y & ~1) + j), 'T', `half a tree at ${x},${y}`);
  assert.equal(ROWS.join('').split('H').length - 1, 30);
});
test('you can walk from the start to every fishing spot, over the bridge and back', () => {
  assert.ok(free(START.x, START.y));
  for (const [id, l] of Object.entries(LANDING)) { assert.ok(SPOT_BY[id]); assert.ok(free(l.x, l.y)); assert.deepEqual(follow(START, l.x, l.y), [l.x, l.y]); assert.equal(shore(l)?.spot, id); }
  assert.deepEqual(follow(START, 38, 30), [38, 30]);
  assert.deepEqual(follow({ x: 38, y: 30 }, START.x, START.y), [START.x, START.y]);
});
test('a tap anywhere leads to dry ground, and a tap on the water to its shore', () => {
  for (let y = 0; y < ROWS.length; y++) for (let x = 0; x < COLS; x++) {
    const [ex, ey] = follow(START, x, y);
    if (free(x, y) && y > 5 && y < 38 && x > 4 && x < 39) assert.deepEqual([ex, ey], [x, y], `cannot get to ${x},${y}`);
    if (wet(x, y) && y > 5 && y < 38) assert.ok(shore({ x: ex, y: ey, dir: 'down' }), `no shore for ${x},${y}`);
  }
});
test('coming back from fishing you stand where you left, or at the water you came from', () => {
  const at: Walk = { x: 12, y: 25, dir: 'down' };
  assert.deepEqual(arrive(at, 'pond'), at);
  assert.deepEqual(arrive(at, 'creek'), LANDING.creek);
  assert.deepEqual(arrive(undefined), START);
  assert.deepEqual(arrive({ x: 16, y: 25, dir: 'up' }), START, 'a place that is now water is let go');
  assert.deepEqual(arrive({ x: 178.5, y: 430, dir: 'up' }), START, 'and so is one off the map');
});

test('the anglers on the map stand by their water, and you can walk up to each; bait lies where you can step', () => {
  for (const [spot, l] of Object.entries(PEOPLE)) l.forEach((p, n) => {
    assert.ok(!free(p.x, p.y), 'nobody walks through them'); const s = shore(p); assert.ok(s?.spot === spot && s.dir === p.dir, `${spot} ${n} looks at the water`);
    const [x, y] = follow(START, p.x, p.y); assert.equal(Math.abs(x - p.x) + Math.abs(y - p.y), 1, `${spot} ${n}: ${x},${y}`);
    const dir = x < p.x ? 'right' : x > p.x ? 'left' : y < p.y ? 'down' : 'up'; assert.deepEqual(meets({ x, y, dir }), { spot, n });
  });
  for (const [id, l] of Object.entries(FINDS)) for (const [x, y] of l) { assert.deepEqual(follow(START, x, y), [x, y], `${id} at ${x},${y}`); if (id === 'cricket') assert.equal(tile(x, y), '"'); }
});
