import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

const box = new Map<string, string>(); let room = Infinity;
Object.assign(globalThis, { localStorage: { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { if ([...box].reduce((n, [q, t]) => n + (q === k ? 0 : t.length), v.length) > room) throw new Error('full'); box.set(k, v); }, removeItem: (k: string) => void box.delete(k) } });
const { begun, loadAngler, peek, recordCatch, records, saveAngler, slotNow, useSlot, SLOTS } = await import('../src/save.ts');
const { fetchCode, mailbox, moveIn, roomFor, sendCode, settleIn, unwrap, wrapUp } = await import('../src/moving.ts');
const { makeMon } = await import('../src/battle/mon.ts');
const { newAngler } = await import('../src/battle/fishing.ts');

/** The mailbox, with the rules from docs/CODES.md. */
const pages = new Map<string, any>(); let online = true, open = true;
globalThis.fetch = (async (u: string, o: { method?: string; body?: string } = {}) => {
  if (!online) throw new TypeError('offline'); const code = decodeURIComponent(String(u)).split('/').at(-1)!, say = (status: number, b: unknown = {}) => new Response(JSON.stringify(b), { status });
  assert.match(String(u), /\/projects\/test\/databases\/\(default\)\/documents\/saves\/[A-Z]+$/);
  if (!open) return say(403); if (o.method !== 'PATCH') return pages.has(code) ? say(200, pages.get(code)) : say(404);
  const d = JSON.parse(o.body!), was = pages.get(code); if (!/^[A-Z]{3,12}$/.test(code) || (was && was.fields.key.stringValue !== d.fields.key.stringValue)) return say(403); pages.set(code, d); return say(200, d);
}) as typeof fetch;
mailbox.project = 'test';

const fill = (n: number, fish: string, day: number): void => { useSlot(n); recordCatch(fish, 0.3, 0.4); saveAngler({ ...newAngler(), clock: day * 1440, coins: day, beat: { pond: 1 }, team: [{ ...makeMon(fish, 9), m: 0.3, kg: 0.4, at: 'pond' }], tank: [{ ...makeMon('guppy', 3), m: 0.03, kg: 0.001, at: 'pond' }] }); };
const phone = (): Map<string, string> => new Map(box), swap = (p: Map<string, string>): void => { box.clear(); for (const [k, v] of p) box.set(k, v); useSlot(1); };
beforeEach(() => { box.clear(); pages.clear(); online = open = true; room = Infinity; useSlot(1); });

test('a save goes from one phone to another under a word, whole', async () => {
  fill(2, 'walleye', 40); const old = wrapUp(2), a = JSON.stringify(loadAngler()); assert.equal(await sendCode('JIMMY', 2), 'sent'); assert.equal(wrapUp(2), old); // the old phone keeps it
  swap(new Map()); assert.ok(SLOTS.every((n) => !begun(n))); const l = await fetchCode('JIMMY'); assert.ok(typeof l === 'object');
  assert.deepEqual([l.p.day, l.p.caught, l.p.fish, l.p.coins, l.p.team], [41, 1, 2, 40, ['walleye']]); assert.ok(settleIn('JIMMY', l));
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
test('a word belongs to whoever took it first, and goes along to the new phone', async () => {
  fill(1, 'walleye', 40); await sendCode('JIMMY', 1); const jimmy = phone(); const p = pages.get('JIMMY');
  swap(new Map()); fill(1, 'guppy', 1); assert.equal(await sendCode('JIMMY', 1), 'taken'); assert.equal(pages.get('JIMMY'), p); assert.equal(await sendCode('JIMMYS', 1), 'sent');
  swap(jimmy); fill(1, 'bluegill', 41); assert.equal(await sendCode('JIMMY', 1), 'sent'); // played on, and uploaded again
  swap(new Map()); const l = await fetchCode('JIMMY'); assert.ok(typeof l === 'object' && l.p.day === 42 && settleIn('JIMMY', l)); assert.equal(await sendCode('JIMMY', 1), 'sent');
});
test('a wrong word, no connection and a broken page change nothing', async () => {
  fill(1, 'walleye', 40); const was = phone(); assert.equal(await fetchCode('JIMY'), 'none');
  online = false; assert.equal(await fetchCode('JIMMY'), 'offline'); assert.equal(await sendCode('JIMMY', 1), 'offline'); online = true;
  open = false; assert.equal(await fetchCode('JIMMY'), 'shut'); assert.equal(await sendCode('JIMMY', 1), 'shut'); open = true;
  for (const t of ['', '{}', '[1]', 'hello', '{"game":"fishmon","v":1,"save":{}}', wrapUp(1).slice(0, -9), wrapUp(1).replace('"team":[', '"team":[3,'), wrapUp(1).replace('"clock":', '"clock":"x","cluck":')]) { assert.equal(unwrap(t), null, t.slice(0, 40)); pages.set('BAD', { fields: { save: { stringValue: t }, key: { stringValue: 'x' } } }); assert.equal(await fetchCode('BAD'), 'none'); }
  assert.deepEqual(phone(), was);
});
