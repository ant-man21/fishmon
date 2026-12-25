// What stands on the map in the other climates: the trees of the mountains, the
// rain forest, the snow, the swamp and the beach, and what people put there. The
// same rules as in land.ts: colours from `P`, light from the upper left, flat
// steps of shade, one dark outline.
import { C, Pix, stamp } from './pix.ts';
import { INKY, P, at, outline } from './tone.ts';

/** Snow lies on whatever faces up. It is a few pixels deep and hangs over a little, never the same twice in a row. */
export function snowed(p: Pix, deep = 3): Pix {
  const s = p.d.slice(), was = (x: number, y: number) => (y < 0 ? 0 : s[y * p.w + x]);
  for (let x = 0; x < p.w; x++) for (let y = 0; y < p.h; y++) if (was(x, y) && !was(x, y - 1)) {
    const n = deep + [0, 1, 1, 0, -1, 0, 1, 2, 1, 0, 0, -1][x % 12]; let from = y; while (from < p.h && was(x, from) === INKY && from < y + 2) from++;
    for (let i = 0; i < n && was(x, from + i) && from + i < p.h - 1; i++) if (was(x, from + i) !== INKY) p.dot(x, from + i, at(P.snow, i === n - 1 ? 2 : i ? 1 : 0)); break;
  }
  return p;
}
const DARK = (): number => at(P.leaf, 4);

// ---- trees ----
/** A conifer in ragged tiers, the lowest first: [bottom edge, half the width, height]. */
function tiers(p: Pix, cx: number, list: [number, number, number][], snow = false): void {
  list.forEach(([yb, hw, th], n) => {
    for (let x = -hw; x <= hw; x++) {
      const u = Math.abs(x) / (hw + 0.6), j = [0, 1, 3, 2, 1, 0][(x + n * 2 + 60) % 6], top = Math.round(yb - th * (1 - u) ** 0.9), bottom = yb - Math.round(u * u * 4) + j - 3;
      for (let y = top; y <= bottom; y++) {
        const e = bottom - y, d = y - top; let t = e < 1 ? 3 : e < 3 ? 2 : 1;
        if (d < 3 && x < 1 && e > 2) t = 0; if (x > hw * 0.45) t = Math.min(3, t + 1);
        if (e > 3 && (x + n * 2 + 60) % 6 === 2 && d > 3) t = Math.min(3, t + 1); // boughs apart
        p.dot(cx + x, y, snow && d < 4 - u * 2 && e > 1 ? at(P.snow, x > hw * 0.3 ? 2 : d > 2 ? 1 : 0) : at(P.leaf, t));
      }
    }
  });
}
function pine(snow: boolean): Pix {
  const p = new Pix(34, 52); p.rect(14, 42, 6, 9, at(P.wood, 2)); p.rect(14, 42, 1, 9, at(P.wood, 1)); p.rect(18, 42, 2, 9, at(P.wood, 3)); p.rect(14, 43, 6, 2, at(P.wood, 3));
  tiers(p, 17, [[46, 14, 17], [37, 12, 16], [28, 9, 15], [19, 6, 14], [11, 3, 9]], snow);
  return outline(p, DARK());
}
/** One of the giants of the rain forest: a red trunk like a wall, boughs far apart, moss hanging from them. */
function giant(): Pix {
  const p = new Pix(38, 72), cx = 19;
  for (let y = 30; y < 71; y++) { const w = y > 66 ? 6 : y > 60 ? 5 : 4; for (let x = -w; x <= w; x++) p.dot(cx + x, y, at(P.wood, x < -w + 2 ? 1 : (x + 40) % 4 === 3 || x > w - 2 ? 3 : 2)); }
  for (const [x, y, n] of [[-4, 54, 7], [-3, 60, 4], [1, 63, 5], [3, 50, 4]]) for (let i = 0; i < n; i++) p.rect(cx + x, y + i, 2, 1, at(P.leaf, i < 2 ? 0 : 1)); // moss on the bark
  tiers(p, cx, [[52, 17, 16], [42, 15, 16], [32, 12, 16], [22, 9, 15], [13, 5, 13]]);
  for (const [x, y, n] of [[-13, 49, 5], [-8, 50, 7], [9, 50, 6], [13, 48, 4], [-10, 39, 5], [7, 40, 6], [-6, 30, 4]]) for (let i = 0; i < n; i++) p.dot(cx + x + (i > 3 ? 1 : 0), y + i, at(P.leaf, i < n - 2 ? 0 : 1));
  return outline(p, DARK());
}
/** Round heads of leaves on white stems with dark eyes: aspens turned gold, or birches. */
function birch(gold: boolean): Pix {
  const p = new Pix(34, 48), lf = gold ? [P.gold[0], P.gold[1], P.gold[2], P.work[2]].map(C) : [0, 0, 1, 2].map((i) => at(P.leaf, i));
  for (const [x, y0] of [[11, 18], [20, 14]]) { p.rect(x, y0, 4, 46 - y0, at(P.wall, 0)); p.rect(x + 3, y0, 1, 46 - y0, at(P.wall, 2)); for (const y of [26, 32, 39]) p.rect(x + ((y >> 1) % 2 ? 0 : 1), y + (x > 15 ? 3 : 0), 3, 1, INKY); }
  const puff = (cx: number, cy: number, rx: number, ry: number) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const d = (x / (rx + 0.4)) ** 2 + (y / (ry + 0.4)) ** 2; if (d > 1) continue; const e = x * 0.6 + y; let t = e < -ry * 0.55 ? 0 : e < ry * 0.35 ? 1 : 2; if ((x + 40 + ((y + 40) >> 1)) % 5 === 0 && (y + 40) % 3 === 0) t = Math.max(0, t - 1); if ((x + 41 + ((y + 40) >> 1)) % 5 === 0 && (y + 41) % 3 === 0) t = Math.min(3, t + 1); p.dot(cx + x, cy + y, lf[t]); } };
  puff(12, 21, 10, 7); puff(23, 18, 9, 8); puff(16, 11, 9, 8); puff(9, 14, 6, 5); puff(24, 27, 6, 4);
  return outline(p, gold ? at(P.wood, 3) : DARK());
}
/** A bald cypress: a foot like a bell, a flat ragged crown, and grey moss in long beards. `wet` stands in the water. */
function cypress(wet: boolean): Pix {
  const p = new Pix(44, 70), cx = 22, base = wet ? 66 : 69;
  for (let y = 16; y < base; y++) { const k = Math.max(0, (y - 50) / (base - 50)), w = 3 + Math.round(k * k * 6); for (let x = -w; x <= w; x++) { const rib = k > 0.1 && (x + 40) % 4 === 0; p.dot(cx + x, y, wet && y > base - 5 ? at(P.wood, y > base - 3 ? 3 : 2) : x < -w + 2 ? at(P.wall, 2) : rib || x > w - 2 ? at(P.wood, 3) : at(P.wall, 3)); } }
  const pad = (x0: number, y0: number, hw: number, th: number) => { for (let x = -hw; x <= hw; x++) { const u = x / (hw + 0.5), top = y0 - Math.round(th * Math.sqrt(1 - u * u)), bot = y0 + [0, 1, 1, 0, -1, 0, 1, 2, 1, 0][(x + 60) % 10] - Math.round(u * u * 2); for (let y = top; y <= bot; y++) p.dot(x0 + x, y, at(P.leaf, y < top + 2 && u < 0.5 ? 0 : bot - y < 2 ? 3 : bot - y < 4 || u > 0.6 ? 2 : 1)); } };
  const beard = (x: number, y: number, n: number) => { for (let i = 0; i < n; i++) { p.dot(x, y + i, at(P.wall, i > n - 3 ? 3 : 2)); if (i < n - 2) p.dot(x + 1, y + i, at(P.wall, i % 3 ? 3 : 2)); if (i > 2 && i < n - 5) p.dot(x - 1, y + i, at(P.wall, 3)); } };
  for (const [x, y, d] of [[cx - 3, 40, -1], [cx + 3, 33, 1]]) for (let i = 0; i < 9; i++) p.rect(x + d * i, y - Math.round(i * 0.5), 1, 2, at(P.wall, 3)); // bare arms
  pad(11, 36, 9, 7); pad(33, 30, 9, 7); pad(20, 27, 13, 9); pad(27, 19, 11, 9); pad(18, 12, 10, 9);
  beard(5, 36, 13); beard(11, 37, 17); beard(15, 36, 9); beard(29, 31, 12); beard(35, 31, 18); beard(39, 30, 10); beard(25, 28, 8);
  return outline(p, DARK());
}
function palm(v: number): Pix {
  const p = new Pix(48, 60), foot = 24 + (v ? 3 : -3), cx = v ? 21 : 27, cy = 19;
  for (let y = 58; y > cy; y--) { const k = (58 - y) / (58 - cy), x = Math.round(foot + (cx - foot) * k ** 1.6 + Math.sin(k * 3.1) * (v ? 2 : -2)), w = k < 0.08 ? 4 : 3; for (let i = 0; i < w + 1; i++) p.dot(x - 2 + i, y, at(P.wood, y % 5 === 0 ? 3 : i === 0 ? 0 : i < w ? 1 : 2)); }
  // the fronds behind, then those in front: how far they reach, how high they rise, how deep they fall
  const frond = (dx: number, up: number, fall: number, lit: number) => { const n = Math.abs(dx) + 4; for (let i = 0; i <= n; i++) { const k = i / n, x = cx + dx * k, y = cy - Math.sin(k * 2.2) * up + k * k * fall, len = Math.round(5 * Math.sin(Math.min(1, k * 1.25) * 2.7) + 1); for (let j = 0; j < len; j++) p.dot(x + Math.sign(dx) * j * 0.35, y + j, at(P.leaf, Math.min(3, (j === 0 ? 0 : j < 3 ? 1 : 2) + lit + (i % 3 === 2 && j > 1 ? 1 : 0)))); } };
  frond(-15, 12, 3, 1); frond(15, 12, 3, 1); frond(5, 17, 2, 1); frond(-6, 16, 3, 1);
  frond(-21, 7, 15, 0); frond(21, 7, 15, 0); frond(-13, 4, 22, 0); frond(13, 4, 22, 0); frond(-20, 13, 6, 0); frond(19, 13, 6, 0);
  for (const [x, y] of [[-3, 2], [2, 3], [0, 5]]) { p.rect(cx + x, cy + y, 3, 3, at(P.wood, 2)); p.dot(cx + x, cy + y, at(P.wood, 1)); } // coconuts
  return outline(p, DARK());
}
/** A mangrove: a round bush on red roots like stilts, that stand in the water. */
function mangrove(v: number): Pix {
  const p = new Pix(36, 38), root = (x0: number, x1: number, y1: number) => { for (let i = 0; i <= 16; i++) { const k = i / 16, x = x0 + (x1 - x0) * Math.sin(k * 1.57), y = 20 + (y1 - 20) * k ** 1.5; p.rect(x, y, 2, 2, at(P.clay, k < 0.3 ? 3 : 2)); p.dot(x, y, at(P.clay, k < 0.3 ? 2 : 1)); } };
  for (const [a, b, c] of v ? [[14, 3, 33], [15, 9, 36], [18, 16, 35], [20, 24, 36], [21, 31, 34]] : [[13, 5, 35], [16, 12, 34], [18, 20, 36], [20, 27, 35], [22, 32, 32]]) root(a, b, c);
  const puff = (cx: number, cy: number, rx: number, ry: number) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { if ((x / (rx + 0.4)) ** 2 + (y / (ry + 0.4)) ** 2 > 1) continue; const e = x * 0.5 + y; let t = e < -ry * 0.5 ? 0 : e < ry * 0.3 ? 1 : e < ry * 0.8 ? 2 : 3; if (((x + 40) % 6) + ((y + 40) % 4) === 0) t = Math.max(0, t - 1); p.dot(cx + x, cy + y, at(P.leaf, t)); } };
  if (v) { puff(9, 16, 8, 7); puff(26, 17, 8, 7); puff(18, 11, 11, 9); } else { puff(26, 14, 9, 8); puff(11, 15, 10, 8); puff(17, 9, 9, 7); }
  return outline(p, DARK());
}
/** Knees of a cypress: the roots come up for air. */
function knees(v: number): Pix {
  const p = new Pix(18, 20); for (const [x, h, w] of v ? [[3, 8, 3], [9, 12, 3], [13, 6, 2]] : [[4, 11, 3], [10, 7, 3], [14, 10, 2]]) for (let i = 0; i < h; i++) { const q = i < 2 ? w - 1 : w + (i > h - 3 ? 1 : 0); for (let j = 0; j < q; j++) p.dot(x + j, 17 - h + i, at(P.wood, i > h - 3 ? 3 : j === 0 ? 1 : j < q - 1 ? 2 : 3)); }
  return outline(p);
}
function fern(): Pix { // fronds that bow out of one middle
  const p = new Pix(20, 18), cx = 10, by = 16;
  for (const [dx, up, lit] of [[-8, 7, 1], [8, 7, 1], [-4, 12, 1], [4, 12, 1], [-7, 11, 0], [7, 11, 0], [0, 13, 0]]) for (let i = 0; i <= 12; i++) { const k = i / 12, x = cx + dx * k, y = by - Math.sin(k * 2.1) * up, n = k > 0.85 ? 1 : 2; p.dot(x, y, at(P.leaf, lit)); for (let j = 1; j <= n; j++) p.dot(x, y + j, at(P.leaf, lit + (j > 1 || i % 2 ? 2 : 1))); }
  return outline(p, DARK());
}
function stump(): Pix { const p = new Pix(18, 16); p.rect(3, 6, 12, 8, at(P.wood, 2)); p.rect(3, 6, 2, 8, at(P.wood, 1)); p.rect(13, 6, 2, 8, at(P.wood, 3)); p.rect(2, 12, 2, 2, at(P.wood, 2)); p.rect(14, 12, 2, 2, at(P.wood, 3)); for (let y = 0; y < 6; y++) for (let x = 0; x < 12; x++) { const d = Math.hypot((x - 5.5) / 6, (y - 2.5) / 3); if (d <= 1) p.dot(3 + x, 3 + y, at(P.wood, d > 0.75 ? 1 : d > 0.45 ? 0 : d > 0.25 ? 1 : 0)); } return outline(p); }
/** A trunk as high as a man that fell across the way, with ferns and moss on its back. */
function fallen(): Pix {
  const p = new Pix(68, 42);
  for (let x = 4; x < 62; x++) for (let y = 13; y < 39; y++) { const k = (y - 13) / 26; p.dot(x, y, at(P.wood, k < 0.08 ? 0 : (y + [0, 1, 1, 0, 2, 1][(x >> 3) % 6]) % 7 === 0 && k > 0.2 ? 3 : k < 0.45 ? 1 : k < 0.82 ? 2 : 3)); }
  for (let y = -13; y <= 13; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x / 5.4, y / 13.4); if (d <= 1) p.dot(60 + x, 26 + y, at(P.wood, d > 0.86 ? 2 : [0, 1, 0, 1, 0][Math.floor(d * 5.6)] ?? 0)); }
  for (const [x, n, h] of [[5, 17, 4], [27, 11, 3], [43, 13, 5]]) for (let i = 0; i < n; i++) { const e = Math.min(i, n - 1 - i), d = e < 2 ? 1 + e : h + (i % 3); p.rect(x + i, 12 - (e > 2 ? 1 : 0), 1, d, at(P.leaf, 1)); p.dot(x + i, 12 - (e > 2 ? 1 : 0), at(P.leaf, 0)); p.dot(x + i, 11 + d, at(P.leaf, 2)); }
  outline(p); p.put(fern(), 9, -2); p.put(fern(), 41, -3); return p;
}
/** Reeds that froze in: dry stalks and brown heads in the snow. */
function dry(v: number): Pix {
  const p = new Pix(18, 30), sway = v ? 1 : 0;
  for (const [x, h, head, d] of [[4, 15, 0, 1], [9, 24, 1, 0], [15, 12, 0, 1], [6, 19, 1, -1], [12, 17, 1, 1]]) for (let i = 0; i < h; i++) { // thin, bent, and far enough apart to see the snow between
    const X = x + Math.round((i / h) ** 2 * 2) * d + (i > h - 8 ? sway : 0), y = 27 - i; if (head && i > h - 7) { p.rect(X - 1, y, 3, 1, at(P.wood, 3)); p.dot(X, y, at(P.wood, 2)); } else p.dot(X, y, at(P.wood, i < 3 ? 3 : i % 7 === 3 ? 3 : 2)); if (!head && i === h - 3) p.dot(X - d, y, at(P.wood, 2));
  }
  for (const [x, w] of [[2, 5], [8, 8]]) { p.rect(x, 27, w, 2, at(P.snow, 0)); p.rect(x + 1, 29, w - 1, 1, at(P.snow, 2)); } return p;
}

// ---- winter ----
function drift(): Pix {
  const p = new Pix(20, 20); for (let x = 0; x < 18; x++) { const h = Math.round([5, 8, 10, 12, 13, 14, 14, 13, 12, 12, 13, 13, 12, 11, 9, 8, 6, 4][x]); for (let i = 0; i < h; i++) p.dot(1 + x, 18 - i, at(P.snow, i > h - 3 ? 0 : i > h * 0.45 ? 1 : i > 2 ? 2 : 3)); }
  return outline(p, at(P.snow, 3));
}
const PAINT = [P.red, P.gold, P.leaf, P.water, P.pink];
/** A fishing hut on runners: boards, a small window, a stove pipe, and snow on the roof. */
function hut(v: number): Pix {
  const p = new Pix(50, 56), c = PAINT[v % 5], a = c === P.water ? 3 : c === P.leaf ? 1 : 1;
  p.rect(5, 24, 40, 26, at(c, a)); for (let x = 5; x < 45; x += 5) p.rect(x, 24, 1, 26, at(c, a + 1)); p.rect(5, 24, 40, 4, at(c, a + 1)); p.rect(42, 24, 3, 26, at(c, a + 1));
  p.rect(3, 50, 44, 3, at(P.wood, 2)); p.rect(3, 50, 44, 1, at(P.wood, 1)); // the runners
  p.rect(18, 30, 14, 20, INKY); p.rect(19, 31, 12, 19, at(P.wall, 1)); p.rect(19, 31, 12, 1, at(P.wall, 0)); p.rect(29, 31, 2, 19, at(P.wall, 2)); p.rect(22, 34, 6, 6, at(P.water, 3)); p.rect(22, 34, 3, 2, at(P.water, 1)); p.rect(28, 42, 2, 2, at(P.gold, 1));
  p.rect(36, 32, 7, 8, INKY); p.rect(37, 33, 5, 6, at(P.gold, 0)); p.rect(39, 33, 1, 6, at(P.wall, 2));
  p.rect(36, 3, 5, 14, at(P.iron, 1)); p.rect(39, 3, 2, 14, at(P.iron, 2)); p.rect(34, 2, 9, 3, at(P.iron, 0));
  for (let y = 9; y < 26; y++) { const off = Math.max(0, Math.round((15 - (y - 9)) * 0.55)); for (let x = 1 + off; x < 49 - off; x++) { const n = 22 + [0, 1, 1, 2, 1, 0, 0, 1][x % 8]; p.dot(x, y, y > n ? at(P.wood, 2) : at(P.snow, y < 11 ? 0 : y > n - 2 ? 2 : x > 38 ? 2 : 1)); } }
  return outline(p);
}
/** A round thing in three tones, lit from the upper left. */
function ball(p: Pix, cx: number, cy: number, rx: number, ry: number, row: string[], k = 0): void { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x - cx) / rx, v = (y - cy) / ry, l = u * 0.6 + v * 0.8; if (u * u + v * v <= 1) p.dot(x, y, at(row, k + (l < -0.35 ? 0 : l < 0.42 ? 1 : 2))); } }
/** Three balls of snow with a pot on top, a carrot and a scarf. */
function snowman(): Pix {
  const p = new Pix(24, 36); ball(p, 11.5, 27, 8.4, 6.8, P.snow); ball(p, 11.5, 17.4, 6.4, 5.6, P.snow); ball(p, 11.5, 10, 4.8, 4.6, P.snow);
  p.rect(7, 13, 10, 3, at(P.red, 1)); p.rect(7, 15, 10, 1, at(P.red, 2)); p.rect(14, 15, 3, 6, at(P.red, 1)); p.rect(16, 15, 1, 6, at(P.red, 2)); // the scarf
  p.rect(6, 5, 12, 2, at(P.iron, 3)); p.rect(8, 1, 8, 4, at(P.iron, 2)); p.rect(8, 1, 3, 4, at(P.iron, 1)); p.rect(8, 4, 8, 1, at(P.red, 1));
  for (const x of [9, 13]) p.rect(x, 9, 1, 2, INKY); p.rect(11, 11, 5, 1, at(P.work, 2)); p.rect(11, 10, 2, 1, at(P.work, 1)); for (const y of [18, 21, 26]) p.rect(11, y, 1, 1, INKY);
  for (const [x, y] of [[3, 16], [2, 15], [1, 14], [0, 13], [1, 12], [4, 17], [19, 17], [20, 16], [21, 16], [22, 15], [22, 17]]) p.dot(x, y, at(P.wood, 3)); // arms of twigs
  return outline(p);
}
/** A dog sled with a box and a blanket, its bow to the right. */
function sled(): Pix {
  const p = new Pix(36, 26); p.rect(3, 21, 28, 2, at(P.wood, 1)); p.rect(3, 22, 28, 1, at(P.wood, 3)); for (const [x, y] of [[31, 20], [32, 19], [33, 17], [33, 18], [32, 20]]) p.dot(x, y, at(P.wood, 1));
  for (const x of [6, 15, 24]) p.rect(x, 17, 2, 4, at(P.wood, 3)); p.rect(4, 15, 26, 3, at(P.wood, 0)); p.rect(4, 17, 26, 1, at(P.wood, 2)); // runners and bed
  p.rect(3, 4, 2, 13, at(P.wood, 1)); p.rect(1, 3, 6, 2, at(P.wood, 0)); // the handle
  p.rect(8, 6, 11, 10, at(P.water, 3)); p.rect(8, 6, 11, 3, at(P.wall, 0)); p.rect(16, 9, 3, 7, at(P.water, 4)); p.rect(12, 8, 3, 2, at(P.iron, 1)); // a box of fish
  p.rect(20, 9, 8, 7, at(P.red, 1)); p.rect(20, 9, 8, 1, at(P.red, 0)); p.rect(26, 10, 2, 6, at(P.red, 2)); p.rect(20, 12, 8, 1, at(P.gold, 1)); // a rolled blanket
  return outline(p);
}
/** Perch and whitefish that dry in the cold. */
function rack(): Pix {
  const p = new Pix(36, 34); for (const x of [3, 29]) { for (let i = 0; i < 28; i++) { p.rect(x + Math.round(i * 0.08) * (x < 9 ? -1 : 1) + 1, 4 + i, 2, 1, at(P.wood, 1)); p.dot(x + Math.round(i * 0.08) * (x < 9 ? -1 : 1) + 2, 4 + i, at(P.wood, 3)); } } p.rect(1, 6, 33, 2, at(P.wood, 0)); p.rect(1, 7, 33, 1, at(P.wood, 2));
  for (const [x, l, row] of [[7, 13, P.stone], [13, 10, P.gold], [19, 15, P.stone], [25, 11, P.gold]] as [number, number, string[]][]) { p.rect(x, 8, 1, 2, INKY); p.rect(x - 1, 10, 3, 2, at(row, 1)); for (let i = 0; i < l - 4; i++) { const w = i < 2 || i > l - 7 ? 3 : 4; p.rect(x - 1, 12 + i, w, 1, at(row, 1)); p.dot(x - 1, 12 + i, at(row, 0)); p.dot(x + w - 2, 12 + i, at(row, 2)); if (row === P.gold && i % 3 === 1) p.rect(x, 12 + i, 2, 1, at(P.leaf, 2)); } p.rect(x - 2, 8 + l, 5, 2, at(row, 2)); p.dot(x - 1, 11, INKY); }
  return outline(p);
}
/** A flag beside a hole: it stands up when something has taken the bait. */
function tipup(v: number): Pix {
  const p = new Pix(24, 28); p.rect(3, 19, 10, 2, at(P.wood, 1)); p.rect(3, 20, 10, 1, at(P.wood, 3)); p.rect(7, 13, 2, 8, at(P.wood, 1)); p.rect(8, 13, 1, 8, at(P.wood, 3));
  if (v) { p.rect(8, 3, 1, 11, at(P.iron, 1)); p.rect(9, 3, 8, 6, at(P.red, 1)); p.rect(9, 3, 8, 1, at(P.red, 0)); p.rect(9, 8, 8, 1, at(P.red, 2)); p.rect(16, 5, 1, 2, 0); } else { for (let i = 0; i < 10; i++) p.dot(9 + i, 13 + (i >> 2), at(P.iron, 1)); p.rect(16, 15, 5, 4, at(P.red, 1)); p.rect(16, 18, 5, 1, at(P.red, 2)); }
  return outline(p);
}
/** A snowmobile: two skis, a red hood, a black seat, a track of rubber. */
function scooter(): Pix {
  const p = new Pix(38, 28); p.rect(16, 21, 20, 4, at(P.iron, 3)); p.rect(17, 22, 18, 1, at(P.iron, 1)); for (let x = 17; x < 35; x += 3) p.rect(x, 24, 1, 1, at(P.iron, 0));
  p.rect(1, 24, 14, 1, at(P.iron, 0)); p.rect(1, 25, 14, 1, at(P.iron, 2)); p.dot(0, 23, at(P.iron, 0)); p.dot(0, 22, at(P.iron, 0)); p.rect(8, 20, 2, 4, at(P.iron, 1));
  for (let y = 11; y < 21; y++) { const l = Math.max(3, 14 - Math.round((y - 10) * 1.5)); p.rect(l, y, 21 - l, 1, at(P.red, y < 13 ? 0 : y > 17 ? 2 : 1)); } p.rect(4, 17, 3, 2, at(P.gold, 0)); // hood and lamp
  p.rect(18, 13, 17, 5, at(P.iron, 3)); p.rect(18, 13, 17, 1, at(P.iron, 2)); p.rect(31, 10, 4, 4, at(P.iron, 3)); p.rect(18, 18, 17, 3, at(P.red, 1)); p.rect(18, 20, 17, 1, at(P.red, 2));
  for (let i = 0; i < 6; i++) p.rect(11 + (i >> 1), 10 - i, 2, 1, at(P.water, 1)); p.rect(14, 8, 2, 4, at(P.iron, 1)); p.rect(15, 7, 4, 2, at(P.iron, 3)); // a small window and the bars
  return outline(p);
}
/** Blocks of snow in rings, and a low way in. */
function igloo(): Pix {
  const p = new Pix(52, 38), cx = 25, base = 34; for (let y = 5; y <= base; y++) for (let x = 1; x < 50; x++) { const u = (x - cx) / 23, v = (y - base) / 29; if (u * u + v * v > 1) continue; const l = u * 0.62 + v * 0.62, row = Math.floor((base - y) / 6), arc = Math.round(((x - cx) / Math.sqrt(1 - v * v + 0.02)) * 0.9 + (row % 2) * 6 + 60); p.dot(x, y, at(P.snow, (base - y) % 6 === 5 && row < 4 ? 2 : arc % 12 === 0 && y > 8 ? 2 : l < -0.5 ? 0 : l < 0.12 ? 1 : 2)); if (l > 0.42 && ((base - y) % 6 === 5 || arc % 12 === 0)) p.dot(x, y, at(P.snow, 3)); }
  for (let y = 17; y <= 36; y++) for (let x = 13; x < 34; x++) { const u = (x - 23) / 10.4, v = (y - 36) / 19; const d = u * u + v * v; if (d <= 1) p.dot(x, y, d > 0.5 ? at(P.snow, d > 0.94 ? 3 : u < 0 ? 0 : 1) : y > 32 ? at(P.iron, 2) : at(P.iron, 3)); if (d <= 0.56 && d > 0.48) p.dot(x, y, INKY); }
  return outline(p);
}
/** Half a trunk, to sit on. */
function seatlog(): Pix { const p = new Pix(36, 18); p.rect(3, 5, 27, 4, at(P.wood, 0)); p.rect(3, 9, 27, 6, at(P.wood, 2)); p.rect(3, 9, 27, 1, at(P.wood, 1)); for (const x of [8, 17, 23]) p.rect(x, 11, 4, 1, at(P.wood, 3)); for (const x of [6, 14, 24]) p.rect(x, 6, 5, 1, at(P.wood, 1)); ball(p, 30, 10, 2.6, 5, P.wood); p.rect(30, 9, 1, 3, at(P.wood, 3)); p.rect(9, 4, 8, 2, at(P.snow, 0)); p.rect(10, 6, 5, 1, at(P.snow, 2)); return outline(p); }
/** A sled dog, grey and white, that wags its curled tail. */
const DOG = `
...bb..bb......../
...bbbbbb......../
..bwbbwbb.....bb./
..wkwwkwb....bbbb/
..wwkkwwbbbbb..bb/
...wwwwbbbbbbbbb./
....wwwwbbbbbbb../
....wwwwwbbbbbb../
....ww.wwwwbbww../
....ww.ww..bb.ww./
....ww.ww..ww.ww.`.replace(/\n/g, '').replace(/^\//, '');
function husky(v: number): Pix { const p = new Pix(24, 20); stamp(p, DOG, { b: P.iron[1], w: P.wall[0], k: P.ink }, 2, 6); if (v) { p.rect(14, 8, 6, 3, 0); for (const [x, y, w] of [[17, 8, 2], [18, 9, 2], [17, 10, 2]]) p.rect(x, y, w, 1, at(P.iron, 1)); } return outline(p); }
/** A fire of three logs, in three frames. */
function fire(v: number): Pix {
  const p = new Pix(18, 26); for (const [x, y] of [[1, 20], [6, 22], [11, 20]]) { p.rect(x, y, 6, 3, at(P.wood, 2)); p.rect(x, y, 6, 1, at(P.wood, 1)); } for (const x of [0, 5, 10, 14]) p.rect(x + 1, 23, 3, 2, at(P.stone, 2));
  const h = [[6, 10, 15, 13, 9, 11, 6], [5, 12, 12, 16, 12, 8, 7], [8, 9, 14, 14, 13, 10, 5]][v]; h.forEach((n, i) => { for (let j = 0; j < n; j++) p.dot(5 + i, 20 - j, j < n * 0.4 && i > 1 && i < 5 ? C('#ffffff') : j < n * 0.65 ? at(P.gold, 1) : at(P.work, 2)); });
  return outline(p);
}
function tent(): Pix {
  const p = new Pix(52, 38);
  for (let y = 4; y < 35; y++) { const w = Math.round((y - 3) * 0.72); for (let x = -w; x <= w; x++) { const X = 20 + x, side = x > w * 0.1; p.dot(X, y, at(P.work, x < -w + 2 ? 0 : 1)); if (side) p.dot(X, y, at(P.work, 1)); } for (let x = 0; x < 25; x++) p.dot(20 + w + x - Math.round(x * 0.05), y + (x > 21 ? 0 : 0), at(P.work, y < 6 ? 1 : 2)); }
  for (let y = 13; y < 35; y++) { const w = Math.round((y - 12) * 0.36); for (let x = -w; x <= w; x++) p.dot(20 + x, y, x < 0 ? at(P.iron, 3) : at(P.work, 3)); } // the way in
  for (let y = 4; y < 35; y += 1) if (y % 9 === 0) for (let x = 0; x < p.w; x++) if (p.at(x, y) === at(P.work, 2)) p.dot(x, y, at(P.work, 3));
  return outline(p);
}

// ---- by the warm water ----
function umbrella(v: number): Pix { // with a towel in its shade
  const p = new Pix(38, 44), [a, b] = v ? [P.water, P.wall] : [P.red, P.wall], cx = 18;
  for (let y = 30; y < 41; y++) for (let x = 0; x < 20; x++) { const X = 13 + x + Math.round((40 - y) * 0.3); p.dot(X, y, y === 40 || x === 19 ? at(P.pink, 2) : (x >> 2) % 2 ? at(v ? P.gold : P.pink, 1) : at(P.wall, 0)); }
  p.rect(cx, 14, 2, 24, at(P.wood, 1)); p.rect(cx + 1, 14, 1, 24, at(P.wood, 3));
  for (let x = -16; x <= 16; x++) { const u = x / 16.5, top = 19 - Math.round(15 * Math.sqrt(1 - u * u)), n = Math.min(6, Math.floor(((u + 1) / 2) * 7)), edge = 19 + [0, 1, 2, 1, 0][(x + 20) % 5] - 1; for (let y = top; y <= edge; y++) { const lit = y - top < 2 && u < 0.4, row = n % 2 ? b : a, t = row === P.wall ? (u > 0.5 ? 2 : lit ? 0 : 1) : row === P.water ? (u > 0.5 ? 4 : lit ? 2 : 3) : u > 0.5 ? 2 : lit ? 0 : 1; p.dot(cx + 1 + x, y, at(row, y > edge - 1 ? t + 1 : t)); } }
  p.rect(cx, 2, 2, 3, at(P.gold, 1));
  return outline(p);
}
function castle(): Pix { const p = new Pix(18, 20); p.rect(3, 11, 12, 7, at(P.path, 1)); p.rect(12, 11, 3, 7, at(P.path, 2)); for (const [x, y, w] of [[2, 7, 4], [12, 7, 4], [7, 4, 4]]) { p.rect(x, y, w, 18 - y, at(P.path, 1)); p.rect(x, y, 1, 18 - y, at(P.path, 0)); p.rect(x + w - 1, y, 1, 18 - y, at(P.path, 2)); p.rect(x, y - 1, 1, 1, at(P.path, 1)); p.rect(x + w - 1, y - 1, 1, 1, at(P.path, 1)); } p.rect(8, 14, 2, 4, at(P.path, 3)); p.rect(9, 0, 1, 4, INKY); p.rect(10, 0, 4, 2, at(P.red, 1)); return outline(p); }
/** An alligator that sleeps where you want to go. It breathes in two frames. */
function gator(v: number): Pix {
  const p = new Pix(52, 20), top = (x: number) => (x < 16 ? 9 - Math.round(x * 0.1) : x < 36 ? 4 - (v && x > 19 && x < 33 ? 1 : 0) + Math.abs(x - 26) * 0.12 : 5 + (x - 36) * 0.62), low = (x: number) => (x < 16 ? 14 : x < 36 ? 16 : 15 - (x - 36) * 0.12);
  for (let x = 1; x < 50; x++) for (let y = Math.round(top(x)); y <= low(x); y++) p.dot(x, y, at(P.leaf, y > low(x) - 2 ? 1 : y < top(x) + 2 ? 2 : 3));
  for (let x = 17; x < 46; x += 3) p.rect(x, Math.round(top(x)) - 1, 2, 2, at(P.leaf, 3)); // plates along the back
  for (const x of [19, 32]) { p.rect(x, 14, 5, 3, at(P.leaf, 2)); p.rect(x - 1, 16, 5, 2, at(P.leaf, 2)); }
  p.rect(12, 5, 4, 4, at(P.leaf, 2)); p.rect(12, 7, 3, 1, INKY); p.rect(2, 8, 2, 1, at(P.leaf, 1)); p.rect(2, 12, 13, 1, INKY); for (let x = 4; x < 14; x += 3) p.dot(x, 13, at(P.wall, 0)); // the eye shut, teeth outside
  return outline(p);
}
/** The airboat of the swamp: a flat hull, a seat up high and a big fan in a cage. */
function airboat(): Pix {
  const p = new Pix(52, 46);
  for (let y = 32; y < 41; y++) { const a = y - 32; p.rect(3 + (a > 5 ? a - 5 : 0), y, 45 - (a > 5 ? (a - 5) * 2 : 0), 1, at(P.stone, a < 1 ? 0 : a < 4 ? 1 : 2)); } p.rect(8, 35, 34, 2, at(P.leaf, 2));
  for (let y = -13; y <= 13; y++) for (let x = -9; x <= 9; x++) { const d = Math.hypot(x / 9.3, y / 13.3); if (d <= 1) p.dot(13 + x, 18 + y, d > 0.86 ? at(P.iron, 1) : (x + 30) % 5 === 0 || (y + 30) % 6 === 0 ? at(P.iron, 1) : at(P.iron, 3)); } p.rect(12, 9, 3, 18, at(P.gold, 1)); p.rect(11, 16, 5, 5, at(P.iron, 0));
  p.rect(27, 14, 3, 18, at(P.iron, 1)); p.rect(35, 24, 3, 8, at(P.iron, 1)); p.rect(26, 22, 13, 3, at(P.red, 1)); p.rect(26, 11, 4, 13, at(P.red, 1)); p.rect(26, 11, 1, 13, at(P.red, 0)); p.rect(26, 24, 13, 1, at(P.red, 2)); p.rect(21, 28, 8, 4, at(P.iron, 2));
  return outline(p);
}
/** Two leaves of a drawbridge as wide as the road, standing up while the way is shut. */
function bascule(): Pix {
  const p = new Pix(56, 92), deep = 48, high = 40;
  const post = (x: number, y: number) => { p.rect(x, y - 34, 5, 34, at(P.stone, 1)); p.rect(x, y - 34, 1, 34, at(P.stone, 0)); p.rect(x + 4, y - 34, 1, 34, at(P.stone, 3)); for (let i = 5; i < 34; i += 7) p.rect(x, y - i, 5, 1, at(P.stone, 2)); p.rect(x - 1, y - 38, 7, 4, at(P.red, 1)); p.rect(x - 1, y - 38, 7, 1, at(P.red, 0)); };
  const leaf = (x: number, d: number) => { for (let i = 0; i < high; i++) for (let j = 0; j < deep; j++) { const seam = i % 6 === 5, end = j < 2 || j > deep - 3; p.dot(x + Math.round(i * 0.42) * d, 42 + j - Math.round(i * 0.8), at(P.wood, i > high - 3 ? 0 : seam ? 3 : end ? (d > 0 ? 0 : 3) : d > 0 ? 1 : 2)); p.dot(x + Math.round(i * 0.42) * d + d, 42 + j - Math.round(i * 0.8), at(P.wood, i > high - 3 ? 0 : seam ? 3 : d > 0 ? 1 : 2)); } };
  post(1, 46); post(50, 46); leaf(6, 1); leaf(49, -1); post(1, 91); post(50, 91);
  return outline(p);
}

// ---- where the map is still being built ----
/** A digger at work: its arm goes down, scoops, and comes up in four frames. */
function digger(v: number): Pix {
  const p = new Pix(68, 60), bar = (x0: number, y0: number, x1: number, y1: number, w: number) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n); for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) p.dot(x + a, y + b, at(P.work, b === 0 || a === 0 ? 0 : b < w - 1 && a < w - 1 ? 1 : 2)); } };
  const [ex, ey, bx, by, open] = [[22, 8, 7, 30, 0], [20, 12, 5, 42, 0], [22, 14, 14, 44, 1], [24, 6, 13, 22, 1]][v];
  bar(38, 30, ex, ey, 5); bar(ex, ey, bx + 3, by, 4); p.rect(ex, ey, 4, 4, at(P.iron, 1));
  for (let y = 0; y < 10; y++) for (let x = 0; x < 11; x++) if (x + y > 2 && x < 11 - Math.max(0, y - 6) * 2) p.dot(bx - (open ? 0 : 3) + x, by + y, open && y < 3 ? at(P.wood, x % 3 ? 2 : 3) : at(P.iron, y < 1 ? 0 : x > 7 ? 2 : 1)); for (let i = 0; i < 3; i++) p.rect(bx - (open ? 1 : 3) + i * 4, by + 10, 2, 2, at(P.iron, 0)); // the bucket
  p.rect(28, 46, 38, 11, at(P.iron, 3)); for (let x = 28; x < 66; x += 4) { p.rect(x, 46, 2, 2, at(P.iron, 1)); p.rect(x + (v % 2), 55, 2, 2, at(P.iron, 1)); } for (const x of [32, 41, 50, 59]) { p.rect(x, 49, 5, 5, at(P.iron, 1)); p.rect(x + 1, 50, 2, 2, at(P.iron, 0)); }
  p.rect(32, 32, 33, 13, at(P.work, 1)); p.rect(32, 32, 33, 2, at(P.work, 0)); p.rect(32, 42, 33, 3, at(P.work, 2)); p.rect(60, 34, 5, 11, at(P.work, 2)); for (let y = 35; y < 41; y += 2) p.rect(54, y, 8, 1, at(P.work, 3));
  p.rect(36, 15, 19, 18, at(P.work, 1)); p.rect(35, 13, 21, 3, at(P.work, 0)); p.rect(38, 18, 9, 11, at(P.water, 2)); p.rect(38, 18, 9, 2, at(P.water, 1)); p.rect(49, 18, 4, 11, at(P.water, 3)); for (let i = 0; i < 6; i++) p.rect(39 + i, 27 - i, 2, 1, at(P.water, 0)); p.rect(43, 10, 5, 3, v % 2 ? at(P.red, 1) : at(P.gold, 0));
  return outline(p);
}
function cone(): Pix { const p = new Pix(16, 18); for (let y = 3; y < 15; y++) { const w = 1 + Math.round((y - 3) * 0.32); for (let x = -w; x <= w; x++) p.dot(8 + x, y, (y > 6 && y < 9) || (y > 11 && y < 13) ? at(P.wall, x > 1 ? 1 : 0) : at(P.work, x > w - 2 ? 3 : x < -w + 1 ? 1 : 2)); } p.rect(2, 14, 13, 3, at(P.work, 2)); p.rect(2, 14, 13, 1, at(P.work, 1)); return outline(p); }
function planks(): Pix { const p = new Pix(36, 24); for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { const y = 18 - j * 4, x = 2 + (j % 2) * 2; p.rect(x, y, 30, 4, at(P.wood, 1)); p.rect(x, y, 30, 1, at(P.wood, 0)); p.rect(x, y + 3, 30, 1, at(P.wood, 3)); p.rect(x + 28, y, 2, 4, at(P.wood, 2)); } for (const x of [8, 25]) p.rect(x, 5, 2, 17, at(P.iron, 2)); return outline(p); }
function heap(): Pix { const p = new Pix(36, 24); for (let x = 0; x < 34; x++) { const h = Math.round(18 * Math.sin(((x + 1) / 35) * 3.1416) ** 0.8 + [0, 1, 0, -1, 1, 0, 1][x % 7]); for (let i = 0; i < h; i++) p.dot(1 + x, 22 - i, at(P.wood, i > h - 3 && x < 22 ? 0 : x > 24 || i < 3 ? 3 : (x * 3 + i * 5) % 11 === 0 ? 0 : (x * 2 + i * 3) % 7 === 0 ? 2 : 1)); } return outline(p); }
/** The hull of a big boat on the stocks, half planked: something is coming. */
function hull(): Pix {
  const p = new Pix(116, 66), top = (x: number) => 14 + Math.round(((x - 58) / 58) ** 2 * -9) + (x < 58 ? 0 : 0), deep = (x: number) => { const u = (x - 54) / 58; return 48 - Math.round(u ** 4 * 30) - (x < 12 ? 12 - x : 0); };
  for (let x = 5; x < 112; x++) for (let y = top(x); y <= deep(x); y++) { const row = Math.floor((y - top(x)) / 6), done = row > 2 || (row > 0 && x < 46 + row * 12), rib = x % 10 < 3; if (done) p.dot(x, y, at(P.wood, (y - top(x)) % 6 === 0 ? 0 : (y - top(x)) % 6 === 5 ? 3 : (x + row * 13) % 27 === 0 ? 3 : row > 4 ? 2 : 1)); else if (rib || y < top(x) + 3) p.dot(x, y, at(P.wood, y < top(x) + 1 ? 0 : x % 10 === 0 ? 1 : 2)); }
  for (const x of [20, 40, 62, 84]) { for (let i = 0; i < 16; i++) { p.rect(x + Math.round(i * 0.35), 48 + i - (i > 12 ? 0 : 0), 4, 1, at(P.stone, 2)); p.rect(x + 12 - Math.round(i * 0.35), 48 + i, 4, 1, at(P.stone, 3)); } } p.rect(10, 60, 92, 4, at(P.wood, 2)); p.rect(10, 60, 92, 1, at(P.wood, 1));
  for (let i = 0; i < 40; i++) { p.dot(8, 58 - i, at(P.wood, 0)); p.dot(14, 58 - i, at(P.wood, 1)); if (i % 5 === 0) p.rect(8, 58 - i, 7, 1, at(P.wood, 0)); } // a ladder
  return outline(p);
}
/** Coming soon, says the board: a boat on it, and an arrow out to sea. */
function board(): Pix {
  const p = new Pix(52, 42); for (const x of [9, 39]) { p.rect(x, 28, 4, 13, at(P.wood, 1)); p.rect(x + 3, 28, 1, 13, at(P.wood, 3)); }
  p.rect(2, 2, 48, 28, at(P.wall, 0)); p.rect(4, 4, 44, 24, at(P.water, 4)); p.rect(4, 20, 44, 8, at(P.water, 2)); for (let x = 4; x < 48; x += 8) p.rect(x, 20, 4, 1, at(P.water, 0));
  p.rect(14, 17, 22, 5, at(P.red, 1)); p.rect(16, 22, 18, 1, at(P.red, 2)); p.rect(18, 11, 9, 6, at(P.wall, 0)); p.rect(20, 13, 3, 2, at(P.water, 5)); p.rect(29, 8, 3, 9, at(P.gold, 1)); p.rect(29, 10, 3, 2, at(P.red, 2)); for (let i = 0; i < 4; i++) p.rect(41 + i, 8 + i, 1, 7 - i * 2, at(P.gold, 1)); p.rect(37, 10, 4, 3, at(P.gold, 1));
  return outline(p);
}

/** Letters of data/world.ts, and who paints them. T and Y are the trees of the area: `TREES` says which. */
export const TREES: ((v: number) => Pix)[] = [() => pine(false), () => pine(true), giant, () => birch(true), () => birch(false), () => cypress(false), (v) => palm(v)];
export const TREE = { leafy: -1, pine: 0, snowy: 1, giant: 2, aspen: 3, birch: 4, cypress: 5, palm: 6 };
export const WILD: Record<string, (v: number) => Pix> = {
  t: () => cypress(true), u: mangrove, y: knees, f: fern, E: stump, Q: fallen, '%': dry, Z: drift, J: hut, '&': fire, '^': tent, a: umbrella, z: castle, N: gator, $: airboat, v: bascule, A: digger, V: cone, P: planks, q: heap, K: hull, '!': board,
  1: snowman, 2: sled, 3: rack, 4: tipup, 5: scooter, 6: igloo, 8: seatlog, 9: husky,
};
export const WIDE: Record<string, [number, number]> = { Y: [2, 2], t: [2, 2], u: [2, 2], Q: [4, 2], J: [3, 3], '^': [3, 2], a: [2, 2], N: [3, 1], $: [3, 2], v: [3, 3], A: [4, 3], P: [2, 1], q: [2, 1], K: [7, 3], '!': [3, 2], 2: [2, 1], 3: [2, 1], 5: [2, 1], 6: [3, 2], 8: [2, 1] };
