// The tackle box, in two steps: what goes on the line, then how it is rigged.
// The second step only asks what fits: a hook for bait and soft lures, a size
// for lures, a wire leader for anything with a line.
import { TACKLE, TACKLE_BY, HOOKS, RODS, SHELVES, SIZES, SPOTS, WIRE, shelfOf, type HookId, type Shelf, type Size, type Tackle } from '../data/tackle.ts';
import { chum } from '../battle/bag.ts';
import { mastered, noted } from '../battle/log.ts';
import { alone, bestBait, has as owns, castOnly, chummed, count, fits, here, hookOf, hooksFor, keen, needs, rodOf, sizeOf, stays, takes, timeAt, waysOf, wired, type Angler } from '../battle/fishing.ts';
import { placeOf } from '../data/places.ts';
import { sfx } from '../audio.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { RIM, boards, compartments, tackleBox } from '../gfx/rooms.ts';
import { tackleIcon } from '../gfx/shore.ts';
import { DIM, INK, box, button, clipped, g, header, hot, label, outline, panel, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { loadAngler, records, saveAngler } from '../save.ts';
import { go, type Scene } from './app.ts';
import { ShopScene } from './shop.ts';
import { WaterScene } from './water.ts';
import { Scroll, area } from './widgets.ts';

const TABS = Object.keys(SHELVES) as Shelf[];
const cap = (s: string): string => s.toUpperCase();

export class TackleScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private a: Angler = loadAngler();
  private sc = new Scroll();
  private kind: Shelf;
  /** the second step: what is being rigged, and how. Nothing changes until it is used */
  private pick: Tackle | null = null;
  private rig: { hook: HookId; size: Size; wire: boolean } = { hook: 'plain', size: 1, wire: false };
  constructor(kind?: Shelf) { this.kind = kind ?? shelfOf(this.a.bait); }

  private open(k: Tackle): void {
    const { a } = this, h = a.hook ?? 'plain';
    if (k.kind === 'GEAR') { this.use(k); return; }
    this.pick = k; this.sc.y = 0;
    this.rig = { hook: takes(k.id, h) && (h === 'plain' || count(a, h) > 0) ? h : 'plain', size: a.size ?? 1, wire: !!a.wire && count(a, 'wire') > 0 };
  }
  private use(k: Tackle): void {
    const { a, rig } = this;
    if (k.id !== a.bait || (this.pick && hooksFor(k.id).length && rig.hook !== (a.hook ?? 'plain'))) a.weed = 0; // tied on fresh
    a.bait = k.id;
    if (this.pick) { if (hooksFor(k.id).length) a.hook = rig.hook; if (k.action) a.size = rig.size; a.wire = rig.wire; }
    saveAngler(a); sfx('tick'); go(new WaterScene(`${k.name}. ${mastered(a, k.id) ? k.action?.how ?? k.about : k.about}`));
  }
  /** Fish at this place that take it and are within reach, how many of them feed now, and the rod the next one asks for. */
  private takers(k: Tackle, size: Size): [number, number, number] {
    const { a } = this, p = placeOf(a.spot, a.place?.[a.spot]), any = here(a.spot).filter((f) => stays(f, p) >= 0.6 && waysOf(f).bait.includes(k.id) && (!k.action || fits(f, size)));
    const all = any.filter((f) => k.kind === 'GEAR' || needs(f) <= rodOf(a)), far = any.filter((f) => !all.includes(f)).map(needs);
    return [all.length, all.filter((f) => keen(f, k.id, timeAt(a.clock)) >= 0.6).length, far.length ? Math.min(...far) : 0];
  }
  frame(dt: number): void {
    this.t += dt;
    boards('dock');
    const { pick } = this;
    if (header(pick ? pick.name : 'Tackle box')) { if (pick) { this.pick = null; this.sc.y = 0; } else { go(new WaterScene()); return; } }
    if (this.pick) this.rigging(this.pick); else this.choosing();
  }

  /** Step one: bait, lure or net. */
  private choosing(): void {
    const { a } = this, land = view.land, out = area(land ? 480 : 320), r = { ...out, x: out.x + RIM, w: out.w - RIM * 2 }, best = bestBait(a), on = TACKLE_BY[a.bait], hk = hookOf(a), foot = land ? -4 : 26, tw = Math.floor((r.w - 9) / 4);
    const rigged = [on.kind === 'LURE' ? SIZES[sizeOf(a)].name : '', on.kind === 'GEAR' ? '' : !hooksFor(on.id).length ? 'its own hooks' : `${hk} hook`, wired(a) ? 'wire' : ''].filter(Boolean).join(', ');
    // what is on the line now
    tackleBox(r.x, r.w, r.y - 3, r.y + 35, r.y + r.h - foot - 3);
    const top: Rect = { x: r.x, y: r.y + 3, w: land ? Math.floor(r.w * 0.52) : r.w, h: 28 }, change = on.kind !== 'GEAR';
    panel(top, '#c87838'); tackleIcon(on.id, top.x + 8, top.y + 8, sizeOf(a)); label(on.name, top.x + 28, top.y + 6, INK); tiny(on.kind === 'GEAR' ? 'READY TO USE' : cap(`${RODS[rodOf(a) - 1].name}, ${rigged}`), top.x + 28, top.y + 17, '#a05820');
    if (change && button('rig', { x: top.x + top.w - 50, y: top.y + 5, w: 44, h: 18 }, hooksFor(on.id).length ? 'HOOK' : 'SIZE', { tiny: true, col: '#d8703c' })) this.open(on);
    TABS.forEach((k, i) => { if (button(`tab-${k}`, { x: r.x + i * (tw + 3), y: r.y + 43, w: tw, h: 18 }, SHELVES[k].name, { tiny: true, col: this.kind === k ? '#d8703c' : '#48688c' })) { this.kind = k; this.sc.y = 0; } });
    const lone = alone(a), other = !lone && shelfOf(best) !== this.kind, note = wrap(cap(`${SHELVES[this.kind].about}${other ? ` Best here now: ${TACKLE_BY[best].name}.` : ''}`), r.w - 8, TINY), y1 = r.y + 64 + note.length * 8;
    note.forEach((s, i) => tiny(s, r.x + 4, r.y + 64 + i * 8, '#ffffff', { shadow: '#183858' }));
    const q: Rect = { x: r.x, y: y1, w: r.w, h: r.y + r.h - y1 - foot - 17 }, cols = land ? 2 : 1, w = Math.floor((r.w - 5 - (cols - 1) * 4) / cols), h = 31;
    const works = (k: Tackle): number => (lone ? +(noted(a, a.spot, k.id, records).length > 0) : k.id === best ? 2 : +(this.takers(k, a.size ?? 1)[0] > 0)); // what works here comes first, as far as you know
    const list = TACKLE.filter((k) => shelfOf(k.id) === this.kind).map((k) => ({ k, r: castOnly(a.spot, k.id) ? 5 : count(a, k.id) > 0 ? 2 - works(k) : owns(a, k.id) ? 3 : 4 })).sort((x, y) => x.r - y.r).map((x) => x.k);
    clipped(q, () => {
      list.forEach((k, i) => {
        const own = owns(a, k.id), notes = lone ? noted(a, a.spot, k.id, records).length : 0, n = count(a, k.id), no = castOnly(a.spot, k.id), has = n > 0 && !no, c: Rect = { x: q.x + (i % cols) * (w + 4), y: q.y - Math.round(this.sc.y) + Math.floor(i / cols) * (h + 3), w, h }, b = has ? hot(`bait-${k.id}`, c, q) : null, [all, now, far] = own ? this.takers(k, a.size ?? 1) : [0, 0, 0], from = SPOTS.find((s) => s.gift.includes(k.id));
        box(c, !has ? '#a8b4bc' : k.id === a.bait ? '#bce4f0' : b!.held ? '#dce8ec' : '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.16)' });
        if (!has) g.globalAlpha = 0.5; tackleIcon(k.id, c.x + 8, c.y + h / 2 - 7); g.globalAlpha = 1;
        label(k.name, c.x + 29, c.y + 6, INK);
        if (has && !lone && k.id === best) { const bx = c.x + 34 + width(k.name); box({ x: bx, y: c.y + 5, w: 41, h: 9 }, '#d8703c', INK, { round: 1 }); tiny('BEST NOW', bx + 21, c.y + 7, '#ffffff', { align: 'center' }); }
        if (own) tiny(n > 1e6 ? 'NEVER RUNS OUT' : n ? `${n} LEFT` : 'NONE LEFT', c.x + w - 7, c.y + 7, no ? DIM : !has ? '#a03828' : n < 4 && k.kind !== 'GEAR' && this.kind !== 'LURE' ? '#c05028' : DIM, { align: 'right' });
        tiny(own && no ? 'CANNOT BE CAST ON THE ICE' : own && !has ? (k.kind === 'BAIT' ? 'GATHER SOME, OR BUY IT IN THE SHOP' : 'THE SHOP SELLS IT') : own && lone ? (notes ? `IN YOUR NOTES FOR ${notes} KIND${notes > 1 ? 'S' : ''} HERE` : 'NOTHING IN YOUR NOTES FOR THIS WATER') : own ? (all ? `${all === 1 ? '1 KIND HERE TAKES' : `${all} KINDS HERE TAKE`} IT, ${now} FEEDING NOW` : far ? `HERE IT TAKES A ${cap(RODS[far - 1].name)}` : 'NOTHING HERE TAKES IT') : k.kind === 'GEAR' ? `BEAT ${cap(from?.rival ?? '')} TO GET IT` : `IN THE SHOP ONCE YOU BEAT ${cap(from?.rival ?? '')}`, c.x + 29, c.y + 19, lone && has ? (notes ? '#2c7c58' : DIM) : has && now ? '#2c7c58' : '#a05038');
        if (b?.focus) outline(c);
        if (b?.hit) this.open(k);
      });
    });
    this.sc.run(q, Math.ceil(list.length / cols) * (h + 3));
    // what else is in the box fills the rest of the tray
    const low = q.y + Math.ceil(list.length / cols) * (h + 3) + 3, rest = q.y + q.h - low; if (rest > 24) compartments({ x: q.x + 1, y: low, w: q.w - 2, h: rest }, [...HOOKS.map((k) => k.id), 'wire', ...TACKLE.filter((k) => k.kind === 'LURE').map((k) => k.id)].filter((id) => id !== 'plain' && (id in TACKLE_BY ? shelfOf(id) !== this.kind : true)).map((id): [string, number] => [id, count(a, id)]).filter((k) => k[1] > 0));
    // the shop, and chum for the water: below the box, or in its lid where the screen is wide
    const fx = land ? top.x + top.w + 4 : out.x, fw = land ? r.x + r.w - fx : out.w, half = Math.floor((fw - 4) / 2), fy = land ? top.y : r.y + r.h - foot, fh = land ? top.h : foot, tubs = count(a, 'chum'), thrown = chummed(a), left = thrown ? Math.ceil((a.chum!.until - a.clock) / 60) : 0;
    if (button('shop', { x: fx, y: fy, w: half, h: fh }, 'SHOP', { tiny: true, col: '#d09028', sub: `${a.coins ?? 0} COINS` })) go(new ShopScene(() => go(new TackleScene(this.kind)), this.kind === 'LURE' ? 'lures' : this.kind === 'PLASTIC' ? 'plastics' : 'bait'));
    if (button('chum', { x: fx + half + 4, y: fy, w: fw - half - 4, h: fh }, thrown ? 'CHUM IS OUT' : 'THROW CHUM', { tiny: true, col: thrown ? '#7890a4' : '#b0586c', off: thrown || !tubs, sub: thrown ? `${left} HOUR${left > 1 ? 'S' : ''} LEFT` : tubs > 1e6 ? 'NEVER RUNS OUT' : tubs ? `${tubs} IN THE BOAT` : 'MADE FROM BIG FISH' })) { chum(a); saveAngler(a); sfx('splash'); go(new WaterScene('In goes the bucket. For three hours far more fish come close, big hunters first.')); }
  }

  /** Step two: only the choices this one leaves open. */
  private rigging(k: Tackle): void {
    const { a, rig } = this, land = view.land, r = area(land ? 480 : 320), foot = 28, q: Rect = { x: r.x, y: r.y, w: r.w, h: r.h - foot - 4 }, cols = land ? 2 : 1, w = Math.floor((q.w - 5 - (cols - 1) * 4) / cols), hooks = hooksFor(k.id), size = k.action ? rig.size : 1;
    const col = [0, 0], y0 = q.y - Math.round(this.sc.y);
    /** a box with a title in one of the columns; returns where its inside begins */
    const part = (c: number, h: number, title: string, frame: string): Rect => { c = Math.min(c, cols - 1); const b: Rect = { x: q.x + c * (w + 4), y: y0 + col[c], w, h }; col[c] += h + 4; panel(b, frame); if (title) label(title, b.x + 8, b.y + 7, INK); return b; };
    clipped(q, () => {
      const about = wrap(k.about, w - 40, TINY), lone = alone(a), notes = lone ? noted(a, a.spot, k.id, records).length : 0, how = k.action ? wrap(cap(mastered(a, k.id) ? k.action.how : 'How it wants to be worked is for you to find out.'), w - 40, TINY) : [], own = hooks.length ? [] : wrap(k.soft === 'guarded' ? 'READY TO FISH. ITS OWN HOOKS HAVE A WEED GUARD.' : 'READY TO FISH. IT COMES WITH ITS OWN HOOKS.', w - 40, TINY), [all, now] = this.takers(k, size);
      const c = part(0, 21 + (about.length + how.length + own.length) * 7, '', '#48a068'); let y = c.y + 7;
      tackleIcon(k.id, c.x + 11, c.y + c.h / 2 - 7, size);
      about.forEach((s) => { tiny(s, c.x + 32, y, INK); y += 7; }); how.forEach((s) => { tiny(s, c.x + 32, y, '#6848a0'); y += 7; }); own.forEach((s) => { tiny(s, c.x + 32, y, '#a05820'); y += 7; });
      if (lone) tiny(notes ? `IN YOUR NOTES FOR ${notes} KIND${notes > 1 ? 'S' : ''} HERE` : 'NOTHING IN YOUR NOTES FOR THIS WATER', c.x + 32, y, notes ? '#2c7c58' : DIM);
      else tiny(all ? `${all} KIND${all === 1 ? '' : 'S'} HERE TAKE${all === 1 ? 'S' : ''} IT, ${now} FEEDING NOW` : k.action && size === 2 ? 'NOTHING HERE TAKES IT THAT BIG' : 'NOTHING HERE TAKES IT', c.x + 32, y, now ? '#2c7c58' : '#a05038');
      /** one line to tap: a picture, a name, what it does, and how many are left */
      const line = (b: Rect, id: string, icon: string, name: string, text: string, on: boolean, have: number, f: () => void): void => {
        const t = hot(id, b, q), out = have < 1, ls = wrap(cap(text), b.w - 40, TINY);
        box(b, on ? '#fce0b0' : t.held ? '#dce8ec' : out ? '#c8d0d0' : '#ffffff', on ? '#d8703c' : '#8c98a8'); if (out) g.globalAlpha = 0.45; tackleIcon(icon, b.x + 7, b.y + b.h / 2 - 7); g.globalAlpha = 1;
        label(name, b.x + 27, b.y + 5, out ? DIM : INK); if (have < 1e6) tiny(out ? 'NONE LEFT' : `${have} LEFT`, b.x + b.w - 7, b.y + 6, out ? '#a03828' : DIM, { align: 'right' }); ls.forEach((s, j) => tiny(s, b.x + 27, b.y + 16 + j * 7, DIM));
        if (t.focus) outline(b); if (t.hit && !out) { f(); sfx('tick'); }
      };
      const tall = (text: string): number => 19 + wrap(cap(text), w - 12 - 40, TINY).length * 7;
      if (hooks.length) {
        const list = HOOKS.filter((h) => hooks.includes(h.id)), hs = list.map((h) => tall(h.about)), s = part(1, 21 + hs.reduce((x, y2) => x + y2 + 3, 0), 'Hook', '#c87838'); let hy = s.y + 18;
        list.forEach((h, i) => { line({ x: s.x + 6, y: hy, w: w - 12, h: hs[i] }, `hook-${h.id}`, h.id, h.name, h.about, rig.hook === h.id, h.id === 'plain' ? Infinity : count(a, h.id), () => { rig.hook = h.id; }); hy += hs[i] + 3; });
      }
      if (k.action) {
        const s = part(0, 58, 'Size', '#8868b0'), zw = Math.floor((w - 16 - 8) / 3);
        SIZES.forEach((z, i) => { const b: Rect = { x: s.x + 8 + i * (zw + 4), y: s.y + 18, w: zw, h: 24 }; if (button(`size-${i}`, b, '', { col: i === size ? '#d8703c' : '#98a4b0', clip: q })) { rig.size = i as Size; sfx('tick'); } if (zw > 60) { tackleIcon(k.id, b.x + 6, b.y + 5, i as Size); label(z.name, b.x + 25, b.y + 8, '#ffffff'); } else label(z.name, b.x + zw / 2, b.y + 8, '#ffffff', { align: 'center' }); });
        tiny(cap(SIZES[size].about), s.x + 8, s.y + 46, '#6848a0');
      }
      const wh = tall(WIRE.about), s = part(1, 24 + wh, 'Leader', '#7c8ca0'); tiny('TAP TO PUT IT ON OR OFF', s.x + w - 8, s.y + 9, DIM, { align: 'right' });
      line({ x: s.x + 6, y: s.y + 18, w: w - 12, h: wh }, 'wire', 'wire', rig.wire ? 'Wire leader: on' : 'Wire leader: off', WIRE.about, rig.wire, count(a, 'wire'), () => { rig.wire = !rig.wire; });
    });
    this.sc.run(q, Math.max(...col));
    if (button('use', { x: r.x, y: r.y + r.h - foot, w: r.w, h: foot }, 'Fish with this', { col: '#d8703c' })) this.use(k);
  }
}
