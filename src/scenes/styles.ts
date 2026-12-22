// Moves with an animation of their own; the rest fall back on their type and category. stage.ts draws them.
export const STYLE: Record<string, string> = {
  'vacuum-maw': 'vacuum', 'implosion-gulp': 'vacuum', undertow: 'whirl', 'death-roll': 'whirl', 'serpent-coil': 'whirl',
  'quick-nip': 'bite', 'fin-nip': 'bite', slingjaw: 'bite', 'feeding-frenzy': 'frenzy', 'relic-nip': 'bite', 'gloom-nip': 'bite', 'coral-crunch': 'bite', 'static-nip': 'bite', 'lightless-lunge': 'dark-bite', 'weedbed-ambush': 'bite', 'primeval-rage': 'frenzy',
  'spiny-dorsal': 'slash', 'kelp-cutter': 'slash', 'bill-slash': 'slash', 'sail-slash': 'slash', 'venom-spines': 'slash', 'spine-jab': 'slash', 'ice-fin': 'slash', 'flash-fin': 'slash', 'weed-whip': 'slash', 'frond-flurry': 'slash',
  'rogue-wave': 'wave', 'tidal-cannon': 'beam', riptide: 'wave', mudslide: 'wave', 'red-tide': 'wave', 'green-water': 'wave',
  'jet-spit': 'stream', 'ember-spit': 'stream', 'toxic-mucus': 'stream', 'mud-puff': 'stream', 'root-drain': 'drain', necrotize: 'cloud', 'air-glide': 'gust', 'spray-gale': 'gust', 'polar-gale': 'gust',
  'throat-flare': 'roar', 'sonic-grunt': 'roar', startle: 'roar', 'ancestral-pulse': 'roar', 'fossil-force': 'fall',
  'black-smoker': 'erupt', 'vent-eruption': 'erupt', brinicle: 'spear', 'bloom-burst': 'burst', 'seabed-slam': 'quake', 'quake-omen': 'quake', 'atoll-crash': 'fall', rockfall: 'fall', 'floe-crash': 'fall', 'pebble-flick': 'stream',
  'shock-pulse': 'bolt', '860-volt-jolt': 'bolt', 'volt-slip': 'bolt', 'numbing-field': 'bolt',
  'crush-depth': 'dark', 'midnight-zone': 'dark', 'deep-grudge': 'dark', 'blank-stare': 'dark', glimmer: 'stars', starfield: 'stars', 'photophore-flash': 'flash', 'prism-beam': 'beam', 'coral-beam': 'beam', 'mirror-scale': 'beam', 'hypnotic-lure': 'lure', 'silver-scatter': 'stars',
  'show-off-snap': 'bite', 'all-together': 'swarm', provoke: 'roar',
  swarm: 'swarm', 'school-rush': 'swarm', 'spore-cloud': 'cloud', tetrodotoxin: 'cloud', sear: 'erupt', tangle: 'cloud', 'fan-display': 'roar', 'numbing-cold': 'gust',
  'bubble-nest': 'heal', 'marine-snow': 'heal', 'sun-soak': 'heal', 'mucus-cocoon': 'heal', 'cleaning-station': 'heal',
};
