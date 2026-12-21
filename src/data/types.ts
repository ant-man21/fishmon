// The 16 types. Every one is something real fish are, do or live in, and every
// matchup has a reason. Edit CHART to rebalance; the help screen, the AI and the
// battle engine all read it from here.

export const TYPES = ['TIDE', 'KELP', 'VENT', 'VOLT', 'FROST', 'VENOM', 'ABYSS', 'LUMEN', 'ARMOR', 'SILT', 'REEF', 'HUNTER', 'BRAWL', 'GLIDE', 'ANCIENT', 'SCHOOL'] as const;
export type Type = (typeof TYPES)[number];

export const TYPE_INFO: Record<Type, { col: string; about: string }> = {
  TIDE: { col: '#3f86e0', about: 'Currents, waves and river strength' },
  KELP: { col: '#4ba046', about: 'Weed beds, seagrass and camouflage' },
  VENT: { col: '#e8622c', about: 'Volcanic vents and hot-blooded fish' },
  VOLT: { col: '#e0b41c', about: 'Electric organs and electric senses' },
  FROST: { col: '#62bcd0', about: 'Polar water and antifreeze blood' },
  VENOM: { col: '#a04cb8', about: 'Venom spines and toxic flesh' },
  ABYSS: { col: '#4a4378', about: 'The crushing dark of the deep sea' },
  LUMEN: { col: '#e86a9c', about: 'Living light and dazzling colour' },
  ARMOR: { col: '#8a93a8', about: 'Plated scales, bills and chrome' },
  SILT: { col: '#b08442', about: 'Mud, sand and bottom-dwellers' },
  REEF: { col: '#c2604e', about: 'Coral, rock and reef life' },
  HUNTER: { col: '#7a3038', about: 'Ambush, suction and big jaws' },
  BRAWL: { col: '#c8443c', about: 'Territorial fighters and rammers' },
  GLIDE: { col: '#7f9ae8', about: 'Wings, sails and leaping' },
  ANCIENT: { col: '#5a58c8', about: 'Living fossils and sea serpents' },
  SCHOOL: { col: '#98a07c', about: 'Strength in numbers' },
};

/** attacker -> what it is strong against (x2), weak against (x1/2) and useless against (x0) */
const CHART: Record<Type, { x2: Type[]; half: Type[]; zero?: Type[] }> = {
  TIDE: { x2: ['VENT', 'SILT', 'REEF'], half: ['TIDE', 'KELP', 'FROST', 'ANCIENT'] }, // quenches, washes away, erodes; freezes on ice
  KELP: { x2: ['TIDE', 'SILT', 'REEF'], half: ['KELP', 'VENT', 'VENOM', 'GLIDE', 'ARMOR', 'ANCIENT'] }, // breaks waves, grips mud, overgrows
  VENT: { x2: ['KELP', 'FROST', 'ARMOR', 'VENOM'], half: ['VENT', 'TIDE', 'REEF', 'ANCIENT'] }, // scorches, melts, heats plate, cooks toxins off
  VOLT: { x2: ['TIDE', 'GLIDE', 'ARMOR'], half: ['VOLT', 'KELP', 'ANCIENT'], zero: ['SILT'] }, // water and metal carry it; mud grounds it
  FROST: { x2: ['KELP', 'SILT', 'GLIDE', 'ANCIENT'], half: ['FROST', 'TIDE', 'VENT', 'ARMOR'] },
  VENOM: { x2: ['KELP', 'SCHOOL', 'BRAWL', 'TIDE'], half: ['VENOM', 'SILT', 'REEF', 'ABYSS'], zero: ['ARMOR'] }, // taints water; cannot pierce plate
  ABYSS: { x2: ['HUNTER', 'ANCIENT', 'ABYSS'], half: ['LUMEN', 'ARMOR', 'FROST'] }, // nothing hunts what it cannot see
  LUMEN: { x2: ['ABYSS', 'BRAWL', 'VENOM'], half: ['LUMEN', 'ARMOR', 'HUNTER'] }, // light beats dark, dazzles fighters
  ARMOR: { x2: ['REEF', 'LUMEN', 'SCHOOL'], half: ['ARMOR', 'VENT', 'TIDE', 'VOLT'] },
  SILT: { x2: ['VENT', 'VOLT', 'ARMOR', 'VENOM', 'REEF'], half: ['KELP', 'SCHOOL'], zero: ['GLIDE'] }, // smothers and grounds; cannot reach the air
  REEF: { x2: ['GLIDE', 'VENT', 'FROST', 'HUNTER'], half: ['SILT', 'ARMOR', 'BRAWL'] }, // a cage of coral stops wings and jaws
  HUNTER: { x2: ['LUMEN', 'SCHOOL', 'KELP'], half: ['HUNTER', 'ARMOR', 'REEF', 'GLIDE'] }, // follows the glow, eats the shoal, waits in the weeds; cannot jump
  BRAWL: { x2: ['ARMOR', 'REEF', 'FROST', 'HUNTER'], half: ['VENOM', 'GLIDE', 'LUMEN'], zero: ['ABYSS'] }, // cracks plate; swings at nothing in the dark
  GLIDE: { x2: ['KELP', 'BRAWL', 'SILT'], half: ['VOLT', 'REEF', 'ARMOR'] }, // picks its moment from above
  ANCIENT: { x2: ['ANCIENT', 'HUNTER'], half: ['ARMOR', 'LUMEN'] },
  SCHOOL: { x2: ['ANCIENT', 'BRAWL'], half: ['REEF', 'ARMOR', 'VENT'], zero: ['ABYSS'] }, // many small beat one big; nothing to follow in the dark
};

/** The three rock-paper-scissors loops worth learning first. */
export const TRIANGLES: [Type, Type, Type][] = [['TIDE', 'VENT', 'KELP'], ['LUMEN', 'ABYSS', 'HUNTER'], ['REEF', 'GLIDE', 'BRAWL']];

export function eff1(att: Type, def: Type): number {
  const c = CHART[att];
  return c.x2.includes(def) ? 2 : c.half.includes(def) ? 0.5 : c.zero?.includes(def) ? 0 : 1;
}
export function effectiveness(att: Type | null, def: readonly Type[]): number {
  return att ? def.reduce((m, d) => m * eff1(att, d), 1) : 1;
}
