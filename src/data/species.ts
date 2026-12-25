import type { ArtSpec } from '../art/spec.ts';
import type { Hook } from './tackle.ts';
import type { Type } from './types.ts';

export type Water = 'POND' | 'RIVER' | 'LAKE' | 'REEF' | 'COAST' | 'OCEAN' | 'DEEP' | 'POLAR';

/** One fish. Write one of these and it is in the game: battles, Fishdex, random teams. */
export interface Species {
  id: string;
  /** Fishdex number, filled in by dex.ts from the order of the lists */
  no: number;
  name: string;
  /** scientific name */
  sci: string;
  types: [Type] | [Type, Type];
  /** short label, shown as "Weedbed Fish" */
  kind: string;
  water: Water;
  salt: 'FRESH' | 'SALT' | 'BOTH';
  /** the biggest on record: length in metres (width for rays) and weight in kilograms */
  m: number;
  kg: number;
  /** a true fact or two */
  dex: string;
  /** HP, Attack, Defense, Sp. Atk, Sp. Def, Speed. Written as a shape: only the proportions count, and dex.ts
   *  stretches them to the total its size deserves (power.ts) */
  base: [number, number, number, number, number, number];
  /** a top predator of its own water: stronger than its size */
  apex?: boolean;
  /** something special that makes it stronger or weaker than its size: points, and what it is */
  edge?: [number, string];
  abil: string[];
  /** moves in the order it learns them; "move@level" sets a level, otherwise they are spread out evenly */
  learn: string;
  hook: Hook;
  /** moves it can only have on random teams */
  extra?: string;
  /** one of the six named giants (legends.ts): its health counts this many times */
  giant?: number;
  /** a legendary: rarer on random teams */
  legend?: boolean;
  art: ArtSpec;
}
/** A fish as written in the family files: the number is added later. */
export type Entry = Omit<Species, 'no'>;
