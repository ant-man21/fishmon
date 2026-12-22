// The water behind a battle, or a fish on show: the scenery of a fishing spot
// seen from below, painted once per size and brought to life by shore.ts.
import { SPOT_OF } from '../battle/fishing.ts';
import type { Water } from '../data/species.ts';
import { mix } from '../art/color.ts';
import { arena, type Water as Scene } from './scenery.ts';
import { sway, underwater } from './shore.ts';
import type { Ctx } from './ui.ts';
import { g } from './ui.ts';

/** A vertical blend in flat bands with checkered seams, as 16-colour art does it. */
export function bands(q: Ctx, x: number, y: number, w: number, h: number, a: string, b: string, n = 7): void {
  for (let i = 0; i < n; i++) {
    const y0 = Math.round(y + (h * i) / n), y1 = Math.round(y + (h * (i + 1)) / n);
    q.fillStyle = mix(a, b, i / (n - 1));
    q.fillRect(x, y0, w, y1 - y0);
    if (i) { q.fillStyle = mix(a, b, (i - 1) / (n - 1)); for (let j = 0; j < 3; j++) for (let k = (j & 1) * (j === 2 ? 0 : 1); k < w; k += j === 2 ? 4 : 2) q.fillRect(x + k, y0 + j, 1, 1); }
  }
}

const cache = new Map<string, Scene>();
/** Draw the water at the origin. `at` is a fishing spot or a kind of water; `pads` are the two places to fight, on the floor. */
export function backdrop(at: string, w: number, h: number, t: number, pads?: { foe: [number, number]; me: [number, number] }): void {
  const id = SPOT_OF[at as Water] ?? at, key = `${id}:${w}:${h}:${pads ? pads.foe.join() + pads.me.join() : ''}`;
  let c = cache.get(key);
  if (!c) {
    if (cache.size > 5) cache.delete(cache.keys().next().value!);
    c = arena(id, w, h, Math.round(pads ? pads.foe[1] - 16 : h * 0.74), pads && [[...pads.foe, 50, 10], [...pads.me, 68, 13]]);
    cache.set(key, c);
  }
  g.drawImage(c.water, 0, 0);
  underwater(c, t, 0, !!pads); // in a small picture a shoal would look like part of the fish
  if (c.glints.length) g.drawImage(c.glints[Math.floor(t * 6) % c.glints.length], 0, 0);
  sway(c.front, t * 0.8);
}
