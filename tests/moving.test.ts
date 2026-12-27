import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

const box = new Map<string, string>(); let room = Infinity;
Object.assign(globalThis, { localStorage: { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { if ([...box].reduce((n, [q, t]) => n + (q === k ? 0 : t.length), v.length) > room) throw new Error('full'); box.set(k, v); }, removeItem: (k: string) => void box.delete(k) } });
const { begun, loadAngler, peek, recordCatch, records, saveAngler, slotNow, useSlot, SLOTS } = await import('../src/save.ts');
const { fetchCode, moveIn, roomFor, unwrap, wrapUp } = await import('../src/moving.ts');
const { makeMon } = await import('../src/battle/mon.ts');
const { newAngler } = await import('../src/battle/fishing.ts');

/** The game's site, with what is under each code word. */
const site = new Map<string, string>(); let online = true, works = true;
globalThis.fetch = (async (u: string) => {
  if (!online) throw new TypeError('offline'); const m = /^\.\/codes\/([a-z]+)\.txt\?v=\d+$/.exec(String(u)); assert.ok(m, String(u));
  return works ? site.has(m[1]) ? new Response(site.get(m[1])) : new Response('no', { status: 404 }) : new Response('', { status: 503 });
}) as typeof fetch;

const fill = (n: number, fish: string, day: number): void => { useSlot(n); recordCatch(fish, 0.3, 0.4); saveAngler({ ...newAngler(), clock: day * 1440, coins: day, beat: { pond: 1 }, team: [{ ...makeMon(fish, 9), m: 0.3, kg: 0.4, at: 'pond' }], tank: [{ ...makeMon('guppy', 3), m: 0.03, kg: 0.001, at: 'pond' }] }); };
const phone = (): Map<string, string> => new Map(box);
beforeEach(() => { box.clear(); site.clear(); online = works = true; room = Infinity; useSlot(1); });

test('a save goes from one phone to another under a code word, whole', async () => {
  fill(2, 'walleye', 40); const old = wrapUp(2), a = JSON.stringify(loadAngler()); site.set('jimmy', old); assert.equal(wrapUp(2), old); // the old phone keeps it
  box.clear(); useSlot(1); assert.ok(SLOTS.every((n) => !begun(n))); const p = await fetchCode('JIMMY'); assert.ok(typeof p === 'object');
  assert.deepEqual([p.day, p.caught, p.fish, p.coins, p.team], [41, 1, 2, 40, ['walleye']]); assert.ok(moveIn(p));
  assert.equal(slotNow(), 1); assert.equal(wrapUp(1), old); assert.equal(JSON.stringify(loadAngler()), a); assert.ok(records.walleye.caught); assert.equal(peek(1).caught, 1);
});
test('what is in save 1 moves over, and nothing is lost when there is no room', () => {
  fill(1, 'walleye', 40); const come = unwrap(wrapUp(1))!; box.clear(); useSlot(1);
  fill(1, 'bluegill', 2); const was = wrapUp(1); assert.equal(roomFor(), 2); assert.ok(moveIn(come)); assert.equal(wrapUp(2), was); assert.deepEqual(Object.keys(records), ['walleye']);
  fill(3, 'goldfish', 5); useSlot(1); const all = phone(); assert.equal(roomFor(), 0); assert.ok(!moveIn(come)); assert.deepEqual(phone(), all); // all three are in use
  box.clear(); useSlot(1); fill(1, 'bluegill', 2); const full = phone(); room = [...box.values()].join('').length + 200; assert.ok(!moveIn(come)); assert.deepEqual(phone(), full); assert.deepEqual(Object.keys(records), ['bluegill']); // the phone is full
});
test('somebody who only battled so far, or not since the first version, can move too', () => {
  recordCatch('walleye', 0.3, 0.4); assert.equal(unwrap(wrapUp(1))?.caught, 1); box.clear(); useSlot(1);
  box.set('fishmon.angler.v1', JSON.stringify({ clock: 3000, spot: 'pond', bait: 'worm', tackle: ['worm'], beat: {}, team: [makeMon('walleye', 9)], tank: [] })); // no coins, no bag, no rod
  const p = unwrap(wrapUp(1))!; assert.deepEqual([p.day, p.fish, p.coins], [3, 1, 0]); box.clear(); assert.ok(moveIn(p)); assert.equal(loadAngler().team.length, 1);
});
test('a wrong word, no connection and a broken page change nothing', async () => {
  fill(1, 'walleye', 40); const was = phone(); assert.equal(await fetchCode('JIMY'), 'none');
  online = false; assert.equal(await fetchCode('JIMMY'), 'offline'); online = true; works = false; assert.equal(await fetchCode('JIMMY'), 'offline'); works = true;
  for (const t of ['', '{}', '[1]', 'hello', '{"game":"fishmon","v":1,"save":{}}', wrapUp(1).slice(0, -9), wrapUp(1).replace('"team":[', '"team":[3,'), wrapUp(1).replace('"clock":', '"clock":"x","cluck":')]) { assert.equal(unwrap(t), null, t.slice(0, 40)); site.set('bad', t); assert.equal(await fetchCode('BAD'), 'none'); }
  assert.deepEqual(phone(), was);
});
