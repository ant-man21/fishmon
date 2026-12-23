// Fishing through a hole in the ice. You drill where you think the fish are,
// let the jig down to the depth where they show, make it dance until one comes
// close, and then hold it dead still. That is how it is really done.
import type { Species } from '../data/species.ts';
import { waysOf } from './fishing.ts';
import type { Rng } from './rng.ts';

/** How many places on the ice you can drill at, side by side. */
export const SEATS = 5;
/** seconds of drilling to get through */
export const DRILL = 1.3;
/** How many fish pass below each seat, against what is usual. */
const PASS = [1.35, 1.1, 0.85, 0.6, 0.4];
/** The ice at one place: where the holes are, how busy it is below each, and where you sit. */
export interface Ice { key: string; holes: boolean[]; busy: number[]; at: number }
/** Fish move on, so in a few hours the ice looks the same and is not. */
export const iceKey = (spot: string, place: string, clock: number): string => `${spot}/${place}/${Math.floor(clock / 240)}`;
export function newIce(key: string, rng: Rng, at = 1): Ice {
  const busy = [...PASS]; for (let i = busy.length - 1; i > 0; i--) { const j = rng.int(0, i); [busy[i], busy[j]] = [busy[j], busy[i]]; }
  return { key, holes: Array<boolean>(SEATS).fill(false), busy, at };
}
/** Is it better to one side? What you see of the fish from here: -1 left, 1 right, 0 nowhere better. */
export function drawn(ice: Ice): number { const best = ice.busy.indexOf(Math.max(...ice.busy)); return ice.busy[best] > ice.busy[ice.at] + 0.2 ? Math.sign(best - ice.at) : 0; }

/** What the hand should do now, for the big button and for tests that follow it. */
export interface IceCue { text: string; do: 'dance' | 'still' | 'up' | 'down' }

const DANCE = { lo: 0.2, hi: 0.74 }, STILL = 0.15;
export class Jig {
  /** how deep the jig hangs: 0 under the ice, 1 on the bottom */
  y = 0;
  /** how lively it is, 0 to 1 */
  k = 0;
  /** how close the fish is to biting, and how sure it is once it is there */
  interest = 0;
  sure = 0;
  /** what looks at it: 0 nothing, else its rarity; how deep it swims, and from which side it comes */
  fish = 0;
  deep = 0.5;
  side = 1;
  word = '';
  wordAge = 9;
  nice = false;
  /** seconds since the jig went down */
  time = 0;
  /** how fast it goes up or down, in depths a second */
  v = 0;
  private want = 0.45;
  private good = 0;
  private bad = 0;
  private fright = 0;
  private scares = 0;
  private rng: Rng;
  constructor(rng: Rng) { this.rng = rng; }
  /** A fish shows up. Those of deep water keep near the bottom. */
  meet(s: Species, rarity: number): void {
    const c = waysOf(s).cover[0]; this.fish = rarity; this.interest = this.sure = this.fright = 0; this.side = this.rng.next() < 0.5 ? -1 : 1;
    this.deep = Math.max(0.24, Math.min(0.9, ({ deep: 0.82, rocks: 0.74, wood: 0.7, weeds: 0.56 }[c as string] ?? 0.44) + (this.rng.next() - 0.5) * 0.3));
  }
  /** It is there, with its nose at the jig. */
  get near(): boolean { return this.fish > 0 && this.interest >= 1; }
  get lo(): number { return this.near ? 0 : DANCE.lo; }
  get hi(): number { return this.near ? STILL : DANCE.hi; }
  /** Share of the time that was right. Good work brings up bigger fish. */
  get quality(): number { return this.good / Math.max(0.01, this.good + this.bad); }
  /** Right depth: level with the fish or a little above it, for they look up. */
  private get off(): number { const d = this.deep - this.y; return d < -0.08 ? 1 : d > 0.24 ? -1 : 0; }
  get cue(): IceCue {
    if (this.near) return { text: 'HOLD IT STILL!', do: 'still' };
    if (this.fish && this.off) return this.off > 0 ? { text: 'HIGHER!', do: 'up' } : { text: 'LET IT DOWN', do: 'down' };
    return this.k > DANCE.hi ? { text: 'EASY, EASY...', do: 'still' } : { text: this.k < DANCE.lo ? 'MAKE IT DANCE' : 'JUST LIKE THAT', do: 'dance' };
  }
  /** The finger moves the rod, and the jig with it. */
  pull(dy: number): void { this.want = Math.max(0.04, Math.min(0.97, this.want + dy)); }
  private say(word: string, nice = false): void { if (this.word !== word || this.wordAge > 1.1) { this.word = word; this.wordAge = 0; this.nice = nice; } }
  /** `bite`: strike now. `gone`: it had enough. */
  step(dt: number): 'on' | 'bite' | 'gone' {
    this.time += dt; this.wordAge += dt;
    const was = this.y, d = this.want - this.y; this.y += Math.max(-2.2 * dt, Math.min(1.1 * dt, d)); // it can only sink so fast
    this.v = dt ? (this.y - was) / dt : 0; this.k += (Math.min(1, Math.abs(this.v) / 0.95) - this.k) * Math.min(1, dt * 3.4);
    if (!this.fish || this.time < 1) return 'on';
    const slow = 1 - this.fish * 0.07;
    if (!this.near) {
      this.deep += Math.sin(this.time * 0.7) * 0.02 * dt;
      const lively = this.k >= DANCE.lo && this.k <= DANCE.hi;
      if (!this.off && lively) { this.interest = Math.min(1, this.interest + dt * 0.42 * slow); this.good += dt; if (this.interest >= 1) { this.say('IT IS THERE!', true); this.fright = 0; } }
      else { this.interest = Math.max(0, this.interest - dt * (this.k > DANCE.hi ? 0.3 : 0.07)); if (this.time > 2.5) this.bad += dt * 0.6; if (this.k > DANCE.hi && this.interest > 0.05) this.say('TOO WILD'); }
      return this.time > 34 ? 'gone' : 'on';
    }
    this.deep += (this.y + 0.02 - this.deep) * Math.min(1, dt * 4); // it follows the jig
    if (this.k <= STILL + 0.05) { this.sure += (dt / (0.75 + this.fish * 0.16)); this.good += dt; this.fright = Math.max(0, this.fright - dt); return this.sure >= 1 ? 'bite' : 'on'; }
    this.fright += dt * (this.k > 0.4 ? 2 : 0.8); this.bad += dt;
    if (this.fright > 0.9) { this.sure = this.fright = 0; if (++this.scares > 2) return 'gone'; this.interest = 0.45; this.say('IT BACKED OFF'); }
    return 'on';
  }
  /** Struck too early or too late: it is wary now, but still about. */
  miss(): void { this.interest = 0.5; this.sure = 0; this.scares++; }
}
