// The Fishdex: every species, in number order. Add a family file under fish/
// and list it here.
import { amazon } from './fish/amazon.ts';
import { carp } from './fish/carp.ts';
import { catfish } from './fish/catfish.ts';
import { cichlids } from './fish/cichlids.ts';
import { deep } from './fish/deep.ts';
import { ocean } from './fish/ocean.ts';
import { predators } from './fish/predators.ts';
import { reef } from './fish/reef.ts';
import { salmon } from './fish/salmon.ts';
import { sharks } from './fish/sharks.ts';
import { sunfish } from './fish/sunfish.ts';
import type { Species } from './species.ts';

export const FISH: Species[] = [sunfish, cichlids, salmon, carp, catfish, amazon, predators, reef, ocean, sharks, deep].flat().sort((a, b) => a.no - b.no);
