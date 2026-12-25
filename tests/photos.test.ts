import assert from 'node:assert/strict';
import { test } from 'node:test';
import { photoPx } from '../src/art/size.ts';
import { land, newAngler, type Caught } from '../src/battle/fishing.ts';
import { DEX } from '../src/battle/mon.ts';
import { ALBUM, album, snap, worth } from '../src/battle/photos.ts';
import { Rng } from '../src/battle/rng.ts';
import { SPOT_BY } from '../src/data/tackle.ts';

const fish = (sp: string, share: number): Caught => { const c = land(DEX[sp], SPOT_BY.lake, new Rng(4)); c.m = DEX[sp].m * share; c.kg = DEX[sp].kg * share ** 3; return c; };
test('a picture is taken of giants, and of the first one of a kind that is a trophy by itself', () => {
  assert.ok(worth(fish('bluegill', 0.85), '')); assert.ok(!worth(fish('bluegill', 0.5), 'new')); assert.ok(worth(fish('great-white', 0.5), 'new')); assert.ok(!worth(fish('great-white', 0.5), 'best'));
});
test('the album starts with giants caught before there was a camera, and makes room for better ones', () => {
  const a = newAngler(); a.team = [fish('bluegill', 0.9), fish('largemouth-bass', 0.5)]; a.tank = [fish('northern-pike', 0.82)];
  assert.deepEqual(album(a).map((p) => p.sp).sort(), ['bluegill', 'northern-pike']);
  for (let i = 0; i < ALBUM + 5; i++) snap(a, fish('walleye', 0.85 + i * 0.001)); snap(a, fish('largemouth-bass', 0.8));
  assert.equal(album(a).length, ALBUM); assert.equal(album(a).at(-1)!.sp, 'largemouth-bass', 'the one you just took always stays'); assert.ok(album(a).some((p) => p.sp === 'bluegill'));
});
test('a longer fish is longer in the picture too', () => { for (let m = 0.05; m < 8; m += 0.1) assert.ok(photoPx(m + 0.1) > photoPx(m)); });
