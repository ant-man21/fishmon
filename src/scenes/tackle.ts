// The tackle box: which hook, a wire leader or not, how big a lure, and what
// goes on the line.
import { TACKLE, TACKLE_BY, HOOKS, SIZES, SPOTS, WIRE, type HookId, type Size } from '../data/tackle.ts';
import { chum } from '../battle/bag.ts';
import { bestBait, chummed, count, fits, here, hookOf, isOpen, keen, stays, takes, timeAt, waysOf, type Angler } from '../battle/fishing.ts';
import { placeOf } from '../data/places.ts';
import { sfx } from '../audio.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { tackleIcon } from '../gfx/shore.ts';
import { DIM, INK, box, button, clipped, g, header, hot, label, outline, panel, tiny, view, width, type Rect } from '../gfx/ui.ts';
import { loadAngler, saveAngler } from '../save.ts';
import { go, type Scene } from './app.ts';
import { ShopScene } from './shop.ts';
import { WaterScene } from './water.ts';
import { Scroll, pageBg } from './widgets.ts';

export class TackleScene implements Scene {
  menu = true;
  music = 'calm';
  private t = 0;
  private a: Angler = loadAngler();
  private sc = new Scroll();
  private set(f: () => void): void { f(); saveAngler(this.a); }
  /** Says what the chosen hook does, or why it is not on the line. */
  private about(): string {
    const { a } = this, h = a.hook ?? 'plain', on = hookOf(a), t = TACKLE_BY[a.bait];
    if (t.kind === 'GEAR') return `The ${t.name} needs no hook.`;
    if (t.soft === 'guarded') return `The ${t.name} has its own weed guard.`;
    if (h !== on) return takes(a.bait, h) ? 'You have none left. A plain hook is on the line.' : h === 'circle' ? 'Only bait goes on a circle hook. A plain hook is on the line.' : `The ${t.name} cannot go weedless. Soft lures and bait can.`;
    return HOOKS.find((x) => x.id === h)!.about;
  }
  frame(dt: number): void {
    this.t += dt;
    const v = view, { a } = this, spot = a.spot, time = timeAt(a.clock), place = placeOf(spot, a.place?.[spot]);
    pageBg(this.t);
    if (header('Your tackle')) { go(new WaterScene()); return; }
    const w = Math.min(v.w - v.left - v.right - 8, 320), r: Rect = { x: Math.round(v.left + (v.w - v.left - v.right - w) / 2), y: v.top + 26, w, h: v.h - v.top - 30 - v.bottom }, all = here(spot).filter((f) => stays(f, place) >= 0.6), best = bestBait(a), iw = w - 5;
    let H = 0;
    clipped(r, () => {
      const y0 = r.y - Math.round(this.sc.y), size = a.size ?? 1, half = Math.floor((iw - 4) / 2);
      let y = y0;
      if (button('shop', { x: r.x, y, w: half, h: 24 }, 'SHOP', { tiny: true, col: '#d09028', sub: `${a.coins ?? 0} COINS`, clip: r })) go(new ShopScene(() => go(new TackleScene())));
      const tubs = count(a, 'chum'), on = chummed(a), left = on ? Math.ceil((a.chum!.until - a.clock) / 60) : 0;
      if (button('chum', { x: r.x + half + 4, y, w: iw - half - 4, h: 24 }, on ? 'CHUM IS OUT' : 'THROW CHUM', { tiny: true, col: on ? '#7890a4' : '#b0586c', off: on || !tubs, sub: on ? `${left} HOUR${left > 1 ? 'S' : ''} LEFT` : tubs ? `${tubs} IN THE BOAT` : 'MAKE IT FROM BIG FISH', clip: r })) { chum(a); saveAngler(a); sfx('splash'); go(new WaterScene('In goes the bucket. For three hours far more fish come close, big hunters first.')); }
      y += 28;
      // the hook and the leader
      const note = wrap(`${this.about()}${a.wire ? ` ${WIRE.about}` : ''}`.toUpperCase(), iw - 16, TINY), hh = 52 + note.length * 7;
      panel({ x: r.x, y, w: iw, h: hh }, '#c87838'); label('Hook', r.x + 8, y + 7, INK); tiny('CHANGE IT ANY TIME', r.x + iw - 8, y + 9, '#a05820', { align: 'right' });
      const bw = Math.floor((iw - 16 - 12) / 4), pick = (id: string, i: number, name: string, sel: boolean, have: number, f: () => void) => {
        const q: Rect = { x: r.x + 8 + i * (bw + 4), y: y + 18, w: bw, h: 28 };
        if (button(`hook-${id}`, q, '', { col: sel ? '#d8703c' : '#98a4b0', off: !have, clip: r })) { this.set(f); sfx('tick'); }
        if (!have) g.globalAlpha = 0.4; tackleIcon(id, q.x + bw / 2 - 6, q.y + 3); g.globalAlpha = 1;
        tiny(`${name}${have < 1e6 ? ` ${have}` : ''}`, q.x + bw / 2, q.y + 19, '#ffffff', { align: 'center', shadow: 'rgba(20,24,48,0.45)' });
      };
      HOOKS.forEach((k, i) => pick(k.id, i, k.name.toUpperCase(), (a.hook ?? 'plain') === k.id, k.id === 'plain' ? 1e6 : count(a, k.id), () => { a.hook = k.id as HookId; }));
      pick('wire', 3, 'WIRE', !!a.wire && count(a, 'wire') > 0, count(a, 'wire'), () => { a.wire = !a.wire; });
      note.forEach((s, i) => tiny(s, r.x + 8, y + 49 + i * 7, '#6848a0')); y += hh + 4;
      panel({ x: r.x, y, w: iw, h: 47 }, '#8868b0'); label('Lure size', r.x + 8, y + 7, INK); tiny(SIZES[size].about, r.x + iw - 8, y + 9, '#6848a0', { align: 'right' });
      SIZES.forEach((z, i) => { const zw = Math.floor((iw - 16 - 8) / 3), q: Rect = { x: r.x + 8 + i * (zw + 4), y: y + 18, w: zw, h: 23 }; if (button(`size-${i}`, q, '', { col: i === size ? '#d8703c' : '#98a4b0', clip: r })) this.set(() => { a.size = i as Size; }); tackleIcon('swim', q.x + 7, q.y + 5, i as Size); label(z.name, q.x + 28, q.y + 8, '#ffffff'); });
      y += 51;
      for (const s of wrap('BAIT IS EASY: CAST AND WAIT, BUT EVERY BITE USES ONE UP. A LURE TAKES WORK. WORKED WELL IT PASSES MORE FISH AND DRAWS BIGGER ONES.', w - 14, TINY)) { tiny(s, r.x + 4, y, '#ffffff', { shadow: '#183858' }); y += 8; }
      y += 3;
      const rank = (id: string): number => (count(a, id) > 0 ? 0 : a.tackle.includes(id) ? 1 : 2);
      for (const k of [...TACKLE].sort((p, q) => rank(p.id) - rank(q.id))) {
        const own = a.tackle.includes(k.id), n = count(a, k.id), out = own && n < 1, has = own && !out, lines = wrap(k.about, w - 40, TINY), how = k.action ? wrap(k.action.how.toUpperCase(), w - 40, TINY) : [], h = 27 + (lines.length + how.length) * 7, q: Rect = { x: r.x, y, w: iw, h }, b = has ? hot(`bait-${k.id}`, q, r) : null, eat = all.filter((f) => waysOf(f).bait.includes(k.id) && (!k.action || fits(f, size))), now = eat.filter((f) => keen(f, k.id, time) >= 0.6).length;
        box(q, !has ? '#a8b4bc' : k.id === a.bait ? '#bce4f0' : b!.held ? '#dce8ec' : '#f4f4ea', INK, { lo: 'rgba(40,60,100,0.16)' });
        if (!has) g.globalAlpha = 0.5; tackleIcon(k.id, q.x + 8, y + h / 2 - 7, k.action ? size : 1); g.globalAlpha = 1;
        label(k.name, q.x + 29, y + 5, INK);
        if (has && k.id === best) { const bx = q.x + 34 + width(k.name); box({ x: bx, y: y + 4, w: 41, h: 9 }, '#d8703c', INK, { round: 1 }); tiny('BEST NOW', bx + 21, y + 6, '#ffffff', { align: 'center' }); }
        if (own && k.kind === 'BAIT') tiny(n > 1e6 ? 'NEVER RUNS OUT' : out ? 'NONE LEFT' : `${n} LEFT`, q.x + iw - 7, y + 6, out ? '#a03828' : n < 4 ? '#c05028' : DIM, { align: 'right' });
        lines.forEach((s, i) => tiny(s, q.x + 29, y + 16 + i * 7, DIM)); how.forEach((s, i) => tiny(s, q.x + 29, y + 16 + (lines.length + i) * 7, '#6848a0'));
        const from = SPOTS.find((s) => s.gift.includes(k.id));
        tiny(out ? 'GATHER SOME, OR BUY IT IN THE SHOP' : own ? (eat.length ? `${eat.length === 1 ? '1 KIND HERE TAKES' : `${eat.length} KINDS HERE TAKE`} IT, ${now} FEEDING NOW` : k.action && size === 2 ? 'NOTHING HERE TAKES IT THAT BIG' : 'NOTHING HERE TAKES IT') : `BEAT ${(from?.rival ?? '').toUpperCase()}${from && isOpen(a, from.id) ? ` AT ${from.name.toUpperCase()}` : ''} TO GET IT`, q.x + 29, y + h - 9, has && now ? '#2c7c58' : '#a05038');
        if (b?.focus) outline(q);
        if (b?.hit) { a.bait = k.id; saveAngler(a); sfx('tick'); go(new WaterScene(`${k.name}. ${k.action?.how ?? k.about}`)); }
        y += h + 3;
      }
      H = y - y0;
    });
    this.sc.run(r, H);
  }
}
