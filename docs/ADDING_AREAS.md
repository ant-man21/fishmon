# Adding an area to the map

Every water can have an area you walk around in. The first four are in `src/data/maps/`: pond, creek, lake and pier. The next one is Mountain Stream (`trout`).

1. **Draw it** in a new file, `src/data/maps/<spot>.ts`, as rows of letters. One letter is a tile of 16 pixels; the list of letters is at the top of `src/data/world.ts`. 36 to 44 tiles each way works well: a phone shows about 16 by 35 upright, 26 by 12 sideways. Trees are two by two and start on even numbers. Compose it: one shape for the water, a clear corner for every place, rows of trees as the frame. No scatter.
2. **Fill in the rest** of the `Area`:
   - `places`: one for each place in `src/data/places.ts`, in the same order, with the tile you stand on to fish it (`at`) and its ground (`zone`).
   - `people`: three tiles by the water, each at another place. `rival`: in the way out, right in front of the gate, with an outfit from `src/gfx/walker.ts`; `aside` is where they step once beaten, off the path.
   - `exits`: the tiles at the edge that lead to the areas before and after it. Give the area before it an exit back, and take away its `end`.
   - `gate`: what bars the way on until the rival is beaten. Put `x` tiles where it is, and say what is there `shut` and `open`.
   - `finds`: tiles for every bait that can be gathered there (`GATHER` in `src/data/tackle.ts`).
   - `flow` and `fish`: how the water moves, and where shadows swim.
3. **Add it** to `AREAS` in `src/data/world.ts`, in the order of the waters.
4. **A new kind of tile** needs a letter in `src/data/world.ts` (can you walk on it, is it water?) and a painter in `src/gfx/land.ts`: a thing that stands up goes in `MAKE`, ground goes in `paint`. Use only colours from `src/gfx/tone.ts`, light from the upper left, flat shades and the dark outline.
5. **Check it**: `node --test tests/walk.test.ts` finds half trees, places nobody can reach, a gate that can be walked around and bait behind a tree. Then `npm run build` and `npm run test:smoke -- --shots map-portrait map-landscape`, and look at it upright, sideways and at night.
