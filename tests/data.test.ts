// Every fish, move and ability is checked here, so a typo in new data fails fast.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { FISH } from '../src/data/dex.ts';
import { ABILITIES } from '../src/data/abilities.ts';
import { HIDDEN, MOVES, describe } from '../src/data/moves.ts';
import { TRIANGLES, WHY, TYPES, eff1 } from '../src/data/types.ts';
import { DEX, bst, extraMoves, learnset } from '../src/battle/mon.ts';
import { fairLevel } from '../src/battle/teams.ts';
import { renderFish } from '../src/art/render.ts';

test('fish data is complete', () => {
  assert.equal(new Set(FISH.map((f) => f.id)).size, FISH.length, 'ids are unique');
  FISH.forEach((f, i) => {
    assert.equal(f.no, i + 1, `${f.id}: Fishdex numbers run without gaps`);
    for (const t of f.types) assert.ok(TYPES.includes(t), `${f.id}: type ${t}`);
    for (const a of f.abil) assert.ok(ABILITIES[a], `${f.id}: ability ${a}`);
    for (const [lv, id] of learnset(f)) { assert.ok(MOVES[id], `${f.id}: move ${id}`); assert.ok(lv >= 1 && lv <= 100, `${f.id}: level for ${id}`); }
    for (const id of extraMoves(f)) assert.ok(MOVES[id], `${f.id}: extra move ${id}`);
    assert.ok(learnset(f).filter(([lv]) => lv <= 5).length >= 2, `${f.id}: knows two moves early on`);
    for (const t of f.types) assert.ok([...learnset(f).map((x) => x[1]), ...extraMoves(f)].some((id) => MOVES[id].type === t && MOVES[id].pow), `${f.id}: has a ${t} attack`);
    assert.ok(f.dex.length > 40 && f.dex.length < 190, `${f.id}: Fishdex text is ${f.dex.length} long`);
    assert.ok(!/TODO/.test(f.dex), `${f.id}: Fishdex text is written`);
    assert.ok(f.name.length <= 20, `${f.id}: name fits`);
  });
});
test('every type and move is used, and every move has effect text', () => {
  for (const t of TYPES) assert.ok(FISH.some((f) => f.types.includes(t)), t);
  const used = new Set(FISH.flatMap((f) => [...learnset(f).map((x) => x[1]), ...extraMoves(f)]));
  assert.deepEqual(Object.keys(MOVES).filter((id) => !HIDDEN.includes(id) && !used.has(id)), []);
  assert.ok(HIDDEN.every((id) => MOVES[id] && !used.has(id)));
  const abil = new Set(Object.values(DEX).flatMap((f) => f.abil)); // the legends have some of their own
  assert.deepEqual(Object.keys(ABILITIES).filter((a) => !abil.has(a)), []);
  for (const m of Object.values(MOVES)) assert.ok(describe(m).length > 5, m.id);
});
test('size decides strength: small fish are weak, giants and top predators are strong', () => {
  const n = (id: string) => bst(DEX[id]);
  for (const id of ['guppy', 'goldfish', 'neon-tetra']) assert.ok(n(id) <= 205, `${id} ${n(id)}`);
  const up = ['guppy', 'bluegill', 'smallmouth-bass', 'largemouth-bass', 'northern-pike', 'arapaima', 'blue-marlin', 'great-white'];
  for (let i = 1; i < up.length; i++) assert.ok(n(up[i]) > n(up[i - 1]), `${up[i]} beats ${up[i - 1]}`);
  assert.ok(n('great-white') - n('bluefin-tuna') < 60, 'a big tuna can hold its own against a shark');
  assert.ok(n('porcupinefish') > n('black-crappie') + 100, 'spines and poison are worth a lot');
  for (const f of FISH) if (f.edge) assert.ok(f.edge[1].length > 15 && f.edge[1].length < 90, `${f.id}: edge text is ${f.edge[1].length} long`);
});
test('in random battles every fish gets a level that makes up for its size', () => {
  for (const f of FISH) { const lv = fairLevel(f); assert.ok(lv >= 25 && lv <= 100, `${f.id} Lv${lv}`); }
  assert.ok(fairLevel(DEX.guppy) > fairLevel(DEX['great-white']) + 20);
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
test('every move has a show of its own', () => { // read as text: the scenes need a browser
  const shows = [...readFileSync(new URL('../src/scenes/shows.ts', import.meta.url), 'utf8').matchAll(/^  \*(?:'([\w-]+)'|([\w-]+))\(q\)/gm)].map((m) => m[1] ?? m[2]);
  assert.deepEqual(shows.filter((id) => !MOVES[id]), [], 'shows without a move'); assert.deepEqual(Object.keys(MOVES).filter((id) => !shows.includes(id)), [], 'moves without a show'); assert.equal(new Set(shows).size, shows.length);
});
test('every strong or useless matchup has a reason to learn it by, and no other does', () => {
  const need = TYPES.flatMap((a) => TYPES.filter((d) => [0, 2].includes(eff1(a, d))).map((d) => `${a}>${d}`));
  assert.deepEqual(Object.keys(WHY).sort(), need.sort());
});
