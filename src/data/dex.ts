// The Fishdex: every species, numbered in the order of this list. Add a family
// file under fish/ and list it here, or add a fish to a family that exists.
import { abyss } from './fish/abyss.ts';
import { amazon } from './fish/amazon.ts';
import { blue } from './fish/blue.ts';
import { carp } from './fish/carp.ts';
import { catfish } from './fish/catfish.ts';
import { chill } from './fish/chill.ts';
import { cichlids } from './fish/cichlids.ts';
import { coast } from './fish/coast.ts';
import { cold } from './fish/cold.ts';
import { coral } from './fish/coral.ts';
import { deep } from './fish/deep.ts';
import { distant } from './fish/distant.ts';
import { far } from './fish/far.ts';
import { gardens } from './fish/gardens.ts';
import { jungle } from './fish/jungle.ts';
import { kelpbed } from './fish/kelpbed.ts';
import { lakes } from './fish/lakes.ts';
import { north } from './fish/north.ts';
import { ocean } from './fish/ocean.ts';
import { open } from './fish/open.ts';
import { ponds } from './fish/ponds.ts';
import { predators } from './fish/predators.ts';
import { reef } from './fish/reef.ts';
import { rivers } from './fish/rivers.ts';
import { salmon } from './fish/salmon.ts';
import { sharks } from './fish/sharks.ts';
import { shore } from './fish/shore.ts';
import { sunfish } from './fish/sunfish.ts';
import { trench } from './fish/trench.ts';
import { tropics } from './fish/tropics.ts';
import { winter } from './fish/winter.ts';
import { stretch, total } from './power.ts';
import type { Species } from './species.ts';

export const FISH: Species[] = [sunfish, lakes, predators, catfish, rivers, carp, salmon, cold, cichlids, amazon, jungle, far, coast, north, reef, coral, ocean, blue, sharks, abyss, deep, ponds, chill, tropics, distant, shore, kelpbed, gardens, open, trench, winter].flat().map((f, i) => ({ ...f, no: i + 1, base: stretch(f.base, total(f)) }));
