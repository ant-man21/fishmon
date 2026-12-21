// Every fish, move and ability is checked here, so a typo in new data fails fast.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FISH } from '../src/data/dex.ts';
import { ABILITIES } from '../src/data/abilities.ts';
import { MOVES, describe } from '../src/data/moves.ts';
import { TRIANGLES, TYPES, eff1 } from '../src/data/types.ts';
import { DEX, bst, extraMoves, learnset } from '../src/battle/mon.ts';
import { renderFish } from '../src/art/render.ts';
import { STYLE } from '../src/scenes/styles.ts';

test('fish data is complete', () => {
  assert.equal(new Set(FISH.map((f) => f.id)).size, FISH.length, 'ids are unique');
  FISH.forEach((f, i) => {
    assert.equal(f.no, i + 1, `${f.id}: Fishdex numbers run without gaps`);
    for (const t of f.types) assert.ok(TYPES.includes(t), `${f.id}: type ${t}`);
    for (const a of f.abil) assert.ok(ABILITIES[a], `${f.id}: ability ${a}`);
    for (const [lv, id] of learnset(f)) { assert.ok(MOVES[id], `${f.id}: move ${id}`); assert.ok(lv >= 1 && lv <= 100, `${f.id}: level for ${id}`); }
    for (const id of extraMoves(f)) assert.ok(MOVES[id], `${f.id}: extra move ${id}`);
    assert.ok(f.learn.includes('@1 '), `${f.id}: knows something at level 1`);
    for (const t of f.types) assert.ok([...learnset(f).map((x) => x[1]), ...extraMoves(f)].some((id) => MOVES[id].type === t && MOVES[id].pow), `${f.id}: has a ${t} attack`);
    if (f.evo) { assert.ok(DEX[f.evo.to], `${f.id}: evolves into ${f.evo.to}`); assert.ok(bst(DEX[f.evo.to]) > bst(f), `${f.id}: gets stronger`); }
    assert.ok(f.dex.length > 40 && f.dex.length < 190, `${f.id}: Fishdex text is ${f.dex.length} long`);
    assert.ok(!/TODO/.test(f.dex), `${f.id}: Fishdex text is written`);
    assert.ok(f.name.length <= 20, `${f.id}: name fits`);
  });
});
test('every type and move is used, and every move has effect text', () => {
  for (const t of TYPES) assert.ok(FISH.some((f) => f.types.includes(t)), t);
  const used = new Set(FISH.flatMap((f) => [...learnset(f).map((x) => x[1]), ...extraMoves(f)]));
  assert.deepEqual(Object.keys(MOVES).filter((id) => id !== 'flop' && !used.has(id)), []);
  const abil = new Set(FISH.flatMap((f) => f.abil));
  assert.deepEqual(Object.keys(ABILITIES).filter((a) => !abil.has(a)), []);
  for (const m of Object.values(MOVES)) assert.ok(describe(m).length > 5, m.id);
});
test('the rock-paper-scissors triangles hold', () => {
  for (const [a, b, c] of TRIANGLES) for (const [x, y] of [[a, b], [b, c], [c, a]] as const) { assert.equal(eff1(x, y), 2, `${x} beats ${y}`); assert.ok(eff1(y, x) < 2, `${y} does not beat ${x}`); }
});
test('every fish draws, fits its canvas and is not blank', () => {
  for (const f of FISH) for (const view of ['front', 'back', 'icon'] as const) {
    const s = renderFish(f.art, { view });
    let n = 0, edge = 0;
    for (let i = 0; i < s.w * s.h; i++) if (s.data[i * 4 + 3]) { n++; const x = i % s.w; if (x === 0 || x === s.w - 1) edge++; }
    assert.ok(n > (view === 'icon' ? 60 : 500), `${f.id} ${view}: ${n} pixels`);
    assert.ok(edge < 8, `${f.id} ${view}: runs off the canvas`);
  }
});
test('every special move animation belongs to a real move', () => { assert.deepEqual(Object.keys(STYLE).filter((id) => !MOVES[id]), []); });
