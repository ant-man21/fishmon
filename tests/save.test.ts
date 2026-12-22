import assert from 'node:assert/strict';
import { test } from 'node:test';

const box = new Map<string, string>();
Object.assign(globalThis, { localStorage: { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) } });
const { loadAngler, loadBattle, loadStreak, saveAngler, saveBattle, saveStreak } = await import('../src/save.ts');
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
