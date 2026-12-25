// What the six legends leave behind: large to look at, and small on the rack
// that stands by your own pond.
import { LEGENDS } from '../data/legends.ts';
import { AIR } from './nature.ts';
import { art } from './shore.ts';
import { INK, g } from './ui.ts';
import type { Time } from '../data/tackle.ts';

/** The colours of all of them, one letter each; k is the outline. */
const COL: Record<string, string> = { k: INK, w: '#ffffff', G: '#6cb83c', g: '#3c8034', l: '#a8dc58', y: '#f8d850', r: '#e84038', o: '#c07820', Y: '#fcf0a0', b: '#3868b0', B: '#5c98dc', d: '#284880', c: '#f0e4c8', s: '#c8a880', t: '#98745c', T: '#e4eaf0', S: '#b0bccc', p: '#d8a090', P: '#ffb8a8', R: '#f03850', m: '#b01c40' };
const LARGE: Record<string, string> = {
  duchess: '...GG...GG.../..GwkG.GkwG../..GGGGGGGGG../.GlGGGGGGGgG./.GGGgGGGgGGg./.GGGGGGGGGgg./.gyyyyyyyyyg./..gyyyyyyyg../...ggggggg.../..r.y.r.y.r../..r.y.r.y.r../.r..y.r.y..r./.r.y..r..y.r./r..y..r..y..r',
  'old-iron': '......c....../.....ccs...../....ccwss..../...ccswsss.../..cccswssst../.ccscswsstst./cccscwwwsstst/.ccscswsstst./..cccswssst../...ccswsss.../....cswss..../.....sst...../......t......',
  'old-fourlegs': '....BBBBB..../..BBBbBbBBB../.BBbwwwBbBbB./.BbBwwBbBbBb./BBBbwBbBbBbbd/BbBbBbBwBbbbd/BBbBbBbBbbbdd/BbBbBbBbbbbdd/.BbBbbbbbbdd./.bbbbbbbbddd./..bbbbbdddd../....ddddd....',
  'grey-lady': '.p.........p./ppPp.ppp.ppPp/pPPPPPPPPPPPp/.TwwwwwwwwTS./.TwwwwwwwwTS./..TwwwwwwTS../..TwwwwwwTS../...TwwwwTS.../...TwwwwTS.../....TwwTS..../....TwwTS..../.....TwS...../.....TTS...../......S......',
  'old-winter': '.....ooo...../....o...o..../.....yyy...../....yYyyo..../...yYyyyyo.../...yYyyyyo.../..yYyyyyyoo../..yYyYYyyoo../..yYyyyyyoo../.yYyyyyyyyoo./yYyyyyyyyyyoo/ooooooooooooo/.....kkk...../......k......',
  messenger: '......PPP.../.....PRRRm../.....RRRRm../......RRm.../......Rm..../.....Rm...../....Rm....../...PRm....../...PRm....../....PRm...../.....PRm..../......PRm.../......PRm.../.....PRm..../....PRm...../...Rm.......',
};
const SMALL: Record<string, string> = {
  duchess: 'GG.GG/GkGkG/lGGGg/.yyy./r.y.r/r.r.r', 'old-iron': '..c../.cws./ccwst/.cws./..s..', 'old-fourlegs': '.BBB./BwwBb/BwBbb/BbBbd/.bbd.', 'grey-lady': 'pPPPp/TwwwS/.TwS./.TwS./..S..', 'old-winter': '..o../.Yyo./.Yyo./YyyyO/..k..'.replace('O', 'o'), messenger: '.PR../..Rm./.Rm../Rm.../.Rm../..Rm.',
};
/** Text art with a dark line all round it. */
const ringed = (map: string): string => {
  const rows = map.split('/'), at = (x: number, y: number): boolean => (rows[y]?.[x] ?? '.') !== '.', w = Math.max(...rows.map((r) => r.length));
  return Array.from({ length: rows.length + 2 }, (_, j) => Array.from({ length: w + 2 }, (_, i) => { const x = i - 1, y = j - 1; return at(x, y) ? rows[y][x] : at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? 'k' : '.'; }).join('')).join('/');
};
const big = Object.fromEntries(Object.entries(LARGE).map(([k, v]) => [k, ringed(v)])), little = Object.fromEntries(Object.entries(SMALL).map(([k, v]) => [k, ringed(v)]));
/** One trophy, `k` times as large, with its middle at x. y is its top. Returns its height. */
export function trophy(id: string, x: number, y: number, k = 1): number {
  const c = art(big[id], COL, `trophy${id}`, AIR.day);
  g.drawImage(c, Math.round(x - (c.width * k) / 2), Math.round(y), c.width * k, c.height * k);
  return c.height * k;
}
export const RACK = 58;
/** The rack on the bank by your pond, with its middle at x and its feet at y: a hook for each legend, and what you won. */
export function rack(x: number, y: number, won: string[], t: number, time: Time): void {
  const G = AIR[time], x0 = Math.round(x - RACK / 2), top = y - 21, wood = (w: number, h: number, key: string): HTMLCanvasElement => art(Array.from({ length: h }, (_, j) => Array.from({ length: w }, (_, i) => (i === 0 || i === w - 1 || j === 0 || j === h - 1 ? 'k' : (h > w ? i === 1 : j === 1) ? 'c' : (i * 3 + j * 7) % 11 === 0 ? 't' : 's')).join('')).join('/'), { k: '#4c3428', c: '#d8a468', s: '#b07c48', t: '#8c5c38' }, `rack${key}`, G);
  g.drawImage(wood(4, 20, 'post'), x0 + 1, top + 2); g.drawImage(wood(4, 20, 'post'), x0 + RACK - 5, top + 2); g.drawImage(wood(RACK, 5, 'beam'), x0, top);
  LEGENDS.forEach((l, i) => {
    const cx = x0 + 9 + i * 8, sway = won.includes(l.id) ? Math.round(Math.sin(t * 1.3 + i * 1.9) * 0.7) : 0;
    g.fillStyle = time === 'night' ? '#6c7484' : '#e8e4d0'; g.fillRect(cx, top + 5, 1, 2); if (!won.includes(l.id)) { g.fillRect(cx - 1, top + 7, 2, 1); return; }
    g.drawImage(art(little[l.id], COL, `small${l.id}`, G), cx - 3 + sway, top + 6);
  });
}
