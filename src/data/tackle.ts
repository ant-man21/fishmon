// Fishing: the places, the baits and lures, and the times of day.
import type { Weather } from './moves.ts';
import type { Water } from './species.ts';

export type Time = 'dawn' | 'day' | 'dusk' | 'night';
export const TIMES: Time[] = ['dawn', 'day', 'dusk', 'night'];
export const TIME_INFO: Record<Time, { name: string; col: string }> = {
  dawn: { name: 'Dawn', col: '#e89868' }, day: { name: 'Day', col: '#4c9cd8' }, dusk: { name: 'Dusk', col: '#a860a0' }, night: { name: 'Night', col: '#28386c' },
};

export interface Spot {
  id: string;
  name: string;
  /** shown under the name */
  about: string;
  water: Water;
  /** level of the fish here */
  lv: number;
  /** the angler to beat before the next spot opens */
  rival: string;
  /** how they battle: an id in styles.ts */
  style: string;
  /** their fish: the first one leads, the last one is the ace */
  team: string;
  /** the rod its rare fish ask for, as a number in RODS */
  rod: number;
  /** how far the rival's levels are above the fish here, from scripts/ladder.ts */
  up: number;
  /** the same for the anglers: the first of the day is this many levels above the fish here, the others a little more */
  day: number;
  /** new tackle for beating them: the shop sells it from then on (a tag gun is given) */
  gift: string[];
  /** the waters whose rivals keep this one shut */
  after: string[];
  /** After the pier the way splits, and both roads have to be walked before the boat leaves. Each rival beaten on one road makes the other stronger (`lvAt` in battle/fishing.ts). */
  road?: 'north' | 'south';
  /** on the harder of the two roads: stronger people, but more rare fish and trophies too */
  hard?: true;
  /** it is always like this here, also in a battle: rain, hot sun or hail */
  climate?: Weather;
  /** frozen over: you fish through a hole, so nothing can be cast */
  iced?: true;
}
/** In the order they open; first the road north, then the one south. */
export const SPOTS: Spot[] = [
  { id: 'pond', name: 'Farm Pond', about: 'Bluegill, bullheads and big plans', water: 'POND', lv: 5, rival: 'Farm Kid Joey', style: 'ambusher', team: 'largemouth-bass black-crappie northern-pike', rod: 2, up: 1, day: -1, gift: ['jerk', 'fluke'], after: [] },
  { id: 'creek', name: 'Rocky Creek', about: 'Riffles, pools and hungry minnows', water: 'RIVER', lv: 8, rival: 'Creek Wader June', style: 'trapper', team: 'sea-lamprey american-eel smallmouth-bass', rod: 2, up: 5, day: 3, gift: ['minnow', 'swim'], after: ['pond'] },
  { id: 'lake', name: 'Big Lake', about: 'Warm, green and full of bass', water: 'LAKE', lv: 12, rival: 'Bass Pro Randy', style: 'showoff', team: 'black-crappie white-bass bowfin longnose-gar largemouth-bass', rod: 2, up: 2, day: 1, gift: ['crank', 'topwater'], after: ['creek'] },
  { id: 'pier', name: 'Town Pier', about: 'Pilings, sand and passing schools', water: 'COAST', lv: 16, rival: 'Pier Rat Dee', style: 'trickster', team: 'bluefish oyster-toadfish summer-flounder red-drum striped-bass', rod: 3, up: 7, day: 3, gift: ['shrimp', 'squid'], after: ['lake'] },
  { id: 'trout', name: 'Mountain Stream', about: 'Cold, clear and full of trout', water: 'RIVER', lv: 22, rival: 'Fly Tier Walt', style: 'collector', team: 'arctic-grayling brook-trout cutthroat-trout rainbow-trout brown-trout', rod: 3, up: 9, day: 2, gift: ['fly', 'spoon'], after: ['pier'], road: 'north' },
  { id: 'rainy', name: 'Rain Coast', about: 'Moss, mist and salmon', water: 'RIVER', lv: 26, rival: 'Drift Boat Cole', style: 'rain', team: 'cutthroat-trout sockeye-salmon coho-salmon chinook-salmon white-sturgeon', rod: 3, up: 6, day: 2, gift: ['jig'], after: ['trout'], road: 'north', climate: 'rain' },
  { id: 'north', name: 'North Lake', about: 'Cold water, granite and pike', water: 'LAKE', lv: 30, rival: 'Muskie Hunter Sven', style: 'ambusher', team: 'smallmouth-bass walleye lake-trout northern-pike muskellunge', rod: 3, up: 6, day: 2, gift: ['ned'], after: ['rainy'], road: 'north' },
  { id: 'frozen', name: 'Frozen Lake', about: 'Winter all year. Bring a drill', water: 'LAKE', lv: 34, rival: 'Ice Fisher Nils', style: 'wall', team: 'lake-whitefish burbot northern-pike sheefish lake-trout', rod: 4, up: 6, day: 2, gift: [], after: ['north'], road: 'north', climate: 'hail', iced: true },
  { id: 'river', name: 'Muddy River', about: 'Slow, deep and home to giants', water: 'RIVER', lv: 25, rival: 'Catfish Earl', style: 'mud', team: 'channel-catfish freshwater-drum paddlefish blue-catfish flathead-catfish', rod: 3, up: 10, day: 2, gift: ['cut'], after: ['pier'], road: 'south', hard: true },
  { id: 'swamp', name: 'Warm Swamp', about: 'Cypress knees and armoured gar', water: 'RIVER', lv: 30, rival: 'Airboat Remy', style: 'trapper', team: 'chain-pickerel longnose-gar bowfin largemouth-bass alligator-gar', rod: 3, up: 6, day: 2, gift: ['alabama'], after: ['river'], road: 'south', hard: true },
  { id: 'flats', name: 'Mangrove Flats', about: 'Hot beach, very fast fish', water: 'COAST', lv: 35, rival: 'Skiff Guide Marisol', style: 'racer', team: 'bonefish permit great-barracuda common-snook tarpon', rod: 4, up: 6, day: 2, gift: ['crab'], after: ['swamp'], road: 'south', hard: true, climate: 'sun' },
  { id: 'jungle', name: 'Jungle River', about: 'Central and South America', water: 'RIVER', lv: 50, rival: 'River Guide Tomas', style: 'heat', team: 'red-bellied-piranha peacock-bass electric-eel redtail-catfish arapaima', rod: 4, up: 8, day: 2, gift: ['dive'], after: ['frozen', 'flats'] },
  { id: 'reef', name: 'Coral Reef', about: 'Bright colours, sharp spines', water: 'REEF', lv: 54, rival: 'Dr. Reef', style: 'spiker', team: 'red-lionfish porcupinefish green-moray giant-trevally goliath-grouper', rod: 4, up: 7, day: 2, gift: [], after: ['jungle'] },
  { id: 'far', name: 'Far Rivers', about: 'Africa, Asia, Europe and Australia', water: 'RIVER', lv: 58, rival: 'Snakehead Sam', style: 'bruiser', team: 'giant-snakehead goliath-tigerfish barramundi wels-catfish nile-perch', rod: 5, up: 5, day: 2, gift: [], after: ['reef'] },
  { id: 'kelp', name: 'Cold Coast', about: 'Kelp, rocks and rough weather', water: 'COAST', lv: 62, rival: 'Captain Gil', style: 'wall', team: 'atlantic-wolffish goosefish atlantic-cod lingcod pacific-halibut', rod: 5, up: 5, day: 2, gift: ['glow'], after: ['far'] },
  { id: 'ice', name: 'Polar Ice', about: 'Both ends of the Earth', water: 'POLAR', lv: 65, rival: 'Icebreaker Astrid', style: 'hail', team: 'arctic-char alaska-pollock blackfin-icefish atlantic-cod patagonian-toothfish greenland-shark', rod: 5, up: 4, day: 2, gift: [], after: ['kelp'], climate: 'hail' },
  { id: 'blue', name: 'Blue Water', about: 'Miles from land, nothing small', water: 'OCEAN', lv: 69, rival: 'Skipper Wade', style: 'schooler', team: 'mahi-mahi wahoo sailfish yellowfin-tuna bluefin-tuna blue-marlin', rod: 5, up: 1, day: 2, gift: ['skirt'], after: ['ice'] },
  { id: 'deep', name: 'The Deep', about: 'No light, no bottom, no manners', water: 'DEEP', lv: 72, rival: 'Old Salt Pete', style: 'reader', team: 'humpback-anglerfish goblin-shark swordfish great-hammerhead oarfish great-white', rod: 5, up: 4, day: 2, gift: [], after: ['blue'] },
];

/** How a lure is worked. The bar on screen runs from 0 to 1, and the lure looks alive between `lo` and `hi`. */
export interface Action {
  /** steady: speed of the retrieve. pop: `n` pops, then the length of the pause. hop: how high it is lifted off the bottom. flutter: how high it is in the water; reeled up, then left to fall. drift: how much the current pulls on the line */
  style: 'steady' | 'pop' | 'hop' | 'flutter' | 'drift';
  lo: number;
  hi: number;
  n?: number;
  /** what to do, in one line */
  how: string;
  /** where it runs, 0 at the surface to 1 at the bottom */
  deep: number;
  /** seconds to let the fish take it before striking */
  hold?: number;
  /** hop: seconds it may stand still on the bottom, and that is when they take it */
  stand?: number;
}
export interface Tackle { id: string; name: string; kind: 'BAIT' | 'LURE' | 'GEAR'; col: string; about: string; /** none: it just waits */ action?: Action; /** left out, a lure comes with its own open hooks. A soft one has to be put on a hook, and hides the point of a weedless one; `guarded` brings its own weed guard */ soft?: 'hides' | 'guarded'; /** what a fish that is not feeding still thinks of it, 0 to 1: a crumb that hardly moves is hard to refuse, so mostly small ones take it */ calm?: number; /** how many lures hang on it. Fish that hunt together may be hooked two at a time, and it catches on everything */ many?: number }
export const TACKLE: Tackle[] = [
  { id: 'worm', name: 'Nightcrawler', kind: 'BAIT', col: '#c87868', about: 'Nearly everything in fresh water eats worms.' },
  { id: 'cricket', name: 'Cricket', kind: 'BAIT', col: '#8c6c3c', about: 'For small mouths that watch the surface.' },
  { id: 'corn', name: 'Corn & Dough', kind: 'BAIT', col: '#e8c040', about: 'Carp, tilapia and other plant eaters.' },
  { id: 'minnow', name: 'Live Minnow', kind: 'BAIT', col: '#a8bccc', about: 'Fish that eat fish cannot leave it alone.' },
  { id: 'shrimp', name: 'Shrimp', kind: 'BAIT', col: '#f0a890', about: 'The worm of salt water.' },
  { id: 'squid', name: 'Squid Strip', kind: 'BAIT', col: '#e0c8d8', about: 'Tough and smelly. Stays on the hook deep down.' },
  { id: 'cut', name: 'Cut Bait', kind: 'BAIT', col: '#b85060', about: 'Chunks of oily fish for noses in the dark.' },
  { id: 'crab', name: 'Crab', kind: 'BAIT', col: '#d8783c', about: 'For jaws that crush shells.' },
  { id: 'spinner', name: 'Spinner', kind: 'LURE', col: '#d8dce4', about: 'A flashing blade that thumps in the water.', action: { style: 'steady', lo: 0.4, hi: 0.74, deep: 0.35, how: 'Reel it straight back at an even speed.' } },
  { id: 'spoon', name: 'Spoon', kind: 'LURE', col: '#e4e8f0', about: 'Curved metal that flutters down like a hurt fish. Works through ice too.', action: { style: 'flutter', lo: 0.28, hi: 0.8, deep: 0.5, how: 'Reel it up, then let it flutter. They hit on the fall.' } },
  { id: 'crank', name: 'Crankbait', kind: 'LURE', col: '#e85038', about: 'Dives and wobbles like a scared baitfish.', action: { style: 'steady', lo: 0.5, hi: 0.82, deep: 0.6, how: 'Reel briskly and keep it digging.' } },
  { id: 'swim', name: 'Swimbait', kind: 'LURE', col: '#6898c8', soft: 'hides', about: 'A soft fish. Its paddle tail kicks by itself.', action: { style: 'steady', lo: 0.28, hi: 0.58, deep: 0.5, how: 'Slow and straight. Just keep it swimming.' } },
  { id: 'jerk', name: 'Jerkbait', kind: 'LURE', col: '#e8a030', about: 'A slim hard minnow that darts, then hangs there.', action: { style: 'pop', n: 2, lo: 0.36, hi: 0.76, deep: 0.35, how: 'Pop, pop, pause. They hit it on the pause.' } },
  { id: 'fluke', name: 'Fluke', kind: 'LURE', col: '#c8d8c0', soft: 'hides', about: 'A soft minnow that glides down like a dying baitfish.', action: { style: 'pop', n: 2, lo: 0.44, hi: 0.86, deep: 0.3, how: 'Pop, pop, then let it glide a good while.' } },
  { id: 'plastic', name: 'Plastic Worm', kind: 'LURE', col: '#7848a0', soft: 'hides', about: 'Slow and wiggly. A bass classic.', action: { style: 'hop', lo: 0.2, hi: 0.5, deep: 0.8, how: 'Small lifts, then let it sink. They bite on the fall.' } },
  { id: 'topwater', name: 'Topwater Frog', kind: 'LURE', col: '#58a838', soft: 'guarded', about: 'Splashes on top. Watch for the explosion.', action: { style: 'pop', n: 1, lo: 0.4, hi: 0.82, deep: 0, hold: 0.5, how: 'Pop it, wait for the rings to fade, pop again.' } },
  { id: 'fly', name: 'Fly', kind: 'LURE', col: '#c89850', about: 'Feathers tied to look like an insect.', action: { style: 'drift', lo: 0.5, hi: 0.86, deep: 0.02, how: 'Let it drift. Mend the line before it drags.' } },
  { id: 'jig', name: 'Jig', kind: 'LURE', col: '#f0f0f0', about: 'A weighted hook that hops along the bottom.', action: { style: 'hop', lo: 0.42, hi: 0.72, deep: 0.8, how: 'Lift it off the bottom and let it drop.' } },
  { id: 'ned', name: 'Ned Rig', kind: 'LURE', col: '#a8b848', calm: 0.5, about: 'A stub of worm that stands on its head. Even fish that are not feeding give in.', action: { style: 'hop', lo: 0.12, hi: 0.36, deep: 0.85, stand: 3.4, how: 'A tiny lift, then leave it alone. They take it as it stands.' } },
  { id: 'alabama', name: 'Alabama Rig', kind: 'LURE', col: '#90b8d8', many: 5, about: 'Five swimbaits on wires, like a small school. Hunting packs may bite two at once.', action: { style: 'steady', lo: 0.34, hi: 0.62, deep: 0.45, how: 'Slow and even, so the whole school keeps swimming.' } },
  { id: 'skirt', name: 'Trolling Skirt', kind: 'LURE', col: '#e850a8', about: 'Pulled fast behind a boat, far offshore.', action: { style: 'steady', lo: 0.62, hi: 0.93, deep: 0.08, how: 'Pull it fast, right behind the boat.' } },
  { id: 'glow', name: 'Glow Jig', kind: 'LURE', col: '#70f0c8', about: 'The only light where the sun never reaches.', action: { style: 'hop', lo: 0.5, hi: 0.82, deep: 0.8, how: 'Big slow lifts in the dark, then let it sink.' } },
  { id: 'net', name: 'Dip Net', kind: 'GEAR', col: '#5890c0', about: 'For fish too small for any hook.' },
  { id: 'dive', name: 'Tag Gun', kind: 'GEAR', col: '#f08848', about: 'Dive in and tag rare fish, as scientists do. No hook, and no harm.' },
];
/** The four shelves of a tackle box. Bait and plastics are used up, one for every fish; lures last until the line breaks; gear needs no line. */
export type Shelf = 'BAIT' | 'PLASTIC' | 'LURE' | 'GEAR';
export const shelfOf = (id: string): Shelf => (TACKLE_BY[id].soft === 'hides' ? 'PLASTIC' : TACKLE_BY[id].kind);
export const SHELVES: Record<Shelf, { name: string; about: string }> = {
  BAIT: { name: 'BAIT', about: 'Easy: cast and wait. Every bite uses one up, and small fish get to it first.' },
  PLASTIC: { name: 'PLASTICS', about: 'Soft lures that go on a hook. Better fish, but each one tears a lure up.' },
  LURE: { name: 'LURES', about: 'They last for years, until the line breaks. Then they are gone.' },
  GEAR: { name: 'NO LINE', about: 'Nothing to rig, and it never runs out.' },
};
/** Every lure comes in three sizes: 0 small, 1 medium, 2 large. Big lures get fewer bites, but from better fish. */
export type Size = 0 | 1 | 2;
export const SIZES: { name: string; about: string }[] = [{ name: 'Small', about: 'More bites, mostly small fish' }, { name: 'Medium', about: 'A bit of everything' }, { name: 'Large', about: 'Few bites, but better and bigger fish' }];
/** What is tied to the end of the line. Plain hooks never run out; the others are counted and get lost when the line breaks. */
export type HookId = 'plain' | 'weedless' | 'circle';
export const HOOKS: { id: HookId; name: string; about: string }[] = [
  { id: 'plain', name: 'Plain', about: 'Hooks well, but catches on weeds, rocks and wood.' },
  { id: 'weedless', name: 'Weedless', about: 'Slides through cover. Now and then a fish does not get hooked.' },
  { id: 'circle', name: 'Circle', about: 'For bait. The fish hooks itself: no strike, just reel. Holds on when the line goes slack.' },
];
export const WIRE = { name: 'Wire leader', about: 'Teeth cannot cut it. Shy fish see it, so there are fewer bites.' };
export const CHUM = { name: 'Chum bucket', about: 'Old fish, chopped. For three hours far more fish come close, and big hunters first.' };

/** Bait you can collect yourself, and when. Worms live in any damp bank, and at night they come up by themselves; where everything is frozen, a steaming compost heap keeps them alive. Crickets sing at night, squid come to lights, crabs forage by day. */
export const GATHER: Record<string, Partial<Record<Time, string>>> = {
  pond: { dawn: 'worm corn', day: 'corn worm', dusk: 'cricket worm', night: 'worm cricket' }, creek: { dawn: 'minnow worm', day: 'minnow worm', dusk: 'cricket worm', night: 'worm cricket' }, lake: { dawn: 'minnow worm', day: 'minnow worm', dusk: 'cricket worm', night: 'worm cricket' },
  pier: { dawn: 'minnow', day: 'crab minnow', dusk: 'shrimp', night: 'squid shrimp' }, trout: { dawn: 'minnow worm', day: 'cricket worm', dusk: 'cricket worm', night: 'worm' },
  rainy: { dawn: 'worm minnow', day: 'worm minnow', dusk: 'worm', night: 'worm' }, north: { dawn: 'minnow worm', day: 'minnow worm', dusk: 'cricket worm', night: 'worm cricket' }, frozen: { dawn: 'minnow worm', day: 'minnow worm', dusk: 'worm', night: 'worm' },
  swamp: { dawn: 'minnow worm', day: 'minnow worm', dusk: 'cricket worm', night: 'worm cricket' }, river: { dawn: 'minnow worm', day: 'minnow worm', dusk: 'cricket worm', night: 'worm cricket' },
  flats: { dawn: 'shrimp', day: 'crab', dusk: 'crab', night: 'shrimp' }, jungle: { dawn: 'minnow worm', day: 'minnow worm', dusk: 'cricket worm', night: 'worm cricket' }, reef: { day: 'crab', dusk: 'crab', night: 'squid' }, far: { dawn: 'minnow worm', day: 'minnow worm', dusk: 'cricket worm', night: 'worm cricket' },
  kelp: { dawn: 'crab', day: 'crab', dusk: 'shrimp', night: 'squid' }, ice: { day: 'shrimp' }, blue: { dusk: 'squid', night: 'squid' }, deep: { night: 'squid' },
};
/** What the tackle shop sells: how many for how many coins. New bait and lures show up once the right rival is beaten. Checked with scripts/economy.ts. */
export const GOODS: { id: string; n: number; price: number }[] = [
  { id: 'worm', n: 10, price: 8 }, { id: 'cricket', n: 10, price: 8 }, { id: 'corn', n: 10, price: 6 }, { id: 'minnow', n: 10, price: 16 }, { id: 'shrimp', n: 10, price: 16 }, { id: 'squid', n: 10, price: 20 }, { id: 'cut', n: 10, price: 20 }, { id: 'crab', n: 10, price: 24 }, { id: 'chum', n: 1, price: 35 },
  { id: 'plastic', n: 8, price: 20 }, { id: 'fluke', n: 6, price: 22 }, { id: 'swim', n: 6, price: 28 },
  { id: 'spinner', n: 1, price: 25 }, { id: 'jig', n: 1, price: 35 }, { id: 'fly', n: 1, price: 35 }, { id: 'spoon', n: 1, price: 45 }, { id: 'ned', n: 1, price: 40 }, { id: 'jerk', n: 1, price: 50 }, { id: 'crank', n: 1, price: 60 }, { id: 'topwater', n: 1, price: 65 }, { id: 'glow', n: 1, price: 100 }, { id: 'skirt', n: 1, price: 140 }, { id: 'alabama', n: 1, price: 160 },
  { id: 'weedless', n: 5, price: 20 }, { id: 'circle', n: 5, price: 20 }, { id: 'wire', n: 4, price: 24 },
];
/** There is one rod, and it only gets better: nothing to choose, nothing to carry. Every step casts a little farther, for one more bite in a hundred casts, and brings fish within reach that the last one could not (`needs` in battle/fishing.ts). `len` and `col` are how it looks. Prices are checked with scripts/economy.ts. */
export const RODS: { name: string; about: string; price: number; len: number; col: string }[] = [
  { name: 'Old Rod', about: 'A hand-me-down. It reaches the common fish of every water.', price: 0, len: 28, col: '#c89858' },
  { name: 'Spinning Rod', about: 'Light and quick. Bass, carp and catfish come within reach.', price: 60, len: 31, col: '#e08c40' },
  { name: 'Casting Rod', about: 'Throws farther. Big trout, salmon, pike and red drum.', price: 160, len: 33, col: '#4c98d8' },
  { name: 'Heavy Rod', about: 'A strong back for flatheads, big gar, snook and sharks.', price: 360, len: 35, col: '#48a870' },
  { name: 'Boat Rod', about: 'Gets down deep. Cod, tarpon and big reef fish.', price: 650, len: 37, col: '#d85848' },
  { name: 'Big Game Rod', about: 'Nothing is too big. Marlin, tuna, halibut, giant sturgeon.', price: 1000, len: 39, col: '#e8c040' },
];
/** What the shop sells from the first day; a net comes for free. */
export const FIRST_TACKLE = ['worm', 'cricket', 'corn', 'spinner', 'plastic', 'net'];
/** What is in a new player's bag: enough for a morning. */
export const FIRST_BAG = { worm: 12, cricket: 0, corn: 0, spinner: 1, plastic: 0, weedless: 2, circle: 2, wire: 0 };
export const FIRST_COINS = 40;
export const TACKLE_BY: Record<string, Tackle> = Object.fromEntries(TACKLE.map((t) => [t.id, t]));
export const SPOT_BY: Record<string, Spot> = Object.fromEntries(SPOTS.map((s) => [s.id, s]));

/** How one kind of fish is caught. */
export interface Hook {
  /** fishing spots in the game, by id */
  at: string;
  /** of those, where it never grows really big */
  small?: string;
  /** the cover it keeps to, best first: open weeds rocks wood deep (data/places.ts) */
  cover: string;
  /** baits and lures it takes, best first */
  bait: string;
  /** teeth that cut through fishing line */
  teeth?: true;
  /** when it feeds; left out means any time */
  time?: string;
  /** where it lives in the real world */
  where: string;
  /** a true tip from real anglers or divers */
  tip: string;
  /** 1 common to 4 trophy; worked out from its strength if left out */
  rare?: 1 | 2 | 3 | 4;
}
