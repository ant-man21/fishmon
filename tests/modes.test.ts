import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stake, unknown, winRival, duels } from '../src/battle/anglers.ts';
import { chum, goods, later, wanted } from '../src/battle/bag.ts';
import { advice, cast, count, eaten, free, has, here, isOpen, lost, lvAt, newAngler, odds, rarity, reached, rigged, rivalTeam, rodOf, setMode, shutBy, waysOf, wins, type Angler } from '../src/battle/fishing.ts';
import { BY_HEART, awake, facts, heard, jot, known, mastered, noted, tally, told } from '../src/battle/log.ts';
import { DEX } from '../src/battle/mon.ts';
import { FISH } from '../src/data/dex.ts';
import { Rng } from '../src/battle/rng.ts';
import { PLACES } from '../src/data/places.ts';
import { RODS, SPOTS, TACKLE, TACKLE_BY } from '../src/data/tackle.ts';

const fresh = (o: Partial<Angler> = {}): Angler => ({ ...newAngler(), ...o });
/** What an app that was closed and opened again would find. */
const again = (a: Angler): Angler => JSON.parse(JSON.stringify(a));

test('open water opens everything and uses nothing up, and none of it is left when you go back', () => {
  const a = fresh({ spot: 'creek', bait: 'cricket', stock: { worm: 3, cricket: 2 }, beat: { pond: 1 }, coins: 7 }), was = again(a);
  setMode(a, 'open');
  for (const s of SPOTS) assert.ok(isOpen(a, s.id) && !shutBy(a, s.id).length, s.id);
  for (const t of TACKLE) assert.ok(has(a, t.id) && count(a, t.id) === Infinity, t.id);
  assert.equal(rodOf(a), RODS.length); assert.equal(later(a).length, 0); assert.ok(goods(a).length > goods(was).length && wanted(a));
  a.spot = 'deep'; a.bait = 'glow'; a.hook = 'circle'; a.wire = true;
  assert.equal(lost(a), ''); a.bait = 'worm'; assert.equal(eaten(a), ''); assert.ok(chum(a));
  assert.deepEqual(again(a).stock, was.stock, 'the bag is as it was'); assert.deepEqual([a.rod, a.tackle, a.beat], [was.rod, was.tackle, was.beat]);
  const b = again(a); b.bait = 'glow'; setMode(b, 'guided');
  assert.deepEqual([b.spot, b.bait, rodOf(b), isOpen(b, 'deep'), isOpen(b, 'creek'), count(b, 'glow'), free(b)], ['creek', 'cricket', 1, false, true, 0, false]);
});
test('a rival beaten ahead of the way counts in open water only; one you had reached counts for good', () => {
  const a = fresh({ mode: 'open' }), lv = SPOTS.map((s) => lvAt(a, s.id));
  assert.deepEqual(winRival(a, 'deep').next, []); assert.equal(wins(a, 'deep'), 1); assert.equal(a.beat.deep, undefined);
  assert.ok(rivalTeam(a, 'deep').team.at(-1)!.m! > 0 && rivalTeam(a, 'deep').level > 0);
  winRival(a, 'pond'); assert.equal(a.beat.pond, 1); assert.deepEqual(SPOTS.map((s) => lvAt(a, s.id)), lv);
  assert.ok(reached(a, 'creek') && !reached(a, 'lake') && isOpen(a, 'lake'));
  setMode(a, 'guided'); assert.deepEqual([wins(a, 'deep'), wins(a, 'pond'), isOpen(a, 'creek'), isOpen(a, 'deep')], [0, 1, true, false]);
});
test('going to open water with no bait left, or a spot that is shut, still leaves you able to fish', () => {
  const a = fresh({ mode: 'open', spot: 'ice', bait: 'glow', stock: {} }); setMode(a, 'discovery');
  assert.ok(isOpen(a, a.spot) && count(a, a.bait) > 0, `${a.spot} ${a.bait}`);
});
test('the logbook: a fish is unknown, then met, then caught, then known by heart', () => {
  const a = fresh({ mode: 'discovery' }), id = 'bluegill', r = (caught: number) => ({ used: 0, beat: 0, caught });
  assert.equal(known(a, id), 0); assert.equal(known(a, id, { beat: 1 }), 1); assert.ok(!heard(a, id, { beat: 1 }));
  jot(a, id, { bait: 'worm', time: 'day', spot: 'pond', place: 'dock' }); jot(a, id, { bait: 'worm', time: 'dusk', spot: 'pond', place: 'pads' });
  assert.equal(known(a, id, r(2)), 2); const f = facts(a, id, r(2));
  assert.deepEqual([f.bait, f.time.length, f.at.map((q) => q.place.id).sort(), f.whole], [[['worm', 2]], 2, ['dock', 'pads'], false]);
  assert.deepEqual([noted(a, 'pond', 'worm', { [id]: r(2) }), noted(a, 'pond', 'cricket', { [id]: r(2) }), awake(a, 'pond', 'day', { [id]: r(2) })], [[id], [], [id]]);
  assert.equal(known(a, id, r(BY_HEART)), 3); assert.deepEqual(noted(a, 'pond', waysOf(DEX[id]).bait[1], { [id]: r(BY_HEART) }), [id]);
  a.mode = 'guided'; assert.equal(known(a, 'great-white'), 3);
});
test('what people tell you is true, and something you could do yourself', () => {
  for (const s of SPOTS) for (const f of here(s.id)) {
    const a = fresh({ mode: 'discovery' }); told(a, f.id, 'Marla', s.id); const { tip, bait, at } = facts(a, f.id), w = waysOf(f);
    assert.ok(tip && w.bait.includes(tip.bait) && (!tip.time || w.time.includes(tip.time)) && PLACES[s.id].some((p) => p.id === tip.place), f.id);
    assert.ok(bait[0][1] === 0 && at[0].place.id === tip.place && known(a, f.id) === 1 && heard(a, f.id));
    if (w.bait.some((b) => a.tackle.includes(b))) assert.ok(a.tackle.includes(tip.bait), `${f.id}: ${tip.bait}`);
  }
});
test('in discovery anglers tell you about fish you know nothing of, until there are none left', () => {
  const a = fresh({ mode: 'discovery', team: [] }), book = new Set<string>(), all = here('pond').filter((f) => !f.legend);
  for (let i = 0; i < 60 && book.size < all.length; i++) { a.clock += 1440; const n = i % 3, k = stake(a, 'pond', n, (id) => book.has(id)); if (all.some((f) => !book.has(f.id))) assert.ok(!book.has(k.tip), k.tip); book.add(k.tip); }
  assert.equal(all.filter((f) => !book.has(f.id)).length, 0); assert.equal(unknown('pond', (id) => book.has(id)), undefined);
  assert.equal(rarity(DEX[unknown('pond', () => false)!]), Math.max(...all.map(rarity))); assert.equal(duels(a, 'pond').length, 3);
});
test('discovery: rare fish bite more often, worms still work, and nobody says what to do', () => {
  const rng = new Rng(4), n = (mode: 'guided' | 'discovery') => { let big = 0, any = 0; const a = fresh({ mode, spot: 'lake', bait: 'crank', rod: 3, stock: { crank: 9 } }); for (let i = 0; i < 6000; i++) { const s = cast('lake', 'crank', 'dawn', rng, rigged(a)); if (s) { any++; if (rarity(s) > 2) big++; } } return big / any; };
  assert.ok(n('discovery') > n('guided') * 1.15, `${n('discovery')} ${n('guided')}`);
  for (const s of ['pond', 'creek', 'lake', 'trout', 'river']) assert.ok(odds(s, 'worm', 'day', { wild: true }).bite > 0.45, s);
  for (const s of SPOTS) for (const t of TACKLE) for (const clock of [360, 720, 1140, 60]) { const say = advice(fresh({ mode: 'discovery', spot: s.id, bait: t.id, clock, stock: { [t.id]: 1, worm: 5 } })).replaceAll(t.name, ''); for (const o of TACKLE) if (o.id !== t.id) assert.ok(!new RegExp(`\\b${o.name}\\b`).test(say), say); assert.ok(!/Try the|wait for/.test(say), say); }
});
test('a lure tells you how it is worked once a fish has taken it', () => {
  const a = fresh({ mode: 'discovery', log: {} }); assert.ok(!mastered(a, 'jerk'));
  jot(a, 'largemouth-bass', { bait: 'jerk', time: 'dawn', spot: 'pond', place: 'pads' }); assert.ok(mastered(a, 'jerk') && !mastered(a, 'crank'));
  assert.ok(mastered(fresh(), 'crank') && TACKLE_BY.crank.action);
  assert.ok(mastered(fresh({ mode: 'discovery', log: { 'largemouth-bass': { old: true } } }), waysOf(DEX['largemouth-bass']).bait.find((b) => TACKLE_BY[b].kind === 'LURE')!));
});

test('the Fishdex counts what you caught and what is missing, everywhere and at each water', () => {
  const r: Record<string, { used?: number; beat?: number; caught?: number }> = { bluegill: { caught: 2 }, 'great-white': { caught: 1 }, walleye: { beat: 3, used: 1 } }; // met in a battle is not caught
  assert.ok(Object.keys(r).every((id) => DEX[id]));
  const ids = (l: { id: string }[]): string[] => l.map((f) => f.id), all = tally('', r);
  assert.deepEqual(ids(all.got).sort(), ['bluegill', 'great-white']); assert.equal(all.left.length, FISH.length - 2); assert.ok(ids(all.left).includes('walleye'));
  for (const at of ['', 'FRESH', 'SALT', ...SPOTS.map((s) => s.id)]) { const t = tally(at, r); assert.deepEqual([...ids(t.got), ...ids(t.left)].sort(), ids(t.all).sort(), at); assert.ok(t.all.length, at); }
  assert.deepEqual(ids(tally('pond', r).got), ['bluegill']); assert.ok(!ids(tally('SALT', r).all).includes('bluegill'));
  const seen = new Set(SPOTS.flatMap((s) => ids(tally(s.id, {}).left))); assert.equal(seen.size, FISH.length); // whatever is missing can be found at some water
  const full = Object.fromEntries(FISH.map((f) => [f.id, { caught: 1 }])); assert.equal(tally('', full).left.length, 0);
});
