import assert from 'node:assert/strict';
import test from 'node:test';
import { friend } from '../src/battle/bag.ts';
import { land, newAngler, sizeText, units, weightText, type Angler, type Caught } from '../src/battle/fishing.ts';
import { DEX } from '../src/battle/mon.ts';
import { ANY, SORTS, TROPHY, against, find, kept, kinds, losing, lossText, mark, merit, own, rivalsOf, share, sortAll, tally, unsorted, waters } from '../src/battle/pond.ts';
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

test('of each kind the biggest and the highest level stay. Keepers, friends and the team are never spares', () => {
  const small = one('largemouth-bass', 0.4, 5), strong = one('largemouth-bass', 0.5, 30), big = one('largemouth-bass', 0.7, 8), star = { ...one('largemouth-bass', 0.45, 6), keep: true }, giant = one('largemouth-bass', TROPHY + 0.05, 7), lone = one('creek-chub', 0.3), mine = one('creek-chub', 0.2);
  const a = home([mine], [small, strong, big, star, lone]), all = own(a), of = (c: Caught) => own(a).find((o) => o.c === c)!, spares = () => own(a).filter((o) => o.spare).map((o) => o.c);
  assert.deepEqual(spares(), [small]); assert.ok(of(big).stays === 'big' && of(strong).stays === 'top' && of(star).kept && !of(mine).spare && of(lone).stays === 'both'); assert.equal(tally(all, ANY, 'keep'), 1);
  a.safe = { big: true, top: false }; assert.deepEqual(spares(), [small, strong]); a.safe = { big: false, top: true }; assert.deepEqual(spares(), [small, big]);
  a.safe = { big: false, top: false }; assert.deepEqual(spares().filter((c) => c.sp === small.sp), [small, big], 'then the best fighter stays'); assert.equal(of(strong).stays, 'best');
  // one that is both leaves the others as spares, wherever it is; the last one always stays
  const a1 = one('white-bass', 0.7, 20), a2 = one('white-bass', 0.4, 20), a3 = one('white-bass', 0.5, 9); assert.ok(merit({ ...a1, iv: Array(6).fill(20), nat: a2.nat }) > merit({ ...a2, iv: Array(6).fill(9) }));
  assert.deepEqual(own(home([], [a2, a1, a3])).map((o) => o.spare), [true, false, true]); assert.deepEqual(own(home([a1], [a2, a3])).map((o) => o.spare), [false, true, true]); assert.deepEqual(own(home([a3], [a1])).map((o) => o.stays), ['', 'both']);
  assert.deepEqual(own(home([], [{ ...a1, sell: true }, a2])).map((o) => o.stays), ['', 'only'], 'with the other one tagged for the shop this is the last one');
  // a trophy is safe until you say otherwise
  assert.ok(kept(giant) && !kept({ ...giant, keep: false }));
  const pal = FISH.find(friend)!, two = own(home([], [one(pal.id, 0.7, 20), one(pal.id, 0.4, 5)]));
  assert.ok(two.every((o) => !o.spare && !o.coins));
});

test('nothing of value goes without a warning', () => {
  const small = one('white-bass', 0.4, 5), strong = one('white-bass', 0.5, 30), big = one('white-bass', 0.7, 8), gill = one('bluegill', 0.5, 9), chub = one('creek-chub', 0.3), a = home([chub], [small, strong, big, gill]), why = (...l: Caught[]) => losing(a, l).map((q) => [q.c, q.why]);
  assert.deepEqual(why(small), []); assert.deepEqual(why(big), [[big, 'big']]); assert.deepEqual(why(strong), [[strong, 'top']]); assert.deepEqual(why(small, big, strong), [[big, 'only']]); assert.deepEqual(why(big, gill), [[gill, 'only'], [big, 'big']]);
  assert.equal(lossText(losing(a, [gill, big])), 'your only Bluegill'); assert.equal(lossText(losing(a, [gill, big, strong, small])), 'the last ones of 2 kinds'); assert.equal(lossText(losing(a, [strong])), 'your highest level White Bass'); assert.equal(lossText([]), '');
  a.safe = { big: false, top: false }; assert.deepEqual(why(big, strong), []); assert.deepEqual(why(gill), [[gill, 'only']], 'the only one always counts');
  assert.deepEqual(against(a, one('white-bass', 0.6, 40)), { n: 3, big: false, top: true }); assert.equal(against(a, one('walleye', 0.6)).n, 0);
});

test('the rest is sorted in one go, and nothing that matters is tagged', () => {
  const l = Array.from({ length: 60 }, (_, i) => ({ ...one(FISH[(i * 7) % 11].id, 0.2 + rng.next() * 0.5, 3 + ((i * 5) % 17)), on: i * 100 })), a = home([], l), n = sortAll(unsorted(own(a)));
  assert.equal(l.filter((c) => c.sell).length, n); assert.ok(n > 30 && losing(a, l.filter((c) => c.sell)).length === 0); assert.equal(unsorted(own(a)).length, 0); assert.ok(!l.some((c) => c.keep));
  // a better one arrives: the old one is a spare now, and asks again
  const old = own(a).find((o) => o.stays === 'both') ?? own(a).find((o) => o.stays === 'big')!, next = { ...one(old.c.sp, TROPHY - 0.01, 60), on: 9999 }; a.tank.push(next);
  assert.ok(unsorted(own(a)).some((o) => o.c === old.c) && unsorted(own(a))[0].c === next);
});

test('sorting the catch: newest first, and what you decide stays decided', () => {
  const at = (c: Caught, day: number): Caught => ({ ...c, on: day * 1440 }), old = at(one('bluegill', 0.5), 1), mid = at(one('common-carp', 0.5), 3), late = at(one('white-bass', 0.5), 5), giant = at(one('largemouth-bass', TROPHY + 0.05), 6), pal = at(one(FISH.find(friend)!.id, 0.6), 7), a = home([at(one('walleye', 0.5), 8)], [mid, old, giant, late, pal]);
  const left = () => unsorted(own(a)).map((o) => o.c), of = (c: Caught) => own(a).find((o) => o.c === c)!;
  assert.deepEqual(left(), [late, mid, old], 'no trophies, friends or fish in the team');
  mark(late, 'sell'); mark(mid, 'keep'); assert.deepEqual(left(), [old]);
  assert.ok(of(late).spare && of(late).only && !of(late).kept, 'even the only one of its kind, if you say so'); assert.ok(of(mid).kept && !of(mid).spare);
  mark(giant, 'sell'); assert.ok(of(giant).spare && !of(giant).kept, 'a trophy too'); mark(giant, 'keep'); assert.ok(of(giant).kept && !giant.sell);
  mark(late, ''); assert.ok(!of(late).spare && !of(late).kept); assert.deepEqual(left(), [late, old]);
  assert.equal(rivalsOf(own(a), of(old)).length, 0); const twin = one('bluegill', 0.6, 30); a.team.push(twin); assert.deepEqual(rivalsOf(own(a), of(old)).map((o) => o.c), [twin]); assert.ok(of(old).spare); a.team.push(one('bluegill', 0.7, 3)); assert.deepEqual(rivalsOf(own(a), of(old)).map((o) => o.c), [a.team[2], twin]);
  assert.deepEqual(JSON.parse(JSON.stringify(a.tank)).map((c: Caught) => kept(c)), a.tank.map(kept), 'and it survives the save');
});

test('weights in pounds or kilograms', () => {
  assert.equal(weightText(6.8), '6.8 KG'); assert.equal(sizeText(0.45), '45 CM');
  units.lb = true;
  try {
    assert.equal(weightText(6.8), '15 LB'); assert.equal(weightText(0.2), '7.1 OZ'); assert.equal(weightText(2000), '4,410 LB');
    assert.equal(sizeText(0.45), '18 IN'); assert.equal(sizeText(0.05), '2 IN'); assert.equal(sizeText(1.88), '6 FT 2 IN'); assert.equal(sizeText(12), '39 FT');
  } finally { units.lb = false; }
});
