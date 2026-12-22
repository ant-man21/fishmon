// Open ocean travellers
import { S, blotch, body, bot, even, pec, pelv, sharkFins, stripe, tail, top } from '../../art/parts.ts';
import type { Entry } from '../species.ts';

export const open: Entry[] = [
  {
    id: 'skipjack-tuna', name: 'Skipjack Tuna', sci: 'Katsuwonus pelamis', types: ['VENT', 'SCHOOL'], kind: 'Canned Lightning',
    water: 'OCEAN', salt: 'SALT', m: 1.1, kg: 34.5,
    dex: 'Its muscles run warmer than the sea, so it never slows down. More than half of all the tuna people catch is this one.',
    base: [70, 82, 58, 58, 52, 110], abil: ['never-stops', 'schooling', 'shoalmate'],
    learn: 'ember-spit fin-tap quick-dart hot-blood-rush swarm scald-tackle all-together silver-scatter bait-ball heat-current school-rush sear',
    hook: { at: 'blue', cover: 'open deep', bait: 'skirt jig minnow fly', time: 'day dawn dusk', where: 'Warm oceans around the world', tip: 'Run to where birds dive and drag small feathers past the school. When one bites, they all bite.' },
    art: {
      skin: 'smooth', px: 82, back: '#1c3c78', side: '#a8bcd0', belly: '#e8f0f4', split: [0.35, -0.5], shine: 0.95, ...body('tuna', 0.135, 0.1, 0.135),
      pats: [stripe('#2c3c60', -0.1, 0.08, { from: 0.28 }), stripe('#2c3c60', -0.32, 0.08, { from: 0.28 }), stripe('#2c3c60', -0.54, 0.08, { from: 0.3 }), stripe('#2c3c60', -0.74, 0.07, { from: 0.34 })],
      fins: [top(0.28, 0.46, [0.12, 0.05, 0.02], '#2c4c80', { spikes: 9, notch: 0.25 }), top(0.52, 0.6, [0.08, 0.04, 0.02], '#2c4c80', { sweep: 0.9 }), top(0.64, 0.92, [0.02, 0.025, 0.02], '#2c4c80', { spikes: 7, notch: 0.9 }), bot(0.57, 0.65, [0.08, 0.04, 0.02], '#8ca4bc', { sweep: 0.9 }), bot(0.68, 0.92, [0.02, 0.025, 0.02], '#8ca4bc', { spikes: 7, notch: 0.9 }), tail(0.34, [0.26, 0.04, 0.26], '#24406c', { rays: 6 }), pec(0.28, 0.1, 0.11, '#2c4c80', { rays: 4 }), pelv(0.31, 0.06, '#a0b4c8')],
      eye: { u: 0.11, v: 0.15, r: 0.024, iris: '#e8e4b0' }, mouth: { u: 0.09, v: -0.1, open: 4 }, gill: { u: 0.25, h: 0.7 },
    },
  },
  {
    id: 'blue-shark', name: 'Blue Shark', sci: 'Prionace glauca', types: ['HUNTER', 'GLIDE'], kind: 'Ocean Wanderer',
    water: 'OCEAN', salt: 'SALT', m: 4, kg: 206,
    dex: 'It rides currents around whole oceans on long wing-like fins. One tagged shark was caught again over 7,000 km away.',
    base: [88, 98, 64, 70, 68, 102], abil: ['never-stops', 'blood-frenzy'],
    learn: 'quick-nip leap-strike blood-scent fin-nip air-glide wing-slap show-off-snap feeding-frenzy sail-slash updraft slingjaw dive-bomb death-roll',
    hook: { teeth: true, at: 'blue', cover: 'open', bait: 'cut squid', time: 'day dusk night', where: 'All oceans except the polar seas', tip: 'Hang a bag of mashed fish over the side and drift. Within the hour, a blue shape glides up the trail.' },
    art: {
      skin: 'smooth', px: 98, back: '#1c4c9c', side: '#3c78c8', belly: '#f8f8f8', split: [0.35, -0.2], shine: 0.5,
      top: S(0.014, 0.045, 0.065, 0.075, 0.062, 0.036, 0.02), bot: S(0.013, 0.04, 0.06, 0.07, 0.055, 0.032, 0.018), wid: S(0.032, 0.055, 0.065, 0.065, 0.048, 0.026, 0.012),
      fins: sharkFins('#2c5ca8', { at: 0.42, h: 0.12, second: 0.035, wings: 0.32, span: 0.36, low: '#6c98d0' }),
      eye: { u: 0.1, v: 0.1, r: 0.017, iris: '#f0f0f0' }, mouth: { u: 0.1, v: -0.6, open: 8, teeth: 5, tooth: 0.012, in: '#a85860' }, gill: { u: 0.2, n: 5, h: 0.42 }, swim: { amp: 0.055, waves: 1 },
    },
  },
  {
    id: 'oceanic-whitetip', name: 'Oceanic Whitetip', sci: 'Carcharhinus longimanus', types: ['HUNTER', 'TIDE'], kind: 'Lord of the Long Hands',
    water: 'OCEAN', salt: 'SALT', m: 4, kg: 167.4,
    dex: 'Once among the most common big sharks of the open sea, now critically endangered: its large white-tipped fins ended up in soup.',
    base: [98, 110, 76, 58, 72, 78], apex: true, abil: ['blood-frenzy', 'never-stops'],
    learn: 'quick-nip tide-slap blood-scent fin-nip jet-spit feeding-frenzy show-off-snap riptide vacuum-maw undertow death-roll rogue-wave',
    hook: { teeth: true, at: 'blue', cover: 'open', bait: 'cut squid', time: 'day dusk', where: 'Warm open oceans, far from land', tip: 'Often comes with small striped pilot fish in front. Protected in most places, so cut the line close.', rare: 3 },
    art: {
      px: 96, back: '#7c7060', side: '#a09480', belly: '#f8f4ec', split: [0.4, -0.2], shine: 0.35, pitch: 3,
      top: S(0.028, 0.065, 0.1, 0.115, 0.09, 0.05, 0.026), bot: S(0.022, 0.058, 0.085, 0.1, 0.075, 0.042, 0.022), wid: S(0.045, 0.078, 0.092, 0.092, 0.064, 0.034, 0.014),
      fins: sharkFins('#84786a', { at: 0.33, h: 0.21, second: 0.05, wings: 0.33, span: 0.36, low: '#a09480', edge: '#fcfcf8' }),
      eye: { u: 0.09, v: 0.2, r: 0.013, iris: '#d8d0a0' }, mouth: { u: 0.12, v: -0.5, open: 9, teeth: 5, tooth: 0.015, in: '#a85860' }, gill: { u: 0.2, n: 5, h: 0.45 }, swim: { amp: 0.045, waves: 0.9 },
    },
  },
  {
    id: 'basking-shark', name: 'Basking Shark', sci: 'Cetorhinus maximus', types: ['TIDE', 'ABYSS'], kind: 'Gentle Gape',
    water: 'OCEAN', salt: 'SALT', m: 12.3, kg: 16000,
    dex: 'The second largest fish. It swims with its mouth wide open, and strains up to 2,000 tonnes of water an hour for tiny plankton.',
    base: [158, 80, 102, 92, 104, 34], abil: ['filter-feeder', 'deep-calm'],
    learn: 'tide-slap gloom-nip jet-spit marine-snow riptide slack-tide phantom-drift undertow wave-ram crush-depth rogue-wave midnight-zone tidal-cannon',
    hook: { at: 'blue kelp', cover: 'open', bait: 'dive', time: 'day', where: 'Cool coasts of all oceans', tip: 'On calm summer days look for a tall fin off Scotland. It bites nothing, so slip in and swim along.', rare: 4 },
    art: {
      px: 100, back: '#4c4c48', side: '#747068', belly: '#a8a49c', split: [0.4, -0.45], shine: 0.2, pitch: 4,
      top: S(0.03, 0.075, 0.09, 0.105, 0.085, 0.048, 0.026), bot: S(0.09, 0.115, 0.095, 0.1, 0.075, 0.04, 0.022), wid: S(0.07, 0.115, 0.1, 0.095, 0.066, 0.034, 0.015),
      pats: [blotch('#5c5850', 9, 0.4, { v0: -0.4, from: 0.3, seed: 3 })],
      fins: sharkFins('#54544c', { at: 0.42, h: 0.16, second: 0.05, wings: 0.2, span: 0.4, low: '#747068' }),
      eye: { u: 0.06, v: 0.5, r: 0.01, iris: '#c8c8b0' }, mouth: { u: 0.13, v: 0.15, open: 48, in: '#d8c8c0', lip: '#c8c4bc' }, gill: { u: 0.2, n: 5, h: 0.95 }, swim: { amp: 0.035, waves: 0.7 },
    },
  },
  {
    id: 'sharksucker', name: 'Sharksucker', sci: 'Echeneis naucrates', types: ['ARMOR', 'GLIDE'], kind: 'Free Rider',
    water: 'REEF', salt: 'SALT', m: 1.1, kg: 2.3,
    dex: 'Its first back fin has become a suction plate. It clings to sharks, turtles and boats, and some people fish for turtles with one.',
    base: [58, 52, 70, 48, 60, 66], abil: ['steadfast', 'slipstream'],
    learn: 'scale-bash leap-strike harden-scales air-glide bullet-dart mirror-scale wing-slap updraft chrome-rush sail-slash plate-slam',
    hook: { at: 'reef blue', cover: 'deep open', bait: 'cut shrimp squid', time: 'day dusk dawn', where: 'Warm seas around the world', tip: 'Hook a shark and it may come along for free. If it grips your arm, push it forward to let go.' },
    art: {
      skin: 'smooth', px: 84, back: '#3c4048', side: '#6c7078', belly: '#b0b4b8', split: [0.35, -0.5], shine: 0.35, pitch: 3,
      top: S(0.018, 0.038, 0.05, 0.055, 0.048, 0.032, 0.018), bot: S(0.03, 0.045, 0.052, 0.055, 0.046, 0.03, 0.016), wid: S(0.05, 0.065, 0.06, 0.05, 0.036, 0.022, 0.011),
      pats: [stripe('#1c2028', 0, 0.36, { from: 0.03 }), stripe('#e8ecec', 0.42, 0.1, { from: 0.1 }), stripe('#e8ecec', -0.42, 0.1, { from: 0.14 })],
      fins: [{ at: 'top', u: [0.02, 0.27], h: even(0.03, 0.05, 0.05, 0.03), col: '#c8ccc4', sweep: 0, bars: { col: '#4c5058', n: 2 }, rays: 16 }, top(0.52, 0.92, [0.09, 0.06, 0.04, 0.02], '#2c3038', { rays: 16, sweep: 0.5, edge: '#e8ecec', edgeW: 0.12 }), bot(0.52, 0.92, [0.09, 0.06, 0.04, 0.02], '#2c3038', { rays: 16, sweep: 0.5, edge: '#e8ecec', edgeW: 0.12 }), tail(0.2, [0.12, 0.1, 0.12], '#1c2028', { rays: 7, edge: '#e8ecec', edgeW: 0.12 }), pec(0.23, 0.2, 0.13, '#34383f', { rays: 5 }), pelv(0.26, 0.1, '#34383f')],
      eye: { u: 0.12, v: 0.05, r: 0.014, iris: '#e0d090' }, mouth: { u: 0.08, v: 0.35, open: 4, in: '#c8a098' }, gill: { u: 0.2, h: 0.5 }, swim: { amp: 0.05, waves: 1.2 },
    },
  },
];
