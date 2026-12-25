// The legends: six single fish with a name of their own. They are in no water, on
// no map and in no Fishdex; you find them on a page of the menu and fight one of
// them alone, with your whole team. They cannot be caught. Each has a trick that
// beats one lazy way to fight, its level never changes, and the rival of a water
// (`after`) knows where it is. scripts/legends.ts plays them.
import { FISH } from './dex.ts';
import { stretch } from './power.ts';
import type { Species } from './species.ts';
import type { ArtSpec, Curve } from '../art/spec.ts';

export interface Legend {
  id: string;
  /** the kind of fish it is */
  of: string;
  /** what people call it besides its name */
  title: string;
  /** whoever has beaten the rival of this water can fight it */
  after: string;
  lv: number;
  moves: string[];
  /** where it is fought: the look of a place, whose climate counts */
  arena: string;
  /** what people say about it */
  tale: string;
  /** what it does to you, and what helps against it; whoever finds things out alone is only told the first */
  does: string; tip: string;
  /** the truth behind its trick */
  real: string;
  /** what you get to hang up at your pond, and what is said about it */
  prize: string; prizeAbout: string;
  coins: number;
  col: string;
  fish: Species;
}

const wider = (c: Curve, k: number): Curve => c.map(([u, v]) => [u, v * k]);
const kind = (id: string): Species => FISH.find((f) => f.id === id)!;
/** The same kind of fish with a name, a size and a look of its own. `total` is its strength in Fishdex points, `giant` how many fish its health is worth. */
function named(of: string, id: string, name: string, o: { m: number; kg: number; total: number; giant: number; abil: string; moves: string[] }, look: (a: ArtSpec) => Partial<ArtSpec>): Species {
  const f = kind(of), { legend: _, ...rest } = f;
  return { ...rest, id, name, m: o.m, kg: o.kg, base: stretch(f.base, o.total), giant: o.giant, abil: [o.abil], learn: o.moves.map((x) => `${x}@1`).join(' '), extra: undefined, art: { ...f.art, ...look(f.art) } };
}
type Raw = Omit<Legend, 'fish'> & { name: string; m: number; kg: number; total: number; giant: number; abil: string; look: (a: ArtSpec) => Partial<ArtSpec> };

const RAW: Raw[] = [
  {
    id: 'duchess', of: 'largemouth-bass', name: 'The Duchess', title: 'Queen of the weed bed', after: 'lake', lv: 30, col: '#5c8c3c',
    m: 0.99, kg: 10.3, total: 470, giant: 3.2, abil: 'seen-it-all', moves: ['vacuum-maw', 'kelp-cutter', 'spiny-dorsal', 'show-off-snap'], arena: 'lake-beds',
    tale: 'A bass heavier than any on record. Half the lures of Big Lake have hung in her lip.',
    does: 'She has seen every lure there is: the same move twice in a row does half. And the more you boost, the harder she snaps.',
    tip: 'Take turns between two strong moves, and do not boost.',
    real: 'Bass learn. In lakes that are fished a lot they stop biting on lures they have met before.',
    prize: 'Her old frog', prizeAbout: 'The frog that hung in her lip, chewed flat.', coins: 80,
    look: (a) => ({ top: wider(a.top, 1.12), bot: wider(a.bot, 1.34), wid: wider(a.wid, 1.3), back: '#2f4c22', side: '#7c9438', belly: '#f0e4b8', shine: 0.5, eye: { ...a.eye, r: 0.034, iris: '#f8c020' },
      pats: [{ k: 'blotch', col: '#486a2c', scale: 13, cover: 0.45, v0: 0.05, v1: 0.7, from: 0.22, seed: 4 }, { k: 'stripe', col: '#1c2e18', v: 0.02, w: 0.32, from: 0.2, wob: 0.2 }, { k: 'zone', col: '#d8c890', from: 0.47, to: 0.485, v0: -0.05, v1: 0.55, lean: 0.35 }, { k: 'zone', col: '#d8c890', from: 0.52, to: 0.535, v0: -0.1, v1: 0.45, lean: 0.35 }],
      extras: [{ k: 'leaf', u: 0.045, v: -0.7, ang: -96, len: 0.1, w: 0.035, col: '#e83c34', z: 0.05 }, { k: 'leaf', u: 0.075, v: -0.75, ang: -72, len: 0.12, w: 0.03, col: '#f8d050', z: 0.055 }, { k: 'whisker', u: 0.1, v: -0.7, dx: 0.06, dy: -0.16, dz: 0.02, curl: 0.05, col: '#e8f0f8' }] }),
  },
  {
    id: 'old-iron', of: 'white-sturgeon', name: 'Old Iron', title: 'The plated giant', after: 'rainy', lv: 44, col: '#a8683c',
    m: 6.3, kg: 830, total: 560, giant: 3.1, abil: 'iron-plates', moves: ['chrome-rush', 'chase-off', 'seabed-slam', 'ancestral-pulse'], arena: 'rainy-mouth',
    tale: 'Older than the bridge it lies under. It broke four rods in one summer and never hurried.',
    does: 'Its plates halve every physical hit, until they crack at half its health.',
    tip: 'Open with special moves, then send in your hardest hitters when the plates crack.',
    real: 'Sturgeon have rows of bony plates instead of scales. A big white sturgeon can be over 100 years old.',
    prize: 'A bony plate', prizeAbout: 'One of its plates, as heavy as a horseshoe.', coins: 120,
    look: (a) => ({ back: '#3c3432', side: '#7c5c48', belly: '#d8c8b0', shine: 0.55, top: wider(a.top, 1.16), bot: wider(a.bot, 1.2), wid: wider(a.wid, 1.15), eye: { ...a.eye, r: 0.016, iris: '#f89030' },
      pats: [{ k: 'blotch', col: '#a8582c', scale: 12, cover: 0.3, seed: 5 }, { k: 'spots', col: '#f4ead0', n: 17, r: 0.28, v0: -0.04, v1: 0.14, from: 0.22, seed: 1 }, { k: 'spots', col: '#d8c4a4', n: 17, r: 0.22, v0: -0.72, v1: -0.56, from: 0.3, to: 0.74, seed: 2 }],
      fins: a.fins.map((f, i) => (i === 0 ? { ...f, h: wider(f.h, 1.7), col: '#e8dcc4' } : { ...f, col: '#5c4438', edge: '#c88048', edgeW: 0.2 })),
      extras: [0.05, 0.075, 0.1].map((u, i) => ({ k: 'whisker' as const, u, v: -0.95, dx: -0.012 + i * 0.006, dy: -0.09, dz: 0.02, curl: 0.03, col: '#d8c0a0' })) }),
  },
  {
    id: 'old-fourlegs', of: 'coelacanth', name: 'Old Fourlegs', title: 'Back from the dead', after: 'reef', lv: 66, col: '#3c60a8',
    m: 2, kg: 110, total: 690, giant: 4.2, abil: 'four-lives', moves: ['atoll-crash', 'serpent-coil', 'slack-tide', 'ancestral-pulse'], arena: 'reef-wall',
    tale: 'Everyone knew it had died out with the dinosaurs. Nobody had told the fish.',
    does: 'When it falls it comes back once, with half its health, and every stat change is gone.',
    tip: 'Do not spend everything on the first round. Keep two healthy fish for the second.',
    real: 'Coelacanths were thought to have been gone for 66 million years, until one lay in a fishing net in South Africa in 1938.',
    prize: 'A blue scale', prizeAbout: 'A scale as big as a coin, with a white fleck like no other.', coins: 170,
    look: (a) => ({ back: '#182c58', side: '#28488c', belly: '#4468a4', shine: 0.45, top: wider(a.top, 1.1), bot: wider(a.bot, 1.1), wid: wider(a.wid, 1.12), eye: { ...a.eye, r: 0.036, iris: '#a8ffb0', mood: 'fierce' }, mouth: { ...a.mouth, open: 16, teeth: 4, tooth: 0.014 },
      pats: [{ k: 'scales', col: '#1c3870', n: 14, from: 0.28, to: 1, v0: -0.8, v1: 0.8 }, { k: 'blotch', col: '#f0f8fc', scale: 11, cover: 0.42, from: 0.06, seed: 3 }, { k: 'blotch', col: '#78a068', scale: 18, cover: 0.2, v0: 0.4, seed: 12 }],
      fins: a.fins.map((f) => ({ ...f, col: '#223c78', edge: '#88b8f0', edgeW: 0.16 })) }),
  },
  {
    id: 'grey-lady', of: 'great-white', name: 'Grey Lady', title: 'The shadow below', after: 'kelp', lv: 71, col: '#7c8c9c',
    m: 6.6, kg: 2200, total: 680, giant: 3.9, abil: 'from-below', moves: ['slingjaw', 'wave-ram', 'lightless-lunge', 'startle'], arena: 'kelp-bay',
    tale: 'Captains give her a name and turn their boats. She has scars from things that never came back.',
    does: 'She waits below: a fish that has just come in takes much harder hits.',
    tip: 'Do not swap back and forth. Send one that can take a bite and let it stay.',
    real: 'White sharks come up at seals from straight below, fast enough to leave the water. If the first rush misses, they mostly give up.',
    prize: 'A white tooth', prizeAbout: 'A tooth as long as your finger. She has many more.', coins: 190,
    look: (a) => ({ back: '#8c949c', side: '#b4bcc4', belly: '#ffffff', shine: 0.3, bot: wider(a.bot, 1.14), wid: wider(a.wid, 1.12), eye: { ...a.eye, r: 0.018, iris: '#101418' }, mouth: { ...a.mouth, open: 34, teeth: 9, tooth: 0.036 },
      pats: [{ k: 'zone', col: '#e8c4c4', from: 0.5, to: 0.515, v0: 0.05, v1: 0.75, lean: 0.9 }, { k: 'zone', col: '#e8c4c4', from: 0.56, to: 0.573, v0: 0, v1: 0.65, lean: 0.9 }, { k: 'zone', col: '#e8c4c4', from: 0.62, to: 0.632, v0: 0.05, v1: 0.55, lean: 0.9 }, { k: 'blotch', col: '#9ca4ae', scale: 12, cover: 0.3, v0: 0.05, seed: 9 }, { k: 'zone', col: '#d08890', from: 0.12, to: 0.13, v0: 0.5, v1: 0.95, lean: -0.5 }],
      fins: a.fins.map((f, i) => (i === 0 ? { ...f, col: '#848c96', spikes: 3, notch: 0.28 } : { ...f, col: '#8c949e' })) }),
  },
  {
    id: 'old-winter', of: 'greenland-shark', name: 'Old Winter', title: 'Born before your country', after: 'ice', lv: 76, col: '#58a0b8',
    m: 7, kg: 1200, total: 625, giant: 2.3, abil: 'old-winter', moves: ['ice-fin', 'lightless-lunge', 'floe-crash', 'slack-tide'], arena: 'ice-glacier',
    tale: 'It was already swimming when the first maps of these waters were drawn. It is in no hurry.',
    does: 'It heals a little every turn, the hail wears you down, and its skin can poison whoever touches it.',
    tip: 'A long fight is its fight. Burn it: while it burns it cannot heal.',
    real: 'Greenland sharks live for centuries. One was dated to almost 400 years. They hardly ever swim faster than you walk.',
    prize: 'A ship\'s bell', prizeAbout: 'It had swallowed a small brass bell. The year on it is 1698.', coins: 210,
    look: (a) => ({ back: '#5c6c70', side: '#84989c', belly: '#b8c8c8', shine: 0.25, top: wider(a.top, 1.12), bot: wider(a.bot, 1.18), wid: wider(a.wid, 1.12), eye: { ...a.eye, r: 0.022, iris: '#f0fcff' },
      pats: [{ k: 'blotch', col: '#546468', scale: 10, cover: 0.42, seed: 2 }, { k: 'blotch', col: '#dcecec', scale: 16, cover: 0.2, v0: 0.1, seed: 7 }, { k: 'spots', col: '#c8dcdc', n: 13, r: 0.16, seed: 6 }],
      fins: a.fins.map((f) => ({ ...f, col: '#687c80', edge: '#d8f0f4', edgeW: 0.22 })), extras: [{ k: 'whisker', u: 0.085, v: 0.25, dx: 0.03, dy: -0.07, dz: 0.01, curl: 0.02, col: '#f8e0c0' }] }),
  },
  {
    id: 'messenger', of: 'oarfish', name: 'The Messenger', title: 'Envoy of the sea god', after: 'deep', lv: 84, col: '#d83c54',
    m: 10, kg: 300, total: 720, giant: 4.8, abil: 'sea-omen', moves: ['ancestral-pulse', 'midnight-zone', 'rogue-wave', 'slack-tide'], arena: 'deep-mid',
    tale: 'When it leaves the deep, people look at the shelves and take the glasses down.',
    does: 'Every third turn the sea floor shakes and throws your fish about. The turn before, the water trembles.',
    tip: 'When the water trembles, swap in a GLIDE fish or take shelter.',
    real: 'In Japan the oarfish is the messenger of the sea god\'s palace and a sign of earthquakes. Scientists checked in 2019: the two have nothing to do with each other.',
    prize: 'A red ribbon', prizeAbout: 'A ray from its crown, long and red. It moves without any wind.', coins: 260,
    look: (a) => ({ back: '#90a8e0', side: '#d4e4fc', belly: '#f4fcff', shine: 1, top: wider(a.top, 1.25), bot: wider(a.bot, 1.25), wid: wider(a.wid, 1.3), eye: { ...a.eye, r: 0.019, iris: '#f8e060' },
      pats: [{ k: 'bars', col: '#5c78c8', n: 16, from: 0.1, to: 0.96, w: 0.26, lean: -0.5, v0: -0.4 }, { k: 'spots', col: '#3850a0', n: 26, r: 0.18, from: 0.08 }],
      fins: a.fins.map((f, i) => ({ ...f, col: '#f02c48', edge: '#ffb0a0', edgeW: 0.24, h: i === 1 ? wider(f.h, 1.5) : i === 0 ? wider(f.h, 1.3) : f.h })) }),
  },
];
export const LEGENDS: Legend[] = RAW.map(({ name, m, kg, total, giant, abil, look, ...l }) => ({ ...l, fish: named(l.of, l.id, name, { m, kg, total, giant, abil, moves: l.moves }, look) }));
export const LEGEND_BY: Record<string, Legend> = Object.fromEntries(LEGENDS.map((l) => [l.id, l]));
