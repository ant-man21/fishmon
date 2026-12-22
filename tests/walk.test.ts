import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SPOT_BY } from '../src/data/tackle.ts';
import { LANDING, MAP, START, THINGS, depth, type Walk } from '../src/data/world.ts';
import { arrive, free, route, shore } from '../src/battle/walk.ts';

/** Walks a route in small steps and says where it ends. */
function follow(from: { x: number; y: number }, x: number, y: number): [number, number] {
  let at: [number, number] = [from.x, from.y];
  for (const p of route(from, x, y)) { const n = Math.ceil(Math.hypot(p[0] - at[0], p[1] - at[1])); for (let i = 1; i <= n; i++) { const q: [number, number] = [at[0] + ((p[0] - at[0]) * i) / n, at[1] + ((p[1] - at[1]) * i) / n]; assert.ok(free(...q) || i < 3, `through something solid at ${q.map(Math.round)}, on the way to ${x},${y}`); } at = p; }
  return at;
}
test('you can walk from the start to every fishing spot, over the bridge and back', () => {
  for (const [id, l] of Object.entries(LANDING)) { assert.ok(SPOT_BY[id]); assert.ok(free(l.x, l.y)); assert.deepEqual(follow(START, l.x, l.y), [l.x, l.y]); assert.equal(shore(l)?.spot, id); }
  const east = follow(START, 720, 420); assert.ok(Math.hypot(east[0] - 720, east[1] - 420) < 12, `${east}`);
  assert.ok(Math.hypot(...follow({ x: east[0], y: east[1] }, START.x, START.y).map((v, i) => v - [START.x, START.y][i]) as [number, number]) < 1);
});
test('a tap anywhere leads to dry ground, and a tap on the water to its shore', () => {
  for (let y = 40; y < MAP.h; y += 61) for (let x = 20; x < MAP.w; x += 53) {
    const [ex, ey] = follow(START, x, y); assert.ok(free(ex, ey), `${x},${y}`);
    if (depth(x, y) > 12) assert.ok(shore({ x: ex, y: ey, dir: 'down' }), `no shore for ${x},${y}`);
  }
});
test('nothing is planted in the way: trees stand on land and off the paths, and no one starts inside one', () => {
  for (const t of THINGS) if (['oak', 'pine', 'birch', 'barn', 'tent', 'cow'].includes(t.kind)) assert.ok(depth(t.x, t.y) < -8, `${t.kind} at ${t.x},${t.y}`);
  assert.ok(free(START.x, START.y));
});
test('coming back from fishing you stand where you left, or at the water you came from', () => {
  const at: Walk = { x: 178, y: 430, dir: 'right' };
  assert.deepEqual(arrive(at, 'pond'), at);
  assert.deepEqual(arrive(at, 'creek'), LANDING.creek);
  assert.deepEqual(arrive(undefined), START);
  assert.deepEqual(arrive({ x: 250, y: 430, dir: 'up' }), START, 'a place that is now water is let go');
});
