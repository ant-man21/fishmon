// Walking on the map, tile by tile: what is solid, how to get somewhere, where
// you can fish, and how one area leads to the next. No drawing here.
import { AREA, AREAS, STEP, board, free, inside, placeAt, wet, who, type Area, type Board, type Dir, type Walk } from '../data/world.ts';
import { SPOT_BY } from '../data/tackle.ts';
import { isOpen, type Angler } from './fishing.ts';

const DIRS: Dir[] = ['down', 'up', 'left', 'right'], BACK: Record<Dir, Dir> = { down: 'up', up: 'down', left: 'right', right: 'left' };
type P = { x: number; y: number };
/** The areas next door: the way you came, and the ways on, which there can be two of. */
export const back = (id: string): Area[] => SPOT_BY[id].after.map((s) => AREA[s]).filter(Boolean);
export const onward = (id: string): Area[] => AREAS.filter((q) => SPOT_BY[q.id].after.includes(id));
/** An area the way this player finds it: beating the rival opens the way on. */
export function boardOf(a: Angler, id: string): Board { const next = onward(id); return board(id, !next.length || next.some((q) => isOpen(a, q.id))); }
/** Somebody right in front of you: an angler by number, or -1 for the rival. */
export const meets = (b: Board, p: Walk): number | null => who(b, p.x + STEP[p.dir][0], p.y + STEP[p.dir][1]);

/** Somebody next to you on any side, whoever you look at first, and which way they are. */
export function beside(b: Board, p: Walk): { n: number; dir: Dir } | null {
  for (const dir of [p.dir, ...DIRS]) { const n = meets(b, { ...p, dir }); if (n !== null) return { n, dir }; }
  return null;
}
/** Which way you look when you get to where you were going: at whoever you walked up to, at the water when that is what was tapped, and else at somebody next to you. */
export function facing(b: Board, p: Walk, goal: P): Dir {
  const dx = goal.x - p.x, dy = goal.y - p.y, to: Dir = !dx && !dy ? p.dir : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  if (Math.abs(dx) + Math.abs(dy) === 1 && who(b, goal.x, goal.y) !== null) return to;
  const water = shore(b, p), near = beside(b, p);
  return water && wet(b, goal.x, goal.y) ? water : near ? near.dir : water && !free(b, goal.x, goal.y) ? water : to;
}

/** The way from one tile to another, step by step, with as few turns as it takes. When there is no way, it leads to the nearest tile that can be reached. */
export function route(b: Board, from: P, x: number, y: number): Dir[] {
  const cost = new Int32Array(b.cols * b.rows.length).fill(-1), at = (c: number, r: number) => r * b.cols + c, queue: [number, number][] = [[from.x, from.y]];
  cost[at(from.x, from.y)] = 0;
  let end = [from.x, from.y], best = 1e9;
  for (const [cx, cy] of queue) {
    const c = cost[at(cx, cy)], far = Math.hypot(cx - x, cy - y) + c * 0.001;
    if (far < best) { best = far; end = [cx, cy]; }
    for (const d of DIRS) { const nx = cx + STEP[d][0], ny = cy + STEP[d][1]; if (free(b, nx, ny) && cost[at(nx, ny)] < 0) { cost[at(nx, ny)] = c + 1; queue.push([nx, ny]); } }
  }
  const out: Dir[] = [];
  for (let [cx, cy] = end; cost[at(cx, cy)] > 0;) {
    const ok = (d: Dir) => { const px = cx - STEP[d][0], py = cy - STEP[d][1]; return free(b, px, py) || (px === from.x && py === from.y) ? cost[at(px, py)] === cost[at(cx, cy)] - 1 : false; }, d = out[0] && ok(out[0]) ? out[0] : DIRS.find(ok)!;
    out.unshift(d); cx -= STEP[d][0]; cy -= STEP[d][1];
  }
  return out;
}
/** Which way the water is, if it is right next to you. The way you look counts first. */
export function shore(b: Board, p: Walk): Dir | null { return [p.dir, ...DIRS].find((d) => wet(b, p.x + STEP[d][0], p.y + STEP[d][1])) ?? null; }
/** The way out you are about to take: you stand at the edge and look over it. */
export const leads = (b: Board, p: Walk): Area['exits'][number] | null => b.area.exits.find((e) => e.dir === p.dir && inside(p.x, p.y, e.box)) ?? null;
/** The first step into an area when you come from the one next to it, as far along the edge as you were. */
export function enter(to: string, from: string, p?: P): Walk {
  const e = AREA[to].exits.find((q) => q.to === from), l = AREA[from].exits.find((q) => q.to === to);
  if (!e || !l) return { ...AREA[to].start, area: to };
  const [x0, y0, x1, y1] = e.box;
  return { x: Math.min(x1, x0 + Math.max(0, p ? p.x - l.box[0] : 0)), y: Math.min(y1, y0 + Math.max(0, p ? p.y - l.box[1] : 0)), dir: BACK[e.dir], area: to };
}
/** Where you are when the map opens. Coming from a water you did not walk to, you stand at the place you fished. */
export function arrive(a: Angler, from = ''): Walk {
  const p = a.walk, far = AREAS.filter((q) => isOpen(a, q.id)).at(-1)!.id; // never walked: where you last fished, or as far as the map goes
  const id = AREA[from] ? from : !p ? (AREA[a.spot] && isOpen(a, a.spot) ? a.spot : far) : p.area && AREA[p.area] && isOpen(a, p.area) ? p.area : AREAS[0].id, b = boardOf(a, id), mine = p?.area === id && free(b, p.x, p.y) ? p : null;
  if (!AREA[from]) return { ...(mine ?? b.area.start), area: id };
  const want = b.area.places.find((q) => q.id === a.place?.[from]) ?? b.area.places[0];
  return { ...(mine && shore(b, mine) && placeAt(b, mine.x, mine.y) === want.id ? mine : want.at), area: id };
}
