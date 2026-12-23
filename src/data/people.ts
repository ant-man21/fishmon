// The people you meet at the water and in the quick battles. Everybody battles in
// a style of their own (styles.ts), and some of them only care for one kind of
// fish. They turn up where enough fish live that suit them.
import type { Species } from './species.ts';

/** A kind of fish somebody loves. `fits` says which ones count. */
export interface Theme { name: string; fits: (s: Species) => boolean }
const ids = (name: string, re: RegExp): Theme => ({ name, fits: (s) => re.test(s.id) });
export const THEMES: Record<string, Theme> = {
  sunfish: ids('SUNFISH AND BASS', /(largemouth|smallmouth|rock)-bass|bluegill|pumpkinseed|crappie|warmouth|(green|longear)-sunfish/),
  catfish: ids('CATFISH', /catfish|bullhead|stonecat|piraiba|sorubim/),
  trout: ids('TROUT AND SALMON', /(brook|rainbow|brown|cutthroat|golden|lake)-trout|salmon|char$|grayling|whitefish|taimen|sheefish/),
  toothy: ids('BIG TEETH', /pike|pickerel|muskellunge|gar$|barracuda|tigerfish|piranha|payara|bowfin|snakehead|walleye|trahira/),
  carp: ids('CARP AND MINNOWS', /carp|koi|goldfish|shiner|chub|buffalo|mahseer|sucker/),
  shark: ids('SHARKS', /shark|hammerhead|bonnethead|great-white|mako|thresher|whitetip|wobbegong/),
  ray: ids('RAYS', /ray$|stingray|manta|torpedo|sawfish/),
  eel: ids('LONG AND SLIPPERY', /eel$|eel-|lamprey|hagfish|moray|eel|lungfish|bichir/),
  flat: ids('BOTTOM FISH', /flounder|halibut|goosefish|toadfish|stargazer|searobin|sculpin|rockcod|stingray|croaker/),
  cod: ids('COD AND COUSINS', /cod$|pollock|burbot|toothfish|icefish/),
  tuna: ids('TUNA AND BILLFISH', /tuna|marlin|sailfish|swordfish|wahoo|mackerel|mahi/),
  relic: { name: 'LIVING FOSSILS', fits: (s) => s.types.includes('ANCIENT') },
  armor: { name: 'ARMOUR', fits: (s) => s.types.includes('ARMOR') },
  glow: { name: 'LIGHTS IN THE DARK', fits: (s) => s.types.includes('LUMEN') || s.types.includes('ABYSS') },
};

/** `look` is their outfit (gfx/walker.ts). They say one thing before and one after losing. `at`: only at these waters. */
export interface Person { name: string; look: number; style: string; theme?: string; at?: string[]; hi: string; lost: string }

export const FRESH: Person[] = [
  { name: 'Bobber Kid Mia', look: 1, style: 'bruiser', theme: 'sunfish', hi: 'My float went under five times today! Want to see why?', lost: 'Aw! I am still the queen of bluegill.' },
  { name: 'Grandpa Stan', look: 2, style: 'reader', hi: 'I have fished here since before you were born. Sit down, let us battle.', lost: 'Ha! You remind me of me.' },
  { name: 'Kayaker Nia', look: 3, style: 'racer', hi: 'I paddled an hour for these fish. They are fast!', lost: 'Time to paddle home, then.' },
  { name: 'Early Bird Ken', look: 4, style: 'ambusher', hi: 'You are late. The best fish bite before breakfast.', lost: 'I need a nap.' },
  { name: 'Biologist Ana', look: 5, style: 'collector', hi: 'I count the fish here. These ones counted themselves in.', lost: 'Interesting! I will write that down.' },
  { name: 'Bait Digger Lou', look: 2, style: 'mud', hi: 'Mud up to my elbows and a bucket full of trouble. Battle?', lost: 'Back to digging.' },
  { name: 'Camper Theo', look: 1, style: 'bruiser', hi: 'These were going to be dinner, but I like them too much.', lost: 'Beans again tonight.' },
  { name: 'Mushroom Hunter Pim', look: 5, style: 'poisoner', hi: 'I know what is poisonous and what is not. These are.', lost: 'The mushrooms were quieter.' },
  { name: 'Canoe Guide Ada', look: 3, style: 'rain', hi: 'Bring a coat. My fish like it wet from above, too.', lost: 'You read the water well.' },
  { name: 'Retired Rolf', look: 4, style: 'wall', hi: 'Forty years at a desk. I have learned to wait.', lost: 'Still better than the office.' },
  { name: 'Shoal Keeper Fay', look: 6, style: 'schooler', hi: 'Mine never fight alone. Watch them turn!', lost: 'They came apart. That never happens!' },
  { name: 'Twins Kit and Kat', look: 1, style: 'schooler', hi: 'We do everything together. So do they!', lost: 'It was your idea! No, it was yours!' },
  { name: 'Whisker Will', look: 7, style: 'mud', theme: 'catfish', hi: 'If it has no whiskers, I throw it back.', lost: 'My whiskers are drooping.' },
  { name: 'Trout Bum Wyatt', look: 8, style: 'rain', theme: 'trout', hi: 'I live in my van and fish for trout. That is all I do.', lost: 'Tomorrow is another hatch.' },
  { name: 'Pike Hunter Olga', look: 4, style: 'ambusher', theme: 'toothy', hi: 'Count your fingers. My fish have a lot of teeth.', lost: 'You still have all ten? Well done.' },
  { name: 'Snag Puller Moe', look: 7, style: 'trapper', hi: 'I pull old lines out of this water. Some of them pull back.', lost: 'All right, I let go!' },
  { name: 'Show Angler Vic', look: 9, style: 'showoff', hi: 'Take a photo! No, wait for the pose. Now!', lost: 'Please delete that photo.' },
  { name: 'Night Owl Bea', look: 5, style: 'trickster', hi: 'Everything looks different in the dark. Even you.', lost: 'I should have stayed in bed.' },
  { name: 'Relic Hunter Otto', look: 2, style: 'wall', theme: 'relic', hi: 'These swam with the dinosaurs. They are in no hurry.', lost: 'They have seen worse.' },
  { name: 'Carp Queen Ines', look: 9, style: 'wall', theme: 'carp', hi: 'People laugh about carp. Once.', lost: 'They will grow. They always do.' },
  { name: 'Electrician Raj', look: 8, style: 'stunner', hi: 'Do not touch the water. I mean it.', lost: 'A short circuit. Of course.' },
  { name: 'Mill Owner Greta', look: 6, style: 'spiker', hi: 'Watch your step. The floor of my mill pond has spikes.', lost: 'You looked where you stepped. Clever.' },
];
export const SALT: Person[] = [
  { name: 'Deckhand Kai', look: 3, style: 'bruiser', hi: 'The captain is asleep. Quick, let us battle!', lost: 'Do not tell the captain.' },
  { name: 'Shell Picker Iris', look: 1, style: 'spiker', hi: 'I came for shells and found urchins. I kept both.', lost: 'You may keep a shell.' },
  { name: 'Night Fisher Ray', look: 4, style: 'trickster', hi: 'I fish when the lights go out. So does my team.', lost: 'I will be back after dark.' },
  { name: 'Snorkeler Bo', look: 5, style: 'collector', hi: 'I met these below. They wanted to see the top.', lost: 'Down we go again.' },
  { name: 'Crab Potter Gus', look: 2, style: 'trapper', hi: 'Easy to swim in, hard to swim out. That is how my pots work.', lost: 'Well, crab soup is good too.' },
  { name: 'Ferry Cook Jo', look: 1, style: 'wall', hi: 'I throw them scraps from the galley. They got sturdy!', lost: 'Soup is burning. Got to go!' },
  { name: 'Lighthouse Keeper Wen', look: 4, style: 'reader', hi: 'I watch the sea all night. I can watch you, too.', lost: 'Come by again. Please.' },
  { name: 'Net Mender Sal', look: 2, style: 'schooler', hi: 'Every hole in my net was made by these. All at once.', lost: 'One more hole to mend.' },
  { name: 'Marine Student Noor', look: 5, style: 'poisoner', hi: 'My exam is on venom. Help me practise!', lost: 'I will study harder.' },
  { name: 'Surfer Dune', look: 3, style: 'rain', hi: 'No waves today. My team will bring some.', lost: 'It is all good.' },
  { name: 'Sardine Packer Lupe', look: 6, style: 'schooler', hi: 'I know how many fit in a tin. I know how they fight, too.', lost: 'Back in the tin, everyone.' },
  { name: 'Shark Diver Zoe', look: 8, style: 'bruiser', theme: 'shark', hi: 'They are misunderstood. Except this one. This one bites.', lost: 'They only wanted a hug.' },
  { name: 'Ray Friend Tao', look: 9, style: 'poisoner', theme: 'ray', hi: 'Shuffle your feet when you wade. You may step on my team.', lost: 'They glide off, just like that.' },
  { name: 'Eel Catcher Vera', look: 7, style: 'wall', theme: 'eel', hi: 'Every hit slides right off them. Go on, try.', lost: 'Slipped right through my hands.' },
  { name: 'Flatfish Fran', look: 6, style: 'mud', theme: 'flat', hi: 'You are standing on my best one.', lost: 'Flat out beaten.' },
  { name: 'Speedboat Max', look: 9, style: 'racer', hi: 'Blink and you miss it. You blinked!', lost: 'Out of fuel.' },
  { name: 'Show Diver Lola', look: 8, style: 'showoff', hi: 'And now, for my next trick, watch them grow!', lost: 'No encore tonight.' },
  { name: 'Shock Diver Watt', look: 7, style: 'stunner', hi: 'My hair always looks like this. Guess why.', lost: 'I need to recharge.' },
  { name: 'Early Boat Nell', look: 4, style: 'ambusher', hi: 'Sit still long enough and everything swims past you.', lost: 'I should have waited longer.' },
  { name: 'Tuna Buyer Hugo', look: 3, style: 'heat', theme: 'tuna', hi: 'Warm blood, cold cash. These are the fast ones.', lost: 'I paid too much for them.' },
  { name: 'Ice Hole Inga', look: 6, style: 'hail', at: ['frozen', 'ice'], hi: 'You call this cold? Wait for my hail.', lost: 'I need my gloves back.' },
  { name: 'Cod Trawler Lars', look: 7, style: 'wall', theme: 'cod', at: ['ice', 'kelp'], hi: 'Cod built whole towns. They are sturdy fish.', lost: 'The sea takes, the sea gives.' },
  { name: 'Sub Pilot Eno', look: 8, style: 'ambusher', theme: 'glow', at: ['deep'], hi: 'Turn off your lamp. They will find you.', lost: 'Back to the surface, slowly.' },
];
export const PEOPLE: Person[] = [...FRESH, ...SALT];
