// Northern Pike, Muskellunge (Esocidae), and the Alligator Gar
import { S, bot, pec, pelv, tail, top } from '../../art/parts.ts';
import type { Entry } from '../species.ts';

export const predators: Entry[] = [
  {
    id: 'northern-pike', name: 'Northern Pike', sci: 'Esox lucius', types: ['HUNTER'], kind: 'Weed Wolf',
    water: 'LAKE', salt: 'FRESH', m: 1.4, kg: 28,
    dex: 'All its fins are at the back, like the flights of an arrow. It can hit top speed from a dead stop.',
    base: [66, 86, 58, 46, 52, 78], apex: true, abil: ['ambusher'],
    learn: 'quick-nip@1 fin-nip@1 weed-whip@6 startle@11 show-off-snap@14 weedbed-ambush@17 slingjaw@23 stalk@29 lightless-lunge@35 death-roll@41',
    hook: { teeth: true, at: 'north frozen far', cover: 'weeds wood', bait: 'spinner alabama ned spoon minnow swim jerk crank topwater fluke', time: 'dawn day', where: 'Northern lakes of America, Europe and Asia', tip: 'Throw flashy lures along the weeds. It bites under the ice too.' },
    art: {
      px: 88, back: '#44582c', side: '#7a8c44', belly: '#ece8c8', split: [0.45, -0.55], shine: 0.4,
      top: S(0.015, 0.03, 0.06, 0.085, 0.085, 0.07, 0.038), bot: S(0.022, 0.035, 0.06, 0.08, 0.08, 0.06, 0.035), wid: S(0.03, 0.038, 0.055, 0.065, 0.06, 0.04, 0.016),
      pats: [{ k: 'spots', col: '#dce4a0', n: 17, r: 0.27, v0: -0.6, v1: 0.6, from: 0.22, to: 0.97, seed: 2 }],
      fins: [top(0.76, 0.9, [0.06, 0.1, 0.05], '#8a7438', { rays: 5, bars: { col: '#5a4c24', n: 2 } }), bot(0.78, 0.9, [0.05, 0.09, 0.04], '#a0703c', { rays: 4 }), tail(0.27, [0.16, 0.1, 0.16], '#8a7438', { rays: 7, bars: { col: '#5a4c24', n: 3 } }), pec(0.27, -0.7, 0.08, '#b08048', { rays: 3 }), pelv(0.55, 0.08, '#b08048', { rays: 3 })],
      eye: { u: 0.135, v: 0.62, r: 0.02, iris: '#f0d040', mood: 'fierce' }, mouth: { u: 0.12, v: -0.1, open: 7, teeth: 4, tooth: 0.014, in: '#a85860' }, gill: { u: 0.24, h: 0.75 },
    },
  },
  {
    id: 'muskellunge', name: 'Muskellunge', sci: 'Esox masquinongy', types: ['HUNTER', 'BRAWL'], kind: 'Ten Thousand Casts',
    water: 'LAKE', salt: 'FRESH', m: 1.8, kg: 31,
    dex: 'Anglers call the musky the fish of ten thousand casts. It will follow a lure right to the boat, look at you, and leave.',
    base: [90, 125, 76, 48, 70, 96], apex: true, abil: ['ambusher', 'elusive'],
    learn: 'quick-nip@1 fin-nip@1 weed-whip@6 startle@11 weedbed-ambush@17 slingjaw@23 show-off-snap@26 stalk@29 lightless-lunge@33 hook-shake@38 death-roll@43 ramming-speed@49 feeding-frenzy@56',
    extra: 'spiny-dorsal wave-ram kelp-cutter',
    hook: { teeth: true, at: 'north', cover: 'weeds wood', bait: 'crank alabama topwater swim jerk spinner spoon minnow', time: 'dawn dusk', where: 'Great Lakes region and nearby rivers', tip: 'Known as the fish of ten thousand casts. Many strike right beside the boat.' },
    art: {
      px: 98, back: '#6a6a3c', side: '#b0ac74', belly: '#f0ecd4', split: [0.45, -0.5], shine: 0.5,
      top: S(0.015, 0.035, 0.068, 0.09, 0.09, 0.07, 0.038), bot: S(0.025, 0.042, 0.066, 0.085, 0.082, 0.06, 0.035), wid: S(0.034, 0.042, 0.06, 0.07, 0.062, 0.042, 0.016),
      pats: [{ k: 'bars', col: '#58542c', n: 16, from: 0.22, to: 0.98, w: 0.42, v0: -0.6, v1: 0.8, wob: 0.5, lean: 0.3 }, { k: 'bars', col: '#7a4830', n: 1, from: 0.14, to: 0.17, w: 1, v0: -0.4, v1: 0.3 }],
      fins: [top(0.76, 0.9, [0.06, 0.11, 0.05], '#a0583c', { rays: 5, spots: { col: '#5c2c24', n: 4, r: 0.3 } }), bot(0.78, 0.9, [0.05, 0.1, 0.04], '#b0643c', { rays: 4 }), tail(0.3, [0.18, 0.1, 0.18], '#a85c3c', { rays: 7, spots: { col: '#5c2c24', n: 6, r: 0.26 } }), pec(0.27, -0.7, 0.085, '#c07848', { rays: 3 }), pelv(0.55, 0.08, '#c07848', { rays: 3 })],
      eye: { u: 0.14, v: 0.62, r: 0.019, iris: '#f0c838', mood: 'fierce' }, mouth: { u: 0.13, v: -0.1, open: 15, teeth: 7, tooth: 0.022, in: '#7c2c38' }, gill: { u: 0.25, h: 0.75 },
    },
  },
  {
    id: 'alligator-gar', name: 'Alligator Gar', sci: 'Atractosteus spatula', types: ['ARMOR', 'ANCIENT'], kind: 'Plated Relic',
    water: 'RIVER', salt: 'BOTH', m: 2.6, kg: 137,
    dex: 'Its diamond scales are coated in ganoine, close to tooth enamel. It gulps air at the surface and has barely changed in 100 million years.',
    base: [96, 106, 102, 50, 72, 46], apex: true, abil: ['plated-scales', 'living-fossil'],
    learn: 'relic-nip@1 scale-bash@1 mud-puff@7 harden-scales@12 slingjaw@18 serpent-coil@25 bottom-burrow@31 plate-slam@38 death-roll@44 primeval-rage@51',
    extra: 'seabed-slam startle wave-ram feeding-frenzy',
    hook: { teeth: true, at: 'swamp', cover: 'weeds open', bait: 'cut minnow', time: 'day dusk', where: 'Lower Mississippi and Gulf Coast rivers', tip: 'Bring a big chunk of fish and patience. Hooks slip off its bony mouth.' },
    art: {
      skin: 'plated', scale: 1.3, px: 98, back: '#4c5438', side: '#7c8054', belly: '#dcd8b4', split: [0.35, -0.6], shine: 0.5,
      top: S(0.014, 0.022, 0.045, 0.08, 0.08, 0.065, 0.045), bot: S(0.02, 0.026, 0.045, 0.078, 0.078, 0.06, 0.04), wid: S(0.032, 0.034, 0.055, 0.07, 0.062, 0.045, 0.02), sq: 2.5,
      pats: [{ k: 'scales', col: '#5a6040', n: 24, from: 0.3, to: 0.97, v0: -0.6, v1: 1 }, { k: 'blotch', col: '#3c4430', scale: 13, cover: 0.25, from: 0.7, v0: -0.4 }],
      fins: [top(0.78, 0.9, [0.05, 0.1, 0.04], '#6c5c38', { rays: 5 }), bot(0.76, 0.88, [0.05, 0.1, 0.04], '#6c5c38', { rays: 5 }), tail(0.22, [0.12, 0.17, 0.13], '#6c5c38', { rays: 7, spots: { col: '#3c3424', n: 4, r: 0.26 } }), pec(0.32, -0.7, 0.09, '#7c6c44', { rays: 3 }), pelv(0.55, 0.08, '#7c6c44', { rays: 3 })],
      eye: { u: 0.205, v: 0.45, r: 0.015, iris: '#f0c840', mood: 'fierce' }, mouth: { u: 0.2, v: -0.05, open: 11, teeth: 9, tooth: 0.022, in: '#a86868' }, gill: { u: 0.3, h: 0.7 },
    },
  },
];
