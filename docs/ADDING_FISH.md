# Adding a fish

A fish is one block of data in `src/data/fish/`. Nothing else has to change: the sprites, Fishdex page, strength, fishing spots, random teams and streaks all come from that block.

## Steps

1. **Copy the most similar fish.**
   ```
   npm run new-fish -- "Yellow Perch" "Perca flavescens" --like smallmouth-bass
   ```
   This adds a block marked `TODO` with the next Fishdex number.
2. **Fill in the facts.** Look them up; do not guess. `m` and `kg` are the biggest on record, and `kg` decides how strong the fish is.
3. **Shape the art** and look at it: `npm run sheet -- yellow-perch` writes `sheets/some.png` with the front, back and icon. Repeat until it is recognisable by its outline alone.
4. **Say how it is caught** in `hook`: spots, baits, feeding times, a true tip (below).
5. **Choose types, stats and moves** (below).
6. **Check it.** `npm test` catches typos, missing moves and art that runs off the canvas. Then run `npm run balance -- --tune`: it finds the level at which the new fish wins about half its random battles and writes `src/battle/levels.ts`.

A new family can have its own file. List it in `src/data/dex.ts`.

## Rules for the roster

- Real species only, with the correct scientific name. The Fishdex fact must be true.
- Write facts in metres, kilograms and Celsius with the number in digits ("30 m down", "over 3 metres high"). Players who chose pounds and feet get them converted (`local` in `src/battle/fishing.ts`).
- Types come from how the fish lives. A flatfish is SILT, an electric eel is VOLT.
- There are no evolutions. Players trade up by catching something better.
- The name shown has at most 20 letters.

## Fields

| Field | Meaning |
|---|---|
| `types` | One or two of the 16 types in `src/data/types.ts` |
| `kind` | Short label. The Fishdex shows "Weedbed Fish" for `Weedbed` |
| `water` | POND, RIVER, LAKE, REEF, COAST, OCEAN, DEEP or POLAR. Sets the arena and Fishdex background |
| `m`, `kg` | Record length (width for rays) and weight. The weight sets the stat total |
| `base` | HP, Attack, Defense, Sp. Atk, Sp. Def, Speed. Only the proportions count; the total comes from `src/data/power.ts` |
| `apex` | `true` for a top predator of its own water: a bonus on top of its size |
| `edge` | `[points, 'reason']` when something real makes it stronger or weaker than its size, such as venom. The Fishdex shows the reason |
| `hook` | How it is caught. See below |
| `abil` | One to three ids from `src/data/abilities.ts`. Random teams pick one. Give `shoalmate` to every fish that really swims in schools or shoals: two of them strike together when they trade places. Only schoolers train it, and you can catch fish that have it |
| `learn` | Moves in the order it learns them, spread evenly over the levels. `move@level` fixes a level. Needs an attack of each of its types. What it learns also decides who brings it: somebody's style looks for certain moves, types and abilities (`src/data/styles.ts`) |
| `extra` | Moves it can only have on random teams |
| `legend` | Rarer, and at most one on a random team |

### Strength

`power.ts` turns weight into a stat total on a curve that rises fast for small fish and flattens for giants: a guppy is near 155, a bluegill 320, a largemouth bass 420, a pike 460, a great white 600. `apex` and `edge` are added to that. Keep `edge` for things that really change who wins, and say what it is. Every fish that is caught also gains or loses a little for its own size (`sizeBonus`): about 8% more for one of three quarters of the record length. Only random battles even fish out, by level. Everywhere else a guppy is a guppy.

### `hook`

| Field | Meaning |
|---|---|
| `at` | Spot ids from `SPOTS` in `src/data/tackle.ts`, separated by spaces. Mind the climate: `lake` is the warm lake and `north` the cold one, `frozen` is fished through the ice, `rainy` is a cold green river that runs into the sea, `swamp` is warm and still. A fish that lives in both kinds, like a largemouth bass, gets both |
| `cover` | What it keeps to, best first: `open weeds rocks wood deep`. It decides at which places of a water it bites (`src/data/places.ts`), so at least one must be found at every spot in `at` |
| `teeth` | `true` if its teeth cut fishing line, as those of pike, barracuda and sharks do. Leave it out for others |
| (the rod) | Nothing to fill in. A rare fish asks for the rod of the first water in `at`, a trophy for one better, and `deep` as its first cover counts like a step rarer (`needs` in `src/battle/fishing.ts`) |
| `bait` | Tackle ids, best first (`src/data/tackle.ts`). Natural baits just wait; lures are worked by the player, so list a lure only if people really catch this fish on it. The first bait and the first lure in the list both count as favourites of their kind; the rest get fewer bites. Use `net` for fish too small for a hook and `dive` (the tag gun) for those that should not be caught, or never take one. How a fish behaves on a dive comes from its size; one that hides, sits in a hole, hunts or comes to look goes into a list in `src/data/dive.ts`, and so does one that swims in a group |
| `time` | `dawn day dusk night`, only those when it feeds. Leave out for any time |
| `where` | Where it lives in the real world |
| `tip` | One true tip from anglers or divers |
| `rare` | 1 common to 4 trophy. Worked out from its strength if left out |

## Art

`u` runs along the body from the snout (0) to the tail root (1). `v` runs from belly (-1) to back (+1). Heights and widths are fractions of body length. `src/art/spec.ts` lists every option with a comment.

- `px`: sprite length. About 40 for tiny fish, 60 to 75 for most, 88 for giants.
- `...body('bass', height, width)` gives the whole outline from a ready-made shape: `bass`, `trout`, `disc`, `drum`, `cat`, `pike`, `tuna`, `shark`, `eel`, `cod`, `flat` or `head`. `ray({...})` builds a whole ray with curved wings (`disc` is how far they bulge, `mott` clouds their colour, `rows(...)` puts spots along the back), and `sharkFins(color, {...})` gives a shark all its fins.
- `top`, `bot`, `wid`: the same outline by hand, above and below the centre line, and the half-width. `S(...)` takes seven values at 0, .08, .2, .4, .6, .8 and 1. **Get this right first.** It does most of the work.
- `skin`: `scaly` (default), `smooth` (sharks, catfish, eels) or `plated`. `scale` is the size of the scales. `line: false` hides the line along the flank.
- `back`, `side`, `belly`, `split`: three colours and the heights where they change.
- `pats`: `bars(...)`, `stripe(...)`, `spots(...)`, `blotch(...)`, `dot(...)`, `zone(...)` from `parts.ts`. Later ones cover earlier ones.
- `fins`: `top`, `bot`, `tail`, `pec`, `pelv` from `src/art/parts.ts`. `spikes` and `notch` make a spiny edge, `rays` draws rays.
- `mouth`: `u` and `v` are the corner. `tip` is how high the lips meet at the snout: with a high tip and a low corner a big jaw is shut and turned down, as in a bass. `open` is for fish that show their teeth or gape at rest; the mouth opens by itself for a bite. `teeth`, and `fangs` for two long ones from below.
- `extras`: whiskers (they trail back in the water by themselves), lure, bill, hammer head (`round` for a bonnethead), leaves, spines, lump, horns, and `sucker` for a lamprey.
- `spine`: bends the body. Eels and seahorses need it.

Tips: use clean, strong colours, because the renderer adds its own shading. Exaggerate the one feature people know the fish by. At rest it should look calm: a mouth that gapes for no reason looks silly. Check the 32 pixel icon as well as the big sprite.

## Who battles with it

Nothing to fill in, but look at `THEMES` in `src/data/people.ts`: some people only love one kind of fish, found by its id (`.../catfish|bullhead/`). If the new fish belongs to a kind and its id does not say so, add it there.

## Its family

Players look through their own pond by family (bass, trout, sharks). `KIN` in `src/data/kin.ts` finds them by id, and the first one that fits counts. If the new fish fits none, it ends up under reef fish, and `tests/pond.test.ts` complains when it does not live there.

## New moves and abilities

Moves live in `src/data/moves.ts`: name, category, power, accuracy, PP, what real behaviour it is based on, then any effects. Effect text is written from the data, so there is nothing to keep in step. Every move has an animation of its own in `src/scenes/shows.ts`, under its id: write one that says what its `real` line says, from the parts in `act.ts`, `brush.ts` and `props.ts`. `node scripts/moves.cjs --shots the-move` paints it from both sides.

Abilities (`src/data/abilities.ts`) and items (`src/data/items.ts`) are sets of flags. Reusing a flag needs no code. A new flag needs a line in `src/battle/engine.ts`, and a test.
