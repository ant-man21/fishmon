// Cold coasts: cod, halibut, lingcod and friends
import { S, barbel, bars, blotch, body, bot, even, pec, pelv, spots, stripe, tail, top } from '../../art/parts.ts';
import type { Entry } from '../species.ts';

export const north: Entry[] = [
  {
    id: 'atlantic-cod', name: 'Atlantic Cod', sci: 'Gadus morhua', types: ['FROST', 'SCHOOL'], kind: 'The Old Staple',
    water: 'OCEAN', salt: 'SALT', m: 2, kg: 96,
    dex: 'It fed Europe and built towns across the ocean. Then the great Canadian schools were fished out, and they have barely come back.',
    base: [98, 86, 72, 68, 74, 64], abil: ['schooling', 'ice-blood', 'shoalmate'],
    learn: 'cold-snap fin-tap quick-nip numbing-cold swarm lead-change antifreeze all-together vacuum-maw ice-fin bait-ball floe-crash school-rush',
    hook: { at: 'kelp ice', cover: 'rocks open', bait: 'cut squid spoon swim jig', time: 'dawn dusk day', where: 'North Atlantic', tip: 'Drop a heavy metal jig to the bottom, wind up two turns, and lift. It eats almost anything.' },
    art: {
      px: 86, back: '#6c6440', side: '#a89c68', belly: '#f4f0e0', split: [0.4, -0.45], shine: 0.35, scale: 0.5, line: false, ...body('cod', 0.13, 0.1, 0.135),
      pats: [spots('#6c5830', 24, 0.24, { v0: -0.4, seed: 4 }), stripe('#ece4c0', 0.15, 0.09, { from: 0.24, wob: 0.06 })],
      fins: [top(0.3, 0.45, [0.05, 0.12, 0.04], '#8c8050', { rays: 6 }), top(0.47, 0.67, [0.05, 0.1, 0.03], '#8c8050', { rays: 7 }), top(0.7, 0.88, [0.04, 0.08, 0.04], '#8c8050', { rays: 6 }), bot(0.52, 0.7, [0.05, 0.09, 0.03], '#a89868', { rays: 6 }), bot(0.72, 0.88, [0.04, 0.08, 0.04], '#a89868', { rays: 5 }), tail(0.24, [0.13, 0.12, 0.13], '#8c8050', { rays: 7 }), pec(0.27, -0.15, 0.12, '#a89868', { rays: 4 }), pelv(0.24, 0.1, '#c8bc90')],
      extras: [barbel(0.06, -0.98, -0.01, -0.055, '#c8bc90', 0)],
      eye: { u: 0.12, v: 0.4, r: 0.027, iris: '#e0c870' }, mouth: { u: 0.1, v: -0.45, open: 5, in: '#c89088' }, gill: { u: 0.25, h: 0.7 },
    },
  },
  {
    id: 'atlantic-wolffish', name: 'Atlantic Wolffish', sci: 'Anarhichas lupus', types: ['FROST', 'BRAWL'], kind: 'Urchin Crusher',
    water: 'COAST', salt: 'SALT', m: 1.5, kg: 23.6,
    dex: 'It bites through sea urchins and wears out its teeth, then grows a new set every year. Its blood has its own antifreeze.',
    base: [90, 106, 96, 50, 80, 38], edge: [30, 'Jaws that crush shells whole, and antifreeze in its blood.'], abil: ['ice-blood', 'hard-head'],
    learn: 'cold-snap tail-smack lip-lock numbing-cold antifreeze chase-off hammer-pin ice-fin gill-flare death-roll floe-crash ramming-speed',
    hook: { teeth: true, at: 'kelp', cover: 'rocks', bait: 'crab squid cut', time: 'day night', where: 'North Atlantic, Cape Cod to Norway', tip: 'Fish crab tight against boulders in deep cold water. Keep hands and boots away from that mouth.' },
    art: {
      skin: 'smooth', px: 90, back: '#505c6c', side: '#7c8898', belly: '#c4c8c8', split: [0.4, -0.6], shine: 0.3, pitch: 5,
      top: S(0.08, 0.125, 0.135, 0.11, 0.08, 0.05, 0.02), bot: S(0.08, 0.125, 0.125, 0.1, 0.07, 0.045, 0.02), wid: S(0.08, 0.13, 0.125, 0.08, 0.05, 0.03, 0.012),
      pats: [bars('#3c4858', 9, 0.24, 0.98, 0.45, { v0: -0.6 })],
      fins: [top(0.2, 0.98, [0.05, 0.08, 0.08, 0.07, 0.04], '#5c6878', { rays: 24, bars: { col: '#3c4858', n: 1 } }), bot(0.5, 0.98, [0.03, 0.05, 0.05, 0.03], '#7c8898', { rays: 16 }), tail(0.12, [0.06, 0.09, 0.06], '#5c6878', { rays: 5 }), pec(0.26, -0.45, 0.19, '#7c8898', { rays: 7, fan: 1.1, out: 0.5 })],
      eye: { u: 0.1, v: 0.55, r: 0.02, iris: '#d8d060', mood: 'fierce' }, mouth: { u: 0.11, v: -0.1, open: 16, teeth: 5, tooth: 0.042, in: '#944c50', lip: '#94a0ac' }, gill: { u: 0.25, h: 0.6 }, swim: { amp: 0.05, waves: 1.2 },
    },
  },
  {
    id: 'lingcod', name: 'Lingcod', sci: 'Ophiodon elongatus', types: ['HUNTER', 'REEF'], kind: 'Bucket Mouth',
    water: 'COAST', salt: 'SALT', m: 1.52, kg: 59,
    dex: 'It grabs fish nearly its own size and will not let go, even when an angler lifts both. Some have bright blue flesh, and nobody is sure why.',
    base: [88, 112, 82, 50, 70, 72], apex: true, abil: ['ambusher', 'steadfast'],
    learn: 'quick-nip pebble-flick fin-nip rockfall provoke vacuum-maw stalk show-off-snap slingjaw coral-crunch reef-wall death-roll atoll-crash',
    hook: { at: 'kelp', cover: 'rocks weeds', bait: 'jig minnow cut swim', time: 'day dawn', where: 'Pacific coast, Alaska to Baja California', tip: 'Bounce a big jig off rocky reefs. Reeling up a small fish? A lingcod may be hanging on to it.' },
    art: {
      px: 88, back: '#4c5444', side: '#8c8464', belly: '#d8d0b4', split: [0.45, -0.5], shine: 0.25, scale: 0.5,
      top: S(0.02, 0.055, 0.09, 0.11, 0.085, 0.055, 0.036), bot: S(0.055, 0.085, 0.1, 0.105, 0.08, 0.05, 0.036), wid: S(0.055, 0.095, 0.105, 0.09, 0.06, 0.034, 0.016),
      pats: [blotch('#3c4034', 15, 0.46, { v0: -0.5, seed: 7 }), spots('#c0a060', 24, 0.18, { v0: -0.4, seed: 5 })],
      fins: [top(0.22, 0.56, [0.06, 0.1, 0.09, 0.07, 0.03], '#5c604c', { spikes: 16, notch: 0.35, rays: 14 }), top(0.57, 0.9, [0.07, 0.1, 0.08, 0.04], '#646850', { rays: 12, spots: { col: '#3c4034', n: 9, r: 0.25 } }), bot(0.58, 0.88, [0.04, 0.07, 0.06, 0.03], '#7c7c60', { rays: 12 }), tail(0.24, [0.13, 0.13, 0.13], '#5c604c', { rays: 7, spots: { col: '#3c4034', n: 6, r: 0.25 } }), pec(0.26, -0.4, 0.18, '#7c7858', { rays: 7, fan: 1.1, out: 0.5, spots: { col: '#4c4c38', n: 6, r: 0.25 } }), pelv(0.29, 0.12, '#8c8868')],
      extras: [{ k: 'leaf', u: 0.12, v: 0.95, ang: 80, len: 0.05, w: 0.014, col: '#5c604c', z: 0.035 }],
      eye: { u: 0.13, v: 0.55, r: 0.024, iris: '#e0b048', mood: 'fierce' }, mouth: { u: 0.17, v: 0, open: 16, teeth: 9, tooth: 0.024, in: '#6898a8' }, gill: { u: 0.26, h: 0.7 },
    },
  },
  {
    id: 'pacific-halibut', name: 'Pacific Halibut', sci: 'Hippoglossus stenolepis', types: ['SILT', 'FROST'], kind: 'Barn Door',
    water: 'OCEAN', salt: 'SALT', m: 2.58, kg: 363,
    dex: 'Anglers call big ones barn doors. It starts life upright with an eye on each side, then the left eye moves over to join the right.',
    base: [118, 102, 100, 54, 80, 58], abil: ['elusive', 'steadfast'],
    learn: 'mud-puff cold-snap whisker-sweep numbing-cold vacuum-maw bottom-burrow ice-fin mudslide slingjaw floe-crash seabed-slam',
    hook: { at: 'kelp', cover: 'open', bait: 'cut squid jig swim', time: 'day', where: 'North Pacific, California to Japan', tip: 'Anchor on a sandy hump, drop salmon heads or herring to the bottom, and wait for the tide.' },
    art: {
      px: 98, back: '#5c5440', side: '#6c6248', belly: '#6c6248', split: [2, -2], shine: 0.1, scale: 0.4, roll: -50, pitch: 4, yaw: -4, ...body('flat', 0.215, 0.05),
      pats: [blotch('#4c4434', 11, 0.45, { seed: 3 }), spots('#94886a', 13, 0.2, { seed: 9 })],
      fins: [top(0.1, 0.94, [0.02, 0.06, 0.12, 0.06, 0.02], '#7c7054', { rays: 26, sweep: 0.2 }), bot(0.24, 0.94, [0.03, 0.08, 0.12, 0.06, 0.02], '#7c7054', { rays: 22, sweep: 0.2 }), tail(0.34, [0.2, 0.15, 0.2], '#7c7054', { rays: 8 }), pec(0.27, -0.05, 0.11, '#8c8060', { rays: 4, out: 0.6, one: true })],
      eye: { u: 0.1, v: 0.1, r: 0.022, iris: '#e0c060', mood: 'sleepy' }, eye2: { u: 0.125, v: 0.62 }, mouth: { u: 0.07, v: -0.3, open: 5 }, gill: { u: 0.24, h: 0.6 }, swim: { amp: 0.03, waves: 1.2 },
    },
  },
  {
    id: 'goosefish', name: 'Goosefish', sci: 'Lophius americanus', types: ['ABYSS', 'HUNTER'], kind: 'All Mouth',
    water: 'OCEAN', salt: 'SALT', m: 1.2, kg: 22.6,
    dex: 'It is mostly mouth, and wiggles a rod on its head to fish for fish. It has even been found with seabirds in its stomach.',
    base: [104, 104, 82, 70, 72, 28], edge: [25, 'A mouth nearly as wide as its body.'], abil: ['lure-glow', 'ambusher'],
    learn: 'gloom-nip quick-nip hypnotic-lure vacuum-maw lightless-lunge stalk show-off-snap slingjaw deep-grudge bottom-burrow crush-depth implosion-gulp',
    hook: { at: 'kelp deep', cover: 'open deep', bait: 'cut squid minnow', time: 'day night', where: 'Atlantic coast of North America', tip: 'Usually a surprise on a cod rig. Its tail is sold as monkfish, the poor man\'s lobster.' },
    art: {
      skin: 'smooth', px: 90, pitch: 14, back: '#5c4830', side: '#80684a', belly: '#e0d4bc', split: [0.2, -0.35], shine: 0.15,
      top: S(0.05, 0.09, 0.12, 0.1, 0.065, 0.045, 0.034), bot: S(0.07, 0.09, 0.09, 0.075, 0.05, 0.035, 0.03), wid: S(0.2, 0.3, 0.32, 0.2, 0.08, 0.04, 0.018),
      pats: [blotch('#443420', 12, 0.46, { v0: -0.3, seed: 6 })],
      fins: [top(0.62, 0.84, [0.05, 0.08, 0.05], '#6c5438', { rays: 8 }), bot(0.64, 0.82, [0.03, 0.05, 0.03], '#a08c6c'), tail(0.18, [0.1, 0.13, 0.1], '#6c5438', { rays: 6 }), { at: 'side', u: [0.38, 0.5], v: -0.1, h: even(0.1, 0.2, 0.22, 0.18, 0.08), out: 0.9, lift: -0.15, fan: 0.5, rays: 7, col: '#6c5438' }],
      extras: [{ k: 'lure', u: 0.06, dx: -0.1, dy: 0.17, col: '#e8d0a0', r: 0.014 }, { k: 'leaf', u: 0.05, v: -0.5, ang: 250, len: 0.05, w: 0.014, col: '#6c5438', z: 0.2 }, { k: 'leaf', u: 0.16, v: -0.4, ang: 260, len: 0.05, w: 0.014, col: '#6c5438', z: 0.28 }, { k: 'leaf', u: 0.28, v: -0.3, ang: 270, len: 0.05, w: 0.014, col: '#6c5438', z: 0.28 }],
      eye: { u: 0.14, v: 0.72, r: 0.02, iris: '#d8b050', both: true, mood: 'fierce' }, mouth: { u: 0.16, v: 0.25, open: 14, teeth: 11, tooth: 0.032, in: '#8c4844', lip: '#a08864' },
    },
  },
];
