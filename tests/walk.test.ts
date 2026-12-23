import assert from 'node:assert/strict';
import { test } from 'node:test';
import { beatRival, isOpen, newAngler, type Angler } from '../src/battle/fishing.ts';
import { arrive, boardOf, enter, leads, meets, route, shore } from '../src/battle/walk.ts';
import { PLACES } from '../src/data/places.ts';
import { GATHER, SPOTS, SPOT_BY } from '../src/data/tackle.ts';
import { AREA, AREAS, STEP, board, free, inside, placeAt, rivalAt, shopDoor, tile, under, wet, who, type Board, type Dir } from '../src/data/world.ts';
import { SPAN } from '../src/gfx/land.ts';

type P = { x: number; y: number };
const walk = (from: P, way: Dir[]): P => way.reduce((p, d) => ({ x: p.x + STEP[d][0], y: p.y + STEP[d][1] }), { x: from.x, y: from.y });
const reach = (b: Board, from: P, to: P): boolean => { const e = walk(from, route(b, from, to.x, to.y)); return e.x === to.x && e.y === to.y; };
const both = AREAS.flatMap((a) => (a.gate ? [false, true] : [true]).map((o) => board(a.id, o))), name = (b: Board): string => `${b.area.id}${b.open ? '' : ' (shut)'}`;

test('every area is one square map with whole trees, houses and logs', () => {
  for (const b of both) {
    const ok = '.",*+#:=wkdSFTbOcXGUHChjM~Wolrg' + 'nmLpiDBs';
    b.rows.forEach((r, y) => { assert.equal(r.length, b.cols, `${name(b)} row ${y}`); for (const k of r) assert.ok(ok.includes(k), `${name(b)} row ${y}: ${k}`); });
    for (let y = 0; y < b.rows.length; y++) for (let x = 0; x < b.cols; x++) {
      const k = b.rows[y][x], [w, h] = SPAN[k] ?? [1, 1];
      if (k === 'T') { for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) assert.equal(tile(b, (x & ~1) + i, (y & ~1) + j), 'T', `half a tree at ${x},${y} in ${name(b)}`); continue; }
      if (w === 1 || tile(b, x - 1, y) === k || (y && tile(b, x, y - 1) === k)) continue;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) assert.equal(b.rows[y + j]?.[x + i], k, `${k} at ${x},${y} in ${name(b)}`);
    }
  }
});
test('the areas follow the waters, and each has all of its places', () => {
  AREAS.forEach((a, i) => {
    assert.equal(a.id, SPOTS[i].id);
    assert.deepEqual(a.places.map((p) => p.id), PLACES[a.id].map((p) => p.id));
    const last = i === AREAS.length - 1;
    assert.equal(a.exits.some((e) => e.to === AREAS[i + 1]?.id), !last); assert.equal(!!a.end, last);
  });
});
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
    const r = rivalAt(b), front = { x: r.x + STEP[r.dir][0], y: r.y + STEP[r.dir][1] }, back = { down: 'up', up: 'down', left: 'right', right: 'left' } as const;
    assert.ok(reach(b, start, front), `the rival in ${name(b)}`); assert.equal(meets(b, { ...front, dir: back[r.dir] }), -1); assert.equal(tile(b, r.x, r.y) !== '.', !b.open || !area.gate, `the rival stands in the way in ${name(b)}`);
    for (const e of area.exits) assert.equal(reach(b, start, { x: e.box[0], y: e.box[1] }), b.open || e.to !== AREAS[AREAS.indexOf(area) + 1]?.id, `${name(b)} to ${e.to}`);
  }
  assert.equal(new Set(AREAS.flatMap((a) => a.people.map((p) => `${a.id}${p.x},${p.y}`))).size, AREAS.length * 3);
});
test('the anglers stand at different places', () => { for (const a of AREAS) assert.equal(new Set(a.people.map((p) => placeAt(board(a.id, true), p.x, p.y))).size, 3, a.id); });
test('every rival keeps the next area shut until they are beaten', () => {
  for (const a of AREAS.slice(0, -1)) assert.ok(a.gate && a.rival.aside, a.id);
  const a = newAngler();
  for (let i = 0; i < AREAS.length - 1; i++) {
    const { id } = AREAS[i], next = AREAS[i + 1].id, out = AREA[id].exits.find((e) => e.to === next)!, can = () => { const b = boardOf(a, id); return reach(b, b.area.start, { x: out.box[0], y: out.box[1] }); };
    assert.ok(!can() && !isOpen(a, next), id); beatRival(a, id); assert.ok(can() && isOpen(a, next), id);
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
    for (const [id, l] of Object.entries(area.finds)) for (const [x, y] of l) { assert.ok(reach(b, area.start, { x, y }), `${id} at ${x},${y} in ${name(b)}`); assert.notEqual(tile(b, x, y + 1), 'T', `${id} at ${x},${y} in ${name(b)} is hidden by a tree`); }
  }
});
test('walking goes round what is in the way, and stops short of what cannot be reached', () => {
  const b = board('pond', true), way = route(b, { x: 7, y: 30 }, 27, 23);
  assert.ok(way.length >= 27); let p = { x: 7, y: 30 }; for (const d of way) { p = walk(p, [d]); assert.ok(free(b, p.x, p.y)); }
  const e = walk({ x: 9, y: 13 }, route(b, { x: 9, y: 13 }, 17, 26)); assert.ok(free(b, e.x, e.y) && e.x === 13);
  assert.ok(!free(b, -1, 14) && !free(b, 36, 14) && SPOT_BY.pond);
});
test('the tackle shop has one door', () => { const b = board('pier', true); assert.ok(shopDoor(b, 21, 10) && shopDoor(b, 22, 10) && !shopDoor(b, 20, 10) && !shopDoor(b, 23, 10) && !shopDoor(b, 21, 9)); });
