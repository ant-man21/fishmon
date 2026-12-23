// How people battle. A style picks fish that suit it, drills a move or two into
// them, and leans the computer towards its favourite trick. Every style has a
// weak spot, and the game tells you what it is. Data only: battle/crew.ts builds
// the teams and battle/ai.ts plays them.
import type { Weather } from './moves.ts';
import type { Type } from './types.ts';

/** How much somebody likes to do a thing, on top of what the computer thinks is best. 1 is a lot. */
export interface Lean {
  /** trade Shoalmates */
  flip?: number;
  /** raise its own stats first */
  boost?: number;
  /** hold the foe in place, tangle it */
  trap?: number;
  /** status problems, confusion, blinding */
  ill?: number;
  /** urchins and poison on the floor */
  floor?: number;
  /** force the foe out */
  shove?: number;
  weather?: number;
  /** heal, harden, put up walls */
  last?: number;
  /** hit and swap out */
  hop?: number;
  /** strike first */
  first?: number;
  /** ambush on its first turn, then swap to do it again */
  ambush?: number;
  /** notice when you repeat yourself, and wipe out boosts */
  read?: number;
  /** go for the biggest hit */
  big?: number;
  /** swap for the better matchup */
  match?: number;
}
export interface Style {
  id: string;
  /** on their badge */
  name: string;
  col: string;
  /** what they do, and how to beat it */
  about: string;
  tip: string;
  /** how to beat it where the weather is theirs all the time */
  tipAt?: Partial<Record<Weather, string>>;
  /** what makes a fish suit them: types, moves it learns, abilities, speed */
  fit: { types?: Type[]; moves?: string[]; abil?: string[]; fast?: boolean; any?: boolean };
  /** how many of the team must suit them */
  need: number;
  /** moves they teach, best first: a fish learns it if it could anyway, or if it is of its own type */
  drill: string[];
  items?: string[];
  lean: Lean;
}

const list: Style[] = [
  { id: 'schooler', name: 'SCHOOLER', col: '#5c8c3c', about: 'Keeps trading places, and both fish strike every time.', tip: 'Urchins on the floor and traps break up a shoal. ABYSS fish feel nothing.',
    fit: { abil: ['shoalmate'] }, need: 3, drill: ['flash-turn', 'all-together', 'lead-change', 'bait-ball'], items: ['krill-ration', 'emergency-roe', 'treble-hook'], lean: { flip: 1, hop: 0.6 } },
  { id: 'ambusher', name: 'AMBUSHER', col: '#4c7c50', about: 'Strikes the moment you attack.', tip: 'An ambush fails if you do not attack. Raise your stats or set a trap instead.',
    fit: { abil: ['ambusher'], moves: ['weedbed-ambush', 'stalk', 'lightless-lunge', 'bottom-burrow'] }, need: 2, drill: ['weedbed-ambush', 'lightless-lunge', 'show-off-snap', 'bottom-burrow', 'stalk'], lean: { ambush: 1, first: 0.4 } },
  { id: 'trapper', name: 'TRAPPER', col: '#8c6438', about: 'Holds your fish in place and wears it down.', tip: 'Swap out before it grabs you. Hook Shake breaks free.',
    fit: { moves: ['undertow', 'death-roll', 'tangle'] }, need: 2, drill: ['death-roll', 'undertow', 'tangle', 'necrotize'], items: ['krill-ration', 'emergency-roe'], lean: { trap: 1, ill: 0.4 } },
  { id: 'showoff', name: 'SHOW-OFF', col: '#d08428', about: 'Raises its stats first, then hits with everything.', tip: 'Do not give it time. Slack Tide, Chase Off and Show-Off Snap punish boosts.',
    fit: { moves: ['blood-scent', 'stalk', 'gill-flare', 'electrosense', 'dazzle-display', 'dragon-gate'] }, need: 2, drill: ['blood-scent', 'dragon-gate', 'electrosense', 'dazzle-display', 'gill-flare', 'stalk', 'updraft'], items: ['lucky-scale', 'emergency-roe', 'cleaner-shrimp'], lean: { boost: 1 } },
  { id: 'trickster', name: 'TRICKSTER', col: '#a04c90', about: 'Confuses, blinds and lulls your fish.', tip: 'Hit hard and early. Steadfast fish and a Cleaner Shrimp help.',
    fit: { moves: ['blank-stare', 'hypnotic-lure', 'spore-cloud', 'photophore-flash', 'mud-puff', 'flash-fin', 'fan-display', 'countershade', 'silver-scatter'] }, need: 2, drill: ['hypnotic-lure', 'blank-stare', 'spore-cloud', 'fan-display', 'photophore-flash', 'flash-fin', 'mud-puff', 'countershade'], lean: { ill: 1 } },
  { id: 'rain', name: 'RAINMAKER', col: '#3c74c8', about: 'Calls the rain, then lets the TIDE fish loose.', tip: 'Rain lasts 5 turns. KELP and ANCIENT fish can sit it out.', tipAt: { rain: 'The rain never stops here. KELP and ANCIENT fish stand it best.' },
    fit: { types: ['TIDE'], moves: ['downpour'], abil: ['slipstream', 'tide-surge'] }, need: 2, drill: ['downpour', 'rogue-wave', 'wave-ram', 'riptide'], lean: { weather: 1 } },
  { id: 'hail', name: 'ICE CALLER', col: '#4c9cb8', about: 'Brings down hail that only FROST fish shrug off.', tip: 'Do not drag it out: hail hurts every turn. VENT and BRAWL break ice.', tipAt: { hail: 'The hail never stops here. Hit hard: VENT and BRAWL break ice.' },
    fit: { types: ['FROST'], moves: ['hail-front'], abil: ['ice-blood'] }, need: 2, drill: ['hail-front', 'polar-gale', 'ice-fin', 'antifreeze'], lean: { weather: 1, last: 0.3 } },
  { id: 'mud', name: 'MUD STIRRER', col: '#8c6c34', about: 'Clouds the water and hides on the bottom.', tip: 'GLIDE fish never touch the mud. KELP and FROST hit SILT hard.',
    fit: { types: ['SILT'], moves: ['silt-storm', 'mud-puff'] }, need: 2, drill: ['silt-storm', 'mud-puff', 'bottom-burrow', 'mudslide'], lean: { weather: 0.8, ill: 0.4 } },
  { id: 'heat', name: 'HEAT SEEKER', col: '#d05c30', about: 'Warms the water until VENT moves burn.', tip: 'TIDE moves are weak in the sun. REEF and SILT do the job.',
    fit: { types: ['VENT'], moves: ['heat-current', 'sun-soak'], abil: ['sunbasker', 'firegill'] }, need: 2, drill: ['heat-current', 'black-smoker', 'scald-tackle', 'throat-flare', 'sun-soak'], lean: { weather: 1 } },
  { id: 'wall', name: 'STONEWALL', col: '#707c94', about: 'Hardens, heals and waits for you to run dry.', tip: 'Provoke stops the healing. Bad poison gets worse every turn.',
    fit: { moves: ['harden-scales', 'bait-ball', 'antifreeze', 'marine-snow', 'sun-soak', 'bubble-nest', 'mucus-cocoon', 'reef-wall', 'kelp-curtain'], abil: ['deep-calm', 'plated-scales', 'filter-feeder', 'thorn-coat', 'living-fossil'] }, need: 2, drill: ['marine-snow', 'sun-soak', 'bubble-nest', 'mucus-cocoon', 'harden-scales', 'antifreeze', 'reef-wall', 'bait-ball'], items: ['krill-ration', 'urchin-shell'], lean: { last: 1 } },
  { id: 'racer', name: 'RACER', col: '#d0503c', about: 'Always first, and gone before you can answer.', tip: 'Paralyze it, or use moves that strike first.',
    fit: { fast: true, moves: ['flash-turn', 'volt-slip'], abil: ['never-stops', 'burst-swimmer'] }, need: 2, drill: ['flash-turn', 'volt-slip', 'bullet-dart', 'quick-nip', 'quick-dart', 'jet-spit'], lean: { first: 0.8, hop: 1 } },
  { id: 'poisoner', name: 'POISONER', col: '#8c44a8', about: 'Poisons everything, then makes it worse.', tip: 'ARMOR and VENOM fish cannot be poisoned.',
    fit: { types: ['VENOM'], moves: ['tetrodotoxin', 'toxic-shallows', 'venom-spines', 'spine-jab'], abil: ['toxic-skin'] }, need: 2, drill: ['tetrodotoxin', 'toxic-shallows', 'necrotize', 'venom-spines', 'toxic-mucus', 'spine-jab'], lean: { ill: 1, floor: 0.7 } },
  { id: 'spiker', name: 'SPIKER', col: '#584c84', about: 'Covers your side in urchins, then forces you to swap.', tip: 'GLIDE fish float over urchins. Hook Shake clears them.',
    fit: { types: ['REEF'], moves: ['urchin-field', 'startle', 'chase-off'] }, need: 2, drill: ['urchin-field', 'chase-off', 'startle', 'rockfall'], lean: { floor: 1, shove: 1 } },
  { id: 'bruiser', name: 'BRUISER', col: '#b83c3c', about: 'Goes for the biggest hit, every time.', tip: 'Its best moves wear it out. Take one hit well and answer.',
    fit: { moves: ['ramming-speed', 'dive-bomb', 'feeding-frenzy', 'hot-blood-rush', 'primeval-rage', 'plate-slam', 'hammer-pin', 'lip-lock', 'tail-smack'], abil: ['hard-head', 'blood-frenzy', 'apex-stare'] }, need: 2, drill: ['ramming-speed', 'dive-bomb', 'feeding-frenzy', 'plate-slam', 'hammer-pin'], items: ['chum-bucket', 'white-pearl', 'barbed-hook'], lean: { big: 1 } },
  { id: 'reader', name: 'OLD HAND', col: '#4c5c74', about: 'Watches you. Use the same move twice and it knows.', tip: 'Mix up your moves, and do not count on boosts.',
    fit: { moves: ['slack-tide', 'chase-off', 'provoke', 'show-off-snap', 'startle', 'counter-thrash'] }, need: 2, drill: ['slack-tide', 'chase-off', 'provoke', 'show-off-snap', 'startle', 'counter-thrash'], lean: { read: 1, match: 0.6 } },
  { id: 'stunner', name: 'STUNNER', col: '#b89010', about: 'Shocks your fish until they lose their turns.', tip: 'Mud swallows a shock: bring SILT or VOLT fish.',
    fit: { types: ['VOLT'], moves: ['numbing-field', 'taser-tail', 'static-nip', 'shock-pulse', 'rockfall'], abil: ['live-wire'] }, need: 2, drill: ['numbing-field', 'taser-tail', 'shock-pulse', 'rockfall', 'air-glide'], lean: { ill: 1 } },
  { id: 'collector', name: 'COLLECTOR', col: '#3c8c8c', about: 'No two fish alike, and always the right one for the job.', tip: 'It answers each fish you send with a swap. Guess who comes in.',
    fit: { any: true }, need: 2, drill: [], lean: { match: 1 } },
];
/** How to beat a style, also where the weather is always on its side. */
export const tipFor = (y: Style, climate?: Weather | null): string => (climate && y.tipAt?.[climate]) || y.tip;
export const STYLES: Record<string, Style> = Object.fromEntries(list.map((s) => [s.id, s]));
