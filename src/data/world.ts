// The map you walk on: a farm, a pond and a river, built from square tiles like
// the maps of handheld games. One letter is one tile of 16 pixels.
//   .  grass          T  a tree, two by two     #  path         ~  water
//   "  tall grass     * +  flowers              b  bush         F  fence
//   D  dock           B  bridge                 H  the house    c  corn
//   S  sign           o  boulder, l  lily pads and r  reeds, all in the water
export const TILE = 16;
export const ROWS = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT~~~~~.TTTTTTTT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT~~~~~.TTTTTTTT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT~~~~~.TTTTTTTT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT~~~o~.TTTTTTTT',
  'TTTTTTTT..........TTTTTTTTTTTT~~~~~.TTTTTTTT',
  'TTTTTTTT..........TTTTTTTTTTTT~~~~~.TTTTTTTT',
  'TTTTTT...HHHHHH...........TT..~~~~~...TTTTTT',
  'TTTTTT...HHHHHH...ccccccccTT..~~~~~...TTTTTT',
  'TTTT.....HHHHHH...cccccccc....~~o~~.....TTTT',
  'TTTT.....HHHHHH...cccccccc....~~~~~.....TTTT',
  'TTTT....bHHHHHHb..cccccccc.....~~~~~..TTTTTT',
  'TTTT....+**##**+...............~~~o~..TTTTTT',
  'TTTT.......##S...FFFFFFFFFF....~~~~~..TTTTTT',
  'TTTT.......##..................~~~~~..TTTTTT',
  'TTTT..########################BBBBBBB##.TTTT',
  'TTTT..########################BBBBBBB##.TTTT',
  'TTTT..##..................##S..~~~~~.##.TTTT',
  'TTTT..##b**+b.........""".##.b.~~~~~.##.TTTT',
  'TTTT..##........+**...""".##.b.~oo~~.##"TTTT',
  'TTTT..##..................##...~~~~~.##"TTTT',
  'TTTT..##....rrr~~~~~r.....##...~~~~~.##"TTTT',
  'TTTT..##...r~~~~~~~~~r..*+##..~~~~~~.##"TTTT',
  'TTTT..##..~~~l~~~~~~~~r.*+##..~~~~~~"##"TTTT',
  'TTTT..##S.~~~~~~~~~l~~r...##..~~~~~~"##"TTTT',
  'TTTT..##..~~~~~~~~~~~~~...##..~~~~o~"##"TTTT',
  'TTTT..##DDDDDD~~~~~~~~~...##..~~~~~~"##.TTTT',
  'TTTT..##..~~~~~~~~~~~~~.b.##..~~~~~~"##.TTTT',
  'TTTT..##..~~~~~~~~l~l~~.b.##..~o~~~~.##.TTTT',
  'TTTT..##..r~~~~~~l~l~~r...##..~~~~~~.##*TTTT',
  'TTTT..##...r~~l~~~~~~r."".##..~~~~~~.##*TTTT',
  'TTTT..##....r~~~~~rr..."".##.~~~~~~..##+TTTT',
  'TTTT..##+*............."".##.~~~~~~.*##.TTTT',
  'TTTT..##+*......++........##.~~~~~~.+##.TTTT',
  'TTTT..######################.~~~o~~..##.TTTT',
  'TTTT..######################.~~~~~~..##.TTTT',
  'TTTT......................##.~~~~~~..##.TTTT',
  'TTTTTT..."""""".""""......##*~~~~~~.....TTTT',
  'TTTTTT..."""""".""""......##+~~~~~~..b..TTTT',
  'TTTTTTTTTT........TTTTTTTT...~o~~~~.TTTTTTTT',
  'TTTTTTTTTT........TTTTTTTT...~~~~~~.TTTTTTTT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT.~~~~o~.TTTTTTTT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT.~~~~~~.TTTTTTTT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT.~~~~~~.TTTTTTTT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT.~~~~~~.TTTTTTTT',
];
export const COLS = ROWS[0].length;
export type Dir = 'down' | 'up' | 'left' | 'right';
/** A place on the map, in tiles. */
export interface Walk { x: number; y: number; dir: Dir }
export const STEP: Record<Dir, [number, number]> = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
/** Where a new player begins. */
export const START: Walk = { x: 11, y: 13, dir: 'down' };
/** The fishing spots that are on the map, and where you stand when you did not walk there. */
export const LANDING: Record<string, Walk> = { pond: { x: 13, y: 25, dir: 'right' }, creek: { x: 29, y: 25, dir: 'right' } };

/** Where today's anglers stand at each spot (battle/anglers.ts), looking at the water. */
export const PEOPLE: Record<string, Walk[]> = {
  pond: [{ x: 9, y: 22, dir: 'right' }, { x: 15, y: 31, dir: 'up' }, { x: 23, y: 24, dir: 'left' }],
  creek: [{ x: 30, y: 18, dir: 'right' }, { x: 36, y: 20, dir: 'left' }, { x: 28, y: 31, dir: 'right' }],
};
const stands = new Set(Object.values(PEOPLE).flat().map((p) => `${p.x},${p.y}`));
export const taken = (x: number, y: number): boolean => stands.has(`${x},${y}`);
/** Where bait turns up: tall grass that rustles, the edge of the cornfield, and damp ground by the pond. */
export const FINDS: Record<string, [number, number][]> = { cricket: [[23, 30], [10, 36], [18, 37]], corn: [[21, 11], [24, 11], [18, 11]], worm: [[9, 21], [24, 25], [9, 28]] };

/** Beyond the edge the woods go on. */
export const tile = (x: number, y: number): string => ROWS[y]?.[x] ?? 'T';
export const wet = (x: number, y: number): boolean => '~olr'.includes(tile(x, y));
/** Water with a deck over it still counts as water for the painter. */
export const under = (x: number, y: number): boolean => wet(x, y) || (tile(x, y) === 'D' && x >= 10) || (tile(x, y) === 'B' && x > 30 && x < 36);
/** The fishing spot this water belongs to. */
export const waterOf = (x: number): string => (x < 26 ? 'pond' : 'creek');
/** The name on the sign that slides in when you walk somewhere new. */
export const placeAt = (x: number, y: number): string => (x >= 28 ? 'Rocky Creek' : y > 18 && x < 25 ? 'Farm Pond' : y < 16 ? "Joey's Farm" : '');
