// Pixel-art colour ramps: each base colour becomes five hue-shifted shades,
// cooler in the shadows and warmer in the lights, the way GBA sprites did it.

export type RGB = [number, number, number];

export function hex(h: string): RGB {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function toHex([r, g, b]: RGB): string {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
function toHsl([r, g, b]: RGB): RGB {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function fromHsl([h, s, l]: RGB): RGB {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}
/** Turn hue `h` toward `to` by up to `by` degrees, the short way round. */
function toward(h: number, to: number, by: number): number {
  const d = ((to - h + 540) % 360) - 180;
  return (h + Math.sign(d) * Math.min(Math.abs(d), by) + 360) % 360;
}
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const q = (v: number) => Math.round(clamp(v, 0, 255) / 8) * 8; // GBA colours have 5 bits a channel

/** 0 outline, 1 deep shadow, 2 shadow, 3 base, 4 light, 5 highlight */
export type Ramp = RGB[];
const cache = new Map<string, Ramp>();
export function ramp(base: string): Ramp {
  const hit = cache.get(base);
  if (hit) return hit;
  const [h, s, l] = toHsl(hex(base));
  const mk = (hue: number, sat: number, li: number): RGB => {
    const [r, g, b] = fromHsl([hue, clamp(sat), clamp(li)]);
    return [q(r), q(g), q(b)];
  };
  const grey = s < 0.08;
  const hot = h < 70 || h > 340; // reds and oranges turn muddy if pushed far toward blue
  const cool = grey ? 225 : toward(h, 250, hot ? 4 : 12), cooler = grey ? 230 : toward(h, 255, hot ? 10 : 22), warm = grey ? 50 : toward(h, 55, 9);
  const pale = clamp((l - 0.6) / 0.3); // pale skin shades to a soft grey-tan, not to mud
  const r: Ramp = [
    mk(cooler, clamp(s * 0.7 + 0.12, 0, 0.6), Math.min(0.17, l * 0.3 + 0.03)),
    mk(cooler, clamp((s * 0.9 + 0.08) * (1 - pale * 0.62)), l * (0.47 + pale * 0.2)),
    mk(cool, clamp((s * 0.95 + 0.04) * (1 - pale * 0.45)), l * (0.73 + pale * 0.15)),
    mk(h, s, l),
    mk(warm, s, l + (1 - l) * (l < 0.3 ? 0.16 : 0.28)),
    mk(warm, s * 0.8, l + (1 - l) * (l < 0.3 ? 0.36 : 0.62)),
  ];
  cache.set(base, r);
  return r;
}
export function mix(a: string, b: string, t: number): string {
  const x = hex(a), y = hex(b);
  return toHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}
