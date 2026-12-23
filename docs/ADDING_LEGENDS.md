# Adding a legend

A legend is one named fish that people tell stories about, not a new species. You battle it from **Legends** under **Battle modes** in the menu, alone against your whole team, and meet it nowhere else: it is in `DEX` but never in `FISH`, which fishing, rivals, anglers, the streak and random teams pick from. The owner asked for that; `tests/legends.test.ts` checks it.

A legend is one block in `src/data/legends.ts`, plus one move of its own in `src/data/moves.ts`.

## Steps

1. **Find a true story**, or a real folk tale that the text calls one. Look the facts up; do not guess.
2. **Add its own move** to `moves.ts`, and its id to `LEGENDARY`. The `real` line says what the move comes from. It should be the point of the battle, such as a bass that hits twice as hard if you repeat yourself.
3. **Copy a block** in `legends.ts` and fill it in. The list goes from the easiest to the hardest.
4. **Change the art**: `art` gets the species' own art and returns what is different. It must be told apart from its kind at a glance.
5. **Set how hard it is.** `node scripts/legends.ts 40 <id>` plays a careful player with borrowed fish, who should win about half the time. `node scripts/legends.ts spam 40 <id>` plays somebody who boosts and repeats the biggest move, who should do clearly worse. Change `lv`; one level is worth about 8 points.
6. `npm test`, `npm run build`, `node scripts/smoke.cjs legends-portrait legends-landscape`.

## Fields

| Field | Meaning |
|---|---|
| `of` | The species it is one of: types and the shape of its stats |
| `name`, `m`, `kg` | Its name, and its own length and weight |
| `total` | Total stats. Left out: those of its species, at least 500 |
| `lv`, `fit` | Its level, and the level of a team that makes it a fair battle. Borrowed fish come at about `fit` |
| `bars` | Health bars, 3 or 4 |
| `at` | The place it is fought at: a water, or water-place such as `pond-pads` |
| `style` | What the computer leans towards (`src/data/styles.ts`) |
| `abil`, `moves` | Its ability and four moves, its own move first |
| `rage` | A status move it uses for free whenever a health bar breaks |
| `story` | The true story, up to 220 letters. Weights and lengths in metric, with digits: `local` shows them in the units of the player |
| `plan`, `tip` | How it battles and how to beat it, up to 140 letters each. Players read them before the battle and on the CHECK page, so they must be right |

## The rules of the battle

- When a health bar breaks, the rest of the hit is lost, all stat changes on both sides are gone, its status is healed, and it uses `rage` instead of the rest of its turn.
- It remembers the move that broke the bar: that move does half as much to it from then on. This is what stops one big move from winning by itself.
- One status problem for each health bar. It cannot be forced out, and it has twice the PP.
- Your own fish learn from it, borrowed ones do not. A whole legend teaches as much as one ordinary fish, and there are no coins, so it is no shortcut past the rivals.
- A legend you have beaten grows along with your own fish (`levelOf` in `src/battle/legend.ts`). For borrowed fish it stays as it was.
