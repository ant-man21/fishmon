// Bluegill, Smallmouth Bass, Largemouth Bass (sunfish family, Centrarchidae)
import { S, bot, pec, pelv, tail, top } from '../../art/parts.ts';
import type { Entry } from '../species.ts';

export const sunfish: Entry[] = [
  {
    id: 'bluegill', name: 'Bluegill', sci: 'Lepomis macrochirus', types: ['KELP'], kind: 'Weedbed',
    water: 'POND', salt: 'FRESH', m: 0.41, kg: 2.1,
    dex: 'Males fan out saucer-shaped nests side by side in the shallows and guard them against everyone, including their neighbours.',
    base: [45, 50, 50, 48, 52, 55], abil: ['weedbound'],
    learn: 'tail-smack@1 weed-whip@1 quick-nip@6 frond-flurry@10 chase-off@11 tangle@13 lip-lock@17 root-drain@21 bait-ball@25 kelp-cutter@30 sun-soak@36',
    hook: { at: 'pond lake', cover: 'weeds wood open', bait: 'worm cricket fly spinner jig', time: 'dawn day dusk', where: 'Eastern and central North America', tip: 'A bit of worm under a small float beside the weeds is how most anglers start.' },
    art: {
      px: 62, back: '#3c6a5c', side: '#5f9c80', belly: '#f2a13c', split: [0.42, -0.42], shine: 0.4,
      top: S(0.03, 0.13, 0.225, 0.27, 0.21, 0.1, 0.055), bot: S(0.03, 0.1, 0.18, 0.225, 0.18, 0.085, 0.05), wid: S(0.02, 0.06, 0.085, 0.09, 0.065, 0.035, 0.015),
      pats: [{ k: 'bars', col: '#33594f', n: 6, from: 0.28, to: 0.98, w: 0.42, v0: -0.35, taper: 0.5 }, { k: 'zone', col: '#4a90d8', from: 0.06, to: 0.23, v0: -0.75, v1: -0.12 }, { k: 'dot', col: '#1c2430', u: 0.3, v: 0.12, r: 0.045, rv: 0.17 }],
      fins: [top(0.27, 0.62, [0.07, 0.12, 0.11, 0.1], '#4d8270', { spikes: 9, notch: 0.45, rays: 9 }), top(0.62, 0.84, [0.12, 0.17, 0.08], '#5b9480', { rays: 6 }), bot(0.6, 0.84, [0.08, 0.15, 0.07], '#5b9480', { rays: 6 }), tail(0.36, [0.2, 0.14, 0.2], '#4d8270', { rays: 8 }), pec(0.33, -0.18, 0.2, '#e8c070', { rays: 4 }), pelv(0.36, 0.15, '#f0b050')],
      eye: { u: 0.12, v: 0.42, r: 0.036, iris: '#c04830' }, mouth: { u: 0.07, v: 0.1 }, gill: { u: 0.25, h: 0.7 },
    },
  },
  {
    id: 'smallmouth-bass', name: 'Smallmouth Bass', sci: 'Micropterus dolomieu', types: ['KELP', 'BRAWL'], kind: 'Bronzeback',
    water: 'RIVER', salt: 'FRESH', m: 0.69, kg: 5.4,
    dex: 'Anglers call it the hardest-fighting freshwater fish for its size. The father guards the eggs and then the fry, without eating much himself.',
    base: [62, 76, 62, 55, 62, 79], abil: ['weedbound', 'steadfast'],
    learn: 'tail-smack@1 weed-whip@1 quick-nip@6 frond-flurry@10 tangle@13 chase-off@14 lip-lock@16 spiny-dorsal@20 hook-shake@24 weedbed-ambush@29 kelp-cutter@34 ramming-speed@42',
    hook: { at: 'creek lake river', cover: 'rocks wood', bait: 'plastic minnow crank spinner swim jerk topwater jig fluke', time: 'dawn day dusk', where: 'Rocky rivers and lakes of eastern North America', tip: 'Cast to rocks and slack water beside current. Crayfish are its favourite food.' },
    art: {
      px: 74, back: '#5a5228', side: '#a08a48', belly: '#ece0b8', split: [0.5, -0.5], shine: 0.4,
      top: S(0.03, 0.085, 0.13, 0.165, 0.14, 0.085, 0.05), bot: S(0.035, 0.085, 0.125, 0.15, 0.125, 0.075, 0.045), wid: S(0.03, 0.075, 0.1, 0.1, 0.075, 0.04, 0.02),
      pats: [{ k: 'bars', col: '#6a5a2a', n: 9, from: 0.24, to: 0.98, w: 0.45, v0: -0.45, v1: 0.8, wob: 0.6 }, { k: 'stripe', col: '#5a4c24', v: 0.2, w: 0.14, from: 0.13, to: 0.27 }, { k: 'stripe', col: '#5a4c24', v: -0.2, w: 0.14, from: 0.12, to: 0.27 }],
      fins: [top(0.33, 0.57, [0.05, 0.1, 0.09, 0.05], '#7a6a34', { spikes: 7, notch: 0.5, rays: 7 }), top(0.57, 0.77, [0.08, 0.14, 0.06], '#8a783c', { rays: 6 }), bot(0.62, 0.78, [0.05, 0.12, 0.05], '#8a783c', { rays: 5 }), tail(0.35, [0.2, 0.13, 0.2], '#7a6a34', { rays: 8, edge: '#3c3418', edgeW: 0.2 }), pec(0.29, -0.25, 0.14, '#b8a058', { rays: 4 }), pelv(0.35, 0.12, '#a89050', { rays: 3 })],
      eye: { u: 0.12, v: 0.45, r: 0.032, iris: '#d83828', mood: 'fierce' }, mouth: { u: 0.12, v: -0.15, open: 6, in: '#b86068' }, gill: { u: 0.25, h: 0.7 },
    },
  },
  {
    id: 'largemouth-bass', name: 'Largemouth Bass', sci: 'Micropterus nigricans', types: ['KELP', 'HUNTER'], kind: 'Big Gulp',
    water: 'LAKE', salt: 'FRESH', m: 0.97, kg: 10.1,
    dex: 'It hangs still in the weeds, then opens its huge mouth so fast that the water rushes in and takes the prey with it.',
    base: [92, 116, 80, 62, 80, 85], apex: true, abil: ['ambusher', 'weedbound'],
    learn: 'tail-smack@1 weed-whip@1 quick-nip@6 frond-flurry@10 tangle@13 lip-lock@16 spiny-dorsal@20 show-off-snap@22 hook-shake@24 weedbed-ambush@29 vacuum-maw@34 kelp-cutter@38 slingjaw@44 stalk@50 feeding-frenzy@56',
    extra: 'mud-puff wave-ram',
    hook: { at: 'lake pond', cover: 'weeds wood', bait: 'plastic minnow topwater swim spinner crank fluke jig jerk', time: 'dawn dusk', where: 'Eastern North America, stocked worldwide', tip: 'Work a topwater frog over the weeds at dawn, then slow down with a plastic worm.' },
    art: {
      px: 88, back: '#46682c', side: '#93a64c', belly: '#ece8c8', split: [0.4, -0.35], shine: 0.4,
      top: [[0, 0.014], [0.08, 0.056], [1 / 6, 0.092], [2 / 6, 0.135], [3 / 6, 0.172], [4 / 6, 0.148], [5 / 6, 0.087], [1, 0.05]],
      bot: [[0, 0.024], [0.08, 0.082], [1 / 6, 0.12], [2 / 6, 0.155], [3 / 6, 0.178], [4 / 6, 0.144], [5 / 6, 0.077], [1, 0.045]],
      wid: [[0, 0.026], [0.08, 0.066], [1 / 6, 0.094], [2 / 6, 0.115], [3 / 6, 0.11], [4 / 6, 0.08], [5 / 6, 0.04], [1, 0.02]],
      pats: [{ k: 'blotch', col: '#5b7a35', scale: 14, cover: 0.42, v0: 0.1, v1: 0.6, from: 0.25 }, { k: 'stripe', col: '#2c4220', v: 0.02, w: 0.26, from: 0.2, wob: 0.14 }],
      fins: [top(0.34, 0.56, [0.05, 0.12, 0.1, 0.04], '#6f8a3e', { spikes: 7, notch: 0.5, rays: 7 }), top(0.57, 0.76, [0.08, 0.145, 0.05], '#7f9646', { rays: 6 }), bot(0.63, 0.77, [0.05, 0.12, 0.04], '#8a9a4e', { rays: 5 }), tail(0.35, [0.2, 0.13, 0.2], '#6f8a3e', { rays: 8 }), pec(0.29, -0.25, 0.14, '#a4b060', { rays: 4 }), pelv(0.36, 0.12, '#9aa858', { rays: 3 })],
      eye: { u: 0.125, v: 0.5, r: 0.031, iris: '#e8b030', mood: 'fierce' }, mouth: { u: 0.19, v: -0.5, tip: 0.35, open: 3, jut: 0.06, in: '#b87070', bone: { col: '#a8b468', h: 0.036, past: 0.016 } }, gill: { u: 0.26, h: 0.7 },
    },
  },
];
