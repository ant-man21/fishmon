# Adding an area to the map

Every water can have an area you walk around in. The first eleven are in `src/data/maps/`: pond, creek, lake and pier, then the north road (trout, rainy, north, frozen) and the south road (river, swamp, flats). Which water follows which is `after` in `SPOTS` (`src/data/tackle.ts`), and the map takes it from there: `back` and `onward` in `src/battle/walk.ts`. Levels are fixed (`lv`, with `up` for the rival and `day` for the anglers), about four higher at each water; only the two roads grow with the rivals beaten on the other one (`lvAt` in `src/battle/fishing.ts`). `hard` marks the south road: higher levels and more rare fish. At both ends a harbour is being built, because the owner wants a boat later that opens the rest.

1. **Draw it** in a new file, `src/data/maps/<spot>.ts`, as rows of letters. One letter is a tile of 16 pixels; the list of letters is at the top of `src/data/world.ts`. 36 to 52 tiles each way works well: a phone shows about 16 by 35 upright, 26 by 12 sideways. Trees are two by two and start on even numbers. Compose it: one shape for the water, a clear corner for every place, rows of trees as the frame. No scatter.
2. **Fill in the rest** of the `Area`:
   - `clime`: the colours of grass, leaves, paths and water (`SWAP` in `src/gfx/tone.ts`; leave it out for the plain green of the first areas). `trees`: what a `T` and a `Y` are here. `sky`: `rain`, `snow` or `sun`, always. Take the same climate as in battle there (`climate` in `SPOTS`).
   - `places`: one for each place in `src/data/places.ts`, in the same order, with the tile you stand on to fish it (`at`) and its ground (`zone`).
   - `people`: three tiles by the water, each at another place. `rival`: in the way out, right in front of the gate, with an outfit from `src/gfx/walker.ts`; `aside` is where they step once beaten, off the path.
   - `exits`: the tiles at the edge that lead to the areas before and after it. Boxes that belong together have the same size. Give the area before it an exit to the new one, and swap its `end` for a `gate`.
   - `end`: only where the map stops. A road block, a `crew` of builders (the first one is spoken to and sends you to the list of waters), and what they say.
   - `signs`: what is written on a sign that says more than the name of its place, such as at a fork.
   - `gate`: what bars the way on until the rival is beaten. Put `x` tiles where it is, and say what is there `shut` and `open`.
   - `finds`: tiles for every bait that can be gathered there (`GATHER` in `src/data/tackle.ts`).
   - `flow` and `fish`: how the water moves, and where shadows swim.
3. **Add it** to `AREAS` in `src/data/world.ts`, in the order of the waters.
4. **A new kind of tile** needs a letter in `src/data/world.ts` (can you walk on it, is it water?) and a painter in `src/gfx/land.ts`: a thing that stands up goes in `MAKE` (or `WILD` in `src/gfx/wilds.ts`, where the trees and props of the climates are), ground goes in `paint`. Use only colours from `src/gfx/tone.ts`, light from the upper left, flat shades and the dark outline.
5. **Check it**: `node --test tests/walk.test.ts` finds half trees, places nobody can reach, a gate that can be walked around and bait behind a tree. Then `npm run build` and `npm run test:smoke -- --shots map-portrait map-landscape roads-portrait roads-landscape` (`roads` walks both roads; add your area to its list), and look at it upright, sideways and at night.
