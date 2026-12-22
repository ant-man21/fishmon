// Walking on the map, tile by tile: what is solid, how to get somewhere, and
// where you can fish. No drawing here.
import { COLS, LANDING, PEOPLE, ROWS, START, STEP, taken, tile, waterOf, wet, type Dir, type Walk } from '../data/world.ts';

const DIRS: Dir[] = ['down', 'up', 'left', 'right'];
/** Can you stand on this tile? */
export const free = (x: number, y: number): boolean => '.#"*+DB'.includes(tile(x, y)) && !taken(x, y);
/** Somebody right in front of you: the spot they fish, and which of the three they are. */
export function meets(p: Walk): { spot: string; n: number } | null {
  const x = p.x + STEP[p.dir][0], y = p.y + STEP[p.dir][1];
  for (const [spot, l] of Object.entries(PEOPLE)) { const n = l.findIndex((q) => q.x === x && q.y === y); if (n >= 0) return { spot, n }; }
  return null;
}

/** The way from one tile to another, step by step, with as few turns as it takes. When there is no way, it leads to the nearest tile that can be reached. */
export function route(from: { x: number; y: number }, x: number, y: number): Dir[] {
  const cost = new Int32Array(COLS * ROWS.length).fill(-1), at = (a: number, b: number) => b * COLS + a, queue: [number, number][] = [[from.x, from.y]];
  cost[at(from.x, from.y)] = 0;
  let end = [from.x, from.y], best = 1e9;
  for (const [cx, cy] of queue) {
    const c = cost[at(cx, cy)], far = Math.hypot(cx - x, cy - y) + c * 0.001;
    if (far < best) { best = far; end = [cx, cy]; }
    for (const d of DIRS) { const nx = cx + STEP[d][0], ny = cy + STEP[d][1]; if (free(nx, ny) && cost[at(nx, ny)] < 0) { cost[at(nx, ny)] = c + 1; queue.push([nx, ny]); } }
  }
  const out: Dir[] = [];
  for (let [cx, cy] = end; cost[at(cx, cy)] > 0;) {
    const ok = (d: Dir) => { const px = cx - STEP[d][0], py = cy - STEP[d][1]; return free(px, py) || (px === from.x && py === from.y) ? cost[at(px, py)] === cost[at(cx, cy)] - 1 : false; }, d = out[0] && ok(out[0]) ? out[0] : DIRS.find(ok)!;
    out.unshift(d); cx -= STEP[d][0]; cy -= STEP[d][1];
  }
  return out;
}
/** Water right next to you: which spot, and which way to face. The way you look counts first. */
export function shore(p: Walk): { spot: string; dir: Dir } | null {
  for (const dir of [p.dir, ...DIRS]) { const x = p.x + STEP[dir][0], y = p.y + STEP[dir][1]; if (wet(x, y)) return { spot: waterOf(x), dir }; }
  return null;
}
/** Where you are when the map opens. Coming from a spot you did not walk to, you stand at its water. */
export function arrive(saved: Walk | undefined, from = ''): Walk {
  const land = LANDING[from], p = saved && free(saved.x, saved.y) ? saved : land ?? START;
  return { ...(land && shore(p)?.spot !== from ? land : p) };
}
