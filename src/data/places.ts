// The different places to cast at each water. Cover decides which fish hang
// around, and what your hook runs into.
export type Cover = 'open' | 'weeds' | 'rocks' | 'wood' | 'deep';
export interface Place {
  id: string;
  name: string;
  about: string;
  cover: Cover;
  /** its picture: a recipe in gfx/looks.ts or gfx/places.ts */
  look: string;
  /** only these live here; left out it is up to the cover each fish likes */
  who?: string;
}
/** `foul` is the chance per cast that an open hook catches on something, `guarded` the same for a weedless one. A lure
 *  in the weeds depends on the hand that works it (battle/foul.ts): kept moving it picks up about half as many, left to sink far more. */
export const COVER: Record<Cover, { name: string; col: string; foul: number; guarded: number; how: '' | 'gunk' | 'snag' }> = {
  open: { name: 'OPEN', col: '#4890c8', foul: 0, guarded: 0, how: '' },
  weeds: { name: 'WEEDS', col: '#4c9c48', foul: 0.3, guarded: 0.05, how: 'gunk' },
  rocks: { name: 'ROCKS', col: '#8c8494', foul: 0.3, guarded: 0.12, how: 'snag' },
  wood: { name: 'TIMBER', col: '#a87844', foul: 0.38, guarded: 0.08, how: 'snag' },
  deep: { name: 'DEEP', col: '#3c5cac', foul: 0, guarded: 0, how: '' },
};
/** By spot. The first one is where you start. */
export const PLACES: Record<string, Place[]> = {
  pond: [
    { id: 'dock', name: 'The Dock', about: 'Open water off the planks', cover: 'open', look: 'pond' },
    { id: 'pads', name: 'Lily Pads', about: 'Bass and pickerel lie in the shade of the leaves', cover: 'weeds', look: 'pond-pads' },
    { id: 'dam', name: 'Stone Dam', about: 'Sunfish and catfish live between the stones', cover: 'rocks', look: 'pond-dam' },
  ],
  creek: [
    { id: 'bridge', name: 'Bridge Pool', about: 'A slow pool under the footbridge', cover: 'open', look: 'creek' },
    { id: 'riffle', name: 'The Riffle', about: 'Fast water over stones, full of small bottom fish', cover: 'rocks', look: 'creek-riffle' },
    { id: 'roots', name: 'Undercut Bank', about: 'Roots, shade and shy fish', cover: 'wood', look: 'creek-roots' },
  ],
  lake: [
    { id: 'cabin', name: 'Cabin Dock', about: 'Open water with schools passing by', cover: 'open', look: 'lake' },
    { id: 'beds', name: 'Weed Bed', about: 'A green jungle where the biggest bass wait', cover: 'weeds', look: 'lake-beds' },
    { id: 'point', name: 'Rock Point', about: 'Catfish and drum feel their way along the stones', cover: 'rocks', look: 'lake-point' },
    { id: 'timber', name: 'Old Forest', about: 'Drowned trees. Crappie heaven', cover: 'wood', look: 'lake-timber' },
  ],
  pier: [
    { id: 'end', name: 'Pier End', about: 'Sand below, schools passing by', cover: 'open', look: 'pier' },
    { id: 'posts', name: 'The Pilings', about: 'Posts covered in shells, and fish that eat them', cover: 'wood', look: 'pier-posts' },
    { id: 'jetty', name: 'Breakwater', about: 'Big stones and white water', cover: 'rocks', look: 'pier-jetty' },
  ],
  trout: [
    { id: 'falls', name: 'Falls Pool', about: 'Salmon rest here on their way up', cover: 'open', look: 'trout' },
    { id: 'run', name: 'Red Canyon', about: 'Trout country: red cliffs, fast water, big boulders', cover: 'rocks', look: 'trout-run', who: 'rainbow-trout brown-trout cutthroat-trout brook-trout mottled-sculpin mountain-whitefish' },
    { id: 'meadow', name: 'Beaver Meadow', about: 'Slow water with beds of green weed', cover: 'weeds', look: 'trout-meadow' },
  ],
  rainy: [
    { id: 'bend', name: 'Fern Bend', about: 'A long green run where salmon roll in the rain', cover: 'open', look: 'rainy' },
    { id: 'logs', name: 'Mossy Logs', about: 'Giants of the forest fell in. Coho hide there', cover: 'wood', look: 'rainy-logs', who: 'coho-salmon cutthroat-trout threespine-stickleback mottled-sculpin rainbow-trout white-sturgeon bull-trout dolly-varden chum-salmon' },
    { id: 'mouth', name: 'River Mouth', about: 'Grey sea, black rocks, fish fresh from the ocean', cover: 'rocks', look: 'rainy-mouth', who: 'chinook-salmon coho-salmon american-shad striped-bass white-sturgeon threespine-stickleback cutthroat-trout pink-salmon chum-salmon eulachon northern-pikeminnow' },
  ],
  north: [
    { id: 'landing', name: 'Canoe Landing', about: 'Clear, cold and deep right off the bank', cover: 'open', look: 'north' },
    { id: 'cabbage', name: 'Cabbage Bay', about: 'Broad leaves, and pike hanging between them', cover: 'weeds', look: 'north-bay' },
    { id: 'granite', name: 'Granite Point', about: 'Bare rock falls into the dark. Walleye, lake trout', cover: 'rocks', look: 'north-point' },
  ],
  frozen: [
    { id: 'huts', name: 'Hut Village', about: 'Smoke, cocoa and perch under the ice', cover: 'open', look: 'frozen', who: 'yellow-perch walleye rainbow-smelt lake-whitefish brook-trout arctic-char cisco sauger alaska-blackfish' },
    { id: 'reeds', name: 'Frozen Reeds', about: 'Green weed under the ice, and pike in it', cover: 'weeds', look: 'frozen-reeds', who: 'northern-pike yellow-perch brook-trout rainbow-smelt fourhorn-sculpin arctic-grayling alaska-blackfish' },
    { id: 'hole', name: 'The Deep Hole', about: 'Forty metres straight down. Lake trout and burbot', cover: 'deep', look: 'frozen-deep', who: 'lake-trout burbot lake-whitefish sheefish arctic-char walleye rainbow-smelt fourhorn-sculpin cisco sauger' },
  ],
  river: [
    { id: 'rail', name: 'Railway Bend', about: 'The deep main channel', cover: 'open', look: 'river' },
    { id: 'jam', name: 'Log Jam', about: 'Flatheads never leave it', cover: 'wood', look: 'river-jam' },
    { id: 'dam', name: 'Wing Dam', about: 'A wall of stones under water. Fish rest behind it', cover: 'rocks', look: 'river-dam' },
  ],
  swamp: [
    { id: 'slough', name: 'Cypress Slough', about: 'Still, green and full of gar', cover: 'weeds', look: 'river-slough' },
    { id: 'bayou', name: 'Bayou Bend', about: 'Slow brown water under hanging moss', cover: 'open', look: 'swamp-bayou' },
    { id: 'knees', name: 'Drowned Trees', about: 'Cypress in the water, flatheads between the roots', cover: 'wood', look: 'swamp-knees' },
  ],
  flats: [
    { id: 'beach', name: 'Sunny Beach', about: 'Hot sand, and fast fish in the waves', cover: 'open', look: 'flats-beach', who: 'florida-pompano permit crevalle-jack common-snook striped-mullet southern-stingray bonnethead cownose-ray roosterfish black-drum red-drum tarpon northern-stargazer pinfish' },
    { id: 'sand', name: 'Open Flat', about: 'Bare sand and nervous fish', cover: 'open', look: 'flats' },
    { id: 'roots', name: 'Mangroves', about: 'Snook wait under the roots', cover: 'wood', look: 'flats-roots' },
    { id: 'grass', name: 'Grass Bed', about: 'Turtle grass, trout and seahorses', cover: 'weeds', look: 'flats-grass' },
  ],
  jungle: [
    { id: 'main', name: 'Main River', about: 'Wide, brown and full of catfish', cover: 'open', look: 'jungle' },
    { id: 'forest', name: 'Flooded Forest', about: 'Fish swim between the trees and eat fallen fruit', cover: 'wood', look: 'jungle-forest' },
    { id: 'rapids', name: 'Black Rapids', about: 'White water, dark rock, long teeth', cover: 'rocks', look: 'jungle-rapids' },
  ],
  reef: [
    { id: 'lagoon', name: 'Lagoon', about: 'White sand behind the reef', cover: 'open', look: 'reef-lagoon' },
    { id: 'garden', name: 'Coral Garden', about: 'The busiest street in the sea', cover: 'rocks', look: 'reef' },
    { id: 'wall', name: 'The Drop-off', about: 'Where the reef ends and the big ones cruise', cover: 'deep', look: 'reef-wall' },
  ],
  far: [
    { id: 'africa', name: 'Savanna', about: 'Rivers and lakes of Africa', cover: 'open', look: 'far', who: 'nile-tilapia nile-perch goliath-tigerfish west-african-lungfish atlantic-mudskipper upside-down-catfish turquoise-killifish frontosa magadi-tilapia mbu-puffer senegal-bichir elephantnose-fish electric-catfish' },
    { id: 'asia', name: 'Lotus Bend', about: 'Warm, green rivers of Asia', cover: 'weeds', look: 'far-asia', who: 'goldfish koi betta zebra-danio walking-catfish giant-snakehead clown-loach silver-carp green-spotted-puffer asian-arowana mekong-giant-catfish giant-river-ray banded-archerfish' },
    { id: 'gorge', name: 'Snow Gorge', about: 'Cold rivers from the Danube to Mongolia', cover: 'rocks', look: 'far-gorge', who: 'golden-mahseer taimen wels-catfish beluga-sturgeon common-carp northern-pike threespine-stickleback burbot arctic-grayling' },
    { id: 'billabong', name: 'Billabong', about: 'Red earth, white trees: Australia', cover: 'wood', look: 'far-billabong', who: 'murray-cod australian-lungfish barramundi banded-archerfish goldfish' },
  ],
  kelp: [
    { id: 'bay', name: 'Sandy Bay', about: 'Flat fish on a flat floor', cover: 'open', look: 'kelp-bay' },
    { id: 'forest', name: 'Kelp Forest', about: 'Trees of the sea, taller than a house', cover: 'weeds', look: 'kelp-forest' },
    { id: 'cliff', name: 'Cliff Cove', about: 'Caves, cracks and strong jaws', cover: 'rocks', look: 'kelp' },
  ],
  ice: [
    { id: 'edge', name: 'Ice Edge', about: 'The Arctic Ocean', cover: 'open', look: 'ice', who: 'polar-cod greenland-shark atlantic-cod fourhorn-sculpin arctic-char alaska-pollock rainbow-smelt sheefish saffron-cod capelin greenland-halibut' },
    { id: 'glacier', name: 'Glacier Bay', about: 'A wall of blue ice, and char below it', cover: 'deep', look: 'ice-glacier', who: 'arctic-char sheefish fourhorn-sculpin polar-cod rainbow-smelt alaska-pollock greenland-shark saffron-cod greenland-halibut' },
    { id: 'shore', name: 'Penguin Shore', about: 'The far south. Few fish, but strange ones', cover: 'rocks', look: 'ice-shore', who: 'blackfin-icefish emerald-rockcod patagonian-toothfish antarctic-toothfish antarctic-silverfish naked-dragonfish' },
  ],
  blue: [
    { id: 'sea', name: 'Open Sea', about: 'Nothing but water and speed', cover: 'open', look: 'blue' },
    { id: 'line', name: 'Weed Line', about: 'Floating weed with a whole world under it', cover: 'weeds', look: 'blue-line' },
    { id: 'mount', name: 'Seamount', about: 'A mountain that never reaches the light', cover: 'deep', look: 'blue-mount' },
  ],
  deep: [
    { id: 'mid', name: 'Midwater', about: 'No floor, no roof, small lights with teeth', cover: 'open', look: 'deep-mid' },
    { id: 'vents', name: 'Hot Vents', about: 'Smoke, tube worms and seamount rock', cover: 'rocks', look: 'deep' },
    { id: 'fall', name: 'Whale Fall', about: 'One whale feeds the sea floor for years', cover: 'deep', look: 'deep-fall' },
  ],
};
/** A place by its id, or the first one at this water. */
export const placeOf = (spot: string, id?: string): Place => PLACES[spot].find((p) => p.id === id) ?? PLACES[spot][0];
