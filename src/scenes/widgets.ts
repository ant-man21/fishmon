// Pieces shared by several screens: page backgrounds, scrolling, team rows,
// move cards and the full summary of one fish.
import { ABILITIES } from '../data/abilities.ts';
import { THEMES } from '../data/people.ts';
import { STYLES, tipFor } from '../data/styles.ts';
import { ITEMS } from '../data/items.ts';
import { COVER } from '../data/places.ts';
import { RODS, SPOT_BY, TACKLE_BY, TIMES, TIME_INFO } from '../data/tackle.ts';
import { RARITY, local, needs, rarity, sizeText, waysOf, weightText, climateAt } from '../battle/fishing.ts';
import { tackleIcon } from '../gfx/shore.ts';
import { records } from '../save.ts';
import { CLIMATE, MOVES, describe, type Move, type Weather } from '../data/moves.ts';
import { TYPE_INFO } from '../data/types.ts';
import { NATURES, bonus, bst, maxHp, spec, stats, xpFor, type Mon } from '../battle/mon.ts';
import { backdrop, bands } from '../gfx/backdrop.ts';
import type { Species } from '../data/species.ts';
import { fish, icon, swimming } from '../gfx/sprites.ts';
import { text, wrap } from '../gfx/font.ts';
import { DIM, INK, TINY, badge, box, canvas, clipped, face, g, hot, hpBar, label, outline, panel, scrolled, statusBadge, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { mix } from '../art/color.ts';

let page: HTMLCanvasElement | null = null, pageKey = '';
/** Deep blue water with slow bubbles, behind every menu page. */
export function pageBg(t: number, a = '#4c9cc8', b = '#1c4478'): void {
  const key = `${canvas.width}x${canvas.height}${a}${b}`;
  if (key !== pageKey) {
    page = document.createElement('canvas'); page.width = canvas.width; page.height = canvas.height; pageKey = key;
    bands(page.getContext('2d')!, 0, 0, page.width, page.height, a, b, 9);
  }
  g.drawImage(page!, 0, 0);
  for (let i = 0; i < 14; i++) {
    const s = Math.sin(i * 91.7) * 0.5 + 0.5, k = (t * (0.03 + s * 0.04) + i * 0.137) % 1, r = 1 + (i % 4), x = Math.round(((i * 0.618) % 1) * view.w + Math.sin(t + i) * 4), y = Math.round((1 - k) * (view.h + 20) - 10);
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.fillRect(x - r + 1, y - r, r * 2 - 1, 1); g.fillRect(x - r + 1, y + r, r * 2 - 1, 1); g.fillRect(x - r, y - r + 1, 1, r * 2 - 1); g.fillRect(x + r, y - r + 1, 1, r * 2 - 1);
  }
}

/** A list you can drag. Call run() with the height of its contents each frame. */
export class Scroll {
  y = 0;
  run(area: Rect, content: number): number {
    const max = Math.max(0, content - area.h);
    this.y = Math.max(0, Math.min(max, this.y + scrolled()));
    if (max > 0) { const h = Math.max(14, (area.h * area.h) / content), y = area.y + (this.y / max) * (area.h - h); g.fillStyle = 'rgba(20,28,60,0.45)'; g.fillRect(Math.round(area.x + area.w - 3), Math.round(y), 2, Math.round(h)); }
    return Math.round(this.y);
  }
}

export function drawIcon(id: string, x: number, y: number, t = 0, dark = false): void {
  const c = icon(id);
  if (!c) return;
  const by = Math.round(y + (t ? Math.round(Math.sin(t * 5) * 0.8) : 0));
  if (dark) g.globalAlpha = 0.45;
  g.drawImage(c, Math.round(x), by);
  g.globalAlpha = 1;
}

const TICK = '...kkkkk.../.kkgggggkk./.kggggggwk./kgggggGwwwk/kgggggwwwgk/kwwggwwwggk/kwwwwwwgggk/kGwwwwggggk/.kGwwgggGk./.kkGGGGGkk./...kkkkk...'.split('/');
let seal: HTMLCanvasElement | null = null;
/** You caught one: a green seal with a tick, 11 pixels wide, the same on every page. */
export function tick(x: number, y: number): void {
  if (!seal) { seal = document.createElement('canvas'); seal.width = seal.height = 11; const q = seal.getContext('2d')!; TICK.forEach((l, j) => [...l].forEach((c, i) => { if (c === '.') return; q.fillStyle = { k: INK, g: '#38a858', G: '#2c8848', w: '#ffffff' }[c]!; q.fillRect(i, j, 1, 1); })); }
  g.drawImage(seal, Math.round(x), Math.round(y));
}

/** One fish in a team list. Returns 'row' or 'act' when tapped. */
export function monRow(id: string, r: Rect, m: Mon, o: { t: number; act?: string; actOff?: boolean; on?: boolean; clip?: Rect; plain?: boolean }): '' | 'row' | 'act' {
  const s = spec(m), dead = m.hp <= 0, top = maxHp(m), actW = o.act ? 40 : 0, ar = { x: r.x + r.w - actW - 4, y: r.y + 4, w: actW, h: r.h - 8 };
  const a = o.act && !o.actOff ? hot(`${id}-a`, ar, o.clip) : null; // asked first, so it wins over the row under it
  const h = hot(id, r, o.clip);
  box(r, dead ? '#a89098' : o.on ? '#bce4f0' : h.held ? '#dce8ec' : '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.16)' });
  if (h.focus) outline(r);
  if (o.act) face(ar, o.act, { tiny: true, off: o.actOff, col: o.actOff ? '#98a4b0' : '#d8703c' }, a ?? undefined);
  drawIcon(m.sp, r.x + 3, r.y + r.h / 2 - 12, dead ? 0 : o.t, dead);
  const x = r.x + 38, w = r.w - 38 - actW - 10;
  label(s.name, x, r.y + 4, INK);
  if (m.st) statusBadge(m.st, x + width(s.name) + 5, r.y + 4);
  if (o.plain) { s.types.forEach((t, i) => badge(t, x + i * 40, r.y + r.h - 13)); tiny(`Lv${m.lv}`, r.x + r.w - actW - 9, r.y + r.h - 11, DIM, { align: 'right' }); }
  else {
    tiny(`Lv${m.lv}`, x, r.y + r.h - 9);
    hpBar(x + 24, r.y + r.h - 9, Math.max(20, w - 24 - 34), m.hp / top);
    tiny(`${m.hp}/${top}`, x + w, r.y + r.h - 9, INK, { align: 'right' });
  }
  return a?.hit ? 'act' : h.hit ? 'row' : '';
}

const CAT = { P: ['PHYS', '#c85838'], S: ['SPEC', '#4878c0'], '-': ['STATUS', '#808890'] } as const;
/** A move with everything there is to say about it. Returns its height. */
export function moveCard(m: Move, x: number, y: number, w: number, o: { pp?: number; lv?: string; draw?: boolean; real?: boolean } = {}): number {
  const a = wrap(describe(m), w - 10), b = o.real === false ? [] : wrap(local(m.real), w - 12, TINY), h = 27 + a.length * 9 + b.length * 7 + (b.length ? 3 : 0);
  if (o.draw === false) return h;
  const col = m.type ? TYPE_INFO[m.type].col : '#80889c';
  box({ x, y, w, h }, '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.14)' });
  g.fillStyle = col; g.fillRect(x + 1, y + 2, w - 2, 11);
  g.fillStyle = mix(col, '#101830', 0.35); g.fillRect(x + 1, y + 13, w - 2, 1);
  label(m.name, x + 5, y + 4, '#ffffff', { shadow: 'rgba(20,24,48,0.5)' });
  if (m.type) tiny(m.type, x + w - 5, y + 5, '#ffffff', { align: 'right' });
  if (o.lv) tiny(o.lv, x + w - 5 - (m.type ? width(m.type, TINY) + 7 : 0), y + 5, 'rgba(255,255,255,0.8)', { align: 'right' });
  const [cn, cc] = CAT[m.cat];
  g.fillStyle = cc; g.fillRect(x + 5, y + 16, width(cn, TINY) + 4, 7); tiny(cn, x + 7, y + 17, '#ffffff');
  tiny(`POW ${m.counter ? '?' : m.pow || '-'}`, x + 38, y + 17, INK); tiny(`ACC ${m.acc || '-'}`, x + 76, y + 17, INK); tiny(`PP ${o.pp !== undefined ? `${o.pp}/` : ''}${m.pp}`, x + 114, y + 17, INK);
  a.forEach((s, i) => label(s, x + 5, y + 26 + i * 9, INK));
  b.forEach((s, i) => tiny(s, x + 6, y + 28 + a.length * 9 + i * 7, '#58809c'));
  return h;
}

export const STATS = ['HP', 'ATTACK', 'DEFENSE', 'SP. ATK', 'SP. DEF', 'SPEED'];
export function statBars(vals: readonly number[], x: number, y: number, w: number, full: number, o: { up?: number; down?: number } = {}): void {
  vals.forEach((v, i) => {
    const yy = y + i * 10, q = Math.min(1, v / full), c = q > 0.62 ? '#48b878' : q > 0.42 ? '#88b840' : q > 0.28 ? '#e0b030' : '#e07848';
    tiny(STATS[i], x, yy + 1, i === o.up ? '#c04830' : i === o.down ? '#4068c0' : DIM);
    tiny(String(v), x + 48, yy + 1, INK, { align: 'right' });
    g.fillStyle = '#c8d4d8'; g.fillRect(x + 52, yy + 1, w - 52, 5);
    g.fillStyle = c; g.fillRect(x + 52, yy + 1, Math.round((w - 52) * q), 5);
    g.fillStyle = mix(c, '#ffffff', 0.4); g.fillRect(x + 52, yy + 1, Math.round((w - 52) * q), 1);
  });
}

/** Everything about one fish on a team, drawn inside a scrolling area. `more` draws something of its own near the top and returns its height. */
export function summary(m: Mon, r: Rect, sc: Scroll, t: number, more?: (x: number, y: number, w: number) => number): void {
  const s = spec(m), st = stats(m), [nat, up, down] = NATURES[m.nat], ab = ABILITIES[m.abil], it = m.item ? ITEMS[m.item] : null;
  let H = 0;
  clipped(r, () => {
    const x = r.x, w = r.w - 5, y0 = r.y - Math.round(sc.y);
    let y = y0;
    panel({ x, y, w, h: 84 }, TYPE_INFO[s.types[0]].col);
    const c = s.giant ? swimming(m.sp, 96, t * 0.8) : fish(m.sp, 'front', t * 0.8);
    g.fillStyle = mix(TYPE_INFO[s.types[0]].col, '#ffffff', 0.72); g.fillRect(x + 4, y + 4, 106, 76);
    if (c) g.drawImage(c, x + 57 - (c.width >> 1), y + 42 - (c.height >> 1) + Math.round(Math.sin(t * 2) * 1.5));
    const tx = x + 115;
    label(s.name, tx, y + 7, INK);
    tiny(`Lv ${m.lv}  ${nat}`, tx, y + 19);
    s.types.forEach((q, i) => badge(q, tx + i * 41, y + 28));
    hpBar(tx, y + 42, w - 122, m.hp / st[0]);
    tiny(`HP ${m.hp}/${st[0]}`, tx, y + 50, INK);
    if (m.st) statusBadge(m.st, tx + 62, y + 49);
    const f = m.lv >= 100 ? 1 : (m.xp - xpFor(m.lv)) / (xpFor(m.lv + 1) - xpFor(m.lv));
    tiny('XP', tx, y + 62); g.fillStyle = '#c8d4d8'; g.fillRect(tx + 11, y + 63, w - 133, 3); g.fillStyle = '#4890d8'; g.fillRect(tx + 11, y + 63, Math.round((w - 133) * Math.max(0, Math.min(1, f))), 3);
    tiny(!more && m.m && m.kg ? `${sizeText(m.m)}, ${weightText(m.kg)}` : s.kind, tx, y + 72);
    y += 88; if (more) y += more(x, y, w);
    const lines = [...wrap(ab.text, w - 12), ...(it ? wrap(it.text, w - 12) : [])], la = wrap(ab.text, w - 12).length, ph = 14 + lines.length * 9 + (it ? 13 : 0) + 3;
    panel({ x, y, w, h: ph });
    tiny('ABILITY', x + 6, y + 5); label(ab.name, x + 42, y + 4, '#2c6c98');
    lines.slice(0, la).forEach((q, i) => label(q, x + 6, y + 14 + i * 9));
    if (it) { const yy = y + 15 + la * 9; tiny('ITEM', x + 6, yy + 1); label(it.name, x + 42, yy, '#b06820'); lines.slice(la).forEach((q, i) => label(q, x + 6, yy + 10 + i * 9)); }
    y += ph + 4;
    const extra = bonus(m), big = m.m ? 11 : 0; // only a fish somebody measured is known to be big or small
    panel({ x, y, w, h: 68 + big });
    if (big) { const all = `STRENGTH ${bst(s) + extra}`; tiny(all, x + 6, y + 67, INK); tiny(extra ? `${Math.abs(extra)} ${extra > 0 ? 'ABOVE' : 'BELOW'} THE USUAL ${bst(s)}` : 'USUAL FOR ITS KIND', x + 12 + width(all, TINY), y + 67, extra > 0 ? '#2c7c58' : extra ? '#b83828' : DIM); }
    statBars(st, x + 6, y + 5, w - 14, m.lv * 2.4 + 60, { up: up === down ? -1 : up, down: up === down ? -1 : down });
    y += 72 + big;
    for (const v of m.moves) y += moveCard(MOVES[v.id], x, y, w, { pp: v.pp }) + 3;
    H = y - y0;
  });
  sc.run(r, H);
}
/** How to catch one: bait, time, place, and a tip. Returns its height. */
export function catchCard(f: Species, x: number, y: number, w: number): number {
  const k = waysOf(f), rec = records[f.id], y0 = y, col = TYPE_INFO[f.types[0]].col;
  panel({ x, y, w, h: 28 }, col);
  tiny(RARITY[rarity(f)], x + 7, y + 7, INK);
  tiny(rec?.caught ? `${rec.caught} CAUGHT` : 'NOT CAUGHT YET', x + w - 7, y + 7, rec?.caught ? '#2c7c58' : DIM, { align: 'right' });
  tiny(rec?.m ? `YOUR BIGGEST: ${sizeText(rec.m)}, ${weightText(rec.kg ?? 0)}` : `RECORD: ${sizeText(f.m)}, ${weightText(f.kg)}`, x + 7, y + 17, '#2c6c98');
  y += 32;
  const rows = Math.ceil(k.bait.length / 2), half = (w - 12) / 2;
  panel({ x, y, w, h: 14 + rows * 16 });
  tiny('IT TAKES, BEST FIRST', x + 7, y + 6);
  k.bait.forEach((b, i) => { const X = x + 7 + (i % 2) * half, Y = y + 13 + (i >> 1) * 16; tackleIcon(b, X, Y); label(TACKLE_BY[b].name, X + 16, Y + 3, INK); });
  y += 18 + rows * 16;
  panel({ x, y, w, h: 30 });
  tiny('IT FEEDS AT', x + 7, y + 6);
  const tw = (w - 14 - 9) / 4;
  TIMES.forEach((t, i) => { const on = k.time.includes(t); box({ x: x + 7 + i * (tw + 3), y: y + 14, w: tw, h: 11 }, on ? TIME_INFO[t].col : '#d0d4cc', on ? INK : '#a8b0b0', { round: 1 }); tiny(TIME_INFO[t].name, x + 7 + i * (tw + 3) + tw / 2, y + 17, on ? '#ffffff' : '#a0a8a8', { align: 'center' }); });
  y += 34;
  const bite = f.hook.teeth ? 9 : 0;
  panel({ x, y, w, h: 30 + bite });
  tiny('IT KEEPS TO, BEST FIRST', x + 7, y + 6);
  k.cover.forEach((c, i) => { const X = x + 7 + i * (tw + 3); box({ x: X, y: y + 14, w: tw, h: 11 }, COVER[c].col, INK, { round: 1 }); tiny(COVER[c].name, X + tw / 2, y + 17, '#ffffff', { align: 'center' }); });
  if (bite) tiny('ITS TEETH CUT THE LINE, UNLESS THERE IS A WIRE LEADER', x + 7, y + 28, '#c05028');
  y += 34 + bite;
  for (const [name, txt] of [['ROD', k.bait.every((b) => TACKLE_BY[b].kind === 'GEAR') ? `None. Take the ${TACKLE_BY[k.bait[0]].name}` : needs(f) < 2 ? 'Any rod will do' : `${needs(f)}: ${RODS[needs(f) - 1].name}${needs(f) < RODS.length ? ' or better' : ''}`], ['FISHING SPOTS', k.at.map((s) => SPOT_BY[s].name).join(', ')], ['IN THE REAL WORLD', local(f.hook.where)], ['TIP', local(f.hook.tip)]] as const) {
    const l = wrap(txt, w - 14);
    panel({ x, y, w, h: 18 + l.length * 9 });
    tiny(name, x + 7, y + 6); l.forEach((s, i) => label(s, x + 7, y + 15 + i * 9, INK));
    y += 22 + l.length * 9;
  }
  return y - y0;
}
/** The space under the page heading, centred and no wider than asked. */
export function area(maxW = 320, foot = 0): Rect {
  const v = view, y = v.top + 27, w = Math.min(v.w - v.left - v.right - 8, maxW);
  return { x: Math.round(v.left + (v.w - v.left - v.right - w) / 2), y, w: Math.round(w), h: v.h - y - 4 - v.bottom - foot };
}
/** The two fish that go first, face to face in the water they will fight in. */
export function faceOff(r: Rect, mine: string, foe: string, at: string, t: number): void {
  if (r.h < 60) return;
  const h = Math.min(r.h, 132), q = { x: r.x, y: Math.round(r.y + (r.h - h) / 2), w: r.w, h }, w = r.w - 4;
  box(q, '#1c4478');
  clipped({ x: q.x + 2, y: q.y + 2, w, h: h - 4 }, () => {
    g.save(); g.translate(q.x + 2, q.y + 2);
    backdrop(at, w, h - 4, t);
    [mine, foe].forEach((id, i) => {
      const c = fish(id, 'side', t * 0.9 + i * 0.4);
      if (!c) return;
      g.save(); g.translate(Math.round(w * (i ? 0.75 : 0.25)), Math.round(h * 0.46 + Math.sin(t * 2 + i * 2) * 2)); if (!i) g.scale(-1, 1); g.drawImage(c, -(c.width >> 1), -(c.height >> 1)); g.restore();
    });
    text(g, 'VS', w / 2, 6, '#f8d850', { align: 'center', scale: 2, shadow: '#28304c' });
    const k = climateAt(at); if (k) { climateTag(k, w / 2 - width(CLIMATE[k].name, TINY) / 2 - 3, h - 24); tiny(CLIMATE[k].text.toUpperCase(), w / 2, h - 12, '#ffffff', { align: 'center' }); }
    g.restore();
  });
}

/** The badge of a place where the weather never changes. Returns how wide it is. */
export function climateTag(k: Weather, x: number, y: number, right = false): number {
  const c = CLIMATE[k], w = width(c.name, TINY) + 7, X = right ? x - w : x;
  box({ x: X, y, w, h: 9 }, c.col, INK, { round: 1 }); tiny(c.name, X + 4, y + 2, '#ffffff');
  return w;
}
/** The badge that says how somebody battles. `right`: x is where it ends. Returns how wide it is. */
export function styleTag(style: string, x: number, y: number, right = false): number {
  const s = STYLES[style], w = width(s.name, TINY) + 7, X = right ? x - w : x;
  box({ x: X, y, w, h: 9 }, s.col, INK, { round: 1 }); tiny(s.name, X + 4, y + 2, '#ffffff');
  return w;
}
/** What they do and how to beat it. Returns the height of the panel. */
export function styleCard(style: string, theme: string | undefined, x: number, y: number, w: number, climate?: Weather | null): number {
  const s = STYLES[style], a = wrap(s.about, w - 14), b = wrap(tipFor(s, climate), w - 43, TINY), h = 21 + a.length * 9 + Math.max(1, b.length) * 7;
  panel({ x, y, w, h }, s.col); const k = styleTag(style, x + 7, y + 5); if (theme) tiny(THEMES[theme].name, x + 12 + k, y + 7, DIM);
  a.forEach((q, i) => label(q, x + 7, y + 17 + i * 9, INK)); tiny('BEAT IT', x + 7, y + 19 + a.length * 9, '#2c7c58'); b.forEach((q, i) => tiny(q, x + 40, y + 19 + a.length * 9 + i * 7, INK));
  return h;
}
