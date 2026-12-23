// The named legends: single fish that people tell stories about. You battle them
// from the menu, one of them against your whole team, and meet them nowhere else:
// they are in DEX but not in FISH, which is what fishing, rivals, anglers, the
// streak and random teams pick from. Data only; the rules are in battle/engine.ts
// (rally) and battle/legend.ts. How to add one: docs/ADDING_LEGENDS.md.
import type { ArtSpec, Curve, Fin, Pattern } from '../art/spec.ts';
import { FISH } from './dex.ts';
import { stretch } from './power.ts';
import type { Species } from './species.ts';

export interface Legend {
  id: string;
  /** its own entry, made from its species: stats that suit a legend, its own size, name and looks */
  fish: Species;
  /** the species it is one of */
  of: Species;
  lv: number;
  /** the level of a team that makes it a fair fight; borrowed fish come at about this level */
  fit: number;
  /** health bars */
  bars: number;
  abil: string;
  /** its own move first */
  moves: [string, string, string, string];
  /** a status move it uses for free whenever a health bar breaks */
  rage: string;
  /** where you meet it: a place in places.ts */
  at: string;
  /** what the computer leans towards: an id in styles.ts */
  style: string;
  /** how it battles, and how to beat it */
  plan: string;
  tip: string;
}

/** Total stats of a legend whose kind is not that strong. The giants keep what they have, unless `total` says otherwise. */
const LEAST = 500;
type Raw = Omit<Legend, 'id' | 'fish' | 'of'> & { of: string; name: string; m: number; kg: number; total?: number; story: string; art: (a: ArtSpec) => Partial<ArtSpec> };
function legend(id: string, { of, name, m, kg, total, story, art, ...l }: Raw): Legend {
  const s = FISH.find((f) => f.id === of)!, sum = s.base.reduce((a, b) => a + b, 0);
  return { ...l, id, of: s, fish: { ...s, id, name, m, kg, dex: story, base: stretch(s.base, total ?? Math.max(LEAST, sum)), abil: [l.abil], learn: l.moves.map((x) => `${x}@1`).join(' '), extra: undefined, legend: true, art: { ...s.art, ...art(s.art) } } };
}
const dot = (col: string, u: number, v: number, r: number, ring?: string): Pattern => ({ k: 'dot', col, u, v, r, ...(ring && { ring }) });
/** old scars: a few slanted lines close together */
const scars = (col: string, from: number, to: number, v0: number, v1: number, n = 3): Pattern => ({ k: 'bars', col, n, from, to, w: 0.24, v0, v1, lean: 0.5 });
const thick = (c: Curve, k: number): Curve => c.map(([u, y]) => [u, y * k]);
/** fatter behind the head, so the head looks small */
const belly = (c: Curve, k: number): Curve => c.map(([u, y]) => [u, y * (1 + (k - 1) * Math.min(1, Math.max(0, (u - 0.08) / 0.3)) * (u > 0.8 ? 0.4 : 1))]);
const dye = (fins: Fin[], col: string, edge?: string): Fin[] => fins.map((f) => ({ ...f, col, ...(edge && { edge, edgeW: 0.16 }) }));

export const LEGENDS: Legend[] = [
  legend('the-duchess', {
    of: 'largemouth-bass', name: 'The Duchess', m: 0.76, kg: 11.4, lv: 13, fit: 13, bars: 3, at: 'pond-pads', style: 'ambusher', abil: 'weedbound',
    story: 'In 2006 a bass of 25 pounds 1 ounce was weighed at a lake in California, bigger than any on record. She was hooked in the side by mistake, so she never counted.',
    moves: ['seen-it-before', 'weedbed-ambush', 'weed-whip', 'lip-lock'], rage: 'stalk',
    plan: 'She has seen every lure there is. Use a move twice in a row and she strikes twice as hard.',
    tip: 'Never use the same move twice in a row. Her ambush fails if you do not attack.',
    art: (a) => ({
      back: '#3c5626', side: '#a8a244', belly: '#f6ecc0', top: belly(a.top, 1.12), bot: belly(a.bot, 1.36), wid: belly(a.wid, 1.3),
      pats: [{ k: 'blotch', col: '#6c7c30', scale: 14, cover: 0.42, v0: 0.1, v1: 0.6, from: 0.25 }, { k: 'stripe', col: '#26381c', v: 0.05, w: 0.24, from: 0.2, wob: 0.14 }, dot('#1c2418', 0.225, -0.7, 0.02)],
    }),
  }),
  legend('hazel', {
    of: 'atlantic-salmon', name: 'Hazel', m: 1.45, kg: 44, lv: 17, fit: 19, bars: 3, at: 'trout', style: 'showoff', abil: 'big-brain',
    story: 'In an old Irish story nine hazelnuts fell into a well, and the salmon that ate them knew everything. The boy who cooked it licked his burned thumb, and then he knew it all too.',
    moves: ['nine-hazels', 'wave-ram', 'wing-slap', 'hook-shake'], rage: 'updraft',
    plan: 'Every hazelnut makes it stronger, faster and tougher.',
    tip: 'Do not give it time. Slack Tide wipes the nuts away, Show-Off Snap feeds on them, and a broken health bar starts it from zero.',
    art: (a) => ({
      back: '#5c3c20', side: '#d8a448', belly: '#f8ecc8', bot: thick(a.bot, 1.1), fins: dye(a.fins, '#94602c', '#f0c468'),
      pats: [...[0.27, 0.35, 0.43, 0.51, 0.59, 0.67, 0.75, 0.83, 0.91].map((u, i) => dot('#8c2c1c', u, i % 2 ? 0 : 0.36, 0.02, '#f8e0a0'))], // one for each hazelnut
      eye: { ...a.eye, iris: '#f8d058', mood: 'fierce' },
    }),
  }),
  legend('the-dam-keeper', {
    of: 'blue-catfish', name: 'The Dam Keeper', m: 3, kg: 300, lv: 28, fit: 25, bars: 3, at: 'pond-dam', style: 'trapper', abil: 'thick-slime',
    story: 'All over the United States people tell of a diver who met a catfish as big as a car at the foot of a dam, and never dived again. The real record is 143 pounds.',
    moves: ['floodgate', 'seabed-slam', 'vacuum-maw', 'mud-puff'], rage: 'silt-storm',
    plan: 'It holds your fish at the bottom and lets the silt wear them down.',
    tip: 'Hook Shake breaks free. SILT, REEF and ARMOR fish do not mind the silt.',
    art: (a) => ({
      back: '#2c3444', side: '#54647c', belly: '#c0c4bc', top: thick(a.top, 1.2), bot: thick(a.bot, 1.35), wid: thick(a.wid, 1.35), fins: dye(a.fins, '#3c485c'),
      pats: [{ k: 'blotch', col: '#44543c', scale: 11, cover: 0.34, v0: 0, from: 0.2, seed: 5 }, scars('#a8b0b8', 0.42, 0.56, -0.1, 0.45)],
      eye: { ...a.eye, iris: '#f0e8a0', mood: 'fierce' },
    }),
  }),
  legend('urucum', {
    of: 'arapaima', name: 'Urucum', m: 3, kg: 200, lv: 31, fit: 31, bars: 3, at: 'jungle-forest', style: 'rain', abil: 'plated-scales',
    story: 'In a story from the Amazon a cruel warrior was struck by lightning and thrown into the river, where he became this fish. Urucum is the red dye it is named after.',
    moves: ['bone-tongue', 'upstream-surge', 'breach', 'ramming-speed'], rage: 'downpour',
    plan: 'Each broken health bar brings back the storm that threw it into the river, and in the rain its TIDE moves hit half again as hard.',
    tip: 'The rain lasts 5 turns. Sit it out with a KELP or TIDE fish, or bring one that likes the rain more than it does.',
    art: (a) => ({
      back: '#3c2428', side: '#a03c2c', belly: '#e0a888', fins: dye(a.fins, '#581c24', '#f0b048'),
      pats: [{ k: 'stripe', col: '#fce890', v: 0.12, w: 0.13, from: 0.24, to: 0.98, wob: 0.34, freq: 5.5 }], // where the lightning struck
      eye: { ...a.eye, iris: '#fce070', mood: 'fierce' },
    }),
  }),
  legend('full-moon', {
    of: 'giant-river-ray', name: 'Full Moon', m: 3.98, kg: 300, total: 550, lv: 42, fit: 36, bars: 3, at: 'far-asia', style: 'poisoner', abil: 'ampullae',
    story: 'In 2022 people on the Mekong caught a ray of 661 pounds, the heaviest freshwater fish on record. They called her Boramy, full moon, and let her go as the moon came up.',
    moves: ['long-sting', 'necrotize', 'shock-pulse', 'numbing-field'], rage: 'toxic-shallows',
    plan: 'She poisons your fish, then makes the wound worse. After the first health bar the floor is poisoned too.',
    tip: 'VENOM and ARMOR fish cannot be poisoned, and a VENOM fish cleans up the floor.',
    art: (a) => ({
      back: '#d8dce8', side: '#d8dce8', belly: '#f8f8fc', pats: [{ k: 'blotch', col: '#a8b0cc', scale: 8, cover: 0.42, v0: -1, seed: 3 }],
      fins: a.fins.map((f, i) => (i ? { ...f, col: i === 1 ? '#8890b0' : '#fcf4d8' } : { ...f, col: '#c4cce0', edge: '#f8f4dc', edgeW: 0.16, spots: { col: '#a0a8c8', n: 6, r: 0.24 } })),
      eye: { ...a.eye, iris: '#fce890' },
    }),
  }),
  legend('old-iron', {
    of: 'white-sturgeon', name: 'Old Iron', m: 6.1, kg: 816, lv: 42, fit: 42, bars: 3, at: 'river', style: 'wall', abil: 'living-fossil',
    story: 'White sturgeon can live for a hundred years. One called Herman, ten feet long and about 500 pounds, has had visitors at a hatchery in Oregon for decades.',
    moves: ['five-rows', 'primeval-rage', 'seabed-slam', 'whisker-sweep'], rage: 'harden-scales',
    plan: 'Its armour gets thicker with every blow it lands.',
    tip: 'Special moves go around the armour. Slack Tide strips it off.',
    art: (a) => ({
      back: '#34383c', side: '#80746c', belly: '#d0c4b0', top: thick(a.top, 1.15), bot: thick(a.bot, 1.15), wid: thick(a.wid, 1.15),
      fins: a.fins.map((f) => (f.spikes ? { ...f, col: '#c88850', h: thick(f.h, 1.4) } : { ...f, col: '#4c4c4c' })),
      pats: [{ k: 'blotch', col: '#a0603c', scale: 12, cover: 0.4, seed: 6, v0: -0.4 }, { k: 'spots', col: '#e8c8a0', n: 13, r: 0.3, v0: -0.05, v1: 0.2, from: 0.22, seed: 1 }],
      eye: { ...a.eye, iris: '#f0a040', mood: 'fierce' },
    }),
  }),
  legend('old-winter', {
    of: 'greenland-shark', name: 'Old Winter', m: 6.4, kg: 1000, lv: 49, fit: 47, bars: 3, at: 'ice', style: 'hail', abil: 'deep-calm',
    story: 'The oldest Greenland shark ever studied had lived for about 390 years, give or take a century. No other animal with a backbone is known to get so old.',
    moves: ['no-hurry', 'lightless-lunge', 'slingjaw', 'blank-stare'], rage: 'hail-front',
    plan: 'It is slower than anything, and that is its strength: its bite is twice as hard on faster fish.',
    tip: 'Send in your slowest fish. The first hit on a full health bar only does half, so make it a light one.',
    art: (a) => ({
      back: '#74889c', side: '#a4b8c8', belly: '#dce8f0', fins: dye(a.fins, '#6c8094', '#e8f4fc'),
      pats: [{ k: 'blotch', col: '#e8f4fc', scale: 10, cover: 0.36, v0: 0.05, seed: 2 }, { k: 'spots', col: '#5c7084', n: 13, r: 0.14, seed: 6 }, scars('#50647c', 0.5, 0.66, -0.3, 0.3)],
      eye: { ...a.eye, iris: '#e8fcff', r: 0.02 },
    }),
  }),
  legend('grey-lady', {
    of: 'great-white', name: 'Grey Lady', m: 6.4, kg: 2000, total: 500, lv: 50, fit: 52, bars: 3, at: 'blue', style: 'bruiser', abil: 'blood-frenzy',
    story: 'A great white called Deep Blue has been filmed off Mexico and Hawaii. She is thought to be close to 20 feet long, but nobody has ever put a tape measure to her.',
    moves: ['bite-and-wait', 'slingjaw', 'wave-ram', 'undertow'], rage: 'blood-scent',
    plan: 'She bites once and waits. A fish down to half its health takes double, and every fish she knocks out makes her stronger.',
    tip: 'Swap a hurt fish out before she finishes it, or heal it. A broken health bar takes her boosts away.',
    art: (a) => ({
      back: '#8c949c', side: '#b8c0c8', belly: '#fcfcfc', bot: thick(a.bot, 1.2), wid: thick(a.wid, 1.15), fins: dye(a.fins, '#848c98'),
      pats: [{ k: 'blotch', col: '#a4acb4', scale: 7, cover: 0.3, v0: 0.1, seed: 9 }, scars('#5c6470', 0.34, 0.5, 0.05, 0.75), scars('#5c6470', 0.68, 0.76, 0, 0.6, 2)],
      eye: { ...a.eye, r: 0.018 },
    }),
  }),
  legend('the-messenger', {
    of: 'oarfish', name: 'The Messenger', m: 8, kg: 272, lv: 57, fit: 57, bars: 3, at: 'deep-mid', style: 'trickster', abil: 'omen',
    story: 'Japanese stories call the oarfish the messenger from the palace of the sea god. When one comes to the surface, people say, an earthquake is on its way.',
    moves: ['bad-news', 'quake-omen', 'prism-beam', 'serpent-coil'], rage: 'dazzle-display',
    plan: 'It brings bad news, and your fish lose their heads. All your moves use double PP.',
    tip: 'Steadfast fish never get confused. Each Quake Omen leaves it weaker, so that is your moment.',
    art: (a) => ({
      back: '#a898e0', side: '#e0dcfc', belly: '#f8f4ff', fins: a.fins.map((f, i) => ({ ...f, col: i === 1 ? '#fc4c70' : '#e03468', edge: '#fcd468', edgeW: 0.22, ...(i === 1 && { h: thick(f.h, 1.25) }) })),
      pats: [{ k: 'bars', col: '#8c80d0', n: 18, from: 0.1, to: 0.96, w: 0.24, lean: -0.5, v0: -0.4 }],
      eye: { ...a.eye, iris: '#fcd860', r: 0.016 },
    }),
  }),
  legend('old-fourlegs', {
    of: 'coelacanth', name: 'Old Fourlegs', m: 1.9, kg: 95, lv: 64, fit: 62, bars: 4, at: 'deep', style: 'reader', abil: 'steadfast',
    story: 'Science knew coelacanths only from very old rocks, until a museum curator found one in a fishing boat in 1938. The man who named it called it Old Fourlegs.',
    moves: ['back-from-the-dead', 'coral-crunch', 'seabed-slam', 'counter-thrash'], rage: 'urchin-field',
    plan: 'It has outlasted everything, your boosts too. Hit it hard with a physical move and it may hit back twice as hard.',
    tip: 'Do not count on boosts. Mix physical and special moves, and swap little: the floor fills up with urchins.',
    art: (a) => ({
      back: '#141c44', side: '#24386c', belly: '#40609c', top: thick(a.top, 1.08), bot: thick(a.bot, 1.08), fins: dye(a.fins, '#2c4884', '#6c98c8'),
      pats: [{ k: 'scales', col: '#1c2c5c', n: 15, from: 0.28, to: 1, v0: -0.8, v1: 0.8 }, { k: 'blotch', col: '#f0f8fc', scale: 17, cover: 0.3, from: 0.08, seed: 4 }],
      eye: { ...a.eye, iris: '#70fcb8', r: 0.033 },
    }),
  }),
];
export const LEGEND_BY: Record<string, Legend> = Object.fromEntries(LEGENDS.map((l) => [l.id, l]));
