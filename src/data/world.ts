// The map you walk on. Every water is an area of its own, built from square
// tiles like the maps of handheld games, and every place you can fish there is a
// part of that area. The areas are in maps/, in the order you get to them. One
// letter is one tile of 16 pixels.
//   on land    .  grass        "  tall grass     * +  flowers      #  path
//              ,  sand         :  shingle        =  paved square   w  stone dam
//              k  breakwater   d  planks         S  sign           F  fence
//              T  a tree, two by two             b  bush           O  boulder
//              c  corn         G  farm gate      X  road block     U  rowing boat, three by two
//   houses     H  the farm     C  a cabin        h j  in town      M  tackle shop, all six by five
//   water      ~  water        W  white water    o  boulder        g  weeds under the surface
//              l  lily pads    r  reeds          n m  drowned trees L  log, three long
//              p  broken post  i  thick post with a lantern
//   over it    D  dock         B  bridge         s  stepping stone
//   in some   Y  the other tree of the area              f  fern         E  stump
//   climates  R  cliff            [  bare rock          |  waterfall    -  rails, _  over water
//              t  cypress in the water, u  mangrove, both two by two    y  roots that stick out of it
//              I  ice you walk on  e  a hole in it        J  fishing hut, three by three
//              %  frozen reeds     Z  bank of snow        &  fire         ^  tent, three by two
//              1  snowman          2  sled, two long       3  fish on a rack, two long   4  hole with a flag that tips up
//              5  snowmobile, two long                    6  igloo, three by two       8  log to sit on, two long   9  sled dog
//              a  umbrella, two by two                    z  sandcastle   $  airboat, three by two
//   in the way Q  fallen giant, four by two               N  alligator, three long
//              v  drawbridge standing up, three by three
//   building   A  digger, four by three                   V  cone         P  planks and q  earth, two long
//   site       K  a boat being built, seven by three      !  big board, three by two
//   x  is the gate: what is there depends on the rival (`gate`)
import { creek } from './maps/creek.ts';
import { flats } from './maps/flats.ts';
import { frozen } from './maps/frozen.ts';
import { north } from './maps/north.ts';
import { rainy } from './maps/rainy.ts';
import { river } from './maps/river.ts';
import { swamp } from './maps/swamp.ts';
import { trout } from './maps/trout.ts';
import { lake } from './maps/lake.ts';
import { pier } from './maps/pier.ts';
import { pond } from './maps/pond.ts';
import type { Clime } from '../gfx/tone.ts';

export const TILE = 16;
export type Dir = 'down' | 'up' | 'left' | 'right';
/** A place on the map, in tiles. */
export interface Walk { x: number; y: number; dir: Dir; /** which area; left out in saves from before there was more than one */ area?: string }
export const STEP: Record<Dir, [number, number]> = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
/** left, top, right, bottom, all of them inside */
export type Box = [number, number, number, number];
export type Tree = 'leafy' | 'pine' | 'snowy' | 'giant' | 'aspen' | 'birch' | 'cypress' | 'palm';
export interface Area {
  /** the fishing spot (data/tackle.ts) */
  id: string;
  rows: string[];
  /** Other colours for grass, leaves, water and paths; the first four areas have none. */
  clime?: Clime;
  /** What grows where the map has a T, and a Y. */
  trees?: [Tree, Tree?];
  /** What falls from the sky here, always. */
  sky?: 'rain' | 'snow' | 'sun';
  /** Where you begin when nothing says otherwise. */
  start: Walk;
  /** A part of the area for every place at this water (data/places.ts): where you stand to fish it, and its ground. Land and water belong to the nearest one. */
  places: { id: string; at: Walk; zone: Box }[];
  /** Where today's three anglers stand (battle/anglers.ts), looking at the water, each at another place. */
  people: [Walk, Walk, Walk];
  /** The rival stands in the way out, and goes `aside` once beaten. `look` is an outfit in gfx/walker.ts. */
  rival: Walk & { look: number; aside?: Walk };
  /** Ways out at the edge. You leave when you step on one of the tiles looking `dir`. */
  exits: { to: string; dir: Dir; box: Box }[];
  /** What blocks the way until the rival is beaten: the `x` tiles, row by row, before and after. */
  gate?: { box: Box; shut: string[]; open: string[]; say: string; done: string };
  /** The end of the map as far as it is drawn: people are building there. The first of them tells you where to go from here. */
  end?: { box: Box; say: string; crew: (Walk & { look: number; hammer?: true })[] };
  /** What is written on some signs, by tile. The others tell about the place they stand at. */
  signs?: [x: number, y: number, say: string][];
  /** Where bait turns up. */
  finds: Record<string, [number, number][]>;
  /** What is on the ice of a frozen lake, in tiles: snow [middle, reach], cracks and tracks as lines, a swept rink, and short glints. */
  ice?: { snow: [number, number, number, number][]; cracks: [number, number][][]; rink: [number, number, number, number]; tracks: [number, number][][]; glints: [number, number][] };
  /** How the water moves. */
  flow: { kind: 'still' | 'south' | 'east' | 'sea'; box: Box }[];
  /** Shadows of fish that circle: middle, reach, and how many. Those in a river follow it by themselves. */
  fish: [x: number, y: number, rx: number, ry: number, n: number][];
}
/** In the order you get to them. */
export const AREAS: Area[] = [pond, creek, lake, pier, trout, rainy, north, frozen, river, swamp, flats];
export const AREA: Record<string, Area> = Object.fromEntries(AREAS.map((a) => [a.id, a]));

/** An area as it is now: with the gate shut or open. */
export interface Board { area: Area; rows: string[]; cols: number; open: boolean }
const boards = new Map<string, Board>();
export function board(id: string, open: boolean): Board {
  const area = AREA[id], key = `${id}${open && !!area.gate}`;
  let b = boards.get(key);
  if (!b) {
    const { gate } = area, rows = area.rows.map((r, y) => (gate && y >= gate.box[1] && y <= gate.box[3] ? r.slice(0, gate.box[0]) + (open ? gate.open : gate.shut)[y - gate.box[1]] + r.slice(gate.box[2] + 1) : r));
    boards.set(key, (b = { area, rows, cols: rows[0].length, open: open || !gate }));
  }
  return b;
}
export const inside = (x: number, y: number, [l, t, r, b]: Box): boolean => x >= l && x <= r && y >= t && y <= b;
/** Beyond the edge things go on as they are at the edge. */
export const tile = (b: Board, x: number, y: number): string => b.rows[Math.max(0, Math.min(b.rows.length - 1, y))][Math.max(0, Math.min(b.cols - 1, x))];
const on = (b: Board, x: number, y: number): boolean => x >= 0 && y >= 0 && x < b.cols && y < b.rows.length;
/** Water you can cast into. */
export const wet = (b: Board, x: number, y: number): boolean => on(b, x, y) && '~olrWgnmLpitye4'.includes(tile(b, x, y));
/** Water, also where something lies over it. */
export const under = (b: Board, x: number, y: number): boolean => '~olrWgnmLpiDBstyue|_vN$'.includes(tile(b, x, y));
/** Where the rival stands now. */
export const rivalAt = (b: Board): Walk => (b.open && b.area.rival.aside) || b.area.rival;
/** Somebody stands here: an angler by number, -1 for the rival, or from 10 up those who build. */
export function who(b: Board, x: number, y: number): number | null {
  const { people, end } = b.area, rival = rivalAt(b), here = (p: Walk) => p.x === x && p.y === y, n = people.findIndex(here), m = end ? end.crew.findIndex(here) : -1;
  return n >= 0 ? n : m >= 0 ? 10 + m : rival.x === x && rival.y === y ? -1 : null;
}
/** Can you stand on this tile? */
export const free = (b: Board, x: number, y: number): boolean => on(b, x, y) && '.#"*+DBds,:=wkI-['.includes(tile(b, x, y)) && who(b, x, y) === null;
/** The place this tile belongs to. */
export function placeAt(b: Board, x: number, y: number): string {
  const far = ({ zone: [l, t, r, d] }: Area['places'][number]) => Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - y, 0, y - d));
  return b.area.places.reduce((p, q) => (far(q) < far(p) ? q : p)).id;
}
/** Is this the door of the shop? */
export const shopDoor = (b: Board, x: number, y: number): boolean => tile(b, x, y) === 'M' && tile(b, x, y + 1) !== 'M' && [2, 3].some((k) => tile(b, x - k, y) === 'M' && tile(b, x - k - 1, y) !== 'M');
