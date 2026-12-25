// Plays the show of every move, from both sides, and checks that it ends in good
// time, puts everything back. Every frame is drawn, so one that never comes back shows up as a hang. With --shots it also paints
// sheets/moves-*.png, six moments of each move.
//   node scripts/moves.cjs [--shots] [--side] [--at=reef] [--fish=largemouth-bass,northern-pike] [move…]
// --side is a phone held sideways. Runs on the sources with vite, no build needed.
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d, has = (k) => process.argv.includes(`--${k}`), only = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'sheets'), PAGES = 4;

(async () => {
  const { createServer } = await import('vite'), web = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0 } }); await web.listen();
  const url = `http://localhost:${web.httpServer.address().port}/`, errors = [], notes = [];
  const brs = [], page = async () => { const br = await chromium.launch(); brs.push(br); const p = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); p.on('pageerror', (e) => errors.push(e.message)); await p.goto(url); await p.waitForFunction(() => window.fishmon); return p; };
  const first = await page(), names = await first.evaluate(async () => Object.keys((await import('/src/data/moves.ts')).MOVES)), odd = only.filter((x) => !names.includes(x)), all = only.length ? only : names;
  if (odd.length) { console.log(`No such move: ${odd.join(', ')}`); process.exit(1); }
  const jobs = []; for (const side of [0, 1]) for (let i = 0; i < all.length; i += 14) jobs.push({ side, ids: all.slice(i, i + 14), n: i / 14 });
  if (has('shots')) fs.mkdirSync(OUT, { recursive: true });
  const work = async (p) => {
    for (let j; (j = jobs.shift());) {
      const [pic, res] = await p.evaluate(async ({ ids, side, arena, wide, fish, shots }) => {
        const { Stage } = await import('/src/scenes/stage.ts'), { MOVES } = await import('/src/data/moves.ts'), { ready, warm } = await import('/src/gfx/sprites.ts'), { canvas, g } = await import('/src/gfx/ui.ts');
        window.fishmon.go({ frame() {} }); await new Promise((r) => setTimeout(r, 200));
        const st = new Stage(arena), W = wide ? 306 : 234, H = wide ? 190 : 310, [A, B] = fish; Object.assign(st, { w: W, h: H, top: 0 });
        warm(A, 'back'); warm(B, 'front'); while (!ready(A, 'back') || !ready(B, 'front')) await new Promise((r) => setTimeout(r, 30));
        const clean = () => { canvas.width = W; canvas.height = H; g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; }; clean(); st.draw(); await new Promise((r) => setTimeout(r, 900)); clean();
        const Q = [0.12, 0.3, 0.46, 0.62, 0.78, 0.92], out = document.createElement('canvas'), o = out.getContext('2d'); out.width = W * Q.length; out.height = (H + 2) * ids.length;
        const play = (id, look) => { // look(i) after every step
          const f = new Stage(arena); st.a[0] = Object.assign(f.a[0], { id: A, on: true }); st.a[1] = Object.assign(f.a[1], { id: B, on: true }); Object.assign(st, { bits: [], layers: [], under: [], side: [], shake: 0, dim: 0, t: 0 });
          const gen = st.move(side, MOVES[id]); let i = 0; gen.next(); for (; i < 400; i++) { look?.(i); if (gen.next(1 / 60).done) break; st.runSide(1 / 60); st.update(1 / 60); } return i;
        };
        const res = ids.map((id, n) => {
          const N = play(id), end = N / 60; for (let i = 0; i < 90; i++) { st.runSide(1 / 60); st.update(1 / 60); } const left = st.layers.length + st.under.length + st.side.length, at = Q.map((q) => Math.round(N * q)); let slow = 0;
          play(id, (i) => { const t = performance.now(), sh = st.shake; st.shake = 0; st.draw(); st.shake = sh; slow += (performance.now() - t) / N; const k = at.indexOf(i); if (shots && k >= 0) o.drawImage(canvas, k * W, n * (H + 2)); });
          o.fillStyle = '#fff'; o.font = '9px sans-serif'; o.fillText(`${id} ${end.toFixed(2)}s`, 3, n * (H + 2) + 10); return { id, end, left, slow };
        });
        return [shots ? out.toDataURL() : '', res];
      }, { ids: j.ids, side: j.side, arena: arg('at', 'pond'), wide: has('side'), fish: arg('fish', 'largemouth-bass,northern-pike').split(','), shots: has('shots') });
      if (pic) fs.writeFileSync(path.join(OUT, `moves-${j.side ? 'foe' : 'me'}-${String(j.n).padStart(2, '0')}.png`), Buffer.from(pic.split(',')[1], 'base64'));
      notes.push(...res.map((r) => ({ ...r, side: j.side })));
    }
  };
  await Promise.all([work(first), ...Array.from({ length: PAGES - 1 }, async () => work(await page()))]);
  await Promise.all(brs.map((b) => b.close())); await web.close();
  const bad = notes.filter((n) => n.end > 2 || n.end < 0.15 || n.left), top = (k) => [...notes].sort((a, b) => b[k] - a[k]).slice(0, 5).map((n) => `${n.id} ${n[k].toFixed(2)}`).join(', ');
  console.log(`${all.length} moves, both sides. Longest (s): ${top('end')}. Most work a frame (ms): ${top('slow')}`);
  for (const n of bad) console.log(`FAIL ${n.id} (${n.side ? 'foe' : 'me'}): ${n.end.toFixed(2)} s, ${n.left} layers left`);
  for (const e of new Set(errors)) console.log(`FAIL ${e}`);
  console.log(bad.length || errors.length ? 'failed' : 'all passed'); process.exit(bad.length || errors.length ? 1 : 0);
})();
