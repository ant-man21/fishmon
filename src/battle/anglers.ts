// The other people at the water. Every day three of them turn up at each spot
// with fish they caught there, so a battle also shows you what lives here.
// Easier than the rival, worth coins and a tip. No drawing here.
import { SPOT_BY, TACKLE_BY } from '../data/tackle.ts';
import type { Species } from '../data/species.ts';
import { pack, today } from './bag.ts';
import { beatRival, here, order, rarity, type Angler } from './fishing.ts';
import { bst, type Mon } from './mon.ts';
import { Rng } from './rng.ts';
import { randomMon } from './teams.ts';

/** `look` is their outfit (gfx/walker.ts). They say one thing before and one after losing. */
interface Person { name: string; look: number; hi: string; lost: string }
const FRESH: Person[] = [
  { name: 'Bobber Kid Mia', look: 1, hi: 'My float went under five times today! Want to see why?', lost: 'Aw! I am still the queen of bluegill.' },
  { name: 'Grandpa Stan', look: 2, hi: 'I have fished here since before you were born. Sit down, let us battle.', lost: 'Ha! You remind me of me.' },
  { name: 'Kayaker Nia', look: 3, hi: 'I paddled an hour for these fish. They are fresh!', lost: 'Time to paddle home, then.' },
  { name: 'Early Bird Ken', look: 4, hi: 'You are late. The best fish bite before breakfast.', lost: 'I need a nap.' },
  { name: 'Biologist Ana', look: 5, hi: 'I count the fish here. These ones counted themselves in.', lost: 'Interesting! I will write that down.' },
  { name: 'Bait Digger Lou', look: 2, hi: 'Mud up to my elbows and a bucket full of trouble. Battle?', lost: 'Back to digging.' },
  { name: 'Camper Theo', look: 1, hi: 'These were going to be dinner, but I like them too much.', lost: 'Beans again tonight.' },
  { name: 'Mushroom Hunter Pim', look: 5, hi: 'I came for mushrooms and found this team.', lost: 'The mushrooms were quieter.' },
  { name: 'Canoe Guide Ada', look: 3, hi: 'I know every stone in this water, and what sleeps under it.', lost: 'You read the water well.' },
  { name: 'Retired Rolf', look: 4, hi: 'Forty years at a desk. Now I do this all day!', lost: 'Still better than the office.' },
];
const SALT: Person[] = [
  { name: 'Deckhand Kai', look: 3, hi: 'The captain is asleep. Quick, let us battle!', lost: 'Do not tell the captain.' },
  { name: 'Shell Picker Iris', look: 1, hi: 'I came for shells, but something had moved into them.', lost: 'You may keep a shell.' },
  { name: 'Night Fisher Ray', look: 4, hi: 'I fish when the lights go out. So does my team.', lost: 'I will be back after dark.' },
  { name: 'Snorkeler Bo', look: 5, hi: 'I met these below. They wanted to see the top.', lost: 'Down we go again.' },
  { name: 'Crab Potter Gus', look: 2, hi: 'My pots came up with more than crabs.', lost: 'Well, crab soup is good too.' },
  { name: 'Ferry Cook Jo', look: 1, hi: 'I throw them scraps from the galley. They got strong!', lost: 'Soup is burning. Got to go!' },
  { name: 'Lighthouse Keeper Wen', look: 4, hi: 'It is lonely out here. A battle is just the thing.', lost: 'Come by again. Please.' },
  { name: 'Net Mender Sal', look: 2, hi: 'Every hole in my net was made by one of these.', lost: 'One more hole to mend.' },
  { name: 'Marine Student Noor', look: 5, hi: 'My exam is on these fish. Help me practise!', lost: 'I will study harder.' },
  { name: 'Surfer Dune', look: 3, hi: 'No waves today. Want to battle?', lost: 'It is all good.' },
];
export const PER_DAY = 3;
export interface Duel { n: number; name: string; look: number; hi: string; lost: string; team: Mon[]; level: number; coins: number; done: boolean }

const PULL = [0, 5, 6, 4, 1.5];
/** Today's anglers at a spot. The same all day; their levels keep up with you once the rival there is beaten. */
export function duels(a: Angler, spot: string): Duel[] {
  const s = SPOT_BY[spot], i = order(spot), day = today(a), rng = new Rng(3301 + day * 6151 + i * 7919), fresh = ['POND', 'RIVER', 'LAKE'].includes(s.water);
  const who = rng.shuffle(fresh ? FRESH : SALT).slice(0, PER_DAY), all = here(spot).filter((f) => !f.legend && bst(f) > 240), used = new Set<string>();
  const avg = a.team.length ? a.team.reduce((t, m) => t + m.lv, 0) / a.team.length : 0, base = a.beat[spot] ? Math.max(s.lv, Math.min(Math.round(avg) - 1, s.lv + 20)) : s.lv;
  const size = i < 2 ? 2 : 3, most = s.team.split(' ').length - 1; // always fewer than the rival brings
  return who.map((p, n) => {
    const team: Species[] = [], count = Math.min(most, size + (n === PER_DAY - 1 ? 1 : 0)), top = i < 2 && n < 2 ? 2 : i < 4 ? 3 : 4;
    while (team.length < count) {
      const pool = all.filter((f) => !team.includes(f) && rarity(f) <= top), new_ = pool.filter((f) => !used.has(f.id)), from = new_.length ? new_ : pool;
      let r = rng.next() * from.reduce((t, f) => t + PULL[rarity(f)], 0);
      const f = from.find((x) => (r -= PULL[rarity(x)]) <= 0) ?? from[0];
      team.push(f); used.add(f.id);
    }
    const lv = Math.max(2, base + n - (i ? 0 : 1));
    team.sort((x, y) => bst(x) - bst(y)); // the best one comes last
    return { n, name: p.name, look: p.look, hi: p.hi, lost: p.lost, team: team.map((f) => randomMon(f, lv, rng, { extras: false, items: i >= 6 && n === PER_DAY - 1 })), level: i < 6 ? 0 : 1, coins: Math.round((7 + i * 0.4) * (1 + n * 0.3)), done: beaten(a, spot, n) };
  });
}
const beaten = (a: Angler, spot: string, n: number): boolean => a.duels?.day === today(a) && a.duels.won.includes(`${spot}-${n}`);
/** What a battle with an angler is about, kept with the battle: coins, and a true tip on one of their fish, one you have not caught if there is any. */
export interface Stake { n: number; day: number; name: string; look: number; lost: string; coins: number; tip: string }
export function stake(a: Angler, spot: string, n: number, caught: (id: string) => boolean): Stake {
  const d = duels(a, spot)[n], fish = d.team.map((m) => m.sp).reverse(); // the best one first
  return { n, day: today(a), name: d.name, look: d.look, lost: d.lost, coins: d.done ? 0 : d.coins, tip: fish.find((f) => !caught(f)) ?? fish[0] };
}
/** You won: take the coins, once. */
export function collect(a: Angler, spot: string, s: Stake): void {
  if (s.day === today(a)) { if (a.duels?.day !== s.day) a.duels = { day: s.day, won: [] }; const id = `${spot}-${s.n}`; if (a.duels.won.includes(id)) return; a.duels.won.push(id); }
  a.coins = (a.coins ?? 0) + s.coins;
}
/** Coins for beating a rival: a real prize the first time. */
const prize = (a: Angler, spot: string): number => { const i = order(spot); return a.beat[spot] ? 15 + i : 50 + i * 3; };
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
