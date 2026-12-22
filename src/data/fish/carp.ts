// Goldfish and koi (both carp), and the Asian arowana, the dragon fish
import { S, bot, pec, pelv, tail, top } from '../../art/parts.ts';
import type { Entry } from '../species.ts';

export const carp: Entry[] = [
  {
    id: 'goldfish', name: 'Goldfish', sci: 'Carassius auratus', types: ['SCHOOL'], kind: 'Fishbowl',
    water: 'POND', salt: 'FRESH', m: 0.48, kg: 1.6,
    dex: 'The three-second memory is a myth: goldfish can be trained and remember it for months. Given room, they grow far bigger than any bowl.',
    base: [50, 54, 48, 44, 52, 66], edge: [-110, 'Bred for bright colours, not for battle.'], abil: ['steadfast', 'shoalmate'],
    learn: 'fin-tap@1 tide-slap@4 quick-dart@7 startle@11 all-together@13 swarm@15 riptide@20 flash-turn@25 school-rush@31',
    hook: { at: 'pond far', cover: 'weeds open', bait: 'corn net worm', time: 'day', where: 'East Asia, and ponds everywhere', tip: 'Pets let loose grow big and push out native fish. Never release one.' },
    art: {
      scale: 1.5, px: 56, back: '#f07820', side: '#f89830', belly: '#fcd888', split: [0.5, -0.45], shine: 0.6,
      top: S(0.04, 0.13, 0.21, 0.25, 0.18, 0.09, 0.055), bot: S(0.04, 0.12, 0.19, 0.225, 0.17, 0.08, 0.05), wid: S(0.03, 0.09, 0.13, 0.14, 0.09, 0.04, 0.018),
      pats: [{ k: 'scales', col: '#f08020', n: 15, from: 0.3, to: 0.9, v0: -0.6, v1: 0.7 }],
      fins: [top(0.34, 0.7, [0.12, 0.17, 0.1, 0.05], '#f8a040', { rays: 8, edge: '#fcd070', edgeW: 0.25 }), bot(0.7, 0.82, [0.1, 0.13, 0.05], '#f8a848', { rays: 4 }), tail(0.62, [0.42, 0.22, 0.42], '#f89838', { rays: 9, edge: '#fcd070', edgeW: 0.3 }), pec(0.3, -0.45, 0.17, '#f8b050', { rays: 4 }), pelv(0.44, 0.17, '#f8b050', { rays: 3 })],
      eye: { u: 0.13, v: 0.3, r: 0.042, iris: '#f8e8c0' }, mouth: { u: 0.05, v: 0 }, gill: { u: 0.25, h: 0.7 },
    },
  },
  {
    id: 'koi', name: 'Koi', sci: 'Cyprinus rubrofuscus', types: ['SCHOOL', 'TIDE'], kind: 'Living Jewel',
    water: 'POND', salt: 'FRESH', m: 0.9, kg: 12,
    dex: 'Rice farmers in Niigata, Japan, bred these colours out of plain food carp in the 1800s. A prize koi has sold for over a million dollars.',
    base: [76, 70, 70, 66, 74, 66], edge: [-110, 'Bred for its colours: bright, tame and easy to spot.'], abil: ['steadfast', 'shed-slime', 'shoalmate'],
    learn: 'fin-tap@1 tide-slap@4 quick-dart@7 startle@11 swarm@15 slack-tide@15 lead-change@16 riptide@18 flash-turn@23 wave-ram@28 school-rush@33 bait-ball@37 upstream-surge@43',
    hook: { rare: 3, at: 'far pond', cover: 'weeds open', bait: 'corn worm', time: 'day', where: 'Bred in Japan from the Amur carp', tip: 'It takes floating bread. Nearly all koi belong to someone, so ask first.' },
    art: {
      scale: 1.7, px: 78, back: '#f4eee4', side: '#f8f4ec', belly: '#fcfaf4', split: [0.5, -0.45], shine: 0.5,
      top: S(0.03, 0.08, 0.13, 0.155, 0.125, 0.08, 0.055), bot: S(0.03, 0.08, 0.125, 0.145, 0.12, 0.075, 0.05), wid: S(0.035, 0.085, 0.115, 0.115, 0.085, 0.045, 0.02),
      pats: [{ k: 'zone', col: '#f04828', from: 0.04, to: 0.19, v0: 0.1, wob: 0.7 }, { k: 'blotch', col: '#f04828', scale: 5.5, cover: 0.52, v0: -0.25, from: 0.26, to: 0.92, seed: 12 }, { k: 'blotch', col: '#24242c', scale: 8, cover: 0.33, v0: 0.05, from: 0.22, to: 0.9, seed: 21 }],
      fins: [top(0.36, 0.72, [0.09, 0.11, 0.07, 0.05], '#f0e8dc', { rays: 8 }), bot(0.72, 0.83, [0.09, 0.08, 0.04], '#f0e8dc', { rays: 4 }), tail(0.36, [0.21, 0.12, 0.21], '#f0e8dc', { rays: 8 }), pec(0.25, -0.5, 0.17, '#f4ecdf', { rays: 5, out: 0.5 }), pelv(0.45, 0.12, '#f4ecdf', { rays: 3 })],
      extras: [{ k: 'whisker', u: 0.03, v: -0.3, dx: 0, dy: -0.06, dz: 0.05, col: '#f0a080' }],
      eye: { u: 0.11, v: 0.32, r: 0.026, iris: '#e8c060' }, mouth: { u: 0.05, v: -0.2 }, gill: { u: 0.22, h: 0.7 },
    },
  },
  {
    id: 'asian-arowana', name: 'Asian Arowana', sci: 'Scleropages formosus', types: ['ANCIENT', 'GLIDE'], kind: 'Dragon Fish',
    water: 'RIVER', salt: 'FRESH', m: 0.9, kg: 7,
    dex: 'Its big metallic scales and whiskers earned it the name dragon fish. The father carries the eggs and young in his mouth for weeks.',
    base: [87, 115, 88, 84, 78, 92], edge: [55, 'The dragon fish: armoured scales and teeth on its tongue.'], abil: ['mouthbrooder', 'plated-scales'],
    learn: 'fin-tap@1 relic-nip@4 quick-dart@7 leap-strike@15 riptide@18 flash-turn@23 wing-slap@28 serpent-coil@36 sail-slash@41 dragon-gate@46 primeval-rage@52',
    extra: 'plate-slam chrome-rush breach upstream-surge fossil-force',
    hook: { rare: 4, at: 'far', cover: 'wood weeds', bait: 'dive', time: 'dusk night', where: 'Southeast Asia', tip: 'Endangered. International law bans trade in wild ones.' },
    art: {
      scale: 2.2, px: 94, back: '#8c2c28', side: '#e05030', belly: '#f8b850', split: [0.6, -0.5], shine: 0.9,
      top: S(0.02, 0.05, 0.085, 0.115, 0.115, 0.085, 0.05), bot: S(0.035, 0.09, 0.125, 0.14, 0.13, 0.085, 0.045), wid: S(0.025, 0.055, 0.07, 0.07, 0.055, 0.032, 0.015),
      pats: [{ k: 'scales', col: '#f8c850', n: 12, from: 0.24, to: 0.96, v0: -0.95, v1: 0.75 }, { k: 'zone', col: '#e89038', from: 0.1, to: 0.23, v0: -0.6, v1: 0.3 }],
      fins: [top(0.68, 0.93, [0.05, 0.12, 0.12, 0.05], '#c83428', { rays: 8 }), bot(0.6, 0.94, [0.05, 0.14, 0.14, 0.06], '#c83428', { rays: 10 }), tail(0.28, [0.14, 0.2, 0.14], '#c83428', { rays: 8 }), pec(0.24, -0.55, 0.24, '#d84030', { rays: 5, lift: -0.45, sweep: 0.4 }), pelv(0.5, 0.12, '#d84030', { rays: 3 })],
      extras: [{ k: 'whisker', u: 0.012, v: -0.5, dx: -0.13, dy: 0.05, dz: 0.03, curl: 0.6, col: '#e05030' }],
      eye: { u: 0.09, v: 0.35, r: 0.028, iris: '#f8e060', mood: 'fierce' }, mouth: { u: 0.12, v: 0.05, lip: '#c86838' }, gill: { u: 0.21, h: 0.8 },
    },
  },
];
