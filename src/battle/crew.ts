// Puts a team together the way its owner battles: fish that suit their style,
// with a move or two drilled into them. The computer then plays it in that style (ai.ts).
import { MOVES, type Move, type Weather } from '../data/moves.ts';
import { PEOPLE, THEMES, type Person } from '../data/people.ts';
import type { Species } from '../data/species.ts';
import { STYLES, type Style } from '../data/styles.ts';
import { bst, extraMoves, learnset, type Mon } from './mon.ts';
import type { Rng } from './rng.ts';
import { randomMon } from './teams.ts';

const everything = new Map<string, Set<string>>();
/** Every move a fish could ever know. */
const could = (s: Species): Set<string> => { let l = everything.get(s.id); if (!l) everything.set(s.id, (l = new Set([...learnset(s).map(([, id]) => id), ...extraMoves(s)]))); return l; };

/** How well a fish suits a style: 0 is not at all. */
export function suits(s: Species, y: Style): number {
  const f = y.fit, moves = could(s);
  if (f.any) return 1;
  return (f.types?.some((t) => s.types.includes(t)) ? 2 : 0) + Math.min(2, (f.moves ?? []).filter((m) => moves.has(m)).length) + (f.abil?.some((a) => s.abil.includes(a)) ? 2 : 0) + (f.fast && s.base[5] >= Math.max(...s.base.slice(0, 5)) ? 2 : 0);
}

/** Can it be taught this? Anything it learns sooner or later, and tricks of its own type. */
function teachable(s: Species, m: Move, lv: number): boolean {
  if (m.pow > 45 + lv * 2) return false; // nobody knows the big ones that early
  return could(s).has(m.id) || (!!m.type && s.types.includes(m.type) && (m.cat === '-' || (m.cat === 'P') === (s.base[1] >= s.base[3])));
}
/** Up to `n` moves this style drills into a fish. The first ones on the list are the point of the style. */
export function drilled(s: Species, y: Style, lv: number, rng: Rng, n = 2): string[] {
  const l = y.drill.filter((id) => teachable(s, MOVES[id], lv)), out: string[] = [];
  for (const id of l) if (out.length < n && rng.pct(MOVES[id].cat === '-' && out.some((x) => MOVES[x].cat === '-') ? 30 : 80)) out.push(id); // one trick each, as a rule: a team still has to hit
  return out.length ? out : l.slice(0, 1);
}
/** Moves that undo or punish stat boosts. */
export const answers = (m: Move): boolean => !!(m.clear || m.phaze || m.punish || m.goad);

export interface Kit { extras?: boolean; items?: boolean; /** give one of them something against boosts */ wary?: boolean; /** the weather is always like this here, so nobody has to learn how to bring it */ climate?: Weather | null }
/** The fish of a team, taught to battle in a style. */
export function train(team: { s: Species; lv: number }[], y: Style | null, rng: Rng, o: Kit): Mon[] {
  const abil = y?.fit.abil ?? [], drill = y && o.climate ? { ...y, drill: y.drill.filter((id) => MOVES[id].weather !== o.climate) } : y, must = team.map(({ s, lv }) => (drill ? drilled(s, drill, lv, rng) : []));
  if (o.wary && !must.flat().some((id) => answers(MOVES[id]))) {
    const l = team.flatMap(({ s, lv }, i) => { const id = [...could(s)].filter((x) => answers(MOVES[x]) && MOVES[x].pow <= 45 + lv * 2); return id.length ? [{ i, id: rng.pick(id) }] : []; });
    if (l.length) { const x = rng.pick(l); must[x.i] = [...must[x.i].slice(0, 1), x.id]; }
  }
  return team.map(({ s, lv }, i) => {
    const own = s.abil.filter((a) => abil.includes(a)), m = randomMon(s, lv, rng, { extras: o.extras, items: o.items, must: must[i], abil: own.length && (abil[0] === 'shoalmate' || rng.pct(75)) ? rng.pick(own) : undefined });
    if (o.items !== false && y?.items && rng.pct(60)) { const it = rng.pick(y.items), choice = it === 'barbed-hook'; if (!choice || m.moves.every((v) => MOVES[v.id].cat === 'P')) m.item = it; }
    return m;
  });
}

/** Picks the fish for somebody out of a pool. `pull` says how likely each one is. Null if too few of them suit this person. */
export function gather(p: Person, pool: Species[], n: number, rng: Rng, pull: (s: Species) => number): Species[] | null {
  const y = STYLES[p.style], theme = p.theme ? THEMES[p.theme] : null, mine = theme ? pool.filter(theme.fits) : pool;
  if (mine.length < (theme ? 2 : n) || pool.length < n) return null;
  const good = mine.filter((s) => suits(s, y) > 0), out: Species[] = [];
  if (good.length < Math.min(theme ? 2 : y.need, n) + (theme || y.fit.any ? 0 : 1)) return null; // one to spare, so it is not the same team every time
  const draw = (from: Species[], w: (s: Species) => number) => { const l = from.filter((s) => !out.includes(s)); let r = rng.next() * l.reduce((t, s) => t + w(s), 0); const s = l.find((x) => (r -= w(x)) <= 0) ?? l[0]; if (s) out.push(s); };
  const alike = (s: Species): number => 0.35 ** Math.max(0, ...s.types.map((t) => out.filter((x) => x.types.includes(t)).length)); // one weak spot should not sink the whole team
  while (out.length < n) {
    const left = good.some((s) => !out.includes(s)), fresh = y.fit.any ? mine.filter((s) => !out.some((x) => x.types.some((t) => s.types.includes(t)))) : [];
    if (fresh.length) draw(fresh, pull); // no two alike
    else if (left && (out.length < y.need || rng.pct(65))) draw(good, (s) => pull(s) * suits(s, y) * alike(s));
    else draw(mine.some((s) => !out.includes(s)) ? mine : pool, (s) => pull(s) * alike(s)); // somebody who loves eels fills up with other fish
  }
  return out;
}
/** Somebody for a battle away from the water, with a team of `n` from the given fish. */
export function challenger(pool: Species[], n: number, rng: Rng, pull: (s: Species) => number = () => 1): { p: Person; team: Species[] } {
  for (const p of rng.shuffle(PEOPLE)) { const team = gather(p, pool, n, rng, pull); if (team) return { p, team }; }
  return { p: PEOPLE[4], team: rng.shuffle(pool).slice(0, n) };
}
/** The strongest one goes last. */
export const lineUp = (team: Species[]): Species[] => [...team].sort((a, b) => bst(a) - bst(b));
