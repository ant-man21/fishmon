import assert from 'node:assert/strict';
import { test } from 'node:test';
import { divePx } from '../src/art/size.ts';
import { FISH } from '../src/data/dex.ts';
import { BLOCKS, BURROW, HOW, MANNER, PACK } from '../src/data/dive.ts';
import { PLACES } from '../src/data/places.ts';
import { SPOTS, TIMES } from '../src/data/tackle.ts';
import { here, odds, rarity, school, waysOf } from '../src/battle/fishing.ts';
import { DEX } from '../src/battle/mon.ts';
import { Rng } from '../src/battle/rng.ts';
import { AIR, Dive, TAGS, TOWS, Tow, mannerOf, tows, type Prey } from '../src/battle/tag.ts';

const sea = { w: 500, bed: 440, floor: () => 440 }, DT = 1 / 30;
const prey = (id: string, m: number, pack = 0): Prey => ({ m, px: divePx(m), rarity: rarity(DEX[id]), manner: mannerOf(id, m), pack, burrow: BURROW.includes(id) });
/** `calm` sneaks up, waits until the aim is steady and stays in the trail. `okay` is less patient and steers wrong now and then. `rush` kicks as hard as it can and shoots at once. `spam` shoots at once and steers at random. */
type Bot = 'calm' | 'okay' | 'rush' | 'spam';
const REACH = { calm: 34, okay: 50, rush: 20, spam: 60 }, SPEED = { calm: 0.46, okay: 0.58, rush: 1, spam: 0.8 };
function play(id: string, m: number, bot: Bot, seed: number): { r: string; t: number; bumps: number } {
  const rng = new Rng(seed), p = prey(id, m), d = new Dive(sea, [p], rng); let r = 'on', wait = 0, bumps = 0;
  while (r === 'on') {
    const f = d.aim ?? d.fish[0], g = d.gap(f), [fx, fy] = d.mid(f), testing = d.fish.some((q) => q.state === 'warn'), patient = bot === 'calm' || bot === 'okay'; let x = 0, y = 0;
    if (!(patient && testing) && g > REACH[bot] + (d.aim ? 10 : 0)) { const a = fx - d.x, b = fy - d.y, n = Math.hypot(a, b) || 1, v = SPEED[g > 170 && patient ? 'rush' : bot]; x = (a / n) * v; y = (b / n) * v; }
    if (wait > 0) wait -= DT; else if (d.aim && (bot === 'calm' ? d.sure && d.shake < 0.25 : bot === 'okay' ? d.sure && d.shake < 0.6 : true)) { wait = 0.2; if (bot !== 'okay' || rng.next() < 0.5) d.shoot(); }
    r = d.step(DT, x, y); bumps += d.news.splice(0).filter((n) => n.k === 'bump').length; assert.ok(d.time < 200, 'a dive always ends');
  }
  if (r !== 'hit' || !tows(p)) return { r, t: d.time, bumps };
  const t = new Tow(p.rarity, p.manner, rng); let q = 'on', s = 0, k = 9;
  while (q === 'on' || q === 'bump') { if ((k += DT) > { calm: 0.25, okay: 0.4, rush: 0.5, spam: 0.6 }[bot]) { k = 0; s = bot === 'spam' || (bot === 'okay' && rng.next() < 0.3) ? (rng.next() - 0.5) * 2 : t.steer; } q = t.step(DT, s); assert.ok(t.time < 60, 'a ride always ends'); }
  return { r: q === 'done' ? 'hit' : q, t: d.time + t.time, bumps };
}
const share = (id: string, m: number, bot: Bot, n = 60): number => { let hit = 0; for (let i = 0; i < n; i++) if (play(id, m, bot, i * 7 + 1).r === 'hit') hit++; return hit / n; };

test('sneaking up and holding still tags every kind of fish; rushing and shooting wildly mostly does not', () => {
  const met = FISH.filter((s) => waysOf(s).bait.includes('dive')); assert.ok(met.length > 35);
  let rush = 0, spam = 0;
  for (const s of met) { const m = s.m * 0.7; assert.ok(share(s.id, m, 'calm', 20) >= 0.9, `${s.id} calm`); assert.ok(share(s.id, m, 'okay', 20) >= 0.7, `${s.id} okay`); rush += share(s.id, m, 'rush', 20); spam += share(s.id, m, 'spam', 20); }
  assert.ok(rush / met.length < 0.4, `rush ${rush / met.length}`); assert.ok(spam / met.length < 0.4, `spam ${spam / met.length}`);
});
test('shy fish flee from hard kicks, a hunter only bumps those who swim away', () => {
  assert.ok(share('blue-tang', 0.25, 'rush') < 0.1);
  const d = new Dive(sea, [prey('great-white', 4.5)], new Rng(5)); let bluff = 0, bump = 0; const f = d.fish[0];
  for (let i = 0; i < 30 * 40 && !bluff; i++) { d.x = f.x - 50; d.y = f.y; d.loud = f.state === 'warn' ? 0 : 0.6; d.air = 1; d.step(DT, 0, 0); for (const n of d.news.splice(0)) { if (n.k === 'bluff') bluff++; if (n.k === 'bump') bump++; } }
  assert.equal(bluff, 1); assert.equal(bump, 0);
  for (let i = 0; i < 30 * 60 && !bump; i++) { if (f.state === 'swim') { d.x = f.x - 60; d.y = f.y; } d.air = 1; d.step(DT, -1, 0); for (const n of d.news.splice(0)) if (n.k === 'bump') bump++; }
  assert.equal(bump, 1);
});
test('a curious fish comes to you, one that hides must be found, one in a hole comes out when it is quiet', () => {
  const g = new Dive(sea, [prey('goliath-grouper', 1.8)], new Rng(3)), f = g.fish[0]; g.x = f.x - 130; g.y = f.y; const far = g.gap(f); for (let i = 0; i < 30 * 7; i++) g.step(DT, 0, 0); assert.ok(g.gap(f) < far - 40, `${far} ${g.gap(f)}`);
  const h = new Dive(sea, [prey('reef-stonefish', 0.3)], new Rng(3)), s = h.fish[0]; h.x = s.x - 100; h.y = s.y - 8; h.step(DT, 0, 0); assert.equal(h.aim, null); h.x = s.x - 40; for (let i = 0; i < 40; i++) h.step(DT, 0, 0); assert.equal(h.aim, s);
  const w = new Dive(sea, [prey('wolf-eel', 1.6)], new Rng(3)), e = w.fish[0]; w.x = e.x - 70; w.y = e.y - 9; w.loud = 1; for (let i = 0; i < 10; i++) w.step(DT, 0, 0); assert.ok(e.out < 0.2); for (let i = 0; i < 30 * 6; i++) w.step(DT, 0, 0); assert.ok(e.out > 0.8);
});
test('air lasts about a minute, much less for those who kick hard, and three misses end the dive', () => {
  const calm = new Dive(sea, [prey('blue-tang', 0.2)], new Rng(1)), hard = new Dive(sea, [prey('blue-tang', 0.2)], new Rng(1)); while (calm.step(DT, 0, 0) === 'on'); while (hard.step(DT, Math.sin(hard.time), 1) === 'on');
  assert.ok(Math.abs(calm.time - AIR) < 1); assert.ok(hard.time < AIR * 0.55);
  const d = new Dive(sea, [prey('whale-shark', 9)], new Rng(2)); d.x = d.fish[0].x; d.y = d.fish[0].y; let r = 'on'; while (r === 'on') { if (!d.dart && d.shoot()) d.dart!.y1 = -200; r = d.step(DT, 0, 0); } assert.equal(r, 'spent'); assert.equal(d.tags, 0); assert.equal(TAGS, 3);
});
test('the same dive with the same steps ends the same', () => { for (const id of ['blue-tang', 'great-white', 'wolf-eel']) assert.deepEqual(play(id, DEX[id].m * 0.8, 'okay', 11), play(id, DEX[id].m * 0.8, 'okay', 11)); });
test('only big fish that are out in the water tow you, and their way is always clear', () => {
  assert.ok(tows(prey('whale-shark', 9)) && !tows(prey('blue-tang', 0.3)) && !tows(prey('wolf-eel', 2.2)) && TOWS > 1);
  for (let seed = 0; seed < 40; seed++) { const t = new Tow(1 + (seed % 4), 'cruise', new Rng(seed)); let r = 'on'; while (r === 'on') { r = t.step(DT, 0); t.y = t.path(t.s); } assert.equal(r, 'done', `seed ${seed}`); }
});
test('every list of the dive names real fish that are met there, and every water has things to dodge', () => {
  for (const id of [...Object.keys(MANNER), ...Object.keys(PACK), ...BURROW]) assert.ok(DEX[id] && waysOf(DEX[id]).bait.includes('dive'), id);
  for (const m of new Set(Object.values(MANNER))) assert.ok(HOW[m].length < 60);
  for (const s of SPOTS) if (here(s.id).some((f) => waysOf(f).bait.includes('dive'))) assert.ok(BLOCKS[s.id], s.id);
  for (const k of Object.keys(BLOCKS)) assert.ok(SPOTS.some((s) => s.id === k || PLACES[s.id].some((p) => p.look === k)), k);
});
test('a dive shows up to three groups of fish, and at least one if any are about', () => {
  for (const s of SPOTS) for (const p of PLACES[s.id]) TIMES.forEach((t, i) => {
    const a = { spot: s.id, place: { [s.id]: p.id }, bait: 'dive', clock: [360, 720, 1140, 1380][i], team: [], tank: [], beat: {}, bag: {} } as never, any = odds(s.id, 'dive', t, { place: p.id }).fish.length > 0, got = school(a, new Rng(i + 1), 'dive'); assert.ok(got.length <= 3); assert.equal(got.length > 0, any, `${s.id} ${p.id} ${t}`); for (const f of got) assert.ok(waysOf(f).bait.includes('dive'));
  });
});
