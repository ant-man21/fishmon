import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bst, makeMon, maxHp, spec } from '../src/battle/mon.ts';
import { draft, foeCount, foes, learn, offers, roomFor, toLearn } from '../src/battle/streak.ts';

test('the draft offers six different small fish with moves', () => {
  for (let seed = 0; seed < 300; seed++) {
    const d = draft(seed);
    assert.equal(new Set(d.map((m) => m.sp)).size, 6);
    assert.ok(d.every((m) => m.moves.length >= 2 && bst(spec(m)) <= 400 && !spec(m).legend), `seed ${seed}`);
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
test('fish on offer are new to the team and get better with the wins', () => {
  const mean = (l: number[]) => l.reduce((a, b) => a + b) / l.length, at = (lv: number, wins: number) => mean(Array.from({ length: 200 }, (_, seed) => {
    const t = draft(seed).slice(0, 3).map((m) => makeMon(m.sp, lv)), o = offers(t, seed, wins);
    assert.equal(o.length, 3);
    assert.ok(o.every((m) => !t.some((x) => x.sp === m.sp)));
    return mean(o.map((m) => bst(spec(m))));
  }));
  const early = at(13, 1), mid = at(24, 7), late = at(50, 20);
  assert.ok(early + 30 < mid && mid + 30 < late, `${early} ${mid} ${late}`);
});
test('the team grows from three to six, then only trades', () => {
  const t = (n: number) => draft(1).slice(0, n);
  assert.deepEqual([roomFor(t(3), 1), roomFor(t(4), 2), roomFor(t(4), 3), roomFor(t(5), 6), roomFor(t(6), 20)], [true, false, true, true, false]);
});
test('moves are offered once, in the levels just gained', () => {
  const m = makeMon('bluegill', 13);
  m.lv = 26;
  assert.deepEqual(toLearn(m, 13), ['lip-lock', 'root-drain', 'bait-ball']);
  assert.deepEqual(toLearn(m, 26), []);
  learn(m, 'lip-lock', 0);
  assert.ok(!toLearn(m, 13).includes('lip-lock'));
});
