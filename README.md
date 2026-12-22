# Fishmon

Catch real fish, build a team and battle with it. Every monster is a real species: largemouth bass against oarfish, betta against great white. It runs in a phone browser, installs to the home screen and works offline.

## Play on your phone

1. Open **https://ant-man21.github.io/fishmon/**
2. **iPhone (Safari):** tap Share, then **Add to Home Screen**.
   **Android (Chrome):** tap ⋮, then **Install app** (or **Add to Home screen**).
3. Start it from the home-screen icon. It works upright and sideways.

The address works once the repository is public and Pages is turned on: **Settings → Pages → Source: GitHub Actions**. After that, every push to `main` tests and publishes the game.

## What is in it

- **250 real species** from ponds, rivers, reefs, open ocean, the deep sea and polar water. All pixel art is generated from data.
- **Walk around**: tap where you want to go on a map with a farm, a pond and a river. Walk up to the water and tap **Fish here**.
- **Go fishing**: 14 spots from Farm Pond to The Deep, 21 baits, lures and other gear, and a clock. Every fish has its own places, favourite baits and feeding times, taken from how people really catch it. Strike when the float goes under, reel while it rests, let go when it runs. Fish too small or too rare to hook are netted or met on a dive.
- **Work your lures**: bait is easy, you cast and wait. Lures are worked the way they really are: two pops and a pause for a jerkbait or fluke, a slow straight retrieve for a swimbait, hops along the bottom for a jig, a clean drift for a fly. Fish follow it in, and turn away if it looks wrong. Worked well, a lure passes more fish and draws bigger ones. Pick a size too: small lures get more bites, large ones fewer bites from better fish.
- **Rivals**: each spot has an angler with a hand-picked team, and you battle in that spot's own water. Beat them for new tackle and the next spot.
- **Size matters**: a fish's strength comes from its record weight, on a curve that flattens out for giants. Top predators and fish with a special trait (venom, spines, electricity) get more.
- **16 types that come from fish life**: TIDE, KELP, VENT, VOLT, FROST, VENOM, ABYSS, LUMEN, ARMOR, SILT, REEF, HUNTER, BRAWL, GLIDE, ANCIENT and SCHOOL. Each beats some and loses to others; the Type chart page says why.
- **More than 130 moves**, each a fantasy version of something fish really do. The Fishdex says what each is based on.
- **Quick battle**: random teams of 1, 3 or 6 against an Easy, Normal or Hard rival. Levels even it out, so small fish have a chance.
- **Streak**: draft three fish and keep them battle after battle. They level up and learn moves, and you trade up to better fish along the way. The first loss ends it.
- **Fishdex**: art from three sides, size next to a diver, facts, stats, weaknesses, moves, and how, where and when to catch it.
- Statuses, abilities, held items, weather, two-turn moves, hazards, switching, critical hits and stat changes.

A battle is saved after every choice. Close the app and **Continue battle** picks it up.

## Working on it

```
npm install
npm run dev          play it at http://localhost:5173
npm test             battle rules and data checks
npm run build        type-check and build into dist/
npm run test:smoke   play the build in a real browser (needs Playwright)
npm run sheet        draw every fish into sheets/all.png
npm run balance      battles between random teams, with win rates (-- --tune evens out the levels)
npm run new-fish     start a new fish from a similar one
```

Adding fish: [docs/ADDING_FISH.md](docs/ADDING_FISH.md).
