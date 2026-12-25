// Brook Trout, Rainbow Trout, Chinook Salmon (salmon family, Salmonidae)
import { S, bot, pec, pelv, tail, top } from '../../art/parts.ts';
import type { Entry } from '../species.ts';

export const salmon: Entry[] = [
  {
    id: 'brook-trout', name: 'Brook Trout', sci: 'Salvelinus fontinalis', types: ['TIDE'], kind: 'Cold Stream',
    water: 'RIVER', salt: 'BOTH', m: 0.86, kg: 8,
    dex: 'Really a char, not a trout. It needs water so cold and clean that finding one is a good sign for the whole stream.',
    base: [48, 50, 48, 56, 53, 50], abil: ['tide-surge'],
    learn: 'fin-tap@1 tide-slap@1 jet-spit@5 quick-dart@9 slack-tide@11 riptide@13 bubble-nest@18 wave-ram@22 silver-scatter@27 rogue-wave@33',
    hook: { at: 'trout creek frozen', cover: 'wood weeds rocks', bait: 'worm fly spinner spoon', time: 'dawn dusk', where: 'Eastern North America', tip: 'It needs cold, clean water. Try small flies and worms in shaded pools.' },
    art: {
      scale: 0.7, px: 64, back: '#48563a', side: '#7a7c50', belly: '#f08040', split: [0.4, -0.5], shine: 0.35,
      top: S(0.025, 0.07, 0.105, 0.135, 0.11, 0.07, 0.05), bot: S(0.03, 0.07, 0.105, 0.125, 0.105, 0.065, 0.045), wid: S(0.025, 0.06, 0.08, 0.085, 0.065, 0.035, 0.018),
      pats: [{ k: 'blotch', col: '#a8a868', scale: 26, cover: 0.44, v0: 0.4, from: 0.12, seed: 4 }, { k: 'spots', col: '#f05838', n: 13, r: 0.3, ring: '#8898c8', v0: -0.45, v1: 0.45, from: 0.25, seed: 6 }],
      fins: [top(0.42, 0.57, [0.1, 0.1, 0.05], '#6a7048', { bars: { col: '#3a4028', n: 3 } }), top(0.78, 0.82, [0.04, 0.05], '#6a7048'), bot(0.68, 0.8, [0.1, 0.07, 0.04], '#f07038', { edge: '#f8f0e0', edgeW: 0.18 }), tail(0.3, [0.17, 0.13, 0.17], '#8a7848', { rays: 7 }), pec(0.25, -0.5, 0.14, '#f07038', { edge: '#f8f0e0', edgeW: 0.18 }), pelv(0.5, 0.11, '#f07038', { edge: '#f8f0e0', edgeW: 0.2 })],
      eye: { u: 0.1, v: 0.35, r: 0.032, iris: '#d8b858' }, mouth: { u: 0.13, v: -0.15 }, gill: { u: 0.22, h: 0.7 },
    },
  },
  {
    id: 'rainbow-trout', name: 'Rainbow Trout', sci: 'Oncorhynchus mykiss', types: ['TIDE'], kind: 'Leaping',
    water: 'RIVER', salt: 'BOTH', m: 1.2, kg: 25,
    dex: 'Some stay in the river all their lives. Others swim to the sea, turn silver and come home as steelhead.',
    base: [63, 66, 60, 76, 65, 75], abil: ['tide-surge', 'slipstream'],
    learn: 'fin-tap@1 tide-slap@1 jet-spit@5 quick-dart@9 slack-tide@11 riptide@13 leap-strike@16 bubble-nest@20 wave-ram@24 silver-scatter@29 rogue-wave@34 updraft@40',
    hook: { at: 'trout rainy', cover: 'rocks open', bait: 'fly spinner worm corn crank jerk spoon', time: 'dawn day dusk', where: 'Pacific rivers, stocked worldwide', tip: 'Match your fly to the insects on the water. Stocked fish even take corn.' },
    art: {
      scale: 0.7, px: 78, back: '#4a7a64', side: '#c4ccc4', belly: '#f0f0ea', split: [0.42, -0.45], shine: 0.7,
      top: S(0.025, 0.07, 0.11, 0.14, 0.115, 0.07, 0.05), bot: S(0.03, 0.07, 0.105, 0.13, 0.11, 0.065, 0.045), wid: S(0.025, 0.06, 0.08, 0.085, 0.065, 0.035, 0.018),
      pats: [{ k: 'stripe', col: '#ec6c84', v: 0.03, w: 0.36, from: 0.1, wob: 0.05 }, { k: 'spots', col: '#26382e', n: 26, r: 0.24, v0: 0.15, from: 0.08 }],
      fins: [top(0.42, 0.57, [0.1, 0.1, 0.05], '#7a9a80', { spots: { col: '#26382e', n: 5, r: 0.2 } }), top(0.78, 0.82, [0.04, 0.05], '#6a8a70'), bot(0.68, 0.8, [0.09, 0.07, 0.04], '#d89a94', { rays: 4 }), tail(0.32, [0.18, 0.12, 0.18], '#86a088', { spots: { col: '#26382e', n: 7, r: 0.2 } }), pec(0.25, -0.5, 0.13, '#d8a8a0', { rays: 4 }), pelv(0.5, 0.1, '#e0a8a0')],
      eye: { u: 0.1, v: 0.35, r: 0.03, iris: '#e8c868' }, mouth: { u: 0.13, v: -0.12 }, gill: { u: 0.22, h: 0.7 },
    },
  },
  {
    id: 'chinook-salmon', name: 'Chinook Salmon', sci: 'Oncorhynchus tshawytscha', types: ['TIDE', 'ARMOR'], kind: 'River King',
    water: 'OCEAN', salt: 'BOTH', m: 1.5, kg: 61,
    dex: 'The king salmon finds the river where it hatched by smell, climbs it without eating, spawns once and dies.',
    base: [88, 106, 86, 84, 76, 82], abil: ['tide-surge', 'hard-head'],
    learn: 'fin-tap@1 tide-slap@1 jet-spit@5 quick-dart@9 riptide@13 slack-tide@14 leap-strike@16 bubble-nest@20 wave-ram@24 scale-bash@28 chrome-rush@34 upstream-surge@39 rogue-wave@44 plate-slam@50',
    extra: 'mirror-scale slingjaw breach harden-scales updraft',
    hook: { at: 'rainy trout', cover: 'open', bait: 'spoon spinner fly cut crank', time: 'dawn dusk', where: 'North Pacific and its rivers', tip: 'It stops eating on the way upriver, but still snaps at lures that annoy it.' },
    art: {
      scale: 0.8, px: 94, back: '#2f5a6c', side: '#c0ccd6', belly: '#f2f4f4', split: [0.38, -0.4], shine: 0.9,
      top: S(0.022, 0.07, 0.12, 0.155, 0.13, 0.075, 0.05), bot: S(0.035, 0.08, 0.12, 0.15, 0.125, 0.07, 0.045), wid: S(0.03, 0.07, 0.095, 0.1, 0.075, 0.04, 0.02),
      pats: [{ k: 'spots', col: '#1c2c34', n: 22, r: 0.22, v0: 0.4, from: 0.12, seed: 3 }, { k: 'scales', col: '#a4b4c4', n: 26, from: 0.28, to: 0.9, v0: -0.4, v1: 0.36 }],
      fins: [top(0.42, 0.57, [0.11, 0.1, 0.05], '#4a7080', { rays: 5 }), top(0.79, 0.83, [0.04, 0.05], '#4a7080'), bot(0.68, 0.82, [0.1, 0.07, 0.04], '#9aaab4', { rays: 5 }), tail(0.38, [0.2, 0.11, 0.2], '#4a7080', { rays: 8, spots: { col: '#1c2c34', n: 6, r: 0.18 } }), pec(0.26, -0.5, 0.14, '#8a9ca8', { rays: 4 }), pelv(0.5, 0.1, '#a8b4bc')],
      eye: { u: 0.105, v: 0.35, r: 0.026, iris: '#e8d078', mood: 'fierce' }, mouth: { u: 0.15, v: -0.12, open: 13, teeth: 4, tooth: 0.022, in: '#38323c' }, gill: { u: 0.23, h: 0.75 },
    },
  },
];
