// Your own fish: which ones are keepers, which are spares, and how to find them.
// Everything here works on the fishing save and draws nothing.
import { DEX, stats } from './mon.ts';
import { friend, price } from './bag.ts';
import { type Angler, type Caught } from './fishing.ts';
import { KIN, kinOf } from '../data/kin.ts';
import { SPOTS } from '../data/tackle.ts';

/** From this share of the record length on, a fish is a trophy: a largemouth of 11 pounds, a carp of 45. */
export const TROPHY = 0.8;
/** How long it is, next to the longest one of its kind ever caught. */
export const share = (c: Caught): number => c.m / DEX[c.sp].m;
export const trophy = (c: Caught): boolean => share(c) >= TROPHY;
/** Yours to keep: it cannot be sold, used as bait or let go. A trophy is one from the start, until you say otherwise. */
export const kept = (c: Caught): boolean => c.keep ?? (!c.sell && trophy(c));
/** Says what is to become of it: it gets a star, a tag for the shop, or neither. */
export function mark(c: Caught, as: 'keep' | 'sell' | ''): void { if (as === 'sell') c.sell = true; else delete c.sell; c.keep = as === 'keep' ? true : trophy(c) || c.keep ? false : undefined; }
/** How well it fights as it is now: its level counts, and so does its size. */
export const merit = (c: Caught): number => stats(c).reduce((t, x) => t + x, 0);

/** What always stays of every kind, besides the only one: the biggest, the one with the highest level, or both. */
export interface Safe { big: boolean; top: boolean }
export const safeOf = (a: Angler): Safe => ({ big: true, top: true, ...a.safe });
export type Stays = '' | 'only' | 'both' | 'big' | 'top' | 'best';
/** One of your fish and what there is to say about it. */
export interface Own {
  c: Caught; team: boolean; trophy: boolean; kept: boolean;
  /** the last one of its kind, or else the biggest of them, or the one with the highest level; fish tagged for the shop don't count */
  only: boolean; big: boolean; strong: boolean;
  /** why it is not a spare: the last one of its kind, the biggest, the highest level, or the best fighter if neither of those is asked for */
  stays: Stays;
  /** you have better ones, or you tagged it for the shop: this one can go */
  spare: boolean;
  coins: number;
}
const byKg = (p: Caught, q: Caught): number => q.kg - p.kg || q.lv - p.lv, byLv = (p: Caught, q: Caught): number => q.lv - p.lv || q.kg - p.kg;
/** All your fish, the team first. */
export function own(a: Angler): Own[] {
  const all = [...a.team, ...a.tank], safe = safeOf(a), team = new Set(a.team), kind = new Map<string, Caught[]>();
  for (const c of all) { if (!kind.has(c.sp)) kind.set(c.sp, []); if (!c.sell || team.has(c)) kind.get(c.sp)!.push(c); }
  const lead = new Map([...kind].map(([sp, l]) => [sp, { big: [...l].sort(byKg)[0], top: [...l].sort(byLv)[0], best: safe.big || safe.top ? undefined : [...l].sort((p, q) => merit(q) - merit(p) || q.kg - p.kg)[0] }]));
  return all.map((c) => {
    const l = kind.get(c.sp)!, { big, top, best } = lead.get(c.sp)!, only = l.length ? l.length === 1 && l[0] === c : all.filter((q) => q.sp === c.sp).length === 1, k = kept(c), b = !only && big === c, s = !only && top === c;
    const stays: Stays = only ? 'only' : b && s && (safe.big || safe.top) ? 'both' : b && safe.big ? 'big' : s && safe.top ? 'top' : best === c ? 'best' : '';
    return { c, team: team.has(c), trophy: trophy(c), kept: k, only, big: b, strong: s, stays, spare: !team.has(c) && !k && (!stays || !!c.sell) && !friend(DEX[c.sp]), coins: price(a, c) };
  });
}
/** What you would lose for good if these fish went: kinds of which none is left, and the biggest or the highest level of those that always stay. */
export interface Loss { c: Caught; why: 'only' | 'big' | 'top' }
export function losing(a: Angler, out: Iterable<Caught>): Loss[] {
  const go = new Set(out), safe = safeOf(a), all = [...a.team, ...a.tank], got: Loss[] = [];
  for (const sp of new Set([...go].map((c) => c.sp))) {
    const l = all.filter((c) => c.sp === sp), rest = l.filter((c) => !go.has(c)), of = l.filter((c) => go.has(c)), big = of.sort(byKg)[0]; if (!big) continue;
    const top = [...of].sort(byLv)[0];
    if (!rest.length) got.push({ c: big, why: 'only' });
    else if (safe.big && rest.every((c) => c.kg < big.kg)) got.push({ c: big, why: 'big' });
    else if (safe.top && rest.every((c) => c.lv < top.lv)) got.push({ c: top, why: 'top' });
  }
  return got.sort((p, q) => ORDER.indexOf(p.why) - ORDER.indexOf(q.why));
}
const ORDER = ['only', 'big', 'top'];
/** The worst of it in a few words: "your only Bluegill", "the last of 3 kinds". */
export function lossText(l: Loss[]): string {
  if (!l.length) return ''; const n = l.filter((q) => q.why === l[0].why).length, name = DEX[l[0].c.sp].name;
  return l[0].why === 'only' ? (n > 1 ? `the last ones of ${n} kinds` : `your only ${name}`) : l[0].why === 'big' ? (n > 1 ? `your biggest of ${n} kinds` : `your biggest ${name}`) : n > 1 ? `your highest level of ${n} kinds` : `your highest level ${name}`;
}
/** How a fish you just caught compares with those you have. */
export function against(a: Angler, c: Caught): { n: number; big: boolean; top: boolean } { const l = [...a.team, ...a.tank].filter((q) => q !== c && q.sp === c.sp && !q.sell); return { n: l.length, big: l.every((q) => q.kg < c.kg), top: l.every((q) => q.lv < c.lv) }; }

/** The fish at home nobody has decided about yet, the newest catch first. One that was left to stay comes back when it turns into a spare. */
export function unsorted(all: Own[]): Own[] { return find(all.filter((o) => !o.team && !o.c.keep && !o.kept && !o.c.sell && !friend(DEX[o.c.sp]) && !(o.c.seen && !o.spare)), { ...ANY, sort: 'new' }); }
/** Decides about all of these in one go: spares get the tag for the shop, the others stay. Nobody gets a star. Returns how many were tagged. */
export function sortAll(l: Own[]): number { let n = 0; for (const o of l) if (o.spare) { mark(o.c, 'sell'); n++; } else o.c.seen = true; return n; }
/** The others of its kind that a fish is measured by: the biggest of them, and the one with the highest level if that is another. */
export function rivalsOf(all: Own[], o: Own): Own[] { const l = all.filter((q) => q.c !== o.c && q.c.sp === o.c.sp && !(q.c.sell && !q.team)), big = [...l].sort((p, q) => byKg(p.c, q.c))[0], top = [...l].sort((p, q) => byLv(p.c, q.c))[0]; return big ? (big === top ? [big] : [big, top]) : []; }

export type Sort = 'kg' | 'share' | 'lv' | 'coins' | 'new' | 'name';
/** What to sort by, and what it is called the usual way round and upside down. */
export const SORTS: { id: Sort; names: [string, string]; short: [string, string] }[] = [
  { id: 'kg', names: ['HEAVIEST FIRST', 'LIGHTEST FIRST'], short: ['HEAVIEST', 'LIGHTEST'] },
  { id: 'share', names: ['BIGGEST FOR ITS KIND', 'SMALLEST FOR ITS KIND'], short: ['FOR ITS KIND', 'SMALL ONES'] },
  { id: 'lv', names: ['HIGHEST LEVEL', 'LOWEST LEVEL'], short: ['TOP LEVEL', 'LOW LEVEL'] },
  { id: 'coins', names: ['WORTH THE MOST', 'WORTH THE LEAST'], short: ['WORTH MOST', 'WORTH LEAST'] },
  { id: 'new', names: ['NEWEST FIRST', 'OLDEST FIRST'], short: ['NEWEST', 'OLDEST'] },
  { id: 'name', names: ['BY NAME, A TO Z', 'BY NAME, Z TO A'], short: ['A TO Z', 'Z TO A'] },
];
/** `kin` is a family from data/kin.ts or one kind of fish, `at` a water; empty means all. */
export interface Find { sort: Sort; down: boolean; kin: string; at: string; only: '' | 'keep' | 'spare' }
export const ANY: Find = { sort: 'kg', down: false, kin: '', at: '', only: '' };

const fits = (o: Own, f: Find, but: '' | 'kin' | 'at' | 'only' = ''): boolean =>
  (but === 'kin' || !f.kin || f.kin === o.c.sp || f.kin === kinOf(DEX[o.c.sp])) && (but === 'at' || !f.at || o.c.at === f.at) && (but === 'only' || !f.only || (f.only === 'keep' ? o.kept : o.spare));
export function find(all: Own[], f: Find): Own[] {
  const nth = new Map(all.map((o, i) => [o, i])), s = f.down ? -1 : 1, v: (o: Own) => number = { kg: (o: Own) => o.c.kg, share: (o: Own) => share(o.c), lv: (o: Own) => o.c.lv, coins: (o: Own) => o.coins, new: (o: Own) => (o.c.on ?? 0) * 1000 + nth.get(o)!, name: () => 0 }[f.sort];
  return all.filter((o) => fits(o, f)).sort((p, q) => s * (f.sort === 'name' ? DEX[p.c.sp].name.localeCompare(DEX[q.c.sp].name) : v(q) - v(p)) || q.c.kg - p.c.kg || nth.get(p)! - nth.get(q)!);
}
/** How many there are to choose from under the other filters. Families, each with its kinds of fish. */
export interface Choice { id: string; name: string; n: number; of?: Choice[] }
export function kinds(all: Own[], f: Find): Choice[] {
  const l = all.filter((o) => fits(o, f, 'kin'));
  return KIN.map((k) => {
    const mine = l.filter((o) => kinOf(DEX[o.c.sp]) === k.id), sp = [...new Set(mine.map((o) => o.c.sp))];
    return { id: k.id, name: k.name, n: mine.length, of: sp.map((id) => ({ id, name: DEX[id].name.toUpperCase(), n: mine.filter((o) => o.c.sp === id).length })).sort((p, q) => q.n - p.n || p.name.localeCompare(q.name)) };
  }).filter((c) => c.n);
}
export const waters = (all: Own[], f: Find): Choice[] => { const l = all.filter((o) => fits(o, f, 'at')); return SPOTS.map((s) => ({ id: s.id, name: s.name.toUpperCase(), n: l.filter((o) => o.c.at === s.id).length })).filter((c) => c.n); };
export const tally = (all: Own[], f: Find, only: Find['only']): number => all.filter((o) => fits(o, { ...f, only })).length;
