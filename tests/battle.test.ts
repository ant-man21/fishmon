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
