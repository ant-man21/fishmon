// Starts a new fish by copying the most similar one:
//   npm run new-fish -- "Yellow Perch" "Perca flavescens" --like smallmouth-bass
// Then edit the new entry (marked TODO), look at it with
//   npm run sheet -- yellow-perch
// and run npm test. docs/ADDING_FISH.md explains every field.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { FISH } from '../src/data/dex.ts';

const args = process.argv.slice(2), at = args.indexOf('--like'), like = at < 0 ? '' : args[at + 1], [name, sci] = at < 0 ? args : args.filter((_, i) => i !== at && i !== at + 1);
const stop = (m: string): never => { console.error(m); process.exit(1); };
if (!name || !sci || !like) stop('Usage: npm run new-fish -- "Common Name" "Scientific name" --like existing-fish-id\n\nFish to copy from: ' + FISH.map((f) => f.id).join(', '));
const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
if (FISH.some((f) => f.id === id)) stop(`${id} is already in the Fishdex.`);
if (!FISH.some((f) => f.id === like)) stop(`There is no fish called ${like}.`);

const dir = 'src/data/fish/', file = readdirSync(dir).find((f) => readFileSync(dir + f, 'utf8').includes(`id: '${like}'`))!, src = readFileSync(dir + file, 'utf8');
const from = src.lastIndexOf('\n  {\n', src.indexOf(`id: '${like}'`)) + 1, to = src.indexOf('\n  },\n', from) + 6, q = (s: string) => s.replace(/'/g, "\\'");
let entry = src.slice(from, to)
  .replace(/id: '[^']*', no: \d+, name: '(?:[^'\\]|\\.)*', sci: '[^']*'/, () => `id: '${id}', no: ${FISH.length + 1}, name: '${q(name)}', sci: '${q(sci)}'`)
  .replace(/dex: ('(?:[^'\\]|\\.)*'|"[^"]*"),/, "dex: 'TODO: one or two true and surprising facts, 40 to 190 letters.',")
  .replace(/ evo: \{[^}]*\},/, '').replace(/ legend: true,/, '');
entry = `  // TODO ${name}: copied from ${like}. Change types, kind, water, m, kg, dex, base, abil, learn and art.\n${entry}`;
writeFileSync(dir + file, src.slice(0, to) + entry + src.slice(to));
console.log(`Added ${name} as number ${FISH.length + 1} in ${dir}${file}, copied from ${like}.\nNext: edit it, then npm run sheet -- ${id}, then npm test.`);
