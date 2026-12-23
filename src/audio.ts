// All sound is synthesised: chip-style effects, a cry for each fish and three
// short original tunes. Nothing plays until the first tap (browsers insist).
import { settings } from './save.ts';

let ac: AudioContext | null = null, master: GainNode, musicBus: GainNode, noiseBuf: AudioBuffer;
export function unlock(): void {
  if (ac) { if (ac.state !== 'running') void ac.resume(); return; }
  try {
    ac = new AudioContext();
    master = ac.createGain(); master.gain.value = 1.3;
    master.connect(ac.createDynamicsCompressor()).connect(ac.destination); // keeps a pile-up of effects from distorting
    musicBus = ac.createGain(); musicBus.gain.value = 0.36; musicBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (want) music(want, true);
  } catch { ac = null; }
}
document.addEventListener('visibilitychange', () => { if (ac) void (document.hidden ? ac.suspend() : ac.resume()); });

function tone(f0: number, f1: number, t: number, o: { type?: OscillatorType; vol?: number; at?: number; bus?: AudioNode; hold?: boolean } = {}): void {
  if (!ac) return;
  const s = o.at ?? ac.currentTime, osc = ac.createOscillator(), a = ac.createGain(), v = o.vol ?? 0.2;
  osc.type = o.type ?? 'square';
  osc.frequency.setValueAtTime(Math.max(20, f0), s);
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), s + t);
  a.gain.setValueAtTime(0.0001, s);
  a.gain.linearRampToValueAtTime(v, s + 0.006);
  if (o.hold) a.gain.setValueAtTime(v * 0.8, s + t * 0.7);
  a.gain.exponentialRampToValueAtTime(0.0008, s + t);
  osc.connect(a).connect(o.bus ?? master);
  osc.start(s); osc.stop(s + t + 0.02);
}
function noise(t: number, f0: number, f1: number, o: { vol?: number; at?: number; q?: number; type?: BiquadFilterType; bus?: AudioNode } = {}): void {
  if (!ac) return;
  const s = o.at ?? ac.currentTime, n = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain();
  n.buffer = noiseBuf; n.loop = true;
  f.type = o.type ?? 'bandpass'; f.Q.value = o.q ?? 1;
  f.frequency.setValueAtTime(f0, s); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), s + t);
  a.gain.setValueAtTime(o.vol ?? 0.3, s); a.gain.exponentialRampToValueAtTime(0.0008, s + t);
  n.connect(f).connect(a).connect(o.bus ?? master);
  n.start(s, Math.random() * 0.5); n.stop(s + t + 0.02);
}

const FX: Record<string, () => void> = {
  tick: () => tone(880, 1180, 0.05, { vol: 0.09 }),
  type: () => tone(620, 620, 0.018, { vol: 0.025 }),
  hit: () => { noise(0.16, 1800, 300, { vol: 0.5 }); tone(260, 70, 0.14, { vol: 0.2 }); },
  super: () => { noise(0.3, 2600, 200, { vol: 0.65 }); tone(420, 50, 0.28, { type: 'sawtooth', vol: 0.24 }); tone(180, 40, 0.3, { vol: 0.2 }); },
  weak: () => { noise(0.1, 700, 300, { vol: 0.3 }); tone(160, 90, 0.09, { type: 'triangle', vol: 0.2 }); },
  splash: () => { noise(0.35, 900, 3600, { vol: 0.35, q: 0.6 }); tone(320, 900, 0.16, { type: 'sine', vol: 0.12 }); },
  bubble: () => { for (let i = 0; i < 3; i++) tone(380 + i * 160, 900 + i * 220, 0.08, { type: 'sine', vol: 0.14, at: ac!.currentTime + i * 0.06 }); },
  wave: () => noise(0.8, 300, 1700, { vol: 0.5, q: 0.4 }),
  bite: () => { noise(0.06, 3000, 1500, { vol: 0.5 }); noise(0.1, 900, 300, { vol: 0.5, at: ac!.currentTime + 0.09 }); tone(200, 90, 0.08, { vol: 0.2, at: ac!.currentTime + 0.09 }); },
  slash: () => noise(0.14, 5200, 1200, { vol: 0.4, q: 2 }),
  suck: () => { noise(0.45, 260, 2600, { vol: 0.45, q: 2.5 }); tone(110, 420, 0.42, { type: 'sawtooth', vol: 0.09 }); },
  zap: () => { for (let i = 0; i < 6; i++) tone(1500 - i * 130, 300 + Math.random() * 500, 0.05, { type: 'sawtooth', vol: 0.13, at: ac!.currentTime + i * 0.045 }); },
  fire: () => { noise(0.55, 500, 1300, { vol: 0.45, q: 0.5 }); tone(130, 60, 0.5, { type: 'sawtooth', vol: 0.09 }); },
  ice: () => { for (let i = 0; i < 5; i++) tone(1900 + i * 260, 2300 + i * 260, 0.12, { type: 'triangle', vol: 0.1, at: ac!.currentTime + i * 0.05 }); },
  rock: () => { for (let i = 0; i < 4; i++) noise(0.14, 420, 90, { vol: 0.55, at: ac!.currentTime + i * 0.09 }); },
  quake: () => { noise(0.8, 130, 60, { vol: 0.9, type: 'lowpass' }); tone(60, 34, 0.8, { type: 'triangle', vol: 0.35 }); },
  dark: () => { tone(220, 60, 0.7, { type: 'sawtooth', vol: 0.12 }); tone(233, 55, 0.7, { type: 'sawtooth', vol: 0.1 }); },
  shine: () => { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, f, 0.16, { type: 'triangle', vol: 0.12, at: ac!.currentTime + i * 0.05 })); },
  poison: () => { for (let i = 0; i < 4; i++) tone(170 + (i % 2) * 60, 120, 0.09, { vol: 0.12, at: ac!.currentTime + i * 0.08 }); },
  up: () => { for (let i = 0; i < 5; i++) tone(400 + i * 130, 460 + i * 130, 0.07, { vol: 0.11, at: ac!.currentTime + i * 0.05 }); },
  down: () => { for (let i = 0; i < 5; i++) tone(900 - i * 130, 840 - i * 130, 0.07, { vol: 0.11, at: ac!.currentTime + i * 0.05 }); },
  heal: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.01, 0.18, { type: 'triangle', vol: 0.16, at: ac!.currentTime + i * 0.07 })); },
  faint: () => { tone(500, 60, 0.6, { vol: 0.18 }); noise(0.5, 600, 100, { vol: 0.2, at: ac!.currentTime + 0.1 }); },
  level: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.12, { vol: 0.14, at: ac!.currentTime + i * 0.075 })); },
  guard: () => { tone(700, 1400, 0.25, { type: 'triangle', vol: 0.2 }); tone(1050, 2100, 0.25, { type: 'triangle', vol: 0.12 }); },
  shrink: () => tone(900, 300, 0.2, { type: 'sine', vol: 0.18 }),
  morph: () => tone(300 + Math.random() * 300, 1200, 0.12, { type: 'triangle', vol: 0.12 }),
};
export function sfx(name: string): void { if (ac && ac.state === 'running' && settings.sound) FX[name]?.(); }

/** Each fish has its own cry: bigger fish sound lower. */
export function cry(id: string, metres: number, sad = false): void {
  if (!ac || ac.state !== 'running' || !settings.sound) return;
  let h = 7;
  for (const c of id) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  const r = () => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return (h >>> 8) / 16777216; };
  const base = (720 / (1 + Math.log2(1 + metres * 3) * 0.75)) * (0.8 + r() * 0.5) * (sad ? 0.7 : 1), n = 2 + Math.floor(r() * 3);
  let at = ac.currentTime;
  for (let i = 0; i < n; i++) {
    const t = (0.07 + r() * 0.14) * (sad ? 1.4 : 1), f = base * (0.7 + r() * 0.9);
    tone(f, f * (sad ? 0.6 : 0.6 + r() * 1.1), t, { type: r() > 0.5 ? 'square' : 'sawtooth', vol: 0.13, at });
    if (r() > 0.6) noise(t, f * 3, f, { vol: 0.12, at, q: 3 });
    at += t * 0.8;
  }
}

// ---- music: note names, one entry per eighth note; '-' holds, '.' rests ----
interface Tune { bpm: number; lead: string; bass: string; arp?: string; drum: string }
const TUNES: Record<string, Tune> = {
  title: {
    bpm: 96,
    lead: 'E5 - - B4 C5 - D5 - | E5 - G5 - F#5 - D5 - | C5 - - G4 A4 - B4 - | B4 - - - . . B4 D5 | E5 - - B4 C5 - D5 - | E5 - G5 - A5 - B5 - | C6 - B5 - G5 - E5 - | F#5 - - - - - . .',
    bass: 'E3 . B3 . E3 . B3 . | G3 . D4 . D3 . A3 . | C3 . G3 . C3 . G3 . | B2 . F#3 . B2 . F#3 . | E3 . B3 . E3 . B3 . | C3 . G3 . A2 . E3 . | C3 . G3 . E3 . B3 . | B2 . F#3 . B2 . D#3 .',
    arp: 'E4 G4 B4 G4 E4 G4 B4 G4 | G4 B4 D5 B4 D4 F#4 A4 F#4 | C4 E4 G4 E4 C4 E4 G4 E4 | B3 D4 F#4 D4 B3 D4 F#4 D4 | E4 G4 B4 G4 E4 G4 B4 G4 | C4 E4 G4 E4 A3 C4 E4 C4 | C4 E4 G4 E4 E4 G4 B4 G4 | B3 D#4 F#4 D#4 B3 D#4 F#4 A4',
    drum: 'k . h . s . h .',
  },
  battle: {
    bpm: 168,
    lead: 'A4 A4 C5 A4 E5 - D5 C5 | D5 - C5 B4 G4 - B4 - | A4 A4 C5 E5 A5 - G5 E5 | F5 E5 D5 C5 B4 - - - | A4 A4 C5 A4 E5 - D5 C5 | D5 - F5 - G5 - F5 D5 | E5 - C5 - A4 - B4 C5 | B4 - G#4 - E4 - - - | F5 - - E5 D5 - C5 - | E5 - - D5 C5 - B4 - | D5 - - C5 B4 - A4 - | C5 B4 A4 G#4 A4 - - - | F5 - A5 - G5 - F5 - | E5 - G5 - F5 - E5 - | D5 E5 F5 D5 E5 C5 A4 C5 | B4 - E5 - G#5 - B5 -',
    bass: 'A2 A3 A2 A3 A2 A3 A2 A3 | G2 G3 G2 G3 G2 G3 G2 G3 | F2 F3 F2 F3 F2 F3 F2 F3 | E2 E3 E2 E3 E2 E3 G#2 E3 | A2 A3 A2 A3 A2 A3 A2 A3 | D3 D4 D3 D4 G2 G3 G2 G3 | C3 C4 C3 C4 F2 F3 F2 F3 | E2 E3 E2 E3 E2 E3 G#2 B2 | D3 D4 D3 D4 D3 D4 D3 D4 | C3 C4 C3 C4 A2 A3 A2 A3 | B2 B3 B2 B3 E2 E3 E2 E3 | A2 A3 A2 A3 A2 G2 F2 E2 | D3 D4 D3 D4 G2 G3 G2 G3 | C3 C4 C3 C4 F2 F3 F2 F3 | D3 D4 D3 D4 A2 A3 A2 A3 | E2 E3 E2 E3 E2 E3 G#2 B2',
    drum: 'k h s h k k s h',
  },
  legend: {
    bpm: 156,
    lead: 'D5 - - A4 D5 - F5 - | E5 - - C5 E5 - G5 - | F5 - - D5 F5 - A5 - | G5 - F5 - E5 - C#5 - | D5 - - A4 D5 - F5 - | G5 - - D5 G5 - A#5 - | A5 - G5 - F5 - E5 - | D5 - - - . . A4 C5 | A5 - - - G5 - F5 - | G5 - - - F5 - E5 - | F5 - - - E5 - D5 - | E5 - C#5 - A4 - - - | A#4 - D5 - F5 - A#5 - | A5 - F5 - D5 - F5 - | E5 - G5 - C#5 - E5 - | D5 - - - - - . .',
    bass: 'D2 D3 D2 D3 D2 D3 D2 D3 | C2 C3 C2 C3 C2 C3 C2 C3 | D2 D3 D2 D3 F2 F3 F2 F3 | A2 A3 A2 A3 A2 A3 A2 C#3 | D2 D3 D2 D3 D2 D3 D2 D3 | G2 G3 G2 G3 G2 G3 G2 G3 | A2 A3 A2 A3 A2 A3 A2 A3 | D2 D3 D2 D3 D2 C3 A2 F2 | F2 F3 F2 F3 F2 F3 F2 F3 | C2 C3 C2 C3 C2 C3 C2 C3 | D2 D3 D2 D3 D2 D3 D2 D3 | A2 A3 A2 A3 A2 G3 F3 E3 | A#2 A#3 A#2 A#3 A#2 A#3 A#2 A#3 | D2 D3 D2 D3 F2 F3 F2 F3 | A2 A3 A2 A3 A2 A3 C#3 E3 | D2 D3 D2 D3 D2 . . .',
    drum: 'k . s k k . s h',
  },
  calm: {
    bpm: 84,
    lead: 'G4 - B4 - D5 - - - | E5 - D5 - B4 - - - | C5 - E5 - G5 - F#5 - | D5 - - - - - . . | G4 - B4 - D5 - - - | E5 - G5 - F#5 - E5 - | C5 - B4 - A4 - C5 - | G4 - - - - - . .',
    bass: 'G2 . D3 . G3 . D3 . | C3 . G3 . E3 . B2 . | A2 . E3 . C3 . G3 . | D3 . A3 . D3 . F#3 . | G2 . D3 . G3 . D3 . | C3 . G3 . B2 . E3 . | A2 . E3 . D3 . A3 . | G2 . D3 . G3 . . .',
    drum: '. . h . . . h .',
  },
  win: { bpm: 150, lead: 'C5 C5 C5 E5 - G5 - E5 | G5 - - C6 - - - - | A5 - F5 - A5 - C6 - | B5 - G5 - B5 - D6 - | C6 - G5 - E5 - G5 - | A5 - F5 - D5 - F5 - | E5 - G5 - B5 - D6 - | C6 - - - . . . .', bass: 'C3 G3 C3 G3 C3 G3 C3 G3 | C3 G3 C3 G3 C3 G3 C3 G3 | F2 C3 F2 C3 F2 C3 F2 C3 | G2 D3 G2 D3 G2 D3 G2 D3 | C3 G3 C3 G3 A2 E3 A2 E3 | F2 C3 F2 C3 D3 A3 D3 A3 | G2 D3 G2 D3 G2 D3 G2 D3 | C3 G3 E3 G3 C3 . . .', drum: 'k h s h k h s h' },
};
const SEMI: Record<string, number> = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const freq = (n: string) => 440 * 2 ** ((SEMI[n.slice(0, -1)] + (+n.slice(-1) + 1) * 12 - 69) / 12);
const steps = (s: string) => s.split(/[\s|]+/).filter(Boolean);
let want = '', playing = '', timer = 0, step = 0, nextAt = 0;
export function music(name: string, force = false): void {
  want = name;
  if (!ac || (playing === name && !force)) return;
  clearInterval(timer);
  playing = name;
  if (!name || !settings.music) { playing = ''; return; }
  const t = TUNES[name], lead = steps(t.lead), bass = steps(t.bass), arp = t.arp ? steps(t.arp) : [], drum = steps(t.drum), d = 30 / t.bpm;
  step = 0; nextAt = ac.currentTime + 0.08;
  const run = () => {
    if (!ac || ac.state !== 'running') return;
    if (nextAt < ac.currentTime - 0.5) nextAt = ac.currentTime + 0.05; // came back from the background
    while (nextAt < ac.currentTime + 0.25) {
      const i = step % lead.length, n = lead[i], b = bass[step % bass.length], a = arp.length ? arp[step % arp.length] : '.', k = drum[step % drum.length];
      if (n !== '-' && n !== '.') { let len = 1; while (lead[(i + len) % lead.length] === '-' && len < 8) len++; tone(freq(n), freq(n), d * len * 0.95, { vol: 0.17, at: nextAt, bus: musicBus, hold: true }); }
      if (b !== '.' && b !== '-') tone(freq(b), freq(b), d * 0.9, { type: 'triangle', vol: 0.34, at: nextAt, bus: musicBus });
      if (a !== '.' && a !== '-') tone(freq(a), freq(a), d * 0.7, { vol: 0.045, at: nextAt, bus: musicBus });
      if (k === 'k') tone(150, 45, 0.1, { type: 'sine', vol: 0.5, at: nextAt, bus: musicBus });
      if (k === 's') noise(0.1, 2200, 1200, { vol: 0.22, at: nextAt, bus: musicBus });
      if (k === 'h') noise(0.03, 8000, 7000, { vol: 0.1, at: nextAt, bus: musicBus, type: 'highpass' });
      step++; nextAt += d;
    }
  };
  timer = window.setInterval(run, 60);
  run();
}
export const refreshMusic = (): void => { const w = want; playing = ''; clearInterval(timer); music(w, true); };
