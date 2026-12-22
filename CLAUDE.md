# Fishmon

Turn-based battles between real fish, in the style of third-generation handheld monster games. Plays in a phone browser and installs to the home screen.

## What the owner asked for

- Only fish, all real species, salt and fresh water. 250 now, and **eventually all of them**, so adding fish must stay repeatable (docs/ADDING_FISH.md).
- Types and moves come from real fish biology. Moves may be fantasy, but each is inspired by something fish do, and its `real` line says what.
- Gen-3 style pixel art, full battles and a Fishdex. **No evolutions**: players replace weak fish with better ones they catch.
- **Catching is a big component**: where, bait and lures, time of day, all true to life.
- **Natural bait is easy, lures take skill**: worked as in real life, pops and pauses for a jerkbait or fluke, a straight retrieve for a swimbait. Lures come in sizes: a bigger one gets fewer bites, from potentially better fish.
- **Later: more real fishing.** The on-screen helpers go away over time and fishing gets closer to the real thing, while rarer fish get easier to land than now. Not started.
- The art style is loved as it is: arcade, like handheld games of generations 3 to 5, with rich detail and lively animation. Fishing is always seen side-on with the water cut open. The map and the battles are in the same style, and new screens should be too. **Battles** have a calm, flat floor in each spot's colour and clean round platforms: rocky or busy floors were turned down. **The map** must feel like a handheld monster game, not a farming game: square tiles, flat colours, the same tree in rows, walking tile by tile. Its sprites must belong together, so they share one palette, one light and one outline. **Scenery is composed, not scattered**: stones, dead wood and floors are drawn and placed by hand. Random scatter and even rows, which look like a grid, were turned down.
- **Size decides strength**, on a curve that flattens for giants. Apex predators get a bonus, and a special trait (a puffer's spines) can lift a small fish. A guppy or goldfish is close to worthless. A big tuna should be good enough against a shark when types and moves line up.
- Rivals work like gyms, with hand-picked teams that fit the place: the first leads with a bass and has a pike as its ace. They are **hard on purpose**. The random battles in between are easier: three anglers a day at each water, with fish that can be caught there.
- **Each water has several places**, such as open, weedy, rocky and timber, each with its own art and its own fish.
- **Hooks and bait must matter.** Every hook fixes one thing and costs another. **Nothing is endless**, worms included: bait is dug or caught at the water, bought, or made from old fish. Plastics are torn up by the fish they catch; hard lures last until the line breaks; both are bought. Beating a rival puts new tackle in the shop and pays for some of it. **Nobody may ever get stuck**: worms can be dug at every fresh water at any time, and the net is free.
- **One rod, only upgrades**: the owner does not want to manage rods. Each step casts farther for about 1% more bites and brings rarer and deeper fish within reach. The first rod must still get bites at every place.
- **Choosing tackle goes in steps**: the bait or lure first, then the hook. A lure that comes with its own hooks is never asked for one.
- **Weeds come after the cast**: they stay on the hook, almost nothing bites, and they are picked off once the line is in (or left on). How many a lure picks up depends on how it is worked. A snag on rocks or wood still stops the cast.
- **The net is its own game**, not a rod with other words: fish you can see, steered slowly, scooped from below.
- **Fish must fit their place**, not only their water: no Atlantic salmon in a western canyon.
- Only random battles even fish out, by level. Everywhere else size counts.
- The type and move names are new to every player, so screens should help them learn.
- **The game lives in the menus for now.** The map is a placeholder and a test ground for walking around: anglers to battle, rustling grass with bait. The owner may give details for a real map later, so keep it easy to fill. No story. Ideas that are not decided yet: weather (wanted, but later), legendary fish with names of their own, own rigs, more lures (spoon, ned, Alabama).
- Played on an iPhone from the home screen, upright and sideways.

## Map

- `src/data/`: types (with a reason for each matchup), moves, abilities, items, `tackle.ts` (spots, rivals, baits, hooks, rods, what can be gathered and bought, times), `places.ts` (the places at each water, and what their cover does to a hook), `power.ts` (weight to strength), and `world.ts` (the map as rows of letters, one letter per tile; where you stand to fish a spot; where people and bait are), and one file per fish family in `fish/`. Data only.
- `src/art/`: turns an `ArtSpec` into sprites. `render.ts` is a small 3D renderer that outputs pixel art; there are no image files.
- `src/battle/`: rules without drawing. `engine.ts` is a generator that yields events and asks for choices. Same seed and same choices give the same battle; saves depend on that. `fishing.ts` (bites, places, hooks, the fight, the tank, rivals), `foul.ts` (weeds and snags), `net.ts` (the dip net), `bag.ts` (bait, coins, the shop, old fish, gathering), `anglers.ts` (who is at the water today, and prizes), `lure.ts` (how a lure is worked, from the `action` in `tackle.ts`), `walk.ts` (where you can walk, and the way there), `ai.ts`, `teams.ts`, `streak.ts`. `levels.ts` is written by `npm run balance -- --tune`.
- `src/gfx/`: canvas toolkit: `ui.ts` (input, buttons, safe areas), `font.ts`, `sprites.ts` (worker and cache), `backdrop.ts` (the water of a battle or a Fishdex page: a spot's scenery from below). For the map: `land.ts` (one palette `P` and a painter for every tile and thing, run in small steps while the title shows; a new kind of tile needs a letter in `world.ts` and a painter in `MAKE`) and `walker.ts`. For fishing: `pix.ts` (a pixel painter: lit blobs, tones, dithering), `scenery.ts` (paints a place once per time of day; battles use it too), `looks.ts` and `places.ts` (the recipe for each place; a new place needs one), `stone.ts` and `nature.ts` (stones, ledges, dead trees, logs, plants), all drawn by hand, `foul.ts` (weeds on the line and from close by, the snag), `net.ts` (the net and its bag), `shore.ts` (what moves on top: waves, plants, wildlife, lights, the angler; also tackle icons), `splash.ts` (drops, rings, bubbles).
- `src/scenes/`: one file per screen. `stage.ts` has the move animations, `water.ts` the fishing, `tackle.ts` the tackle box in two steps, `shop.ts`, `gather.ts`, `rivals.ts` everyone to battle at a water, `angler.ts` the waters, the fish that live there and your tank, `world.ts` the map.
- `scripts/`: `sheet`, `balance`, `streaks`, `ladder`, `economy`, `new-fish`, `icons`, `smoke.cjs`.

## Working here

- No runtime dependencies. Imports end in `.ts`, and Node runs the scripts and tests directly.
- The canvas uses whole-number pixel scaling. Text is drawn with the bitmap fonts in `font.ts`; add missing characters there.
- Before calling a change done: `npm test`, `npm run build`, `npm run test:smoke` (name parts to run them side by side: `node scripts/smoke.cjs waters-portrait lure-portrait`). Look at screenshots for anything visual (`npm run test:smoke -- --shots`), upright and sideways.
- After changing stats, types or moves, or adding fish, run `npm run balance -- --tune`. After changing XP or streak rules, run `node scripts/streaks.ts`. After changing rivals, anglers or levels, run `node scripts/ladder.ts 15 pond creek` (a few spots at a time): against a rival, fresh fish should mostly lose, and win about half the time after three anglers. `up` in `tackle.ts` sets it. After changing prices, prizes or what bait catches, run `node scripts/economy.ts`: three made-up players, what they earn, spend and lose at each water, and their rod: an average one should have the rod of a water (`rod` in `SPOTS`) about when they get there.
- Fish facts must be true. Look them up.
- `icons/` is drawn by `node scripts/icons.ts`.
- `.github/workflows/deploy.yml` tests and publishes `main` to GitHub Pages.
