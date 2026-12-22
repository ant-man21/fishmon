// Firemouth, Oscar, Peacock Bass (cichlid family, Cichlidae)
import { S, bot, pec, pelv, tail, top } from '../../art/parts.ts';
import type { Entry } from '../species.ts';

export const cichlids: Entry[] = [
  {
    id: 'firemouth', name: 'Firemouth', sci: 'Thorichthys meeki', types: ['VENT'], kind: 'Flare',
    water: 'RIVER', salt: 'FRESH', m: 0.17, kg: 0.1,
    dex: 'When a rival comes close it drops its jaw and puffs out a bright red throat. Most of the time that ends the argument.',
    base: [43, 49, 43, 62, 50, 60], abil: ['firegill'],
    learn: 'tail-smack@1 ember-spit@1 quick-nip@6 provoke@8 throat-flare@10 gill-flare@14 lip-lock@18 scald-tackle@23 sear@27 black-smoker@33',
    hook: { at: 'jungle', cover: 'wood rocks', bait: 'net worm', time: 'day', where: 'Mexico, Belize and Guatemala', tip: 'Look for parents flaring red throats at anything that comes near their fry.' },
    art: {
      px: 58, back: '#5a7088', side: '#8aa0a8', belly: '#e8402c', split: [0.45, -0.18], shine: 0.35,
      top: S(0.025, 0.1, 0.19, 0.225, 0.18, 0.095, 0.06), bot: S(0.03, 0.095, 0.155, 0.175, 0.145, 0.085, 0.055), wid: S(0.02, 0.06, 0.085, 0.085, 0.06, 0.035, 0.015),
      pats: [{ k: 'zone', col: '#f05030', from: 0, to: 0.42, v1: -0.05, lean: -1 }, { k: 'bars', col: '#5c7280', n: 5, from: 0.4, to: 0.98, w: 0.35, v0: -0.3 }, { k: 'dot', col: '#1c2028', u: 0.52, v: 0.05, r: 0.05 }, { k: 'dot', col: '#1c2028', u: 0.2, v: -0.25, r: 0.035, ring: '#48c0c8' }],
      fins: [top(0.26, 0.86, [0.05, 0.09, 0.11, 0.2, 0.05], '#7c8ea0', { spikes: 11, notch: 0.25, edge: '#e8402c', edgeW: 0.22, spots: { col: '#58c8d0', n: 9, r: 0.22 } }), bot(0.58, 0.85, [0.07, 0.16, 0.06], '#8a8898', { edge: '#e8402c', edgeW: 0.2, spots: { col: '#58c8d0', n: 5, r: 0.22 } }), tail(0.34, [0.2, 0.17, 0.2], '#8a9098', { rays: 7, edge: '#e8402c', edgeW: 0.15 }), pec(0.31, -0.2, 0.17, '#c8c0b0', { rays: 4 }), pelv(0.34, 0.18, '#e85838')],
      eye: { u: 0.13, v: 0.4, r: 0.034, iris: '#e0c040', mood: 'fierce' }, mouth: { u: 0.08, v: -0.1, open: 6, in: '#a02830' }, gill: { u: 0.24, h: 0.65 },
    },
  },
  {
    id: 'oscar', name: 'Oscar', sci: 'Astronotus ocellatus', types: ['VENT'], kind: 'Smoulder',
    water: 'RIVER', salt: 'FRESH', m: 0.46, kg: 1.6,
    dex: 'The ringed spot by its tail looks like an eye. It may fool fin-nipping piranhas into biting the wrong end.',
    base: [68, 72, 64, 74, 64, 62], abil: ['firegill', 'steadfast'],
    learn: 'tail-smack@1 ember-spit@1 quick-nip@6 provoke@8 throat-flare@10 gill-flare@14 lip-lock@16 scald-tackle@23 sear@27 black-smoker@33 sonic-grunt@39 vent-eruption@46',
    hook: { at: 'jungle', cover: 'wood', bait: 'minnow worm cricket spinner', time: 'day', where: 'Amazon basin, and now Florida canals', tip: 'It was let loose in south Florida, where anglers catch it on worms and small baits.' },
    art: {
      px: 74, back: '#2c2e30', side: '#383a38', belly: '#5a4a34', split: [0.55, -0.55], shine: 0.2,
      top: S(0.04, 0.125, 0.2, 0.235, 0.21, 0.13, 0.08), bot: S(0.045, 0.115, 0.17, 0.2, 0.18, 0.115, 0.075), wid: S(0.035, 0.08, 0.105, 0.105, 0.08, 0.045, 0.02),
      pats: [{ k: 'blotch', col: '#f07828', scale: 9, cover: 0.46, from: 0.2, to: 0.95, v0: -0.85, v1: 0.55, seed: 5 }, { k: 'blotch', col: '#f07828', scale: 12, cover: 0.32, to: 0.24, v0: -0.8, v1: -0.05, seed: 3 }, { k: 'dot', col: '#181818', u: 0.93, v: 0.15, r: 0.035, ring: '#f08030' }],
      fins: [top(0.3, 0.92, [0.05, 0.07, 0.09, 0.19, 0.12], '#34362f', { rays: 10 }), bot(0.55, 0.92, [0.06, 0.17, 0.12], '#34362f', { rays: 7 }), tail(0.36, [0.18, 0.2, 0.18], '#34362f', { rays: 8 }), pec(0.31, -0.15, 0.17, '#4a4438', { rays: 4 }), pelv(0.34, 0.16, '#3a3630')],
      eye: { u: 0.13, v: 0.35, r: 0.032, iris: '#e85028' }, mouth: { u: 0.1, v: -0.05, lip: '#6a5a40' }, gill: { u: 0.26, h: 0.7 },
    },
  },
  {
    id: 'peacock-bass', name: 'Peacock Bass', sci: 'Cichla temensis', types: ['VENT', 'BRAWL'], kind: 'Fire Crown',
    water: 'RIVER', salt: 'FRESH', m: 0.99, kg: 13,
    dex: 'Not a bass at all but the biggest cichlid in the Americas. Nesting males grow a hump on the forehead and attack anything that comes near.',
    base: [84, 106, 76, 86, 75, 97], apex: true, abil: ['firegill', 'blood-frenzy'],
    learn: 'tail-smack@1 ember-spit@1 quick-nip@6 throat-flare@10 gill-flare@14 chase-off@15 lip-lock@16 scald-tackle@23 sear@27 black-smoker@33 ramming-speed@40 hot-blood-rush@47 vent-eruption@54',
    extra: 'slingjaw wave-ram stalk weedbed-ambush',
    hook: { at: 'jungle', cover: 'wood rocks', bait: 'topwater minnow crank jerk jig swim fluke fly', time: 'dawn day', where: 'Orinoco and Negro river basins', tip: 'It hunts by sight in full daylight and smashes big topwater lures.' },
    art: {
      px: 90, back: '#5c7a30', side: '#d0b840', belly: '#f08830', split: [0.45, -0.45], shine: 0.4,
      top: S(0.035, 0.105, 0.195, 0.19, 0.155, 0.095, 0.06), bot: S(0.05, 0.1, 0.145, 0.165, 0.135, 0.08, 0.055), wid: S(0.04, 0.08, 0.105, 0.1, 0.075, 0.04, 0.02),
      pats: [{ k: 'bars', col: '#28301c', n: 3, from: 0.32, to: 0.84, w: 0.36, v0: -0.35, taper: 0.6 }, { k: 'blotch', col: '#28301c', scale: 16, cover: 0.36, from: 0.13, to: 0.27, v0: -0.2, v1: 0.2 }, { k: 'zone', col: '#e85c28', from: 0, to: 0.3, v1: -0.42 }],
      fins: [top(0.32, 0.6, [0.06, 0.12, 0.09, 0.04], '#5a7a48', { spikes: 8, notch: 0.4, rays: 8 }), top(0.61, 0.82, [0.12, 0.17, 0.07], '#4c7088', { rays: 6, spots: { col: '#c8e0d0', n: 6, r: 0.2 } }), bot(0.62, 0.8, [0.06, 0.12, 0.05], '#e05830', { rays: 5 }), tail(0.36, [0.19, 0.18, 0.19], '#d06038', { rays: 8, spots: { col: '#1c1c20', n: 3, r: 0.36 } }), pec(0.3, -0.25, 0.15, '#e8b048', { rays: 4 }), pelv(0.35, 0.15, '#e86030')],
      eye: { u: 0.14, v: 0.36, r: 0.031, iris: '#e83020', mood: 'fierce' }, mouth: { u: 0.15, v: -0.2, open: 14, in: '#a83038', lip: '#c8a038' }, gill: { u: 0.27, h: 0.7 },
    },
  },
];
