# Fishmon

Turn-based monster battles where every monster is a real fish. Largemouth bass against oarfish, betta against great white. It runs in a phone browser, installs to the home screen and works offline.

## Play on your phone

1. Open **https://ant-man21.github.io/fishmon/**
2. **iPhone (Safari):** tap Share, then **Add to Home Screen**.
   **Android (Chrome):** tap ⋮, then **Install app** (or **Add to Home screen**).
3. Start it from the home-screen icon. It works upright and sideways.

The address works once the repository is public and Pages is turned on: **Settings → Pages → Source: GitHub Actions**. After that, every push to `main` tests and publishes the game.

## What is in it

- **50 real species** from ponds, rivers, reefs, open ocean, the deep sea and polar water, with 14 evolution lines and three legendaries. All pixel art is generated from data.
- **16 types that come from fish life**: TIDE, KELP, VENT, VOLT, FROST, VENOM, ABYSS, LUMEN, ARMOR, SILT, REEF, HUNTER, BRAWL, GLIDE, ANCIENT and SCHOOL. Each beats some and loses to others; the Type chart page shows every matchup.
- **About 130 moves**, each a fantasy version of something fish really do. The Fishdex says what each is based on.
- **Quick battle**: random teams of 1, 3 or 6 against an Easy, Normal or Hard rival.
- **Streak**: draft three young fish and keep them battle after battle. They level up, learn moves and evolve. The first loss ends it.
- **Fishdex**: art from three sides, size next to a diver, facts, stats, weaknesses, moves and evolutions.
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
npm run balance      5,000 battles between random teams, with win rates
npm run new-fish     start a new fish from a similar one
```

Adding fish: [docs/ADDING_FISH.md](docs/ADDING_FISH.md).
