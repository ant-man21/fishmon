# Adding a fish

A fish is one block of data in `src/data/fish/`. Nothing else has to change: the sprites, Fishdex page, random teams, streaks and evolution scenes all come from that block.

## Steps

1. **Copy the most similar fish.**
   ```
   npm run new-fish -- "Yellow Perch" "Perca flavescens" --like smallmouth-bass
   ```
   This adds a block marked `TODO` with the next Fishdex number.
2. **Fill in the facts.** Look them up; do not guess. `m` and `kg` are the length and weight of a large adult.
3. **Shape the art** and look at it: `npm run sheet -- yellow-perch` writes `sheets/some.png` with the front, back and icon. Repeat until it is recognisable by its outline alone.
4. **Choose types, stats and moves** (below).
5. **Check it.** `npm test` catches typos, missing moves and art that runs off the canvas. `npm run balance` shows win rates; aim for 42% to 58%.

A new family can have its own file. List it in `src/data/dex.ts`.

## Rules for the roster

- Real species only, with the correct scientific name. The Fishdex fact must be true.
- Types come from how the fish lives. A flatfish is SILT, an electric eel is VOLT.
- An evolution line joins related or look-alike species, small to large. The last form has the highest stat total.
- The name shown has at most 20 letters.

## Fields

| Field | Meaning |
|---|---|
| `types` | One or two of the 16 types in `src/data/types.ts` |
| `kind` | Short label. The Fishdex shows "Weedbed Fish" for `Weedbed` |
| `water` | POND, RIVER, LAKE, REEF, COAST, OCEAN, DEEP or POLAR. Sets the arena and Fishdex background |
| `base` | HP, Attack, Defense, Sp. Atk, Sp. Def, Speed. Totals: young 300 to 390, middle 395 to 425, final or single 460 to 560, legendary 580 to 595 |
| `abil` | One or two ids from `src/data/abilities.ts`. Random teams pick one |
| `evo` | `{ to: 'largemouth-bass', lv: 34 }` |
| `learn` | `move@level` in order. Needs something at level 1 and an attack of each of its types |
| `extra` | Moves it can only have on random teams |
| `legend` | Rarer, and at most one on a random team |

Smaller fish get higher levels on random teams (`fairLevel` in `src/battle/teams.ts`), so a goldfish can still fight a shark.

## Art

`u` runs along the body from the snout (0) to the tail root (1). `v` runs from belly (-1) to back (+1). Heights and widths are fractions of body length. `src/art/spec.ts` lists every option with a comment.

- `px`: sprite length. About 40 for tiny fish, 60 to 75 for most, 88 for giants.
- `top`, `bot`, `wid`: the outline above and below the centre line, and the half-width. `S(...)` takes seven values at 0, .08, .2, .4, .6, .8 and 1. **Get this right first.** It does most of the work.
- `back`, `side`, `belly`, `split`: three colours and the heights where they change.
- `pats`: `bars`, `stripe`, `spots`, `blotch`, `scales`, `dot`, `zone`. Later ones cover earlier ones.
- `fins`: `top`, `bot`, `tail`, `pec`, `pelv` from `src/art/parts.ts`. `spikes` and `notch` make a spiny edge, `rays` draws rays.
- `extras`: whiskers, lure, bill, hammer head, leaves, spines, lump, horns.
- `spine`: bends the body. Eels and seahorses need it.

Tips: use clean, strong colours, because the renderer adds its own shading. Exaggerate the one feature people know the fish by. Check the 32 pixel icon as well as the big sprite.

## New moves and abilities

Moves live in `src/data/moves.ts`: name, category, power, accuracy, PP, what real behaviour it is based on, then any effects. Effect text is written from the data, so there is nothing to keep in step. A move plays the animation for its type unless it is listed in `STYLE` in `src/scenes/styles.ts`.

Abilities (`src/data/abilities.ts`) and items (`src/data/items.ts`) are sets of flags. Reusing a flag needs no code. A new flag needs a line in `src/battle/engine.ts`, and a test.
