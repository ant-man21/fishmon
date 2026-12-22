import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FISH } from '../src/data/dex.ts';
import { FIRST_TACKLE, SPOTS, SPOT_BY, TACKLE, TACKLE_BY, TIMES } from '../src/data/tackle.ts';
import { Fight, advice, beatRival, bestBait, cast, clockText, here, isOpen, land, newAngler, odds, owned, power, rivalTeam, sizeOf, timeAt, waitFor, waysOf } from '../src/battle/fishing.ts';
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
  for (const s of SPOTS) {
    assert.ok(isOpen(a, s.id), s.id);
    a.spot = s.id;
    for (const t of TIMES) assert.ok(odds(s.id, bestBait(a, t), t).bite > 0.45, `${s.id} at ${t}`);
    for (const f of here(s.id)) if (waysOf(f).bait.some((b) => a.tackle.includes(b))) got.add(f.id);
    beatRival(a, s.id);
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
  for (const s of SPOTS) for (const { id } of LURES) for (const t of TIMES) {
    const [a, b, c] = ([0, 1, 2] as const).map((z) => odds(s.id, id, t, z));
    if (!b.fish.length) continue;
    n++; if (a.bite >= b.bite) fewer++;
    assert.ok(c.bite < b.bite, `${s.id} ${id} ${t}: large ${c.bite.toFixed(2)}, medium ${b.bite.toFixed(2)}`);
    // far out at sea every fish is a giant, so there the size of the lure hardly matters
    assert.ok(good(a) <= good(b) + 1.5 && (!c.fish.length || good(c) >= good(b) - 1.5), `${s.id} ${id} ${t}: ${[a, b, c].map((o) => good(o).toFixed(0))}`);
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
