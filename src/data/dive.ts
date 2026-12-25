// How the fish you meet on a dive behave. Data only; the rules are in
// battle/tag.ts. A fish that is not in one of these lists is shy, or cruises
// along if it is longer than CRUISES. All of it is how they treat real divers.

/** `shy` darts off from noise. `curious` comes to look when you are calm. `cruise` is too big to care, and too fast to dawdle. `hunter` tests you: hold still. `hide` looks like the sea floor. `hole` ducks away and comes back out. */
export type Manner = 'shy' | 'curious' | 'cruise' | 'hunter' | 'hide' | 'hole';
/** From this length on, in metres, a fish has no reason to flee. */
export const CRUISES = 2.6;
const OF: [Manner, string][] = [
  ['curious', 'humphead-wrasse goliath-grouper cleaner-wrasse giant-sea-bass garibaldi emperor-angelfish frontosa coelacanth lumpfish'],
  ['cruise', 'paddlefish spotted-eagle-ray ocean-sunfish bumphead-parrotfish'],
  ['hunter', 'great-white tiger-shark great-hammerhead'],
  ['hide', 'reef-stonefish giant-frogfish ghost-pipefish leafy-seadragon tasselled-wobbegong grunt-sculpin naked-dragonfish'],
  ['hole', 'garden-eel ribbon-eel wolf-eel sarcastic-fringehead'],
];
export const MANNER: Record<string, Manner> = Object.fromEntries(OF.flatMap(([m, s]) => s.split(' ').map((id) => [id, m])));
/** What to do about each of them, in one line. */
export const HOW: Record<Manner, string> = {
  shy: 'Shy. Swim gently, then hold still.', curious: 'Curious! Hold still and it comes to you.', cruise: 'It cruises by. Get in its way and wait.',
  hunter: 'It is testing you. Hold still when it turns!', hide: 'Well hidden! It will not move.', hole: 'It ducks into its hole. Wait without moving.',
};
/** These stand in a burrow in the sand; the others with a hole sit in a cave between stones. */
export const BURROW = ['garden-eel', 'ribbon-eel'];
/** They live in groups: so many of a kind at once. */
export const PACK: Record<string, number> = { 'garden-eel': 5, 'blue-tang': 4, 'yellow-tang': 4, 'banggai-cardinalfish': 4, 'blind-cavefish': 5, 'moorish-idol': 3, 'bumphead-parrotfish': 3, 'cleaner-wrasse': 2, 'ghost-pipefish': 2, frontosa: 3 };
/** What stands in your way when a big one tows you along: from the floor, and from above. By place, else by the kind of water. */
export type Block = 'rock' | 'coral' | 'stump' | 'chimney' | 'jelly' | 'roots' | 'raft';
export const BLOCKS: Record<string, [Block, Block]> = { reef: ['coral', 'jelly'], kelp: ['rock', 'jelly'], ice: ['rock', 'jelly'], flats: ['rock', 'roots'], 'reef-wall': ['jelly', 'jelly'], blue: ['jelly', 'jelly'], 'blue-line': ['jelly', 'raft'], 'blue-mount': ['coral', 'jelly'], deep: ['chimney', 'jelly'], 'deep-mid': ['jelly', 'jelly'], river: ['stump', 'roots'], jungle: ['rock', 'roots'], far: ['stump', 'roots'] };
