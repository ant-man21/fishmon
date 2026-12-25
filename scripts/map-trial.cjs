// Pictures of the map in the look that is on trial (src/gfx/painted.ts), in the
// real game with its buttons and people. The game itself does not use that look.
//   node scripts/map-trial.cjs [--wide] [--bright] [--hand] [--clock=1150] pond:12,20 creek:13,14 pier:20,14
// An area, and the tile to stand on. Paints sheets/trial-*.png. Only the farm
// pond, the creek and the pier have everything they need so far. --hand shows the
// farm pond laid out by hand (src/gfx/farm.ts).
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const has = (k) => process.argv.includes(`--${k}`), clock = +(process.argv.find((a) => a.startsWith('--clock='))?.split('=')[1] ?? 700), list = process.argv.slice(2).filter((a) => !a.startsWith('-')), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'sheets');
(async () => {
  const { createServer } = await import('vite'), web = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0 } }); await web.listen();
  const br = await chromium.launch(), p = await br.newPage({ viewport: has('wide') ? { width: 844, height: 390 } : { width: 390, height: 844 }, deviceScaleFactor: 2 }), errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(`http://localhost:${web.httpServer.address().port}/`); await p.waitForFunction(() => window.fishmon?.scene()); fs.mkdirSync(OUT, { recursive: true });
  await p.evaluate(async ([bright, hand]) => {
    const { trial, LIGHT } = await import('/src/gfx/land.ts'), Q = await import('/src/gfx/painted.ts'), lands = {}, pics = new Map(); if (bright) Object.assign(Q.PAINT, Q.BRIGHT);
    trial.still = true;
    const { FARM, farmThing } = await import('/src/gfx/farm.ts'), { AREA, board } = await import('/src/data/world.ts'), { stageOf } = await import('/src/scenes/world.ts'), mine = (b) => (hand && b.area.id === 'pond' ? FARM : undefined);
    if (hand) for (const open of [false, true]) { const b = board('pond', open); b.rows = FARM.rows; AREA.pond.people = [{ x: 11, y: 23, dir: 'right' }, { x: 14, y: 36, dir: 'up' }, { x: 27, y: 23, dir: 'left' }]; const { items } = stageOf(b); items.length = 0; for (let y = 0; y < b.rows.length; y += 2) for (let x = 0; x < b.cols; x += 2) if (b.rows[y][x] === 'T') items.push({ kind: 'T', x, y, v: 0, foot: y * 16 + 30 }); for (const q of FARM.props) items.push({ kind: q.kind.length > 1 ? '@' + q.kind : q.kind, x: (q.x - 8) / 16, y: (q.y - 16) / 16, v: q.v, foot: q.y + q.over - ('l' === q.kind ? 14 : 0) }); items.sort((p, q) => p.foot - q.foot); }
    trial.land = (b, time) => { const k = b.area.id + b.open + time, G = LIGHT[time]; if (!lands[k]) { const r = Q.scene(b, Q.PAINT, mine(b)); lands[k] = { ground: r.ground.canvas(G), deep: r.deep.canvas(G), foam: r.foam.map((f) => f.canvas(G)) }; } return lands[k]; };
    trial.thing = (kind, x, y, v, time) => { const lit = time === 'night' || time === 'dusk', s = kind[0] === '@' ? farmThing(kind.slice(1), v, Math.floor(performance.now() / 480), lit) : hand && kind === 'T' ? wild(x, y) : Q.piece(kind, x, y, v, lit, Q.PAINT, hand); if (!s) return null; if (!pics.has(s)) pics.set(s, {}); return (pics.get(s)[time] ??= s.canvas(LIGHT[time])); };
    const woods = new Map(), wild = (x, y) => { const n = Math.floor(Q.cell(x, y, 60) * 48); if (!woods.has(n)) woods.set(n, Q.wildTree(n)); return woods.get(n); };
  }, [has('bright'), has('hand')]);
  for (const it of list.length ? list : ['pond:12,20', 'creek:13,14', 'pier:20,14']) {
    const [area, at] = it.split(':'), [x, y] = at.split(',').map(Number);
    await p.evaluate(async ([area, x, y, clock]) => {
      const { trial } = await import('/src/gfx/land.ts'), { deepest } = await import('/src/gfx/painted.ts'), { loadAngler, saveAngler } = await import('/src/save.ts'), { WorldScene } = await import('/src/scenes/world.ts'), { AREAS } = await import('/src/data/world.ts'), a = loadAngler();
      trial.fish = deepest(area); a.spot = area; a.clock = clock; for (const q of AREAS) a.beat[q.id] = 1; a.walk = { area, x, y, dir: 'down' }; saveAngler(a); window.fishmon.go(new WorldScene());
    }, [area, x, y, clock]);
    await p.waitForTimeout(6000); await p.screenshot({ path: path.join(OUT, `trial-${area}${has('hand') ? '-hand' : ''}${has('wide') ? '-wide' : ''}${clock === 700 ? '' : `-${clock}`}.png`) });
  }
  await br.close(); await web.close(); if (errors.length) { console.log(errors); process.exit(1); } console.log('ok');
})();
