// How strong a fish is overall. Size decides most of it: every total comes from
// the record weight, on a curve that climbs through the river giants and levels
// off for the ocean ones. Top predators get a bonus, and a few fish have a
// special edge that makes them count for more (or less) than their size.

/** log10 of the weight in kilograms -> stat total */
const CURVE: [number, number][] = [[-3.5, 150], [-2, 175], [-1, 215], [0, 290], [1, 380], [2, 470], [3, 545], [4, 585], [4.6, 600]];
export const APEX = 40;

export function sizePower(kg: number): number {
  const x = Math.max(-3.5, Math.min(4.6, Math.log10(kg)));
  const i = Math.max(1, CURVE.findIndex(([a]) => a >= x)), [x0, y0] = CURVE[i - 1], [x1, y1] = CURVE[i];
  return Math.round(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0));
}
type Sized = { kg: number; apex?: boolean; edge?: [number, string] };
export const total = (s: Sized): number => sizePower(s.kg) + (s.apex ? APEX : 0) + (s.edge?.[0] ?? 0);
/** What most fish measure, as a share of the biggest ever caught of their kind. */
export const USUAL = 0.55;
const GAIN = 0.36;
/** Points a fish gains or loses for being big or small for its kind; `k` is its share of the record length. Two thirds of the record weight is worth about a tenth of its total, and that is for life. */
export const sizeBonus = (points: number, k: number): number => Math.round(points * GAIN * (k - USUAL));
/** The stats as written only give the shape; this stretches them to the total the fish deserves. */
export function stretch<T extends number[]>(base: T, to: number): T {
  const k = to / base.reduce((a, b) => a + b, 0);
  const out = base.map((b) => Math.max(5, Math.round(b * k)));
  out[0] += to - out.reduce((a, b) => a + b, 0); // rounding goes to HP
  return out as T;
}
