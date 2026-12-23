import assert from 'node:assert/strict';
import test from 'node:test';
import { friend } from '../src/battle/bag.ts';
import { land, newAngler, sizeText, units, weightText, type Angler, type Caught } from '../src/battle/fishing.ts';
import { DEX } from '../src/battle/mon.ts';
import { ANY, SORTS, TROPHY, find, kept, kinds, own, share, tally, waters } from '../src/battle/pond.ts';
import { Rng } from '../src/battle/rng.ts';
import { FISH } from '../src/data/dex.ts';
import { KIN, kinOf } from '../src/data/kin.ts';
import { SPOT_BY } from '../src/data/tackle.ts';

const rng = new Rng(5);
/** One of a size: a share of the record length. */
const one = (id: string, k: number, lv = 10, at = 'pond'): Caught => { const s = DEX[id]; return { ...land(s, SPOT_BY[at], rng), m: s.m * k, kg: s.kg * k ** 3, lv }; };
const home = (team: Caught[], tank: Caught[]): Angler => ({ ...newAngler(), team, tank });
const names = (l: { c: Caught }[]): string[] => l.map((o) => o.c.sp);

test('every fish has a family, and none lands in the reef by accident', () => {
  for (const f of FISH) assert.ok(KIN.some((k) => k.id === kinOf(f)), f.id);
  for (const f of FISH.filter((q) => kinOf(q) === 'reef')) assert.ok(f.water === 'REEF' || f.water === 'COAST', `${f.id} (${f.water}) needs a family in data/kin.ts`);
  assert.equal(new Set(KIN.map((k) => k.id)).size, KIN.length);
  for (const [id, k] of [['largemouth-bass', 'bass'], ['bluegill', 'sunfish'], ['taimen', 'trout'], ['spotted-seatrout', 'perch'], ['green-moray', 'eel'], ['giant-manta', 'ray'], ['oarfish', 'deep'], ['guppy', 'small']]) assert.equal(kinOf(DEX[id]), k, id);
});

test('the fattest bass is found, whoever has it', () => {
  const big = one('largemouth-bass', 0.75), a = home([one('bluegill', 0.7), big], [one('largemouth-bass', 0.5), one('smallmouth-bass', 0.6, 10, 'creek'), one('common-carp', 0.7), one('largemouth-bass', 0.6, 10, 'lake')]), all = own(a);
  const bass = find(all, { ...ANY, kin: 'bass' });
  assert.equal(bass[0].c, big); assert.ok(bass[0].team && bass[0].big); assert.equal(bass.length, 4);
  for (let i = 1; i < bass.length; i++) assert.ok(bass[i].c.kg <= bass[i - 1].c.kg);
  assert.deepEqual(find(all, { ...ANY, kin: 'bass', down: true }).map((o) => o.c), bass.map((o) => o.c).reverse());
  assert.deepEqual(names(find(all, { ...ANY, at: 'creek' })), ['smallmouth-bass']);
  assert.deepEqual(find(all, { ...ANY, kin: 'largemouth-bass', at: 'lake' }).map((o) => o.c), [a.tank[3]]);
  assert.deepEqual(kinds(all, ANY).map((c) => [c.id, c.n]), [['bass', 4], ['sunfish', 1], ['carp', 1]]);
  assert.deepEqual(kinds(all, ANY)[0].of!.map((c) => [c.id, c.n]), [['largemouth-bass', 3], ['smallmouth-bass', 1]]);
  assert.deepEqual(waters(all, { ...ANY, kin: 'bass' }).map((c) => [c.id, c.n]), [['pond', 2], ['creek', 1], ['lake', 1]]);
});

test('every order works both ways and loses nobody', () => {
  const a = home([], Array.from({ length: 40 }, (_, i) => ({ ...one(FISH[(i * 7) % 90].id, 0.3 + rng.next() * 0.6, 3 + (i % 9)), on: i % 3 ? i * 50 : undefined }))), all = own(a);
  for (const s of SORTS) for (const down of [false, true]) { const l = find(all, { ...ANY, sort: s.id, down }); assert.equal(new Set(l).size, 40, s.id); }
  const lv = find(all, { ...ANY, sort: 'lv' }); assert.ok(lv[0].c.lv === 11 && lv[39].c.lv === 3);
  const best = find(all, { ...ANY, sort: 'share' }); assert.ok(share(best[0].c) >= share(best[1].c));
  assert.equal(find(all, { ...ANY, sort: 'new' })[0].c, a.tank[38]);
});

test('spares are never the biggest, the strongest, a keeper, a friend or on the team', () => {
  const small = one('largemouth-bass', 0.4, 5), strong = one('largemouth-bass', 0.5, 30), big = one('largemouth-bass', 0.7, 8), star = { ...one('largemouth-bass', 0.45, 6), keep: true }, giant = one('largemouth-bass', TROPHY + 0.05, 7), lone = one('creek-chub', 0.3), mine = one('creek-chub', 0.2);
  const all = own(home([mine], [small, strong, big, star, lone])), of = (c: Caught) => all.find((o) => o.c === c)!;
  assert.deepEqual(all.filter((o) => o.spare).map((o) => o.c), [small]);
  assert.ok(of(big).big && of(strong).strong && of(star).kept && !of(mine).spare);
  assert.equal(tally(all, ANY, 'spare'), 1); assert.equal(tally(all, ANY, 'keep'), 1);
  // a trophy is safe until you say otherwise
  assert.ok(kept(giant) && !kept({ ...giant, keep: false }));
  const pal = FISH.find(friend)!, two = own(home([], [one(pal.id, 0.7, 20), one(pal.id, 0.4, 5)]));
  assert.ok(two.every((o) => !o.spare && !o.coins));
});

test('weights in pounds or kilograms', () => {
  assert.equal(weightText(6.8), '6.8 KG'); assert.equal(sizeText(0.45), '45 CM');
  units.lb = true;
  try {
    assert.equal(weightText(6.8), '15 LB'); assert.equal(weightText(0.2), '7.1 OZ'); assert.equal(weightText(2000), '4,410 LB');
    assert.equal(sizeText(0.45), '18 IN'); assert.equal(sizeText(0.05), '2 IN'); assert.equal(sizeText(1.88), '6 FT 2 IN'); assert.equal(sizeText(12), '39 FT');
  } finally { units.lb = false; }
});
