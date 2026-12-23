// Every move. Moves are fantasy, but each starts from something fish really do:
// the last field says what. Effect text is written from the data (describe()),
// so it can never disagree with what the move does.

import type { Type } from './types.ts';

export type Stat = 'atk' | 'def' | 'spa' | 'spd' | 'spe' | 'acc' | 'eva';
export type Status = 'brn' | 'frz' | 'par' | 'psn' | 'tox' | 'slp';
export type Weather = 'rain' | 'sun' | 'silt' | 'hail';
export type Boosts = Partial<Record<Stat, number>>;

export interface Move {
  id: string;
  name: string;
  type: Type | null;
  /** P physical, S special, - status */
  cat: 'P' | 'S' | '-';
  pow: number;
  /** 0 never misses */
  acc: number;
  pp: number;
  pri?: number;
  /** high critical-hit rate */
  crit?: boolean;
  hits?: [number, number];
  /** heals the user by this share of the damage */
  drain?: number;
  recoil?: number;
  flinch?: number;
  /** a chance of a side effect on the target */
  sec?: { ch: number; st?: Status; foe?: Boosts; self?: Boosts; conf?: boolean };
  /** stat changes to the user after it lands (or the whole point of a status move) */
  self?: Boosts;
  foe?: Boosts;
  st?: Status;
  conf?: boolean;
  heal?: number;
  weather?: Weather;
  hazard?: 'urchin' | 'toxin';
  screen?: 'P' | 'S';
  guard?: boolean;
  /** a two-turn move: out of reach under the mud, up in the air, or in the dark */
  charge?: 'under' | 'up' | 'dark';
  trap?: boolean;
  phaze?: boolean;
  pivot?: boolean;
  seed?: boolean;
  rest?: boolean;
  cure?: boolean;
  /** only works if the target is about to attack */
  ambush?: boolean;
  /** double power if the target has a status problem */
  hex?: boolean;
  /** returns double the physical damage taken this turn */
  counter?: boolean;
  /** shakes off traps, tangles and hazards */
  shake?: boolean;
  /** wipes every stat change on both sides; an attack does so after it lands */
  clear?: boolean;
  /** the user swaps out and hands its stat changes to the next fish */
  pass?: boolean;
  /** for a few turns the target can only attack */
  goad?: boolean;
  /** extra power for every stage the target's stats are raised */
  punish?: number;
  /** double power if the target used the same move twice in a row */
  again?: boolean;
  /** double power if the target is faster */
  slow?: boolean;
  /** double power if the target has half its HP or less */
  finish?: boolean;
  /** extra power for every healthy teammate waiting */
  mates?: number;
  /** extra power for every healthy Shoalmate on the team, the user too */
  crew?: number;
  /** physical moves touch the target unless this is set */
  ranged?: boolean;
  /** what it is based on */
  real: string;
}

type Opt = Omit<Partial<Move>, 'id' | 'name' | 'type' | 'cat' | 'pow' | 'acc' | 'pp' | 'real'>;
export const MOVES: Record<string, Move> = {};
export const idOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
function group(type: Type | null, list: [string, 'P' | 'S' | '-', number, number, number, string, Opt?][]): void {
  for (const [name, cat, pow, acc, pp, real, o] of list) MOVES[idOf(name)] = { id: idOf(name), name, type, cat, pow, acc, pp, real, ...o };
}

group('TIDE', [
  ['Tide Slap', 'P', 45, 100, 30, 'A flat tail pushes a wall of water.'],
  ['Jet Spit', 'S', 40, 100, 25, 'Archerfish shoot down insects with a jet of water.', { pri: 1 }],
  ['Riptide', 'S', 60, 100, 20, 'Fast water drags at everything in it.', { sec: { ch: 30, foe: { spe: -1 } } }],
  ['Undertow', 'P', 40, 95, 15, 'Pulled down and held there.', { trap: true }],
  ['Wave Ram', 'P', 80, 100, 15, 'Trout ride the push of a wave to save energy.', { flinch: 20 }],
  ['Upstream Surge', 'P', 90, 95, 10, 'Salmon climb whole rivers and leap waterfalls to spawn.', { sec: { ch: 30, self: { spe: 1 } } }],
  ['Rogue Wave', 'S', 90, 100, 15, 'One wave twice as tall as the rest.'],
  ['Tidal Cannon', 'S', 110, 80, 5, 'All the pressure of the tide through one small gap.'],
  ['Downpour', '-', 0, 0, 5, 'Rain on the surface wakes the whole river.', { weather: 'rain' }],
  ['Slack Tide', '-', 0, 0, 10, 'When the tide turns, the water stands still for a moment.', { clear: true }],
  ['Bubble Nest', '-', 0, 0, 10, 'Bettas blow a raft of bubbles to shelter their young.', { heal: 0.5 }],
]);
group('KELP', [
  ['Weed Whip', 'P', 45, 100, 25, 'A stem of milfoil snaps back like a whip.'],
  ['Frond Flurry', 'P', 25, 95, 20, 'Kelp fronds thrash in a swell.', { hits: [2, 5] }],
  ['Root Drain', 'S', 75, 100, 10, 'Seagrass roots pull what they need from the sand.', { drain: 0.5 }],
  ['Weedbed Ambush', 'P', 75, 100, 8, 'Bass and pike hang still in the weeds until something moves.', { pri: 1, ambush: true }],
  ['Kelp Cutter', 'P', 85, 100, 15, 'A frond edge at full speed.', { crit: true }],
  ['Green Water', 'S', 80, 100, 15, 'Algae turns a pond to soup.', { sec: { ch: 20, foe: { spd: -1 } } }],
  ['Bloom Burst', 'S', 120, 95, 5, 'An algae bloom goes off all at once.', { self: { spa: -2 } }],
  ['Tangle', '-', 0, 90, 10, 'Weeds wrap the target and feed off it.', { seed: true }],
  ['Spore Cloud', '-', 0, 75, 10, 'A drifting cloud of kelp spores.', { st: 'slp' }],
  ['Sun Soak', '-', 0, 0, 10, 'Weed beds turn sunlight into food.', { heal: 0.5 }],
  ['Kelp Curtain', '-', 0, 0, 20, 'A kelp forest scatters light and sound.', { screen: 'S' }],
]);
group('VENT', [
  ['Ember Spit', 'S', 45, 100, 25, 'A pinch of vent grit, still glowing.', { sec: { ch: 10, st: 'brn' } }],
  ['Throat Flare', 'S', 65, 100, 20, 'Firemouth cichlids puff out a blazing red throat to scare rivals.', { sec: { ch: 30, foe: { atk: -1 } } }],
  ['Scald Tackle', 'P', 75, 100, 15, 'A body slam at boiling point.', { sec: { ch: 10, st: 'brn' } }],
  ['Black Smoker', 'S', 90, 100, 15, 'Deep-sea chimneys pour out water hot enough to melt lead.', { sec: { ch: 10, st: 'brn' } }],
  ['Vent Eruption', 'S', 115, 80, 5, 'The sea floor opens.', { sec: { ch: 20, st: 'brn' } }],
  ['Hot-Blood Rush', 'P', 120, 100, 8, 'Tuna run hotter than the sea, and faster for it.', { recoil: 0.33 }],
  ['Sear', '-', 0, 85, 15, 'A brush with vent water.', { st: 'brn' }],
  ['Heat Current', '-', 0, 0, 5, 'Warm water wells up and the light comes through.', { weather: 'sun' }],
]);
group('VOLT', [
  ['Static Nip', 'P', 45, 100, 25, 'A nip with a charge behind it.', { sec: { ch: 10, st: 'par' } }],
  ['Taser Tail', 'P', 75, 100, 15, 'Most of an electric eel is battery.', { sec: { ch: 20, st: 'par' } }],
  ['Shock Pulse', 'S', 85, 100, 15, 'Rapid pulses make prey twitch and give itself away.', { sec: { ch: 10, st: 'par' } }],
  ['860-Volt Jolt', 'S', 115, 75, 8, 'The strongest shock measured from an animal: 860 volts.', { sec: { ch: 30, st: 'par' } }],
  ['Volt Slip', 'S', 65, 100, 20, 'Shock and slide away.', { pivot: true }],
  ['Electrosense', '-', 0, 0, 20, 'Knifefish feel the world through their own electric field.', { self: { spa: 1, spe: 1 } }],
  ['Numbing Field', '-', 0, 90, 20, 'Torpedo rays stun prey before they eat it.', { st: 'par' }],
]);
group('FROST', [
  ['Cold Snap', 'P', 40, 100, 25, 'A lunge out of the ice hole.', { pri: 1 }],
  ['Numbing Cold', 'S', 55, 95, 15, 'Two degrees below freezing slows anything down.', { sec: { ch: 100, foe: { spe: -1 } } }],
  ['Ice Fin', 'P', 80, 100, 15, 'A fin rimmed with frost.', { sec: { ch: 10, st: 'frz' } }],
  ['Brinicle', 'S', 90, 100, 10, 'An icicle of brine that grows down through the sea and freezes what it touches.', { sec: { ch: 10, st: 'frz' } }],
  ['Floe Crash', 'P', 110, 85, 8, 'Sea ice, dropped.'],
  ['Polar Gale', 'S', 110, 75, 5, 'Antarctic wind under the shelf.', { sec: { ch: 10, st: 'frz' } }],
  ['Hail Front', '-', 0, 0, 5, 'Ice rattles down from above.', { weather: 'hail' }],
  ['Antifreeze', '-', 0, 0, 15, 'Polar fish make proteins that stop ice growing in their blood.', { self: { def: 1, spd: 1 } }],
]);
group('VENOM', [
  ['Spine Jab', 'P', 45, 100, 25, 'Catfish lock their fin spines upright.', { sec: { ch: 30, st: 'psn' } }],
  ['Venom Spines', 'P', 80, 100, 15, 'Lionfish carry 13 venomous spines on the back alone.', { sec: { ch: 30, st: 'psn' } }],
  ['Toxic Mucus', 'S', 65, 100, 20, 'Mandarin dragonets wear foul, bitter slime instead of scales.', { sec: { ch: 30, st: 'psn' } }],
  ['Red Tide', 'S', 95, 95, 10, 'A bloom of poisonous plankton.', { sec: { ch: 20, st: 'psn' } }],
  ['Necrotize', 'S', 65, 100, 10, 'Venom already at work, made worse.', { hex: true }],
  ['Tetrodotoxin', '-', 0, 90, 10, 'Puffer poison has no antidote.', { st: 'tox' }],
  ['Fan Display', '-', 0, 100, 15, 'Lionfish spread their fins and herd prey into a corner.', { foe: { atk: -1, spa: -1 } }],
  ['Toxic Shallows', '-', 0, 0, 15, 'Poison settles on the bottom.', { hazard: 'toxin' }],
]);
group('ABYSS', [
  ['Gloom Nip', 'P', 45, 100, 25, 'Something bit you. It is dark.'],
  ['Lightless Lunge', 'P', 80, 100, 15, 'No light, no warning.', { crit: true }],
  ['Phantom Drift', 'P', 95, 100, 10, 'Fades into black water, then comes back.', { charge: 'dark' }],
  ['Crush Depth', 'S', 80, 100, 15, 'At 4,000 metres the water presses with 400 atmospheres.', { sec: { ch: 20, foe: { spd: -1 } } }],
  ['Midnight Zone', 'S', 105, 90, 8, 'Below 1,000 metres no sunlight has ever arrived.'],
  ['Deep Grudge', 'S', 65, 100, 10, 'The deep never forgets a wound.', { hex: true }],
  ['Blank Stare', '-', 0, 100, 10, 'Eyes that have never seen the sun.', { conf: true }],
  ['Marine Snow', '-', 0, 0, 10, 'Deep fish live on the crumbs that sink from above.', { heal: 0.5 }],
]);
group('LUMEN', [
  ['Glimmer', 'S', 45, 100, 25, 'Light catches a scale.'],
  ['Photophore Flash', 'S', 70, 100, 15, 'Light organs fire all at once.', { sec: { ch: 25, foe: { acc: -1 } } }],
  ['Flash Fin', 'P', 75, 100, 15, 'A bright fin where you did not expect one.', { sec: { ch: 20, conf: true } }],
  ['Starfield', 'S', 75, 0, 15, 'Every whale shark has its own constellation of spots.'],
  ['Prism Beam', 'S', 90, 100, 10, 'Crystals in the skin split light into colour.', { sec: { ch: 10, foe: { spd: -1 } } }],
  ['Hypnotic Lure', '-', 0, 65, 10, 'Anglerfish let glowing bacteria do the talking.', { st: 'slp' }],
  ['Countershade', '-', 0, 0, 15, 'Dark above and pale below: hard to see from anywhere.', { self: { eva: 1 } }],
  ['Dazzle Display', '-', 0, 0, 15, 'Mantas flash their markings when they are excited.', { self: { spa: 1, spd: 1 } }],
]);
group('ARMOR', [
  ['Scale Bash', 'P', 45, 100, 25, 'Scales first.'],
  ['Bullet Dart', 'P', 40, 100, 20, 'Too streamlined to see coming.', { pri: 1 }],
  ['Bill Slash', 'P', 75, 100, 15, 'Sailfish slash through bait balls with their bills.', { crit: true }],
  ['Chrome Rush', 'P', 85, 100, 15, 'Salmon fresh from the sea are bright as chrome.', { sec: { ch: 20, self: { def: 1 } } }],
  ['Plate Slam', 'P', 105, 80, 10, 'Gar scales are so hard people once made arrowheads from them.', { sec: { ch: 30, foe: { def: -1 } } }],
  ['Mirror Scale', 'S', 80, 100, 15, 'Silver sides throw the light straight back.', { sec: { ch: 10, foe: { spd: -1 } } }],
  ['Harden Scales', '-', 0, 0, 15, 'Plates lock together.', { self: { def: 2 } }],
]);
group('SILT', [
  ['Mud Puff', 'S', 50, 95, 15, 'A flick of the fin and the bottom comes up.', { sec: { ch: 100, foe: { acc: -1 } } }],
  ['Whisker Sweep', 'P', 60, 100, 20, 'Catfish taste the mud with their whiskers.', { sec: { ch: 30, foe: { spe: -1 } } }],
  ['Bottom Burrow', 'P', 85, 100, 10, 'Flounder shiver under the sand until only the eyes show.', { charge: 'under' }],
  ['Mudslide', 'S', 90, 100, 10, 'A whole bank lets go.', { sec: { ch: 10, foe: { spd: -1 } } }],
  ['Seabed Slam', 'P', 100, 100, 10, 'The floor of the sea hits back.', { ranged: true }],
  ['Silt Storm', '-', 0, 0, 5, 'Clear water turns to grit.', { weather: 'silt' }],
]);
group('REEF', [
  ['Pebble Flick', 'P', 45, 100, 25, 'Triggerfish pick up stones and throw them aside.', { ranged: true }],
  ['Rockfall', 'P', 75, 90, 10, 'The overhang was loose.', { flinch: 30, ranged: true }],
  ['Coral Crunch', 'P', 80, 100, 15, 'Parrotfish bite off coral and leave sand behind.', { sec: { ch: 20, foe: { def: -1 } } }],
  ['Coral Beam', 'S', 80, 100, 15, 'Living coral glows under blue light.'],
  ['Atoll Crash', 'P', 100, 80, 5, 'A ring of reef comes down.', { crit: true, ranged: true }],
  ['Urchin Field', '-', 0, 0, 15, 'Urchins cover the ground. Mind the landing.', { hazard: 'urchin' }],
  ['Provoke', '-', 0, 100, 15, 'Damselfish charge at divers who swim too close to their garden.', { goad: true }],
  ['Anemone Shelter', '-', 0, 0, 10, 'Clownfish hide among stinging arms that never sting them.', { guard: true, pri: 4 }],
  ['Mucus Cocoon', '-', 0, 0, 10, 'Parrotfish sleep inside a bubble of their own slime.', { rest: true }],
  ['Reef Wall', '-', 0, 0, 20, 'A reef takes the force out of a storm.', { screen: 'P' }],
]);
group('HUNTER', [
  ['Quick Nip', 'P', 40, 100, 25, 'In and out before you notice.', { pri: 1 }],
  ['Fin Nip', 'P', 45, 100, 30, 'Piranhas take small bites of fin before anything else.'],
  ['Vacuum Maw', 'P', 75, 100, 10, 'A bass opens its mouth so fast that the water pulls prey inside.', { drain: 0.5 }],
  ['Slingjaw', 'P', 80, 100, 15, 'Jaws that shoot forward out of the face.', { sec: { ch: 20, foe: { def: -1 } } }],
  ['Death Roll', 'P', 65, 95, 10, 'Morays tie a knot in themselves and spin to tear food loose.', { trap: true }],
  ['Show-Off Snap', 'P', 60, 100, 10, 'The brightest guppies win the most mates, and get eaten the most.', { punish: 20 }],
  ['Implosion Gulp', 'S', 80, 100, 15, 'The gulp is a small explosion, backwards.', { sec: { ch: 20, foe: { spd: -1 } } }],
  ['Feeding Frenzy', 'P', 120, 100, 5, 'One drop of blood and all sense is gone.', { self: { def: -1, spd: -1 } }],
  ['Blood Scent', '-', 0, 0, 15, 'Sharks can follow a trace of blood through the water.', { self: { atk: 2 } }],
  ['Stalk', '-', 0, 0, 10, 'A pike drifts closer without moving a fin you can see.', { self: { atk: 1, spe: 1 } }],
]);
group('BRAWL', [
  ['Tail Smack', 'P', 50, 100, 30, 'The oldest argument there is.'],
  ['Lip Lock', 'P', 60, 100, 15, 'Cichlids settle fights by locking lips and wrestling.', { sec: { ch: 100, foe: { spe: -1 } } }],
  ['Hook Shake', 'P', 60, 100, 15, 'A hooked bass leaps and shakes its head until the hook flies out.', { shake: true, self: { spe: 1 } }],
  ['Spiny Dorsal', 'P', 75, 100, 15, 'The front fin of a bass is a row of spikes. It knows.', { crit: true }],
  ['Hammer Pin', 'P', 85, 95, 10, 'Great hammerheads pin stingrays to the sand with their heads.', { flinch: 20 }],
  ['Sonic Grunt', 'S', 85, 95, 10, 'Drums and grunts are named for the noise they make.', { sec: { ch: 10, foe: { spd: -1 } } }],
  ['Ramming Speed', 'P', 120, 100, 5, 'No brakes.', { self: { def: -1, spd: -1 } }],
  ['Chase Off', 'P', 60, 90, 10, 'A bass on its nest chases off everything that comes near.', { phaze: true, pri: -5 }],
  ['Counter Thrash', 'P', 0, 100, 15, 'Hold on to a big fish and find out.', { counter: true, pri: -5 }],
  ['Gill Flare', '-', 0, 0, 15, 'Bettas flare their gills to look twice the size.', { self: { atk: 1, def: 1 } }],
]);
group('GLIDE', [
  ['Leap Strike', 'P', 45, 100, 25, 'Out of the water and down again.'],
  ['Wing Slap', 'P', 60, 0, 20, 'Rays slap the surface loud enough to hear for miles.'],
  ['Air Glide', 'S', 75, 95, 15, 'Flying fish can stay up for 45 seconds.', { flinch: 25, ranged: true }],
  ['Sail Slash', 'P', 85, 100, 10, 'The sail goes up, the turn goes sharp.', { sec: { ch: 20, foe: { def: -1 } } }],
  ['Breach', 'P', 95, 95, 10, 'Straight up, all the way out, and down on top of you.', { charge: 'up' }],
  ['Spray Gale', 'S', 105, 75, 8, 'Wind tears the tops off the waves.', { sec: { ch: 30, conf: true } }],
  ['Dive Bomb', 'P', 120, 100, 8, 'Gravity does the work.', { recoil: 0.33 }],
  ['Updraft', '-', 0, 0, 20, 'Fins locked, riding the air above the swell.', { self: { spe: 2 } }],
]);
group('ANCIENT', [
  ['Relic Nip', 'P', 45, 100, 25, 'These jaws worked before there were flowers.'],
  ['Serpent Coil', 'P', 80, 100, 15, 'Sailors wrote it down as a sea serpent.', { sec: { ch: 20, foe: { spe: -1 } } }],
  ['Fossil Force', 'S', 65, 100, 8, 'Four hundred million years of practice.', { sec: { ch: 15, self: { atk: 1, def: 1, spa: 1, spd: 1, spe: 1 } } }],
  ['Ancestral Pulse', 'S', 85, 100, 10, 'Older than the dinosaurs, and still here.'],
  ['Primeval Rage', 'P', 110, 90, 8, 'It remembers when fish were on top.'],
  ['Quake Omen', 'S', 130, 90, 5, 'In Japan, a stranded oarfish is said to warn of earthquakes.', { self: { spa: -2 } }],
  ['Dragon Gate', '-', 0, 0, 10, 'A carp that leaps the waterfall at Dragon Gate becomes a dragon.', { self: { atk: 1, spe: 1 } }],
]);
group('SCHOOL', [
  ['Fin Tap', 'P', 45, 100, 30, 'A polite bump.'],
  ['Quick Dart', 'P', 40, 100, 25, 'Small, silver, gone.', { pri: 1 }],
  ['Swarm', 'P', 25, 95, 15, 'It brought friends.', { hits: [2, 5], ranged: true }],
  ['Flash Turn', 'P', 65, 100, 20, 'A thousand fish turn as one.', { pivot: true }],
  ['Silver Scatter', 'S', 80, 100, 15, 'A burst of silver in every direction.', { sec: { ch: 15, foe: { acc: -1 } } }],
  ['School Rush', 'P', 85, 100, 15, 'All of them, all at once.', { ranged: true }],
  ['All Together', 'P', 40, 100, 10, 'Jacks work as a team and drive small fish into a corner.', { mates: 15, ranged: true }],
  ['Lead Change', '-', 0, 0, 10, 'Hungry fish swim at the front of a shoal and drop back once they have eaten.', { pass: true }],
  ['Bait Ball', '-', 0, 0, 15, 'Packed tight, there is no edge to bite.', { self: { def: 1, spd: 1 } }],
  ['Startle', '-', 0, 0, 15, 'One flinch and the whole shoal bolts.', { phaze: true, pri: -6 }],
  ['Cleaning Station', '-', 0, 0, 5, 'Cleaner wrasses run a clinic; big fish queue for it.', { cure: true }],
]);
/** Moves no fish can learn. */
export const HIDDEN = ['flop', 'shoal-strike'];
/** What two Shoalmates do when they trade places. No fish has it among its moves. */
group('SCHOOL', [['Shoal Strike', 'P', 10, 0, 1, 'A shoal strikes and turns, and the next ones are already there.', { crew: 10, ranged: true }]]);
/** One for each of the named legends (legends.ts). No other fish can learn them. */
export const LEGENDARY = ['seen-it-before', 'nine-hazels', 'floodgate', 'bone-tongue', 'long-sting', 'five-rows', 'no-hurry', 'bite-and-wait', 'bad-news', 'back-from-the-dead'];
group('HUNTER', [
  ['Seen It Before', 'P', 60, 100, 10, 'A bass remembers a lure that fooled it, and leaves it alone the next time.', { again: true }],
  ['Bite and Wait', 'P', 65, 100, 10, 'One idea about great whites: they bite once, back off, and wait until the prey is weak.', { finish: true }],
]);
group('TIDE', [
  ['Nine Hazels', '-', 0, 0, 10, 'In an Irish legend, a salmon eats nine magic hazelnuts and knows everything there is to know.', { self: { atk: 1, spd: 1, spe: 1 } }],
  ['Floodgate', 'P', 70, 95, 10, 'At the foot of a dam, a whole river comes through at once.', { trap: true }],
]);
group('ARMOR', [
  ['Bone Tongue', 'P', 75, 100, 10, 'The tongue of an arapaima is bone. People dry it and use it as a scraper.', { sec: { ch: 100, foe: { def: -1 } } }],
  ['Five Rows', 'P', 75, 100, 10, 'A sturgeon wears five rows of bony plates.', { sec: { ch: 100, self: { def: 1 } } }],
]);
group('VENOM', [['Long Sting', 'P', 75, 95, 10, 'The sting of a giant river ray can grow longer than a school ruler.', { sec: { ch: 50, st: 'tox' } }]]);
group('FROST', [['No Hurry', 'P', 60, 100, 10, 'A Greenland shark cruises at less than a mile an hour. You walk faster.', { slow: true }]]);
group('ABYSS', [['Bad News', 'S', 80, 100, 10, 'In Japan the oarfish is a messenger from the palace of the sea god.', { sec: { ch: 40, conf: true } }]]);
group('ANCIENT', [['Back from the Dead', 'P', 85, 100, 10, 'Coelacanths were thought to be gone for 66 million years. In 1938 one came up in a net.', { clear: true }]]);
/** What a fish does when it has nothing left. */
group(null, [['Flop', 'P', 50, 0, 1, 'Out of ideas.', { recoil: 0.25 }]]);

export const STAT_NAME: Record<Stat, string> = { atk: 'Attack', def: 'Defense', spa: 'Sp. Atk', spd: 'Sp. Def', spe: 'Speed', acc: 'accuracy', eva: 'evasion' };
export const STATUS_VERB: Record<Status, string> = { brn: 'burn', frz: 'freeze', par: 'paralyze', psn: 'poison', tox: 'badly poison', slp: 'put to sleep' };
export const WEATHER_NAME: Record<Weather, string> = { rain: 'rain', sun: 'bright sun', silt: 'a silt storm', hail: 'hail' };

function boostText(b: Boosts): string {
  const by = new Map<number, string[]>();
  for (const [s, n] of Object.entries(b)) by.set(n!, [...(by.get(n!) ?? []), STAT_NAME[s as Stat]]);
  return [...by].map(([n, s]) => `${s.length === 5 ? 'all stats' : s.join(' and ')} ${n > 0 ? '+' : ''}${n}`).join(', ');
}
/** Plain-English effect text, built from the data. */
export function describe(m: Move): string {
  const t: string[] = [];
  if (m.ambush) t.push('Strikes first, but only if the foe is about to attack.');
  else if (m.pri && m.pri > 0 && !m.guard) t.push('Strikes first.');
  if (m.pri && m.pri < 0) t.push('Goes last.');
  if (m.acc === 0 && m.pow) t.push('Never misses.');
  if (m.charge) t.push({ under: 'Digs in, then hits next turn.', up: 'Leaps up, then hits next turn.', dark: 'Vanishes, then hits next turn.' }[m.charge]);
  if (m.hits) t.push(`Hits ${m.hits[0]} to ${m.hits[1]} times.`);
  if (m.crit) t.push('Lands critical hits often.');
  if (m.drain) t.push(`Heals the user by ${Math.round(m.drain * 100)}% of the damage.`);
  if (m.recoil) t.push(`The user takes ${m.recoil > 0.3 ? 'a third' : 'a quarter'} of the damage.`);
  if (m.flinch) t.push(`${m.flinch}% chance to make the foe flinch.`);
  if (m.sec) {
    const s = m.sec, c = s.ch === 100 ? '' : `${s.ch}% chance: `;
    const b = s.st ? `${STATUS_VERB[s.st]}s the foe`.replace('ys ', 'ys ').replace('puts to sleeps', 'puts') : s.conf ? 'confuses the foe' : s.foe ? `foe's ${boostText(s.foe)}` : `user's ${boostText(s.self!)}`;
    t.push((c + b)[0].toUpperCase() + (c + b).slice(1) + '.');
  }
  if (m.self) t.push(`User's ${boostText(m.self)}.`);
  if (m.foe) t.push(`Foe's ${boostText(m.foe)}.`);
  if (m.st) t.push({ brn: 'Burns the foe.', frz: 'Freezes the foe.', par: 'Paralyzes the foe.', psn: 'Poisons the foe.', tox: 'Badly poisons the foe; it gets worse every turn.', slp: 'Puts the foe to sleep.' }[m.st]);
  if (m.conf) t.push('Confuses the foe.');
  if (m.heal) t.push(`Restores ${m.heal * 100}% of max HP.`);
  if (m.weather) t.push(`Brings ${WEATHER_NAME[m.weather]} for 5 turns.`);
  if (m.hazard) t.push(m.hazard === 'urchin' ? 'Hurts foes that switch in. Stacks up to 3 times.' : 'Poisons foes that switch in.');
  if (m.screen) t.push(`Halves ${m.screen === 'P' ? 'physical' : 'special'} damage to your side for 5 turns.`);
  if (m.guard) t.push('Blocks every attack this turn. Less reliable twice in a row.');
  if (m.trap) t.push('Traps the foe and hurts it for a few turns.');
  if (m.phaze) t.push('Drives the foe out and drags in another.');
  if (m.pivot) t.push('The user swaps out after hitting.');
  if (m.seed) t.push("Drains the foe's HP every turn.");
  if (m.rest) t.push('Sleeps for 2 turns and heals completely.');
  if (m.cure) t.push("Cures the whole team's status problems.");
  if (m.again) t.push('Double power if the foe uses the same move twice in a row.');
  if (m.slow) t.push('Double power if the foe is faster.');
  if (m.finish) t.push('Double power if the foe is down to half its HP.');
  if (m.mates) t.push(`${m.mates} more power for every healthy teammate.`);
  if (m.crew) t.push(`${m.crew} more power for every healthy Shoalmate.`);
  if (m.punish) t.push(`${m.punish} more power for every stage the foe has raised its stats.`);
  if (m.clear) t.push(m.pow ? 'Then clears all stat changes, on both sides.' : 'Clears all stat changes, on both sides.');
  if (m.pass) t.push('Swaps out and hands its stat changes to the next fish.');
  if (m.goad) t.push('For 3 turns the foe can only attack.');
  if (m.hex) t.push('Double power if the foe has a status problem.');
  if (m.counter) t.push('Returns double the physical damage just taken.');
  if (m.shake) t.push('Shakes off traps, tangles and hazards.');
  return t.join(' ') || 'A straightforward attack.';
}

/** The gist in a few words, for move buttons: how hard it hits and what else it does. */
export function brief(m: Move): string {
  const names = (b: Boosts) => { const k = Object.keys(b) as Stat[]; return k.length === 5 ? 'all stats' : k.map((x) => STAT_NAME[x]).join(', '); };
  const ILL: Record<Status, string> = { brn: 'burn', frz: 'freeze', par: 'paralyze', psn: 'poison', tox: 'badly poison', slp: 'send to sleep' };
  const change = (b: Boosts, who: string, may = '') => { const n = Object.values(b)[0]!; return `${may ? `may ${n > 0 ? 'raise' : 'lower'}` : n > 0 ? 'raises' : 'lowers'} ${who} ${names(b)}`; };
  if (m.counter) return 'Returns double the hurt';
  if (m.pow) {
    const p = m.pow * (m.hits ? 2.9 : 1), hit = p <= 45 ? 'Light hit' : p <= 72 ? 'Good hit' : p <= 95 ? 'Big hit' : 'Huge hit', x = m.sec, sure = x?.ch === 100;
    const fx = m.ambush ? 'first if foe attacks' : m.charge ? 'takes 2 turns' : m.pri && m.pri > 0 ? 'goes first' : m.drain ? 'heals you' : m.trap ? 'traps' : m.pivot ? 'then swap' : m.phaze ? 'forces a swap' : m.mates ? 'more with a full team' : m.punish ? 'more if foe is boosted' : m.again ? 'x2 if foe repeats a move' : m.slow ? 'x2 if foe is faster' : m.finish ? 'x2 if foe is weak' : m.clear ? 'wipes stat changes' : m.hex ? 'x2 if foe is ill'
      : x ? (x.st ? `may ${ILL[x.st]}` : x.conf ? 'may confuse' : x.foe ? change(x.foe, 'foe', sure ? '' : 'may') : change(x.self!, 'your', sure ? '' : 'may')) : m.recoil ? 'hurts you too' : m.self ? change(m.self, 'your') : m.flinch ? 'may flinch' : m.crit ? 'often critical' : m.hits ? `${m.hits[0]}-${m.hits[1]} times` : m.pri && m.pri < 0 ? 'goes last' : m.shake ? 'shakes off traps' : m.acc === 0 ? 'never misses' : '';
    return fx ? `${hit}, ${fx}` : hit;
  }
  const t = m.clear ? 'Clears all stat changes' : m.pass ? 'Swap, pass on boosts' : m.goad ? 'Foe can only attack' : m.guard ? 'Blocks this turn' : m.rest ? 'Sleep 2 turns, full HP' : m.heal ? `Heals ${m.heal * 100}% HP` : m.st ? `Will ${ILL[m.st]} the foe` : m.conf ? 'Confuses the foe' : m.seed ? 'Drains HP every turn' : m.weather ? `Brings ${WEATHER_NAME[m.weather]}` : m.hazard ? `Trap: ${m.hazard === 'urchin' ? 'hurts' : 'poisons'} on entry` : m.screen ? `Halves ${m.screen === 'P' ? 'physical' : 'special'} hits` : m.phaze ? 'Forces the foe to swap' : m.cure ? 'Cures the whole team' : m.self ? change(m.self, 'your') : m.foe ? change(m.foe, 'foe') : m.shake ? 'Shakes off traps' : describe(m);
  return t[0].toUpperCase() + t.slice(1);
}
