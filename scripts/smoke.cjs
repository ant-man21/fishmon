// Plays the built game in a real browser, by tapping: every page, catching a fish
// and beating a rival, a full quick battle (closed and reopened half-way), a
// streak with new moves and trades, and offline.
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
  const at = (id) => p.evaluate((x) => window.fishmon.at(x), id);
  const wait = async (id, ms = 8000) => { const end = Date.now() + ms; for (;;) { const b = await at(id); if (b && !(await p.evaluate(() => window.fishmon.busy()))) return b; if (Date.now() > end) throw new Error(`no button "${id}" on ${await p.evaluate(() => window.fishmon.scene().constructor.name)}`); await p.waitForTimeout(25); } };
  const tap = async (id) => { const b = await wait(id); await p.touchscreen.tap(b[0], b[1]); await p.waitForTimeout(60); };
  const shot = async (n) => { if (SHOTS) { fs.mkdirSync('sheets', { recursive: true }); await p.screenshot({ path: `sheets/smoke-${n}.png` }); } };
  return { cx, p, errors, at, wait, tap, shot };
}

async function pages(br, name, size) {
  const t = await open(br, size), { tap, p, wait, shot } = t;
  await wait('menu-Fishdex'); await shot(`${name}-title`);
  await tap('menu-Fishdex'); await tap('f-SALT'); await tap('f-ALL'); await tap('dex-bluegill'); await tap('tab-CATCH'); await shot(`${name}-catch-tab`); await tap('tab-STATS'); await tap('tab-MOVES'); await tap('tab-INFO'); await tap('turn'); await tap('next'); await shot(`${name}-entry`); await tap('back'); await tap('back');
  await tap('menu-Go fishing'); await wait('spots'); await p.waitForTimeout(500); await shot(`${name}-map`); await tap('spots'); await shot(`${name}-spots`); await tap('spot-pond'); await tap('tackle'); await shot(`${name}-tackle`); await tap('size-2'); ok(`${name}: choose a large lure`, await p.evaluate(() => JSON.parse(localStorage.getItem('fishmon.angler.v1')).size) === 2); await tap('size-1'); await tap('bait-cricket'); await tap('time'); await tap('until-dusk'); await shot(`${name}-water`); await tap('here'); await tap('f-bluegill'); await tap('back'); await tap('back'); await tap('rival'); await shot(`${name}-rival`); await tap('team'); await tap('back'); await tap('back'); await tap('back'); await tap('mine'); await tap('back'); await tap('back');
  await tap('menu-types'); await tap('t-LUMEN'); await tap('back');
  await tap('menu-options'); await tap('BATTLE SPEED2'); await tap('MUSIC1'); await tap('back');
  await tap('menu-Quick battle'); await tap('FISH EACH-6'); await tap('mine-1'); await tap('swap'); await tap('back'); await tap('mine-2-a'); await tap('reroll'); await shot(`${name}-setup`); await tap('back');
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
  await tap('menu-Quick battle'); await tap('battle'); await rate(p, 60);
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

/** Catch a fish by playing it properly, then beat the first rival and move on to the next spot. */
/** Casts until a fish is landed: waits for bait, works a lure the way its button says, strikes and plays the fish. */
async function catchOne(t, name) {
  const { p, tap, wait, shot } = t;
  const sc = () => p.evaluate(() => { const s = window.fishmon.scene(); return { phase: s.phase, cue: s.work?.cue.do, near: s.work?.interest ?? 0, run: s.fight?.running, pull: s.fight?.tension }; });
  let casts = 0, seen = false;
  for (const end = Date.now() + 60000; Date.now() < end;) {
    const b = await wait('cast'); // the same button casts, works the lure, strikes and reels
    await tap('cast'); casts++;
    let down = false, last = 0;
    const press = async (want) => { if (want !== down) { down = want; await (want ? p.mouse.down() : p.mouse.up()); } };
    await p.mouse.move(b[0], b[1]);
    for (let s = await sc(); s.phase !== 'idle' && s.phase; s = await sc()) {
      if (s.phase === 'work') {
        if (s.near > 0.6 && !seen) { seen = true; await rate(p, 0); await shot(`${name}-lure`); await rate(p, 1); }
        if (s.cue === 'tap') { if (Date.now() - last > 220) { await press(true); await p.waitForTimeout(30); await press(false); last = Date.now(); } } else await press(s.cue === 'hold');
      } else if (s.phase === 'bite') { await press(false); await p.waitForTimeout(30); await press(true); await p.waitForFunction(() => window.fishmon.scene().phase !== 'bite'); } else if (s.phase === 'fight') await press(!s.run && s.pull < 0.7);
      await p.waitForTimeout(10);
    }
    await press(false);
    if (await wait('keep', 1500).then(() => true, () => false)) return casts;
  }
  return 0;
}

async function fishing(br, name, size) {
  const t = await open(br, size), { p, tap, at, wait, shot } = t;
  await tap('menu-Go fishing'); await wait('spots');
  const me = () => p.evaluate(() => { const s = window.fishmon.scene(); return s.me && { x: s.me.x, y: s.me.y, spot: s.spot }; }), from = await me();
  for (let i = 0; i < 4 && (await me()).spot !== 'pond'; i++) { // towards the pond, which is off the screen at first when it lies on its side
    await p.touchscreen.tap(size[0] * (size[0] > size[1] ? 0.6 : 0.75), size[1] * (size[0] > size[1] ? 0.92 : 0.72)); await p.waitForTimeout(100);
    await p.waitForFunction(() => !window.fishmon.scene().walking);
  }
  await wait('fish'); const shore = await me(); await shot(`${name}-shore`); await tap('fish'); await wait('cast'); await tap('back'); await wait('fish'); const home = await me();
  ok(`${name}: walk to the pond, fish there and come back to the same place`, Math.hypot(shore.x - from.x, shore.y - from.y) > 3 && shore.spot === 'pond' && home.x === shore.x && home.y === shore.y && !t.errors.length, `${shore.x},${shore.y}`);
  await tap('fish');
  const casts = await catchOne(t, name), caught = casts > 0;
  await p.waitForTimeout(700); await shot(`${name}-caught`); await tap('keep'); await wait('cast');
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('fishmon.angler.v1')));
  const a = await saved(), rec = await p.evaluate(() => JSON.parse(localStorage.getItem('fishmon.records.v1')));
  ok(`${name}: a fish bites, fights, is landed and kept`, caught && a.team.length === 1 && rec[a.team[0].sp].caught >= 1 && !t.errors.length, `${casts} casts ${t.errors.slice(0, 3).join(' | ')}`);
  await p.evaluate((team) => { const k = 'fishmon.angler.v1', s = JSON.parse(localStorage.getItem(k)); s.team = team; localStorage.setItem(k, JSON.stringify(s)); }, ready(READY, { m: 0.5, kg: 2, at: 'pond' }));
  await p.reload(); await p.waitForFunction(() => window.fishmon?.scene());
  await tap('menu-Go fishing'); await tap('spots'); await tap('spot-creek'); await tap('rival'); await tap('fight'); await p.waitForTimeout(100); await rate(p, 60);
  await fight(t); await rate(p, 1);
  let learned = 0;
  for (const end = Date.now() + 15000; Date.now() < end && !(await at('next'));) { if (await p.evaluate(() => window.fishmon.busy())) { await p.waitForTimeout(20); continue; } if (await at('no')) { learned++; await tap('old-0'); } else if (await at('ok')) { learned++; await tap('ok'); } await p.waitForTimeout(40); }
  await shot(`${name}-won`); await tap('next'); await wait('cast');
  const z = await saved();
  ok(`${name}: beating a rival teaches moves, gives tackle and opens the next spot`, z.beat.creek === 1 && z.spot === 'lake' && z.tackle.includes('plastic') && learned > 0 && !t.errors.length, `${learned} moves ${t.errors.slice(0, 3).join(' | ')}`);
  const lure = size[0] > size[1] ? 'spinner' : 'jerk';
  await p.evaluate((bait) => { const k = 'fishmon.angler.v1', s = JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify({ ...s, bait, spot: 'lake', clock: 390, beat: { pond: 1, creek: 1 } })); }, lure);
  await p.reload(); await p.waitForFunction(() => window.fishmon?.scene());
  await tap('menu-Go fishing'); await tap('spots'); await tap('spot-lake');
  const n = await catchOne(t, name);
  ok(`${name}: a lure (${lure}) worked the right way catches a fish`, n > 0 && !t.errors.length, `${n} casts ${t.errors.slice(0, 3).join(' | ')}`);
  await t.cx.close();
}

async function streak(br) {
  const t = await open(br, [390, 844]), { p, tap, at, wait, shot } = t;
  await tap('menu-Streak');
  for (const i of [0, 1, 2]) await tap(`d-${i}-a`);
  await tap('go'); await wait('fight');
  await p.evaluate((team) => { const k = 'fishmon.streak.v1', s = JSON.parse(localStorage.getItem(k)); s.team = team; localStorage.setItem(k, JSON.stringify(s)); }, ready(READY));
  await p.reload(); await p.waitForFunction(() => window.fishmon?.scene());
  await tap('menu-Streak');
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

async function offline(br) {
  const t = await open(br, [390, 844], { sw: true }), { p, cx, tap, wait } = t;
  await p.waitForFunction(async () => (await navigator.serviceWorker.ready).active?.state === 'activated');
  await cx.setOffline(true);
  await p.reload(); await p.waitForFunction(() => window.fishmon?.scene());
  await tap('menu-Quick battle'); await tap('battle'); await rate(p, 60);
  await fight(t, 1);
  ok('offline: opens and battles with no connection', true);
  const m = await p.evaluate(() => fetch('./manifest.webmanifest').then((r) => r.json()));
  ok('installable: name, icons and start page', m.name === 'Fishmon' && m.icons.length === 3 && m.display === 'fullscreen');
  await cx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('No build found. Run: npm run build'); process.exit(1); }
  await new Promise((r) => server.listen(0, r));
  const br = await chromium.launch(), t0 = Date.now(), jobs = { portrait: () => pages(br, 'portrait', [390, 844]), landscape: () => pages(br, 'landscape', [844, 390]), small: () => pages(br, 'small', [320, 568]), 'quick-portrait': () => quick(br, 'quick-portrait', [390, 844]), 'quick-landscape': () => quick(br, 'quick-landscape', [844, 390]), 'fishing-portrait': () => fishing(br, 'fishing-portrait', [390, 844]), 'fishing-landscape': () => fishing(br, 'fishing-landscape', [844, 390]), streak: () => streak(br), offline: () => offline(br) };
  await Promise.all(Object.entries(jobs).filter(([n]) => !only.length || only.includes(n)).map(([n, f]) => f().catch((e) => ok(n, false, e.message.split('\n')[0]))));
  await br.close(); server.close();
  console.log(`${failed ? `${failed} failed` : 'all passed'} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  process.exit(failed ? 1 : 0);
})();
