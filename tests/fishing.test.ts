import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FISH } from '../src/data/dex.ts';
import { COVER, PLACES } from '../src/data/places.ts';
import { FIRST_BAG, FIRST_COINS, FIRST_TACKLE, GOODS, RODS, SPOTS, SPOT_BY, TACKLE, TACKLE_BY, TIMES, shelfOf } from '../src/data/tackle.ts';
import { START_COINS, add, asBait, buy, buyRod, chum, friend, gathered, goods, Hunt, later, nextRod, pack, price, toGather, wanted } from '../src/battle/bag.ts';
import { PER_DAY, collect, duels, stake, waiting, winRival } from '../src/battle/anglers.ts';
import { Drag, Gunk, Snag } from '../src/battle/foul.ts';
import { Dip, QUIET } from '../src/battle/net.ts';
import { Fight, advice, bestBait, cast, chummed, clockText, count, eaten, foughtOn, fouls, here, hookOf, hooksFor, instead, isOpen, keen, land, lost, needs, newAngler, odds, owned, power, rarity, rigged, risk, rivalTeam, rodOf, school, sizeOf, stays, timeAt, twice, usable, waitFor, waysOf, beatRival, before, climateAt, lvAt, order, shutBy, type Angler } from '../src/battle/fishing.ts';
import { Work } from '../src/battle/lure.ts';
import { DEX, bst, maxHp } from '../src/battle/mon.ts';
import { Rng } from '../src/battle/rng.ts';

test('every fish can be caught: real spots, tackle and times, and a tip', () => {
  for (const f of FISH) {
    const w = waysOf(f);
    assert.ok(w.at.length && w.at.every((s) => SPOT_BY[s]), `${f.id}: spots ${w.at}`);
    assert.ok(w.bait.length && w.bait.every((t) => TACKLE_BY[t]), `${f.id}: baits ${w.bait}`);
    assert.ok(w.time.length && w.time.every((t) => TIMES.includes(t)), `${f.id}: times ${w.time}`);
    assert.ok(f.hook.where.length > 5 && f.hook.where.length <= 110, `${f.id}: where is ${f.hook.where.length} long`);
    assert.ok(f.hook.tip.length > 20 && f.hook.tip.length <= 110, `${f.id}: tip is ${f.hook.tip.length} long`);
  }
});
test('playing through the spots in order, no fish and no spot is ever a dead end', () => {
  const a = newAngler(), got = new Set<string>();
  pack(a);
  for (const s of SPOTS) {
    assert.ok(isOpen(a, s.id), s.id);
    a.spot = s.id; for (const g of goods(a)) add(a, g.id, 9); // been to the shop
    for (const t of TIMES) {
      const best = PLACES[s.id].map((p) => { a.place = { [s.id]: p.id }; const k = odds(s.id, bestBait(a, t), t, { place: p.id }).bite; assert.ok(k > 0.25, `${s.id}, ${p.name} at ${t}: ${k.toFixed(2)}`); return k; });
      assert.ok(Math.max(...best) > 0.55, `${s.id} at ${t}: ${best.map((k) => k.toFixed(2))}`);
    }
    for (const f of here(s.id)) if (waysOf(f).bait.some((b) => a.tackle.includes(b))) got.add(f.id);
    assert.ok(winRival(a, s.id).coins >= 50);
  }
  for (const s of SPOTS) for (const f of here(s.id)) if (waysOf(f).bait.some((b) => a.tackle.includes(b))) got.add(f.id);
  assert.deepEqual(FISH.filter((f) => !got.has(f.id)).map((f) => f.id), []);
  assert.deepEqual(a.tackle, TACKLE.map((t) => t.id), 'all tackle is won');
  assert.ok(FIRST_TACKLE.every((t) => TACKLE_BY[t]));
});
test('only fish that want the bait bite, and the right time brings more of them', () => {
  const rng = new Rng(3), n = { dawn: 0, night: 0 };
  for (let i = 0; i < 600; i++) for (const t of ['dawn', 'night'] as const) { const s = cast('trout', 'fly', t, rng); if (s) { n[t]++; assert.ok(waysOf(s).bait.includes('fly') && waysOf(s).at.includes('trout')); } }
  assert.ok(n.dawn > n.night * 1.2, `${n.dawn} at dawn, ${n.night} at night`);
  assert.equal(cast('trout', 'crab', 'day', rng), null);
  assert.match(advice({ ...newAngler(), spot: 'trout', bait: 'corn' }), /Corn|nibble/);
});
test('the clock goes round and resting always moves forward', () => {
  assert.deepEqual([4 * 60, 5 * 60, 12 * 60, 18 * 60, 23 * 60, 1440 + 6 * 60].map(timeAt), ['night', 'dawn', 'day', 'dusk', 'night', 'dawn']);
  assert.equal(clockText(1440 + 6 * 60 + 5), '06:05');
  for (let c = 0; c < 3000; c += 30) for (const t of TIMES) { const d = waitFor(c, t); assert.ok(d > c && d <= c + 1440 && timeAt(d) === t); }
});
test('a catch is never bigger than the record, and its level fits the spot', () => {
  const rng = new Rng(9);
  for (const s of SPOTS) for (const f of here(s.id)) for (let i = 0; i < 20; i++) {
    const c = land(f, s, rng);
    assert.ok(c.m > 0 && c.m <= f.m && c.kg > 0 && c.kg <= f.kg, `${f.id}: ${c.m} m, ${c.kg} kg`);
    assert.ok(Math.abs(c.lv - s.lv) <= 4 && c.moves.length >= 2 && c.hp === maxHp(c), `${f.id} Lv${c.lv}`);
  }
});
test('playing a fish well lands it; only pulling or only waiting loses it', () => {
  const play = (p: number, seed: number, hold: (f: Fight) => boolean) => { const f = new Fight(p, new Rng(seed)); for (let i = 0; i < 60 * 90; i++) { const r = f.step(1 / 60, hold(f)); if (r !== 'on') return r; } return 'on'; };
  for (const p of [0, 0.3, 0.6, 1]) for (let seed = 0; seed < 60; seed++) {
    assert.equal(play(p, seed, (f) => !f.running && f.tension < 0.7), 'in', `power ${p}, seed ${seed}`);
    assert.equal(play(p, seed, () => false), 'slack');
    if (p > 0.25) assert.equal(play(p, seed, () => true), 'snap');
  }
  assert.ok(power(DEX['great-white'], { m: 5 }) > 0.8 && power(DEX.guppy, { m: 0.03 }) < 0.2);
});
test('a fish hooked on top fights in short bursts, one hooked deep is heavy and dives once more at the end', () => {
  const on = { topwater: 'top', fly: 'top', skirt: 'top', jerk: 'mid', crank: 'mid', worm: 'mid', jig: 'deep', plastic: 'deep', glow: 'deep' };
  for (const [bait, how] of Object.entries(on)) assert.equal(foughtOn(bait), how, bait);
  const play = (how: 'top' | 'mid' | 'deep', p: number, seed: number) => { // lets go a quarter of a second late
    const f = new Fight(p, new Rng(seed), 0.8, { on: how }), saw: boolean[] = []; let runs = 0, last = 1, was = false, t = 0;
    for (; t < 60 * 90; t++) { saw.push(f.running); const r = f.step(1 / 60, !saw[Math.max(0, t - 15)] && f.tension < 0.7); if (f.running && !was) { runs++; last = f.line; } was = f.running; if (r !== 'on') return { r, runs, last, t: t / 60 }; }
    return { r: 'on', runs, last, t: t / 60 };
  };
  const mean = (how: 'top' | 'mid' | 'deep', p: number, k: 'runs' | 't') => { let n = 0; for (let seed = 0; seed < 80; seed++) { const x = play(how, p, seed); assert.equal(x.r, 'in', `${how} ${p} ${seed}`); if (how === 'deep') assert.ok(x.last < 0.3, 'the last dive'); n += x[k]; } return n / 80; };
  for (const p of [0.2, 0.6]) {
    assert.ok(mean('top', p, 'runs') > mean('mid', p, 'runs') * 1.3);
    for (const how of ['top', 'deep'] as const) { const q = mean(how, p, 't') / mean('mid', p, 't'); assert.ok(q > 0.85 && q < 1.6, `${how} ${p}: ${q.toFixed(2)} times as long`); }
  }
});
test('rivals bring their own teams and come back stronger', () => {
  const a = newAngler();
  let last = 0;
  for (const s of SPOTS) {
    const r = rivalTeam(a, s.id), ids = r.team.map((m) => m.sp), mean = r.team.reduce((n, m) => n + bst(DEX[m.sp]), 0) / ids.length;
    assert.deepEqual(ids, s.team.split(' '));
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(r.team.at(-1)!.lv > r.team[0].lv, 'the ace has the highest level');
    assert.ok(mean > last - 45, `${s.id}: ${mean.toFixed(0)} after ${last.toFixed(0)}`); last = mean;
  }
  a.team = [{ ...land(DEX.bluegill, SPOTS[0], new Rng(1)), lv: 20 }];
  a.beat.pond = 1;
  assert.ok(rivalTeam(a, 'pond').team[0].lv >= 20);
});

/** Works a lure until something bites or it is back at the rod. `play` says what the hand does: [holding, just tapped]. */
function work(id: string, fish: number, seed: number, play: (w: Work, t: number, last: number) => [boolean, boolean]): { end: string; w: Work } {
  const w = new Work(TACKLE_BY[id].action!, fish, new Rng(seed));
  let last = -9;
  for (let i = 1; i < 60 * 40; i++) { const t = i / 60, [hold, tap] = play(w, t, t - last); if (tap) last = t; const end = w.step(1 / 60, hold, tap); if (end !== 'on') return { end, w }; }
  return { end: 'never', w };
}
const well = (w: Work, _t: number, since: number): [boolean, boolean] => { const d = w.cue.do, tap = d === 'tap' && since > 0.25; return [d === 'hold' || tap, tap]; };
const LURES = TACKLE.filter((t) => t.action);
test('bait just waits, and every lure says how it is worked', () => {
  assert.ok(TACKLE.every((t) => !!t.action === (t.kind === 'LURE')));
  assert.ok(FIRST_TACKLE.some((t) => TACKLE_BY[t].action), 'there is a lure to learn on from the start');
  for (const { id, action: a } of LURES) assert.ok(a!.how.length > 10 && a!.how.length <= 60 && a!.lo < a!.hi && a!.hi < 1, id);
});
test('a lure worked the right way brings a strike, before it is back at the rod', () => {
  for (const { id } of LURES) for (const fish of [1, 2, 3, 4]) for (let seed = 1; seed < 40; seed++) {
    const { end, w } = work(id, fish, seed, well);
    assert.ok(end === 'bite' && w.quality > 0.9 && w.out > 0, `${id}, rarity ${fish}, seed ${seed}: ${end} ${w.quality.toFixed(2)}`);
  }
});
test('the wrong way brings nothing: jerkbaits want pops with pauses, swimbaits a straight retrieve', () => {
  const idle = (): [boolean, boolean] => [false, false], hold = (_: Work, t: number): [boolean, boolean] => [true, t < 0.02], mash = (_: Work, _t: number, since: number): [boolean, boolean] => [since < 0.08, since > 0.18], pops = (_: Work, _t: number, since: number): [boolean, boolean] => { const tap = since > 1.2; return [tap, tap]; };
  for (const { id } of LURES) for (const [name, play] of Object.entries({ idle, hold, mash })) { const { end, w } = work(id, 1, 5, play); assert.equal(end, 'in', `${id}: ${name}`); assert.ok(name === 'idle' || w.advice, `${id}: no advice after ${name}`); }
  for (const id of ['swim', 'spinner', 'crank', 'jerk', 'fluke']) assert.equal(work(id, 1, 5, pops).end, 'in', `${id}: single pops`);
  assert.equal(work('topwater', 1, 5, pops).end, 'bite', 'single pops are right for a frog');
});
test('a lively lure passes more fish, and draws bigger ones', () => {
  const looks = (play: typeof well): number => { let n = 0; work('jerk', 0, 1, (w, t, s) => { if (w.look()) n++; return play(w, t, s); }); return n; };
  assert.equal(looks(well), 2);
  assert.equal(looks((_, __, since) => [since < 0.08, since > 0.18]), 0);
  const mean = (skill: number): number => { const rng = new Rng(4); let n = 0; for (let i = 0; i < 400; i++) n += land(DEX['largemouth-bass'], SPOTS[0], rng, skill).m; return n / 400; };
  assert.ok(mean(1) > mean(0) * 1.08, `${mean(1)} against ${mean(0)}`);
});
test('a bigger lure gets fewer bites from better and bigger fish; a small one the other way round', () => {
  const good = (o: ReturnType<typeof odds>) => o.fish.reduce((n, [f, p]) => n + bst(f) * p, 0);
  let fewer = 0, n = 0;
  for (const s of SPOTS) for (const p of PLACES[s.id]) for (const { id } of LURES) for (const t of TIMES) {
    const [a, b, c] = ([0, 1, 2] as const).map((z) => odds(s.id, id, t, { size: z, place: p.id }));
    if (!b.fish.length) continue;
    n++; if (a.bite >= b.bite) fewer++;
    assert.ok(c.bite < b.bite, `${s.id} ${p.id} ${id} ${t}: large ${c.bite.toFixed(2)}, medium ${b.bite.toFixed(2)}`);
    // far out at sea every fish is a giant, so there the size of the lure hardly matters
    assert.ok(good(a) <= good(b) + 4 && (!c.fish.length || good(c) >= good(b) - 4), `${s.id} ${p.id} ${id} ${t}: ${[a, b, c].map((o) => good(o).toFixed(0))}`);
  }
  assert.ok(fewer / n > 0.8, `a small lure gets more bites at ${fewer} of ${n}`);
  const mean = (z: 0 | 1 | 2): number => { const rng = new Rng(4); let m = 0; for (let i = 0; i < 400; i++) m += land(DEX['largemouth-bass'], SPOTS[0], rng, 0.8, z).m; return m / 400; };
  assert.ok(mean(2) > mean(1) * 1.08 && mean(1) > mean(0) * 1.08, `${[0, 1, 2].map((z) => mean(z as 0 | 1 | 2).toFixed(2))}`);
  assert.equal(sizeOf({ ...newAngler(), bait: 'worm', size: 2 }), 1, 'bait has no size');
  assert.match(advice({ ...newAngler(), spot: 'kelp', bait: 'fly', size: 2 }), /./);
});
test('an update hands over tackle from spots already won', () => {
  assert.deepEqual(owned({ ...newAngler(), tackle: ['worm', 'gone'], beat: { pond: 1 } }).sort(), [...new Set([...FIRST_TACKLE, ...SPOTS[0].gift])].sort());
});

test('every place is worth a visit: its own look, its own fish, and nobody without a home', () => {
  const looks = Object.values(PLACES).flat().map((p) => p.look);
  assert.equal(new Set(looks).size, looks.length, 'no two places look the same');
  for (const s of SPOTS) {
    const places = PLACES[s.id], all = here(s.id), at = places.map((p) => all.filter((f) => stays(f, p) >= 0.6).map((f) => f.id));
    assert.ok(places.length >= 3 && places.length <= 4 && places.every((p) => COVER[p.cover] && p.name.length <= 16 && p.about.length <= 52), s.id);
    for (const f of all) assert.ok(at.some((l) => l.includes(f.id)), `${f.id} has no place at ${s.id}`);
    at.forEach((l, i) => assert.ok(l.length >= 2, `${places[i].name}: ${l}`));
    for (const p of places) for (const id of (p.who ?? '').split(' ').filter(Boolean)) assert.ok(all.some((f) => f.id === id), `${id} at ${p.name}`);
  }
  assert.ok(FISH.every((f) => waysOf(f).cover.length && waysOf(f).cover.every((c) => c in COVER)));
  const share = (place: string) => odds('pond', 'minnow', 'dawn', { place }).fish.find(([f]) => f.id === 'largemouth-bass')?.[1] ?? 0;
  assert.ok(share('pads') > share('dam'), `bass like the pads: ${share('pads').toFixed(2)}, ${share('dam').toFixed(2)}`);
});
const bag = (o: Partial<Angler> = {}): Angler => { const a = { ...newAngler(), ...o }; pack(a); return a; };
test('hooks matter: a weedless one gets through cover, wire stops teeth, a circle hook holds on', () => {
  const rate = (o: Partial<Angler>): number => { const a = bag({ tackle: TACKLE.map((t) => t.id), ...o }), rng = new Rng(7); let n = 0; for (let i = 0; i < 2000; i++) if (fouls(a, rng)) n++; return n / 2000; };
  const pads = { spot: 'pond', place: { pond: 'pads' } };
  assert.equal(rate({ spot: 'pond', bait: 'worm' }), 0, 'nothing to catch on in open water');
  assert.ok(rate({ ...pads, bait: 'worm' }) > 0.25 && rate({ ...pads, bait: 'worm', hook: 'weedless' }) < 0.1);
  assert.ok(rate({ ...pads, bait: 'crank', hook: 'weedless' }) > 0.25, 'no weedless hook on a crankbait');
  assert.ok(rate({ ...pads, bait: 'topwater' }) < 0.1, 'a frog has its own guard'); assert.equal(rate({ ...pads, bait: 'net' }), 0);
  assert.equal(hookOf(bag({ bait: 'spinner', hook: 'circle' })), 'plain'); assert.equal(hookOf(bag({ bait: 'worm', hook: 'circle' })), 'circle');
  assert.equal(hookOf(bag({ bait: 'worm', hook: 'weedless', stock: {} })), 'plain', 'none left');
  const day = odds('lake', 'minnow', 'dawn').bite; assert.ok(odds('lake', 'minnow', 'dawn', { wire: true }).bite < day * 0.9);
  const play = (o: { teeth?: boolean; circle?: boolean }, hold: (f: Fight) => boolean, secs = 60): Record<string, number> => { const n: Record<string, number> = {}; for (let seed = 0; seed < 200; seed++) { const f = new Fight(0.6, new Rng(seed), 1, o); let r = 'on'; for (let i = 0; i < 60 * secs && r === 'on'; i++) r = f.step(1 / 60, hold(f)); n[r] = (n[r] ?? 0) + 1; } return n; };
  const good = (f: Fight) => !f.running && f.tension < 0.7;
  assert.ok(play({ teeth: true }, good).cut > 40 && !play({}, good).cut);
  assert.equal(play({ circle: true }, () => false, 4).on, 200); assert.ok(play({}, () => false, 4).slack === 200);
  const a = bag({ bait: 'worm', hook: 'weedless', wire: true }); add(a, 'wire', 2); const n = [count(a, 'weedless'), count(a, 'wire')]; assert.match(lost(a), /weedless.*wire/); assert.deepEqual([count(a, 'weedless'), count(a, 'wire')], n.map((x) => x - 1));
});
test('weeds come off by hand and a snag comes loose, or breaks', () => {
  for (let seed = 0; seed < 50; seed++) {
    const n = 1 + (seed % 5), q = new Gunk(new Rng(seed), n); let taps = 0; assert.equal(q.on, n); while (!q.clean) { const s = q.strands.find((x) => x.left)!; assert.ok(q.tap(s.x, s.y)); taps++; } assert.ok(taps === n + 1 && !q.on && !q.tap(0, 0));
    const run = (good: boolean): string => { const s = new Snag(new Rng(seed)); for (let i = 0; i < 60 * 30; i++) { s.step(1 / 60); if (good ? s.k > s.lo + 0.03 && s.k < s.hi - 0.03 : s.k < s.lo - 0.03 || s.k > s.hi + 0.03) { const r = s.tap(); if (r !== 'on') return r; } } return 'never'; };
    assert.equal(run(true), 'free'); assert.equal(run(false), 'broke');
  }
});
test('weeds: a lure worked well mostly stays clear of them, one left to sink does not; they put fish off', () => {
  const pads = { spot: 'trout', place: { trout: 'meadow' }, bait: 'spinner' }, p = risk(bag(pads)).p;
  const casts = (good: boolean, chance = p): number => { // share of casts that pick any up
    let n = 0;
    for (let seed = 0; seed < 400; seed++) {
      const w = new Work(TACKLE_BY.spinner.action!, 0, new Rng(seed)), d = new Drag(chance, new Rng(seed + 5000)); let got = false, on = false, t = 0;
      for (let e = 'on'; e === 'on'; t += 1 / 30) { const want: boolean = good ? w.cue.do === 'hold' : t % 3 < 1.2; e = w.step(1 / 30, want, want && !on); on = want; if (d.step(1 / 30, w.low)) got = true; }
      if (got) n++;
    }
    return n / 400;
  };
  const good = casts(true), bad = casts(false); assert.ok(good > 0.1 && good < 0.27, `worked well: ${good}`); assert.ok(bad > good * 2, `left to sink: ${bad}`); assert.ok(casts(true, COVER.weeds.guarded) < 0.06);
  const o = { place: 'meadow' }, clean = odds('trout', 'spinner', 'dawn', o).bite; assert.equal(odds('trout', 'spinner', 'dawn', { ...o, weed: 3 }).bite, clean / 8);
  const a = bag({ ...pads, weed: 3 }); assert.equal(rigged(a).weed, 3); assert.match(advice(a), /weeds/); lost(a); assert.equal(a.weed, 0, 'gone with the lure');
});
test('hooks are only asked for where one is needed', () => {
  assert.deepEqual(hooksFor('worm'), ['plain', 'weedless', 'circle']); assert.deepEqual(hooksFor('fluke'), ['plain', 'weedless']);
  for (const id of ['spinner', 'crank', 'jerk', 'topwater', 'fly', 'jig', 'skirt', 'glow', 'net', 'dive']) assert.deepEqual(hooksFor(id), [], id);
});
test('lures are counted: one to start with, gone when the line breaks, more in the shop', () => {
  const a = bag({ bait: 'spinner', hook: 'weedless' }), hooks = count(a, 'weedless'); add(a, 'spinner', 1); assert.equal(count(a, 'spinner'), 2);
  assert.match(lost(a), /a Spinner/); assert.equal(count(a, 'spinner'), 1); assert.equal(count(a, 'weedless'), hooks, 'its own hooks went, not one of yours');
  assert.equal(eaten(a), ''); assert.equal(count(a, 'spinner'), 1, 'a fish does not wear out a hard lure');
  assert.match(lost(a), /last Spinner/); assert.equal(a.bait, 'worm'); assert.ok(!usable(a).includes('spinner'));
  pack(a); assert.equal(count(a, 'spinner'), 0, 'no free ones'); assert.ok(goods(a).some((g) => g.id === 'spinner') && !goods(a).some((g) => g.id === 'jerk')); assert.ok(buy(a, 'spinner')); assert.ok(usable(a).includes('spinner'));
  for (const t of TACKLE) if (t.kind === 'LURE') assert.ok(goods(bag({ tackle: [t.id] })).some((g) => g.id === t.id), t.id);
  const old = { ...newAngler(), tackle: [...FIRST_TACKLE, 'jerk'], stock: { cricket: 4 } }; pack(old); assert.equal(count(old, 'jerk'), 1, 'an old save keeps one of each'); assert.equal(count(old, 'plastic'), 4); assert.equal(count(old, 'worm'), 15); assert.equal(count(old, 'cricket'), 4);
  const b = bag(), gift = SPOT_BY.pond.gift, before = later(b).length; assert.ok(gift.every((id) => !buy(b, id) || goods(b).every((g) => g.id !== id)));
  const c = bag({ coins: 0 }), won = winRival(c, 'pond'); assert.equal(c.coins, won.coins); assert.equal(later(c).length, before - gift.length);
  for (const id of gift) { assert.equal(count(c, id), 0, 'for sale, not for free'); assert.ok(goods(c).some((g) => g.id === id)); } pack(c); assert.equal(count(c, gift[0]), 0, 'nor after closing the app');
  assert.ok(c.coins! >= Math.min(...gift.map((id) => GOODS.find((g) => g.id === id)!.price)), 'the prize buys one of them');
});
test('one rod that only gets better: each step brings new fish within reach and one more bite in a hundred', () => {
  const at = (n: number) => FISH.filter((f) => needs(f) === n), a = bag({ coins: 0 }); assert.equal(rodOf(a), 1); assert.ok(!buyRod(a) && rodOf(a) === 1, 'not without the money');
  for (let n = 2; n <= RODS.length; n++) { assert.ok(at(n).length >= 8, `rod ${n}: ${at(n).length}`); assert.ok(RODS[n - 1].price > RODS[n - 2].price); a.coins = nextRod(a)!.price; assert.ok(buyRod(a)); assert.equal(a.coins, 0); assert.equal(rodOf(a), n); }
  a.coins = 9999; assert.ok(!nextRod(a) && !buyRod(a) && a.coins === 9999, 'nothing above the best');
  for (const [id, n] of Object.entries({ bluegill: 1, 'largemouth-bass': 2, 'northern-pike': 3, 'common-carp': 2, 'brown-trout': 3, 'chinook-salmon': 3, 'striped-bass': 3, 'red-drum': 3, 'flathead-catfish': 4, 'common-snook': 4, 'southern-stingray': 4, 'nurse-shark': 4, 'atlantic-cod': 5, tarpon: 5, 'lake-trout': 3, 'giant-trevally': 5, 'blue-marlin': 6, 'bluefin-tuna': 6, 'pacific-halibut': 6, 'beluga-sturgeon': 6 })) assert.equal(needs(DEX[id]), n, `${id}, as the shop says`);
  for (const f of FISH) if (waysOf(f).bait.every((b) => TACKLE_BY[b].kind === 'GEAR')) assert.equal(needs(f), 1, `${f.id} needs no rod`);
  const all = odds('lake', 'minnow', 'dawn'), low = odds('lake', 'minnow', 'dawn', { rod: 1 }), up = odds('lake', 'minnow', 'dawn', { rod: 2 }); assert.ok(low.fish.every(([f]) => needs(f) === 1) && up.fish.some(([f]) => f.id === 'largemouth-bass'));
  assert.ok(low.bite < up.bite - 0.01 && Math.abs(odds('lake', 'minnow', 'dawn', { rod: 6 }).bite - all.bite - 0.05) < 1e-9); assert.equal(odds('pond', 'net', 'day', { rod: 6 }).bite, odds('pond', 'net', 'day').bite, 'a net has no rod');
  assert.match(advice(bag({ spot: 'trout', bait: 'minnow' })), /out of your reach.*Casting Rod/);
});
test('even the first rod gets bites at every place, and an old save keeps what it could reach', () => {
  for (const s of SPOTS) for (const p of PLACES[s.id]) for (const t of TIMES) { const k = Math.max(...TACKLE.map((x) => odds(s.id, x.id, t, { place: p.id, rod: 1 }).bite)); assert.ok(k > 0.25, `${s.id}, ${p.name} at ${t}: ${k.toFixed(2)}`); }
  const old = (beat: string[]): number => rodOf(bag({ rod: undefined, beat: Object.fromEntries(beat.map((s) => [s, 1])) })); assert.equal(old([]), 1); assert.equal(old(['pond']), 2); assert.equal(old(['pond', 'creek', 'lake', 'pier', 'trout', 'river', 'flats']), 4);
  for (let d = 0; d < 40; d++) assert.equal(needs(wanted(bag({ clock: 1440 * d, beat: { pond: 1, creek: 1 } }))), 1, 'the shop only asks for what you can reach');
});
test('plastics are torn up fish by fish, and take the hook you choose', () => {
  for (const t of TACKLE) assert.equal(shelfOf(t.id), ['swim', 'fluke', 'plastic'].includes(t.id) ? 'PLASTIC' : t.kind, t.id);
  const a = bag({ tackle: [...FIRST_TACKLE, 'swim'], bait: 'swim', stock: { ...FIRST_BAG, swim: 2 } }); assert.equal(eaten(a), ''); assert.equal(count(a, 'swim'), 1); assert.match(eaten(a), /last Swimbait/); assert.equal(a.bait, 'worm');
  assert.ok(hooksFor('swim').length > 1);
});
test('every lure is worth buying: enough fish take it, and it draws stronger ones than a worm', () => {
  const many = (id: string, spots = SPOTS): number => new Set(spots.flatMap((s) => here(s.id)).filter((f) => waysOf(f).bait.includes(id))).size;
  for (const t of TACKLE) if (t.kind === 'LURE') assert.ok(many(t.id) >= 5, `${t.id}: ${many(t.id)}`);
  for (const s of [SPOTS.slice(0, 4), SPOTS.slice(4, 8), SPOTS.slice(8, 13), SPOTS.slice(13)]) assert.ok(many('swim', s) >= 10, `swimbait: ${many('swim', s)}`);
  const good = (spot: string, id: string): number => { const q = odds(spot, id, 'dawn'), all = q.fish.reduce((x, [, w]) => x + w, 0); return q.fish.reduce((x, [f, w]) => x + bst(f) * w, 0) / all; };
  for (const s of ['pond', 'creek', 'lake', 'trout', 'river', 'north', 'swamp']) assert.ok(good(s, 'swim') > good(s, 'worm') + 10, `${s}: ${good(s, 'swim').toFixed(0)} and ${good(s, 'worm').toFixed(0)}`);
  const rng = new Rng(9), bass = DEX['largemouth-bass'], lv = (skill: number): number => { let n = 0; for (let i = 0; i < 300; i++) n += land(bass, SPOT_BY.lake, rng, skill).lv; return n / 300; }; assert.ok(lv(1) > lv(0) + 1.5, 'and a lure worked well brings them bigger');
});
test('a ned rig still gets bites when nothing is feeding, mostly from small ones', () => {
  const small = (id: string, time: (typeof TIMES)[number]): number => odds('north', id, time, { place: 'granite' }).fish.reduce((n, [f, w]) => n + (rarity(f) < 3 ? w : 0), 0);
  for (const id of ['walleye', 'largemouth-bass', 'yellow-perch']) { const s = DEX[id], off = TIMES.find((t) => !waysOf(s).time.includes(t))!, on = waysOf(s).time[0], k = keen(s, 'ned', off) / keen(s, 'ned', on); assert.ok(k > 0.4 && k < 1, `${id}: ${k}`); for (const b of waysOf(s).bait) if (b !== 'ned') assert.ok(keen(s, b, off) < keen(s, 'ned', off), `${id}, ${b}`); }
  for (const t of TIMES) assert.ok(small('ned', t) > small('swim', t), t);
});
test('an Alabama rig: two at once from a pack, stronger fish, and it catches on everything', () => {
  const bass = DEX['striped-bass'], pike = DEX['northern-pike'];
  assert.ok(twice(bass, 'alabama', 1) > 0.5 && twice(bass, 'alabama', 1) > twice(bass, 'alabama', 0)); assert.ok(twice(pike, 'alabama', 1) < 0.15); assert.equal(twice(bass, 'swim', 1), 0);
  const good = (id: string): number => odds('river', id, 'dawn').fish.reduce((n, [f, w]) => n + bst(f) * w, 0); assert.ok(good('alabama') > good('spinner') + 20);
  const at = (bait: string) => ({ ...newAngler(), spot: 'river', place: { river: 'jam' }, bait }); assert.ok(risk(at('alabama')).p > risk(at('spinner')).p * 1.4 && risk(at('alabama')).p < 0.8);
  assert.deepEqual(hooksFor('alabama'), []); assert.deepEqual(hooksFor('ned'), [], 'they bring hooks of their own');
});
test('the net: slow hands catch, quick ones frighten, and a fish that looks wants you to stop', () => {
  const play = (seed: number, rar: number, speed: number, stop = true): boolean => {
    const d = new Dip([rar], new Rng(seed)); let under = 0, w = { x: 0.08, y: 0.1 };
    for (let t = 0; t < 40; t += 1 / 60) {
      const { f } = d.near; under = d.ready ? under + 1 : 0;
      if (f && d.lift < 0 && !(stop && d.watches(f))) { const dx = f.x - w.x, dy = f.y + 0.17 - w.y, l = Math.hypot(dx, dy) || 1, s = Math.min(l, speed / 60); d.pull((dx / l) * s, (dy / l) * s); w = { x: w.x + (dx / l) * s, y: w.y + (dy / l) * s }; }
      const e = d.step(1 / 60, under < 12); if (e === 'got') return true; if (e === 'over') return false;
    }
    return false;
  };
  const share = (rar: number, speed: number, stop?: boolean): number => { let n = 0; for (let i = 0; i < 100; i++) if (play(i, rar, speed, stop)) n++; return n; };
  const got = [share(1, QUIET * 0.9), share(4, QUIET * 0.9), share(3, 0.8, false), share(3, 0.4, false), share(3, 0.4)]; assert.ok(got[0] > 95 && got[1] > 85 && got[2] < 15 && got[3] < got[4], got.join());
  const d = new Dip([1], new Rng(1)); d.step(1 / 60, true); d.step(1 / 60, false); assert.equal(d.lift, -1, 'nothing near, so letting go costs nothing'); let e = 'on'; for (let t = 0; e === 'on' && t < 60; t += 1 / 60) e = d.step(1 / 60, false); assert.equal(e, 'over'); assert.equal(d.tries, 3);
  const key = new Dip([1], new Rng(2)); let k = 'on'; for (let t = 0; k === 'on' && t < 40; t += 1 / 60) { const down = !key.ready; if (down) key.creep(1 / 60); k = key.step(1 / 60, down); } assert.equal(k, 'got', 'it works with one key too');
  for (const s of SPOTS) for (const p of PLACES[s.id]) for (const t of TIMES) { const a = bag({ spot: s.id, place: { [s.id]: p.id }, bait: 'net', clock: waitFor(1440, t) }), l = school(a, new Rng(3)); assert.ok(l.length <= 3 && l.every((f) => waysOf(f).bait.includes('net'))); if (here(s.id).some((f) => stays(f, p) && waysOf(f).bait.includes('net'))) assert.ok(l.length); }
});
test('Red Canyon holds trout, and nothing from another ocean', () => {
  const p = PLACES.trout.find((x) => x.id === 'run')!, all = here('trout').filter((f) => stays(f, p)).map((f) => f.id).sort();
  assert.deepEqual(all, ['brook-trout', 'brown-trout', 'cutthroat-trout', 'mottled-sculpin', 'mountain-whitefish', 'rainbow-trout']); assert.ok(!here('trout').includes(DEX.taimen));
});
test('nobody can get stuck: without a coin or a crumb of bait there are worms to dig, all day at every fresh water', () => {
  for (const s of SPOTS) {
    const l = TIMES.map((t) => { const a = bag({ spot: s.id, stock: {}, coins: 0, bait: 'worm', clock: waitFor(1440, t) }); a.stock!.worm = 0; instead(a); assert.equal(a.bait, 'net', 'the net is free'); return { t, a, g: toGather(a) }; });
    assert.ok(l.some((x) => x.g), `${s.id}: something can be found here`);
    for (const { t, g } of l) if (!['pier', 'flats', 'reef', 'kelp', 'ice', 'blue', 'deep'].includes(s.id)) { assert.ok(g?.ids.includes('worm'), `${s.id} at ${t}`); assert.ok(Math.max(...PLACES[s.id].map((p) => Math.max(...g!.ids.map((id) => odds(s.id, id, t, { place: p.id }).bite)))) > 0.3, `${s.id} at ${t}: what you find also catches`); }
  }
  const a = bag({ stock: {}, coins: 0 }); a.stock!.worm = 0; gathered(a, 'worm', 6); assert.equal(count(a, 'worm'), 6); const c = land(DEX.bluegill, SPOT_BY.pond, new Rng(1)); assert.ok(price(a, c) > 0, 'and what it catches brings the first coins');
});
test('bait gets used up, and there is always a way to get more', () => {
  const a = bag({ tackle: owned({ ...newAngler(), beat: { pond: 1, creek: 1 } }) });
  assert.equal(a.coins, FIRST_COINS); assert.equal(count(a, 'worm'), FIRST_BAG.worm); const old = bag({ tackle: a.tackle, stock: undefined, coins: undefined }); assert.ok(count(old, 'minnow') > 5 && old.coins === START_COINS, 'an old save gets some of all it had');
  a.bait = 'cricket'; a.stock!.cricket = 2; assert.equal(eaten(a), ''); assert.match(eaten(a), /last Cricket/); assert.equal(a.bait, 'worm'); assert.ok(!usable(a).includes('cricket'));
  assert.ok(goods(a).every((g) => g.id !== 'squid') && goods(a).some((g) => g.id === 'minnow'));
  assert.ok(buy(a, 'cricket')); assert.equal(count(a, 'cricket'), 10); assert.equal(a.coins, FIRST_COINS - 8); a.coins = 0; assert.ok(!buy(a, 'cricket'));
  for (const s of SPOTS) for (const t of TIMES) { const b = { ...a, spot: s.id, clock: waitFor(1440, t), picked: {}, stock: {} }, g = toGather(b); if (!g) continue; assert.ok(g.ids.every((id) => TACKLE_BY[id].kind === 'BAIT') && !g.done); const [id] = g.ids; b.stock = { [id]: 0 }; gathered(b, id, 6); assert.equal(count(b, id), 6); if (timeAt(b.clock) === t) assert.ok(toGather(b)!.done, `${s.id} ${t}`); b.clock = waitFor(b.clock + 60, t); assert.ok(!toGather(b)!.done, 'more the next day'); }
  const night = { ...a, spot: 'pond', clock: 1440 + 23.5 * 60 + 60 - 30, picked: {} }; gathered(night, 'cricket', 2); night.clock = 2 * 1440 + 2 * 60; assert.ok(toGather(night)!.done, 'still the same night after midnight');
  for (const id of ['worm', 'cricket', 'corn', 'minnow', 'shrimp', 'squid', 'crab']) { const h = new Hunt(id, new Rng(2)); let next = 0; for (let t = 0; !h.over; t += 1 / 30) { h.step(1 / 30); const c = h.critters.find((x) => !x.got && !x.hid); if (c && t > next) { next = t + 0.8; assert.ok(h.tap(c.x, c.y, 200, 200)); } } assert.ok(h.caught >= 5 && h.worth >= 10, `${id}: ${h.caught}`); }
});
test('an old fish is worth something: coins, bait or chum; friends are not for sale', () => {
  const a = bag({ beat: Object.fromEntries(SPOTS.map((s) => [s.id, 1])) }), rng = new Rng(5);
  for (const f of FISH) for (const s of SPOTS.filter((x) => waysOf(f).at.includes(x.id)).slice(0, 1)) {
    const c = land(f, s, rng), p = price(a, c), b = asBait(c);
    if (friend(f)) { assert.equal(p, 0); assert.equal(b.length, 0); continue; }
    assert.ok(p >= 1 && p <= 160, `${f.id}: ${p}`); assert.ok(b.length && b.every((x) => x.n > 0 && x.n < 13));
  }
  const crappie = land(DEX['black-crappie'], SPOTS[0], rng); assert.ok(asBait(crappie)[0].id === 'cut' || asBait(crappie)[0].id === 'minnow'); assert.equal(asBait({ ...land(DEX['blue-catfish'], SPOT_BY.river, rng), kg: 30, m: 1.1 })[1].id, 'chum');
  const w = wanted(a); assert.ok(rarity(w) <= 2 && !friend(w)); const c = land(w, SPOT_BY[waysOf(w).at[0]], new Rng(1)); assert.equal(price(a, c) % 3, 0);
  add(a, 'chum', 1); a.spot = 'pier'; const before = odds('pier', 'cut', 'day', rigged(a)).bite; assert.ok(chum(a) && chummed(a)); assert.ok(odds('pier', 'cut', 'day', rigged(a)).bite > before); a.clock += 200; assert.ok(!chummed(a));
});
test('three anglers a day at every water, with fish that live there; easier than the rival', () => {
  const kinds = new Set<string>();
  for (const s of SPOTS) {
    const a = bag({ spot: s.id, clock: 1440 * 3 + 600 }), l = duels(a, s.id), r = rivalTeam(a, s.id);
    assert.equal(l.length, PER_DAY); assert.equal(new Set(l.map((d) => d.name)).size, PER_DAY); assert.deepEqual(l.map((d) => d.team.map((m) => m.sp)), duels({ ...a, clock: a.clock + 300 }, s.id).map((d) => d.team.map((m) => m.sp)), 'the same all day');
    const sum = (t: typeof r.team) => t.reduce((n, m) => n + bst(DEX[m.sp]), 0);
    for (const d of l) { assert.ok(d.team.every((m) => waysOf(DEX[m.sp]).at.includes(s.id)) && d.coins > 0); assert.ok(sum(d.team) < sum(r.team), `${s.id}: ${d.name}`); }
    for (let day = 0; day < 20; day++) for (const d of duels({ ...a, clock: day * 1440 }, s.id)) for (const m of d.team) kinds.add(m.sp);
    const w = stake(a, s.id, 1, (id) => id !== l[1].team[0].sp); assert.equal(w.tip, l[1].team[0].sp, 'a tip on the one you lack'); collect(a, s.id, w); collect(a, s.id, w); assert.ok(w.coins > 0 && a.coins === FIRST_COINS + w.coins, 'paid once');
    assert.ok(duels(a, s.id)[1].done); assert.equal(waiting(a, s.id), PER_DAY - 1); assert.equal(stake(a, s.id, 1, () => true).coins, 0, 'once a day'); a.clock += 1440; assert.equal(waiting(a, s.id), PER_DAY);
  }
  assert.ok(kinds.size > 200, `${kinds.size} kinds turn up over twenty days`);
});

test('after the pier the way splits, and the boat waits for both roads', () => {
  const a = newAngler(); for (const s of ['pond', 'creek', 'lake']) beatRival(a, s);
  assert.deepEqual(beatRival(a, 'pier').next.map((s) => s.id), ['trout', 'river']); assert.ok(isOpen(a, 'trout') && isOpen(a, 'river') && !isOpen(a, 'rainy') && !isOpen(a, 'swamp'));
  for (const s of ['trout', 'rainy', 'north']) { const r = beatRival(a, s); assert.equal(r.next.length, 1); assert.equal(r.waits, null); }
  const r = beatRival(a, 'frozen'); assert.deepEqual([r.next.length, r.waits?.id], [0, 'jungle']); assert.deepEqual(shutBy(a, 'jungle').map((s) => s.id), ['flats']); assert.ok(!isOpen(a, 'jungle'));
  for (const s of ['river', 'swamp']) beatRival(a, s); assert.deepEqual(beatRival(a, 'flats').next.map((s) => s.id), ['jungle']);
  assert.ok(SPOTS.every((s) => (s.after.length ? s.after.every((q) => order(q) < order(s.id)) : s.id === 'pond')));
});
test('levels are fixed and climb to 80, and only the second road grows', () => {
  const rng = new Rng(4), all = (beat: string[], lv = 9) => { const a = { ...newAngler(), beat: Object.fromEntries(beat.map((id) => [id, 1])), team: Array.from({ length: 6 }, () => ({ ...land(DEX['northern-pike'], SPOT_BY.lake, rng), lv })) }; return { wild: Object.fromEntries(SPOTS.map((s) => [s.id, lvAt(a, s.id)])), ace: Object.fromEntries(SPOTS.filter((s) => !a.beat[s.id]).map((s) => [s.id, Math.max(...rivalTeam(a, s.id).team.map((m) => m.lv))])) }; };
  const first = ['pond', 'creek', 'lake', 'pier'], north = ['trout', 'rainy', 'north', 'frozen'], south = ['river', 'swamp', 'flats'], late = ['jungle', 'reef', 'far', 'kelp', 'ice', 'blue', 'deep'];
  assert.deepEqual(all(first, 90), all(first, 9), 'how strong you are changes nothing');
  const start = all(first), after = all([...first, ...north]), other = all([...first, ...south]);
  for (const id of [...first, ...late]) assert.equal(after.wild[id], SPOT_BY[id].lv);
  for (const id of south) assert.ok(after.wild[id] >= start.wild[id] + 10, id); for (const id of north) assert.ok(other.wild[id] >= start.wild[id] + 10, id);
  const one = all([...first, 'trout']); assert.ok(one.wild.river > start.wild.river && one.wild.river < after.wild.river, 'step by step');
  // one after the other, whichever road comes first, every ace is above the last
  const climb = (l: number[]) => l.every((v, i) => !i || v > l[i - 1]), pre = first.map((id) => all([]).ace[id]);
  assert.ok(climb([...pre, ...north.map((id) => start.ace[id]), ...south.map((id) => after.ace[id]), ...late.map((id) => after.ace[id])]), 'north first');
  assert.ok(climb([...pre, ...south.map((id) => start.ace[id]), ...north.map((id) => other.ace[id]), ...late.map((id) => after.ace[id])]), 'south first');
  assert.equal(start.ace.deep, 80); for (const s of SPOTS) assert.ok(all([]).ace[s.id] > s.lv, `${s.id}: the rival is above the wild fish`);
});
test('the south road is the hard one, and has more rare fish', () => {
  const hard = SPOTS.filter((s) => s.hard); assert.deepEqual(hard.map((s) => s.id), SPOTS.filter((s) => s.road === 'south').map((s) => s.id));
  for (const s of hard) { const twin = SPOTS.find((q) => q.road === 'north' && order(q.id) === order(s.id))!; assert.ok(s.lv > twin.lv && s.lv + s.up > twin.lv + twin.up, `${s.id} is harder than ${twin.id}`); }
  const rare = (id: string) => { const q = odds(id, 'worm', 'night'); return q.fish.reduce((t, [f, k]) => t + (rarity(f) > 2 ? k : 0), 0); }, was = rare('river'); SPOT_BY.river.hard = undefined; const plain = rare('river'); SPOT_BY.river.hard = true; assert.ok(was > plain * 1.15, `${plain} to ${was}`);
});
test('saves from before the fork keep every water that was open', () => {
  const old = (...won: string[]) => { const a = { ...newAngler(), known: undefined, beat: Object.fromEntries(won.map((s) => [s, 1])) }; pack(a); return SPOTS.filter((s) => isOpen(a, s.id)).map((s) => s.id); };
  assert.deepEqual(old(), ['pond']); assert.deepEqual(old('pond', 'creek', 'lake', 'pier'), ['pond', 'creek', 'lake', 'pier', 'trout', 'river']);
  const five = ['pond', 'creek', 'lake', 'pier', 'trout', 'river'], l = old(...five); assert.ok(l.includes('flats') && l.includes('rainy') && l.includes('swamp') && !l.includes('jungle'));
  assert.deepEqual(old(...five, 'flats'), [...SPOTS.slice(0, 12).map((s) => s.id)]); assert.equal(before({ ...newAngler(), beat: { deep: 1 } }).length, 18);
});
test('the same bass never grows as big up north, and pike stay out of the warm lake', () => {
  const big = (id: string): number => { const rng = new Rng(8); let m = 0; for (let i = 0; i < 300; i++) m = Math.max(m, land(DEX['largemouth-bass'], SPOT_BY[id], rng, 1, 2).m); return m; };
  assert.ok(big('north') < big('lake') * 0.8); for (const f of ['northern-pike', 'muskellunge', 'walleye', 'lake-trout']) assert.ok(!here('lake').includes(DEX[f]) && here('north').includes(DEX[f]), f);
  assert.ok(here('lake').includes(DEX['largemouth-bass']) && here('north').includes(DEX['largemouth-bass']));
  assert.deepEqual(['rainy', 'rainy-logs', 'flats-beach', 'frozen-deep', 'ice', 'lake', 'pond-dam'].map(climateAt), ['rain', 'rain', 'sun', 'hail', 'hail', null, null]);
});
