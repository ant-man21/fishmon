// Random teams with sensible moves, items and levels.
import { ABILITIES } from '../data/abilities.ts';
import { FISH } from '../data/dex.ts';
import { MOVES, type Move } from '../data/moves.ts';
import type { Species } from '../data/species.ts';
import { LEVELS } from './levels.ts';
import { DEX, NATURES, bst, extraMoves, learnset, makeMon, type Mon } from './mon.ts';
import type { Rng } from './rng.ts';

/** Picks four moves that work together: own-type attacks, coverage, then a trick or two. `must` are in any case among them. */
export function pickMoves(s: Species, lv: number, rng: Rng, extras = true, must: string[] = []): string[] {
  const pool = [...new Set([...learnset(s).filter(([l]) => l <= Math.max(lv, 1)).map(([, id]) => id), ...(extras ? extraMoves(s) : [])])].map((id) => MOVES[id]);
  const [, atk, , spa] = s.base, fits = (m: Move) => (m.cat === 'P' ? atk >= spa * 0.86 : spa >= atk * 0.86);
  const worth = (m: Move) => {
    let v = m.pow * (m.hits ? 2.9 : 1) * (m.acc ? m.acc / 100 : 1) * (m.charge ? 0.65 : 1) * (m.ambush ? 0.8 : 1);
    if (m.self && Object.values(m.self).some((x) => x! < 0)) v *= 0.85;
    if (m.recoil && !s.abil.some((a) => ABILITIES[a].noRecoil)) v *= 0.88;
    if (m.pri && m.pri > 0) v += 28;
    if (m.drain || m.pivot) v += 15;
    if (m.sec || m.crit || m.flinch) v += 5;
    if (m.counter) v = 40;
    if (m.mates) v += 15;
    if (m.punish) v += 10;
    return v * (m.type && s.types.includes(m.type) ? 1.5 : 1) * (fits(m) ? 1 : 0.35);
  };
  const out: Move[] = must.slice(0, 2).map((id) => MOVES[id]);
  const take = (list: Move[], score: (m: Move) => number, spread: number) => {
    const m = list.filter((x) => !out.includes(x)).map((x) => ({ x, v: score(x) * (1 - spread + rng.next() * spread * 2) })).sort((a, b) => b.v - a.v)[0];
    if (m && m.v > 0) out.push(m.x);
  };
  const hits = pool.filter((m) => m.cat !== '-');
  for (const t of s.types) if (!out.some((m) => m.type === t && m.cat !== '-')) take(hits.filter((m) => m.type === t && fits(m)), worth, 0.15);
  if (out.filter((m) => m.cat !== '-').length < 2 && out.length < 4) take(hits, worth, 0.2);
  const tricks = pool.filter((m) => m.cat === '-');
  const phys = atk > spa;
  const trick = (m: Move) => {
    if (m.self) { const b = m.self; return (b.atk ? (phys ? 9 : 0) : 0) + (b.spa ? (phys ? 0 : 9) : 0) + (b.spe && !b.atk && !b.spa ? 3 : 0) + (b.def || b.spd ? 4 : 0) + (b.eva ? 2 : 0); }
    return m.st ? (m.st === 'slp' ? 9 : 7) : m.heal ? 8 : m.rest ? 5 : m.hazard ? 6 : m.seed ? 6 : m.weather ? 2 : m.screen ? 4 : m.phaze ? 1.5 : m.pass ? 1.5 : m.goad || m.clear ? 2.5 : 3;
  };
  if (tricks.length && out.length < 4 && !out.some((m) => m.cat === '-') && rng.pct(80)) take(tricks, trick, 0.45);
  while (out.length < 4 && out.length < pool.length) {
    const cover = hits.filter((m) => !out.includes(m) && !out.some((o) => o.type === m.type && o.cat !== '-'));
    const before = out.length;
    if (cover.length && (rng.pct(78) || !tricks.some((m) => !out.includes(m)))) take(cover, worth, 0.3);
    else if (tricks.some((m) => !out.includes(m)) && out.filter((m) => m.cat === '-').length < 2) take(tricks, trick, 0.45);
    else take(hits, worth, 0.3);
    if (out.length === before) take(pool, () => 1, 0.9);
  }
  return out.map((m) => m.id);
}

function pickItem(m: Mon, rng: Rng): string {
  const s = DEX[m.sp], mv = m.moves.map((x) => MOVES[x.id]), status = mv.filter((x) => x.cat === '-').length;
  const [hp, atk, def, spa, spd, spe] = s.base, phys = atk > spa, bulky = hp + def + spd > 290;
  const w: [string, number][] = [
    ['krill-ration', bulky ? 6 : 2], ['emergency-roe', 3], ['cleaner-shrimp', 2], ['lucky-scale', bulky ? 0.5 : 2.5], ['chum-bucket', bulky ? 1 : 3], ['shark-tooth', mv.some((x) => x.crit) ? 3 : 1],
    ['urchin-shell', bulky && def > 90 ? 3 : 0], ['treble-hook', 3], ['white-pearl', mv.some((x) => x.self && Object.values(x.self).some((n) => n! < 0)) ? 5 : 0],
    ['barbed-hook', status || !phys ? 0 : 3], ['glow-jig', status || phys ? 0 : 3], ['racing-fin', status || spe < 70 ? 0 : 3],
  ];
  let r = rng.next() * w.reduce((t, x) => t + x[1], 0);
  for (const [id, n] of w) if ((r -= n) <= 0) return id;
  return 'krill-ration';
}

export function randomMon(s: Species, lv: number, rng: Rng, o: { items?: boolean; extras?: boolean; must?: string[]; abil?: string } = {}): Mon {
  const phys = s.base[1] > s.base[3];
  const nats = NATURES.flatMap(([, up, down], i) => (up === down || (down !== (phys ? 1 : 3) && up !== (phys ? 3 : 1)) ? [i] : []));
  const m = makeMon(s.id, lv, { nat: rng.pick(nats), iv: Array.from({ length: 6 }, () => rng.int(8, 31)), abil: o.abil ?? rng.pick(s.abil.filter((a) => !ABILITIES[a].shoal)), moves: pickMoves(s, lv, rng, o.extras ?? true, o.must).map((id) => ({ id, pp: MOVES[id].pp })) });
  if (o.items ?? true) m.item = pickItem(m, rng);
  return m;
}

/** How much a fish is worth in a fight: how hard it hits times how much it can take. */
const worth = (total: number, lv: number): number => { const b = total / 6, stat = ((2 * b + 40) * lv) / 100 + 5; return (0.4 * lv + 2) * stat * stat * (stat + lv + 5); };
/** Random battles are fair for everyone: a guppy turns up at a very high level, a great white at a modest one. */
export function guessLevel(s: Species): number { const want = worth(500, 50); let lv = 30; while (lv < 100 && worth(bst(s), lv) < want) lv++; return lv; }
export const fairLevel = (s: Species): number => LEVELS[s.id] ?? guessLevel(s);

/** A varied random team: at most two of any type and one legendary. */
export function randomTeam(n: number, rng: Rng): Mon[] {
  const out: Species[] = [], types = new Map<string, number>();
  for (const s of rng.shuffle(FISH)) {
    if (out.length === n) break;
    if (s.legend && (out.some((x) => x.legend) || !rng.pct(55))) continue;
    if (s.types.some((t) => (types.get(t) ?? 0) >= 2)) continue;
    out.push(s);
    for (const t of s.types) types.set(t, (types.get(t) ?? 0) + 1);
  }
  while (out.length < n) { const s = rng.pick(FISH); if (!out.includes(s)) out.push(s); }
  return out.map((s) => randomMon(s, fairLevel(s), rng));
}
