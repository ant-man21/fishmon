# Fishmon

Turn-based battles between real fish, in the style of third-generation handheld monster games. Plays in a phone browser and installs to the home screen.

## What the owner asked for

- Only fish, all real species, salt and fresh water. 50 to start, and **eventually all of them**, so adding fish must stay repeatable (docs/ADDING_FISH.md).
- Types and moves come from real fish biology. Moves may be fantasy, but each is inspired by something fish do, and its `real` line says what.
- Gen-3 style pixel art, full battles, a Fishdex and evolutions.
- No world or story yet. The focus is battles: random teams, the Fishdex, polish.
- Played on an iPhone from the home screen, upright and sideways.

## Map

- `src/data/`: types, moves, abilities, items, and one file per fish family in `fish/`. Data only.
- `src/art/`: turns an `ArtSpec` into sprites. `render.ts` is a small 3D renderer that outputs pixel art; there are no image files.
- `src/battle/`: rules without drawing. `engine.ts` is a generator that yields events and asks for choices. Same seed and same choices give the same battle; saves depend on that. `ai.ts`, `teams.ts`, `streak.ts`.
- `src/gfx/`: canvas toolkit: `ui.ts` (input, buttons, safe areas), `font.ts`, `sprites.ts` (worker and cache), `backdrop.ts`.
- `src/scenes/`: one file per screen. `stage.ts` has the move animations.
- `scripts/`: `sheet`, `balance`, `streaks`, `new-fish`, `icons`, `smoke.cjs`.

## Working here

- No runtime dependencies. Imports end in `.ts`, and Node runs the scripts and tests directly.
- The canvas uses whole-number pixel scaling. Text is drawn with the bitmap fonts in `font.ts`; add missing characters there.
- Before calling a change done: `npm test`, `npm run build`, `npm run test:smoke`. Look at screenshots for anything visual (`npm run test:smoke -- --shots`), upright and sideways.
- After changing stats, types or moves, run `npm run balance`. After changing XP or streak rules, run `node scripts/streaks.ts`.
- Fish facts must be true. Look them up.
- `icons/` is drawn by `node scripts/icons.ts`.
- `.github/workflows/deploy.yml` tests and publishes `main` to GitHub Pages.
