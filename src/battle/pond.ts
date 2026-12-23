// Your own fish: which ones are keepers, which are spares, and how to find them.
// Everything here works on the fishing save and draws nothing.
import { DEX } from './mon.ts';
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
export const kept = (c: Caught): boolean => c.keep ?? trophy(c);

/** One of your fish and what there is to say about it. */
export interface Own {
  c: Caught; team: boolean; trophy: boolean; kept: boolean;
  /** the only one of its kind that you have, or else the biggest of them, or the one with the highest level */
  only: boolean; big: boolean; strong: boolean;
  /** one like it, bigger and stronger, is staying: this one can go */
  spare: boolean;
  coins: number;
}
/** All your fish, the team first. */
export function own(a: Angler): Own[] {
  const all = [...a.team, ...a.tank], n = new Map<string, number>(), big = new Map<string, Caught>(), top = new Map<string, Caught>();
  for (const c of all) {
    n.set(c.sp, (n.get(c.sp) ?? 0) + 1);
    if (!big.has(c.sp) || big.get(c.sp)!.kg < c.kg) big.set(c.sp, c);
    if (!top.has(c.sp) || top.get(c.sp)!.lv < c.lv) top.set(c.sp, c);
  }
  return all.map((c, i) => {
    const team = i < a.team.length, k = kept(c), many = n.get(c.sp)! > 1, best = many && big.get(c.sp) === c, strong = many && top.get(c.sp) === c;
    return { c, team, trophy: trophy(c), kept: k, only: !many, big: best, strong, spare: !team && !k && many && !best && !strong && !friend(DEX[c.sp]), coins: price(a, c) };
  });
}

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
