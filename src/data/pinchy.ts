// Pinchy, a lobster who battles with fish. Nobody meets them on the map or in a
// menu: the way there is the secret code. Data only; battle/pinchy.ts builds the
// team, scenes/pinchy.ts shows it.
export interface Kept { sp: string; nat: string; abil: string; item: string; moves: string[] }
export const PINCHY = {
  code: 'PINCHY', name: 'Pinchy',
  /** outfit in gfx/walker.ts */
  look: 32,
  style: 'trapper', lv: 100,
  /** at the edge of which water they stand, and where it is fought: lobsters live in cracks of cold, rocky coasts */
  spot: 'kelp', arena: 'kelp',
  /** what the first win pays, and every one after it */
  coins: 500, again: 60,
  hi: 'Click clack! One claw crushes, the other one cuts. Which one do you want first?',
  back: 'Click clack! I have grown a new shell since last time. A bigger one!',
  lost: 'You cracked me! Nobody ever cracked me. Take these, I have no pockets anyway.',
  won: 'Click clack! Come back when your fish are out of the kindergarten.',
  /** The one that opens first, the strongest last. */
  team: [
    { sp: 'largemouth-bass', nat: 'Fierce', abil: 'ambusher', item: 'lucky-scale', moves: ['feeding-frenzy', 'kelp-cutter', 'weedbed-ambush', 'stalk'] },
    { sp: 'bluegill', nat: 'Thick-skinned', abil: 'weedbound', item: 'krill-ration', moves: ['tangle', 'root-drain', 'sun-soak', 'chase-off'] },
    { sp: 'channel-catfish', nat: 'Fierce', abil: 'thick-slime', item: 'emergency-roe', moves: ['seabed-slam', 'venom-spines', 'fan-display', 'startle'] },
    { sp: 'mahi-mahi', nat: 'Darting', abil: 'burst-swimmer', item: 'chum-bucket', moves: ['sail-slash', 'flash-fin', 'quick-dart', 'photophore-flash'] },
    { sp: 'taimen', nat: 'Fierce', abil: 'pack-hunter', item: 'treble-hook', moves: ['floe-crash', 'slingjaw', 'death-roll', 'cold-snap'] },
    { sp: 'oarfish', nat: 'Watchful', abil: 'omen', item: 'cleaner-shrimp', moves: ['ancestral-pulse', 'midnight-zone', 'rogue-wave', 'marine-snow'] },
  ] as Kept[],
};
