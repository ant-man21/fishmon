// The people, their styles, and the teams they bring.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chooseAI, bestSwitch } from '../src/battle/ai.ts';
import { duels } from '../src/battle/anglers.ts';
import { challenger, drilled, gather, suits, train } from '../src/battle/crew.ts';
import { Battle, type Answer } from '../src/battle/engine.ts';
import { newAngler, rivalTeam } from '../src/battle/fishing.ts';
import { DEX } from '../src/battle/mon.ts';
import { Rng } from '../src/battle/rng.ts';
import { fairLevel, randomTeam } from '../src/battle/teams.ts';
import { ABILITIES } from '../src/data/abilities.ts';
import { FISH } from '../src/data/dex.ts';
import { MOVES } from '../src/data/moves.ts';
import { FRESH, PEOPLE, SALT, THEMES } from '../src/data/people.ts';
import { STYLES } from '../src/data/styles.ts';
import { SPOTS } from '../src/data/tackle.ts';

test('styles only name things that exist, and enough fish suit each', () => {
  for (const y of Object.values(STYLES)) {
    for (const id of [...y.drill, ...(y.fit.moves ?? [])]) assert.ok(MOVES[id], `${y.id}: ${id}`);
    for (const a of y.fit.abil ?? []) assert.ok(ABILITIES[a], `${y.id}: ${a}`);
    assert.ok(FISH.filter((s) => suits(s, y)).length >= 15, y.id);
    assert.ok(PEOPLE.some((p) => p.style === y.id) , `nobody is a ${y.id}`);
    assert.ok(y.about.length < 80 && y.tip.length < 100, `${y.id}: texts fit`);
  }
});
test('people are complete, and everybody turns up somewhere', () => {
  assert.equal(new Set(PEOPLE.map((p) => p.name)).size, PEOPLE.length);
  for (const p of PEOPLE) {
    assert.ok(STYLES[p.style] && (!p.theme || THEMES[p.theme]) && p.look >= 1 && p.look <= 9, p.name);
    assert.ok(p.name.length <= 21 && p.hi.length <= 78 && p.lost.length <= 60, `${p.name}: texts fit`);
    assert.ok((p.at ?? []).every((id) => SPOTS.some((s) => s.id === id)), p.name);
  }
  for (const t of Object.keys(THEMES)) assert.ok(FISH.filter(THEMES[t].fits).length >= 6, t);
  const seen = new Set<string>();
  for (const s of SPOTS) for (let d = 1; d <= 60; d++) { const a = newAngler(); a.clock = d * 1440; for (const q of duels(a, s.id)) seen.add(q.name); }
  assert.deepEqual(PEOPLE.filter((p) => !seen.has(p.name)).map((p) => p.name), []);
  assert.ok(FRESH.length >= 16 && SALT.length >= 16);
});
test('every day brings three people with three different styles, and fish that suit them', () => {
  for (const s of SPOTS) for (let d = 1; d <= 25; d++) {
    const a = newAngler(); a.clock = d * 1440;
    const l = duels(a, s.id);
    assert.equal(new Set(l.map((q) => q.style)).size, 3, `${s.id}, day ${d}`);
    for (const q of l) {
      assert.ok(q.team.filter((m) => suits(DEX[m.sp], STYLES[q.style])).length >= Math.min(2, q.team.length), `${s.id}: ${q.name}`);
      assert.equal(new Set(q.team.map((m) => m.sp)).size, q.team.length);
      if (q.style === 'schooler') assert.ok(q.team.filter((m) => m.abil === 'shoalmate').length >= 2, `${s.id}: ${q.name}`);
      if (q.theme) assert.ok(q.team.filter((m) => THEMES[q.theme!].fits(DEX[m.sp])).length >= 2, `${s.id}: ${q.name}`);
    }
  }
});
test('drilled moves come from the style, and not too early', () => {
  const rng = new Rng(3);
  for (const y of Object.values(STYLES)) for (const s of FISH) for (const lv of [5, 40]) for (const id of drilled(s, y, lv, rng)) { assert.ok(y.drill.includes(id)); assert.ok(MOVES[id].pow <= 45 + lv * 2); }
  for (const p of PEOPLE) { const team = gather(p, FISH, 4, rng, () => 1); assert.ok(team, p.name); const m = train(team.map((s) => ({ s, lv: 30 })), STYLES[p.style], rng, { wary: true }); assert.ok(m.every((x) => x.moves.length === 4 && new Set(x.moves.map((v) => v.id)).size === 4 && x.moves.some((v) => MOVES[v.id].pow)), p.name); }
});
test('every rival battles in a style some of their fish can do', () => {
  for (const s of SPOTS) { const r = rivalTeam(newAngler(), s.id); assert.ok(STYLES[r.style], s.rival); assert.ok(!STYLES[r.style].drill.length || r.team.filter((m) => m.moves.some((v) => STYLES[r.style].drill.includes(v.id))).length >= 2, s.rival); }
});
test('a schooler keeps trading fish; others do not', () => {
  const trades = (style: string): number => {
    const rng = new Rng(9), p = PEOPLE.find((x) => x.style === style)!, y = STYLES[style]; let n = 0, turns = 0;
    for (let k = 0; k < 40; k++) {
      const foe = train(gather(p, FISH, 4, rng, () => 1)!.map((s) => ({ s, lv: fairLevel(s) })), y, rng, {}), b = new Battle(randomTeam(4, rng), foe, { seed: k }), g = b.run();
      for (let r = g.next(); !r.done;) { const e = r.value; if (e.t !== 'ask') { r = g.next(); continue; } const c = !e.who[1] ? null : e.kind === 'turn' ? chooseAI(b, 1, 1, rng, style) : { k: 'switch' as const, i: bestSwitch(b, 1, rng, 1) }; if (e.kind === 'turn') { turns++; if (c?.k === 'switch') n++; } r = g.next([!e.who[0] ? null : e.kind === 'turn' ? chooseAI(b, 0, 1, rng) : { k: 'switch', i: bestSwitch(b, 0, rng, 1) }, c] as Answer); }
    }
    return n / turns;
  };
  const shoal = trades('schooler'), brute = trades('bruiser');
  assert.ok(shoal > 0.22 && brute < 0.12, `${shoal.toFixed(2)} ${brute.toFixed(2)}`);
});
test('there is a challenger for any pool of fish', () => { for (let i = 0; i < 50; i++) { const rng = new Rng(i), { p, team } = challenger(FISH.slice(i * 4, i * 4 + 14), 3, rng); assert.ok(p.name && new Set(team).size === 3); } });
