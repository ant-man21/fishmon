import type { ArtSpec } from '../art/spec.ts';
import type { Type } from './types.ts';

export type Water = 'POND' | 'RIVER' | 'LAKE' | 'REEF' | 'COAST' | 'OCEAN' | 'DEEP' | 'POLAR';

/** One fish. Write one of these and it is in the game: battles, Fishdex, random teams. */
export interface Species {
  id: string;
  /** Fishdex number */
  no: number;
  name: string;
  /** scientific name */
  sci: string;
  types: [Type] | [Type, Type];
  /** short label, shown as "Weedbed Fish" */
  kind: string;
  water: Water;
  salt: 'FRESH' | 'SALT' | 'BOTH';
  /** large adult length in metres and weight in kilograms */
  m: number;
  kg: number;
  /** a true fact or two */
  dex: string;
  /** HP, Attack, Defense, Sp. Atk, Sp. Def, Speed */
  base: [number, number, number, number, number, number];
  abil: string[];
  evo?: { to: string; lv: number };
  /** "move@level move@level ..." */
  learn: string;
  /** moves it can only have on random teams */
  extra?: string;
  /** a legendary: rarer on random teams */
  legend?: boolean;
  art: ArtSpec;
}
