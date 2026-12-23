import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bestSwitch, chooseAI } from '../src/battle/ai.ts';
import { Battle, type Answer, type Choice, type Ev } from '../src/battle/engine.ts';
import { makeMon, maxHp, type Mon } from '../src/battle/mon.ts';
import { Rng } from '../src/battle/rng.ts';
import { randomTeam } from '../src/battle/teams.ts';
import { MOVES } from '../src/data/moves.ts';

const mk = (sp: string, moves: string[], o: Partial<Mon> = {}) => makeMon(sp, 50, { moves: moves.map((id) => ({ id, pp: MOVES[id].pp })), ...o });
const M = (i = 0): Choice => ({ k: 'move', i }), S = (i: number): Choice => ({ k: 'switch', i });
/** Plays the given turns and returns everything that happened. */
function play(b: Battle, turns: Answer[], switches: Answer[] = []): Ev[] {
  const out: Ev[] = [], g = b.run();
  let r = g.next([null, null]);
  while (!r.done) {
    out.push(r.value);
    if (r.value.t !== 'ask') { r = g.next([null, null]); continue; }
    const a = r.value.kind === 'turn' ? turns.shift() : switches.shift() ?? [null, null];
    if (!a) break;
    r = g.next(a);
  }
  return out;
}
const text = (e: Ev[]) => e.flatMap((x) => (x.t === 'msg' ? [x.text] : [])).join('\n');

test('type matchups change the damage and the message', () => {
  const b = new Battle([mk('rainbow-trout', ['rogue-wave'])], [mk('oscar', ['tail-smack'])], { seed: 1 });
  assert.equal(b.damage(0, MOVES['rogue-wave']).eff, 2);
  assert.match(text(play(b, [[M(), M()]])), /super effective/);
});
test('a type with no effect does nothing', () => {
  const b = new Battle([mk('electric-eel', ['shock-pulse'])], [mk('wels-catfish', ['mud-puff'])], { seed: 1 });
  play(b, [[M(), M()]]);
  assert.equal(b.mon(1).hp, maxHp(b.mon(1)));
});
test('faster fish go first, priority goes before that', () => {
  const order = (mv: string) => play(new Battle([mk('greenland-shark', [mv])], [mk('sailfish', ['wing-slap'])], { seed: 3 }), [[M(), M()]]).flatMap((e) => (e.t === 'move' ? [e.side] : []));
  assert.equal(order('lightless-lunge')[0], 1);
  assert.equal(order('cold-snap')[0], 0);
});
test('burn, bad poison and leftovers tick at the end of the turn', () => {
  const b = new Battle([mk('ocean-sunfish', ['harden-scales'], { st: 'tox', abil: 'thick-slime' })], [mk('humphead-wrasse', ['mucus-cocoon'], { st: 'brn', item: 'krill-ration' })], { seed: 5 });
  const top0 = maxHp(b.mon(0)), top1 = maxHp(b.mon(1));
  play(b, [[M(), M()], [M(), M()]]);
  assert.equal(top0 - b.mon(0).hp, Math.floor(top0 / 16) + Math.floor((top0 * 2) / 16));
  assert.ok(b.mon(1).hp >= top1 - Math.floor(top1 / 16) * 2);
});
test('switching works, hazards hurt, and Glide fish float over urchins', () => {
  const b = new Battle([mk('koi', ['fin-tap']), mk('chinook-salmon', ['tide-slap']), mk('giant-manta', ['wing-slap'])], [mk('humphead-wrasse', ['urchin-field'])], { seed: 2 });
  play(b, [[M(), M()], [S(1), M()], [S(2), M()]]);
  assert.ok(b.sides[0].team[1].hp < maxHp(b.sides[0].team[1]));
  assert.equal(b.sides[0].team[2].hp, maxHp(b.sides[0].team[2]));
});
test('ambush moves fail against status moves', () => {
  const t = text(play(new Battle([mk('largemouth-bass', ['weedbed-ambush'])], [mk('koi', ['bait-ball'])], { seed: 2 }), [[M(), M()]]));
  assert.match(t, /moment had passed/);
});
test('two-turn moves dodge, then hit', () => {
  const b = new Battle([mk('summer-flounder', ['bottom-burrow'])], [mk('koi', ['wave-ram'])], { seed: 9 });
  const e = play(b, [[M(), M()], [M(), M()], [M(), M()]]);
  assert.ok(e.some((x) => x.t === 'hit' && x.side === 1));
});
test('Vacuum Maw heals the bass', () => {
  const b = new Battle([mk('largemouth-bass', ['vacuum-maw'], { hp: 30 })], [mk('ocean-sunfish', ['harden-scales'])], { seed: 4 });
  play(b, [[M(), M()]]);
  assert.ok(b.mon(0).hp > 30);
});
test('on the road, fish far ahead learn little', () => {
  const learnt = (lv: number, xp: true | 'road'): number => { const a = makeMon('northern-pike', lv), was = a.xp; const b = new Battle([a], [makeMon('neon-tetra', 40, { hp: 1 })], { seed: 1, xp }), g = b.run(); for (let r = g.next(); !r.done;) r = r.value.t === 'ask' ? g.next([{ k: 'move', i: 0 }, { k: 'move', i: 0 }]) : g.next(); return (a.xp - was) / ((lv + 1) ** 3 - lv ** 3); };
  assert.equal(learnt(40, 'road'), learnt(40, true)); assert.equal(learnt(35, 'road'), learnt(35, true), 'catching up is as fast as ever');
  assert.ok(learnt(50, 'road') < learnt(50, true) * 0.4 && learnt(50, 'road') < learnt(45, 'road') && learnt(50, 'road') > 0);
});
test('experience raises levels', () => {
  const a = makeMon('bluegill', 12), b = new Battle([a], [makeMon('neon-tetra', 14, { hp: 1 })], { seed: 1, xp: true });
  play(b, [[M(), M()], [M(), M()], [M(), M()], [M(), M()]]);
  assert.ok(a.lv > 12 || a.xp > 12 ** 3);
});
test('two fish with no moves left still finish the battle', () => {
  const empty = () => { const m = makeMon('white-sturgeon', 43, { item: 'krill-ration' }); for (const v of m.moves) v.pp = 0; return m; };
  const b = new Battle([empty()], [empty()], { seed: 3 });
  play(b, Array.from({ length: 20 }, () => [M(), M()] as Answer));
  assert.ok(b.over !== null);
});
const shoal = { abil: 'shoalmate' };
test('two Shoalmates both strike when they trade places, harder the more there are', () => {
  const go = (o: Partial<Mon>, extra = 0) => {
    const b = new Battle([mk('yellow-perch', ['fin-tap'], o), mk('white-bass', ['fin-tap'], o), ...Array.from({ length: extra }, () => mk('golden-shiner', ['fin-tap'], o))], [mk('ocean-sunfish', ['harden-scales'])], { seed: 4 });
    const e = play(b, [[S(1), M()]]);
    return { b, hits: e.filter((x) => x.t === 'hit' && x.side === 1).length, left: b.mon(1).hp };
  };
  assert.equal(go({ abil: 'steadfast' }).hits, 0);
  assert.equal(go(shoal).hits, 2);
  assert.equal(go(shoal).b.sides[0].active, 1);
  assert.ok(go(shoal, 2).left < go(shoal).left);
});
test('an ABYSS fish does not feel a shoal, and urchins hurt it at every trade', () => {
  const b = new Battle([mk('yellow-perch', ['fin-tap'], shoal), mk('white-bass', ['fin-tap'], shoal)], [mk('pelican-eel', ['urchin-field'])], { seed: 4 });
  play(b, [[M(), M()], [S(1), M()], [S(0), M()]]);
  assert.equal(b.mon(1).hp, maxHp(b.mon(1)));
  assert.ok(b.sides[0].team.every((m) => m.hp < maxHp(m)));
});
test('Flash Turn brings in a Shoalmate that strikes too', () => {
  const b = new Battle([mk('yellow-perch', ['flash-turn'], shoal), mk('white-bass', ['fin-tap'], shoal)], [mk('ocean-sunfish', ['harden-scales'])], { seed: 4 });
  assert.equal(play(b, [[M(), M()]], [[S(1), null]]).filter((x) => x.t === 'hit' && x.side === 1).length, 2);
});
test('boosts can be wiped out, punished, passed on or forced out', () => {
  const foe = () => mk('ocean-sunfish', ['harden-scales']);
  let b = new Battle([mk('koi', ['slack-tide'])], [foe()], { seed: 2 });
  play(b, [[M(), M()], [M(), M()]]); // the slow sunfish hardens after the first, the second wipes it out, then it hardens again
  assert.equal(b.sides[1].v.boosts.def, 2);
  b = new Battle([mk('northern-pike', ['show-off-snap'])], [foe()], { seed: 2 });
  const plain = b.damage(0, MOVES['show-off-snap']).dmg; b.sides[1].v.boosts.spe = 2;
  assert.ok(b.damage(0, MOVES['show-off-snap']).dmg > plain * 1.5);
  b.sides[1].v.boosts.spe = 6; b.sides[1].v.boosts.atk = 6; const top = b.damage(0, MOVES['show-off-snap']).dmg;
  assert.ok(top < plain * 2.5, 'but there is a limit');
  b = new Battle([mk('koi', ['bait-ball', 'lead-change']), mk('goldfish', ['fin-tap'])], [foe()], { seed: 2 });
  play(b, [[M(), M()], [M(1), M()]], [[S(1), null]]);
  assert.equal(b.sides[0].active, 1);
  assert.equal(b.sides[0].v.boosts.def, 1);
  b = new Battle([mk('smallmouth-bass', ['chase-off'])], [foe(), foe()], { seed: 2 });
  play(b, [[M(), M()]]);
  assert.equal(b.sides[1].active, 1);
  assert.equal(b.sides[1].v.boosts.def, 0);
});
test('a provoked fish can only attack, for three turns', () => {
  const b = new Battle([mk('sailfish', ['provoke', 'updraft'])], [mk('ocean-sunfish', ['harden-scales', 'fin-tap'])], { seed: 2 });
  const t = text(play(b, [[M(), M()]]));
  assert.match(t, /too angry for Harden Scales/);
  assert.deepEqual(b.usable(1), [1]);
  assert.equal(b.sides[1].v.boosts.def, 0);
  play(b, []);
  const c = new Battle([mk('sailfish', ['provoke', 'updraft'])], [mk('ocean-sunfish', ['harden-scales', 'fin-tap'])], { seed: 2 });
  assert.match(text(play(c, [[M(), M()], [M(1), M()], [M(1), M()], [M(1), M()]])), /calmed down[^]*used Harden Scales/);
});
test('mud swallows a shock and plate stops poison, also from status moves', () => {
  for (const [a, mv, d] of [['electric-eel', 'numbing-field', 'wels-catfish'], ['red-lionfish', 'tetrodotoxin', 'alligator-gar']]) {
    const b = new Battle([mk(a, [mv])], [mk(d, ['harden-scales'])], { seed: 3 });
    play(b, [[M(), M()], [M(), M()]]);
    assert.equal(b.mon(1).st, null, mv);
  }
});
test('repeat one attack and somebody who watches brings in a fish that shrugs it off', () => {
  let read = 0;
  for (let i = 0; i < 20; i++) {
    const b = new Battle([mk('electric-eel', ['shock-pulse'])], [mk('blue-marlin', ['tail-smack']), mk('wels-catfish', ['tail-smack'])], { seed: i });
    b.sides[0].v.last = 'shock-pulse'; b.sides[0].v.run = 2;
    const c = chooseAI(b, 1, 1, new Rng(i), 'reader');
    if (c.k === 'switch' && c.i === 1 && c.read) read++;
  }
  assert.ok(read >= 10, `${read} of 20`);
});
test('the computer swaps once for every fish it meets, then stays and fights until you change yours', () => {
  const rng = new Rng(5); let swaps = 0;
  for (let i = 0; i < 240; i++) {
    const level = i % 16 ? 1 : 2, b = new Battle(randomTeam(4, rng), randomTeam(4, rng), { seed: i }), g = b.run(); let free = true;
    for (let r = g.next(); !r.done;) {
      const e = r.value;
      if (e.t === 'send') { if (e.side === 0) free = true; } // the player brings another fish
      if (e.t === 'msg' && e.text.includes('Foe') && e.text.includes('dragged out')) free = true; // the player threw this one in
      if (e.t !== 'ask') { r = g.next(); continue; }
      const me = !e.who[0] ? null : e.kind === 'switch' ? S(bestSwitch(b, 0, rng, 1)) : i % 2 && b.bench(0).length && !b.trapped(0) && rng.next() < 0.2 ? S(rng.pick(b.bench(0))) : ({ k: 'move', i: b.usable(0)[0] ?? 0 } as const);
      const foe = !e.who[1] ? null : e.kind === 'turn' ? chooseAI(b, 1, level, rng) : S(bestSwitch(b, 1, rng, level));
      if (e.kind === 'turn' && foe?.k === 'switch' && !b.duo(1, foe.i) && b.usable(1).length) { swaps++; assert.ok(free && !b.sides[1].settled, `battle ${i}, turn ${b.turn}`); free = false; }
      r = g.next([me, foe]);
    }
  }
  assert.ok(swaps > 60, `${swaps} swaps`);
  const after = (...turns: Answer[]) => { const b = new Battle([mk('taimen', ['harden-scales']), mk('bluegill', ['harden-scales'])], [mk('bonefish', ['harden-scales']), mk('common-snook', ['harden-scales'])], { seed: 3 }); play(b, turns); return b.sides[1].settled; };
  assert.ok(after([M(), S(1)]) && after([M(), S(1)], [M(), M()]), 'it came in on purpose, so it stays');
  assert.ok(!after([M(), S(1)], [S(1), M()]) && !after([S(1), S(1)]), 'it may leave once you swap, or if both swapped at once');
});
test('two thousand random battles all finish with a winner and sane numbers', () => {
  const rng = new Rng(77);
  let turns = 0;
  for (let i = 0; i < 2000; i++) {
    const n = i % 3 ? 3 : 6, b = new Battle(randomTeam(n, rng), randomTeam(n, rng), { seed: i, xp: i % 5 === 0 }), g = b.run();
    let r = g.next([null, null]), guard = 0;
    while (!r.done) {
      assert.ok(++guard < 20000, `battle ${i} never ends`);
      for (const s of [0, 1] as const) { const m = b.mon(s); assert.ok(Number.isInteger(m.hp) && m.hp >= 0 && m.hp <= maxHp(m), `battle ${i}: hp ${m.hp}/${maxHp(m)} ${m.sp}`); }
      const e = r.value;
      if (e.t !== 'ask') { r = g.next([null, null]); continue; }
      r = g.next(([0, 1] as const).map((s) => (!e.who[s] ? null : e.kind === 'turn' ? chooseAI(b, s, i % 100 === 0 ? 2 : i % 2, rng) : S(bestSwitch(b, s, rng, i % 3)))) as Answer);
    }
    assert.ok(b.over !== null);
    turns += b.turn;
  }
  assert.ok(turns / 2000 > 6 && turns / 2000 < 40, `average ${turns / 2000} turns`);
});
test('the same seed and choices give the same battle', () => {
  const run = () => { const r = new Rng(5), b = new Battle(randomTeam(3, r), randomTeam(3, r), { seed: 8 }); return JSON.stringify(play(b, Array.from({ length: 8 }, () => [M(1), M(0)] as Answer))); };
  assert.equal(run(), run());
});

test('the weather of a place never runs out, and comes back after a move has changed it', () => {
  const b = new Battle([mk('koi', ['heat-current', 'harden-scales'], { hp: 200 })], [mk('goldfish', ['harden-scales'], { hp: 200 })], { seed: 2, climate: 'rain' }), g = b.run(), seen: string[] = [];
  let e = g.next(); for (let n = 0; n < 9 && !e.done;) { if (e.value.t === 'ask') { seen.push(`${b.weather}${b.weatherT}`); e = g.next([M(n ? 1 : 0), M(0)]); n++; } else e = g.next(); }
  assert.deepEqual(seen, ['rain0', 'sun4', 'sun3', 'sun2', 'sun1', 'rain0', 'rain0', 'rain0', 'rain0']); assert.equal(b.clone(1).rules.climate, 'rain');
});
