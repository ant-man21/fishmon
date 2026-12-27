// Plays the built game in a real browser, by tapping: every page, catching a fish
// (through the ice too) and beating a rival, both roads of the map, weeds, snags, the net, the tag gun, bait, the
// shop and the anglers at the water, a full quick battle (closed and reopened half-way), saves side by side, a streak with new moves and
// trades, and offline.
//   npm run build && npm run test:smoke        (needs Playwright with Chromium)
// Add --shots to keep screenshots in sheets/.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const DIST = path.join(__dirname, '..', 'dist'), SHOTS = process.argv.includes('--shots'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

// served from /fishmon/, like GitHub Pages
const server = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x').pathname, f = path.join(DIST, u.replace(/^\/fishmon\//, '') || 'index.html');
  if (!u.startsWith('/fishmon/') || !f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] ?? 'application/octet-stream' }).end(fs.readFileSync(f));
});
let failed = 0;
const only = process.argv.slice(2).filter((a) => !a.startsWith('-')); // names of the parts to run, or all
const ok = (name, good, more = '') => { console.log(`${good ? 'ok  ' : 'FAIL'} ${name}${more ? `  (${more})` : ''}`); if (!good) failed++; };

async function open(br, size, opts = {}) {
  const cx = await br.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: true, serviceWorkers: opts.sw ? 'allow' : 'block', deviceScaleFactor: 2 }), p = await cx.newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  p.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  await p.goto(`http://localhost:${server.address().port}/fishmon/`);
  await p.waitForFunction(() => window.fishmon?.scene());
  const seen = (id) => p.evaluate((x) => window.fishmon.at(x), id);
  const at = async (id) => { if (id === 'keep') { const q = await seen('album'); if (q && !(await p.evaluate(() => window.fishmon.busy()))) { trail.push('album'); await p.evaluate(() => { window.fishmon.was = window.fishmon.scene(); }); await p.touchscreen.tap(q[0], q[1]); await p.waitForFunction(() => window.fishmon.scene() !== window.fishmon.was && !window.fishmon.busy()); } } return seen(id); }; // a giant has its picture taken first
  const wait = async (id, ms = 8000) => { const end = Date.now() + ms; for (;;) { const b = await at(id); if (b && !(await p.evaluate(() => window.fishmon.busy()))) return b; if (Date.now() > end) throw new Error(`no button "${id}" on ${await p.evaluate(() => { const s = window.fishmon.scene(); return `${s.constructor.name} ${s.phase ?? ''}`; })}, after ${trail.slice(-6).join(', ')}`); await p.waitForTimeout(25); } };
  const trail = [], touch = async (id) => { const b = await wait(id); trail.push(id); await p.touchscreen.tap(b[0], b[1]); await p.waitForTimeout(60); };
  const tap = async (id) => { const empty = id === 'menu-Go fishing' && !(await p.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('fishmon.angler')))); await touch(id); if (empty && !opts.ask) await touch('way-guided'); }; // a new game asks how you want to play
  const shot = async (n) => { if (SHOTS) { fs.mkdirSync('sheets', { recursive: true }); await p.waitForFunction(() => !window.fishmon.busy()); await p.screenshot({ path: `sheets/smoke-${n}.png` }); } };
  return { cx, p, errors, at, wait, tap, shot };
}

async function pages(br, name, size) {
  const t = await open(br, size), { tap, p, wait, shot } = t;
  await wait('menu-Fishdex'); await shot(`${name}-title`);
  await tap('menu-Fishdex'); await tap('f-CAUGHT'); await tap('where'); await shot(`${name}-dex-waters`); await tap('at-SALT'); await tap('f-MISSING'); await shot(`${name}-dex-missing`); await tap('where'); await tap('at-pond'); await tap('dex-bluegill'); await wait('tab-CATCH'); await tap('back'); await tap('where'); await tap('at-all'); await tap('f-ALL'); await tap('dex-bluegill'); await tap('tab-CATCH'); await shot(`${name}-catch-tab`); await tap('tab-STATS'); await tap('tab-MOVES'); await tap('tab-INFO'); await tap('turn'); await tap('next'); await shot(`${name}-entry`); await tap('back'); await tap('back');
  await tap('menu-Go fishing'); await wait('spots'); await p.waitForTimeout(500); await shot(`${name}-map`); await tap('back');
  for (const id of ['mine', 'shop', 'dex', 'legends', 'photos', 'settings']) { await tap(`tile-${id}`); await p.waitForTimeout(150); if (id !== 'shop') await shot(`${name}-menu-${id}`); await tap('back'); } await wait('tile-home'); await p.waitForTimeout(400); await shot(`${name}-menu`);
  await tap('tile-waters'); await wait('spot-pond'); await shot(`${name}-spots`); await tap('back'); await tap('back'); await tap('spots'); await tap('shop'); await tap('buy-cricket'); await tap('tab-sell'); await tap('tab-lures'); await shot(`${name}-shop`); await tap('back'); await tap('spot-pond'); await tap('place-pads'); await tap('place-dock'); await tap('tackle'); await shot(`${name}-tackle`); await tap('tab-LURE'); await tap('bait-spinner'); await tap('size-2'); await tap('use'); await wait('cast'); ok(`${name}: choose a large lure`, await p.evaluate(() => JSON.parse(localStorage.getItem('fishmon.angler.v1')).size) === 2); await tap('tackle'); await tap('tab-BAIT'); await tap('bait-cricket'); await tap('use'); await tap('time'); await tap('until-dusk'); await shot(`${name}-water`); await tap('here'); await tap('f-bluegill'); await tap('back'); await tap('back'); await tap('rival'); await wait('duel-0'); await shot(`${name}-foes`); await tap('rival'); await shot(`${name}-rival`); await tap('team'); await tap('back'); await tap('back'); await tap('back'); await tap('back'); await tap('mine'); await tap('back'); await tap('menu'); await tap('tile-home');
  await tap('menu-types'); await tap('t-LUMEN'); await tap('back');
  await tap('menu-options'); await tap('BATTLE SPEED2'); await tap('MUSIC1'); await tap('WEIGHTS AND SIZES1'); const nerd = await p.evaluate(() => JSON.parse(localStorage.getItem('fishmon.settings.v1')).lb); await tap('WEIGHTS AND SIZES0'); const free = await p.evaluate(() => JSON.parse(localStorage.getItem('fishmon.settings.v1')).lb); ok(`${name}: choose pounds or kilograms`, nerd === false && free === true); await shot(`${name}-options`); await tap('back');
  await tap('menu-Battle modes'); await shot(`${name}-modes`); await tap('mode-Quick battle'); await tap('FISH EACH-6'); await tap('mine-1'); await tap('swap'); await tap('back'); await tap('mine-2-a'); await tap('reroll'); await shot(`${name}-setup`); await tap('back'); await tap('back');
  await wait('menu-Fishdex');
  ok(`${name}: every page opens`, t.errors.length === 0, t.errors.slice(0, 3).join(' | '));
  await t.cx.close();
}

/** Taps through a battle until the battle screen is gone. Returns the number of turns taken. */
async function fight(t, stopAfter = 1e9) {
  const { p, at, tap } = t;
  let n = 0;
  const turns = () => p.evaluate(() => window.fishmon.scene().save.log.length);
  await p.waitForFunction(() => window.fishmon.scene().constructor.prototype.drawMoves, null, { timeout: 8000 });
  const end = Date.now() + 45000;
  while (Date.now() < end) {
    const s = await p.evaluate(() => { const x = window.fishmon.scene(); return x.constructor.prototype.drawMoves ? x.asking ?? 'busy' : 'gone'; }).catch(() => 'busy');
    if (s === 'gone') return n;
    if (s === 'turn') {
      if (n >= stopAfter) return n;
      if (n === 1) { await tap('tab-check'); await tap('close'); await tap('tab-moves'); await tap('close'); }
      const ids = ['move-0', 'move-1', 'move-2', 'move-3', 'flop'], open = [];
      for (const id of ids) if (await at(id)) open.push(id);
      if (open.length) { const was = await turns(); await tap(open[(n * 7 + 1) % open.length]); await p.waitForFunction((x) => (window.fishmon.scene().save?.log.length ?? 1e9) > x, was, { timeout: 8000 }); n++; }
    } else if (s === 'switch') { for (let i = 0; i < 6; i++) if (await at(`mon-${i}-a`)) { const was = await turns(); await tap(`mon-${i}-a`); await p.waitForFunction((x) => (window.fishmon.scene().save?.log.length ?? 1e9) > x, was, { timeout: 8000 }); break; } }
    else await p.waitForTimeout(20);
  }
  throw new Error('battle never ended');
}
const rate = (p, n) => p.evaluate((x) => { window.fishmon.rate = x; }, n);

async function quick(br, name, size) {
  const t = await open(br, size), { p, tap, wait, shot } = t;
  await tap('menu-Battle modes'); await tap('mode-Quick battle'); await tap('battle'); await rate(p, 60);
  const a = await fight(t, 2);
  await shot(`${name}-battle`);
  await p.reload(); await p.waitForFunction(() => window.fishmon?.scene()); // close the app half-way
  await tap('menu-Continue battle'); await rate(p, 60);
  const b = await fight(t);
  await wait('again'); await shot(`${name}-result`);
  const tot = await p.evaluate(() => JSON.parse(localStorage.getItem('fishmon.totals.v1')));
  ok(`${name}: a battle plays to the end, even after closing the app`, a === 2 && b > 0 && tot.won + tot.lost === 1 && !t.errors.length, `${a + b} turns ${t.errors.slice(0, 3).join(' | ')}`);
  await tap('again'); await p.waitForTimeout(200); await rate(p, 60);
  await fight(t, 1); await tap('tab-run'); await tap('leave'); await wait('menu');
  ok(`${name}: rematch and leaving a battle`, !t.errors.length, t.errors.slice(0, 3).join(' | '));
  await t.cx.close();
}

/** Fish about to gain a level that brings a move, and far enough ahead of the first rivals to win with any buttons. */
const READY = [['northern-pike', 28], ['largemouth-bass', 28], ['brown-trout', 28]];
const ready = (list, extra = {}) => list.map(([sp, lv], i) => ({ sp, lv, nat: 0, iv: [31, 31, 31, 31, 31, 31 - i], moves: ['quick-nip', 'tail-smack'].map((id) => ({ id, pp: 40 })), abil: 'steadfast', item: null, hp: 300, st: null, stT: 0, xp: (lv + 1) ** 3 - 1, ...extra }));

/** Opens the game again with something changed in the fishing save. */
async function resave(p, f, arg) {
  await p.evaluate(([src, x]) => { const k = 'fishmon.angler.v1', s = JSON.parse(localStorage.getItem(k) ?? 'null'); localStorage.setItem(k, JSON.stringify({ ...s, ...new Function('s', 'x', src)(s, x) })); }, [f, arg]);
  await p.reload(); await p.waitForFunction(() => window.fishmon?.scene());
}
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('fishmon.angler.v1')));

/** After a battle: takes every new move, until `id` shows. Returns how many moves there were. */
async function learn(t, id) {
  const { p, at, tap } = t;
  let n = 0;
  for (const end = Date.now() + 15000; Date.now() < end && !(await at(id));) { if (await p.evaluate(() => window.fishmon.busy())) { await p.waitForTimeout(20); continue; } if (await at('no')) { n++; await tap('old-0'); } else if (await at('ok')) { n++; await tap('ok'); } await p.waitForTimeout(40); }
  return n;
}

/** Casts, and waits until the line is on its way. */
const throwLine = async ({ p, tap }) => { await tap('cast'); await p.waitForFunction(() => window.fishmon.scene().phase !== 'idle', null, { timeout: 8000 }); };

/** Picks the weeds off one by one, or works a stuck hook loose: pulls while the needle is in the green. */
async function untangle(t) {
  const { p } = t, now = () => p.evaluate(() => { const { phase, knot, field, foul } = window.fishmon.scene(); if (phase !== 'foul' || !knot) return null; const s = knot.strands?.find((q) => q.left); return { foul, on: s ? window.fishmon.spot(field.x + ((s.x + 1) / 2) * field.w, field.y + ((s.y + 1) / 2) * field.h) : null, pull: !knot.strands && knot.k > knot.lo + 0.04 && knot.k < knot.hi - 0.04 ? window.fishmon.at('act') : null }; });
  let kind = '';
  for (let s = await now(); s; s = await now()) {
    kind = s.foul;
    const q = s.on ?? s.pull;
    if (q) { // one tap at a time: wait until it has counted
      const n = () => p.evaluate(() => { const k = window.fishmon.scene().knot; return !k ? -1 : k.strands ? k.strands.reduce((t, s) => t + s.left, 0) : k.right * 10 + k.wrong; }), was = await n();
      await p.touchscreen.tap(q[0], q[1]);
      for (let i = 0; i < 40 && (await n()) === was; i++) await p.waitForTimeout(10);
    } else await p.waitForTimeout(8);
  }
  return kind;
}

/** Casts until a fish is landed: waits for bait, works a lure the way its button says, strikes and plays the fish. */
async function catchOne(t, name) {
  const { p, tap, wait, shot } = t;
  const sc = () => p.evaluate(() => { const s = window.fishmon.scene(); return { phase: s.phase, cue: s.work?.cue.do, near: s.work?.interest ?? 0, run: s.fight?.running, pull: s.fight?.tension }; });
  let casts = 0, seen = false;
  for (const end = Date.now() + 60000; Date.now() < end;) {
    const b = await wait('cast'); // the same button casts, works the lure, strikes and reels
    await throwLine(t); casts++;
    let down = false, last = 0;
    const press = async (want) => { if (want !== down) { down = want; await (want ? p.mouse.down() : p.mouse.up()); } };
    await p.mouse.move(b[0], b[1]);
    for (let s = await sc(); s.phase !== 'idle' && s.phase; s = await sc()) {
      if (s.phase === 'work') {
        if (s.near > 0.6 && !seen) { seen = true; await rate(p, 0); await shot(`${name}-lure`); await rate(p, 1); }
        if (s.cue === 'tap') { if (Date.now() - last > 220) { await press(true); await p.waitForTimeout(30); await press(false); last = Date.now(); } } else await press(s.cue === 'hold');
      } else if (s.phase === 'foul') { await press(false); await untangle(t); await p.mouse.move(b[0], b[1]); } else if (s.phase === 'bite') { await press(false); await p.waitForTimeout(30); await press(true); await p.waitForFunction(() => window.fishmon.scene().phase !== 'bite'); } else if (s.phase === 'fight') await press(!s.run && s.pull < 0.7);
      await p.waitForTimeout(10);
    }
    await press(false);
    if (await wait('keep', (await sc()).phase ? 1500 : 8000).then(() => true, () => false)) return casts; // no phase: the page with the catch is up, however slow the machine
  }
  return 0;
}

/** Catch a fish by playing it properly, then beat a rival and move on to the next spot. */
async function fishing(br, name, size) {
  const t = await open(br, size), { p, tap, wait, shot } = t;
  await tap('menu-Go fishing'); await wait('spots');
  const me = () => p.evaluate(() => { const s = window.fishmon.scene(); return s.me && { x: s.me.x, y: s.me.y, spot: s.spot }; }), from = await me();
  for (let i = 0; i < 4 && !(await me()).spot; i++) { // towards the pond, which is off the screen at first when it lies on its side
    await p.touchscreen.tap(size[0] * (size[0] > size[1] ? 0.6 : 0.75), size[1] * (size[0] > size[1] ? 0.8 : 0.72)); await p.waitForTimeout(100);
    await p.waitForFunction(() => !window.fishmon.scene().walking);
  }
  await wait('fish'); const shore = await me(); await shot(`${name}-shore`); await tap('fish'); await wait('cast'); await tap('back'); await wait('fish'); const home = await me();
  ok(`${name}: walk to the pond, fish there and come back to the same place`, Math.hypot(shore.x - from.x, shore.y - from.y) > 3 && !!shore.spot && home.x === shore.x && home.y === shore.y && !t.errors.length, `${shore.x},${shore.y}`);
  await tap('fish');
  const casts = await catchOne(t, name), caught = casts > 0;
  await p.waitForTimeout(700); await shot(`${name}-caught`); await tap('keep'); await wait('cast');
  const a = await saved(p), rec = await p.evaluate(() => JSON.parse(localStorage.getItem('fishmon.records.v1')));
  ok(`${name}: a fish bites, fights, is landed and kept`, caught && a.team.length === 1 && rec[a.team[0].sp].caught >= 1 && !t.errors.length, `${casts} casts ${t.errors.slice(0, 3).join(' | ')}`);
  await resave(p, 'return { team: x, beat: { pond: 1 } }', ready(READY, { m: 0.5, kg: 2, at: 'pond' }));
  await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await tap('spot-creek'); await tap('rival'); await wait('duel-0'); await tap('rival'); await tap('fight'); await p.waitForTimeout(100); await rate(p, 60);
  await fight(t); await rate(p, 1);
  const learned = await learn(t, 'next');
  await shot(`${name}-won`); await tap('next'); await wait('cast');
  const z = await saved(p);
  ok(`${name}: beating a rival teaches moves, gives tackle and opens the next spot`, z.beat.creek === 1 && z.spot === 'lake' && z.tackle.includes('plastic') && learned > 0 && !t.errors.length, `${learned} moves ${t.errors.slice(0, 3).join(' | ')}`);
  await t.cx.close();
}

/** A lure at the lake, worked the way its button says until a fish is landed. */
async function lure(br, name, size) {
  const t = await open(br, size), { p, tap, wait } = t;
  await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await tap('spot-pond'); await tap('place-pads'); await wait('cast'); // so that there is a save
  const lure = size[0] > size[1] ? 'spinner' : 'jerk';
  await resave(p, "return { bait: x, spot: 'lake', clock: 390, tackle: [...s.tackle, x], team: [], beat: { pond: 1, creek: 1 } }", lure);
  await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await tap('spot-lake');
  const n = await catchOne(t, name);
  ok(`${name}: a lure (${lure}) worked the right way catches a fish`, n > 0 && !t.errors.length, `${n} casts ${t.errors.slice(0, 3).join(' | ')}`);
  await t.cx.close();
}

/** The dip net: drags it slowly below a fish, stops when one looks, and lets go. */
async function net(br, name, size) {
  const t = await open(br, size), { p, tap, wait, shot } = t;
  await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await tap('spot-pond'); await tap('place-pads'); await wait('cast'); // so that there is a save
  await resave(p, 'return { clock: 600 }'); await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await tap('spot-pond');
  await tap('tackle'); await tap('tab-GEAR'); await tap('bait-net'); await wait('cast');
  let got = false, casts = 0;
  for (const end = Date.now() + 50000; Date.now() < end && !got; casts++) {
    await throwLine(t);
    const from = [size[0] * 0.3, size[1] * 0.5], now = () => p.evaluate(() => { const s = window.fishmon.scene(), d = s.dip; if (s.phase !== 'dip' || !d) return null; const { f } = d.near, o = window.fishmon.spot(0, 0), q = window.fishmon.spot(s.reach.w, s.reach.h); return { live: s.ct > 1, up: d.lift >= 0, ready: d.ready, look: !!f && d.watches(f), go: f && [(f.x - d.x) * (q[0] - o[0]), (Math.min(1, f.y + 0.17) - d.y) * (q[1] - o[1])] }; });
    let at = [...from], down = false, under = 0;
    for (let s = await now(); s; s = await now()) {
      if (s.live && !s.up) {
        if (!down) { at = [...from]; await p.mouse.move(at[0], at[1]); await p.mouse.down(); down = true; under = 0; }
        else if (s.ready && ++under > 3) { if (casts < 1) await shot(`${name}-ready`); await p.mouse.up(); down = false; await p.waitForTimeout(60); }
        else if (s.go && !s.look) { const l = Math.hypot(...s.go) || 1, k = Math.min(l, 0.9); at = [at[0] + (s.go[0] / l) * k, at[1] + (s.go[1] / l) * k]; await p.mouse.move(at[0], at[1]); }
      }
      await p.waitForTimeout(16);
    }
    if (down) await p.mouse.up();
    got = await wait('keep', 5000).then(() => true, () => false);
  }
  await p.waitForTimeout(500); await shot(`${name}-caught`);
  if (got) await tap('keep');
  const a = await saved(p);
  ok(`${name}: a fish is scooped up with the net and kept`, got && a.team.length === 1 && !t.errors.length, `${casts} dips ${t.errors.slice(0, 3).join(' | ')}`);
  await t.cx.close();
}

/** The tag gun: swims up to a fish without a fuss, holds still until the ring is small, tags it, and rides along behind a big one. */
async function dive(br, name, size, spot, place) {
  const t = await open(br, size), { p, tap, at, wait, shot } = t, mid = [size[0] * 0.45, size[1] * 0.5], once = new Set(), still = async (n) => { if (once.has(n)) return; once.add(n); await rate(p, 0); await shot(`${name}-${n}`); await rate(p, 1); };
  const sc = () => p.evaluate(() => { const s = window.fishmon.scene(), d = s.dive, o = window.fishmon.spot(0, 0), k = window.fishmon.spot(1, 0)[0] - o[0]; if (!d) return { phase: s.phase, k }; const f = d.fish.reduce((a, b) => (d.gap(b) - (b.manner === 'hide' ? 0 : 40) < d.gap(a) - (a.manner === 'hide' ? 0 : 40) ? b : a)), [x, y] = d.mid(f);
    return { phase: s.phase, k, warn: d.fish.some((q) => q.state === 'warn'), sure: d.sure && d.shake < 0.4, aim: !!d.aim, gap: d.gap(f), to: [x - d.x, y - d.y], loud: d.loud, tow: s.tow && { steer: s.tow.steer, sig: s.tow.signal } }; });
  await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await tap('spot-pond'); await tap('place-pads'); await tap('place-dock'); await wait('cast');
  await resave(p, 'return { ...x, clock: 600, bait: "dive", tackle: [...s.tackle, "dive"] }', { spot, place: { [spot]: place }, rod: 5, team: ready([['northern-pike', 60]]), beat: Object.fromEntries(['pond', 'creek', 'lake', 'pier', 'trout', 'rainy', 'north', 'frozen', 'river', 'swamp', 'flats', 'jungle', 'kelp', 'reef', 'blue', 'deep', 'canyon', 'far'].map((q) => [q, 1])) });
  await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await wait('spot-pond'); // far down in the list of waters
  for (let i = 0; i < 20 && !(await at(`spot-${spot}`)); i++) { await p.mouse.move(size[0] / 2, size[1] * 0.75); await p.mouse.down(); await p.mouse.move(size[0] / 2, size[1] * 0.4, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(250); }
  for (let y = -1, now; (now = (await at(`spot-${spot}`))?.[1]) !== y; y = now) await p.waitForTimeout(300); // the list rolls on for a while
  await tap(`spot-${spot}`); await wait('cast');
  let dives = 0, rode = false, tagged = false;
  for (const end = Date.now() + 70000; Date.now() < end && !tagged;) {
    if (await at('keep')) { tagged = true; break; }
    const s = await sc();
    if (s.phase === 'idle') { if ((await at('cast')) && !(await p.evaluate(() => window.fishmon.busy()))) { await tap('cast'); dives++; } await p.waitForTimeout(120); continue; }
    if (s.phase === 'swim') { // half a pull is quiet
      let down = false; const up = async () => { if (down) await p.mouse.up(); down = false; };
      for (let q = s; q.phase === 'swim' && Date.now() < end; q = await sc()) {
        if (q.sure) { await up(); await still('aim'); await p.evaluate((big) => { const d = window.fishmon.scene().dive; if (big && d) for (const f of d.fish) { f.m = Math.max(2, f.m); if (f.manner === 'hide' || f.manner === 'hole') f.manner = 'curious'; } }, dives % 2 === 1); const k = await at('tag'); if (k) { await p.touchscreen.tap(k[0], k[1]); await p.waitForTimeout(300); } continue; } // on every other dive the fish is a big one, for the ride
        const l = Math.hypot(...q.to) || 1; if (q.warn || q.aim || q.gap < 44) await up();
        else { if (!down) { await p.mouse.move(...mid); await p.mouse.down(); down = true; await p.waitForTimeout(60); } const r = Math.min(0.48, l / 60) * 46 * q.k; await p.mouse.move(mid[0] + (q.to[0] / l) * r, mid[1] + (q.to[1] / l) * r); }
        await p.waitForTimeout(16);
      }
      await up();
    } else if (s.phase === 'tow') {
      rode = true; await p.mouse.move(...mid); await p.mouse.down(); await p.waitForTimeout(60);
      for (let q = s; q.phase === 'tow' && Date.now() < end; q = await sc()) { if (q.tow.sig > 0.4) await still('ride'); await p.mouse.move(mid[0], mid[1] + (q.tow.steer / 1.7) * 46 * q.k); await p.waitForTimeout(12); }
      await p.mouse.up();
    } else await p.waitForTimeout(40);
  }
  await p.waitForTimeout(400); await shot(`${name}-caught`); if (tagged) { await tap('keep'); await wait('cast'); }
  const a = await saved(p), mine = a.team.concat(a.tank).some((f) => f.at === spot);
  ok(`${name}: a fish is found on a dive, tagged and kept`, tagged && mine && rode && !t.errors.length, `${dives} dives, ${rode ? 'with' : 'without'} a ride, ${a.team.map((f) => `${f.sp} from ${f.at ?? 'the start'}`).join(', ')} ${t.errors.slice(0, 3).join(' | ')}`);
  await t.cx.close();
}

/** Weeds and rocks, hooks, gathering bait, the shop, and the anglers who are at the water today. */
async function waters(br, name, size) {
  const t = await open(br, size), { p, tap, at, wait, shot } = t, phase = () => p.evaluate(() => window.fishmon.scene().phase), pet = ready(READY, { m: 0.5, kg: 2, at: 'pond' });
  await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await tap('spot-pond'); await tap('place-pads'); await wait('cast');
  await resave(p, 'return { team: x, tank: [...x, ...x], clock: 1440 + 600, stock: { ...s.stock, worm: 60, weedless: 5, wire: 3 } }', pet);
  await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await tap('spot-pond');
  const weed = () => p.evaluate(() => JSON.parse(localStorage.getItem('fishmon.angler.v1')).weed ?? 0);
  let held = 0; // strands on the hook when it was reeled in
  const caughtOn = async (want) => { // casts until the hook is caught, and gets it off again. With weeds on it the cast goes on, until it is reeled in
    for (const end = Date.now() + 40000; Date.now() < end;) {
      await throwLine(t); await rate(p, 8);
      while (!['idle', 'foul'].includes(await phase())) { // a fish that bites is left alone
        if ((await phase()) === 'wait' && (await at('reelin'))) { await rate(p, 0.2); held = await weed(); await shot(`${name}-weeds`); if ((await phase()) === 'wait') await tap('reelin'); await rate(p, 4); }
        await p.waitForTimeout(10);
      }
      await rate(p, want === 'snag' ? 0.5 : 1);
      if ((await phase()) === 'foul') { await shot(`${name}-${want}`); const kind = await untangle(t); await rate(p, 1); await wait('cast'); return kind; }
      await rate(p, 1);
    }
    return '';
  };
  const gunk = await caughtOn('gunk'), clean = await weed(); await tap('place-dam'); const snag = await caughtOn('snag');
  ok(`${name}: weeds are reeled in and picked off, and a stuck hook is worked loose`, gunk === 'gunk' && held > 0 && clean === 0 && snag === 'snag' && !t.errors.length, `${gunk} ${snag} ${t.errors.slice(0, 3).join(' | ')}`);
  await tap('tackle'); await tap('tab-LURE'); await tap('bait-spinner'); await wait('use'); const own = !(await at('hook-plain')) && !!(await at('size-1')); await tap('back'); // a spinner has hooks of its own
  await tap('tab-BAIT'); await tap('bait-worm'); await tap('hook-weedless'); await tap('wire'); await shot(`${name}-hooks`); await tap('use'); await wait('cast');
  await p.evaluate(() => { window.fishmon.scene().a.clock = 1440 + 600; }); // many casts can last until dusk, and then there is no waiting for it
  await tap('time'); await tap('until-dusk'); await wait('gather');
  const a = await saved(p);
  const find = async (id) => {
    await tap('gather'); await wait(`find-${id}`); await shot(`${name}-find`); await tap(`find-${id}`); await p.waitForFunction(() => window.fishmon.scene().hunt); await shot(`${name}-${id}`);
    for (const end = Date.now() + 15000; Date.now() < end && !(await at('done'));) {
      const q = await p.evaluate(() => { const { hunt, field: f } = window.fishmon.scene(), c = hunt?.critters.find((x) => !x.got && !x.hid && x.rest > 0.15); return c && window.fishmon.spot(f.x + c.x * f.w, f.y + c.y * f.h); });
      if (q) await p.touchscreen.tap(q[0], q[1]); await p.waitForTimeout(40);
    }
    await shot(`${name}-gathered`); await tap('done'); await wait('cast'); return saved(p);
  };
  const b1 = await find('cricket'); await tap('time'); await tap('until-night'); await wait('gather'); const b = await find('worm');
  ok(`${name}: choose bait, then a hook and a leader, and gather bait`, own && a.bait === 'worm' && a.hook === 'weedless' && a.wire === true && b1.stock.cricket >= (a.stock.cricket ?? 0) + 8 && b.stock.worm >= a.stock.worm + 8 && !t.errors.length, `${a.stock.cricket} to ${b1.stock.cricket} crickets, ${a.stock.worm} to ${b.stock.worm} worms ${t.errors.slice(0, 3).join(' | ')}`);
  await tap('tackle'); await tap('shop'); await tap('tab-sell'); await tap('old-0'); await tap('old-1'); await shot(`${name}-sell`); await tap('sell');
  if ((await saved(p)).tank.length === 6) await tap('sell'); // it asks again when a rare one is among them
  await tap('old-0'); await tap('bait'); if ((await saved(p)).tank.length === 4) await tap('bait');
  const c = await saved(p); await tap('tab-bait'); await tap('buy-corn'); await tap('tab-rod'); await tap('buy-rod'); await shot(`${name}-rod`);
  const d = await saved(p); await tap('back'); await tap('back');
  ok(`${name}: old fish become coins and bait, and coins buy bait and a better rod`, c.coins > b.coins && c.stock.cut > 0 && c.tank.length === 3 && d.stock.corn === c.stock.corn + 10 && d.coins === c.coins - 66 && d.rod === 2 && !t.errors.length, `${b.coins}, ${c.coins}, ${d.coins} coins, rod ${d.rod} ${t.errors.slice(0, 3).join(' | ')}`);
  await tap('rival'); await tap('duel-0'); await shot(`${name}-foe`); await tap('fight'); await p.waitForTimeout(100); await rate(p, 60);
  await fight(t, 1);
  await p.reload(); await p.waitForFunction(() => window.fishmon?.scene()); // close the app half-way
  await tap('menu-Continue battle'); await rate(p, 60); await fight(t); await rate(p, 1);
  await learn(t, 'again'); await shot(`${name}-duel-won`); await tap('fish'); await wait('cast');
  const e = await saved(p);
  ok(`${name}: battle an angler, close the app, go on and win coins`, e.coins > d.coins && e.duels.won.length === 1 && !t.errors.length, `${d.coins} to ${e.coins} coins ${t.errors.slice(0, 3).join(' | ')}`);
  // the same people stand on the map, by the water: tapped from afar, on their feet or on their head, they are faced and want to battle
  const body = (n, up) => p.evaluate(([n, up]) => { const s = window.fishmon.scene(), o = window.fishmon.spot(0, 0), k = window.fishmon.spot(1, 0)[0] - o[0], w = Math.floor(innerWidth / k), h = Math.floor(innerHeight / k), mid = (v, max, half) => Math.round(Math.max(0, Math.min(max - half * 2, v - half))), { at } = s.folk[n]; return window.fishmon.spot(at.x * 16 + 8 - mid(s.px, s.b.cols * 16, w >> 1), at.y * 16 + 11 - up - mid(s.py - 8, s.b.rows.length * 16, h >> 1)); }, [n, up]), met = [];
  for (const [n, up, x, y] of [[1, 2, 14, 36], [1, 20, 21, 36], [2, 20, 29, 29], [2, 2, 28, 21]]) {
    await resave(p, 'return { walk: x }', { x, y, dir: 'down', area: 'pond' }); await tap('menu-Go fishing'); await wait('spots'); await p.waitForTimeout(150);
    await p.touchscreen.tap(...(await body(n, up))); await p.waitForTimeout(120); await p.waitForFunction(() => !window.fishmon.scene().walking); await wait('meet'); met.push(n); if (met.length === 1) { await p.waitForTimeout(400); await shot(`${name}-meet`); }
  }
  const both = !!(await at('fish')); await p.touchscreen.tap(...(await body(2, 8))); await wait('fight'); await tap('back'); await tap('meet'); await wait('fight'); await tap('back'); await wait('meet');
  ok(`${name}: walk up to someone on the map to battle them`, met.length === 4 && both && !t.errors.length, `${met} ${t.errors.slice(0, 3).join(' | ')}`);
  await t.cx.close();
}

/** Your own pond: find the heaviest bass, keep it safe, feed the others, sell the spares. */
async function home(br, name, size) {
  const t = await open(br, size), { p, tap, at, wait, shot } = t, KINDS = [['largemouth-bass', 9, 0.4, 0.8, 'pond'], ['largemouth-bass', 14, 0.7, 6.8, 'lake'], ['largemouth-bass', 6, 0.3, 0.4, 'pond'], ['smallmouth-bass', 11, 0.4, 1.2, 'creek'], ['common-carp', 8, 0.8, 9, 'pond'], ['common-carp', 7, 0.6, 4, 'pond'], ['bluegill', 5, 0.15, 0.1, 'pond'], ['great-white', 40, 4, 700, 'blue']];
  const fish = KINDS.map(([sp, lv, m, kg, from]) => ready([[sp, lv]], { m, kg, at: from })[0]), hits = () => p.evaluate(() => window.fishmon.scene().hits.map((o) => `${o.c.sp} ${o.c.kg}`));
  await tap('menu-Go fishing'); await tap('mine'); await wait('page-pond'); await shot(`${name}-empty`); await tap('page-team'); await tap('back');
  await resave(p, 'return { team: x.slice(0, 1), tank: x.slice(1), coins: 0 }', fish);
  await tap('menu-Go fishing'); await tap('mine'); await tap('page-pond'); await wait('swim-0'); await p.waitForTimeout(700); await shot(`${name}-pond`);
  const b = await at('swim-0'); await p.touchscreen.tap(b[0], b[1]); await wait('near'); const near = await p.evaluate(() => window.fishmon.scene().near.sp); await shot(`${name}-near`);
  await p.touchscreen.tap(...(await p.evaluate(() => { const s = window.fishmon.scene(); return window.fishmon.spot(90, s.fx.surf + 1); }))); await p.waitForFunction(() => window.fishmon.scene().crumbs.length > 0); await rate(p, 6); await p.waitForFunction(() => !window.fishmon.scene().crumbs.length, null, { timeout: 9000 }); await rate(p, 1);
  ok(`${name}: fish swim in your pond, can be looked at and fed`, !!near && !t.errors.length, `${near} ${t.errors.slice(0, 3).join(' | ')}`);
  await tap('page-list'); await tap('pick-kin'); await tap('kin-bass'); await shot(`${name}-kinds`); await tap('kin-largemouth-bass'); const bass = await hits(); await tap('fish-0-star'); await shot(`${name}-list`);
  await tap('pick-kin'); await tap('kin-any'); await tap('pick-at'); await tap('at-creek'); const creek = await hits(); await tap('pick-at'); await tap('at-any'); await tap('pick-sort'); await tap('sort-lv'); const lv = await hits(); await tap('pick-sort'); await tap('sort-lv'); const low = await hits(); await tap('pick-sort'); await tap('sort-kg');
  const a = await saved(p);
  ok(`${name}: find the fattest bass, sort, filter by water and keep one safe`, bass.join() === 'largemouth-bass 6.8,largemouth-bass 0.8,largemouth-bass 0.4' && creek.join() === 'smallmouth-bass 1.2' && lv[0] === 'great-white 700' && low.join() === [...lv].reverse().join() && a.tank.filter((c) => c.keep).map((c) => c.kg).join() === '6.8' && !t.errors.length, `${bass} / ${creek} / ${lv[0]} ${t.errors.slice(0, 3).join(' | ')}`);
  await tap('only-spare'); const spare = await hits(); await tap('old'); await wait('twice'); await shot(`${name}-sell`); await tap('sell'); const c = await saved(p); await tap('back'); await tap('only-all');
  await tap('fish-0'); await wait('move'); await shot(`${name}-story`); await tap('keep'); const safe = await p.waitForFunction(() => !window.fishmon.at('free'), null, { timeout: 3000 }).then(() => true, () => false); await tap('keep'); await tap('move'); await wait('page-team'); const d = await saved(p); await tap('page-team'); await tap('team-1-a'); await shot(`${name}-team`); await tap('team-0'); await tap('move'); await tap('back');
  const e = await saved(p);
  ok(`${name}: sell the spares and nothing else, move fish in and out of the team`, spare.join() === 'common-carp 4,largemouth-bass 0.4' && c.coins > 0 && c.tank.length === 5 && c.tank.some((q) => q.keep) && safe && d.team.length === 2 && e.team.length === 1 && e.tank.length === 5 && !t.errors.length, `${spare} / ${c.tank.length} left, ${c.coins} coins, team ${d.team.length} then ${e.team.length} ${t.errors.slice(0, 3).join(' | ')}`);
  // one at a time: for the shop, taken back, kept, and the rest for the shop
  const queue = () => p.evaluate(() => window.fishmon.scene().queue?.map((c) => c.sp) ?? null), pile = async () => (await saved(p)).tank.filter((q) => q.sell).length;
  await tap('mine'); await tap('page-sort'); await wait('sort-keep'); await p.waitForTimeout(700); const q0 = await queue(); await shot(`${name}-sort`);
  const sell = async () => { await tap('sort-sell'); if (await p.evaluate(() => !!window.fishmon.scene().sure)) { await p.waitForTimeout(120); await tap('sort-sell'); } }; // the only one of its kind takes a second tap
  await tap('sort-sell'); await p.waitForTimeout(120); const warned = (await pile()) === 0 && (await queue()).length === q0.length; await shot(`${name}-sort-sure`); await tap('sort-rest'); await wait('sort-done'); const r1 = await pile(); await shot(`${name}-sort-rest`); await tap('sort-undo'); const again = (await queue()).join() === q0.join();
  await sell(); const p1 = await pile(); await tap('sort-undo'); const p2 = await pile(), q2 = await queue(); await tap('sort-keep'); const star = (await saved(p)).tank.filter((q) => q.keep).length;
  for (let i = 1; i < q0.length; i++) { await p.waitForTimeout(250); await sell(); } await wait('sort-shop'); await p.waitForTimeout(300); await shot(`${name}-sorted`); const p3 = await pile(), before = (await saved(p)).coins; await tap('sort-shop'); await wait('sell'); await tap('sell'); await p.waitForTimeout(120); const held = (await saved(p)).coins === before; await shot(`${name}-sell-sure`); await tap('sell'); const f = await saved(p);
  ok(`${name}: sort the catch one by one or all at once, with a warning before the only one of a kind goes`, warned && r1 === 0 && again && held && q0.length > 1 && p1 === 1 && p2 === 0 && q2.join() === q0.join() && star === 2 && p3 === q0.length - 1 && f.coins > before && !f.tank.some((q) => q.sell) && !t.errors.length, `${q0.length} sorted, ${f.coins - before} coins, ${[warned, r1, again, held]} ${t.errors.slice(0, 3).join(' | ')}`);
  await t.cx.close();
}

/** The map: run to a place and fish it, then beat the rivals who stand in the way at the farm gate and at the broken bridge, watch the way open, and go on. */
async function overworld(br, name, size) {
  const t = await open(br, size), { p, tap, wait, shot } = t, me = () => p.evaluate(() => { const s = window.fishmon.scene(); return { area: s.area, spot: s.spot, x: s.me?.x, y: s.me?.y }; }), still = () => p.waitForFunction(() => window.fishmon.scene().walking === false), into = (id) => p.waitForFunction((x) => window.fishmon.scene().area === x && !window.fishmon.busy(), id, { timeout: 8000 });
  await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await tap('spot-pond'); await tap('place-pads'); await tap('place-dock'); await wait('cast'); // so that there is a save
  await resave(p, 'return { team: x, clock: 600 }', ready([['northern-pike', 60], ['largemouth-bass', 60], ['channel-catfish', 60]]));
  await tap('menu-Go fishing'); await tap('go-pads'); await still(); const pads = await me(); await shot(`${name}-pads`); await tap('fish'); await wait('cast'); const a = await saved(p); await tap('back'); await wait('fish'); const home = await me();
  ok(`${name}: a button runs to a place, and that is where you fish`, pads.spot === 'pads' && a.place.pond === 'pads' && home.x === pads.x && home.y === pads.y && !t.errors.length, t.errors.slice(0, 3).join(' | '));
  const shut = [];
  for (const id of ['pond', 'creek']) { // the button for the next area runs you up to the rival instead
    await tap('next'); await still(); await wait('meet'); shut.push((await me()).area); await shot(`${name}-${id}-rival`);
    await tap('meet'); await tap('fight'); await p.waitForTimeout(100); await rate(p, 60); await fight(t); await rate(p, 1); await learn(t, 'next'); await tap('next'); await p.waitForFunction((x) => window.fishmon.scene().gate > x, id === 'pond' ? 1.55 : 2.6); await shot(`${name}-${id}-opening`); await wait('next', 12000); await shot(`${name}-${id}-open`);
    if (id === 'pond') { await tap('next'); await into('creek'); await wait('next'); }
  }
  for (let i = 0; i < 7 && (await me()).area === 'creek'; i++) { await p.touchscreen.tap(size[0] * 0.96, size[1] * 0.5); await p.waitForTimeout(150); await p.waitForFunction(() => !window.fishmon.scene().walking); }
  await into('lake'); await wait('prev'); await shot(`${name}-lake`); const lake = await saved(p);
  ok(`${name}: every rival bars the way until they are beaten, then you walk on to the next water`, shut.join() === 'pond,creek' && lake.beat.pond === 1 && lake.beat.creek === 1 && lake.walk.area === 'lake' && !t.errors.length, t.errors.slice(0, 3).join(' | '));
  await t.cx.close();
}

/** Both roads from the town, as far as they go, and the builders at the end of them who point to the list of waters. */
async function roads(br, name, size, first, list) {
  const t = await open(br, size), { p, tap, wait, shot } = t, here = () => p.evaluate(() => window.fishmon.scene().area), beat = Object.fromEntries('pond creek lake pier trout rainy north frozen river swamp flats'.split(' ').map((k) => [k, 1])), team = ready([['northern-pike', 60], ['largemouth-bass', 60], ['channel-catfish', 60]]);
  await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await tap('spot-pond'); await tap('place-pads'); await tap('place-dock'); await wait('cast'); // so that there is a save
  await resave(p, 'return { ...x, clock: 600, walk: { area: "pier", x: 44, y: 14, dir: "right" } }', { team, beat });
  await tap('menu-Go fishing'); await wait('next-1'); await shot(`${name}-fork`);
  const seen = [];
  for (const id of list) { await tap(seen.length ? 'next' : first); await p.waitForFunction((x) => window.fishmon.scene().area === x && !window.fishmon.busy(), id, { timeout: 9000 }); await wait('prev', 9000); seen.push(await here()); await shot(`${name}-${id}`); }
  const last = list.at(-1), spot = { frozen: [40, 14], flats: [46, 12] }[last];
  await resave(p, 'return { walk: { area: x[0], x: x[1], y: x[2], dir: "right" }, spot: x[0] }', [last, ...spot]);
  await tap('menu-Go fishing'); await tap('meet'); await wait('all'); await shot(`${name}-builders`); await tap('stay'); await wait('meet'); await tap('meet'); await tap('all'); await wait('spot-pond');
  ok(`${name}: the road leads through ${list.length} waters, and the builders at its end send you to the list`, seen.join() === list.join() && !t.errors.length, `${seen} ${t.errors.slice(0, 3).join(' | ')}`);
  await t.cx.close();
}

/** Ice fishing: drill where the finder says, bob above a fish until it follows, strike and pull it through the hole. */
async function frozen(br, name, size) {
  const t = await open(br, size), { p, tap, at, wait, shot } = t, mid = [size[0] / 2, size[1] * 0.55], once = new Set();
  const sc = () => p.evaluate(() => { const s = window.fishmon.scene(), j = s.jig; return { phase: s.phase, msg: s.msg, j: j && { y: j.y, deep: j.deep, near: j.near, i: j.interest, fish: j.fish }, run: s.fight?.running, pull: s.fight?.tension }; });
  const still = async (n) => { if (once.has(n)) return; once.add(n); await rate(p, 0); await shot(`${name}-${n}`); await rate(p, 1); };
  await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await tap('spot-pond'); await tap('place-pads'); await tap('place-dock'); await wait('cast');
  await resave(p, 'return { ...x, clock: 600, spot: "frozen", place: { frozen: "huts" }, rod: 4, bait: "fly", tackle: [...s.tackle, "jig", "fly"], stock: { jig: 9, fly: 2 } }', { team: ready([['northern-pike', 60]]), beat: { pond: 1, creek: 1, lake: 1, pier: 1, trout: 1, rainy: 1, north: 1 } });
  await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await tap('spot-frozen'); await wait('cast'); const swapped = (await saved(p)).bait; let downs = 0, drills = 0, caught = false;
  for (const end = Date.now() + 60000; Date.now() < end && !caught;) {
    const s = await sc(); caught = !!(await at('keep')); if (caught) break;
    if (s.phase === 'idle') { if (await at('cast')) { await tap('cast'); downs++; } await p.waitForTimeout(120); }
    else if (s.phase === 'drill') { drills++; await p.mouse.move(...mid); await p.mouse.down(); await p.waitForTimeout(700); await still('drill'); await p.waitForFunction(() => window.fishmon.scene().phase !== 'drill', null, { timeout: 6000 }); await p.mouse.up(); }
    else if (s.phase === 'jig') { // bob until it is interested, then hold still in front of its nose
      let y = mid[1], bob = 0; await p.mouse.move(mid[0], y); await p.mouse.down();
      for (let q = s, t0 = Date.now(); q.phase === 'jig'; q = await sc()) { const { j } = q; if (j.i > 0.5) await still('jig'); const off = j.fish ? j.deep - j.y - 0.08 : 0, nb = j.near ? bob : Math.sin(((Date.now() - t0) / 1000) * 9) * 9; y += (j.near ? 0 : Math.max(-6, Math.min(6, off * 40))) + nb - bob; bob = nb; await p.mouse.move(mid[0], y); await p.waitForTimeout(25); }
      await p.mouse.up();
    } else if (s.phase === 'bite') { await p.mouse.down(); await p.waitForTimeout(60); await p.mouse.up(); await p.waitForTimeout(30); }
    else if (s.phase === 'fight') { await p.mouse.move(...mid); let down = false; for (let q = s; q.phase === 'fight'; q = await sc()) { const want = !q.run && q.pull < 0.7; if (want !== down) { down = want; await (down ? p.mouse.down() : p.mouse.up()); } await p.waitForTimeout(12); } if (down) await p.mouse.up(); }
    else await p.waitForTimeout(30);
  }
  await shot(`${name}-caught`); if (caught) { await tap('keep'); await tap('cast'); await p.waitForTimeout(300); drills += +((await sc()).phase === 'drill'); }
  const a = await saved(p);
  ok(`${name}: drill once, jig, strike and pull a fish through the ice; a fly stays in the box`, caught && drills === 1 && ['jig', 'worm'].includes(swapped) && a.holes.join() === 'huts' && a.team.concat(a.tank).some((f) => f.at === 'frozen') && !t.errors.length, `${downs} times down, ${drills} drilled, ${swapped} ${t.errors.slice(0, 3).join(' | ')}`);
  await t.cx.close();
}

async function streak(br) {
  const t = await open(br, [390, 844]), { p, tap, at, wait, shot } = t;
  await tap('menu-Battle modes'); await tap('mode-Streak');
  for (const i of [0, 1, 2]) await tap(`d-${i}-a`);
  await tap('go'); await wait('fight');
  await p.evaluate((team) => { const k = 'fishmon.streak.v1', s = JSON.parse(localStorage.getItem(k)); s.team = team; localStorage.setItem(k, JSON.stringify(s)); }, ready(READY));
  await p.reload(); await p.waitForFunction(() => window.fishmon?.scene());
  await tap('menu-Battle modes'); await tap('mode-Streak');
  let learned = 0, joined = 0, traded = 0, battles = 0;
  const end = Date.now() + 50000;
  while (Date.now() < end && battles < 3) {
    await rate(p, 1);
    if (await at('fight')) { await tap('fight'); await p.waitForTimeout(100); await rate(p, 60); await fight(t); await rate(p, 6); battles++; }
    for (let i = 0; i < 400; i++) { // new moves, new fish
      if (await p.evaluate(() => window.fishmon.busy())) { await p.waitForTimeout(20); continue; }
      if ((await at('fight')) || (await at('fresh'))) break;
      if (await at('no')) { learned++; await tap('old-0'); } else if (await at('ok')) { learned++; await tap('ok'); }
      else if (await at('swap-1-a')) { traded++; await tap('swap-1-a'); }
      else if (await at('j-0-a')) { if (!joined) await shot('offer'); joined++; await tap('j-0-a'); }
      else await p.waitForTimeout(40);
    }
    if (await at('fresh')) break;
  }
  await shot('streak');
  ok('streak: battles, new moves, new fish and trades', battles === 3 && learned > 0 && joined >= 3 && traded > 0 && !t.errors.length, `${battles} battles, ${learned} moves, ${joined} taken, ${traded} traded ${t.errors.slice(0, 3).join(' | ')}`);
  await t.cx.close();
}

/** The three ways to play: Discovery from the first cast, the logbook, tips from an angler, and the switch in the options to Open Water and back. */
async function modes(br, name, size) {
  const t = await open(br, size, { ask: true }), { p, tap, at, wait, shot } = t, errs = () => t.errors.slice(0, 3).join(' | ');
  await tap('menu-Go fishing'); await wait('way-open'); await p.waitForTimeout(700); await shot(`${name}-ask`); await tap('way-discovery'); await wait('spots'); await tap('back'); await tap('tile-waters'); await tap('spot-pond'); await wait('cast');
  const casts = await catchOne(t, name); await wait('keep'); await tap('keep'); await wait('cast'); const a = await saved(p), id = a.team[0]?.sp, page = a.log?.[id] ?? {};
  await tap('here'); await p.waitForTimeout(500); await shot(`${name}-log`); await tap(`f-${id}`); await p.waitForTimeout(400); await shot(`${name}-page`); await tap('back'); await tap('back');
  ok(`${name}: without help a fish is caught, and it goes in the logbook`, a.mode === 'discovery' && casts > 0 && page.bait?.worm === 1 && Object.keys(page.at).join().startsWith('pond/') && !t.errors.length, `${casts} casts, ${id} ${errs()}`);
  await resave(p, 'return { team: x }', ready(READY, { m: 0.5, kg: 1, at: 'pond' })); await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await tap('spot-pond'); await tap('rival'); await tap('duel-0'); await tap('fight'); await p.waitForTimeout(100); await rate(p, 60); await fight(t); await learn(t, 'fish'); await wait('fish'); await rate(p, 1); await p.waitForTimeout(400); await shot(`${name}-told`);
  const b = await saved(p), tips = Object.values(b.log).filter((q) => q.tip); await tap('fish'); await wait('cast'); await tap('back'); await tap('menu'); await tap('tile-home');
  ok(`${name}: somebody you beat tells you about a fish`, tips.length === 1 && !!tips[0].tip.who && tips[0].tip.spot === 'pond' && !t.errors.length, `${JSON.stringify(tips[0]?.tip)} ${errs()}`);
  await tap('menu-options'); await tap('HOW YOU PLAY2'); await p.waitForTimeout(150); await shot(`${name}-options`); await tap('back'); await wait('menu-Go fishing'); await p.waitForTimeout(300); await shot(`${name}-title`); await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await wait('spot-pond');
  const box = await at('spot-pond'); await p.mouse.move(box[0], size[1] / 2); for (let i = 0; i < 30 && !(await at('spot-deep')); i++) { await p.mouse.wheel(0, 260); await p.waitForTimeout(50); }
  await p.mouse.wheel(0, 900); await p.waitForTimeout(200); await shot(`${name}-all`); await tap('spot-deep'); await tap('tackle'); await tap('tab-LURE'); await tap('bait-glow'); await shot(`${name}-rig`); await tap('use'); await wait('cast'); const c = await saved(p); await tap('back'); await tap('menu'); await tap('tile-home');
  await tap('menu-options'); await tap('HOW YOU PLAY0'); await p.waitForTimeout(100); const d = await saved(p);
  ok(`${name}: open water opens it all, and going back brings back your own trip`, c.mode === 'open' && c.spot === 'deep' && c.bait === 'glow' && d.mode === 'guided' && d.spot === 'pond' && d.bait === b.bait && JSON.stringify([d.stock, d.beat, d.tackle, d.rod]) === JSON.stringify([b.stock, b.beat, b.tackle, b.rod]) && !t.errors.length, `${d.spot} ${d.bait} ${errs()}`);
  await t.cx.close();
}

/** Two saves side by side: neither knows of the other, the last one played is the one that opens, and one can be deleted. */
async function saves(br, name, size) {
  const t = await open(br, size), { p, tap, at, wait, shot } = t;
  const area = () => p.evaluate(() => window.fishmon.scene().area), get = (k) => p.evaluate((x) => JSON.parse(localStorage.getItem(x)), k);
  await shot(`${name}-new`);
  await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await tap('spot-pond'); await tap('place-pads'); await wait('cast'); // so that there is a save
  await p.evaluate(() => localStorage.setItem('fishmon.records.v1', JSON.stringify({ bluegill: { used: 1, beat: 0, caught: 2, m: 0.2, kg: 0.1 } })));
  await resave(p, 'return { team: x, clock: 2000, beat: { pond: 1, creek: 1 }, walk: { x: 11, y: 19, dir: "right", area: "lake" } }', ready(READY, { m: 0.5, kg: 1, at: 'pond' }));
  await wait('menu-Saves'); await p.waitForTimeout(600); await shot(`${name}-title`);
  await tap('menu-Saves'); await wait('slot-1'); await shot(`${name}-one`); await tap('slot-2'); await tap('way-guided'); await wait('mine'); const fresh = await area();
  await tap('back'); await tap('tile-waters'); await tap('spot-pond'); await wait('cast'); await tap('back'); await tap('menu'); await tap('tile-home'); await tap('menu-Saves'); await wait('drop-2'); await p.waitForTimeout(600); await shot(name);
  const second = await get('fishmon.2.angler.v1'), first = await saved(p);
  await p.reload(); await p.waitForFunction(() => window.fishmon?.scene()); await tap('menu-Go fishing'); await wait('mine'); const again = await area(); // the last one played
  await tap('back'); await tap('tile-home'); await tap('menu-Saves'); await tap('slot-1'); await wait('mine'); const back = await area();
  ok(`${name}: two saves side by side, and the game opens on the map`, fresh === 'pond' && again === 'pond' && back === 'lake' && !second.team.length && first.team.length === 3 && !t.errors.length, `${fresh} ${again} ${back} ${t.errors.slice(0, 3).join(' | ')}`);
  await tap('back'); await tap('tile-home'); await tap('menu-Saves'); await tap('drop-2'); await wait('erase'); await shot(`${name}-sure`); await tap('keep'); const kept = await get('fishmon.2.angler.v1'); await tap('drop-2'); await tap('erase'); await p.waitForTimeout(100);
  ok(`${name}: a save is deleted only when that is said twice`, !!kept && !(await get('fishmon.2.angler.v1')) && !(await at('drop-2')) && (await saved(p)).team.length === 3 && !!(await get('fishmon.records.v1')).bluegill && !t.errors.length);
  await t.cx.close();
}

/** From an old phone to a new one: the save is sent out as a file, and the code word it was put under brings it down. One half shares it, the other downloads it. */
async function moving(br, name, size) {
  const share = name.includes('portrait'), saves = async (t) => { await t.wait('menu-Saves'); await t.tap('menu-Saves'); await t.wait('code'); await t.p.waitForTimeout(400); };
  const raw = (p, n) => p.evaluate((n) => ['records', 'angler'].map((k) => localStorage.getItem(`fishmon.${n > 1 ? `${n}.` : ''}${k}.v1`)), n);
  const o = await open(br, size); await o.tap('menu-Go fishing'); await o.tap('back'); await o.tap('tile-waters'); await o.tap('spot-pond'); await o.wait('cast');
  await o.p.evaluate(() => localStorage.setItem('fishmon.records.v1', JSON.stringify({ walleye: { used: 1, beat: 0, caught: 2, m: 0.5, kg: 1 } })));
  await resave(o.p, 'return { team: x, clock: 57000, coins: 340, beat: { pond: 1, creek: 1 } }', ready([['walleye', 30], ['northern-pike', 28], ['largemouth-bass', 26]], { m: 0.5, kg: 1, at: 'pond' }));
  if (share) await o.p.evaluate(() => { navigator.canShare = () => true; navigator.share = async ({ files: [f] }) => { window.shared = { name: f.name, type: f.type, text: await f.text(), tap: navigator.userActivation.isActive }; }; });
  await saves(o); await o.shot(name); const own = await raw(o.p, 1), file = share ? null : o.p.waitForEvent('download'); await o.tap('file-1');
  let got; if (share) { await o.p.waitForFunction(() => window.shared); got = await o.p.evaluate(() => window.shared); } else { const d = await file; got = { name: d.suggestedFilename(), type: 'text/plain', text: fs.readFileSync(await d.path(), 'utf8'), tap: true }; }
  await o.p.waitForTimeout(200); await o.shot(`${name}-sent`); if (SHOTS) fs.writeFileSync(path.join(__dirname, '..', 'sheets', `${name}.txt`), got.text);
  ok(`${name}: a save is ${share ? 'shared' : 'downloaded'} as a file`, got.name === 'fishmon-save-1.txt' && got.type === 'text/plain' && got.tap && JSON.parse(got.text).save.angler.coins === 340 && (await raw(o.p, 1)).join() === own.join() && !o.errors.length, `${got.name} ${got.tap} ${o.errors.slice(0, 3).join(' | ')}`); await o.cx.close();
  const t = await open(br, size), { p, tap, at, wait, shot } = t, word = async (w) => { for (const c of w) await tap(`key-${c}`); await tap('look'); }; // the new phone, with a game just begun
  await p.route('**/codes/jimmy.txt?v=*', (q) => q.fulfill({ status: 200, contentType: 'text/plain', body: got.text }));
  await tap('menu-Go fishing'); await wait('mine'); await tap('back'); await tap('tile-home'); const was = await raw(p, 1); await saves(t);
  await tap('code'); await word('JIMY'); await p.waitForFunction(() => !window.fishmon.scene().busy); await p.waitForTimeout(100); await shot(`${name}-wrong`); const wrong = !!(await at('look')) && (await raw(p, 1)).join() === was.join(); t.errors.length = 0; // it says 404 out loud
  await tap('del'); await word('MY'); await wait('slot-1'); await p.waitForTimeout(500); await shot(`${name}-here`); await tap('slot-1'); await wait('mine'); const a = await saved(p), side = await raw(p, 2);
  ok(`${name}: the code word brings it to save 1 on another phone, and the game there moves over`, wrong && a.team.length === 3 && a.coins === 340 && JSON.parse((await raw(p, 1))[0]).walleye.caught === 2 && side[1] === was[1] && !t.errors.length, `${wrong} ${a.team.length} ${a.coins} ${side[1] === was[1]} ${t.errors.slice(0, 3).join(' | ')}`);
  await t.cx.close();
}

/** The code word PINCHY leads to a lobster: fought with everything you have, closed and reopened half-way, and your fish learn nothing from it. */
async function pinchy(br, name, size) {
  const t = await open(br, size), { p, tap, at, wait, shot } = t, go = async () => { await tap('menu-Saves'); await tap('code'); for (const c of 'PINCHY') await tap(`key-${c}`); await tap('look'); await wait('team'); };
  await go(); const alone = !(await at('fight')); await p.reload(); await p.waitForFunction(() => window.fishmon?.scene()); // nobody to fight with yet
  await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await tap('spot-pond'); await wait('cast');
  await resave(p, 'return { team: x, coins: 0 }', ready([['great-white', 100], ['blue-marlin', 100], ['taimen', 100], ['bluefin-tuna', 100], ['goliath-grouper', 100], ['northern-pike', 99]], { m: 0.5, kg: 1, at: 'pond', ...(size[0] > size[1] ? { iv: Array(6).fill(900) } : {}) })); // sideways with fish that can't lose, to see a win too
  await go(); await p.waitForTimeout(500); await shot(name); await tap('fight'); await p.waitForTimeout(1500); await shot(`${name}-intro`); await wait('tab-run', 20000); await p.waitForFunction(() => window.fishmon.scene().asking, null, { timeout: 20000 }); await shot(`${name}-battle`);
  await p.reload(); await p.waitForFunction(() => window.fishmon?.scene()); await tap('menu-Continue battle'); await p.waitForTimeout(100); await rate(p, 60); await fight(t); await rate(p, 1); await wait('again'); const a = await saved(p); await p.waitForTimeout(500); await shot(`${name}-done`);
  const won = !!a.pinchy; await tap('fish'); await wait('mine');
  ok(`${name}: a lobster behind a code word`, alone && (won || size[0] < size[1]) && a.team.at(-1).lv === 99 && (won ? a.coins === 500 : a.coins === 0) && !t.errors.length, `${won ? 'won' : 'lost'} ${a.coins} ${a.team.at(-1).lv} ${t.errors.slice(0, 3).join(' | ')}`);
  await t.cx.close();
}

/** One of the legends: only shown when its rival is beaten, fought with everything you have, and its trophy hangs at the pond. Then a picture of a big catch. */
async function legends(br, name, size) {
  const t = await open(br, size), { p, tap, at, wait, shot } = t, errs = () => t.errors.slice(0, 3).join(' | ');
  await tap('menu-Go fishing'); await wait('back'); await tap('back'); await tap('tile-legends'); await wait('back'); await p.waitForTimeout(300); const shy = !(await at('legend-duchess')); await shot(`${name}-dark`);
  await resave(p, 'return { team: x, beat: { pond: 1, creek: 1, lake: 1 }, coins: 0, tank: [] }', ready([['great-white', 58], ['northern-pike', 50], ['largemouth-bass', 50]], { m: 0.5, kg: 1, at: 'pond' }));
  await tap('menu-Go fishing'); await tap('back'); await tap('tile-legends'); await wait('legend-duchess'); const one = !(await at('legend-old-iron')); await p.waitForTimeout(300); await shot(`${name}-list`);
  await tap('legend-duchess'); await wait('fight'); await p.waitForTimeout(500); await shot(name); await tap('fight'); await p.waitForTimeout(100); await rate(p, 60); await fight(t); await rate(p, 1); await learn(t, 'all'); const won = !!(await at('hang')), a = await saved(p); await p.waitForTimeout(700); await shot(`${name}-won`);
  if (won) { await tap('hang'); await wait('rack'); await p.waitForTimeout(500); await shot(`${name}-rack`); await tap('rack'); await wait('legend-duchess'); }
  ok(`${name}: a legend is fought from the menu and its trophy hangs at the pond`, shy && one && won && a.legends?.duchess === 1 && a.coins > 0 && !t.errors.length, `${shy} ${one} ${won} ${a.coins} ${errs()}`);
  await p.reload(); await p.waitForFunction(() => window.fishmon?.scene()); await tap('menu-Go fishing'); await tap('back'); await tap('tile-waters'); await tap('spot-lake'); await wait('cast');
  await p.evaluate(() => { const s = window.fishmon.scene(), c = JSON.parse(JSON.stringify(s.a.team[2])); Object.assign(c, { m: 0.9, kg: 8.2, at: 'lake' }); s.c = c; s.phase = 'land'; s.pt = 0.79; });
  await p.waitForTimeout(900); await shot(`${name}-smile`); await wait('album'); await p.waitForTimeout(500); await shot(`${name}-photo`); await tap('album'); await tap('keep'); await wait('cast'); const b = await saved(p);
  await tap('back'); await tap('menu'); await tap('tile-photos'); await wait('photo-0'); await p.waitForTimeout(400); await shot(`${name}-album`); await tap('photo-0'); await p.waitForTimeout(300); await shot(`${name}-large`); await tap('close'); await wait('photo-0');
  ok(`${name}: a big catch has its picture taken, and it is in the album`, b.photos?.length === 1 && b.photos[0].m === 0.9 && b.team.length === 4 && !t.errors.length, errs());
  await t.cx.close();
}

async function offline(br) {
  const t = await open(br, [390, 844], { sw: true }), { p, cx, tap, wait } = t;
  await p.waitForFunction(async () => (await navigator.serviceWorker.ready).active?.state === 'activated');
  await cx.setOffline(true);
  await p.reload(); await p.waitForFunction(() => window.fishmon?.scene());
  await tap('menu-Battle modes'); await tap('mode-Quick battle'); await tap('battle'); await rate(p, 60);
  await fight(t, 1);
  ok('offline: opens and battles with no connection', true);
  const m = await p.evaluate(() => fetch('./manifest.webmanifest').then((r) => r.json()));
  ok('installable: name, icons and start page', m.name === 'Fishmon' && m.icons.length === 3 && m.display === 'fullscreen');
  await cx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('No build found. Run: npm run build'); process.exit(1); }
  await new Promise((r) => server.listen(0, r));
  const br = await chromium.launch(), t0 = Date.now(), jobs = { 'pinchy-portrait': () => pinchy(br, 'pinchy-portrait', [390, 844]), 'pinchy-landscape': () => pinchy(br, 'pinchy-landscape', [844, 390]), 'pinchy-small': () => pinchy(br, 'pinchy-small', [320, 568]), 'moving-portrait': () => moving(br, 'moving-portrait', [390, 844]), 'moving-landscape': () => moving(br, 'moving-landscape', [844, 390]), 'moving-small': () => moving(br, 'moving-small', [320, 568]), 'legends-portrait': () => legends(br, 'legends-portrait', [390, 844]), 'legends-landscape': () => legends(br, 'legends-landscape', [844, 390]), 'legends-small': () => legends(br, 'legends-small', [320, 568]), portrait: () => pages(br, 'portrait', [390, 844]), landscape: () => pages(br, 'landscape', [844, 390]), small: () => pages(br, 'small', [320, 568]), 'quick-portrait': () => quick(br, 'quick-portrait', [390, 844]), 'quick-landscape': () => quick(br, 'quick-landscape', [844, 390]), 'fishing-portrait': () => fishing(br, 'fishing-portrait', [390, 844]), 'fishing-landscape': () => fishing(br, 'fishing-landscape', [844, 390]), 'waters-portrait': () => waters(br, 'waters-portrait', [390, 844]), 'waters-landscape': () => waters(br, 'waters-landscape', [844, 390]), 'lure-portrait': () => lure(br, 'lure-portrait', [390, 844]), 'lure-landscape': () => lure(br, 'lure-landscape', [844, 390]), 'pond-portrait': () => home(br, 'pond-portrait', [390, 844]), 'pond-landscape': () => home(br, 'pond-landscape', [844, 390]), 'map-portrait': () => overworld(br, 'map-portrait', [390, 844]), 'map-landscape': () => overworld(br, 'map-landscape', [844, 390]), 'roads-portrait': () => roads(br, 'roads-portrait', [390, 844], 'next', ['trout', 'rainy', 'north', 'frozen']), 'roads-landscape': () => roads(br, 'roads-landscape', [844, 390], 'next-1', ['river', 'swamp', 'flats']), 'ice-portrait': () => frozen(br, 'ice-portrait', [390, 844]), 'ice-landscape': () => frozen(br, 'ice-landscape', [844, 390]), 'net-portrait': () => net(br, 'net-portrait', [390, 844]), 'net-landscape': () => net(br, 'net-landscape', [844, 390]), 'dive-portrait': () => dive(br, 'dive-portrait', [390, 844], 'reef', 'garden'), 'dive-landscape': () => dive(br, 'dive-landscape', [844, 390], 'deep', 'fall'), 'modes-portrait': () => modes(br, 'modes-portrait', [390, 844]), 'modes-landscape': () => modes(br, 'modes-landscape', [844, 390]), 'saves-portrait': () => saves(br, 'saves-portrait', [390, 844]), 'saves-landscape': () => saves(br, 'saves-landscape', [844, 390]), 'saves-small': () => saves(br, 'saves-small', [320, 568]), streak: () => streak(br), offline: () => offline(br) };
  await Promise.all(Object.entries(jobs).filter(([n]) => !only.length || only.includes(n)).map(([n, f]) => f().catch((e) => ok(n, false, e.message.split('\n')[0]))));
  await br.close(); server.close();
  console.log(`${failed ? `${failed} failed` : 'all passed'} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  process.exit(failed ? 1 : 0);
})();
