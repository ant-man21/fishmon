// Pictures of the map in the look that is on trial (src/gfx/painted.ts), in the
// real game with its buttons and people. The game itself does not use that look.
//   node scripts/map-trial.cjs [--wide] [--bright] [--clock=1150] pond:12,20 creek:13,14 pier:20,14
// An area, and the tile to stand on. Paints sheets/trial-*.png. Only the farm
// pond, the creek and the pier have everything they need so far.
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const has = (k) => process.argv.includes(`--${k}`), clock = +(process.argv.find((a) => a.startsWith('--clock='))?.split('=')[1] ?? 700), list = process.argv.slice(2).filter((a) => !a.startsWith('-')), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'sheets');
(async () => {
  const { createServer } = await import('vite'), web = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0 } }); await web.listen();
  const br = await chromium.launch(), p = await br.newPage({ viewport: has('wide') ? { width: 844, height: 390 } : { width: 390, height: 844 }, deviceScaleFactor: 2 }), errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(`http://localhost:${web.httpServer.address().port}/`); await p.waitForFunction(() => window.fishmon?.scene()); fs.mkdirSync(OUT, { recursive: true });
  await p.evaluate(async (bright) => {
    const { trial, LIGHT } = await import('/src/gfx/land.ts'), Q = await import('/src/gfx/painted.ts'), lands = {}, pics = new Map(); if (bright) Object.assign(Q.PAINT, Q.BRIGHT);
    trial.still = true;
    trial.land = (b, time) => { const k = b.area.id + b.open + time, G = LIGHT[time]; if (!lands[k]) { const r = Q.scene(b); lands[k] = { ground: r.ground.canvas(G), deep: r.deep.canvas(G), foam: r.foam.map((f) => f.canvas(G)) }; } return lands[k]; };
    trial.thing = (kind, x, y, v, time) => { const s = Q.piece(kind, x, y, v, time === 'night' || time === 'dusk'); if (!s) return null; if (!pics.has(s)) pics.set(s, {}); return (pics.get(s)[time] ??= s.canvas(LIGHT[time])); };
  }, has('bright'));
  for (const it of list.length ? list : ['pond:12,20', 'creek:13,14', 'pier:20,14']) {
    const [area, at] = it.split(':'), [x, y] = at.split(',').map(Number);
    await p.evaluate(async ([area, x, y, clock]) => {
      const { trial } = await import('/src/gfx/land.ts'), { deepest } = await import('/src/gfx/painted.ts'), { loadAngler, saveAngler } = await import('/src/save.ts'), { WorldScene } = await import('/src/scenes/world.ts'), { AREAS } = await import('/src/data/world.ts'), a = loadAngler();
      trial.fish = deepest(area); a.spot = area; a.clock = clock; for (const q of AREAS) a.beat[q.id] = 1; a.walk = { area, x, y, dir: 'down' }; saveAngler(a); window.fishmon.go(new WorldScene());
    }, [area, x, y, clock]);
    await p.waitForTimeout(6000); await p.screenshot({ path: path.join(OUT, `trial-${area}.png`) });
  }
  await br.close(); await web.close(); if (errors.length) { console.log(errors); process.exit(1); } console.log('ok');
})();
