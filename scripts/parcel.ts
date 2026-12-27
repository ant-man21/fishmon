// Puts a save that somebody sent on the game's site, under a code word to type in on their new phone:
//   node scripts/parcel.ts jimmy path/to/fishmon-save-1.txt
// It is checked first. Everybody can read what is in public/, so take it out again once they have moved.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PINCHY } from '../src/data/pinchy.ts';
import { unwrap } from '../src/moving.ts';

const [code, file] = process.argv.slice(2), stop = (m: string): never => { console.error(m); process.exit(1); };
if (!code || !file) stop('Usage: node scripts/parcel.ts code file');
if (!/^[a-z]{3,12}$/i.test(code)) stop('A code word has 3 to 12 letters and nothing else: that is all the keyboard in the game has.');
if (code.toUpperCase() === PINCHY.code) stop('That word leads to Pinchy. Take another one.');
const p = unwrap(readFileSync(file, 'utf8')) ?? stop('This is not a whole Fishmon save.');
mkdirSync('public/codes', { recursive: true });
writeFileSync(`public/codes/${code.toLowerCase()}.txt`, JSON.stringify({ game: 'fishmon', v: 1, save: Object.fromEntries(Object.entries(p.own).map(([k, v]) => [k, JSON.parse(v)])) }));
console.log(`${code.toUpperCase()}: day ${p.day}, ${p.caught} kinds caught, ${p.fish} fish, ${p.coins} coins. Team: ${p.team.join(', ')}`);
