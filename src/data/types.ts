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

/** Why each strong (x2) or useless (x0) matchup works the way it does: `attacker>defender`. */
export const WHY: Record<string, string> = {
  'TIDE>VENT': 'Water puts out heat', 'TIDE>SILT': 'Currents wash mud away', 'TIDE>REEF': 'Waves break coral',
  'KELP>TIDE': 'Kelp forests calm the waves', 'KELP>SILT': 'Roots hold the mud still', 'KELP>REEF': 'Weeds overgrow coral',
  'VENT>KELP': 'Heat kills kelp', 'VENT>FROST': 'Heat melts ice', 'VENT>ARMOR': 'Hot plates burn the wearer', 'VENT>VENOM': 'Heat breaks venom down',
  'VOLT>TIDE': 'Water carries the shock', 'VOLT>GLIDE': 'Lightning hits what leaps', 'VOLT>ARMOR': 'Metal carries the shock', 'VOLT>SILT': 'Mud swallows the shock',
  'FROST>KELP': 'Ice scrapes weeds away', 'FROST>SILT': 'Mud freezes solid', 'FROST>GLIDE': 'Wet wings ice up', 'FROST>ANCIENT': 'Old bloodlines feel the cold',
  'VENOM>KELP': 'Poison withers weeds', 'VENOM>SCHOOL': 'It spreads through a crowd', 'VENOM>BRAWL': 'Hit a spine and it hits back', 'VENOM>TIDE': 'Poison taints water', 'VENOM>ARMOR': 'Spines cannot pierce plate',
  'ABYSS>HUNTER': 'You cannot hunt what you cannot see', 'ABYSS>ANCIENT': 'The dark is older still', 'ABYSS>ABYSS': 'Only the deep knows the deep',
  'LUMEN>ABYSS': 'Light beats the dark', 'LUMEN>BRAWL': 'A flash dazzles a fighter', 'LUMEN>VENOM': 'Bright colours give poison away',
  'ARMOR>REEF': 'Plate grinds coral down', 'ARMOR>LUMEN': 'Chrome throws the light back', 'ARMOR>SCHOOL': 'A bill slashes through a shoal',
  'SILT>VENT': 'Mud smothers fire', 'SILT>VOLT': 'Mud grounds electricity', 'SILT>ARMOR': 'Heavy plate sinks in mud', 'SILT>VENOM': 'Mud soaks up poison', 'SILT>REEF': 'Silt chokes coral', 'SILT>GLIDE': 'Mud cannot reach the air',
  'REEF>GLIDE': 'No room to spread wings', 'REEF>VENT': 'Rock walls hold the heat in', 'REEF>FROST': 'Rock cracks ice', 'REEF>HUNTER': 'Prey hides where big jaws do not fit',
  'HUNTER>LUMEN': 'A glow gives you away', 'HUNTER>SCHOOL': 'A shoal is a buffet', 'HUNTER>KELP': 'Weeds are where hunters wait',
  'BRAWL>ARMOR': 'Hard rams crack plate', 'BRAWL>REEF': 'Hard rams smash rock', 'BRAWL>FROST': 'Hard rams shatter ice', 'BRAWL>HUNTER': 'Fighters do not run away', 'BRAWL>ABYSS': 'It cannot hit what it cannot see',
  'GLIDE>KELP': 'It flies over the tangle', 'GLIDE>BRAWL': 'Fighters cannot reach it', 'GLIDE>SILT': 'It strikes the bottom from above',
  'ANCIENT>ANCIENT': 'Legends know each other', 'ANCIENT>HUNTER': 'It outlived every hunter',
  'SCHOOL>ANCIENT': 'Many small beat one big', 'SCHOOL>BRAWL': 'Too many to fight at once', 'SCHOOL>ABYSS': 'A shoal scatters in the dark',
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
