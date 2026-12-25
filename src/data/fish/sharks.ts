// Blacktip Reef Shark, Great White, plus the Great Hammerhead, Greenland and Whale Sharks
import { S, bot, tail, top, wing, blotch, stripe } from '../../art/parts.ts';
import type { Entry } from '../species.ts';

export const sharks: Entry[] = [
  {
    id: 'blacktip-reef-shark', name: 'Blacktip Reef Shark', sci: 'Carcharhinus melanopterus', types: ['HUNTER'], kind: 'Reef Patrol',
    water: 'REEF', salt: 'SALT', m: 2, kg: 24,
    dex: 'It patrols water so shallow that its fin cuts the surface, and often keeps to the same few reefs for years.',
    base: [58, 76, 56, 46, 52, 86], abil: ['sandpaper-skin', 'ampullae'],
    learn: 'quick-nip@1 fin-nip@1 tide-slap@7 startle@13 slingjaw@19 undertow@25 blood-scent@31 wave-ram@37 lightless-lunge@43',
    hook: { teeth: true, at: 'reef', cover: 'open rocks', bait: 'cut minnow', time: 'dawn dusk', where: 'Indian and Pacific reefs', tip: 'It patrols water so shallow that its black fin tip shows.' },
    art: {
      px: 88, back: '#8a8468', side: '#a8a284', belly: '#f4f2e8', split: [0.4, -0.25], shine: 0.35,
      top: S(0.018, 0.055, 0.08, 0.095, 0.075, 0.045, 0.024), bot: S(0.014, 0.05, 0.075, 0.085, 0.065, 0.038, 0.022), wid: S(0.03, 0.065, 0.08, 0.08, 0.055, 0.03, 0.014),
      fins: [top(0.36, 0.49, [0.05, 0.14, 0.05], '#9a9478', { sweep: 0.75, edge: '#1c1c24', edgeW: 0.32 }), top(0.76, 0.82, [0.03, 0.045, 0.02], '#9a9478', { sweep: 0.8, edge: '#1c1c24', edgeW: 0.4 }), bot(0.76, 0.82, [0.03, 0.045, 0.02], '#a8a284', { sweep: 0.8, edge: '#1c1c24', edgeW: 0.4 }), tail(0.34, [0.13, 0.1, 0.04, 0.05, 0.19, 0.27], '#9a9478', { lift: 0.06, edge: '#1c1c24', edgeW: 0.25 }), wing(0.25, 0.2, '#9a9478', { edge: '#1c1c24', edgeW: 0.25 }), { at: 'side', u: [0.58, 0.63], v: -0.8, h: [[0, 0.07], [1, 0.02]], out: 0.5, lift: -0.5, fan: 0, col: '#a8a284' }],
      eye: { u: 0.1, v: 0.2, r: 0.019, iris: '#d8d0a0', slit: true, mood: 'fierce' }, mouth: { u: 0.11, v: -0.5, open: 9, teeth: 5, tooth: 0.014, in: '#a85860' }, gill: { u: 0.19, n: 5, h: 0.4 }, swim: { amp: 0.045, waves: 0.9 },
    },
  },
  {
    id: 'great-white', name: 'Great White', sci: 'Carcharodon carcharias', types: ['HUNTER', 'TIDE'], kind: 'Apex',
    water: 'COAST', salt: 'SALT', m: 6.4, kg: 2000,
    dex: 'It comes up from below so fast that it can leave the water with a seal in its jaws. It grows new teeth all its life.',
    base: [100, 130, 84, 58, 74, 95], apex: true, abil: ['apex-stare', 'sandpaper-skin', 'blood-frenzy'],
    learn: 'quick-nip@1 fin-nip@1 tide-slap@7 startle@13 slingjaw@19 undertow@25 blood-scent@31 wave-ram@36 breach@42 death-roll@47 feeding-frenzy@54',
    extra: 'lightless-lunge ramming-speed upstream-surge seabed-slam',
    hook: { teeth: true, at: 'blue', cover: 'open deep', bait: 'dive', time: 'dawn day', where: 'Cool coasts worldwide', tip: 'Protected in many countries. A diving cage gives the best view.' },
    art: {
      px: 100, back: '#58646e', side: '#748290', belly: '#f6f8f8', split: [0.35, -0.02], shine: 0.35,
      top: S(0.014, 0.07, 0.115, 0.135, 0.1, 0.052, 0.028), bot: S(0.014, 0.075, 0.125, 0.14, 0.095, 0.045, 0.024), wid: S(0.02, 0.08, 0.11, 0.11, 0.075, 0.035, 0.018),
      fins: [top(0.36, 0.5, [0.05, 0.155, 0.05], '#606c78', { sweep: 0.7 }), top(0.78, 0.83, [0.02, 0.03], '#606c78', { sweep: 0.8 }), bot(0.78, 0.83, [0.02, 0.03], '#8492a0', { sweep: 0.8 }), tail(0.44, [0.17, 0.13, 0.05, 0.05, 0.15, 0.2], '#606c78', { lift: 0.02 }), wing(0.26, 0.25, '#606c78'), { at: 'side', u: [0.6, 0.66], v: -0.8, h: [[0, 0.07], [1, 0.02]], out: 0.5, lift: -0.5, fan: 0, col: '#8492a0' }],
      eye: { u: 0.1, v: 0.22, r: 0.016, iris: '#202428' }, mouth: { u: 0.13, v: -0.35, open: 25, teeth: 8, tooth: 0.028, in: '#b8505c', lip: '#e0a0a0' }, gill: { u: 0.2, n: 5, h: 0.5 }, swim: { amp: 0.035, waves: 0.7 },
    },
  },
  {
    id: 'great-hammerhead', name: 'Great Hammerhead', sci: 'Sphyrna mokarran', types: ['HUNTER', 'VOLT'], kind: 'Metal Detector',
    water: 'COAST', salt: 'SALT', m: 6.1, kg: 450,
    dex: 'The wide head is packed with electric sensors. It sweeps the sand like a metal detector for hidden stingrays, then pins them down with it.',
    base: [90, 117, 84, 76, 80, 80], apex: true, abil: ['ampullae', 'sandpaper-skin'],
    learn: 'quick-nip@1 static-nip@1 tide-slap@7 whisker-sweep@13 electrosense@19 slingjaw@25 taser-tail@31 hammer-pin@37 blood-scent@43 feeding-frenzy@50',
    extra: 'shock-pulse seabed-slam wave-ram ramming-speed',
    hook: { teeth: true, at: 'blue flats', cover: 'deep open', bait: 'dive cut', time: 'dusk night', where: 'Warm seas worldwide', tip: 'Critically endangered. It follows stingrays over the sand.' },
    art: {
      px: 104, yaw: 16, pitch: 15, back: '#6c6c5c', side: '#8c8c78', belly: '#f0eee4', split: [0.35, -0.2], shine: 0.35,
      top: S(0.028, 0.05, 0.085, 0.11, 0.09, 0.048, 0.026), bot: S(0.022, 0.05, 0.085, 0.1, 0.072, 0.04, 0.022), wid: S(0.05, 0.065, 0.09, 0.098, 0.066, 0.034, 0.016),
      fins: [top(0.32, 0.46, [0.08, 0.27, 0.07], '#74745f', { sweep: 0.55 }), top(0.74, 0.82, [0.04, 0.07, 0.02], '#74745f', { sweep: 0.8 }), bot(0.72, 0.8, [0.04, 0.06, 0.02], '#9c9c88', { sweep: 0.8 }), tail(0.42, [0.16, 0.12, 0.05, 0.06, 0.22, 0.3], '#74745f', { lift: 0.08 }), wing(0.23, 0.2, '#74745f'), { at: 'side', u: [0.56, 0.62], v: -0.8, h: [[0, 0.08], [1, 0.02]], out: 0.5, lift: -0.5, fan: 0, col: '#9c9c88' }],
      extras: [{ k: 'hammer', u: 0.03, w: 0.21, len: 0.05, h: 0.026, col: '#84846e' }],
      eye: { u: 0.05, v: 0.2, r: 0.016, iris: '#d8d098' }, mouth: { u: 0.12, v: -0.75, open: 0, in: '#a85860' }, gill: { u: 0.18, n: 5, h: 0.4 }, swim: { amp: 0.045, waves: 0.9 },
    },
  },
  {
    id: 'greenland-shark', name: 'Greenland Shark', sci: 'Somniosus microcephalus', types: ['FROST', 'ABYSS'], kind: 'Centuries-Old',
    water: 'POLAR', salt: 'SALT', m: 6.4, kg: 1000,
    dex: 'The longest-lived animal with a backbone. Some alive today were probably born before the United States existed.',
    base: [132, 101, 96, 66, 92, 22], apex: true, abil: ['deep-calm', 'sandpaper-skin'],
    learn: 'cold-snap@1 gloom-nip@1 numbing-cold@8 blank-stare@14 ice-fin@20 lightless-lunge@26 mucus-cocoon@32 antifreeze@38 floe-crash@44 phantom-drift@51',
    extra: 'slingjaw seabed-slam marine-snow brinicle',
    hook: { teeth: true, at: 'ice deep', cover: 'deep open', bait: 'cut squid', where: 'Arctic and North Atlantic', tip: 'Slow and often nearly blind, it finds food by smell.' },
    art: {
      px: 104, back: '#54504c', side: '#746e68', belly: '#948c84', split: [0.4, -0.5], shine: 0.2, pitch: 3,
      top: S(0.055, 0.098, 0.125, 0.135, 0.11, 0.066, 0.038), bot: S(0.05, 0.095, 0.125, 0.135, 0.105, 0.06, 0.034), wid: S(0.06, 0.105, 0.125, 0.13, 0.09, 0.046, 0.02),
      pats: [blotch('#5c5854', 9, 0.42, { seed: 2 }), blotch('#8c867e', 17, 0.27, { seed: 8, v0: -0.6 }), stripe('#a8a298', 0.32, 0.05, { from: 0.42, to: 0.55 }), stripe('#a8a298', 0.02, 0.05, { from: 0.62, to: 0.72 })],
      fins: [top(0.44, 0.55, [0.04, 0.075, 0.035], '#5c5854', { sweep: 0.7 }), top(0.74, 0.82, [0.03, 0.06, 0.02], '#5c5854', { sweep: 0.7 }), tail(0.4, [0.18, 0.1, 0.09, 0.17, 0.25], '#5c5854', { lift: 0.04 }), wing(0.26, 0.16, '#5c5854'), { at: 'side', u: [0.66, 0.73], v: -0.8, h: [[0, 0.09], [1, 0.03]], out: 0.5, lift: -0.5, fan: 0, col: '#6c6660' }],
      extras: [{ k: 'whisker', u: 0.105, v: 0.16, dx: 0.035, dy: -0.045, dz: 0.01, col: '#f0e0b8', both: false }],
      eye: { u: 0.09, v: 0.25, r: 0.022, iris: '#90b8b0' }, mouth: { u: 0.11, v: -0.5, open: 5, teeth: 5, tooth: 0.01, in: '#5c3c40' }, gill: { u: 0.21, n: 5, h: 0.25 }, swim: { amp: 0.03, waves: 0.8 },
    },
  },
  {
    id: 'whale-shark', name: 'Whale Shark', sci: 'Rhincodon typus', types: ['TIDE', 'LUMEN'], kind: 'Star Giant', legend: true,
    water: 'OCEAN', salt: 'SALT', m: 17, kg: 34000,
    dex: 'The biggest fish alive, and it eats plankton. Its spots are as unique as a fingerprint; researchers match them with software made for mapping stars.',
    base: [162, 86, 96, 98, 106, 36], abil: ['filter-feeder', 'deep-calm'],
    learn: 'tide-slap@1 glimmer@1 riptide@8 bait-ball@15 slack-tide@18 photophore-flash@22 undertow@28 starfield@34 bubble-nest@40 rogue-wave@46 prism-beam@52 tidal-cannon@58',
    extra: 'wave-ram seabed-slam dazzle-display downpour',
    hook: { at: 'blue reef', cover: 'deep open', bait: 'dive', time: 'day', where: 'Warm oceans worldwide', tip: 'Swim alongside and keep your distance. It only eats tiny things.' },
    art: {
      px: 100, pitch: 5, back: '#34587c', side: '#446c90', belly: '#f0f4f4', split: [0.3, -0.4], shine: 0.25, sq: 2.3,
      top: S(0.045, 0.075, 0.095, 0.11, 0.09, 0.05, 0.026), bot: S(0.045, 0.075, 0.1, 0.11, 0.08, 0.04, 0.022), wid: S(0.11, 0.13, 0.125, 0.115, 0.08, 0.04, 0.018),
      pats: [{ k: 'spots', col: '#dcecf4', n: 15, r: 0.25, v0: -0.4, seed: 3 }, { k: 'bars', col: '#7ca4c0', n: 13, from: 0.24, to: 0.95, w: 0.16, v0: -0.1 }],
      fins: [top(0.45, 0.58, [0.05, 0.12, 0.04], '#34587c', { sweep: 0.75, spots: { col: '#dcecf4', n: 4, r: 0.2 } }), top(0.74, 0.79, [0.02, 0.04, 0.02], '#34587c', { sweep: 0.8 }), tail(0.48, [0.15, 0.12, 0.05, 0.05, 0.18, 0.25], '#34587c', { lift: 0.06, spots: { col: '#dcecf4', n: 6, r: 0.2 } }), wing(0.24, 0.24, '#34587c', { spots: { col: '#dcecf4', n: 4, r: 0.2 } }), { at: 'side', u: [0.62, 0.67], v: -0.8, h: [[0, 0.07], [1, 0.02]], out: 0.5, lift: -0.5, fan: 0, col: '#5880a0' }],
      eye: { u: 0.055, v: -0.1, r: 0.012, iris: '#a0c8e0' }, mouth: { u: 0.045, v: -0.1, open: 26, in: '#5c3440', lip: '#a8c0cc' }, gill: { u: 0.16, n: 5, h: 0.55 }, swim: { amp: 0.035, waves: 0.7 },
    },
  },
];
