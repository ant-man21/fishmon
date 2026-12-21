// Plays the built game in a real browser, by tapping: every page, a full quick
// battle (closed and reopened half-way), a streak with evolutions, and offline.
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
const YOUNG = [['bluegill', 15], ['firemouth', 15], ['brook-trout', 15]];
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
  await tap('menu-Fishdex'); await tap('f-SALT'); await tap('f-ALL'); await tap('dex-bluegill'); await tap('tab-STATS'); await tap('tab-MOVES'); await tap('tab-INFO'); await tap('turn'); await tap('next'); await shot(`${name}-entry`); await tap('back'); await tap('back');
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
    } else if (s === 'switch') { for (let i = 0; i < 6; i++) if (await at(`mon-${i}-a`)) { await tap(`mon-${i}-a`); break; } }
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

async function streak(br) {
  const t = await open(br, [390, 844]), { p, tap, at, wait, shot } = t;
  await tap('menu-Streak');
  for (const i of [0, 1, 2]) await tap(`d-${i}-a`);
  await tap('go'); await wait('fight');
  // three fish a whisker away from evolving, so evolution and move learning must happen
  await p.evaluate((y) => { window.young = y; }, YOUNG);
  await p.evaluate(() => { const k = 'fishmon.streak.v1', s = JSON.parse(localStorage.getItem(k)); s.team.forEach((m, i) => { const [sp, lv] = window.young[i]; Object.assign(m, { sp, lv, xp: lv ** 3 + (((lv + 1) ** 3 - lv ** 3) * 0.99 | 0), iv: [31, 31, 31, 31, 31, 31 - i], hp: 100 }); }); localStorage.setItem(k, JSON.stringify(s)); });
  await p.reload(); await p.waitForFunction(() => window.fishmon?.scene());
  await tap('menu-Streak');
  let evolved = 0, learned = 0, joined = 0, battles = 0;
  const end = Date.now() + 50000;
  while (Date.now() < end && battles < 3) {
    await rate(p, 1);
    if (await at('fight')) { await tap('fight'); await p.waitForTimeout(100); await rate(p, 60); await fight(t); battles++; }
    for (let i = 0; i < 400; i++) { // evolutions, new moves, new friends
      if (await p.evaluate(() => window.fishmon.busy())) { await p.waitForTimeout(20); continue; }
      if ((await at('fight')) || (await at('fresh'))) break;
      const evo = await p.evaluate(() => window.fishmon.scene().stage);
      if (evo === 'change' && !evolved) { await shot('evolving'); }
      if (evo === 'after') { evolved++; await shot('evolved'); await p.waitForTimeout(150); await p.touchscreen.tap(195, 300); await p.waitForTimeout(500); }
      else if (await at('no')) { learned++; await tap('old-0'); } else if (await at('ok')) { learned++; await tap('ok'); }
      else if (await at('j-0-a')) { joined++; await tap('j-0-a'); }
      else { await rate(p, 6); await p.waitForTimeout(40); }
    }
    if (await at('fresh')) break;
  }
  await shot('streak');
  ok('streak: battles, evolution, new moves and new fish', battles > 0 && evolved >= 3 && learned > 0 && joined > 0 && !t.errors.length, `${battles} battles, ${evolved} evolved, ${learned} moves, ${joined} joined ${t.errors.slice(0, 3).join(' | ')}`);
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
  const br = await chromium.launch(), t0 = Date.now(), jobs = { portrait: () => pages(br, 'portrait', [390, 844]), landscape: () => pages(br, 'landscape', [844, 390]), small: () => pages(br, 'small', [320, 568]), 'quick-portrait': () => quick(br, 'quick-portrait', [390, 844]), 'quick-landscape': () => quick(br, 'quick-landscape', [844, 390]), streak: () => streak(br), offline: () => offline(br) };
  await Promise.all(Object.entries(jobs).filter(([n]) => !only.length || only.includes(n)).map(([n, f]) => f().catch((e) => ok(n, false, e.message.split('\n')[0]))));
  await br.close(); server.close();
  console.log(`${failed ? `${failed} failed` : 'all passed'} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  process.exit(failed ? 1 : 0);
})();
