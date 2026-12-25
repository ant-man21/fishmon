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
/** The fish on your line, or right behind your lure, is close to us, so it is drawn larger than those that swim by. It never stops growing, so a longer fish is still always drawn longer. */
export const closePx = (m: number): number => 16 + (130 * m) / (m + 1);
/** In a photo the angler holds it out to the camera, as everybody does: small ones look bigger than they are, and a longer one is still longer. */
export const photoPx = (m: number): number => 30 + 48 * m ** 0.75;
/** Fish near the dip net: a little closer than those that swim by, and small enough for its hoop. */
export const netPx = (m: number): number => Math.min(38, 17 + 42 * m);
/** On a dive everything has its true scale, you too: a diver is about 37 pixels long and a whale shark does not fit on a phone. */
export const divePx = (m: number): number => 16 + 12 * m;
