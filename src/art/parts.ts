// Shorthand for writing fish. See docs/ADDING_FISH.md.
import type { ArtSpec, Curve, Extra, Fin, Pattern } from './spec.ts';

/** A body profile given at seven stations: snout, .08, .2, .4, .6, .8 and the tail root. */
export const S = (a: number, b: number, c: number, d: number, e: number, f: number, g: number): Curve =>
  [[0, a], [0.08, b], [0.2, c], [0.4, d], [0.6, e], [0.8, f], [1, g]];
/** Evenly spaced points. */
export const even = (...v: number[]): Curve => v.map((y, i) => [v.length === 1 ? 0 : i / (v.length - 1), y]);

type O = Partial<Fin>;
export const top = (u0: number, u1: number, h: number[], col: string, o: O = {}): Fin => ({ at: 'top', u: [u0, u1], h: even(...h), col, sweep: 0.45, ...o });
export const bot = (u0: number, u1: number, h: number[], col: string, o: O = {}): Fin => ({ at: 'bot', u: [u0, u1], h: even(...h), col, sweep: 0.5, ...o });
/** h runs from the bottom lobe to the top lobe */
export const tail = (span: number, h: number[], col: string, o: O = {}): Fin => ({ at: 'tail', span, h: even(...h), col, ...o });
export const pec = (u: number, v: number, len: number, col: string, o: O = {}): Fin =>
  ({ at: 'side', u: [u, u + 0.04], v, h: even(len, len * 0.95, len * 0.65), out: 0.35, lift: -0.22, fan: 0.7, col, ...o });
export const pelv = (u: number, len: number, col: string, o: O = {}): Fin =>
  ({ at: 'side', u: [u, u + 0.05], v: -0.85, h: even(len, len * 0.5), out: 0.2, lift: -0.6, fan: 0.2, col, ...o });
/** Shark-style pectoral wings. */
export const wing = (u: number, len: number, col: string, o: O = {}): Fin =>
  ({ at: 'side', u: [u, u + 0.11], v: -0.55, h: [[0, len], [0.35, len * 0.62], [1, len * 0.12]], out: 0.72, lift: -0.34, sweep: 0.55, fan: 0, col, ...o });

/** The fins most sharks share: two on the back, one below, wings and a long upper tail lobe. `at` and `h` place the big one. */
export function sharkFins(col: string, o: { at?: number; h?: number; second?: number; wings?: number; span?: number; low?: string; edge?: string } = {}): Fin[] {
  const { at = 0.36, h = 0.14, second = 0.045, wings = 0.2, span = 0.34, low = col, edge } = o, tip: O = edge ? { edge, edgeW: 0.3 } : {}, small = [second * 0.7, second, second * 0.4];
  return [
    top(at, at + 0.13, [h * 0.35, h, h * 0.35], col, { sweep: 0.75, ...tip }), top(0.76, 0.82, small, col, { sweep: 0.8, ...tip }), bot(0.76, 0.82, small, low, { sweep: 0.8, ...tip }),
    tail(span, [0.13, 0.1, 0.04, 0.05, 0.19, 0.27], col, { lift: 0.06, ...tip }), wing(0.25, wings, col, tip),
    { at: 'side', u: [0.58, 0.63], v: -0.8, h: [[0, 0.07], [1, 0.02]], out: 0.5, lift: -0.5, fan: 0, col: low },
  ];
}

// Body outlines to start from, as shares of the greatest height and width.
const SHAPES = {
  bass: [[0.18, 0.5, 0.78, 1, 0.85, 0.5, 0.3], [0.3, 0.65, 0.85, 1, 0.82, 0.46, 0.27], [0.4, 0.8, 1, 0.96, 0.7, 0.36, 0.18]],
  trout: [[0.18, 0.5, 0.79, 1, 0.82, 0.5, 0.36], [0.23, 0.54, 0.81, 1, 0.85, 0.5, 0.35], [0.3, 0.7, 0.94, 1, 0.76, 0.41, 0.21]],
  disc: [[0.1, 0.42, 0.78, 1, 0.84, 0.4, 0.2], [0.1, 0.36, 0.74, 1, 0.86, 0.38, 0.2], [0.24, 0.62, 0.95, 1, 0.72, 0.38, 0.17]],
  drum: [[0.2, 0.58, 0.9, 1, 0.75, 0.42, 0.28], [0.3, 0.62, 0.84, 0.94, 0.76, 0.42, 0.27], [0.36, 0.76, 1, 0.98, 0.7, 0.36, 0.18]],
  cat: [[0.2, 0.54, 0.88, 1, 0.8, 0.54, 0.35], [0.24, 0.56, 0.88, 1, 0.84, 0.52, 0.32], [0.5, 0.83, 1, 0.88, 0.62, 0.33, 0.15]],
  pike: [[0.18, 0.35, 0.7, 1, 1, 0.82, 0.45], [0.28, 0.44, 0.75, 1, 1, 0.75, 0.44], [0.46, 0.58, 0.85, 1, 0.92, 0.62, 0.25]],
  tuna: [[0.12, 0.48, 0.8, 1, 0.77, 0.32, 0.1], [0.14, 0.52, 0.84, 1, 0.77, 0.32, 0.1], [0.17, 0.62, 0.92, 1, 0.71, 0.29, 0.13]],
  shark: [[0.1, 0.52, 0.85, 1, 0.74, 0.38, 0.2], [0.1, 0.54, 0.9, 1, 0.68, 0.32, 0.17], [0.18, 0.73, 1, 1, 0.68, 0.32, 0.16]],
  eel: [[0.36, 0.8, 1, 1, 0.85, 0.57, 0.16], [0.36, 0.8, 1, 0.97, 0.78, 0.5, 0.16], [0.48, 0.87, 1, 0.96, 0.74, 0.48, 0.17]],
  cod: [[0.25, 0.6, 0.9, 1, 0.7, 0.4, 0.22], [0.3, 0.65, 0.95, 1, 0.66, 0.36, 0.2], [0.35, 0.75, 1, 0.95, 0.6, 0.3, 0.14]],
  flat: [[0.12, 0.48, 0.8, 1, 0.84, 0.44, 0.22], [0.14, 0.48, 0.8, 1, 0.84, 0.44, 0.2], [0.36, 0.71, 0.95, 1, 0.83, 0.48, 0.29]],
  /** a huge head that tapers away: toadfish, wolffish, viperfish */
  head: [[0.45, 0.85, 1, 0.86, 0.6, 0.36, 0.2], [0.5, 0.88, 1, 0.84, 0.56, 0.33, 0.18], [0.5, 0.9, 1, 0.75, 0.45, 0.25, 0.12]],
} as const;
/** An outline from the list above: greatest half-height, half-width, and depth below the centre line if it differs. */
export function body(k: keyof typeof SHAPES, h: number, w: number, below = h): { top: Curve; bot: Curve; wid: Curve } {
  const U = [0, 0.08, 0.2, 0.4, 0.6, 0.8, 1], c = (row: readonly number[], m: number): Curve => row.map((y, i) => [U[i], +(y * m).toFixed(4)]), [t, b, z] = SHAPES[k];
  return { top: c(t, h), bot: c(b, below), wid: c(z, w) };
}

// Skin patterns, most-used settings first.
type P<K extends Pattern['k']> = Partial<Extract<Pattern, { k: K }>>;
export const bars = (col: string, n: number, from: number, to: number, w: number, o: P<'bars'> = {}): Pattern => ({ k: 'bars', col, n, from, to, w, ...o });
export const stripe = (col: string, v: number, w: number, o: P<'stripe'> = {}): Pattern => ({ k: 'stripe', col, v, w, ...o });
export const spots = (col: string, n: number, r: number, o: P<'spots'> = {}): Pattern => ({ k: 'spots', col, n, r, ...o });
export const blotch = (col: string, scale: number, cover: number, o: P<'blotch'> = {}): Pattern => ({ k: 'blotch', col, scale, cover, ...o });
export const dot = (col: string, u: number, v: number, r: number, o: P<'dot'> = {}): Pattern => ({ k: 'dot', col, u, v, r, ...o });
export const zone = (col: string, from: number, to: number, o: P<'zone'> = {}): Pattern => ({ k: 'zone', col, from, to, ...o });
/** Round spots in rows along the back of a ray, every second row half a step on. */
export const rows = (col: string, from: number, to: number, n: number, r: number, vs = [0.98, 0.62, 0.2]): Pattern[] => vs.flatMap((v, j) => Array.from({ length: n - (j % 2) }, (_, i) => dot(col, from + ((to - from) * (i + (j % 2) / 2)) / (n - 1), v, r, { rv: v > 0.9 ? 0.035 : 0.13 })));
/** A pair of barbels. */
export const barbel = (u: number, v: number, dx: number, dy: number, col: string, dz = 0.05): Extra => ({ k: 'whisker', u, v, dx, dy, dz, col });

/** A whole ray: a flat disc with a whip tail. `disc` is how far the wings reach, nose to tail root; `hump` is the middle, a bit darker because it catches more light. */
export function ray(o: { px: number; back: string; hump?: string; belly: string; edge: string; disc: number[]; tailH?: number; pats?: Pattern[]; finSpots?: Fin['spots']; yaw?: number; eye?: string; extras?: Extra[]; snout?: number; mott?: Fin['mott']; bulge?: number; pitch?: number }): ArtSpec {
  const t = o.tailH ?? 0.03, n = o.snout ?? 0.02;
  return {
    skin: 'smooth', px: o.px, pitch: o.pitch ?? 34, yaw: o.yaw ?? -7, back: o.hump ?? o.back, side: o.hump ?? o.back, belly: o.belly, split: [0, -0.05], shine: 0,
    top: [[0, n], [0.1, 0.055], [0.28, 0.08], [0.5, 0.05], [0.62, 0.018], [1, 0.008]], bot: [[0, n], [0.2, 0.035], [0.5, 0.025], [0.62, 0.014], [1, 0.006]], wid: [[0, 0.06], [0.12, 0.13], [0.3, 0.16], [0.5, 0.09], [0.62, 0.018], [1, 0.006]],
    pats: o.pats,
    fins: [{ at: 'side', u: [0.01, 0.58], v: 0.05, h: even(...o.disc), out: 1, lift: 0.05, fan: 0, flap: 0.12, col: o.back, edge: o.edge, edgeW: 0.12, spots: o.finSpots, disc: o.bulge ?? 0.16, mott: o.mott }, top(0.6, 0.78, [0.008, t, 0.008], o.edge), top(0.75, 0.8, [0.01, 0.034, 0.004], '#f0ecd8', { sweep: 2.2 })],
    extras: o.extras,
    eye: { u: 0.12, v: 0.72, r: 0.019, iris: o.eye ?? '#e8c858', both: true }, mouth: { u: 0.03, v: -0.8 }, swim: { amp: 0.03, waves: 0.7 },
  };
}
