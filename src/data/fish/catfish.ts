// Brown Bullhead, Channel Catfish, Wels Catfish (catfishes, Siluriformes)
import { S, bot, pec, pelv, tail, top } from '../../art/parts.ts';
import type { Entry } from '../species.ts';

export const catfish: Entry[] = [
  {
    id: 'brown-bullhead', name: 'Brown Bullhead', sci: 'Ameiurus nebulosus', types: ['SILT'], kind: 'Mud Whisker',
    water: 'POND', salt: 'FRESH', m: 0.55, kg: 2.7,
    dex: 'Both parents herd their young around in a tight black ball of hundreds of tiny bullheads.',
    base: [66, 62, 60, 42, 52, 40], abil: ['barbel-sense'],
    learn: 'tail-smack@1 mud-puff@1 spine-jab@7 whisker-sweep@12 startle@17 bottom-burrow@23 fan-display@28 silt-storm@31 mudslide@34',
    hook: { at: 'pond lake swamp', cover: 'weeds open', bait: 'worm cut', time: 'dusk night', where: 'Eastern North America', tip: 'Leave a gob of worms on the bottom after dark. Mind the sharp fin spines.' },
    art: {
      skin: 'smooth', px: 62, back: '#4c3c28', side: '#7c6238', belly: '#e8d8a0', split: [0.45, -0.35], shine: 0.35, pitch: 4,
      top: S(0.03, 0.075, 0.115, 0.13, 0.11, 0.08, 0.055), bot: S(0.035, 0.08, 0.12, 0.135, 0.11, 0.075, 0.05), wid: S(0.075, 0.12, 0.14, 0.115, 0.08, 0.045, 0.02),
      pats: [{ k: 'blotch', col: '#5a4628', scale: 11, cover: 0.45, v0: -0.4, from: 0.15 }],
      fins: [top(0.33, 0.43, [0.12, 0.09, 0.04], '#4c3c28', { rays: 4 }), top(0.8, 0.86, [0.03, 0.05], '#4c3c28'), bot(0.62, 0.88, [0.07, 0.09, 0.05], '#5c482c', { rays: 8 }), tail(0.26, [0.16, 0.16, 0.16], '#4c3c28', { rays: 7 }), pec(0.27, -0.45, 0.13, '#5c482c', { out: 0.55, rays: 3 }), pelv(0.52, 0.09, '#6c5630')],
      extras: [{ k: 'whisker', u: 0.03, v: 0.1, dx: -0.08, dy: -0.12, dz: 0.16, col: '#3c2e20' }, { k: 'whisker', u: 0.05, v: 0.7, dx: -0.07, dy: 0.08, dz: 0.03, col: '#3c2e20' }, { k: 'whisker', u: 0.05, v: -0.8, dx: -0.04, dy: -0.09, dz: 0.03, col: '#3c2e20' }],
      eye: { u: 0.13, v: 0.4, r: 0.024, iris: '#d8c070' }, mouth: { u: 0.07, v: -0.15, lip: '#8a7048' }, gill: { u: 0.25, h: 0.6 },
    },
  },
  {
    id: 'channel-catfish', name: 'Channel Catfish', sci: 'Ictalurus punctatus', types: ['SILT', 'VENOM'], kind: 'Swimming Tongue',
    water: 'RIVER', salt: 'FRESH', m: 1.3, kg: 26,
    dex: 'It has taste buds all over its skin, tens of thousands of them, and can follow a flavour through pitch-dark water.',
    base: [80, 76, 70, 56, 66, 54], abil: ['barbel-sense', 'thick-slime'],
    learn: 'tail-smack@1 mud-puff@1 spine-jab@7 whisker-sweep@12 startle@17 bottom-burrow@20 fan-display@25 venom-spines@30 mudslide@35 seabed-slam@41',
    hook: { at: 'river lake pond swamp', cover: 'open wood rocks', bait: 'cut worm minnow shrimp crank ned', time: 'dusk night', where: 'Central and eastern North America', tip: 'The smellier the bait the better. It has taste buds all over its skin.' },
    art: {
      skin: 'smooth', px: 80, back: '#4a5a68', side: '#8494a0', belly: '#ecece0', split: [0.4, -0.35], shine: 0.45, pitch: 3,
      top: S(0.025, 0.07, 0.115, 0.13, 0.105, 0.07, 0.045), bot: S(0.03, 0.07, 0.11, 0.125, 0.105, 0.065, 0.04), wid: S(0.06, 0.1, 0.12, 0.105, 0.075, 0.04, 0.018),
      pats: [{ k: 'spots', col: '#2c3840', n: 15, r: 0.2, v0: -0.35, v1: 0.6, from: 0.22, seed: 8 }],
      fins: [top(0.32, 0.41, [0.14, 0.1, 0.04], '#4a5a68', { rays: 4 }), top(0.79, 0.85, [0.03, 0.05], '#4a5a68'), bot(0.6, 0.86, [0.06, 0.1, 0.05], '#7a8a94', { rays: 9 }), tail(0.38, [0.24, 0.09, 0.24], '#4a5a68', { rays: 8 }), pec(0.25, -0.45, 0.13, '#5c6c78', { out: 0.55, rays: 3 }), pelv(0.5, 0.09, '#8a98a0')],
      extras: [{ k: 'whisker', u: 0.03, v: 0.1, dx: -0.06, dy: -0.14, dz: 0.18, col: '#28343c' }, { k: 'whisker', u: 0.045, v: 0.7, dx: -0.06, dy: 0.07, dz: 0.03, col: '#28343c' }, { k: 'whisker', u: 0.05, v: -0.8, dx: -0.03, dy: -0.09, dz: 0.03, col: '#28343c' }],
      eye: { u: 0.12, v: 0.4, r: 0.022, iris: '#e0c868' }, mouth: { u: 0.06, v: -0.25, lip: '#98a4ac' }, gill: { u: 0.23, h: 0.6 },
    },
  },
  {
    id: 'wels-catfish', name: 'Wels Catfish', sci: 'Silurus glanis', types: ['SILT', 'HUNTER'], kind: 'River Giant',
    water: 'RIVER', salt: 'FRESH', m: 2.7, kg: 130,
    dex: 'In the river Tarn in France, wels catfish have learned to lunge onto the bank and drag pigeons into the water.',
    base: [125, 112, 86, 60, 80, 48], apex: true, abil: ['barbel-sense', 'blood-frenzy'],
    learn: 'tail-smack@1 mud-puff@1 fin-nip@7 whisker-sweep@12 startle@17 bottom-burrow@20 show-off-snap@22 fan-display@25 slingjaw@30 seabed-slam@36 death-roll@42 mucus-cocoon@48 feeding-frenzy@55',
    extra: 'venom-spines undertow vacuum-maw stalk',
    hook: { at: 'far', cover: 'wood open', bait: 'cut minnow worm swim', time: 'night dusk', where: 'Eastern Europe to Central Asia', tip: 'Some anglers slap the water with a wooden clonk. The sound brings it up.' },
    art: {
      skin: 'smooth', px: 98, back: '#2e3a2c', side: '#566048', belly: '#d8d4b0', split: [0.35, -0.4], shine: 0.35, pitch: 5,
      top: S(0.03, 0.06, 0.085, 0.09, 0.07, 0.05, 0.025), bot: S(0.04, 0.075, 0.1, 0.1, 0.065, 0.045, 0.025), wid: S(0.085, 0.115, 0.115, 0.085, 0.055, 0.032, 0.012),
      pats: [{ k: 'blotch', col: '#3a4834', scale: 13, cover: 0.48, v0: -0.6, from: 0.05 }],
      fins: [top(0.27, 0.32, [0.06, 0.03], '#2e3a2c'), bot(0.45, 0.98, [0.03, 0.06, 0.06, 0.045], '#48543c', { rays: 18 }), tail(0.15, [0.07, 0.1, 0.09], '#2e3a2c', { rays: 5 }), pec(0.23, -0.4, 0.1, '#38442f', { out: 0.6, rays: 4 }), pelv(0.43, 0.05, '#48543c')],
      extras: [{ k: 'whisker', u: 0.03, v: 0.4, dx: -0.16, dy: 0.02, dz: 0.24, curl: 1.4, col: '#2e3a2c' }, { k: 'whisker', u: 0.04, v: -0.85, dx: -0.05, dy: -0.07, dz: 0.03, col: '#8a8868' }],
      eye: { u: 0.085, v: 0.55, r: 0.013, iris: '#e8d070', mood: 'fierce' }, mouth: { u: 0.1, v: -0.05, open: 13, in: '#a86068', lip: '#8c8c68' }, gill: { u: 0.2, h: 0.6 }, swim: { amp: 0.05, waves: 1.1 },
    },
  },
];
