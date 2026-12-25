import assert from 'node:assert/strict';
import { test } from 'node:test';
import { beatRival, isOpen, newAngler, type Angler } from '../src/battle/fishing.ts';
import { arrive, back, beside, boardOf, enter, facing, leads, meets, onward, route, shore } from '../src/battle/walk.ts';
import { PLACES } from '../src/data/places.ts';
import { GATHER, SPOTS, SPOT_BY } from '../src/data/tackle.ts';
import { AREA, AREAS, STEP, board, free, inside, placeAt, rivalAt, shopDoor, tile, under, wet, who, type Board, type Dir } from '../src/data/world.ts';
import { SPAN, treeOf } from '../src/gfx/land.ts';
import { WILD } from '../src/gfx/wilds.ts';
import { RIVALS } from '../src/data/people.ts';

type P = { x: number; y: number };
const walk = (from: P, way: Dir[]): P => way.reduce((p, d) => ({ x: p.x + STEP[d][0], y: p.y + STEP[d][1] }), { x: from.x, y: from.y });
const reach = (b: Board, from: P, to: P): boolean => { const e = walk(from, route(b, from, to.x, to.y)); return e.x === to.x && e.y === to.y; };
const both = AREAS.flatMap((a) => (a.gate ? [false, true] : [true]).map((o) => board(a.id, o))), name = (b: Board): string => `${b.area.id}${b.open ? '' : ' (shut)'}`;

test('every area is one square map with whole trees, houses and logs', () => {
  for (const b of both) {
    const ok = '.",*+#:=wkdSFTbOcXGUHChjM~WolrgnmLpiDBs' + '[R|-_YIe' + Object.keys(WILD).join('');
    b.rows.forEach((r, y) => { assert.equal(r.length, b.cols, `${name(b)} row ${y}`); for (const k of r) assert.ok(ok.includes(k), `${name(b)} row ${y}: ${k}`); });
    for (let y = 0; y < b.rows.length; y++) for (let x = 0; x < b.cols; x++) {
      const k = b.rows[y][x], [w, h] = SPAN[k] ?? [1, 1];
      if ('TYtu'.includes(k)) { for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) assert.equal(tile(b, (x & ~1) + i, (y & ~1) + j), k, `half a tree at ${x},${y} in ${name(b)}`); if (k === 'Y') assert.ok(b.area.trees?.[1] && treeOf(b, k) !== treeOf(b, 'T'), `no second tree in ${name(b)}`); continue; }
      if (w * h === 1) continue;
      let l = 0, u = 0; while (b.rows[y][x - l - 1] === k) l++; while (b.rows[y - u - 1]?.[x] === k) u++; // several may stand side by side
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) assert.equal(b.rows[y - (u % h) + j]?.[x - (l % w) + i], k, `half of ${k} at ${x},${y} in ${name(b)}`);
    }
  }
});
test('the areas follow the waters, and each has all of its places', () => {
  AREAS.forEach((a, i) => {
    assert.equal(a.id, SPOTS[i].id);
    assert.deepEqual(a.places.map((p) => p.id), PLACES[a.id].map((p) => p.id));
    const next = onward(a.id), last = !next.length;
    assert.deepEqual(a.exits.map((e) => e.to).sort(), [...back(a.id), ...next].map((q) => q.id).sort(), a.id); assert.equal(!!a.end, last, a.id); assert.equal(!!a.gate, !last, a.id);
  });
  assert.deepEqual(onward('pier').map((q) => q.id), ['trout', 'river']); assert.deepEqual(AREAS.filter((a) => a.end).map((a) => a.id), ['frozen', 'flats']);
});
test('where the map ends, people build, and one of them can be asked for the way', () => {
  for (const a of AREAS.filter((q) => q.end)) {
    const b = board(a.id, true), { crew, box } = a.end!;
    assert.ok(crew.length >= 2 && a.end!.say); crew.forEach((q, i) => { assert.equal(who(b, q.x, q.y), 10 + i); assert.ok(!'~T'.includes(tile(b, q.x, q.y))); });
    const p = crew[0], near = { x: p.x + STEP[p.dir][0], y: p.y + STEP[p.dir][1] }, turn = { down: 'up', up: 'down', left: 'right', right: 'left' } as const;
    assert.ok(reach(b, a.start, near), a.id); assert.equal(meets(b, { ...near, dir: turn[p.dir] }), 10); assert.ok(!reach(b, a.start, { x: box[0], y: box[1] + 1 }));
  }
});
test('signs that say something of their own stand where a sign is', () => { for (const a of AREAS) for (const [x, y, say] of a.signs ?? []) { assert.equal(tile(board(a.id, true), x, y), 'S', `${a.id} ${x},${y}`); assert.ok(say.length < 90); } });
test('you can walk to every place, everybody and every exit, and fish where the buttons send you', () => {
  for (const b of both) {
    const { area } = b, start = area.start;
    assert.ok(free(b, start.x, start.y));
    for (const { id, at } of area.places) {
      assert.ok(reach(b, start, at), `${id} in ${name(b)}`); assert.equal(placeAt(b, at.x, at.y), id);
      assert.ok(wet(b, at.x + STEP[at.dir][0], at.y + STEP[at.dir][1]), `no water at ${id}`); assert.equal(shore(b, at), at.dir); assert.equal(meets(b, at), null);
    }
    area.people.forEach((p, n) => {
      assert.ok(under(b, p.x + STEP[p.dir][0], p.y + STEP[p.dir][1]), `angler ${n} in ${name(b)} looks at no water`);
      assert.ok(Object.values(STEP).some(([i, j]) => free(b, p.x + i, p.y + j) && reach(b, start, { x: p.x + i, y: p.y + j })), `angler ${n} in ${name(b)}`);
      assert.equal(who(b, p.x, p.y), n);
    });
    const r = rivalAt(b), front = { x: r.x + STEP[r.dir][0], y: r.y + STEP[r.dir][1] }, turn = { down: 'up', up: 'down', left: 'right', right: 'left' } as const;
    assert.ok(reach(b, start, front), `the rival in ${name(b)}`); assert.equal(meets(b, { ...front, dir: turn[r.dir] }), -1); assert.equal(tile(b, r.x, r.y) !== '.', !b.open || !area.gate, `the rival stands in the way in ${name(b)}`);
    for (const e of area.exits) assert.equal(reach(b, start, { x: e.box[0], y: e.box[1] }), b.open || !onward(area.id).some((q) => q.id === e.to), `${name(b)} to ${e.to}`);
  }
  assert.equal(new Set(AREAS.flatMap((a) => a.people.map((p) => `${a.id}${p.x},${p.y}`))).size, AREAS.length * 3);
});
test('walking up to somebody always ends with you looking at them, also by the water', () => {
  for (const b of both) {
    const all = [...b.area.people, rivalAt(b)], reached = new Set<number>();
    all.forEach((q, i) => {
      for (let y = i % 2; y < b.rows.length; y += 2) for (let x = 0; x < b.cols; x += 3) if (free(b, x, y) && reach(b, b.area.start, { x, y })) {
        const way = route(b, { x, y }, q.x, q.y), at = { ...walk({ x, y }, way), dir: way.at(-1) ?? ('down' as Dir) };
        assert.equal(Math.abs(at.x - q.x) + Math.abs(at.y - q.y), 1, `from ${x},${y} to ${i} in ${name(b)}`);
        assert.equal(meets(b, { ...at, dir: facing(b, at, q) }), who(b, q.x, q.y), `from ${x},${y} to ${i} in ${name(b)}`); reached.add(i);
      }
      // whichever way you look, they are next to you; and a tap on the water turns you to it, so you can still fish there
      for (const d of Object.keys(STEP) as Dir[]) { const at = { x: q.x + STEP[d][0], y: q.y + STEP[d][1], dir: 'up' as Dir }; if (!free(b, at.x, at.y)) continue; for (const dir of Object.keys(STEP) as Dir[]) assert.notEqual(beside(b, { ...at, dir }), null); const s = shore(b, at); if (s) assert.ok(wet(b, at.x + STEP[facing(b, at, { x: at.x + STEP[s][0], y: at.y + STEP[s][1] })][0], at.y + STEP[facing(b, at, { x: at.x + STEP[s][0], y: at.y + STEP[s][1] })][1])); }
    });
    assert.equal(reached.size, all.length, name(b));
  }
});
test('a rival looks the same on the map as on their own page, and all of them differ', () => {
  for (const a of AREAS) assert.equal(RIVALS[a.id].look, a.rival.look, a.id);
  assert.deepEqual(Object.keys(RIVALS).sort(), SPOTS.map((s) => s.id).sort()); assert.equal(new Set(Object.values(RIVALS).map((r) => r.look)).size, SPOTS.length);
  for (const [id, r] of Object.entries(RIVALS)) assert.ok(r.won && r.lost && r.won.length < 90 && r.lost.length < 90, id);
});
test('the skating rink is clear, and snow, cracks and tracks stay on the map', () => {
  for (const a of AREAS) { if (!a.ice) continue; const b = board(a.id, true), [cx, cy, rx, ry] = a.ice.rink, on = (x: number, y: number) => x >= 0 && y >= 0 && x < b.cols && y < b.rows.length;
    for (let y = Math.floor(cy - ry); y < cy + ry; y++) for (let x = Math.floor(cx - rx); x < cx + rx; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 < 1) assert.equal(tile(b, x, y), 'I', `${a.id} ${x},${y}`);
    for (const [x, y] of [...a.ice.snow, ...a.ice.cracks.flat(), ...a.ice.tracks.flat(), ...a.ice.glints]) assert.ok(on(x!, y!), `${a.id} ${x},${y}`); }
});
test('the anglers stand at different places', () => { for (const a of AREAS) assert.equal(new Set(a.people.map((p) => placeAt(board(a.id, true), p.x, p.y))).size, 3, a.id); });
test('every rival keeps what comes next shut until they are beaten', () => {
  const a = newAngler();
  for (const { id, gate, rival } of AREAS) {
    const next = onward(id); if (!next.length) continue;
    assert.ok(gate && rival.aside, id); assert.equal(tile(board(id, true), rival.aside.x, rival.aside.y), '.', id);
    const can = () => { const b = boardOf(a, id); return next.map((q) => { const out = AREA[id].exits.find((e) => e.to === q.id)!; return reach(b, b.area.start, { x: out.box[0], y: out.box[1] }) && isOpen(a, q.id); }); };
    assert.ok(isOpen(a, id) && !can().includes(true), id); beatRival(a, id); assert.ok(!can().includes(false), id);
  }
});
test('leaving an area brings you to the matching edge of the next, and straight back', () => {
  for (const a of AREAS) for (const e of a.exits) for (const [x, y] of [[e.box[0], e.box[1]], [e.box[2], e.box[3]]]) {
    const p = enter(e.to, a.id, { x, y }), b = board(e.to, true), back = b.area.exits.find((q) => q.to === a.id)!;
    assert.ok(free(b, p.x, p.y) && inside(p.x, p.y, back.box), `${a.id} to ${e.to}`); assert.equal(leads(b, p), null);
    assert.equal(leads(b, { ...p, dir: back.dir })?.to, a.id); assert.deepEqual([enter(a.id, e.to, p).x, enter(a.id, e.to, p).y], [x, y]);
    assert.ok(reach(b, p, b.area.start));
  }
});
test('coming back from the water leads to the place you fished, and old saves start at the pond', () => {
  const a: Angler = { ...newAngler(), beat: { pond: 1, creek: 1, lake: 1 } };
  assert.deepEqual(arrive(a), { ...AREA.pond.start, area: 'pond' });
  assert.equal(arrive({ ...a, spot: 'creek' }).area, 'creek'); assert.equal(arrive({ ...a, spot: 'reef' }).area, 'pier'); assert.equal(arrive({ ...a, beat: {}, spot: 'reef' }).area, 'pond'); // never on the map before
  assert.equal(arrive({ ...a, walk: { x: 31, y: 14, dir: 'up' } }).area, 'pond');
  for (const { id, places } of AREAS) for (const p of places) assert.deepEqual(arrive({ ...a, place: { [id]: p.id } }, id), { ...p.at, area: id });
  const here = { x: 11, y: 19, dir: 'right' as Dir, area: 'lake' };
  assert.deepEqual(arrive({ ...a, place: { lake: 'cabin' }, walk: here }, 'lake'), here); assert.deepEqual(arrive({ ...a, walk: here }), here);
  assert.equal(arrive({ ...a, beat: {}, walk: here }).area, 'pond');
  assert.equal(arrive({ ...a, spot: 'reef', walk: here }, 'reef').area, 'lake');
});
test('bait turns up where you can walk, for all that can be gathered there', () => {
  for (const b of both) {
    const { area } = b, kinds = new Set(Object.values(GATHER[area.id]).flatMap((l) => l!.split(' ')));
    assert.deepEqual(Object.keys(area.finds).sort(), [...kinds].sort(), area.id);
    for (const [id, l] of Object.entries(area.finds)) for (const [x, y] of l) { assert.ok(reach(b, area.start, { x, y }), `${id} at ${x},${y} in ${name(b)}`); assert.ok(!'TY'.includes(tile(b, x, y + 1)), `${id} at ${x},${y} in ${name(b)} is hidden by a tree`); }
  }
});
test('walking goes round what is in the way, and stops short of what cannot be reached', () => {
  const b = board('pond', true), way = route(b, { x: 7, y: 30 }, 27, 23);
  assert.ok(way.length >= 27); let p = { x: 7, y: 30 }; for (const d of way) { p = walk(p, [d]); assert.ok(free(b, p.x, p.y)); }
  const e = walk({ x: 9, y: 13 }, route(b, { x: 9, y: 13 }, 17, 26)); assert.ok(free(b, e.x, e.y) && e.x === 13);
  assert.ok(!free(b, -1, 14) && !free(b, 36, 14) && SPOT_BY.pond);
});
test('the tackle shop has one door', () => { const b = board('pier', true); assert.ok(shopDoor(b, 21, 10) && shopDoor(b, 22, 10) && !shopDoor(b, 20, 10) && !shopDoor(b, 23, 10) && !shopDoor(b, 21, 9)); });
