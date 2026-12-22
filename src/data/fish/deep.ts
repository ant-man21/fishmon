// The deep, the ice and the legends
import { S, bot, even, pec, pelv, tail, top } from '../../art/parts.ts';
import type { Entry } from '../species.ts';

export const deep: Entry[] = [
  {
    id: 'humpback-anglerfish', name: 'Anglerfish', sci: 'Melanocetus johnsonii', types: ['ABYSS', 'LUMEN'], kind: 'Black Seadevil',
    water: 'DEEP', salt: 'SALT', m: 0.18, kg: 0.5,
    dex: 'The light is made by bacteria living in her lure. Males are the size of a thumbnail and spend their lives looking for her.',
    base: [82, 78, 78, 122, 84, 44], edge: [110, 'Lures prey with living light and can swallow fish bigger than itself.'], abil: ['lure-glow', 'ambusher'],
    learn: 'gloom-nip@1 glimmer@1 blank-stare@7 hypnotic-lure@13 photophore-flash@18 deep-grudge@23 implosion-gulp@28 marine-snow@33 crush-depth@38 prism-beam@43 midnight-zone@49',
    extra: 'lightless-lunge starfield vacuum-maw shock-pulse',
    hook: { at: 'deep', cover: 'open', bait: 'glow net', where: 'Deep water worldwide', tip: 'It lives so deep that few people have ever seen one alive.' },
    art: {
      skin: 'smooth', px: 68, back: '#38303c', side: '#4c4048', belly: '#5c4c50', split: [0.4, -0.5], shine: 0.2, yaw: 5,
      top: [[0, 0.09], [0.08, 0.21], [0.22, 0.29], [0.45, 0.28], [0.7, 0.18], [0.88, 0.1], [1, 0.075]], bot: [[0, 0.17], [0.08, 0.25], [0.22, 0.31], [0.45, 0.29], [0.7, 0.17], [0.88, 0.09], [1, 0.07]], wid: [[0, 0.11], [0.1, 0.2], [0.3, 0.25], [0.6, 0.15], [0.85, 0.06], [1, 0.025]],
      pats: [{ k: 'blotch', col: '#3c343c', scale: 9, cover: 0.45, seed: 4 }],
      fins: [top(0.68, 0.9, [0.1, 0.17, 0.09], '#5c4c54', { rays: 6, spikes: 6, notch: 0.25 }), bot(0.76, 0.9, [0.08, 0.13, 0.06], '#5c4c54', { rays: 4 }), tail(0.34, [0.25, 0.3, 0.25], '#5c4c54', { rays: 6, spikes: 6, notch: 0.2 }), pec(0.52, -0.05, 0.12, '#6c5c60', { rays: 4, fan: 1 })],
      extras: [{ k: 'lure', u: 0.14, dx: -0.24, dy: 0.24, col: '#78f0d8', r: 3.2 }],
      eye: { u: 0.17, v: 0.5, r: 0.017, iris: '#a8e8e0' }, mouth: { u: 0.25, v: -0.05, open: 26, teeth: 9, tooth: 0.1, in: '#401c28' }, swim: { amp: 0.03, waves: 0.4 },
    },
  },
  {
    id: 'blackfin-icefish', name: 'Blackfin Icefish', sci: 'Chaenocephalus aceratus', types: ['FROST'], kind: 'Clear Blood',
    water: 'POLAR', salt: 'SALT', m: 0.72, kg: 3.7,
    dex: 'Its blood is clear. Icefish are the only animals with backbones that live without red blood pigment. Icy water holds enough oxygen to manage.',
    base: [90, 82, 82, 112, 92, 80], edge: [60, 'Antifreeze in its clear blood lets it live where others freeze.'], abil: ['ice-blood'],
    learn: 'cold-snap@1 numbing-cold@1 quick-nip@7 countershade@13 hail-front@19 ice-fin@24 antifreeze@29 brinicle@35 slingjaw@40 polar-gale@46',
    extra: 'rogue-wave implosion-gulp crush-depth floe-crash',
    hook: { at: 'ice', cover: 'rocks', bait: 'squid shrimp', where: 'Seas around the Antarctic Peninsula', tip: 'Look near the sea floor, where parents guard nests in freezing water.' },
    art: {
      skin: 'smooth', px: 88, back: '#88a8bc', side: '#b4d0dc', belly: '#eaf4f8', split: [0.45, -0.45], shine: 0.7,
      top: S(0.022, 0.05, 0.085, 0.09, 0.07, 0.045, 0.028), bot: S(0.026, 0.05, 0.075, 0.085, 0.065, 0.04, 0.025), wid: S(0.045, 0.065, 0.085, 0.07, 0.05, 0.03, 0.013),
      pats: [{ k: 'bars', col: '#7094ac', n: 5, from: 0.28, to: 0.95, w: 0.4, v0: -0.4, wob: 1 }],
      fins: [top(0.29, 0.44, [0.13, 0.16, 0.06], '#343c50', { spikes: 5, notch: 0.4 }), top(0.48, 0.93, [0.07, 0.09, 0.08, 0.05], '#98b8cc', { rays: 14 }), bot(0.5, 0.92, [0.05, 0.075, 0.07, 0.04], '#a8c8d8', { rays: 13 }), tail(0.24, [0.13, 0.15, 0.13], '#5c7088', { rays: 6 }), pec(0.27, -0.15, 0.17, '#98b8cc', { rays: 5, fan: 1.1, out: 0.5 }), pelv(0.24, 0.2, '#485870', { fan: 0.6, out: 0.4, lift: -0.45 })],
      eye: { u: 0.155, v: 0.6, r: 0.03, iris: '#e8f4f0' }, mouth: { u: 0.15, v: -0.1, open: 9, teeth: 5, tooth: 0.012, in: '#c8dce8' }, gill: { u: 0.25, h: 0.7 },
    },
  },
  {
    id: 'coelacanth', name: 'Coelacanth', sci: 'Latimeria chalumnae', types: ['ANCIENT', 'REEF'], kind: 'Living Fossil', legend: true,
    water: 'DEEP', salt: 'SALT', m: 1.9, kg: 95,
    dex: 'Science knew it only from fossils and thought it had died out with the dinosaurs. In 1938 one turned up in a fishing net off South Africa.',
    base: [116, 106, 121, 95, 105, 52], edge: [100, 'Its kind has outlived the dinosaurs.'], abil: ['living-fossil', 'steadfast'],
    learn: 'relic-nip@1 pebble-flick@1 mud-puff@8 harden-scales@15 slack-tide@18 fossil-force@22 rockfall@28 coral-crunch@34 serpent-coil@40 ancestral-pulse@46 atoll-crash@52 primeval-rage@58',
    extra: 'seabed-slam lightless-lunge plate-slam mucus-cocoon',
    hook: { at: 'deep', cover: 'rocks', bait: 'dive', time: 'night', where: 'Comoros, East Africa and South Africa', tip: 'It rests in caves by day and drifts out to feed at night. Protected.' },
    art: {
      scale: 2, px: 92, back: '#2c4870', side: '#3c6090', belly: '#5880a8', split: [0.45, -0.5], shine: 0.3,
      top: S(0.045, 0.1, 0.14, 0.155, 0.145, 0.115, 0.085), bot: S(0.05, 0.1, 0.135, 0.15, 0.14, 0.11, 0.08), wid: S(0.05, 0.085, 0.11, 0.11, 0.085, 0.055, 0.03),
      pats: [{ k: 'scales', col: '#304f7c', n: 15, from: 0.28, to: 1, v0: -0.8, v1: 0.8 }, { k: 'blotch', col: '#d8e4ec', scale: 13, cover: 0.36, from: 0.08, seed: 8 }],
      fins: [top(0.32, 0.43, [0.09, 0.15, 0.07], '#304c78', { spikes: 6, notch: 0.4 }), top(0.62, 0.7, [0.11, 0.17, 0.1], '#3c5c8c', { rays: 4, sweep: 0.8 }), bot(0.68, 0.76, [0.1, 0.16, 0.09], '#3c5c8c', { rays: 4, sweep: 0.8 }), tail(0.36, [0.14, 0.2, 0.15, 0.28, 0.28, 0.15, 0.2, 0.14], '#304c78', { rays: 12 }), pec(0.27, -0.35, 0.2, '#3c5c8c', { rays: 4, fan: 0.9, lift: -0.35, out: 0.45 }), pelv(0.47, 0.17, '#3c5c8c', { rays: 3, fan: 0.6 })],
      eye: { u: 0.13, v: 0.32, r: 0.03, iris: '#c8f0c0' }, mouth: { u: 0.13, v: -0.3, open: 8, in: '#5c3848' }, gill: { u: 0.24, h: 0.75 }, swim: { amp: 0.02, waves: 0.5 },
    },
  },
  {
    id: 'oarfish', name: 'Oarfish', sci: 'Regalecus glesne', types: ['ANCIENT', 'ABYSS'], kind: 'Sea Serpent', legend: true,
    water: 'DEEP', salt: 'SALT', m: 8, kg: 272,
    dex: 'The longest bony fish in the world, and probably the truth behind sea serpent stories. In Japan it is called the messenger from the sea god\'s palace.',
    base: [105, 92, 80, 131, 96, 76], edge: [65, 'The longest bony fish in the sea.'], abil: ['omen', 'elusive'],
    learn: 'relic-nip@1 gloom-nip@1 riptide@8 blank-stare@15 serpent-coil@22 fossil-force@28 deep-grudge@34 ancestral-pulse@40 midnight-zone@46 dragon-gate@52 quake-omen@58',
    extra: 'rogue-wave prism-beam phantom-drift marine-snow',
    hook: { at: 'deep', cover: 'open', bait: 'dive glow', where: 'Deep water worldwide', tip: 'Rarely seen alive. Most people meet one washed up on a beach.' },
    art: {
      skin: 'smooth', px: 100, back: '#b8c8d8', side: '#ccdae6', belly: '#e4ecf4', shine: 0.9,
      spine: [[0, 0.17], [0.12, 0.17], [0.27, 0.02], [0.42, -0.1], [0.58, 0.02], [0.72, 0.1], [0.86, 0.0], [1, -0.06]],
      top: [[0, 0.012], [0.03, 0.032], [0.08, 0.042], [0.3, 0.045], [0.7, 0.035], [1, 0.005]], bot: [[0, 0.012], [0.03, 0.03], [0.08, 0.042], [0.3, 0.045], [0.7, 0.03], [1, 0.005]], wid: [[0, 0.008], [0.05, 0.018], [0.5, 0.016], [1, 0.003]],
      pats: [{ k: 'bars', col: '#6c8cb4', n: 18, from: 0.1, to: 0.96, w: 0.24, lean: -0.5, v0: -0.4 }, { k: 'spots', col: '#4a6890', n: 28, r: 0.16, from: 0.08 }],
      fins: [top(0.03, 0.98, [0.05, 0.045, 0.045, 0.04, 0.03, 0.015], '#e83c4c', { rays: 34, sweep: 0.4 }), top(0.015, 0.07, [0.2, 0.17, 0.06], '#f04858', { spikes: 4, notch: 0.75, sweep: 0.5 }), { at: 'side', u: [0.1, 0.115], v: -0.8, h: even(0.24, 0.22), out: 0.1, lift: -0.7, fan: 0.05, col: '#e83c4c', edge: '#ff8890', edgeW: 0.18 }],
      eye: { u: 0.035, v: 0.3, r: 0.014, iris: '#f0f4f8' }, mouth: { u: 0.02, v: -0.2 }, swim: { amp: 0.05, waves: 1.4, yamp: 0.024 },
    },
  },
];
