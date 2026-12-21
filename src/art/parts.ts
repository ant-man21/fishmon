// Shorthand for writing fish. See docs/ADDING_FISH.md.
import type { Curve, Fin } from './spec.ts';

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
