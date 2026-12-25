// Do coins and bait work out? Sends made-up players through all waters: they
// gather and buy bait, lose lures, sell doubles, and beat every rival after two
// days. Prints what they earned, spent and lost: node scripts/economy.ts [runs]
import { duels, winRival } from '../src/battle/anglers.ts';
import { NEW_KIND, buy, buyRod, gathered, nextRod, goods, pack, price, toGather } from '../src/battle/bag.ts';
import { CAST_MINUTES, cast, count, eaten, hookOf, instead, land, lost, newAngler, odds, risk, rigged, spotFor, timeAt, twice, usable, waitFor, wears, rarity, type Angler } from '../src/battle/fishing.ts';
import { DEX, bst } from '../src/battle/mon.ts';
import { Rng } from '../src/battle/rng.ts';
import { PLACES } from '../src/data/places.ts';
import { GOODS, SPOTS, TACKLE_BY, shelfOf } from '../src/data/tackle.ts';

const runs = +(process.argv[2] ?? 12), cost = (id: string): number => { const g = GOODS.find((x) => x.id === id); return g ? g.price / g.n : 0; };
/** `land`: share of bites that end on the bank. `snap`: share of the others that break the line. `duel`: anglers beaten a day. `hunt`: bait found on one search. */
const PLAYERS = { careful: { land: 0.88, snap: 0.15, skill: 0.9, duel: 3, hunt: 12 }, average: { land: 0.65, snap: 0.25, skill: 0.6, duel: 2, hunt: 8 }, clumsy: { land: 0.4, snap: 0.4, skill: 0.3, duel: 1, hunt: 4 } };
const known = new Map<string, number>();
for (const [who, p] of Object.entries(PLAYERS)) {
  const sum = SPOTS.map(() => ({ start: 0, fish: 0, kinds: 0, duels: 0, rival: 0, spent: 0, gone: 0, net: 0, lure: 0, casts: 0, end: 0, rod: 0 }));
  for (let k = 0; k < runs; k++) {
    const rng = new Rng(k * 7919 + 3), a: Angler = newAngler(), seen = new Map<string, number>(); pack(a);
    SPOTS.forEach((s, i) => {
      const t = sum[i]; a.spot = s.id; t.start += a.coins! / runs;
      const buyIf = (id: string, keep: number): void => { const g = goods(a).find((x) => x.id === id); if (g && a.coins! >= g.price + keep && buy(a, id)) t.spent += g.price / runs; };
      for (let day = 0; day < 2; day++) for (let n = 0; n < 14; n++) {
        const up = nextRod(a); if (up && a.coins! >= up.price + 20 && buyRod(a)) t.spent += up.price / runs;
        const time = timeAt(a.clock); a.place = { [s.id]: rng.pick(PLACES[s.id]).id };
        /** what a cast with it is worth: good fish (a lure worked well brings them a level or two higher), less what it uses up */
        const worth = (id: string): number => { const key = `${who} ${s.id} ${a.place![s.id]} ${time} ${id} ${thrift()} ${a.rod}`; let v = known.get(key); if (v === undefined) known.set(key, (v = value(id))); return v; };
        const thrift = (): number => (a.coins! < 120 ? 1 : a.coins! < 400 ? 0.5 : 0.2); // the richer, the less a torn lure hurts
        const value = (id: string): number => { const q = odds(s.id, id, time, { ...rigged(a), size: 1 }), l = TACKLE_BY[id].kind === 'LURE'; return q.bite * q.fish.reduce((x, [f, w]) => x + w * (1 + twice(f, id, p.skill)) * (bst(f) - 230 + (l ? p.skill * 40 : 0)) / 14, 0) * (l ? 0.6 + p.skill * 0.6 : 1) - thrift() * q.bite * (wears(id) ? cost(id) : (1 - p.land) * p.snap * cost(id)); };
        const shelf = goods(a).map((g) => g.id).filter((id) => TACKLE_BY[id]).sort((x, y) => worth(y) - worth(x)), best = shelf[0];
        if (count(a, best) < 1) buyIf(best, shelfOf(best) === 'LURE' ? 25 : 8);
        const bait = Object.keys(a.stock!).filter((id) => TACKLE_BY[id]?.kind === 'BAIT').reduce((x, id) => x + (odds(s.id, id, time, rigged(a)).bite > 0.25 ? count(a, id) : 0), 0), g = toGather(a);
        if (bait < 6) { if (g && !g.done) gathered(a, g.ids.map((id) => [id, worth(id)] as const).sort((x, y) => y[1] - x[1])[0][0], Math.round(p.hunt * (0.5 + rng.next()))); else { const l = shelf.find((id) => shelfOf(id) === 'BAIT' && worth(id) > 0); if (l) buyIf(l, 0); } }
        a.bait = usable(a).filter((id) => shelfOf(id) !== 'GEAR').map((id) => [id, worth(id)] as const).filter((x) => x[1] > 0).sort((x, y) => y[1] - x[1])[0]?.[0] ?? 'net';
        a.hook = 'plain'; t.casts += 1 / runs; if (a.bait === 'net') t.net += 1 / runs; if (TACKLE_BY[a.bait].kind === 'LURE') t.lure += 1 / runs;
        const f = cast(s.id, a.bait, time, rng, rigged(a)), was = count(a, a.bait), id = a.bait, lure = TACKLE_BY[id].kind === 'LURE', r = risk(a);
        if (r.how === 'snag' && hookOf(a) === 'plain' && rng.next() < r.p * (1 - p.land) * 0.6) { lost(a); if (lure && was) t.gone += 1 / runs; }
        else if (f) {
          const ok = rng.next() < p.land;
          if (!ok && rng.next() < p.snap && id !== 'net') { lost(a); if (lure) t.gone += 1 / runs; }
          if (count(a, id) && a.bait === id && wears(id)) eaten(a);
          if (ok) for (let left = lure && rng.next() < twice(f, id, p.skill) ? 2 : 1; left > 0; left--) { const c = land(f, spotFor(a, s.id), rng, lure ? p.skill : 0), had = seen.get(f.id); if (had === undefined) { const v = rarity(DEX[f.id]) * NEW_KIND; a.coins! += v; t.kinds += v / runs; } else { const v = price(a, c); a.coins! += v; t.fish += v / runs; } seen.set(f.id, 1); }
        }
        if (count(a, a.bait) < 1) instead(a);
        a.clock += CAST_MINUTES;
        if (n === 6) { for (const d of duels(a, s.id).slice(0, p.duel)) { a.coins! += d.coins; t.duels += d.coins / runs; } a.clock = waitFor(a.clock, rng.pick(['dusk', 'night'])); }
        if (n === 13) a.clock = waitFor(a.clock, 'dawn');
      }
      const c = a.coins!; winRival(a, s.id); t.rival += (a.coins! - c) / runs; t.end += a.coins! / runs; t.rod += a.rod! / runs;
    });
  }
  console.log(`\n${who}\nwater     coins   + sold  new kinds  anglers  rival  - spent   left   lures lost   on lures  only the net   rod`);
  SPOTS.forEach((s, i) => { const t = sum[i], n = (v: number, w: number) => String(Math.round(v)).padStart(w); console.log(`${s.id.padEnd(8)}${n(t.start, 7)}${n(t.fish, 8)}${n(t.kinds, 11)}${n(t.duels, 9)}${n(t.rival, 7)}${n(t.spent, 9)}${n(t.end, 8)}${t.gone.toFixed(1).padStart(11)}${`${Math.round((t.lure / t.casts) * 100)}%`.padStart(12)}${`${Math.round((t.net / t.casts) * 100)}%`.padStart(12)}${t.rod.toFixed(1).padStart(8)}`); });
}
