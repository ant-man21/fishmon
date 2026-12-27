// The battle against Pinchy (data/pinchy.ts): the team, and what a win brings.
import { MOVES } from '../data/moves.ts';
import { PINCHY } from '../data/pinchy.ts';
import { free, sized, type Angler } from './fishing.ts';
import { NATURES, makeMon, type Mon } from './mon.ts';
import { Rng } from './rng.ts';

/** Six fish at level 100, all of them giants of their kind. Always the same ones. */
export const pinchyTeam = (): Mon[] => { const rng = new Rng(100); return PINCHY.team.map((k) => sized(makeMon(k.sp, PINCHY.lv, { nat: NATURES.findIndex(([n]) => n === k.nat), abil: k.abil, item: k.item, moves: k.moves.map((id) => ({ id, pp: MOVES[id].pp })) }), 0.96, rng)); };
/** You won. In open water that changes nothing for your own trip. */
export function beatPinchy(a: Angler): { first: boolean; coins: number } {
  if (free(a)) return { first: false, coins: 0 };
  const first = !a.pinchy, coins = first ? PINCHY.coins : PINCHY.again;
  a.pinchy = (a.pinchy ?? 0) + 1; a.coins = (a.coins ?? 0) + coins;
  return { first, coins };
}
