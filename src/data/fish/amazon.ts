// Neon Tetra, Red-bellied Piranha (Characiformes)
// Black Ghost Knifefish, Electric Eel (Gymnotiformes: the electric eel is a knifefish, not an eel)
import { S, bot, pec, pelv, tail, top } from '../../art/parts.ts';
import type { Entry } from '../species.ts';

export const amazon: Entry[] = [
  {
    id: 'neon-tetra', name: 'Neon Tetra', sci: 'Paracheirodon innesi', types: ['SCHOOL', 'LUMEN'], kind: 'Tiny Neon',
    water: 'RIVER', salt: 'FRESH', m: 0.035, kg: 0.0003,
    dex: 'The blue stripe is not paint but stacked crystals that bounce light. It fades at night while the fish sleeps.',
    base: [38, 34, 36, 62, 46, 86], abil: ['schooling', 'shoalmate'],
    learn: 'fin-tap@1 glimmer@1 quick-dart@5 swarm@10 lead-change@12 photophore-flash@15 bait-ball@19 silver-scatter@24 prism-beam@32 dazzle-display@38',
    hook: { at: 'jungle', cover: 'wood', bait: 'net', time: 'day', where: 'Blackwater streams of the upper Amazon', tip: 'Far too small for a hook. Collectors use fine nets.' },
    art: {
      px: 48, back: '#5a6a4c', side: '#c8d0c0', belly: '#ecece4', split: [0.55, -0.4], shine: 0.7,
      top: S(0.04, 0.095, 0.145, 0.165, 0.125, 0.075, 0.05), bot: S(0.035, 0.09, 0.14, 0.155, 0.12, 0.07, 0.045), wid: S(0.03, 0.065, 0.08, 0.08, 0.055, 0.03, 0.015),
      pats: [{ k: 'zone', col: '#f03838', from: 0.44, to: 1.1, v1: 0.02 }, { k: 'stripe', col: '#28c0f0', v: 0.28, w: 0.56, from: 0.04, to: 0.88 }],
      fins: [top(0.42, 0.55, [0.13, 0.13, 0.05], '#d0dcd8', { rays: 4 }), bot(0.6, 0.84, [0.12, 0.08, 0.04], '#d8d8d0', { rays: 5 }), tail(0.34, [0.2, 0.11, 0.2], '#d8dcd4', { rays: 6 }), pec(0.27, -0.35, 0.12, '#dce4e0'), pelv(0.42, 0.1, '#e0e0d8')],
      eye: { u: 0.12, v: 0.2, r: 0.056, iris: '#58d0f0' }, mouth: { u: 0.05, v: 0 }, gill: { u: 0.25, h: 0.6 },
    },
  },
  {
    id: 'red-bellied-piranha', name: 'Red-bellied Piranha', sci: 'Pygocentrus nattereri', types: ['SCHOOL', 'HUNTER'], kind: 'Razor Shoal',
    water: 'RIVER', salt: 'FRESH', m: 0.5, kg: 3.9,
    dex: 'It barks. Piranhas make drumming and barking sounds at rivals, and shoal together for safety more than for hunting.',
    base: [70, 121, 68, 50, 62, 109], edge: [60, 'Teeth that lock together like scissors, and friends who help.'], abil: ['pack-hunter', 'blood-frenzy', 'shoalmate'],
    learn: 'fin-tap@1 fin-nip@1 quick-nip@5 swarm@10 startle@15 bait-ball@19 all-together@21 slingjaw@24 school-rush@30 blood-scent@36 death-roll@42 feeding-frenzy@50',
    extra: 'tail-smack flash-turn spiny-dorsal',
    hook: { teeth: true, at: 'jungle', cover: 'open wood', bait: 'cut minnow spinner crank', time: 'dawn day dusk', where: 'Rivers of South America', tip: 'Use a wire leader. It bites straight through ordinary line.' },
    art: {
      px: 74, back: '#48586c', side: '#8898a4', belly: '#f04028', split: [0.45, -0.12], shine: 0.7,
      top: S(0.05, 0.15, 0.225, 0.265, 0.22, 0.12, 0.06), bot: S(0.075, 0.145, 0.205, 0.235, 0.19, 0.1, 0.05), wid: S(0.045, 0.08, 0.1, 0.1, 0.07, 0.04, 0.018),
      pats: [{ k: 'spots', col: '#d8e4ec', n: 20, r: 0.2, v0: -0.12, v1: 0.6, from: 0.3, seed: 4 }, { k: 'spots', col: '#2c3848', n: 15, r: 0.2, v0: 0, v1: 0.8, from: 0.25, seed: 9 }],
      fins: [top(0.45, 0.68, [0.12, 0.14, 0.06], '#48505c', { rays: 6 }), top(0.8, 0.86, [0.04, 0.05], '#48505c'), bot(0.62, 0.92, [0.13, 0.08, 0.05], '#e84830', { rays: 8, edge: '#38303c', edgeW: 0.2 }), tail(0.38, [0.18, 0.12, 0.18], '#4c5460', { rays: 7, edge: '#282c38', edgeW: 0.25 }), pec(0.32, -0.45, 0.14, '#f06040', { rays: 4 }), pelv(0.47, 0.1, '#f06040')],
      eye: { u: 0.13, v: 0.32, r: 0.036, iris: '#f04030', mood: 'fierce' }, mouth: { u: 0.13, v: -0.18, open: 17, teeth: 6, tooth: 0.032, in: '#6c1c24', lip: '#c84030' }, gill: { u: 0.27, h: 0.7 },
    },
  },
  {
    id: 'black-ghost-knifefish', name: 'Black Ghost', sci: 'Apteronotus albifrons', types: ['VOLT', 'ABYSS'], kind: 'Knifefish',
    water: 'RIVER', salt: 'FRESH', m: 0.5, kg: 0.3,
    dex: 'It hums with a weak electric field, about a thousand pulses a second, and feels the dark river through the ripples. It swims backward as easily as forward.',
    base: [48, 42, 42, 60, 52, 60], edge: [40, 'Sees in the dark with its own electric field.'], abil: ['electrogenic'],
    learn: 'gloom-nip@1 static-nip@1 numbing-field@8 glimmer@12 volt-slip@17 deep-grudge@22 shock-pulse@28 blank-stare@34 crush-depth@40',
    hook: { at: 'jungle', cover: 'wood rocks', bait: 'net worm', time: 'night', where: 'Amazon and nearby rivers', tip: 'It hides among roots by day and hunts insect larvae after dark.' },
    art: {
      skin: 'smooth', px: 82, back: '#26242e', side: '#302e3a', belly: '#262430', shine: 0.3,
      top: S(0.03, 0.07, 0.09, 0.095, 0.075, 0.04, 0.012), bot: S(0.03, 0.07, 0.1, 0.105, 0.07, 0.035, 0.012), wid: S(0.025, 0.05, 0.06, 0.055, 0.04, 0.02, 0.008), sq: 1.9,
      pats: [{ k: 'zone', col: '#f0ece0', from: -0.1, to: 0.06, v0: 0.35 }, { k: 'stripe', col: '#b8b0a8', v: 0.95, w: 0.18, from: 0.06, to: 0.34 }, { k: 'zone', col: '#f0ece0', from: 0.83, to: 0.88 }, { k: 'zone', col: '#f0ece0', from: 0.95, to: 1 }],
      fins: [bot(0.18, 0.88, [0.05, 0.09, 0.095, 0.08, 0.04], '#3a3848', { rays: 22, sweep: 0.2 }), tail(0.06, [0.07, 0.1, 0.07], '#302e3a'), pec(0.2, -0.3, 0.12, '#403e50', { rays: 3 })],
      eye: { u: 0.075, v: 0.3, r: 0.011, iris: '#8090c0' }, mouth: { u: 0.07, v: -0.3 }, gill: { u: 0.17, h: 0.6 }, swim: { amp: 0.03, waves: 1, yamp: 0.012 },
    },
  },
  {
    id: 'electric-eel', name: 'Electric Eel', sci: 'Electrophorus voltai', types: ['VOLT'], kind: 'Living Battery',
    water: 'RIVER', salt: 'FRESH', m: 2.4, kg: 20,
    dex: 'Its 860-volt shock is the strongest ever measured from an animal. It is a knifefish, not an eel, and it must come up to breathe air.',
    base: [95, 76, 70, 126, 76, 68], edge: [90, 'Stuns whatever it likes with hundreds of volts.'], abil: ['electrogenic', 'live-wire'],
    learn: 'gloom-nip@1 static-nip@1 numbing-field@8 jet-spit@12 volt-slip@17 mud-puff@22 shock-pulse@28 electrosense@34 taser-tail@38 860-volt-jolt@44 mudslide@50',
    extra: 'rogue-wave crush-depth root-drain',
    hook: { at: 'jungle', cover: 'wood', bait: 'minnow cut worm', time: 'night', where: 'Rivers of northern Brazil', tip: 'Hands off. This species was measured at 860 volts.' },
    art: {
      skin: 'smooth', px: 100, back: '#4a4634', side: '#5c563e', belly: '#e89038', split: [0.3, -0.45], shine: 0.5, pitch: 4,
      spine: [[0, 0.1], [0.14, 0.12], [0.34, 0.0], [0.56, -0.08], [0.78, 0.02], [1, 0.12]],
      top: S(0.03, 0.05, 0.057, 0.057, 0.052, 0.04, 0.01), bot: S(0.035, 0.052, 0.06, 0.058, 0.05, 0.035, 0.01), wid: S(0.035, 0.055, 0.056, 0.05, 0.042, 0.03, 0.008),
      pats: [{ k: 'zone', col: '#f0a040', from: 0, to: 0.2, v1: -0.2 }, { k: 'spots', col: '#a89c58', n: 26, r: 0.2, v0: -0.2, from: 0.1, seed: 14 }],
      fins: [bot(0.2, 0.99, [0.02, 0.045, 0.05, 0.045, 0.03], '#7a6a40', { rays: 26, sweep: 0.2 }), pec(0.12, -0.1, 0.05, '#6c6444', { rays: 3 })],
      eye: { u: 0.055, v: 0.4, r: 0.011, iris: '#78d0f0' }, mouth: { u: 0.075, v: -0.15, open: 7, in: '#c87060' }, swim: { amp: 0.04, waves: 1.3, yamp: 0.022 },
    },
  },
];
