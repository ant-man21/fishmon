// The other people at the water. Every day three of them turn up at each spot
// with fish they caught there, so a battle also shows you what lives here.
// Easier than the rival, worth coins and a tip. Each battles in a style of their
// own (data/people.ts and styles.ts), three different ones a day. No drawing here.
import { FRESH, PEOPLE, SALT, type Person } from '../data/people.ts';
import { STYLES } from '../data/styles.ts';
import { SPOTS, SPOT_BY, TACKLE_BY } from '../data/tackle.ts';
import type { Species } from '../data/species.ts';
import { pack, today } from './bag.ts';
import { gather, lineUp, train } from './crew.ts';
import { alone, beatRival, here, order, rarity, spotFor, wins, type Angler } from './fishing.ts';
import { bst, type Mon } from './mon.ts';
import { Rng } from './rng.ts';

export const PER_DAY = 3;
export interface Duel { n: number; name: string; look: number; hi: string; lost: string; team: Mon[]; level: number; coins: number; done: boolean; style: string; theme?: string }

const PULL = [0, 5, 6, 4, 1.5];
/** Today's anglers at a spot. The same all day; their levels keep up with you once the rival there is beaten. */
export function duels(a: Angler, spot: string): Duel[] {
  const s = spotFor(a, spot), i = order(spot), day = today(a), rng = new Rng(3301 + day * 6151 + SPOTS.indexOf(SPOT_BY[spot]) * 7919), fresh = ['POND', 'RIVER', 'LAKE'].includes(s.water);
  const all = here(spot).filter((f) => !f.legend && bst(f) > 240), used = new Set<string>(), out: Duel[] = [];
  const avg = a.team.length ? a.team.reduce((t, m) => t + m.lv, 0) / a.team.length : 0, base = wins(a, spot) ? Math.max(s.lv, Math.min(Math.round(avg) - 1, s.lv + 20)) : s.lv;
  const size = i < 2 ? 2 : 3, most = s.team.split(' ').length - 1; // always fewer than the rival brings
  // the people of this water first; if their fish do not live here, somebody drops by from elsewhere
  const line = [...rng.shuffle([...PEOPLE.filter((p) => p.at?.includes(spot)), ...(fresh ? FRESH : SALT).filter((p) => !p.at)]), ...rng.shuffle((fresh ? SALT : FRESH).filter((p) => !p.at))];
  for (let n = 0; n < PER_DAY; n++) {
    const count = Math.min(most, size + (n === PER_DAY - 1 ? 1 : 0)), top = i < 2 && n < 2 ? 2 : i < 4 ? 3 : 4, pool = all.filter((f) => rarity(f) <= top), pull = (f: Species): number => PULL[rarity(f)] * (used.has(f.id) ? 0.2 : 1);
    let p: Person | undefined, team: Species[] | null = null;
    for (const q of line) if (!out.some((d) => d.style === q.style) && (team = gather(q, pool, count, rng, pull))) { p = q; break; }
    if (!p || !team) { p = line.find((q) => !out.some((d) => d.name === q.name))!; team = rng.shuffle(pool).slice(0, count); }
    line.splice(line.indexOf(p), 1); team.forEach((f) => used.add(f.id));
    const lv = Math.max(2, base + (wins(a, spot) ? 0 : s.day) + n), mons = train(lineUp(team).map((f) => ({ s: f, lv })), STYLES[p.style], rng, { extras: false, items: i >= 4 && n === PER_DAY - 1, wary: i >= 2 && n > 0, climate: s.climate });
    out.push({ n, name: p.name, look: p.look, hi: p.hi, lost: p.lost, style: p.style, theme: p.theme, team: mons, level: i + n < 2 ? 0 : i >= (n === PER_DAY - 1 ? 2 : n ? 6 : 10) ? 2 : 1, coins: Math.round((7 + i * 0.4) * (1 + n * 0.3)), done: beaten(a, spot, n) });
  }
  return out;
}
const beaten = (a: Angler, spot: string, n: number): boolean => a.duels?.day === today(a) && a.duels.won.includes(`${spot}-${n}`);
/** What a battle with an angler is about, kept with the battle: coins, and a true tip on one of their fish, one you do not know yet if there is any. Somebody who finds things out alone is told about another fish of this water when they know all of these. */
export interface Stake { n: number; day: number; name: string; look: number; lost: string; coins: number; tip: string }
export function stake(a: Angler, spot: string, n: number, knows: (id: string) => boolean): Stake {
  const d = duels(a, spot)[n], fish = d.team.map((m) => m.sp).reverse(); // the best one first
  return { n, day: today(a), name: d.name, look: d.look, lost: d.lost, coins: d.done ? 0 : d.coins, tip: fish.find((f) => !knows(f)) ?? (alone(a) ? unknown(spot, knows) : undefined) ?? fish[0] };
}
/** The rarest fish of a water that you know nothing about yet. */
export const unknown = (spot: string, knows: (id: string) => boolean): string | undefined => here(spot).filter((f) => !f.legend && !knows(f.id)).sort((x, y) => rarity(y) - rarity(x) || bst(y) - bst(x))[0]?.id;
/** You won: take the coins, once. */
export function collect(a: Angler, spot: string, s: Stake): void {
  if (s.day === today(a)) { if (a.duels?.day !== s.day) a.duels = { day: s.day, won: [] }; const id = `${spot}-${s.n}`; if (a.duels.won.includes(id)) return; a.duels.won.push(id); }
  a.coins = (a.coins ?? 0) + s.coins;
}
/** Coins for beating a rival: a real prize the first time. */
const prize = (a: Angler, spot: string): number => { const i = order(spot); return wins(a, spot) ? 15 + i : 50 + i * 3; };
/** Beating a rival: the way to the next spot, new tackle on the shelf of the shop, and coins to buy some with. */
export function winRival(a: Angler, spot: string): ReturnType<typeof beatRival> & { coins: number } {
  const coins = prize(a, spot), won = beatRival(a, spot);
  a.coins = (a.coins ?? 0) + coins;
  for (const k of won.gift) if (TACKLE_BY[k].kind !== 'GEAR') (a.stock ??= {})[k] ??= 0; // a mask is given, the rest is for sale now
  pack(a);
  return { ...won, coins };
}
/** How many are still waiting today, over all open waters given. */
export const waiting = (a: Angler, spot: string): number => PER_DAY - (a.duels?.day === today(a) ? a.duels.won.filter((w) => w.startsWith(`${spot}-`)).length : 0);
