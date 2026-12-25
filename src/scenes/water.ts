// At the water: cast, wait for a bite or work the lure, strike, and play the fish
// in. Or no line at all: steer a net below a fish and lift.
import { awake, mastered } from '../battle/log.ts';
import { CAST_MINUTES, Fight, advice, alone, cast, chummed, clockText, count, eaten, foughtOn, fouls, here, hookOf, land as landFish, local, lost, odds, power, rarity, rigged, risk, rodOf, school, sizeOf, stays, takes, throughIce, timeAt, twice, waitFor, wired, weedy, WEEDS, spotFor, type Angler, type Caught, type Fought, wins } from '../battle/fishing.ts';
import { waiting } from '../battle/anglers.ts';
import { toGather } from '../battle/bag.ts';
import { Drag, Gunk, Snag } from '../battle/foul.ts';
import { DRILL, Jig } from '../battle/icefish.ts';
import { Work } from '../battle/lure.ts';
import { ABOVE, Dip, FITS, HOOP } from '../battle/net.ts';
import { Rng } from '../battle/rng.ts';
import { sfx } from '../audio.ts';
import type { Species } from '../data/species.ts';
import { COVER, PLACES, placeOf, type Place } from '../data/places.ts';
import { GATHER, SIZES, TACKLE_BY, TIMES, TIME_INFO, type Spot } from '../data/tackle.ts';
import { AREA } from '../data/world.ts';
import { CAST, angler, auger, bobber, finder, holes, lamps, line, seat, shoreBack, shoreFront, swimmer, school5, tackleIcon, waveAt, type Painted } from '../gfx/shore.ts';
import { Spray, ring } from '../gfx/splash.ts';
import { gunkView, snagView, weedsOn } from '../gfx/foul.ts';
import { NetArt } from '../gfx/net.ts';
import { BODY, diverArt, subArt } from '../gfx/dive.ts';
import { TINY, wrap } from '../gfx/font.ts';
import { swimming } from '../gfx/sprites.ts';
import { SWIMS, closePx, lengthPx, netPx } from '../art/size.ts';
import { USUAL } from '../data/power.ts';
import { DIM, INK, box, button, clipped, dropTouch, g, header, hot, label, mute, panel, pressAt, pressed, pressing, tiny, touch, view, width, type Rect } from '../gfx/ui.ts';
import { loadAngler, records, saveAngler } from '../save.ts';
import { FishHereScene, SpotsScene } from './angler.ts';
import { MyFishScene } from './pond.ts';
import { go, type Scene } from './app.ts';
import { CatchScene } from './catch.ts';
import { diveIn } from './dive.ts';
import { GatherScene } from './gather.ts';
import { FoesScene } from './rivals.ts';
import { TackleScene } from './tackle.ts';
import { WorldScene } from './world.ts';

const WORDS = { cast: 'Cast', wait: 'Wait for the float to go under...', bite: 'Fish on!', tap: 'STRIKE!', hold: 'HOLD TO REEL IN', stop: 'IT RUNS! LET GO!', early: 'Too soon! That was only a nibble.', late: 'Too slow! It spat out the hook.', snap: 'The line snapped! Let go when it runs.', slack: 'The line went slack and it shook the hook.', bar: 'LINE' };
/** What the hands can do with each kind of lure. In Discovery the big button says only this; when to do it is what the player finds out. */
const HANDS = { steady: 'HOLD TO REEL', pop: 'TAP TO POP', hop: 'HOLD TO LIFT', flutter: 'REEL UP, LET FALL', drift: 'TAP TO MEND' };
/** how much longer a bite lasts when nobody calls it out */
const CALM = 0.7;
type Phase = 'idle' | 'plunge' | 'wait' | 'work' | 'drill' | 'jig' | 'reel' | 'foul' | 'bite' | 'fight' | 'dip' | 'land';
/** Did you walk here on the map? Then going back leads there. */
/** `direct` is a battle or some bait found on the map itself, `opened` the water whose rival you just beat for the first time. */
export const came = { walking: false, direct: false, opened: '' };
/** Back to where you were before a battle or gathering. */
export const waterside = (msg = ''): Scene => (came.direct ? new WorldScene() : new WaterScene(msg));
/** seconds for the cast, until a lure has settled */
const FLIGHT = 1.05;
/** seconds in the air when a hooked fish leaps, and when it comes in */
const LEAP = 0.85, HAUL = 0.8;
/** seconds to reel a hook full of weeds back in */
const REEL = 0.75;
/** seconds at the hole until you know that nothing is coming */
const QUIET = 7.5;
/** Fish that really jump when hooked. */
const JUMPS = new Set('largemouth-bass smallmouth-bass muskellunge northern-pike chain-pickerel peacock-bass common-snook payara goliath-tigerfish coho-salmon sockeye-salmon american-shad bluefish swordfish alligator-gar arapaima'.split(' '));
const leaper = (s: Species): boolean => JUMPS.has(s.id) || s.types.includes('GLIDE') || /leap-strike|breach/.test(s.learn);
/** What to expect of a fish, by where it was hooked. */
const FOUGHT: Record<Fought, string> = {
  top: 'It fights on top, in quick bursts. Let go for each one, then reel right away.',
  mid: 'Hold to reel, let go when it runs.',
  deep: 'It digs for the bottom. Heavy at first, then it comes up easier. It dives once more at the end.',
};

export class WaterScene implements Scene {
  music = 'calm';
  private t = 0;
  private a: Angler = loadAngler();
  private spot: Spot = spotFor(this.a, this.a.spot);
  private place: Place = placeOf(this.a.spot, this.a.place?.[this.a.spot]);
  private rng = new Rng(Math.floor(Math.random() * 2 ** 31));
  phase: Phase = 'idle';
  /** time in this phase, and how long the wait will be */
  private pt = 0;
  private wait = 0;
  /** time since the cast */
  private ct = 0;
  private nibbles: number[] = [];
  private nib = 0;
  private s: Species | null = null;
  private c: Caught | null = null;
  private fight: Fight | null = null;
  /** the lure being worked, and where it is */
  work: Work | null = null;
  private lure: [number, number] = [0, 0];
  /** on the ice: the jig in the hole, how far the drill is, where the hole is on screen, and how many pixels deep the water is */
  jig: Jig | null = null;
  private bore = 0;
  private hx = -1;
  private fall = 100;
  /** the net in the water, the fish it can reach, where the finger was, and the part of the picture it can reach */
  dip: Dip | null = null;
  private shoal: Species[] = [];
  private finger: { x: number; y: number } | null = null;
  reach: Rect = { x: 0, y: 0, w: 1, h: 1 };
  private net = new NetArt();
  private hoop: [number, number] | null = null;
  /** this cast will catch on something; when (seconds, or how far out the lure is); and what it caught on */
  private foul: '' | 'gunk' | 'snag' = '';
  /** a lure on its way through weeds */
  private drag: Drag | null = null;
  private stuck = 0;
  knot: Gunk | Snag | null = null;
  private field: Rect = { x: 0, y: 0, w: 1, h: 1 };
  /** something took the bait on this cast */
  private bit = false;
  private note = '';
  private msg = '';
  private tip = '';
  private page: '' | 'time' | 'gather' = '';
  private click = 0;
  private wasRunning = false;
  /** splashes and bubbles; which way the hooked fish faces (1 towards the rod); time since its last leap */
  private fx = new Spray();
  private face = 1;
  /** how far its nose points up (or down, when it faces away from the rod) */
  private tilt = 0;
  private leap = 9;
  /** where the fish that follows, bites or fights is now: it swims from one place to the next */
  private pos: [number, number] = [0, 0];
  /** what the picture showed a moment ago, to notice what happens */
  /** how lucky this cast is: it decides the length of the fish */
  private luck = 0;
  /** the length of the fish as drawn, in metres */
  private long = 0;
  /** what each fish near the net would be if you caught it */
  private young: Caught[] = [];
  private was = { ct: 0, pops: 0, k: 0, phase: 'idle' as Phase, trail: 0 };
  constructor(msg = '') { came.direct = false; const swap = throughIce(this.a); if (swap) saveAngler(this.a); this.msg = msg || swap || this.sight(); for (const f of here(this.spot.id)) swimming(f.id, lengthPx(f.m * USUAL)); }
  /** Nobody helps: the screen says what happens, not what to do. */
  private get lone(): boolean { return alone(this.a); }
  /** The fish that like it at this place. */
  private get locals(): Species[] { return here(this.spot.id).filter((f) => stays(f, this.place) >= 0.6); }
  private sight(): string { const all = this.locals; return `${this.place.about}. You caught ${all.filter((f) => records[f.id]?.caught).length} of the ${all.length} kinds that like it here.`; }
  /** Walk on to another place at the same water. */
  private visit(p: Place): void {
    this.place = p; this.a.place = { ...this.a.place, [this.spot.id]: p.id }; saveAngler(this.a); this.fx = new Spray(); this.msg = this.sight(); sfx('splash');
    const c = COVER[p.cover], { a } = this; if (this.lone || this.way !== 'rod' || !c.how || hookOf(a) !== 'plain') return;
    this.msg = takes(a.bait, 'weedless') ? `${p.about}. ${c.how === 'gunk' ? 'Weeds wrap round a plain hook' : 'A plain hook gets stuck here'}, a weedless one slips through.` : c.how === 'gunk' ? `${p.about}. Keep your ${TACKLE_BY[a.bait].name} moving, or it sinks into the weeds.` : `${p.about}. Open hooks get stuck here.`;
  }
  /** On the ice with a rod: no casting, but a hole. */
  private get iced(): boolean { return !!this.spot.iced && this.way === 'rod'; }
  /** You drill once at every place, and the hole is yours from then on. */
  private get open(): boolean { return !!this.a.holes?.includes(this.place.id); }
  get menu(): boolean { return this.phase === 'idle'; }
  private get way(): 'rod' | 'net' | 'dive' { return this.a.bait === 'net' || this.a.bait === 'dive' ? this.a.bait : 'rod'; }


  private throw(): void {
    if (this.way === 'net') { this.wade(); return; } if (this.way === 'dive') { this.plunge(); return; }
    if (this.iced) { this.sink(); return; }
    const { a, rng } = this, time = timeAt(a.clock), o = rigged(a), act = TACKLE_BY[a.bait].action, k = risk(a);
    do this.s = cast(a.spot, a.bait, time, rng, o); while (!this.s && !a.team.length && odds(a.spot, a.bait, time, o).fish.length); // the very first fish always bites
    this.drag = act && k.how === 'gunk' && a.team.length ? new Drag(k.p, rng) : null;
    this.foul = a.team.length && !this.drag ? fouls(a, rng) : ''; this.knot = null; this.bit = false;
    if (this.foul === 'snag') this.s = null;
    this.luck = rng.next(); this.c = this.s && landFish(this.s, this.spot, rng, 0, sizeOf(a), this.luck); this.long = this.c?.m ?? 0;
    this.two = null; this.ready();
    this.work = act ? new Work(act, this.s ? rarity(this.s) : 0, rng) : null;
    this.phase = act ? 'work' : 'wait'; this.pt = this.ct = 0; this.nib = 0;
    this.stuck = act ? 0.45 + rng.next() * 0.4 : 1.4 + rng.next();
    this.wait = this.s ? 1.9 + rng.next() * 2.6 : 3.6;
    this.nibbles = this.way === 'rod' && this.s ? Array.from({ length: rng.int(0, 2) }, () => 1.1 + rng.next() * (this.wait - 1.7)) : [];
    const all = this.locals, f = rng.pick(all.filter((x) => !records[x.id]?.caught).concat(rng.pick(all)));
    this.tip = `${f.name}: ${local(f.hook.tip)}`;
    if (this.lone) { const l = all.filter((x) => a.log?.[x.id]?.tip && !records[x.id]?.caught), q = l.length ? rng.pick(l) : null; this.tip = q ? `${a.log![q.id].tip!.who} on ${q.name}: ${local(q.hook.tip)}` : ''; } // only what somebody told you
    this.msg = a.weed ? 'There it goes, weeds and all. Do not expect much.' : act ? (mastered(a, a.bait) ? act.how : `Out goes the ${TACKLE_BY[a.bait].name}. Now make it look alive.`) : this.lone ? 'The float sits still. Watch it.' : WORDS.wait;
    setTimeout(() => sfx('slash'), CAST.back * 1000); setTimeout(() => sfx('splash'), CAST.land * 1000);
  }
  /** Over the side with the tag gun. What happens below has a screen of its own. */
  private plunge(): void {
    this.below = diveIn(this.a); if (!this.below) { this.msg = `Nobody to tag here now. ${advice(this.a)}`; sfx('weak'); return; }
    this.phase = 'plunge'; this.pt = this.ct = 0; this.s = this.c = null; this.knot = null; this.foul = ''; this.msg = this.sub ? 'The hatch is shut. Down you go!' : 'Mask on, and in you go!'; sfx('slash');
  }
  /** the second one, on a rig with many lures, and where its mouth is */
  private two: Caught | null = null;
  private pal: [number, number] = [0, 0];
  private below: Scene | null = null;
  /** Below 200 metres no diver can go. */
  private get sub(): boolean { return this.spot.id === 'deep'; }
  /** Through the ice: first the hole, then the jig goes down. */
  private sink(): void {
    const { a, rng } = this, time = timeAt(a.clock), o = rigged(a), k = risk(a); this.pt = this.ct = 0; this.finger = null;
    if (!this.open) { this.phase = 'drill'; this.bore = 0; this.msg = 'Hold to drill through the ice.'; return; }
    do this.s = cast(a.spot, a.bait, time, rng, o); while (!this.s && !a.team.length && odds(a.spot, a.bait, time, o).fish.length);
    this.drag = k.how === 'gunk' && a.team.length ? new Drag(k.p, rng) : null; this.foul = ''; this.knot = null; this.bit = false; this.work = null; this.nibbles = [];
    this.luck = rng.next(); this.c = this.s && landFish(this.s, this.spot, rng, 0, sizeOf(a), this.luck); this.long = this.c?.m ?? 0; this.ready();
    this.jig = new Jig(rng); this.phase = 'jig'; this.wait = 1.4 + rng.next() * 2.2; this.msg = this.lone ? 'Drag up and down anywhere: the hook follows.' : 'Drag up and down anywhere: the hook follows. Watch the finder.'; sfx('splash');
  }
  /** Turning the drill. */
  private drill(dt: number): void {
    if (pressing()) { this.bore += dt / DRILL; if ((this.click += dt) > 0.08) { this.click = 0; sfx('type'); } }
    if (this.bore < 1) return;
    (this.a.holes ??= []).push(this.place.id); saveAngler(this.a); this.fx.splash(this.hx, 2.2); sfx('splash'); this.sink();
  }
  /** One moment of jigging. */
  private dance(dt: number): void {
    const j = this.jig!, { a, s } = this, at = touch();
    if (at && this.finger) j.pull((at.y - this.finger.y) / this.fall); this.finger = at;
    if (s && !j.fish && j.time > this.wait) { j.meet(s, rarity(s)); this.msg = this.lone ? 'A mark on the finder.' : 'A mark on the finder! Bring the hook just above it and make it dance.'; sfx('bubble'); }
    if (this.drag?.step(dt, j.y > 0.72 ? 1 : 0)) this.weeds(1);
    const was = j.near, r = j.step(dt);
    if (j.near !== was) { if (j.near) { this.msg = this.lone ? 'It is right there, looking at it.' : 'It is right there. Hold it dead still!'; sfx('type'); } else if (this.s) { this.msg = this.lone ? 'It backed off.' : 'You scared it. Gently, make it dance again.'; sfx('weak'); } }
    if (r === 'bite') { this.c = landFish(this.s!, this.spot, this.rng, j.quality * (TACKLE_BY[a.bait].action ? 1 : 0.5), sizeOf(a), this.luck); this.ready(); this.phase = 'bite'; this.pt = 0; this.bit = true; this.msg = this.lone ? 'The rod tip dips!' : 'The rod tip dips! Lift!'; sfx('bite'); }
    else if (r === 'gone') this.lose('It had a good look and swam off. Dance when it is far, dead still when it is near.', 'shrink');
    else if (!this.s && j.time > QUIET) this.lose(odds(a.spot, a.bait, timeAt(a.clock), rigged(a)).bite < 0.4 ? advice(a) : 'Nothing on the finder this time. They come and go, so give it another try.', 'shrink');
  }
  /** Into the water with the net. The fish within reach are there from the start. */
  private wade(): void {
    const { a, rng } = this;
    this.shoal = school(a, rng); this.young = this.shoal.map((s) => landFish(s, this.spot, rng, 0.5, 1, rng.next(), FITS)); this.young.forEach((c) => swimming(c.sp, netPx(c.m), 0, true));
    this.dip = new Dip(this.shoal.map(rarity), rng); this.finger = touch();
    this.phase = 'dip'; this.pt = this.ct = 0; this.s = this.c = null; this.bit = false; this.knot = null; this.foul = '';
    this.msg = 'Drag anywhere to move the net. Get it below a fish, then let go.';
    setTimeout(() => sfx('slash'), CAST.back * 500); setTimeout(() => sfx('splash'), CAST.land * 1000);
  }
  private scoop(dt: number): void {
    const d = this.dip!, q = this.reach, at = touch(), { fx } = this;
    if (this.ct < CAST.land + 0.1) { this.finger = at; return; }
    if (!this.shoal.length) { if (this.ct > 2) this.lose(advice(this.a), 'shrink'); return; }
    if (at && this.finger && d.lift < 0) d.pull((at.x - this.finger.x) / q.w, (at.y - this.finger.y) / q.h);
    this.finger = at;
    if (!at && pressing()) d.creep(dt);
    const was = d.fish.map((f) => f.state), up = d.lift, looked = d.fish.map((f) => d.watches(f)), r = d.step(dt, pressing());
    if (up < 0 && d.lift >= 0) { sfx('slash'); this.msg = 'Up!'; }
    d.fish.forEach((f, i) => {
      const x = q.x + f.x * q.w, y = q.y + f.y * q.h;
      if (f.state === 'flee' && was[i] === 'swim') { sfx('bubble'); for (let j = 0; j < 7; j++) fx.bubble(x + (j - 3) * 2, y, 1 + (j % 2)); }
      if (f.state === 'caught' && was[i] !== 'caught') { sfx('bite'); fx.star(x, y); }
      if (f.state === 'swim' && !looked[i] && d.watches(f) && d.near.f === f) sfx('type');
    });
    if (r === 'got') {
      const { a } = this; this.s = this.shoal[d.got]; this.c = this.young[d.got]; this.long = this.c.m;
      a.clock += CAST_MINUTES; this.note = ''; saveAngler(a); dropTouch(); this.phase = 'land'; this.pt = 0; this.msg = 'Got it!'; sfx('splash');
    } else if (r === 'miss') { sfx('weak'); this.msg = d.tries ? `Only water. ${d.tries === 1 ? 'One more try' : 'Two more tries'}: get right below it first.` : 'Only water.'; }
    else if (r === 'over') this.lose(!d.tries ? 'Three tries, and still an empty net. Wait until it says to let go.' : d.left.length ? 'They have seen enough of you and swim on.' : 'They all darted off. Move slowly, and stop when one looks.');
  }
  /** Have the pictures of the fish drawn before it shows up. */
  private ready(): void { for (const c of [this.c, this.two]) if (c) for (let f = 0; f < 8; f += 1) swimming(c.sp, closePx(c.m), f / 8, true); }
  /** Is there a whole school on the line? */
  private get many(): boolean { return !!TACKLE_BY[this.a.bait].many; }
  private hook(): void {
    const { work, a } = this, h = hookOf(a);
    if (h === 'weedless' && TACKLE_BY[a.bait].soft !== 'guarded' && this.rng.next() < 0.18) { this.lose('You pull, and it comes off. That happens with a weedless hook.'); return; }
    this.phase = 'fight'; this.pt = 0; this.leap = 9; this.face = 1; this.fight = new Fight(Math.min(1, power(this.s!, this.c!) + (this.two ? 0.15 : 0)) * (this.lone && rarity(this.s!) > 2 ? 0.75 : 1), this.rng, work ? Math.max(0.45, work.out) : this.jig ? 0.4 + this.jig.y * 0.6 : 1, { teeth: !!this.s!.hook.teeth && !wired(a) && a.team.length > 0, circle: h === 'circle', on: this.spot.iced ? 'mid' : foughtOn(a.bait) }); this.work = this.jig = null;
    this.msg = this.two ? `Two at once! ${this.lone ? '' : 'They pull twice as hard, so go easy.'}`.trim() : this.lone ? WORDS.bite : `${WORDS.bite} ${FOUGHT[this.fight.on]}`; sfx('splash');
  }
  /** Weeds got on the hook. The cast goes on, but a fish that sees them mostly turns away. */
  private weeds(more: number): void {
    const { a } = this, was = a.weed ?? 0, n = Math.min(WEEDS - was, more);
    if (!n) return;
    const off = !!this.s && this.rng.next() > weedy(n);
    a.weed = was + n; saveAngler(a); this.work?.weeds(off);
    if (off) { this.s = this.c = null; this.nibbles = []; if (this.jig) this.jig.fish = 0; }
    if (!this.work) this.wait = Math.max(this.wait, this.pt + 5);
    this.msg = 'Weeds on the hook! Hardly any fish will bite now. Reel in and clean it.'; sfx('weak');
  }
  /** Straight back in, without fishing. */
  private reelIn(): void { this.phase = 'reel'; this.pt = 0; this.s = null; this.msg = 'Reeling in...'; dropTouch(); }
  /** The line is in, and there are weeds on it: a look from close by. */
  private comb(note = ''): void { this.phase = 'foul'; this.foul = 'gunk'; this.pt = 0; this.knot = new Gunk(this.rng, this.a.weed!); this.msg = `${note} Tap the weeds to pick them off.`.trim(); dropTouch(); }
  /** The hook is stuck fast. */
  private snare(): void {
    this.phase = 'foul'; this.pt = 0; this.knot = new Snag(this.rng);
    this.msg = this.place.cover === 'wood' ? 'Stuck in the wood! Pull it loose, but not too hard.' : 'Stuck between the rocks! Pull it loose, but not too hard.'; sfx('weak'); dropTouch();
  }
  private untangle(tap: boolean): void {
    const q = this.knot!, { a } = this, plain = hookOf(a) !== 'weedless', better = plain && takes(a.bait, 'weedless') ? ' A weedless hook would slip through.' : plain ? (q instanceof Gunk ? ' Kept moving, it swims over most of them.' : ' Bait and soft lures can go weedless.') : '';
    if (q instanceof Gunk) {
      if (tap && !q.clean) { const p = pressAt(), f = this.field, s = q.strands.find((x) => x.left)!; if (p ? q.tap(((p.x - f.x) / f.w) * 2 - 1, ((p.y - f.y) / f.h) * 2 - 1) : q.tap(s.x, s.y)) { sfx('slash'); a.weed = q.on; saveAngler(a); } }
      if (q.clean && q.strands.every((s) => s.gone > 0.4)) this.done(`All clean again.${better}`, 'heal');
    } else if (tap) {
      const was = q.right, e = q.tap(); sfx(q.right > was ? 'tick' : 'weak');
      if (e === 'free') this.lose(`It came loose!${better}`, 'heal'); else if (e === 'broke') this.lose(`The line broke. ${this.broke()}`.trim(), 'weak');
    }
  }
  /** One moment of working a lure. */
  private play(dt: number, tap: boolean): void {
    const w = this.work!, { a } = this, act = w.act, on = pressing();
    if (this.ct < FLIGHT) return;
    if (this.foul === 'snag' && w.out < this.stuck) { this.snare(); return; }
    if (this.drag?.step(dt, w.low)) this.weeds(a.weed ? 1 : this.rng.int(1, 2));
    const e = w.step(dt, on, tap);
    if (tap && act.style === 'pop') sfx(act.deep ? 'bubble' : 'splash');
    if (on && act.style !== 'pop' && act.style !== 'drift' && (this.click += dt) > 0.11) { this.click = 0; sfx('type'); }
    if (this.foul !== 'snag' && w.look()) {
      this.s = cast(a.spot, a.bait, timeAt(a.clock), this.rng, rigged(a));
      if (this.s) { w.fish = rarity(this.s); this.ready(); }
    }
    if (e === 'bite') { this.c = landFish(this.s!, this.spot, this.rng, w.quality, sizeOf(a), this.luck); this.two = this.many && this.rng.next() < twice(this.s!, a.bait, w.quality) ? landFish(this.s!, this.spot, this.rng, w.quality, sizeOf(a)) : null; this.ready(); this.phase = 'bite'; this.pt = 0; this.msg = this.two ? 'Two of them hit it at once!' : this.lone ? (act.hold ? 'It blew up on it!' : act.style === 'steady' ? 'Something hit it!' : 'The line jumps!') : act.hold ? 'It blew up on it! Wait until it has it...' : act.style === 'steady' ? 'It hit! Keep reeling!' : WORDS.bite; sfx(act.hold ? 'splash' : 'bite'); }
    else if (e === 'in') { const near = this.s ? `Something followed the ${TACKLE_BY[a.bait].name}, then turned away.` : ''; this.lose(this.s ? `${near} ${w.advice}`.trim() : advice(a), 'shrink'); }
  }
  /** Back to where you can cast again. The finger may still be down, on the spot where the cast button comes back. */
  private done(msg: string, snd = 'down'): void { dropTouch(); this.knot = null; this.s = this.two = null; this.work = this.jig = null; this.dip = null; this.fight = null; this.phase = 'idle'; this.msg = msg; sfx(snd); }
  /** The cast is over. With weeds on the hook they come first. */
  private lose(msg: string, snd = 'down'): void {
    const { a } = this, gone = this.bit && (this.fight || TACKLE_BY[a.bait].kind === 'BAIT') ? eaten(a) : ''; // a lure is only torn by a fish that was on it
    this.bit = false; a.clock += CAST_MINUTES; saveAngler(a); this.done(`${msg} ${gone}`.trim(), snd);
    if (this.way === 'rod' && a.weed) this.comb(gone);
  }
  /** The line broke. A lure went with it, so there is nothing left for the fish to use up. */
  private broke(): string { if (TACKLE_BY[this.a.bait].kind === 'LURE') this.bit = false; return lost(this.a); }
  private step(dt: number, water: Rect, reel: Rect): void {
    this.pt += dt; this.ct += dt; this.nib = Math.max(0, this.nib - dt);
    const w = WORDS, back = !!this.a.weed && this.ct > FLIGHT && (this.phase === 'wait' || this.phase === 'work' || this.phase === 'jig') && pressed(reel), tap = pressed(water), circle = this.way === 'rod' && hookOf(this.a) === 'circle';
    if (back) this.reelIn();
    else if (this.phase === 'plunge') { if (this.pt > 1.15 && this.pt - dt <= 1.15) { dropTouch(); go(this.below!); } }
    else if (this.phase === 'dip') this.scoop(dt);
    else if (this.phase === 'reel') { if ((this.click += dt) > 0.06) { this.click = 0; sfx('type'); } if (this.pt > REEL) this.lose('', 'splash'); }
    else if (this.phase === 'work') this.play(dt, tap);
    else if (this.phase === 'drill') this.drill(dt);
    else if (this.phase === 'jig') { if (back) this.reelIn(); else this.dance(dt); }
    else if (this.phase === 'foul') { this.knot!.step(dt); this.untangle(tap); }
    else if (this.phase === 'wait') {
      if (this.nibbles.some((n) => n > this.pt - dt && n <= this.pt)) { this.nib = 0.4; sfx('bubble'); }
      if (this.foul && this.pt > this.stuck) { if (this.foul === 'snag') { this.snare(); return; } this.foul = ''; this.weeds(this.rng.int(2, 3)); }
      if (tap && this.nib > 0 && !circle) { this.lose(w.early); return; }
      if (this.pt > this.wait && (!this.c || swimming(this.c.sp, closePx(this.c.m), 0, true) || this.pt > this.wait + 4)) {
        if (!this.s) { this.lose(advice(this.a), 'shrink'); return; }
        this.phase = 'bite'; this.pt = 0; this.bit = true; this.msg = this.lone ? 'The float went under!' : circle ? 'It is hooking itself. No strike, just reel!' : w.bite; sfx('bite');
      }
    } else if (this.phase === 'bite') {
      const act = this.work?.act, early = act?.hold ?? 0, q = touch(), flick = !!this.jig && !!q && !!this.finger && q.y < this.finger.y - 6; if (!q || !this.finger) this.finger = q;
      if (tap && this.pt < early) { this.phase = 'work'; this.pt = 0; this.work!.miss(); this.msg = 'Too soon! You pulled it away. Keep going, it may come back.'; sfx('weak'); }
      else if (tap || flick || ((circle || act?.style === 'steady') && pressing() && this.pt > 0.3)) this.hook(); // on a straight retrieve the fish hooks itself
      else if (this.pt > 1.5 + (this.lone ? CALM : 0) + early + (circle ? 2 : 0) - rarity(this.s!) * 0.12) this.lose(w.late);
    } else if (this.phase === 'fight') {
      const f = this.fight!, on = pressing(), r = f.step(dt, on);
      if (on && (this.click += dt) > 0.07) { this.click = 0; sfx('type'); }
      if (f.running !== this.wasRunning) { this.wasRunning = f.running; if (f.running) { sfx('splash'); if (!this.spot.iced && leaper(this.s!) && (f.on === 'top' ? Math.random() < 0.85 : f.line < (f.on === 'deep' ? 0.5 : 0.92) && Math.random() < 0.6)) this.leap = 0; } }
      if (r === 'in') { this.a.clock += CAST_MINUTES; this.a.weed = 0; this.note = this.bit ? eaten(this.a) : ''; saveAngler(this.a); dropTouch(); this.fight = null; this.phase = 'land'; this.pt = 0; this.msg = this.two ? 'Here they come!' : 'Here it comes!'; sfx('splash'); }
      else if (r === 'cut') this.lose(`Bitten through! ${this.lone && !records[this.s!.id]?.caught ? 'Whatever that was, its' : this.s!.name} teeth cut line. A wire leader stops that. ${this.broke()}`.trim(), 'weak');
      else if (r !== 'on') this.lose(r === 'snap' ? `${w.snap} ${this.broke()}`.trim() : w.slack, r === 'snap' ? 'weak' : 'down');
    } else if (this.phase === 'land' && this.pt > HAUL && this.pt - dt <= HAUL) { sfx('level'); go(new CatchScene(this.a, this.c!, undefined, this.note, this.two)); }
  }

  frame(dt: number): void {
    this.t += dt;
    const v = view, land = v.land, { a, spot } = this, time = timeAt(a.clock), w = WORDS, over = this.page !== '';
    const side = land ? Math.round(Math.max(150, Math.min(200, v.w * 0.38)) + v.right) : 0, spare = land ? 0 : Math.max(0, v.h - v.top - v.bottom - 390), grow = Math.min(30, Math.round(spare * 0.3));
    const msgH = 47, ctl = land ? 0 : 50 + grow, tabs = 28, chip = 20, W = v.w - side, H = v.h - msgH - (land ? Math.min(v.bottom, 6) : ctl + tabs + chip + 2 + Math.max(v.bottom, 4)), top = v.top + 22, left = land ? v.left : 0;
    const pr: Rect = land ? { x: W + 3, y: top + 4, w: side - v.right - 6, h: chip } : { x: 4, y: H + msgH, w: v.w - 8, h: chip };
    this.step(dt, { x: 0, y: top, w: v.w, h: v.h - top }, pr);
    if (over) mute(true);
    this.draw(W, H, top, left, dt);
    g.fillStyle = '#28405c'; g.fillRect(0, H, v.w, v.h - H); if (side) g.fillRect(W, 0, side, v.h);

    // the message box doubles as a place to learn while you wait
    const mr: Rect = { x: left + 4, y: H + 2, w: W - left - 8, h: msgH - 4 }, tip = this.phase === 'wait' && this.pt > 0.5 && !a.weed && !!this.tip, { lone } = this;
    panel(mr, TIME_INFO[time].col);
    if (tip) tiny(this.msg.toUpperCase(), mr.x + 8, mr.y + 6, '#2c6c98');
    const lines = tip ? wrap(this.tip, mr.w - 14, TINY) : wrap(this.msg, mr.w - 16);
    const wk = this.phase === 'work' ? this.work : null, jg = this.phase === 'jig' ? this.jig : null, cast0 = this.iced ? (this.open ? 'Drop the line' : 'Drill a hole') : w.cast;
    if (jg && jg.time > 1 && !lone) { const n = jg.interest; tiny(!jg.fish ? 'THE FINDER IS EMPTY SO FAR' : jg.near ? 'IT IS NOSE TO NOSE WITH IT!' : n < 0.1 ? 'A MARK! WHAT WILL IT DO?' : n < 0.55 ? 'IT SWIMS OVER TO LOOK...' : 'IT IS COMING CLOSER!', mr.x + 8, mr.y + mr.h - 10, n < 0.45 ? DIM : '#c05028'); }
    if (wk && this.ct > FLIGHT && !lone) { const n = wk.interest; tiny(!wk.fish || n < 0.05 ? (a.weed ? 'FISH TURN AWAY FROM THE WEEDS' : 'NOTHING BEHIND IT YET') : n < 0.45 ? 'SOMETHING IS FOLLOWING IT...' : n < 0.8 ? 'IT IS GETTING CLOSER!' : 'IT IS RIGHT BEHIND IT!', mr.x + 8, mr.y + mr.h - 10, n < 0.45 ? DIM : '#c05028'); }
    if (tip) lines.slice(0, 4).forEach((q, i) => tiny(q, mr.x + 8, mr.y + 14 + i * 7, INK)); else lines.slice(0, (wk || jg) && !lone ? 2 : 3).forEach((q, i) => label(q, mr.x + 8, mr.y + 7 + i * 11, INK));

    // controls
    const idle = this.phase === 'idle', weed = this.way === 'rod' ? a.weed ?? 0 : 0, fewer = `${Math.round((1 - weedy(weed)) * 100)}% FEWER BITES`;
    if (weed && this.ct > FLIGHT && (this.phase === 'wait' || this.phase === 'work' || this.phase === 'jig')) { if (button('reelin', pr, 'WEEDS ON THE HOOK! REEL IN', { tiny: true, col: '#3c8858' })) this.reelIn(); } else this.places(pr, idle);
    const cr: Rect = { x: pr.x, y: pr.y + chip + 2, w: pr.w, h: land ? v.h - top - 8 - Math.min(v.bottom, 8) - chip - 2 : ctl };
    const bw = land ? cr.w : Math.round(cr.w * 0.4), bh = land ? 34 : cr.h, cx = land ? cr.x : cr.x + bw + 4, cy = land ? cr.y + 38 : cr.y, cw = land ? cr.w : cr.w - bw - 4, ch = land ? cr.h - 38 - 2 * 25 : cr.h;
    const tk = TACKLE_BY[a.bait], tb: Rect = { x: cr.x, y: cr.y, w: bw, h: bh };
    if (button('tackle', tb, '', { col: '#48688c', off: !idle })) go(new TackleScene());
    const tall = bh > 44, have = count(a, a.bait), hk = this.way === 'rod' ? hookOf(a) : 'plain', up = (l: string[]) => l.filter(Boolean).join(', ').toUpperCase(), much = up([tk.action ? SIZES[sizeOf(a)].name : '', have < 1e6 ? `${have} left` : '']), rig = up([hk === 'plain' || tk.soft === 'guarded' ? '' : hk, wired(a) ? 'wire' : '']), more = [much, rig].filter(Boolean).join(', ') || 'TAP TO CHANGE';
    if (tall) { tackleIcon(a.bait, tb.x + bw / 2 - 6, tb.y + 7, sizeOf(a)); wrap(tk.name, bw - 8).slice(0, 2).forEach((q, i) => label(q, tb.x + bw / 2, tb.y + 24 + i * 9, '#ffffff', { align: 'center' })); if (bh > 58) (much && rig ? [much, rig] : [more]).reverse().forEach((q, i) => tiny(q, tb.x + bw / 2, tb.y + bh - 11 - i * 8, 'rgba(255,255,255,0.7)', { align: 'center' })); }
    else { tackleIcon(a.bait, tb.x + 7, tb.y + bh / 2 - 7, sizeOf(a)); label(tk.name, tb.x + 26, tb.y + bh / 2 - 8, '#ffffff'); tiny(more, tb.x + 26, tb.y + bh / 2 + 4, 'rgba(255,255,255,0.7)'); }
    const cb: Rect = { x: cx, y: cy, w: cw, h: ch };
    if (idle && weed) { // cast anyway, or clean it first
      const lw = Math.round(cb.w * 0.58);
      if (button('cast', { ...cb, w: lw }, cast0, { col: '#a8785c', sub: fewer })) this.throw();
      if (button('clean', { ...cb, x: cb.x + lw + 3, w: cb.w - lw - 3 }, 'Clean', { col: '#3c8858', sub: 'WEEDS ON IT' })) this.comb();
    } else if (idle) { if (button('cast', cb, this.way === 'net' ? 'Dip the net' : this.way === 'dive' ? 'Dive in' : cast0, { col: '#d8703c' })) this.throw(); }
    else if (this.knot instanceof Gunk) { if (button('leave', cb, 'Leave them on', { col: '#687890', sub: fewer }) && this.pt > 0.4) this.done('You leave the weeds on. Fish will not like it.'); }
    else {
      const f = this.fight, warn = !!f && (f.running || f.tension > 0.78), cue = this.ct < FLIGHT ? null : wk?.cue, holdOn = this.phase === 'bite' && this.pt < (this.work?.act.hold ?? 0);
      const dip = this.phase === 'dip' && this.shoal.length && this.ct > CAST.land ? this.dip!.cue : null;
      /** the same words all the time, whatever is going on */
      const bare = lone ? (wk ? HANDS[wk.act.style] : jg ? 'DRAG UP AND DOWN' : this.phase === 'dip' && this.ct > CAST.land ? 'DRAG, LET GO TO SCOOP' : this.phase === 'bite' ? (this.work ? HANDS[this.work.act.style] : this.jig ? 'LIFT' : 'STRIKE') : this.phase === 'wait' && this.ct > FLIGHT ? 'STRIKE' : f ? 'HOLD TO REEL' : '') : '';
      const [txt, col] = bare ? [bare, '#48a068'] : this.phase === 'drill' ? ['HOLD TO DRILL', '#d8703c'] : jg ? (jg.fish ? [jg.cue.text, jg.near ? '#c83838' : jg.cue.do === 'dance' ? '#48a068' : '#4870a0'] : ['DRAG UP AND DOWN', '#48a068']) : this.phase === 'bite' && this.jig ? ['LIFT!', '#d8703c'] : dip ? [dip.text, dip.do === 'lift' ? (Math.floor(this.t * 8) % 2 ? '#e8883c' : '#d8703c') : dip.do === 'rest' ? '#c83838' : '#48a068'] : ['wait', 'land', 'reel', 'dip', 'plunge'].includes(this.phase) || (wk && !cue) || holdOn ? [holdOn ? 'WAIT FOR IT...' : '...', '#50647c'] : this.phase === 'foul' ? ['PULL!', '#d8703c'] : cue ? [cue.text, cue.do === 'rest' ? '#4870a0' : '#48a068'] : this.phase === 'bite' && (this.work?.act.style === 'steady' || (hk === 'circle' && this.way === 'rod')) ? [this.work ? 'KEEP REELING!' : 'JUST REEL!', '#e03c30'] : this.phase === 'bite' ? [w.tap, '#e03c30'] : [!warn ? w.hold : this.way !== 'rod' ? w.stop : !f?.running ? 'TOO TIGHT! LET GO!' : this.leap < LEAP ? 'IT JUMPS! LET GO!' : f.on === 'deep' ? 'IT DIVES! LET GO!' : w.stop, warn ? '#c83838' : '#48a068'];
      if (!['wait', 'land', 'reel', 'dip', 'plunge'].includes(this.phase)) hot('act', cb);
      box(cb, col, this.phase === 'bite' && !lone && !holdOn && Math.floor(this.t * 12) % 2 ? '#ffffff' : INK, { hi: 'rgba(255,255,255,0.35)', lo: (f || wk || dip || jg || this.phase === 'drill') && pressing() ? undefined : 'rgba(0,0,0,0.25)' });
      label(txt, cb.x + cb.w / 2, cb.y + cb.h / 2 - 4 + ((f || wk) && pressing() ? 1 : 0), '#ffffff', { align: 'center', shadow: 'rgba(20,24,48,0.5)' });
    }
    const all = here(spot.id), find = toGather(a), wait = waiting(a, spot.id), open = !!find && !find.done, row: [string, string, string, () => void][] = [
      ['here', `${lone ? 'LOG' : 'FISH'} ${all.filter((f) => records[f.id]?.caught).length}/${all.length}`, lone ? '#a87030' : '#8868b0', () => go(new FishHereScene(spot))],
      ['mine', `TEAM ${a.team.length}`, '#48a068', () => go(new MyFishScene(() => go(new WaterScene()), '', 'team'))],
      ['rival', wait ? `BATTLE ${wait}` : 'BATTLE', !wins(a, spot.id) || wait ? '#c8443c' : '#7890a4', () => go(new FoesScene(spot))],
      ['gather', 'GATHER', open ? '#d09028' : '#7890a4', () => { if (!open) this.msg = this.search(); else if (find.ids.length > 1) this.page = 'gather'; else go(new GatherScene(find.ids[0])); }],
      ['time', 'REST', '#5878c0', () => { this.page = 'time'; }],
    ];
    const n = land ? 3 : 5, ry = land ? cr.y + cr.h - 47 : cr.y + cr.h + 3;
    row.forEach(([id, name, col, f], i) => { const m = i >= n ? row.length - n : n, rw = (cr.w - (m - 1) * 3) / m; if (button(id, { x: Math.round(cr.x + (i % n) * (rw + 3)), y: ry + Math.floor(i / n) * 25, w: Math.floor(rw), h: 22 }, name, { tiny: true, col: idle ? col : '#58687c', off: !idle })) f(); });

    const back = header(spot.name, '#2c6c98');
    const clock = `${TIME_INFO[time].name.toUpperCase()} ${clockText(a.clock)}`, kw = width(clock, TINY) + 10;
    box({ x: v.w - v.right - kw - 4, y: v.top + 4, w: kw, h: 14 }, TIME_INFO[time].col, INK); tiny(clock, v.w - v.right - kw + 1, v.top + 9, '#ffffff');
    if (over) { mute(false); this.popup(); } else if (back) { if (idle) go(came.walking && AREA[spot.id] ? new WorldScene(spot.id) : new SpotsScene()); else if (this.knot instanceof Gunk) this.done('You leave the weeds on. Fish will not like it.'); else if (this.phase === 'drill') this.done('You put the drill down.'); else if (this.phase !== 'land' && this.phase !== 'reel' && this.phase !== 'plunge') this.lose(this.way === 'net' ? 'You lift the net out and let the water calm down.' : 'You reeled in and tried again later.', 'shrink'); }
  }

  /** One button for every place at this water, with a stripe in the colour of what grows or lies there. */
  private places(r: Rect, idle: boolean): void {
    const all = PLACES[this.spot.id], w = Math.floor((r.w - (all.length - 1) * 3) / all.length);
    all.forEach((p, i) => {
      const q: Rect = { x: r.x + i * (w + 3), y: r.y, w, h: r.h }, on = p === this.place, c = COVER[p.cover], lines = wrap(p.name.toUpperCase(), w - 4, TINY);
      if (button(`place-${p.id}`, q, '', { col: on ? '#f4f4ea' : '#48688c', off: !idle || on }) && !on) this.visit(p);
      g.fillStyle = c.col; g.fillRect(q.x + 1, q.y + q.h - 4, q.w - 2, 3);
      lines.slice(0, 2).forEach((s, j) => tiny(s, q.x + w / 2, q.y + (lines.length > 1 ? 2 : 6) + j * 7, on ? INK : idle ? '#ffffff' : 'rgba(255,255,255,0.6)', { align: 'center' }));
    });
  }
  /** Why there is nothing to gather now, and when there will be. */
  private search(): string {
    const now = timeAt(this.a.clock), g1 = GATHER[this.spot.id] ?? {}, next = TIMES.map((_, i) => TIMES[(TIMES.indexOf(now) + 1 + i) % 4]).find((t) => g1[t]);
    return `${toGather(this.a) ? 'You picked this place clean.' : 'No bait to gather here now.'} ${next ? `Come back at ${next}: ${g1[next]!.split(' ').map((x) => TACKLE_BY[x].name).join(' or ')}.` : ''}`.trim();
  }

  /** Where the lure is: it comes back as you work it, and moves the way its kind does. */
  private swim(w: Work, x0: number, x1: number, surf: number, deep: number): [number, number] {
    const { t, lure } = this, { style, deep: d } = w.act, bed = surf + deep * 0.74, live = this.phase === 'work' && this.ct > FLIGHT, sink = Math.min(1, Math.max(0, (this.ct - CAST.land) / 0.45));
    let x = x0 + (x1 - x0) * w.out, y = surf + (bed - surf) * d;
    if (style === 'steady') y += (0.5 - w.k) * (bed - surf) * (d > 0.55 ? -0.35 : 0.3) * (d < 0.1 ? 0.3 : 1) + Math.sin(t * (6 + w.k * 14)) * 1.2;
    if (style === 'pop') { const s = w.pops ? w.k * 2.2 : 0; x += Math.max(0, 0.14 - s) * 40; y += d ? (w.pops % 2 ? -1 : 1) * Math.max(0, 0.3 - s) * 22 + Math.min(10, s * (d < 0.32 ? 6 : 2)) : 0; }
    if (style === 'hop') y = bed - w.k * (bed - surf) * 0.62;
    if (style === 'flutter') { y = surf + 5 + (1 - w.k) * (bed - surf - 5); if (live && !pressing()) x += Math.sin(t * 7) * 3; }
    if (style === 'drift') y = surf - 1;
    y = surf + (y - surf) * sink;
    const ease = live ? 0.35 : 1; // glide towards the new place, so a pop is a dart and not a jump
    lure[0] += (x - lure[0]) * ease; lure[1] += (y - lure[1]) * ease;
    return [lure[0], lure[1]];
  }
  private bend(w: Work): number { return w.act.style === 'pop' ? (w.pops && w.k < 0.08 ? 0.34 : 0.04) : w.act.style === 'drift' ? w.k * 0.12 : pressing() && this.ct > FLIGHT ? 0.2 : 0.05; }
  /** Where the hoop of the net is: at rest beside the angler, swung out, following the finger, or on its way back with a fish. */
  private dipping(hand: [number, number], surf: number, deep: number, W: number, dt: number): [number, number] {
    const { dip: d, ct, t } = this, q = (this.reach = { x: hand[0] + 34, y: surf + 9, w: Math.min(W - 26 - hand[0] - 34, 116), h: Math.min(deep * 0.66, 88) }), rest: [number, number] = [hand[0] + 31, hand[1] - 1 + Math.sin(t * 2.2) * 0.8];
    const at = (x: number, y: number): [number, number] => [q.x + x * q.w, q.y + y * q.h + Math.min(0, y) * 95];
    if (!this.hoop) this.hoop = rest;
    if (d && this.phase === 'dip') {
      const to = at(d.x, d.y), k = Math.min(1, ct / CAST.land), up = Math.sin(Math.min(1, k / 0.55) * 1.57) * 20, fall = Math.max(0, (k - 0.45) / 0.55) ** 2;
      if (k < 1) return (this.hoop = [rest[0] + (to[0] - rest[0]) * k * k, rest[1] - up * (1 - fall) + (to[1] - rest[1]) * fall]);
      return (this.hoop = to);
    }
    const land = this.phase === 'land', to: [number, number] = land ? [hand[0] + 27, hand[1] - 15] : rest, ease = Math.min(1, dt * (land ? 5 : 4));
    this.hoop = [this.hoop[0] + (to[0] - this.hoop[0]) * ease, this.hoop[1] + (to[1] - this.hoop[1]) * ease - (land ? Math.max(0, 0.3 - this.pt) * 60 * dt * 4 : 0)];
    return this.hoop;
  }
  /** Something flying from the rod to the water. */
  private flying(p: Painted, tip: [number, number], x1: number, put: (x: number, y: number) => void): boolean {
    if (this.ct >= CAST.land) return false;
    if (this.ct < CAST.fly) { const x = tip[0] - 1, y = tip[1] + 9; line(tip, [x, y], 0, p.surf); put(x, y); return true; }
    const k = (this.ct - CAST.fly) / (CAST.land - CAST.fly), x = tip[0] + (x1 - tip[0]) * k, y = tip[1] + (p.surf - tip[1]) * k * k - Math.sin(k * 3.1416) * 17;
    line(tip, [x, y], 6 * k, p.surf);
    for (let i = 1; i < 4; i++) { const q = Math.max(0, k - i * 0.05); g.globalAlpha = 0.5 - i * 0.12; g.fillStyle = '#ffffff'; g.fillRect(Math.round(tip[0] + (x1 - tip[0]) * q), Math.round(tip[1] + (p.surf - tip[1]) * q * q - Math.sin(q * 3.1416) * 17), 2, 1); } g.globalAlpha = 1;
    put(x, y);
    return true;
  }
  /** The line, the lure on the end of it, and rings where it breaks the surface. */
  private retrieve(p: Painted, w: Work, tip: [number, number], at: [number, number]): void {
    const { t, a, fx, was } = this, { style, deep } = w.act, { surf } = p;
    if (this.flying(p, tip, at[0], (x, y) => tackleIcon(a.bait, x - 6, y - 6, sizeOf(a)))) return;
    const y = deep < 0.1 ? at[1] + waveAt(p, at[0], t) : at[1], reel = pressing() && style !== 'pop', wag = style === 'steady' && this.phase === 'work' ? Math.sin(t * (6 + w.k * 14)) * 0.16 : style === 'pop' && w.pops && w.k < 0.1 ? 0.5 : style === 'hop' ? -w.k * 0.7 : style === 'flutter' && this.phase === 'work' ? (reel ? -0.4 : Math.sin(t * 7 + 0.9) * 0.75) : 0;
    line(tip, [at[0] - 5, y], style === 'drift' ? 4 + w.k * 22 : reel ? 1 : 7, surf, style === 'drift' && w.k > w.act.hi ? '#ffb060' : '#ffffff');
    if (deep >= 0.1 && this.ct > FLIGHT) { const k = Math.max(0, Math.min(1, (surf - tip[1]) / Math.max(1, y - tip[1]))), x = tip[0] + (at[0] - 5 - tip[0]) * k; g.fillStyle = '#ffffff'; ring(x, surf, 2 + ((t * 5) % 3), reel ? 0.8 : 0.4); }
    g.save(); g.translate(Math.round(at[0]), Math.round(y)); g.scale(-1, 1); if (w.act.stand && this.phase !== 'bite' && !w.k) g.rotate(Math.sin(t * 2.3) * 0.16); else if (wag && !this.many) g.rotate(-wag); if (!this.many) tackleIcon(a.bait, -6, -6, sizeOf(a)); g.restore(); // nose to the rod
    if (this.many) school5(at[0] - 5, y, t, { size: sizeOf(a), limp: reel ? 0 : 1 - Math.min(1, w.k * 2) });
    if (a.weed) weedsOn(at[0] + 1, y + 1, a.weed, t);
    if (this.phase !== 'work' || this.ct < FLIGHT) return;
    if (style === 'pop' && w.pops && (w.pops !== was.pops || w.k < was.k - 0.05)) { if (deep < 0.1) fx.splash(at[0] - 5, 1.1); else for (let i = 0; i < 4; i++) fx.bubble(at[0] + i * 2, y); }
    if (style === 'hop' && w.k < 0.05 && was.k >= 0.05) fx.puff(at[0], p.bed - 1, '#e8dcb8', 8);
    if (style === 'flutter' && !reel && Math.cos(t * 7) > 0.72) { const x = Math.round(at[0]) + 1, q = Math.round(y) - 3; g.fillStyle = '#ffffff'; g.fillRect(x - 2, q, 5, 1); g.fillRect(x, q - 2, 1, 5); } // it flashes as it turns over
    if (style === 'flutter' && reel && (was.trail -= 0.4) < 0) { was.trail = 5; fx.bubble(at[0] + 6, y, 1); }
    if (style === 'steady' && reel && (was.trail -= w.k) < 0) { was.trail = 5; if (deep < 0.1) fx.splash(at[0] + 3, 0.4); else fx.bubble(at[0] + 6, y, 1); }
    if (deep < 0.1 && style !== 'pop' && Math.floor(t * 1.6) !== Math.floor((t - 0.02) * 1.6)) fx.ring(at[0], 6);
  }

  /** The water, whatever swims in it, and the line. */
  private draw(W: number, H: number, top: number, left: number, dt: number): void {
    const { t, a, way, fx, was, phase } = this, time = timeAt(a.clock), all = this.locals, f = this.fight, s = this.s, work = this.work, on = phase !== 'idle' && phase !== 'drill' && !(this.knot instanceof Gunk), iced = this.iced, jig = this.jig;
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); holes.length = 0;
    if (iced) { this.hx = Math.round(left + 64 + (W - left - 102) * 0.25); if (this.open) holes.push([this.hx, 11]); } else if (this.spot.iced) { const x = left + 66, w = Math.min(W - 26 - x, 116); holes.push(way === 'net' ? [x + w / 2, w + 26] : [left + 60, 40]); } // a trench for the net
    const p = shoreBack(this.place.look, time, W, H, top, t, left, f?.running ? 1 : phase === 'bite' || this.knot ? 0.6 : 0), { surf } = p, deep = H - surf, sit = seat(p).hand, off = iced ? Math.round(this.hx - sit[0] - 19) : 0, hand: [number, number] = [sit[0] + off, sit[1]], under = surf + 24, low = p.bed - 5, seen = !!s && !!records[s.id]?.caught;
    if (iced) this.fall = low - under;
    fx.surf = surf; fx.step(dt); if (phase !== was.phase) was.trail = 0; else if (this.nib > 0) was.trail = Math.min(was.trail, 0.2);
    this.long += ((this.c?.m ?? 0) - this.long) * Math.min(1, dt * 4); // a lure worked well draws a longer one: let it grow, not jump
    const near = closePx(this.long), half = near / 2, hi = surf + 9 + near * 0.17, lo = Math.max(hi + 8, p.bed - 3 - near * 0.17), /** how far down a fish of this size can be */ within = (y: number): number => Math.max(hi, Math.min(lo, y)), /** and under the ice */ below = (y: number): number => Math.max(under + near * 0.17, Math.min(lo, y)), heft = !s ? 1 : Math.max(1, Math.min(4, 1.5 + Math.log10(s.kg + 0.1) * 0.9));
    /** Everything that swims here is drawn by its length: `px` comes from its metres. */
    const swim = (id: string, px: number, x: number, y: number, face: number, haze: number, al: number, ph: number, turn = 0, by = true): void => {
      const c = swimming(id, px, ph, by);
      if (c) swimmer(c, x, y, { face, haze, al, col: p.edge[3], t: ph, turn, wriggle: px < SWIMS ? 0.5 + px / 26 : 0 });
    };
    clipped({ x: 0, y: surf + 2, w: W, h: deep - 2 }, () => {
      for (let i = 0; i < 4; i++) { // locals passing by: the kinds you have caught show their colours
        const q = all[(i * 5 + Math.floor((t * 0.03 + i * 0.27) % 97)) % all.length], k = (t * (0.028 + i * 0.006) + i * 0.27) % 1, right = i % 2 === 0, known = !!records[q.id]?.caught;
        const long = lengthPx(q.m * USUAL), e = long / 2 + 14; swim(q.id, long, right ? k * (W + e * 2) - e : W + e - k * (W + e * 2), surf + deep * (0.24 + i * 0.14) + Math.sin(t + i * 2) * 3, right ? -1 : 1, known ? 0.35 : 1, known ? 0.8 : 0.34, t + i, 0, false);
      }
    });
    const pull = f ? 0.25 + f.tension * 0.75 : this.knot ? (this.knot instanceof Snag ? 0.35 + this.knot.k * 0.5 : 0.4) : phase === 'bite' ? 0.35 : work ? this.bend(work) : jig ? Math.max(0.05, Math.min(0.5, 0.16 + jig.v * 0.2)) : phase === 'land' ? 0.5 : 0, sink = Math.min(1, Math.max(0, (this.ct - CAST.land) / 0.7));
    const x0 = iced ? this.hx : hand[0] + 52, reach = way === 'rod' ? rodOf(a) - 1 : 2, x1 = W - 74 + reach * 5, home: [number, number] = iced && phase !== 'reel' ? [this.hx, under + (low - under) * (jig?.y ?? 0.4)] : work ? this.swim(work, x0, x1, surf, deep) : [Math.min(W - 40, Math.max(hand[0] + 58 + reach * 3, W * (0.52 + reach * 0.032))), surf + deep * 0.5]; // a better rod casts farther
    if (phase === 'reel') { const k = Math.min(1, this.pt / REEL); home[0] += (hand[0] + 34 - home[0]) * k * k; home[1] += (surf - 4 - home[1]) * k ** 3; fx.ring(home[0], 5); if (Math.random() < 0.4) fx.splash(home[0], 0.3); }
    const hoop = way === 'net' ? this.dipping(hand, surf, deep, W, dt) : undefined;
    if (on && !iced && was.ct < CAST.land && this.ct >= CAST.land) fx.splash(way === 'rod' ? home[0] : hoop ? hoop[0] : hand[0] + 34, way === 'dive' ? 3.4 : way === 'net' ? 1.8 : 1);

    // the fish on its way in, or fighting
    let at: [number, number] = [home[0], home[1]], mouth: [number, number] | null = null, over = false;
    if (f && s) {
      const x2 = Math.max(x0, hand[0] + half + 10), x3 = Math.max(x2, Math.min(W - 50, W - half * 0.8)), { on: how, running: run } = f; // all of a big one stays in view, and clear of the angler
      const down = how === 'top' ? hi + 3 + f.line * 10 + (run ? 6 : 0) : how === 'deep' ? hi + (lo - hi) * Math.min(1, (f.line * 1.25) ** 0.7) : hi + 4 + (deep * 0.6 - 16) * f.line, to = iced ? [this.hx + this.face * (half - 1) * (0.3 + 0.7 * f.line) + Math.sin(t * 1.4) * 34 * f.line, below(under + 4 + near * 0.17 + (low - under - 14) * f.line)] : [x2 + (x3 - x2) * f.line + (run ? 9 : 0), within(how === 'deep' && run ? down + (lo - down) * 0.6 : down)], ease = Math.min(1, dt * (run ? 6 : 4.5));
      for (const i of [0, 1]) this.pos[i] += (to[i] - this.pos[i]) * ease;
      at = [this.pos[0] + Math.sin(t * 3) * 3, this.pos[1] + Math.sin(t * 7) * (run ? 3 : 1.5)];
      this.face += Math.max(-dt * 9, Math.min(dt * 9, (run ? -1 : 1) - this.face));
      const lk = (this.leap += dt) / LEAP, head = how === 'top' ? Math.sin(t * (run ? 21 : 9)) * (run ? 0.24 : 0.07) : how === 'deep' ? (run ? 0.5 : 0.1 + 0.25 * f.line) : Math.sin(t * 12) * (run ? 0.1 : 0.03); this.tilt += (head - this.tilt) * Math.min(1, dt * (how === 'top' ? 30 : 7)); let turn = iced ? 0 : this.tilt; // it shakes its head on top; hooked deep it stands on it
      if (lk < 1) { const up = Math.sin(Math.min(1, lk * 1.02) * 3.1416), peak = Math.max(16, Math.min(20 + heft * 5, surf - top - 32 - near * 0.2)); over = up > 0.18; at[1] = over ? surf - (up - 0.18) * peak : at[1] + (surf - at[1]) * (up / 0.18); turn = (0.5 - lk) * 1.9; this.face = 1; if (lk - dt / LEAP < 0.06 && lk >= 0.06) fx.splash(at[0], heft); if (lk - dt / LEAP < 0.94 && lk >= 0.94) { fx.splash(at[0], heft + 0.6); sfx('splash'); } if (over && Math.random() < 0.5) fx.splash(at[0], 0.05); }
      if (this.two) { const px = closePx(this.two.m), dy = 8 + (near + px) * 0.09, y2 = within(Math.max(surf + 9, over ? surf + 9 : at[1] + (at[1] + dy > lo ? -dy : dy)) + Math.sin(t * 5 + 2) * 2), x4 = at[0] + this.face * ((px - near) / 2 + 5 + Math.sin(t * 2.6) * 3); this.pal = [x4 - this.face * (px / 2 - 1), y2]; swim(s.id, px, x4, y2, this.face, seen ? 0.4 * f.line + 0.1 : 0.16 + 0.75 * f.line ** 1.6, 1, t * (run ? 3.4 : 1.8) + 2, turn * 0.5 + Math.sin(t * 9) * 0.05); }
      if (!over) swim(s.id, near, at[0], at[1], this.face, seen ? 0.3 * f.line : 0.08 + 0.75 * f.line ** 1.6, 1, t * (f.running ? 3 : 1.6), turn);
      mouth = over ? [at[0] - (half - 1) * Math.cos(turn), at[1] - (half - 1) * Math.sin(turn)] : [at[0] - this.face * (half - 1) * Math.cos(turn), at[1] - this.face * (half - 1) * Math.sin(turn)];
      if (f.running && !over && (was.trail -= dt) < 0) { was.trail = 0.16; fx.splash(at[0] + (Math.random() - 0.5) * 12, at[1] - surf < 34 ? heft * 0.5 : 0.3); fx.bubble(at[0] - this.face * 9, at[1]); if (how === 'deep' && lo - at[1] < 9) fx.puff(at[0] + half * 0.7, p.bed - 1, '#e8dcb8', 5); }
    } else if (s && jig) { // it comes to look, and stops with its nose at the jig
      const n = jig.interest, side = jig.side, bitten = phase === 'bite';
      at = [home[0] + side * (half + 3 + (1 - n) * 74 - (bitten ? 5 : 0)), below(bitten ? home[1] : under + (low - under) * jig.deep) + Math.sin(t * 2.1) * 2.5 * (1 - n * 0.8)];
      this.pos = [at[0], at[1]]; this.tilt = 0; if (jig.fish) swim(s.id, near, at[0], at[1], side, seen ? 0.5 : 0.9, Math.min(1, 0.2 + 0.7 * n), t * (jig.near ? 0.7 : 1.3), 0);
    } else if (s && work && this.ct > FLIGHT) {
      const n = phase === 'bite' ? 1 : work.interest, gap = half + (this.many ? 21 : 4), lunge = phase === 'bite' ? Math.max(0, 1 - this.pt * 6) * 9 : 0, { deep: d, style } = work.act;
      const lean = d < 0.12 ? 0.3 + 0.3 * n + (phase === 'bite' ? 0.2 : 0) : style === 'hop' ? -0.32 * n : 0, away = gap + (1 - n) * 58 + lunge; // up from below for something on top, nose down for something on the bottom
      at = [home[0] + away * Math.cos(lean), within(home[1] + away * Math.sin(lean) + (lean ? 0 : (1 - n) * 16)) + Math.sin(t * 2.3) * 3 * (1 - n)]; this.pos = [at[0], at[1]]; this.tilt = lean;
      if (this.two && phase === 'bite') { const px = closePx(this.two.m), e = 1 - Math.min(1, this.pt * 4); swim(s.id, px, home[0] + px / 2 + 9 + e * 40, within(home[1] + (home[1] > (surf + p.bed) / 2 ? -1 : 1) * Math.max(11, (near + px) * 0.11)), 1, seen ? 0.6 : 0.94, 0.86 - e * 0.5, t * 2.3 + 1, 0); }
      if (n > 0.02) swim(s.id, near, at[0], at[1], 1, seen ? 0.55 : 0.92, 0.12 + 0.78 * n, t * (1 + n), lean);
    } else if (s && (phase === 'bite' || (phase === 'wait' && this.pt > this.wait - 1.3))) {
      const k = phase === 'bite' ? 1 : Math.max(0, 1 - (this.wait - this.pt) / 1.3), gap = half + 4;
      at = [home[0] + gap + (1 - k) * (1 - k) * 90, home[1] + (1 - k) * 12]; this.pos = [at[0], at[1]]; this.tilt = 0;
      swim(s.id, near, at[0], at[1], 1, seen ? 0.5 : 0.9, 0.35 + 0.5 * k, t * (1.6 - k * 0.4));
    }
    if (this.dip) { // everything small enough to scoop up, and what each one thinks of the net
      const d = this.dip, q = this.reach, al = Math.min(1, Math.max(0, (this.ct - 0.2) / 0.6));
      if (phase === 'dip' && d.ready) for (let i = 0; i < 9; i++) { const k = (i / 9 + t * 1.2) % 1, y = hoop![1] - 4 - k * ABOVE * q.h * 1.15; g.globalAlpha = 0.75 * (1 - k); g.fillStyle = '#f8f0a0'; for (const x of [-HOOP, HOOP]) g.fillRect(Math.round(hoop![0] + x * q.w), Math.round(y), 1, 3); g.globalAlpha = 1; }
      d.fish.forEach((f, i) => {
        if (f.state === 'gone' || f.state === 'caught') return;
        const sp = this.shoal[i], x = q.x + f.x * q.w, y = Math.max(surf + 11, q.y + f.y * q.h) + Math.sin(t * 2 + f.ph) * 1.5, run = f.state === 'flee';
        swim(sp.id, netPx(this.young[i].m), x, y, f.face, records[sp.id]?.caught ? 0.2 : 0.62, al, t * (run ? 3 : f.rest > 0 ? 0.7 : 1.2) + f.ph, run ? 0 : -f.vy * f.face * 1.2);
        if (run && Math.random() < 0.5) fx.bubble(x, y, 1);
        if (!run && d.watches(f)) { const hot2 = f.alarm > 0.5; box({ x: Math.round(x) - 5, y: Math.round(y) - 27, w: 11, h: 13 }, '#f8f8e8', INK, { round: 1 }); label(hot2 ? '!' : '?', Math.round(x) + 0.5, Math.round(y) - 24, hot2 ? '#e03020' : '#d08020', { align: 'center' }); }
      });
    }
    if (phase === 'bite' && was.phase !== 'bite') { if (!this.lone) fx.star(home[0], home[1]); for (let i = 0; i < 6; i++) fx.bubble(home[0] + 4, home[1]); if (work && work.act.deep < 0.12) fx.splash(home[0], heft); }

    if (off) { g.save(); g.translate(off, 0); }
    const d = this.dip, tip = angler(p, t, { way, rod: rodOf(a), stub: iced, hoop, sea: p.edge[2], cast: on && way !== 'net' && !iced ? this.ct : 99, pull: way === 'net' ? (phase === 'land' ? 0.8 : d && d.lift >= 0 ? 0.6 : 0) : pull, reel: (phase === 'fight' || phase === 'work') && pressing() && this.ct > FLIGHT && work?.act.style !== 'pop', on: on && !(way === 'dive' && this.ct < 0.12) && phase !== 'land', fight: phase === 'fight', happy: phase === 'land' });
    if (off) { g.restore(); tip[0] += off; }
    if (way === 'rod') {
      if (!on) { line(tip, [tip[0] + Math.sin(t * 1.7) * 1.4, tip[1] + 14], 0, surf); tackleIcon(a.bait, tip[0] + Math.sin(t * 1.7) * 1.4 - 6, tip[1] + 11 + [-2, 0, 3][sizeOf(a)], sizeOf(a)); if (a.weed) weedsOn(tip[0] + Math.sin(t * 1.7) * 1.4, tip[1] + 18, a.weed, t * 0.4, 0); }
      else if (iced && phase !== 'land') { // straight down through the hole
        const hum = f && f.tension > 0.78 ? Math.sin(t * 60) * 1.2 : 0, end = mouth ?? [this.hx, home[1] - 3], col = hum && Math.floor(t * 14) % 2 ? '#ff6050' : '#ffffff'; line(tip, [this.hx, surf - 1], hum, surf, col); line([this.hx, surf - 1], [this.hx, under - 6], 0, surf, col); line([this.hx, under - 6], [end[0], end[1]], hum, surf, col);
        if (!f) { tackleIcon(a.bait, this.hx - 6, home[1] - 5, sizeOf(a)); if (a.weed) weedsOn(this.hx, home[1] + 3, a.weed, t); }
      }
      else if (f && mouth) { const hard = f.tension > 0.78, hum = hard ? Math.sin(t * 60) * 1.5 : 0; const col = hard && Math.floor(t * 14) % 2 ? '#ff6050' : '#ffffff', hub: [number, number] = this.many ? [mouth[0] - this.face * 9, mouth[1] + (this.two ? (this.pal[1] - mouth[1]) * 0.4 : 0)] : mouth; line(tip, hub, hum, surf, col); if (this.many) { line(hub, mouth, 0, surf); if (this.two) line(hub, this.pal, 0, surf); if (!over) school5(hub[0], hub[1] + 3, t * 1.6, { size: sizeOf(a), limp: 0.6, gone: this.two ? 3 : 2 }); } if (!over) { const k = Math.max(0, Math.min(1, (surf - tip[1]) / Math.max(1, mouth[1] - tip[1]))); g.fillStyle = '#ffffff'; ring(tip[0] + (mouth[0] - tip[0]) * k, surf, 2 + ((t * 9) % 4), 0.8); } }
      else if (work) this.retrieve(p, work, tip, home);
      else if (phase !== 'land' && !this.flying(p, tip, home[0], (x, y) => { bobber(x, y, this.ct * 9); tackleIcon(a.bait, x - 7, y + 4); })) {
        const x = home[0], under = phase === 'bite', y = surf + waveAt(p, x, t) + (under ? 8 + Math.sin(t * 30) * 1.5 : this.nib > 0 ? 3 + Math.sin(t * 24) : 0), hy = surf + (home[1] - surf) * sink;
        line(tip, [x, y - 6], under ? 0 : 9, surf); line([x, y + 4], [x, hy], 0, surf); tackleIcon(a.bait, x - 7, hy - 4 + Math.sin(t * 1.8)); if (a.weed) weedsOn(x, hy + 3, a.weed, t, phase === 'reel' ? 1 : 0);
        bobber(x, y, under ? 0.3 : Math.sin(t * 1.4) * 0.12 + (this.nib > 0 ? Math.sin(t * 26) * 0.25 : 0));
        if ((was.trail -= dt) < 0) { was.trail = under ? 0.14 : this.nib > 0 ? 0.2 : 1.5; fx.ring(x, under ? 13 : this.nib > 0 ? 10 : 6); if (under) fx.splash(x, 0.4); }
      }
    }
    if (hoop) {
      const c = (d && d.got >= 0) || phase === 'land' ? swimming((this.c ?? this.young[d!.got]).sp, netPx((this.c ?? this.young[d!.got]).m), 0, true) : null, slack = c ? 0.75 + Math.sin(t * 17) * 0.32 : 0;
      this.net.step(hoop[0], hoop[1], dt, hoop[1] > surf);
      this.net.draw(hoop[0], hoop[1], t, { surf: surf + waveAt(p, hoop[0], t), sea: p.edge[2], tilt: d ? Math.max(-0.12, Math.min(0.12, -d.vx * 0.12)) : 0.06, inside: c ? (x, y) => { g.save(); g.translate(x, y); g.rotate(-slack); g.drawImage(c, -(c.width >> 1), -(c.height >> 1)); g.restore(); } : undefined });
      if (hoop[1] < surf - 4 && (d || phase === 'land') && this.ct > CAST.land && (was.trail -= dt) < 0) { was.trail = 0.05; fx.drip(hoop[0] + (Math.random() - 0.5) * 18, hoop[1] + 16); }
    }
    if (way === 'dive' && on) { // a jump, or the little submarine let down on its cable
      const j = Math.min(1, this.ct / CAST.land), sink = Math.max(0, this.ct - CAST.land), x = hand[0] - 14 + j * 40 + sink * 26, y = j < 1 ? hand[1] - 6 + (surf - hand[1] + 6) * j - Math.sin(j * 3.1416) * 18 : surf + sink * 74;
      if (this.sub) { const X = hand[0] + 46, Y = surf - 40 + this.ct * 62; if (Y < surf + 8) { g.fillStyle = INK; g.fillRect(X - 1, 0, 1, Math.round(Y) - 12); } g.drawImage(subArt(t, 0), Math.round(X) - BODY - 4, Math.round(Y) - BODY); }
      else if (this.ct > 0.12) { const c = diverArt({ tilt: j < 1 ? 1 - j * 2 : -1 + Math.min(0.7, sink), beat: t * 1.4, amp: j < 1 ? 0.3 : 1 }); g.drawImage(c, Math.round(x) - BODY, Math.round(y) - BODY); }
      if (j === 1 && (was.trail -= dt) < 0) { was.trail = 0.05; fx.bubble(x + (Math.random() - 0.5) * 24, y - 4); }
    }
    shoreFront(p, t);
    if (f && s && over) { const lk = this.leap / LEAP; swim(s.id, near, at[0], at[1], 1, 0, 1, t * 3, (0.5 - lk) * 1.9); }
    if (phase === 'land' && s) { // out of the water and into the angler's arms
      if (way === 'net') { const k = this.pt / HAUL; if (k > 0.75) { g.globalAlpha = Math.min(1, (k - 0.75) * 3); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } }
      else { const k = Math.min(1, this.pt / HAUL), x = x0 + (hand[0] + 6 - x0) * k, y = surf + 6 + (hand[1] - 4 - surf - 6) * k - Math.sin(k * 3.1416) * Math.max(8, Math.min(30 + heft * 3, hand[1] - top - near * 0.36));
      if (was.phase !== 'land') { fx.splash(x0, heft + 1); fx.splash(x0 + 8, heft); }
      if (Math.random() < 0.6) fx.splash(x, 0.05);
      line(tip, [x, y], 0, surf); if (this.two) swim(s.id, closePx(this.two.m), x + 9, y + 7 + near * 0.08, 1, 0, 1, t * 3 + 2, 1.2 - k * 1.5); swim(s.id, near, x, y, 1, 0, 1, t * 3, 0.9 - k * 1.5);
      if (k > 0.75) { g.globalAlpha = (k - 0.75) * 3; g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } }
    }
    fx.draw(); lamps(p, t, off);
    if (iced) {
      if (phase === 'drill') auger(p, this.hx, this.bore, t, pressing());
      finder(W - 15, under, low, jig ? jig.y : null, jig?.fish ? jig.deep : f ? f.line : null, jig ? jig.interest : f ? 1 : 0, t);
    }
    if (work && phase === 'work' && work.wordAge < 0.9 && this.ct > FLIGHT && !this.lone) tiny(work.word, home[0], Math.max(surf - 8, home[1] - 16) - work.wordAge * 10, work.nice ? '#a8f880' : '#ffc070', { align: 'center', shadow: '#182038' });
    if (jig && phase === 'jig' && jig.wordAge < 0.9 && !this.lone) tiny(jig.word, home[0], home[1] - 16 - jig.wordAge * 10, jig.nice ? '#a8f880' : '#ffc070', { align: 'center', shadow: '#182038' });
    if (phase === 'bite' && !this.lone) { const k = Math.min(1, this.pt / 0.14), y = Math.round((way === 'rod' && !(work && work.act.deep > 0.1) ? surf - 30 : home[1] - 36) + (1 - k) * 8 - Math.abs(Math.sin(this.pt * 11)) * 3 * k), x = Math.round(home[0]), hh = Math.max(5, Math.round(17 * k)); box({ x: x - 7, y: y + 17 - hh, w: 14, h: hh }, '#f8f8e8'); g.fillStyle = '#f8f8e8'; g.fillRect(x - 2, y + 16, 4, 2); g.fillStyle = INK; g.fillRect(x - 1, y + 18, 2, 1); if (k === 1) label('!', x, y + 5, '#e03020', { align: 'center' }); }
    if (chummed(a)) { for (let i = 0; i < 26; i++) { const k = (t * 0.05 + i * 0.137) % 1, x = hand[0] + 40 + ((i * 47) % 120) + Math.sin(t + i) * 5, y = surf + 4 + k * deep * 0.7; g.globalAlpha = 0.7 * (1 - k); g.fillStyle = i % 3 ? '#a84848' : '#e8a898'; g.fillRect(Math.round(x), Math.round(y), i % 4 ? 2 : 3, 2); } g.globalAlpha = 1; box({ x: left + 4, y: top + 4, w: 54, h: 12 }, '#b0586c', INK, { round: 1 }); tiny(`CHUM ${Math.max(1, Math.ceil((a.chum!.until - a.clock) / 60))} H`, left + 31, top + 7, '#ffffff', { align: 'center' }); }
    if (this.knot instanceof Snag) snagView({ x: Math.round(left + (W - left - Math.min(W - left - 16, 200)) / 2), y: top + 5, w: Math.min(W - left - 16, 200), h: 36 }, this.knot);
    if (this.knot instanceof Gunk) { const h = Math.min(H - top - 12, 134), w = Math.min(W - left - 16, Math.round(h * 1.6)); this.field = gunkView({ x: Math.round(left + (W - left - w) / 2), y: Math.round(top + (H - top - h) / 2), w, h }, this.knot, a.bait, t); }
    if (d && phase === 'dip' && this.shoal.length) { // how calm the nearest fish is, and the tries left
      const bw = Math.min(W - left - 16, 190), x = Math.round(left + (W - left - bw) / 2), y = top + 5, L = bw - 96, k = 1 - (d.near.f?.alarm ?? 0);
      box({ x, y, w: bw, h: 19 }, '#f8f8e8', INK); tiny('CALM', x + 6, y + 7, INK); g.fillStyle = INK; g.fillRect(x + 27, y + 6, L + 2, 7); g.fillStyle = '#5a6478'; g.fillRect(x + 28, y + 7, L, 5); g.fillStyle = k < 0.35 ? '#e84838' : k < 0.65 ? '#f0b830' : '#58c070'; g.fillRect(x + 28, y + 7, Math.round(L * k), 5); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 28, y + 7, Math.round(L * k), 1);
      for (let i = 0; i < 3; i++) { if (i >= d.tries) g.globalAlpha = 0.25; tackleIcon('net', x + bw - 62 + i * 19, y + 3); g.globalAlpha = 1; }
    }
    if (f || (work && phase === 'work') || (jig && phase === 'jig')) {
      const bw = Math.min(W - left - 16, 190), x = Math.round(left + (W - left - bw) / 2), y = top + 5, X = x + 33, L = bw - 40, px = (k: number) => Math.round(L * Math.max(0, Math.min(1, k)));
      const bar = (yy: number, name: string, k: number, col: string) => { tiny(name, x + 6, yy + 1, INK); g.fillStyle = INK; g.fillRect(X - 1, yy, L + 2, 7); g.fillStyle = '#5a6478'; g.fillRect(X, yy + 1, L, 5); g.fillStyle = col; g.fillRect(X, yy + 1, px(k), 5); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(X, yy + 1, px(k), 1); };
      box({ x, y, w: bw, h: this.lone && !f ? 16 : 26 }, '#f8f8e8', INK);
      if (f) {
        bar(y + 4, WORDS.bar, f.tension, f.tension > 0.78 ? '#e84838' : f.tension > 0.5 ? '#f0b830' : '#58c070');
        g.fillStyle = '#e84838'; g.fillRect(X + px(0.78), y + 4, 1, 7);
        bar(y + 14, 'REEL', 1 - f.line, '#4890d8');
      } else if (jig) {
        const { lo, hi } = jig, live = !this.lone && jig.k >= lo && jig.k <= hi; bar(y + 4, this.lone ? 'MOVE' : jig.near ? 'STILL' : 'DANCE', 0, '#58c070'); if (!this.lone) { g.fillStyle = live ? '#70e080' : '#48a068'; g.fillRect(X + px(lo), y + 5, px(hi) - px(lo), 5); }
        const nx = X + Math.min(L - 3, px(jig.k)); g.fillStyle = INK; g.fillRect(nx - 1, y + 2, 5, 11); g.fillStyle = live ? '#ffffff' : '#f0b830'; g.fillRect(nx, y + 3, 3, 9);
        if (!this.lone) bar(y + 14, jig.near ? 'BITE' : 'FISH', jig.near ? jig.sure : jig.interest, jig.near ? '#e84838' : '#f0b830');
      } else if (work) {
        const { lo, hi, style } = work.act, know = mastered(a, a.bait), live = know && work.k >= lo && work.k <= hi; // the right range shows once a fish has told you
        bar(y + 4, { steady: 'SPEED', pop: 'PAUSE', hop: 'LIFT', flutter: 'LIFT', drift: 'DRAG' }[style], 0, '#58c070');
        if (know) { g.fillStyle = live ? '#70e080' : '#48a068'; g.fillRect(X + px(lo), y + 5, px(hi) - px(lo), 5); }
        const nx = X + Math.min(L - 3, px(work.k)); g.fillStyle = INK; g.fillRect(nx - 1, y + 2, 5, 11); g.fillStyle = live ? '#ffffff' : '#f0b830'; g.fillRect(nx, y + 3, 3, 9);
        if (!this.lone) bar(y + 14, 'FISH', work.interest, work.interest > 0.75 ? '#e84838' : '#f0b830');
      }
    }
    g.restore();
    was.ct = this.ct; was.phase = phase; was.pops = work?.pops ?? 0; was.k = work?.k ?? 0;
  }

  /** What to look for here, or resting until another time of day. */
  private popup(): void {
    const v = view, { a, spot } = this, time = timeAt(a.clock);
    if (this.page === 'gather') {
      const ids = toGather(a)?.ids ?? [], W = 188, H = 56 + ids.length * 27, r: Rect = { x: Math.round(v.w / 2 - W / 2), y: Math.round(v.h / 2 - H / 2), w: W, h: H };
      g.fillStyle = 'rgba(16,24,56,0.6)'; g.fillRect(0, 0, v.w, v.h); panel(r, '#48a068');
      label('Look for...', v.w / 2, r.y + 9, INK, { align: 'center' }); tiny('ONE KIND, THEN IT TAKES A WHILE', v.w / 2, r.y + 21, DIM, { align: 'center' });
      ids.forEach((id, i) => { const q: Rect = { x: r.x + 8, y: r.y + 31 + i * 27, w: W - 17, h: 24 }; if (button(`find-${id}`, q, '', { col: '#d09028' })) go(new GatherScene(id)); tackleIcon(id, q.x + 7, q.y + 5); label(TACKLE_BY[id].name, q.x + 26, q.y + 8, '#ffffff'); tiny(`YOU HAVE ${count(a, id)}`, q.x + q.w - 7, q.y + 9, 'rgba(255,255,255,0.8)', { align: 'right' }); });
      if (button('close', { x: r.x + 8, y: r.y + H - 24, w: W - 17, h: 18 }, 'NOT NOW', { tiny: true, col: '#687890' })) this.page = '';
      return;
    }
    {
      g.fillStyle = 'rgba(16,24,56,0.6)'; g.fillRect(0, 0, v.w, v.h);
      const W = 188, r: Rect = { x: Math.round(v.w / 2 - W / 2), y: Math.round(v.h / 2 - 62), w: W, h: 124 };
      panel(r, TIME_INFO[time].col);
      label('Rest until...', v.w / 2, r.y + 9, INK, { align: 'center' });
      tiny('MOST FISH FEED AT CERTAIN TIMES', v.w / 2, r.y + 21, DIM, { align: 'center' });
      TIMES.forEach((q, i) => {
        const n = awake(a, spot.id, q, records).length;
        if (button(`until-${q}`, { x: r.x + 8 + (i % 2) * 87, y: r.y + 31 + (i >> 1) * 33, w: 84, h: 30 }, TIME_INFO[q].name, { col: q === time ? '#98a4b0' : TIME_INFO[q].col, off: q === time, sub: q === time ? 'NOW' : this.lone ? `${n} IN YOUR NOTES` : `${n} KINDS FEED` })) { a.clock = waitFor(a.clock, q); saveAngler(a); this.page = ''; this.msg = this.lone ? `You rested until ${q}.` : `You rested until ${q}. ${n} kinds of fish feed here now.`; sfx('heal'); }
      });
      if (button('close', { x: r.x + 8, y: r.y + 99, w: W - 17, h: 18 }, 'STAY HERE', { tiny: true, col: '#687890' })) this.page = '';
      return;
    }
  }
}
