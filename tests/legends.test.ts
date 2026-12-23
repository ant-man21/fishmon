// The named legends: complete, fought from the menu only, and the rule of the health bars.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderFish } from '../src/art/render.ts';
import { chooseAI } from '../src/battle/ai.ts';
import { duels } from '../src/battle/anglers.ts';
import { Battle, type Answer, type Choice, type Ev } from '../src/battle/engine.ts';
import { newAngler, rivalTeam } from '../src/battle/fishing.ts';
import { SMART, borrow, levelOf, summon } from '../src/battle/legend.ts';
import { DEX, bst, extraMoves, learnset, makeMon, maxHp, type Mon } from '../src/battle/mon.ts';
import { Rng } from '../src/battle/rng.ts';
import { randomTeam } from '../src/battle/teams.ts';
import { ABILITIES } from '../src/data/abilities.ts';
import { FISH } from '../src/data/dex.ts';
import { LEGENDS, LEGEND_BY } from '../src/data/legends.ts';
import { LEGENDARY, MOVES } from '../src/data/moves.ts';
import { PLACES } from '../src/data/places.ts';
import { STYLES } from '../src/data/styles.ts';
import { SPOTS } from '../src/data/tackle.ts';

const mk = (sp: string, moves: string[], o: Partial<Mon> = {}): Mon => makeMon(sp, 50, { moves: moves.map((id) => ({ id, pp: MOVES[id].pp })), ...o });
const M = (i = 0): Choice => ({ k: 'move', i });
function play(b: Battle, turns: Answer[]): Ev[] {
  const out: Ev[] = [], g = b.run();
  let r = g.next([null, null]);
  while (!r.done) {
    out.push(r.value);
    if (r.value.t !== 'ask') { r = g.next([null, null]); continue; }
    const a = r.value.kind === 'turn' ? turns.shift() : [null, null] as Answer;
    if (!a) break;
    r = g.next(a);
  }
  return out;
}
const text = (e: Ev[]) => e.flatMap((x) => (x.t === 'msg' ? [x.text] : [])).join('\n');
const one = (id: string, o: Partial<Mon> = {}): Mon => ({ ...summon(LEGEND_BY[id]), ...o });

test('every legend is complete and draws', () => {
  assert.ok(LEGENDS.length >= 6 && LEGENDS.length <= 12);
  assert.equal(new Set(LEGENDS.map((l) => l.fish.name)).size, LEGENDS.length);
  assert.deepEqual(LEGENDS.map((l) => l.fit), [...LEGENDS.map((l) => l.fit)].sort((a, b) => a - b), 'easiest first');
  for (const l of LEGENDS) {
    assert.ok(DEX[l.id] === l.fish && l.fish.legend && l.of.id !== l.id, l.id);
    assert.ok(l.fish.name.length <= 20 && l.fish.dex.length > 60 && l.fish.dex.length < 220 && l.plan.length < 140 && l.tip.length < 140, `${l.id}: texts fit`);
    assert.ok(ABILITIES[l.abil] && STYLES[l.style], l.id);
    assert.ok(PLACES[l.at] || Object.entries(PLACES).some(([spot, ps]) => ps.some((p) => l.at === `${spot}-${p.id}`)), `${l.id}: ${l.at}`);
    assert.ok(l.moves.length === 4 && new Set(l.moves).size === 4 && l.moves.every((m) => MOVES[m]), l.id);
    assert.ok(MOVES[l.rage].cat === '-', `${l.id}: ${l.rage} is a status move`);
    assert.ok(bst(l.fish) >= 480 && l.fish.m > 0.7 && l.fish.kg > 10, `${l.id}: ${bst(l.fish)}`);
    for (const view of ['front', 'icon', 'side'] as const) {
      const big = view === 'front' ? { px: Math.round(l.fish.art.px * 1.36), w: 164, h: 126 } : {}, s = renderFish(l.fish.art, { view, ...big });
      let n = 0, edge = 0;
      for (let i = 0; i < s.w * s.h; i++) if (s.data[i * 4 + 3]) { n++; const x = i % s.w; if (x === 0 || x === s.w - 1) edge++; }
      assert.ok(n > (view === 'icon' ? 60 : 500) && edge < 8, `${l.id} ${view}: ${n} pixels, ${edge} at the edge`);
    }
  }
});
test('each has a move of its own that no other fish has', () => {
  assert.deepEqual(LEGENDS.map((l) => l.moves[0]).sort(), [...LEGENDARY].sort());
  const other = new Set(FISH.flatMap((f) => [...learnset(f).map((x) => x[1]), ...extraMoves(f)]));
  for (const id of LEGENDARY) assert.ok(!other.has(id) && MOVES[id].real.length > 20, id);
});
test('you meet them from the menu and nowhere else', () => {
  const is = (id: string) => !!LEGEND_BY[id];
  assert.ok(!FISH.some((f) => is(f.id)));
  for (const s of SPOTS) {
    assert.ok(!rivalTeam(newAngler(), s.id).team.some((m) => is(m.sp)), s.id);
    for (let day = 0; day < 4; day++) assert.ok(!duels({ ...newAngler(), clock: day * 1440 + 600 }, s.id).some((d) => d.team.some((m) => is(m.sp))), s.id);
  }
  for (let i = 0; i < 60; i++) assert.ok(!randomTeam(6, new Rng(i)).some((m) => is(m.sp)));
  for (const l of LEGENDS) for (let i = 0; i < 6; i++) {
    const t = borrow(l, i);
    assert.ok(t.length === 6 && new Set(t.map((m) => m.sp)).size === 6 && !t.some((m) => is(m.sp) || m.sp === l.of.id), l.id);
  }
});
test('a broken health bar: full health, no stat changes, no status, a free move, and never two bars at once', () => {
  const l = LEGEND_BY['the-duchess'], me = mk('great-white', ['slingjaw', 'stalk']), foe = one(l.id, { hp: 1, st: 'par' });
  const b = new Battle([me], [foe], { seed: 3 });
  const e = play(b, [[M(1), M(3)], [M(0), M(3)]]), bar = e.filter((x) => x.t === 'bar');
  assert.equal(bar.length, 1);
  assert.equal(foe.bars, l.bars - 2); assert.equal(foe.hp, maxHp(foe)); assert.equal(foe.st, null);
  assert.equal(b.sides[0].v.boosts.atk, 0); assert.ok(b.sides[1].v.boosts.atk > 0, 'it stalks');
  assert.deepEqual(foe.wise, ['slingjaw']); assert.match(text(e), /will remember Slingjaw!/);
  const now = b.damage(0, MOVES['slingjaw']).dmg; foe.wise = [];
  assert.ok(Math.abs(b.damage(0, MOVES['slingjaw']).dmg / now - 2) < 0.1, 'half as strong the next time');
  assert.match(text(e), /The Duchess is not done yet!/); assert.match(text(e), /All stat changes are gone!/);
  assert.equal(b.over, null);
});
test('a whole legend teaches no more than one ordinary fish of its size', () => {
  const learn = (foe: Mon): number => { const me = mk('great-white', ['slingjaw']), was = me.xp; play(new Battle([me], [foe], { seed: 3, xp: true }), [[M(0), M(3)]]); return me.xp - was; };
  const all = learn(one('the-duchess', { hp: 1, bars: 0 })), n = LEGEND_BY['the-duchess'].bars, bar = learn(one('the-duchess', { hp: 1 }));
  assert.ok(bar > 0 && Math.abs(bar - all) <= 1);
  const like = makeMon('largemouth-bass', LEGEND_BY['the-duchess'].lv, { moves: [0, 1, 2, 3].map(() => ({ id: 'lip-lock', pp: 9 })), hp: 1 });
  const usual = learn(like);
  assert.ok(all * n < usual * 1.3 + n, `${all} x ${n}, ${usual}`);
});
test('the last health bar ends it', () => {
  const foe = one('the-duchess', { hp: 1, bars: 0 }), b = new Battle([mk('great-white', ['slingjaw'])], [foe], { seed: 3 }), e = play(b, [[M(0), M(3)]]);
  assert.equal(b.over, 0); assert.match(text(e), /swims away/); assert.equal(e.filter((x) => x.t === 'bar').length, 0);
});
test('own moves: a bass remembers, a shark waits until you are weak', () => {
  const hit = (sp: string, mv: string, mine: Choice[], hp = 1): number => { // average damage of its last hit, over many seeds
    let n = 0;
    for (let i = 0; i < 40; i++) {
      const me = mk('wels-catfish', ['stalk', 'silt-storm']), b = new Battle([me], [mk(sp, [mv])], { seed: i });
      me.hp = Math.round(maxHp(me) * hp);
      const hits = play(b, mine.map((c): Answer => [c, M(0)])).flatMap((x) => ((x.t === 'hit' || x.t === 'hurt') && x.side === 0 ? [x.hp] : []));
      n += (hits.at(-2) ?? Math.round(maxHp(me) * hp)) - hits.at(-1)!;
    }
    return n / 40;
  };
  const varied = hit('largemouth-bass', 'seen-it-before', [M(0), M(1)]), same = hit('largemouth-bass', 'seen-it-before', [M(0), M(0)]);
  assert.ok(same > varied * 1.5, `${varied} ${same}`);
  const fit = hit('smallmouth-bass', 'bite-and-wait', [M(0)]), weak = hit('smallmouth-bass', 'bite-and-wait', [M(0)], 0.49);
  assert.ok(weak > fit * 1.4, `${fit} ${weak}`);
});
test('one you have beaten keeps up with your fish, and is never easier than before', () => {
  const l = LEGEND_BY['old-iron'], team = (lv: number) => [makeMon('bluegill', lv), makeMon('guppy', lv)];
  assert.equal(levelOf(l, team(90)), l.lv);
  assert.equal(levelOf(l, team(20), true), l.lv);
  assert.equal(levelOf(l, team(80), true), 80 + l.lv - l.fit);
  assert.ok(levelOf(l, team(100), true) <= 100);
});
test('battles with legends finish, and the same choices give the same battle', () => {
  const run = (id: string, seed: number): string => {
    const l = LEGEND_BY[id], ai = new Rng(seed), b = new Battle(borrow(l, seed), [summon(l)], { seed, xp: true }), g = b.run(), out: string[] = [];
    let e = g.next([null, null]);
    for (let i = 0; !e.done && i < 20000; i++) {
      out.push(JSON.stringify(e.value));
      const v = e.value;
      e = g.next(v.t !== 'ask' ? [null, null] : v.kind === 'switch' ? [v.who[0] ? { k: 'switch', i: b.bench(0)[0] } : null, null] : [v.who[0] ? chooseAI(b, 0, 1, ai) : null, v.who[1] ? chooseAI(b, 1, SMART, ai, l.style) : null]);
    }
    assert.ok(e.done && b.over !== null && b.turn < 200, `${id}: ${b.turn} turns`);
    const m = b.mon(1); assert.ok((m.bars ?? 0) >= 0 && m.hp <= maxHp(m));
    return out.join('\n');
  };
  for (const [i, l] of LEGENDS.entries()) for (let k = 0; k < 3; k++) run(l.id, i * 10 + k);
  assert.equal(run('urucum', 5), run('urucum', 5));
});
