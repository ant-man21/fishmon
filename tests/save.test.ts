import assert from 'node:assert/strict';
import { test } from 'node:test';

const box = new Map<string, string>();
Object.assign(globalThis, { localStorage: { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) } });
const { SLOTS, begun, erase, loadAngler, loadBattle, loadStreak, peek, recordCatch, records, saveAngler, saveBattle, saveRecords, saveStreak, settings, slotNow, totals, useSlot } = await import('../src/save.ts');
const { makeMon, maxHp } = await import('../src/battle/mon.ts');
const { newAngler } = await import('../src/battle/fishing.ts');
const change = (key: string, f: (v: any) => void) => { const v = JSON.parse(box.get(`fishmon.${key}.v1`)!); f(v); box.set(`fishmon.${key}.v1`, JSON.stringify(v)); };

test('a battle comes back, unless an update changed the rules in between', () => {
  const b = { mode: 'quick' as const, teams: [[makeMon('bluegill', 20)], [makeMon('guppy', 20)]] as [any, any], seed: 1, level: 1, arena: 'POND', foe: 'Joey', log: [] };
  saveBattle(b);
  assert.equal(loadBattle()?.foe, 'Joey');
  change('battle', (v) => { v.rules = 'older'; });
  assert.equal(loadBattle(), null);
  saveBattle(b); change('battle', (v) => { delete v.rules; }); // the first version saved none
  assert.equal(loadBattle(), null);
});
test('saved fish come back rested, with the health their stats give them now', () => {
  saveStreak({ team: [makeMon('northern-pike', 20)], wins: 2, seed: 1, picks: 0 });
  change('streak', (v) => { v.team[0].hp = 999; });
  const s = loadStreak()!;
  assert.equal(s.wins, 2); assert.equal(s.team[0].hp, maxHp(s.team[0]));
  saveAngler({ ...newAngler(), team: [{ ...makeMon('bluegill', 5), m: 0.2, kg: 0.1, at: 'pond' }] });
  change('angler', (v) => { v.team[0].hp = 999; v.tank.push({ ...v.team[0], sp: 'no-such-fish' }); });
  const a = loadAngler();
  assert.equal(a.team[0].hp, maxHp(a.team[0])); assert.equal(a.tank.length, 0);
});
test('three saves know nothing of each other, and the first keeps the names of old', () => {
  box.clear(); useSlot(1);
  assert.ok(SLOTS.length === 3 && !SLOTS.some(begun));
  const mine = (sp: string, clock: number) => ({ ...newAngler(), clock, team: [{ ...makeMon(sp, 5), m: 0.2, kg: 0.1, at: 'pond' }] });
  saveAngler(mine('bluegill', 3000)); recordCatch('bluegill', 0.2, 0.1); totals.best = 4; saveRecords();
  assert.ok(box.has('fishmon.angler.v1') && box.has('fishmon.records.v1'));
  const before = new Map(box);
  useSlot(2);
  assert.ok(slotNow() === 2 && settings.slot === 2 && !begun(2) && begun(1)); assert.deepEqual([records, totals.best, loadAngler().team], [{}, 0, []]);
  saveAngler(mine('guppy', 10)); recordCatch('guppy', 0.04, 0.001); recordCatch('goldfish', 0.2, 0.1); saveStreak({ team: [makeMon('northern-pike', 20)], wins: 2, seed: 1, picks: 0 });
  for (const [k, v] of before) if (!k.includes('settings')) assert.equal(box.get(k), v, k);
  assert.deepEqual([peek(1).caught, peek(1).a.clock, peek(2).caught, peek(2).a.team[0].sp], [1, 3000, 2, 'guppy']);
  useSlot(1); assert.deepEqual([Object.keys(records), totals.best, loadStreak(), loadAngler().team[0].sp], [['bluegill'], 4, null, 'bluegill']);
  erase(2); assert.ok(!begun(2) && begun(1) && slotNow() === 1 && ![...box.keys()].some((k) => k.startsWith('fishmon.2.')));
  erase(1); assert.ok(!begun(1)); assert.deepEqual([records, totals.best], [{}, 0]); assert.ok(box.has('fishmon.settings.v1'));
});
test('an old save knows by heart what it caught before there was a logbook', () => {
  box.clear(); useSlot(1);
  box.set('fishmon.angler.v1', JSON.stringify({ ...newAngler(), log: undefined })); box.set('fishmon.records.v1', JSON.stringify({ bluegill: { used: 0, beat: 0, caught: 1 }, guppy: { used: 0, beat: 2 }, gone: { used: 0, beat: 0, caught: 1 } })); useSlot(1);
  assert.deepEqual(loadAngler().log, { bluegill: { old: true } });
  saveAngler({ ...loadAngler(), mode: 'discovery' }); useSlot(2); assert.equal(loadAngler().mode, undefined); useSlot(1); assert.equal(loadAngler().mode, 'discovery');
});
