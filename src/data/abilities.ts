// Abilities. The engine asks for these flags; adding an ability that reuses a
// flag is data only.

import type { Stat, Status } from './moves.ts';
import type { Type } from './types.ts';

export interface Ability {
  name: string;
  text: string;
  /** +50% to this type when HP is at a third or less */
  pinch?: Type;
  /** chance to inflict a status on anything that touches it */
  touch?: { st: Status; ch: number };
  /** share of max HP lost by anything that touches it */
  thorns?: number;
  /** status problems it never gets */
  immune?: Status[];
  noFlinchOrConf?: boolean;
  noCrit?: boolean;
  /** stat change to the foe on entry */
  entry?: Partial<Record<Stat, number>>;
  /** its moves always hit */
  sureHit?: boolean;
  /** Attack up after a knockout */
  frenzy?: boolean;
  /** absorbs this type and heals */
  absorb?: Type;
  /** heals this share of max HP on switching out */
  regen?: number;
  /** super-effective damage taken is multiplied by this */
  filter?: number;
  /** foe accuracy multiplier */
  elusive?: number;
  /** power multiplier on its first turn out */
  ambusher?: number;
  noRecoil?: boolean;
  /** chance to shake off a status each turn */
  shed?: number;
  /** Speed up every turn */
  boostSpe?: boolean;
  /** stats that foes cannot lower */
  keep?: Stat[];
  /** moves this weak or weaker get +50% */
  technician?: number;
  /** damage taken at full HP is multiplied by this */
  calm?: number;
  /** heals this share every turn */
  graze?: number;
  /** power per healthy teammate */
  pack?: number;
  /** damage taken above half HP is multiplied by this */
  schooling?: number;
  /** trades places with another of its kind: both strike on the way */
  shoal?: boolean;
  /** foe's moves cost 2 PP */
  omen?: boolean;
  /** double Speed in the rain */
  swiftRain?: boolean;
  /** half damage from this type */
  resist?: Type;
  // ---- what only legends can do (legends.ts) ----
  /** the same move twice in a row does only this share, whoever uses it */
  wise?: number;
  /** physical hits do only this share, until it is down to half its health */
  plates?: number;
  /** power multiplier against a fish that has just come in */
  pounce?: number;
  /** share of its health lost by the other side when the ground shakes: every third turn */
  quake?: number;
  /** comes back once with this share of its health */
  risen?: number;
  /** heals this share every turn, unless it is burned */
  mend?: number;
}

export const ABILITIES: Record<string, Ability> = {
  'tide-surge': { name: 'Tide Surge', text: 'TIDE moves hit 50% harder at low HP.', pinch: 'TIDE' },
  weedbound: { name: 'Weedbound', text: 'KELP moves hit 50% harder at low HP.', pinch: 'KELP' },
  firegill: { name: 'Firegill', text: 'VENT moves hit 50% harder at low HP.', pinch: 'VENT' },
  slipstream: { name: 'Slipstream', text: 'Doubles Speed in the rain.', swiftRain: true },
  'toxic-skin': { name: 'Toxic Skin', text: 'Touching it may poison.', touch: { st: 'psn', ch: 30 } },
  'live-wire': { name: 'Live Wire', text: 'Touching it may paralyze.', touch: { st: 'par', ch: 30 } },
  'searing-spines': { name: 'Searing Spines', text: 'Touching it may burn.', touch: { st: 'brn', ch: 30 } },
  'thorn-coat': { name: 'Thorn Coat', text: 'Touching it costs 1/8 HP.', thorns: 1 / 8 },
  'sandpaper-skin': { name: 'Sandpaper Skin', text: 'Skin made of tiny teeth. Touching it costs 1/10 HP.', thorns: 1 / 10 },
  'thick-slime': { name: 'Thick Slime', text: 'Cannot be poisoned or burned.', immune: ['psn', 'tox', 'brn'] },
  'plated-scales': { name: 'Plated Scales', text: 'Never takes a critical hit.', noCrit: true },
  'apex-stare': { name: 'Apex Stare', text: "Lowers the foe's Attack on entry.", entry: { atk: -1 } },
  'lure-glow': { name: 'Lure Glow', text: "Lowers the foe's Sp. Def on entry.", entry: { spd: -1 } },
  ampullae: { name: 'Ampullae', text: 'Senses electric fields. Its moves never miss.', sureHit: true },
  'barbel-sense': { name: 'Barbel Sense', text: 'Tastes the water. Its moves never miss.', sureHit: true },
  'blood-frenzy': { name: 'Blood Frenzy', text: 'Attack rises after a knockout.', frenzy: true },
  electrogenic: { name: 'Electrogenic', text: 'VOLT moves heal it.', absorb: 'VOLT' },
  'toxin-eater': { name: 'Toxin Eater', text: 'VENOM moves heal it.', absorb: 'VENOM' },
  mouthbrooder: { name: 'Mouthbrooder', text: 'Heals 1/3 HP when it switches out.', regen: 1 / 3 },
  'living-fossil': { name: 'Living Fossil', text: 'Super-effective hits do 25% less.', filter: 0.75 },
  elusive: { name: 'Elusive', text: 'Hard to spot, hard to hit.', elusive: 0.88 },
  ambusher: { name: 'Ambusher', text: 'Hits 40% harder on its first turn out.', ambusher: 1.4 },
  'hard-head': { name: 'Hard Head', text: 'Takes no recoil.', noRecoil: true },
  'shed-slime': { name: 'Shed Slime', text: 'May shrug off status problems.', shed: 0.33 },
  'burst-swimmer': { name: 'Burst Swimmer', text: 'Speed rises every turn.', boostSpe: true },
  'never-stops': { name: 'Never Stops', text: 'Cannot sleep or be slowed.', immune: ['slp'], keep: ['spe'] },
  'big-brain': { name: 'Big Brain', text: 'Weaker moves (60 or less) hit 50% harder.', technician: 60 },
  'deep-calm': { name: 'Deep Calm', text: 'Takes half damage at full HP.', calm: 0.5 },
  'filter-feeder': { name: 'Filter Feeder', text: 'Heals a little every turn.', graze: 1 / 16 },
  sunbasker: { name: 'Sunbasker', text: 'Heals a little every turn, more in the sun.', graze: 1 / 16 },
  'pack-hunter': { name: 'Pack Hunter', text: 'Hits 8% harder for each healthy teammate.', pack: 0.08 },
  schooling: { name: 'Schooling', text: 'Takes 25% less damage above half HP.', schooling: 0.75 },
  shoalmate: { name: 'Shoalmate', text: 'When two Shoalmates swap, both strike on the way.', shoal: true },
  omen: { name: 'Omen', text: "The foe's moves use double PP.", omen: true },
  'ice-blood': { name: 'Ice Blood', text: 'Cannot freeze or burn. Takes half from FROST.', immune: ['frz', 'brn'], resist: 'FROST' },
  steadfast: { name: 'Steadfast', text: 'Never flinches or gets confused.', noFlinchOrConf: true },
  // The six legends: one trick each, and each beats another lazy way to fight.
  'seen-it-all': { name: 'Seen It All', text: 'The same move twice in a row does half. Never sleeps or freezes.', wise: 0.5, immune: ['slp', 'frz'] },
  'iron-plates': { name: 'Iron Plates', text: 'Physical hits do half until its plates crack at half health. Never sleeps or freezes.', plates: 0.5, immune: ['slp', 'frz'] },
  'four-lives': { name: 'Back From the Dead', text: 'Comes back once, and all stat changes are gone. Never sleeps or freezes.', risen: 0.5, immune: ['slp', 'frz'] },
  'from-below': { name: 'From Below', text: 'Hits a fish that has just come in much harder. Never sleeps or freezes.', pounce: 1.5, immune: ['slp', 'frz'] },
  'old-winter': { name: 'Centuries Old', text: 'Heals every turn, unless it is burned. Touching it can poison. Never sleeps or freezes.', mend: 0.12, touch: { st: 'psn', ch: 30 }, immune: ['slp', 'frz'] },
  'sea-omen': { name: 'Sea Omen', text: 'Every third turn the sea floor shakes. GLIDE fish feel nothing. Never sleeps or freezes.', quake: 0.3, immune: ['slp', 'frz'] },
};
