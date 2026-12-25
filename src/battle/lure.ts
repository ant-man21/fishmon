// Working a lure. Bait just waits; a lure has to look alive. A fish follows it
// in, and how well you work it decides whether it bites or turns away. The five
// ways are the real ones: a steady retrieve, pops with pauses, hops along the
// bottom, reeling up and letting it flutter down, and a drift. No drawing here.
import type { Action } from '../data/tackle.ts';
import type { Rng } from './rng.ts';

/** What the hand should do now, for the big button (and for tests that follow it). */
export interface Cue { text: string; do: 'hold' | 'tap' | 'rest' }

/** seconds from one end of the pause bar to the other */
const PAUSE = 2.2;
/** two pops this close together belong to one burst */
const BURST = 0.6;
/** how far out the lure is when it passes new fish */
const PASSES = [0.85, 0.7];

export class Work {
  readonly act: Action;
  /** 1 as far as you can cast, 0 back at the rod */
  out = 1;
  /** where the needle is, 0 to 1: speed, time since the last pop, height off the bottom, or drag on the line */
  k = 0;
  /** how close the fish is to biting, 0 to 1 */
  interest = 0;
  /** what follows it: 0 nothing, else its rarity. Rarer fish take more convincing */
  fish: number;
  /** pops made in this burst */
  pops = 0;
  /** a short word about what just happened, and how long ago */
  word = '';
  wordAge = 9;
  nice = false;
  private looks = 0;
  private good = 0;
  private bad = 0;
  private faults: Record<string, number> = {};
  private time = 0;
  private since = 9;
  private fair = true;
  private ease = false;
  /** up to speed, or off the bottom, at least once; and when the finger last came down */
  private going = false;
  private press = -9;
  private fresh = true;
  private held = false;
  private falling = false;
  private rest = 0;
  private rate = 0.5;
  private rng: Rng;
  constructor(act: Action, fish: number, rng: Rng) { this.act = act; this.fish = fish; this.rng = rng; if (act.style === 'flutter') { this.k = 1; this.ease = true; } } // it starts at the top and sinks

  /** Share of the time or the moves that were right. Good work draws bigger fish. */
  get quality(): number { return this.good / Math.max(0.01, this.good + this.bad); }
  get cue(): Cue {
    const { act, k } = this;
    if (act.style === 'steady') return this.ease ? { text: 'EASE OFF', do: 'rest' } : { text: 'HOLD TO REEL', do: 'hold' };
    if (act.style === 'pop') return this.pops > 0 && this.pops < act.n! && this.since < BURST ? { text: 'POP AGAIN!', do: 'tap' } : !this.pops || k >= act.lo + 0.03 ? { text: 'POP!', do: 'tap' } : { text: 'PAUSE...', do: 'rest' };
    if (act.stand && this.going && this.fresh && !k && this.rest < act.stand * 0.6) return { text: 'LEAVE IT ALONE', do: 'rest' };
    if (act.style === 'hop') return this.fresh && k < act.lo + 0.03 ? { text: 'HOLD TO LIFT', do: 'hold' } : { text: 'LET IT FALL', do: 'rest' };
    if (act.style === 'flutter') return this.ease ? { text: 'LET IT FLUTTER', do: 'rest' } : { text: 'REEL IT UP', do: 'hold' };
    return k >= act.lo + 0.03 ? { text: 'MEND THE LINE!', do: 'tap' } : { text: 'LET IT DRIFT', do: 'rest' };
  }
  /** What went wrong most, as advice for the next cast. */
  get advice(): string {
    const worst = Object.entries(this.faults).sort((a, b) => b[1] - a[1])[0];
    return worst && this.quality < 0.85 ? ADVICE[worst[0]] ?? '' : '';
  }

  /** A lure covers water: worked well, it passes new fish twice on the way in. True when it does. */
  look(): boolean {
    if (this.fish || this.looks > 1 || this.out > PASSES[this.looks]) return false;
    this.looks++;
    return this.quality > 0.6;
  }
  /** How far it has sunk towards the weeds, 0 to 1. Kept moving the way it should, a lure swims over most of them. */
  get low(): number {
    const { act, k } = this, { lo, hi, style } = act;
    return style === 'steady' ? +(this.going && k < lo) : style === 'pop' ? +(this.pops > 0 && this.since > hi * PAUSE) : style === 'hop' ? (k > 0.05 ? 0 : this.rest > 0.6 && !act.stand ? 1 : 0.35) : style === 'flutter' ? +(k < lo - 0.1) : +(k > hi);
  }
  /** Weeds got on it. `off` when the fish behind it saw that and turned away. */
  weeds(off: boolean): void { if (off) { this.fish = 0; this.interest = 0; } this.say('WEEDS!'); }
  /** Struck too soon: the fish lets go, but it is still around. */
  miss(): void { this.interest = 0.5; this.pops = 0; this.since = 0; this.say('TOO SOON'); }

  private say(word: string, nice = false): void { if (word !== this.word || this.wordAge > 0.5) { this.word = word; this.wordAge = 0; this.nice = nice; } }
  private right(gain: number, weight = 1): void { this.good += weight; if (this.fish) this.interest += gain / (1 + 0.24 * (this.fish - 1)); }
  private wrong(word: string, cost: number, weight = 1): void {
    this.bad += weight; this.interest = Math.max(0, this.interest - cost); this.say(word);
    this.faults[word] = (this.faults[word] ?? 0) + weight;
  }

  /** `hold` is the finger on the screen now, `tap` that it came down this moment. */
  step(dt: number, hold: boolean, tap: boolean): 'on' | 'bite' | 'in' {
    const { act } = this, { lo, hi } = act;
    this.time += dt; this.wordAge += dt;
    let ripe = false;
    if (act.style === 'steady') {
      this.k = Math.max(0, Math.min(1, this.k + dt * (hold ? 0.32 : -0.25)));
      // a straight retrieve is smooth: short stabs at the reel look wrong
      if (tap) { if (this.time - this.press < 0.5) this.wrong('JERKY', 0.1); this.press = this.time; }
      this.out -= (dt * 0.1 * this.k) / ((lo + hi) / 2);
      if (this.k > hi - 0.1) this.ease = true; else if (this.k < lo + 0.1) this.ease = false;
      if (this.k >= lo) this.going = true;
      if (this.k >= lo && this.k <= hi) this.right(dt * 0.27, dt);
      else if (this.k > hi) this.wrong('TOO FAST', dt * 0.14, dt);
      else if (this.going || this.time > 3.2) this.wrong('TOO SLOW', dt * (this.k < 0.1 ? 0.3 : 0.14), dt);
      ripe = this.k >= lo;
    } else if (act.style === 'pop') {
      this.since += dt;
      if (tap) this.pop(lo * PAUSE, hi * PAUSE, act.n!);
      else if (this.pops && this.since > hi * PAUSE) this.wrong('TOO SLOW', dt * 0.16, dt * 0.5);
      this.k = this.pops ? Math.min(1, this.since / PAUSE) : 0;
      ripe = this.pops >= act.n! && this.since > 0.35;
    } else if (act.style === 'hop') {
      if (hold) { this.k = Math.min(1, this.k + dt * (act.stand ? 0.45 : 0.62)); this.out -= dt * (act.stand ? 0.17 : 0.11); this.rest = 0; if (this.k >= 1) this.wrong('TOO HIGH', dt * 0.2, dt); }
      else {
        if (this.held && this.fresh && this.k > 0.01) {
          this.fresh = false; this.falling = true;
          if (this.k > hi) this.wrong('TOO HIGH', 0.08); else if (this.k < lo) this.wrong('TOO LOW', 0.02); else { this.right(0.3); this.say('NICE!', true); }
        }
        this.k = Math.max(0, this.k - dt * 0.8);
        if (!this.k) {
          this.fresh = true; this.falling = false; this.rest += dt;
          if (this.rest > (act.stand ?? 1.5)) this.wrong('TOO SLOW', dt * 0.16, dt * 0.5); else if (act.stand && this.going) this.right(dt * 0.17, dt * 0.4);
        }
      }
      if (this.k) this.going = true;
      ripe = act.stand ? !hold && this.rest > 0.4 && this.rest < act.stand : this.falling && !hold;
    } else if (act.style === 'flutter') {
      this.k = Math.max(0, Math.min(1, this.k + dt * (hold ? 0.52 : -0.38))); this.out -= dt * (hold ? 0.13 : 0.012);
      if (tap) { if (this.time - this.press < 0.5) this.wrong('JERKY', 0.1); this.press = this.time; }
      this.rest = hold ? 0 : this.rest + dt; // how long it has been falling
      if (this.k > hi - 0.05) this.ease = true; else if (this.k < lo + 0.08) this.ease = false;
      if (this.k > hi) { if (hold) this.wrong('TOO FAR UP', dt * 0.2, dt); } else if (this.k < lo) this.wrong('TOO DEEP', dt * 0.2, dt);
      else { if (this.rest > 0.15 && this.rest - dt <= 0.15 && this.k > (lo + hi) / 2) this.say('NICE!', true); this.right(this.rest > 0.15 ? dt * 0.36 : 0, dt); }
      ripe = this.rest > 0.3 && this.k >= lo && this.k <= hi;
    } else {
      this.out -= dt * 0.095;
      if (tap) {
        if (this.k < lo) { this.wrong('TOO SOON', 0.1); this.k *= 0.4; } else {
          if (this.k <= hi) { this.right(0.12); this.say('NICE!', true); }
          this.k = 0;
        }
        this.rate = 0.35 + this.rng.next() * 0.4;
      }
      this.k = Math.min(1, this.k + dt * this.rate);
      if (this.k <= hi) this.right(dt * 0.16, dt * 0.5); else this.wrong('DRAGGING', dt * 0.22, dt);
      ripe = this.k <= hi;
    }
    this.held = hold;
    this.interest = Math.min(1, this.interest);
    if (this.fish && ripe && this.interest >= 1) return 'bite';
    return this.out <= 0 || this.time > 26 ? 'in' : 'on';
  }
  private pop(from: number, to: number, n: number): void {
    const { since, pops } = this;
    this.since = 0; this.out -= n > 1 ? 0.045 : 0.07;
    if (pops && pops < n && since <= BURST) this.pops++;
    else {
      this.pops = 1; this.fair = true;
      if (pops && since < from) { this.fair = false; this.wrong('TOO FAST', 0.12); }
      else if (pops && pops < n) this.wrong('ONE MORE POP', 0.04);
      else if (since > to) this.fair = !pops;
    }
    if (this.pops === n && this.fair) { this.right(n > 1 ? 0.25 : 0.23); this.say('NICE!', true); this.fair = false; }
  }
}
const ADVICE: Record<string, string> = {
  'TOO FAST': 'Slow down a little.', 'TOO SLOW': 'Do not let it die in the water.', JERKY: 'Smooth and even, no quick stabs at the reel.', 'TOO HIGH': 'Smaller lifts keep it near the bottom.', 'TOO LOW': 'Lift it a bit higher.', 'TOO FAR UP': 'Stop reeling sooner and let it flutter down.', 'TOO DEEP': 'Reel it up again before it sinks that far.',
  'ONE MORE POP': 'It wants two pops, then the pause.', 'TOO SOON': 'Let it drift longer before you mend.', DRAGGING: 'Mend before the line drags the fly.',
};
