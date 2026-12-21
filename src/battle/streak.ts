// Rules of a streak: who you can draft, who turns up next, and what happens to
// your fish between battles. No drawing, so the balance script can play it too.
import { FISH } from '../data/dex.ts';
import { MOVES } from '../data/moves.ts';
import type { Species, Water } from '../data/species.ts';
import { DEX, bst, learnset, maxHp, restore, spec, type Mon } from './mon.ts';
import { Rng } from './rng.ts';
import { randomMon } from './teams.ts';

export const START_LV = 13;
/** A new fish joins after these wins, until there are six. */
export const JOIN_AFTER = [1, 3, 6];
export const foeLevel = (wins: number): number => Math.min(90, Math.round(10 + wins * 2));
export const foeCount = (wins: number): number => Math.min(6, 2 + Math.floor((wins + 1) / 4));
export const foeSmarts = (wins: number): number => (wins < 6 ? 0 : wins < 15 ? 1 : 2);

const BEFORE = new Map(FISH.flatMap((f) => (f.evo ? [[f.evo.to, f] as const] : [])));
export const before = (s: Species): Species | undefined => BEFORE.get(s.id);
/** Every form in a family, youngest first. */
export function family(s: Species): Species[] {
  let a = s;
  while (before(a)) a = before(a)!;
  const out = [a];
  while (out.at(-1)!.evo) out.push(DEX[out.at(-1)!.evo!.to]);
  return out;
}
/** Fish you could really meet at this level: grown to fit, and not far too strong. */
export function meets(s: Species, lv: number): boolean {
  const p = before(s);
  if (p && p.evo!.lv > lv + 2) return false;
  if (s.evo && s.evo.lv + 5 < lv) return false;
  return bst(s) <= 340 + lv * 5.5 && (!s.legend || lv >= 45);
}

/** Six young fish to choose from; most of them can evolve. */
export function draft(seed: number): Mon[] {
  const rng = new Rng(seed), young = rng.shuffle(FISH.filter((s) => !before(s) && !s.legend && bst(s) <= 420)), out: Species[] = [];
  const add = (list: Species[], n: number) => { for (const s of list) if (out.length < n && !out.includes(s) && !out.some((x) => x.types[0] === s.types[0])) out.push(s); };
  add(young.filter((s) => s.evo && s.evo.lv <= 24), 5);
  add(young, 6);
  for (const s of young) if (out.length < 6 && !out.includes(s)) out.push(s);
  return out.map((s) => randomMon(s, START_LV, rng, { extras: false }));
}
/** Three fish that would like to join. */
export function offers(team: Mon[], seed: number, wins: number): Mon[] {
  const rng = new Rng(seed ^ (wins * 7331 + 17)), lv = Math.round(team.reduce((n, m) => n + m.lv, 0) / team.length), kin = new Set(team.flatMap((m) => family(spec(m)).map((s) => s.id)));
  const pool = rng.shuffle(FISH.filter((s) => meets(s, lv) && !kin.has(s.id)));
  return pool.slice(0, 3).map((s) => randomMon(s, lv, rng, { extras: false }));
}

export const NAMES = ['Angler Finn', 'Diver Coral', 'Captain Gil', 'Deckhand Kai', 'Old Salt Pete', 'Ranger Brook', 'Skipper Wade', 'Lure Maker Tess', 'Ice Fisher Nils', 'River Guide Ash', 'Bait Shop Bo', 'Marina', 'Dr. Reef', 'Tide Watcher Mo', 'Net Mender Isla', 'Harbor Master Sol'];
export function foes(seed: number, wins: number): { name: string; team: Mon[]; arena: Water } {
  const rng = new Rng(seed ^ (wins * 104729 + 3)), lv = foeLevel(wins), n = foeCount(wins), boss = wins % 10 === 9, out: Species[] = [];
  if (boss && lv >= 28) out.push(rng.pick(FISH.filter((s) => (lv >= 45 ? s.legend : bst(s) >= 480 && meets(s, lv + 12)))));
  for (const s of rng.shuffle(FISH.filter((x) => meets(x, lv) && !x.legend))) {
    if (out.length >= n) break;
    if (!out.some((x) => x.id === s.id || x.types[0] === s.types[0])) out.push(s);
  }
  if (boss) out.push(out.shift()!); // the big one comes last
  const team = out.map((s, i) => randomMon(s, lv + (i === out.length - 1 ? 1 : 0), rng, { extras: wins >= 8, items: wins >= 4 }));
  return { name: boss ? `Champion ${rng.pick(NAMES).split(' ').at(-1)}` : rng.pick(NAMES), team, arena: spec(team[0]).water };
}

export const canEvolve = (m: Mon): string | null => { const e = spec(m).evo; return e && m.lv >= e.lv ? e.to : null; };
export function evolve(m: Mon, to: string): void {
  const slot = Math.max(0, spec(m).abil.indexOf(m.abil)), share = m.hp / maxHp(m);
  m.sp = to;
  m.abil = DEX[to].abil[slot] ?? DEX[to].abil[0];
  m.hp = Math.max(1, Math.round(maxHp(m) * share));
}
/** Moves it should be offered after growing past level `from`. */
export function toLearn(m: Mon, from: number): string[] {
  return learnset(spec(m)).filter(([l, id]) => l > from && l <= m.lv && !m.moves.some((v) => v.id === id)).map(([, id]) => id);
}
export function learn(m: Mon, id: string, slot = m.moves.length): void { m.moves[slot] = { id, pp: MOVES[id].pp }; }
export function rest(team: Mon[]): void { team.forEach(restore); }
