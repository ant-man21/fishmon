import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** Writes sw.js with the list of files in this build, so the whole game works offline after one visit. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    generateBundle(_, bundle) {
      const icons = readdirSync('public/icons').map((f) => `./icons/${f}`);
      const files = ['./', './index.html', './manifest.webmanifest', ...icons, ...Object.keys(bundle).filter((f) => f !== 'index.html').map((f) => `./${f}`)];
      const hash = createHash('sha256').update(files.join());
      for (const f of ['index.html', 'public/manifest.webmanifest', ...readdirSync('public/icons').map((x) => `public/icons/${x}`)]) hash.update(readFileSync(f));
      const version = hash.digest('hex').slice(0, 10);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: readFileSync('src/sw.js', 'utf8').replace('__VERSION__', version).replace('__FILES__', JSON.stringify(files)) });
    },
  };
}

// Relative paths, so the game works from any folder (GitHub Pages serves it from /fishmon/).
export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0 },
  worker: { format: 'es' },
  define: { __BUILD__: JSON.stringify(new Date().toISOString().slice(5, 16).replace('T', ' ')) },
  plugins: [offline()],
});
