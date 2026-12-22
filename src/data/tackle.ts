// Fishing: the places, the baits and lures, and the times of day.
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
  /** their fish: the first one leads, the last one is the ace */
  team: string;
  /** new tackle for beating them */
  gift: string[];
}
/** In the order they open. */
export const SPOTS: Spot[] = [
  { id: 'pond', name: 'Farm Pond', about: 'Bluegill, bullheads and big plans', water: 'POND', lv: 5, rival: 'Farm Kid Joey', team: 'largemouth-bass black-crappie northern-pike', gift: ['spinner'] },
  { id: 'creek', name: 'Rocky Creek', about: 'Riffles, pools and hungry minnows', water: 'RIVER', lv: 8, rival: 'Creek Wader June', team: 'sea-lamprey american-eel smallmouth-bass', gift: ['minnow', 'plastic'] },
  { id: 'lake', name: 'Big Lake', about: 'Weed beds, docks and drop-offs', water: 'LAKE', lv: 12, rival: 'Bass Pro Randy', team: 'smallmouth-bass walleye largemouth-bass muskellunge', gift: ['crank', 'topwater'] },
  { id: 'pier', name: 'Town Pier', about: 'Pilings, sand and passing schools', water: 'COAST', lv: 16, rival: 'Pier Rat Dee', team: 'bluefish oyster-toadfish red-drum striped-bass', gift: ['shrimp', 'squid'] },
  { id: 'trout', name: 'Mountain Stream', about: 'Cold, clear and full of trout', water: 'RIVER', lv: 20, rival: 'Fly Tier Walt', team: 'rainbow-trout arctic-grayling brown-trout chinook-salmon', gift: ['fly'] },
  { id: 'river', name: 'Muddy River', about: 'Slow, deep and home to giants', water: 'RIVER', lv: 24, rival: 'Catfish Earl', team: 'channel-catfish alligator-gar blue-catfish flathead-catfish', gift: ['cut'] },
  { id: 'flats', name: 'Mangrove Flats', about: 'Knee-deep water, very fast fish', water: 'COAST', lv: 28, rival: 'Skiff Guide Marisol', team: 'bonefish permit common-snook tarpon', gift: ['crab', 'jig'] },
  { id: 'jungle', name: 'Jungle River', about: 'Central and South America', water: 'RIVER', lv: 32, rival: 'River Guide Tomas', team: 'red-bellied-piranha peacock-bass electric-eel redtail-catfish arapaima', gift: ['dive'] },
  { id: 'reef', name: 'Coral Reef', about: 'Bright colours, sharp spines', water: 'REEF', lv: 36, rival: 'Dr. Reef', team: 'red-lionfish porcupinefish green-moray giant-trevally goliath-grouper', gift: [] },
  { id: 'far', name: 'Far Rivers', about: 'Fresh water of Africa and Asia', water: 'RIVER', lv: 40, rival: 'Snakehead Sam', team: 'giant-snakehead goliath-tigerfish barramundi wels-catfish nile-perch', gift: [] },
  { id: 'kelp', name: 'Cold Coast', about: 'Kelp, rocks and rough weather', water: 'COAST', lv: 44, rival: 'Captain Gil', team: 'atlantic-wolffish goosefish atlantic-cod lingcod pacific-halibut', gift: ['glow'] },
  { id: 'ice', name: 'Polar Ice', about: 'Both ends of the Earth', water: 'POLAR', lv: 48, rival: 'Ice Fisher Nils', team: 'burbot lake-trout blackfin-icefish atlantic-cod patagonian-toothfish greenland-shark', gift: [] },
  { id: 'blue', name: 'Blue Water', about: 'Miles from land, nothing small', water: 'OCEAN', lv: 53, rival: 'Skipper Wade', team: 'mahi-mahi wahoo sailfish yellowfin-tuna bluefin-tuna blue-marlin', gift: ['skirt'] },
  { id: 'deep', name: 'The Deep', about: 'No light, no bottom, no manners', water: 'DEEP', lv: 58, rival: 'Old Salt Pete', team: 'humpback-anglerfish goblin-shark swordfish great-hammerhead oarfish great-white', gift: [] },
];

export interface Tackle { id: string; name: string; kind: 'BAIT' | 'LURE' | 'GEAR'; col: string; about: string }
export const TACKLE: Tackle[] = [
  { id: 'worm', name: 'Nightcrawler', kind: 'BAIT', col: '#c87868', about: 'Nearly everything in fresh water eats worms.' },
  { id: 'cricket', name: 'Cricket', kind: 'BAIT', col: '#8c6c3c', about: 'For small mouths that watch the surface.' },
  { id: 'corn', name: 'Corn & Dough', kind: 'BAIT', col: '#e8c040', about: 'Carp, tilapia and other plant eaters.' },
  { id: 'minnow', name: 'Live Minnow', kind: 'BAIT', col: '#a8bccc', about: 'Fish that eat fish cannot leave it alone.' },
  { id: 'shrimp', name: 'Shrimp', kind: 'BAIT', col: '#f0a890', about: 'The worm of salt water.' },
  { id: 'squid', name: 'Squid Strip', kind: 'BAIT', col: '#e0c8d8', about: 'Tough and smelly. Stays on the hook deep down.' },
  { id: 'cut', name: 'Cut Bait', kind: 'BAIT', col: '#b85060', about: 'Chunks of oily fish for noses in the dark.' },
  { id: 'crab', name: 'Crab', kind: 'BAIT', col: '#d8783c', about: 'For jaws that crush shells.' },
  { id: 'spinner', name: 'Spinner', kind: 'LURE', col: '#d8dce4', about: 'A flashing blade that thumps in the water.' },
  { id: 'crank', name: 'Crankbait', kind: 'LURE', col: '#e85038', about: 'Dives and wobbles like a scared baitfish.' },
  { id: 'plastic', name: 'Plastic Worm', kind: 'LURE', col: '#7848a0', about: 'Slow and wiggly. A bass classic.' },
  { id: 'topwater', name: 'Topwater Frog', kind: 'LURE', col: '#58a838', about: 'Splashes on top. Watch for the explosion.' },
  { id: 'fly', name: 'Fly', kind: 'LURE', col: '#c89850', about: 'Feathers tied to look like an insect.' },
  { id: 'jig', name: 'Jig', kind: 'LURE', col: '#f0f0f0', about: 'A weighted hook that hops along the bottom.' },
  { id: 'skirt', name: 'Trolling Skirt', kind: 'LURE', col: '#e850a8', about: 'Pulled fast behind a boat, far offshore.' },
  { id: 'glow', name: 'Glow Jig', kind: 'LURE', col: '#70f0c8', about: 'The only light where the sun never reaches.' },
  { id: 'net', name: 'Dip Net', kind: 'GEAR', col: '#5890c0', about: 'For fish too small for any hook.' },
  { id: 'dive', name: 'Dive Mask', kind: 'GEAR', col: '#3868a8', about: 'No hook. Swim beside rare giants and win their trust.' },
];
/** What everyone starts with. */
export const FIRST_TACKLE = ['worm', 'cricket', 'corn', 'net'];
export const TACKLE_BY: Record<string, Tackle> = Object.fromEntries(TACKLE.map((t) => [t.id, t]));
export const SPOT_BY: Record<string, Spot> = Object.fromEntries(SPOTS.map((s) => [s.id, s]));

/** How one kind of fish is caught. */
export interface Hook {
  /** fishing spots in the game, by id */
  at: string;
  /** baits and lures it takes, best first */
  bait: string;
  /** when it feeds; left out means any time */
  time?: string;
  /** where it lives in the real world */
  where: string;
  /** a true tip from real anglers or divers */
  tip: string;
  /** 1 common to 4 trophy; worked out from its strength if left out */
  rare?: 1 | 2 | 3 | 4;
}
