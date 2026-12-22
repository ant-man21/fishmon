// Walking on the map: what is solid, how to get somewhere, and where you can fish.
// No drawing here.
import { DECKS, FOOT, LANDING, MAP, START, THINGS, depth, waterOf, type Dir, type Walk } from '../data/world.ts';

/** The map is searched in squares this big. */
const CELL = 8, COLS = MAP.w / CELL, ROWS = MAP.h / CELL;
const STEP: Record<Dir, [number, number]> = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
const onDeck = (x: number, y: number): boolean => DECKS.some((d) => x >= d.x && x <= d.x + d.w && y >= d.y + 3 && y <= d.y + d.h);

/** Room for your feet, in squares of two pixels, worked out once. */
const FW = MAP.w / 2, FH = MAP.h / 2;
let room: Uint8Array | null = null;
function map(): Uint8Array {
  if (room) return room;
  room = new Uint8Array(FW * FH);
  for (let j = 15; j < FH - 4; j++) for (let i = 5; i < FW - 5; i++) { const x = i * 2 + 1, y = j * 2 + 1; if (depth(x, y) < -4 || onDeck(x, y)) room[j * FW + i] = 1; }
  for (const t of THINGS) { const f = FOOT[t.kind]; if (f) for (let j = Math.floor((t.y - f[1]) / 2); j < (t.y + 3) / 2; j++) for (let i = Math.floor((t.x - f[0] - 4) / 2); i < (t.x + f[0] + 4) / 2; i++) if (i >= 0 && j >= 0 && i < FW && j < FH && !onDeck(i * 2 + 1, j * 2 + 1)) room[j * FW + i] = 0; }
  return room;
}
/** Can you stand here? */
export function free(x: number, y: number): boolean { return x >= 0 && y >= 0 && x < MAP.w && y < MAP.h && map()[Math.floor(y / 2) * FW + Math.floor(x / 2)] === 1; }
let grid: Uint8Array | null = null;
const mid = (i: number): [number, number] => [(i % COLS) * CELL + CELL / 2, Math.floor(i / COLS) * CELL + CELL / 2];
const cells = (): Uint8Array => (grid ??= Uint8Array.from({ length: COLS * ROWS }, (_, i) => +free(...mid(i))));
const NEXT = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
/** Nothing in the way on a straight line? */
function clear(a: [number, number], b: [number, number]): boolean {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
  for (let i = 1; i <= n; i++) if (!free(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false;
  return true;
}

/** The way from one place to another, bend by bend. When there is no way, it leads to the nearest place that can be reached. */
export function route(from: { x: number; y: number }, x: number, y: number): [number, number][] {
  const ok = cells(), start: [number, number] = [from.x, from.y];
  let s = Math.floor(from.y / CELL) * COLS + Math.floor(from.x / CELL);
  if (!ok[s]) { let best = 1e9; for (let i = 0; i < ok.length; i++) if (ok[i]) { const [cx, cy] = mid(i), d = Math.hypot(cx - from.x, cy - from.y); if (d < best) { best = d; s = i; } } }
  const cost = new Float32Array(ok.length).fill(1e9), back = new Int32Array(ok.length).fill(-1), queue: number[][] = [[s]];
  cost[s] = 0;
  for (let q = 0; q < queue.length; q++) for (const i of queue[q] ?? []) { // rings of equal cost, in fifths of a square
    if (Math.round(cost[i] * 5) !== q) continue;
    const cx = i % COLS, cy = Math.floor(i / COLS);
    for (const [dx, dy] of NEXT) {
      const nx = cx + dx, ny = cy + dy, n = ny * COLS + nx;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || !ok[n]) continue;
      const c = cost[i] + (dx && dy ? 1.4 : 1);
      if (c < cost[n] - 0.01 && clear(mid(i), mid(n))) { cost[n] = c; back[n] = i; (queue[Math.round(c * 5)] ??= []).push(n); }
    }
  }
  let end = s, best = 1e9;
  for (let i = 0; i < ok.length; i++) if (cost[i] < 1e9) { const [cx, cy] = mid(i), d = Math.hypot(cx - x, cy - y) + cost[i] * 0.002; if (d < best) { best = d; end = i; } }
  const pts: [number, number][] = [];
  for (let i = end; i !== -1; i = back[i]) pts.unshift(mid(i));
  if (free(x, y) && clear(pts.at(-1)!, [x, y])) pts.push([x, y]);
  // cut the corners that need no going round
  const out: [number, number][] = [];
  let at = start;
  for (let i = 0; i < pts.length;) { let j = pts.length - 1; while (j > i && !clear(at, pts[j])) j--; out.push(pts[j]); at = pts[j]; i = j + 1; }
  return out;
}

/** One step by arrow keys: along a wall you slide. */
export function slide(p: Walk, dx: number, dy: number): void {
  if (dx && free(p.x + dx, p.y)) p.x += dx;
  if (dy && free(p.x, p.y + dy)) p.y += dy;
}
/** Water within casting reach: which spot, and which way to face. The way you look counts first. */
export function shore(p: Walk): { spot: string; dir: Dir } | null {
  for (const dir of [p.dir, 'right', 'down', 'left', 'up'] as Dir[]) for (let k = 10; k <= 24; k += 2) {
    const x = p.x + STEP[dir][0] * k, y = p.y + STEP[dir][1] * k;
    if (depth(x, y) > 3 && !onDeck(x, y)) return { spot: waterOf(x), dir };
  }
  return null;
}
/** Where you are when the map opens. Coming from a spot you did not walk to, you stand at its water. */
export function arrive(saved: Walk | undefined, from = ''): Walk {
  const land = LANDING[from], p = saved && free(saved.x, saved.y) ? saved : land ?? START;
  return { ...(land && shore(p)?.spot !== from ? land : p) };
}
