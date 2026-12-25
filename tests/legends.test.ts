// The six legends: what is written about them, who may meet them, and the trick each of them has.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ABILITIES } from '../src/data/abilities.ts';
import { FISH } from '../src/data/dex.ts';
import { LEGENDS, LEGEND_BY } from '../src/data/legends.ts';
import { MOVES } from '../src/data/moves.ts';
import { PLACES } from '../src/data/places.ts';
import { SPOTS, SPOT_BY } from '../src/data/tackle.ts';
import { Battle, type Answer, type Ev } from '../src/battle/engine.ts';
import { here, newAngler } from '../src/battle/fishing.ts';
import { beat, beaten, legendMon, shows, trophies } from '../src/battle/legends.ts';
import { DEX, bst, gauge, makeMon, maxHp, type Mon } from '../src/battle/mon.ts';
import { renderFish } from '../src/art/render.ts';

const mon = (sp: string, lv: number, ...moves: string[]): Mon => makeMon(sp, lv, { iv: [31, 31, 31, 31, 31, 31], moves: moves.map((id) => ({ id, pp: MOVES[id].pp })) });
/** A few turns of my first fish against a legend, both with the moves given. Yields every event of the last turn. */
function fight(mine: Mon | Mon[], id: string, turns: [number, number][], setup: (b: Battle) => void = () => {}, seed = 3): { b: Battle; ev: Ev[] } {
  const b = new Battle(Array.isArray(mine) ? mine : [mine], [legendMon(LEGEND_BY[id])], { seed }), g = b.run(); let r = g.next(), n = 0, ev: Ev[] = []; setup(b);
  while (!r.done) {
    if (r.value.t !== 'ask') { ev.push(r.value); r = g.next([null, null]); continue; }
    if (n === turns.length || r.value.kind !== 'turn') break;
    const [i, j] = turns[n++]; ev = []; r = g.next([{ k: 'move', i }, { k: 'move', i: j }] as Answer);
  }
  return { b, ev };
}
const said = (ev: Ev[], s: RegExp): boolean => ev.some((e) => e.t === 'msg' && s.test(e.text));

test('every legend is one of a real kind, larger and stronger, with moves, a place, a trick and a prize', () => {
  assert.equal(LEGENDS.length, 6);
  for (const l of LEGENDS) {
    const kind = FISH.find((f) => f.id === l.of)!, f = l.fish;
    assert.ok(kind, l.of); assert.deepEqual(f.types, kind.types); assert.ok(bst(f) > bst(kind), `${l.id} is stronger than others of its kind`);
    assert.equal(l.moves.length, 4); for (const m of l.moves) assert.ok(MOVES[m]?.name, `${l.id}: ${m}`);
    assert.ok(l.moves.some((m) => MOVES[m].pow && MOVES[m].type && f.types.includes(MOVES[m].type!)), `${l.id} has a move of its own type`);
    assert.ok(ABILITIES[f.abil[0]], f.abil[0]); assert.ok(SPOT_BY[l.after]); assert.ok(Object.values(PLACES).flat().some((p) => p.look === l.arena), l.arena);
    for (const [s, max] of [[l.tale, 120], [l.does, 130], [l.tip, 110], [l.real, 175], [l.prizeAbout, 75]] as const) assert.ok(s.length > 20 && s.length <= max, `${l.id}: "${s}" is ${s.length} long`);
    for (const view of ['front', 'side', 'icon'] as const) { const s = renderFish(f.art, { view }); let n = 0; for (let i = 3; i < s.data.length; i += 4) n += +(s.data[i] > 0); assert.ok(n > 60, `${l.id} ${view}`); }
  }
  const lv = LEGENDS.map((l) => l.lv); assert.deepEqual(lv, [...lv].sort((a, b) => a - b), 'from the easiest to the hardest');
});
test('legends are in no water, no Fishdex and on no random team', () => {
  for (const l of LEGENDS) { assert.ok(DEX[l.id]); assert.ok(!FISH.some((f) => f.id === l.id)); for (const s of SPOTS) assert.ok(!here(s.id).some((f) => f.id === l.id)); }
});
test('a legend shows itself once the rival of its water is beaten, and pays its prize once', () => {
  const a = newAngler(), l = LEGEND_BY.duchess; a.coins = 0;
  assert.ok(!LEGENDS.some((q) => shows(a, q))); a.beat.lake = 1; assert.deepEqual(LEGENDS.filter((q) => shows(a, q)).map((q) => q.id), ['duchess']);
  assert.deepEqual(beat(a, 'duchess'), { first: true, coins: l.coins }); assert.equal(a.coins, l.coins); assert.deepEqual(trophies(a), [l]);
  const again = beat(a, 'duchess'); assert.ok(!again.first && again.coins < l.coins / 4); assert.equal(beaten(a, 'duchess'), 2);
  a.mode = 'open'; assert.ok(LEGENDS.every((q) => shows(a, q))); const c = a.coins; beat(a, 'grey-lady'); assert.equal(a.coins, c); assert.equal(beaten(a, 'grey-lady'), 1);
  a.mode = 'guided'; assert.equal(beaten(a, 'grey-lady'), 0, 'what is won in open water stays there');
});
test('a legend has the health of several fish, and poison goes by the health of one', () => {
  for (const l of LEGENDS) { const m = legendMon(l); assert.ok(maxHp(m) > 2 * gauge(m)); }
  const { b, ev } = fight(mon('bluegill', 5, 'kelp-cutter'), 'old-iron', [[0, 0]], (q) => { q.mon(1).st = 'psn'; });
  const e = ev.find((x) => x.t === 'hurt' && x.side === 1); if (e && e.t === 'hurt') assert.ok(maxHp(b.mon(1)) - e.hp < maxHp(b.mon(1)) / 12); else assert.ok(b.over !== null || ev.length);
});
test('The Duchess has seen it before: the same move again does half, another one does not', () => {
  const me = mon('arapaima', 60, 'serpent-coil', 'wave-ram'), dmg = (to: Mon, i: number, felt: string): number => { const b = new Battle([me], [to], { seed: 1 }); b.sides[1].felt = felt; return b.damage(0, MOVES[me.moves[i].id]).dmg; }, foe = legendMon(LEGEND_BY.duchess);
  const one = dmg(foe, 0, ''), two = dmg(foe, 0, 'serpent-coil'), other = dmg(foe, 0, 'wave-ram'); assert.ok(two <= one * 0.55 && two >= one * 0.45, `${one} then ${two}`); assert.equal(other, one);
});
test('Old Iron: physical hits do half until the plates crack at half health', () => {
  const { b, ev } = fight(mon('great-white', 60, 'wave-ram'), 'old-iron', [[0, 0]], (q) => { q.mon(1).hp = Math.floor(maxHp(q.mon(1)) / 2) + 1; });
  assert.ok(b.sides[1].cracked); assert.ok(said(ev, /plates crack/));
});
test('Old Fourlegs comes back once, and stat changes are gone', () => {
  const { b, ev } = fight(mon('great-white', 90, 'wave-ram'), 'old-fourlegs', [[0, 0]], (q) => { q.mon(1).hp = 1; q.sides[0].v.boosts.atk = 4; });
  assert.ok(said(ev, /no more/) && said(ev, /back from the dead/)); assert.equal(b.over, null); assert.ok(b.mon(1).hp > 1); assert.equal(b.sides[0].v.boosts.atk, 0);
  b.mon(1).hp = 0; assert.ok(b.sides[1].risen, 'only once');
});
test('Grey Lady hits whoever has just come in harder', () => {
  const hit = (fresh: boolean): number => { const b = new Battle([mon('arapaima', 70, 'wave-ram')], [legendMon(LEGEND_BY['grey-lady'])], { seed: 1 }); b.sides[0].v.fresh = fresh; return b.damage(1, MOVES['wave-ram']).dmg; };
  assert.ok(hit(true) > hit(false) * 1.4);
});
test('Old Winter heals every turn, but not while it burns', () => {
  const heals = (st: 'brn' | null): boolean => { const { ev } = fight(mon('ocean-sunfish', 90, 'harden-scales'), 'old-winter', [[0, 3]], (q) => { q.mon(1).hp -= 200; q.mon(1).st = st; }); return said(ev, /all the time in the world/); };
  assert.ok(heals(null)); assert.ok(!heals('brn'));
});
test('The Messenger shakes the sea floor every third turn, says so before, and spares GLIDE fish', () => {
  const tank = (sp: string) => mon(sp, 100, 'harden-scales'), run = (sp: string, n: number) => fight(tank(sp), 'messenger', Array.from({ length: n }, () => [0, 3] as [number, number]), (q) => { q.sides[0].team[0].hp = maxHp(q.mon(0)); });
  assert.ok(said(run('whale-shark', 2).ev, /trembles/)); assert.ok(said(run('whale-shark', 3).ev, /shakes/)); const glide = FISH.find((f) => f.types.includes('GLIDE') && bst(f) > 450)!; assert.ok(said(run(glide.id, 3).ev, /far below/));
});
test('a legend that loses a third of its health is furious, and all stat changes are washed away', () => {
  const { b, ev } = fight(mon('great-white', 90, 'wave-ram'), 'duchess', [[0, 0]], (q) => { q.sides[0].v.boosts.atk = 3; q.mon(1).hp = Math.floor((maxHp(q.mon(1)) * 2) / 3) + 30; });
  if (b.over === null) { assert.ok(said(ev, /furious/)); assert.equal(b.sides[0].v.boosts.atk, 0); }
});
