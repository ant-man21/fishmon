import assert from 'node:assert/strict';
import { test } from 'node:test';
import { local, units } from '../src/battle/fishing.ts';
import { FISH } from '../src/data/dex.ts';
import { MOVES } from '../src/data/moves.ts';

const lb = (s: string): string => { units.lb = true; try { return local(s); } finally { units.lb = false; } };
test('facts are told in the units of the reader', () => {
  const pairs = [
    ['Wrecks 30 m or more down', 'Wrecks 100 ft or more down'], ['North Pacific, 600 to 800 m down', 'North Pacific, 2,000 to 2,600 ft down'], ['500 m to over 7 km', '1,600 ft to over 4.3 miles'],
    ['2-3 km down by day', '1.2-1.9 miles down by day'], ['a mountain 1 km down', 'a mountain 3,300 ft down'], ['over 3 metres high', 'over 10 feet high'], ['a 300 kg female', 'a 660 lb female'],
    ['77 km an hour', '48 miles an hour'], ['water at -1.9 degrees', 'water at 28.6 degrees'], ['up to 2,000 tonnes of water', 'up to 2,200 tons of water'], ['12 to 30 cm long', '4.7 to 12 inches long'],
    ['860 volts, 45 seconds, 100 million years, 13 meals', '860 volts, 45 seconds, 100 million years, 13 meals'],
  ];
  for (const [a, b] of pairs) { assert.equal(lb(a), b); assert.equal(local(a), a); }
});
test('every fact about a fish or a move can be told in pounds and feet', () => {
  for (const t of [...FISH.flatMap((f) => [f.dex, f.hook.where, f.hook.tip]), ...Object.values(MOVES).map((m) => m.real)])
    assert.doesNotMatch(lb(t), /\b(k?m|cm|mm|kg|(kilo|centi|milli)?met(re|er)s?|kilos?|kilograms?|tonnes?|litres?|celsius)\b/i, `write the number in digits: ${t}`);
});
