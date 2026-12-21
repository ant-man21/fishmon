import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FISH } from '../src/data/dex.ts';
import { makeMon, maxHp, spec } from '../src/battle/mon.ts';
import { before, canEvolve, draft, evolve, family, foeCount, foes, offers, toLearn } from '../src/battle/streak.ts';

test('the draft offers six different young fish with moves', () => {
  for (let seed = 0; seed < 300; seed++) {
    const d = draft(seed);
    assert.equal(new Set(d.map((m) => m.sp)).size, 6);
    assert.ok(d.every((m) => m.moves.length >= 2 && !before(spec(m))), `seed ${seed}`);
    assert.ok(d.filter((m) => spec(m).evo).length >= 4, `seed ${seed}: most can evolve`);
  }
});
test('every battle of a long streak has a full rival team', () => {
  for (let seed = 0; seed < 40; seed++) for (let w = 0; w < 45; w++) {
    const f = foes(seed, w);
    assert.equal(f.team.length, foeCount(w), `seed ${seed}, ${w} wins`);
    assert.equal(new Set(f.team.map((m) => m.sp)).size, f.team.length);
    assert.ok(f.team.every((m) => m.moves.length > 0 && m.hp === maxHp(m)));
  }
});
test('new fish on offer are never relatives of the team', () => {
  for (let seed = 0; seed < 200; seed++) { const t = draft(seed).slice(0, 3); const kin = new Set(t.flatMap((m) => family(spec(m)).map((s) => s.id))), o = offers(t, seed, 1); assert.equal(o.length, 3); assert.ok(o.every((m) => !kin.has(m.sp))); }
});
test('every evolution line can be raised to its last form', () => {
  for (const s of FISH.filter((f) => f.evo && !before(f))) {
    const m = makeMon(s.id, 5), end = family(s).at(-1)!;
    for (let lv = 6; lv <= 100; lv++) { m.lv = lv; const to = canEvolve(m); if (to) evolve(m, to); }
    assert.equal(m.sp, end.id);
    assert.ok(spec(m).abil.includes(m.abil));
    assert.ok(m.hp > 0 && m.hp <= maxHp(m));
  }
});
test('moves are offered once, in the levels just gained', () => {
  const m = makeMon('bluegill', 13);
  m.lv = 26;
  assert.deepEqual(toLearn(m, 13), ['lip-lock', 'root-drain', 'bait-ball']);
  assert.deepEqual(toLearn(m, 26), []);
});
