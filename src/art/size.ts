// How long a fish is drawn in the water: every fish by the same rule, from its
// real length. The curve flattens, so a shiner can still be seen and a marlin
// still fits on a phone, but a longer fish is always drawn longer.

const SMALLEST = 11, LONGEST = 128;
/** Length in metres to length in pixels. The angler is about 25 pixels per metre, so a fish of a metre is drawn a little larger than life. */
export const lengthPx = (m: number): number => Math.max(SMALLEST, Math.min(LONGEST, 50 * m ** 0.52));
/** Sprites are drawn for a few lengths only, close enough together that nobody sees the steps. */
export const stepPx = (px: number): number => { const [from, s] = px < 40 ? [0, 2] : px < 80 ? [40, 4] : [80, 6]; return from + Math.round((px - from) / s) * s; };
/** Fish this long get a real swimming motion; smaller ones wriggle a still picture. */
export const SWIMS = 44;
/** From this length on there is room for teeth, gills and scales. */
export const DETAIL = 64;
/** What a passing fish measures, as a share of the biggest ever caught. */
export const USUAL = 0.55;
