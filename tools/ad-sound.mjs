// Original score and sound effects for the commercial, synthesised from nothing: node tools/ad-sound.mjs out.wav
import fs from 'node:fs';
const R = 48000, LEN = 26.5, N = Math.round(R * LEN), dry = [new Float32Array(N), new Float32Array(N)], wet = [new Float32Array(N), new Float32Array(N)], duck = new Float32Array(N).fill(1);
const T = { spin: 2, claim: 5.7, citrus: 7.5, mango: 9.5, cherry: 11.5, lychee: 13.5, mint: 15.5, berry: 17.5, parade: 19.5, lineup: 21.1, end: 23 };   // same cues as ad.js
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1, TAU = Math.PI * 2, hz = (m) => 440 * 2 ** ((m - 69) / 12);
// f(t, i) gives one sample; everything is placed in seconds
function put(at, dur, gain, pan, send, f, bus = dry, ducked = false) {
  const s = Math.round(at * R), n = Math.round(dur * R), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4);
  for (let i = Math.max(0, -s); i < n && s + i < N; i++) { const t = i / R, fade = Math.min(1, t * 700, (dur - t) * 200), v = f(t, i) * gain * fade * (ducked ? duck[s + i] : 1); bus[0][s + i] += v * l; bus[1][s + i] += v * r; wet[0][s + i] += v * l * send; wet[1][s + i] += v * r * send; }
}
const band = (lo, hi) => { let a = 0, b = 0; return (x, k = 1) => { a += (1 - Math.exp(-TAU * hi * k / R)) * (x - a); b += (1 - Math.exp(-TAU * lo * k / R)) * (a - b); return a - b; }; };
const saw = (p) => { let v = 0; for (let h = 1; h < 9; h++) v += Math.sin(TAU * p * h) / h; return v * 0.6; };

const kick = (t, g = 0.95) => { put(t, 0.34, g, 0, 0.02, (x) => Math.sin(TAU * (46 * x + 9.5 * (1 - Math.exp(-x * 30)) / 3)) * Math.exp(-x * 9) + Math.exp(-x * 400) * 0.35); for (let i = 0; i < 0.26 * R; i++) { const k = Math.round(t * R) + i; if (k < N) duck[k] = Math.min(duck[k], 0.32 + 0.68 * (i / (0.26 * R)) ** 0.8); } };
const clap = (t, g = 0.4) => { const f = band(900, 5200); put(t, 0.24, g, 0.05, 0.28, (x) => f(rnd()) * 2.6 * (Math.exp(-x * 24) + (x < 0.03 ? Math.exp(-((x * 1000) % 10) * 0.5) : 0))); };
const hat = (t, g = 0.12, open) => { const f = band(7000, 15000); put(t, open ? 0.16 : 0.05, g, 0.25, 0.04, (x) => f(rnd()) * 3 * Math.exp(-x * (open ? 22 : 75))); };
const bass = (t, m, d, g = 0.42) => put(t, d, g, 0, 0, (x) => { const p = hz(m) * x; return (Math.sin(TAU * p) + 0.45 * saw(p) * Math.exp(-x * 7)) * Math.exp(-x * 2.2); }, dry, true);
const pluck = (t, m, g = 0.16, pan = 0) => put(t, 0.5, g, pan, 0.35, (x) => { const p = hz(m) * x; return Math.sin(TAU * p + 2.4 * Math.exp(-x * 16) * Math.sin(TAU * p * 2)) * Math.exp(-x * 9); }, dry, true);
const chord = (t, ms, d, g = 0.07) => ms.forEach((m, i) => put(t, d, g, (i - 1) * 0.5, 0.4, (x) => { const p = hz(m) * x; return (saw(p * 1.003) + saw(p * 0.997)) * Math.min(1, x * 30) * Math.exp(-x * 1.7); }, dry, true));
const bell = (t, m, g = 0.13, pan = 0, d = 1.6) => put(t, d, g, pan, 0.6, (x) => (Math.sin(TAU * hz(m) * x) + 0.45 * Math.sin(TAU * hz(m) * 2.76 * x) * Math.exp(-x * 7) + 0.2 * Math.sin(TAU * hz(m) * 5.4 * x) * Math.exp(-x * 14)) * Math.exp(-x * 3.4));
const whoosh = (peak, d = 0.55, g = 0.3, from = -0.7, to = 0.7) => { const f = band(350, 1500); put(peak - d * 0.7, d, g, 0, 0.2, (x) => { const k = x / d, e = k < 0.7 ? (k / 0.7) ** 2.4 : (1 - (k - 0.7) / 0.3) ** 2; return f(rnd(), 0.5 + 3.4 * e) * 2.6 * e; }); };
const thump = (t, g = 0.55) => put(t, 0.5, g, 0, 0.12, (x) => Math.sin(TAU * (38 * x + 3 * (1 - Math.exp(-x * 18)))) * Math.exp(-x * 7));
const fizz = (t, d, g = 0.09) => { const f = band(4500, 14000); let pop = 0; put(t, d, g, 0.1, 0.1, (x) => { if (Math.random() < 0.006) pop = 1; pop *= 0.985; return f(rnd()) * (0.9 + pop * 5) * Math.min(1, x * 12) * Math.exp(-x * 2.4 / d); }); };
const drip = (t, g, m, pan) => put(t, 0.16, g, pan, 0.55, (x) => Math.sin(TAU * (hz(m) * x + 260 * x * x * 6)) * Math.exp(-x * 26));
Math.random = () => (rnd() + 1) / 2;                      // repeatable

// 0-2: heat. A droning haze, drips falling faster, then a breath of silence before the crack
{ const f = band(120, 700); put(0, 1.86, 0.2, 0, 0.3, (x) => (saw(55 * x) + saw(55.6 * x) + saw(82.6 * x) * 0.6 + f(rnd()) * 0.8) * (0.35 + 0.65 * (x / 1.86) ** 2) * (0.8 + 0.2 * Math.sin(TAU * (3 + 3 * x) * x))); }
[0.12, 0.5, 0.85, 1.12, 1.34, 1.5, 1.62, 1.72].forEach((t, i) => drip(t, 0.2, 76 + (i % 3) * 5, i % 2 ? 0.5 : -0.5)); whoosh(0.42, 0.5, 0.3); thump(0.72, 0.4);
// The crack: click, tear, hiss
{ const f = band(2000, 9000); put(1.93, 0.05, 0.8, 0, 0.15, (x) => (Math.sin(TAU * 1900 * x) + f(rnd()) * 3) * Math.exp(-x * 130)); put(2.0, 0.13, 0.8, 0, 0.3, (x) => (f(rnd()) * 3.4 + Math.sin(TAU * 620 * x) * 0.6) * Math.exp(-x * 34)); fizz(2.02, 1.6, 0.2); }

// The groove: 120 bpm, one bar each. Roots walk down while the film cools
const ROOT = [45, 41, 45, 41, 48, 43, 45, 41, 48, 40, 45], TRI = { 45: [57, 60, 64], 41: [57, 60, 65], 48: [55, 60, 64], 43: [55, 59, 62], 40: [56, 59, 64] };
const bar = (t, root, full = 1, beats = 4) => { for (let b = 0; b < beats; b++) { const x = t + b * 0.5; kick(x); if (b % 2) clap(x); hat(x + 0.25, 0.13, b === 3); if (full) { hat(x + 0.125, 0.06); hat(x + 0.375, 0.07); } }
  [[0, 0], [0.375, 0], [0.75, 12], [1, 0], [1.25, 7], [1.625, 12], [1.75, 10]].forEach(([o, n]) => o < beats / 2 && bass(t + o, root + n - 12, 0.3)); [0.25, 0.75, 1.25, 1.5].forEach((o) => o < beats / 2 && chord(t + o, TRI[root], 0.22)); };
bar(2, 45, 0); bar(4, 41, 1, 3);
[0, 3, 7, 12, 10, 7].forEach((n, i) => { const t = 2.5 + i * 0.5; pluck(t, 69 + n, 0.22, i % 2 ? 0.4 : -0.4); pluck(t + 0.25, 81 + n, 0.1, i % 2 ? -0.4 : 0.4); whoosh(t, 0.3, 0.13); });
// "Six ways / to cool / down": three hits and air
whoosh(5.8, 0.6, 0.34); [[5.95, 45], [6.25, 45], [6.55, 41]].forEach(([t, r]) => { kick(t); clap(t, 0.45); bass(t, r - 12, 0.28, 0.5); chord(t, TRI[r], 0.3, 0.1); }); [6.9, 7.03, 7.15, 7.25, 7.33, 7.4].forEach((t, i) => clap(t, 0.12 + i * 0.05)); whoosh(7.45, 0.8, 0.4);
// Six rooms. A bell steps down with the thermometer
const rooms = [T.citrus, T.mango, T.cherry, T.lychee, T.mint, T.berry], fall = [88, 86, 84, 81, 79, 76], tune = [[0, 4, 7, 12], [0, 3, 7, 10], [0, 4, 7, 11], [0, 5, 7, 12], [0, 4, 7, 14], [0, 3, 8, 12]];
rooms.forEach((t, i) => { const r = ROOT[i + 3]; bar(t, r); thump(t); whoosh(t - 0.02, 0.6, 0.34); bell(t, fall[i], 0.2, 0, 1.8); [0.5, 0.875, 1.25, 1.5].forEach((o, k) => pluck(t + o, r + 24 + tune[i][k], 0.13, k % 2 ? 0.45 : -0.45)); });
{ const f = band(700, 4200); put(T.citrus - 0.02, 0.6, 0.34, 0, 0.3, (x) => f(rnd(), 1.5 - x) * 2.4 * Math.exp(-x * 7)); }                                                            // splash
put(T.mango, 0.5, 0.3, 0.3, 0.2, (x) => Math.sin(TAU * (190 * x - 110 * x * x + 0.8 * Math.sin(TAU * 7 * x))) * Math.exp(-x * 5));                                                       // gloop
[0.3, 0.45, 0.56, 0.72].forEach((o, i) => put(T.cherry + o, 0.12, 0.2, i % 2 ? 0.6 : -0.6, 0.4, (x) => Math.sin(TAU * (520 + i * 90) * x) * Math.exp(-x * 45)));                               // cherries knocking
[0, 4, 7, 11, 14, 19].forEach((n, i) => bell(T.lychee + 0.1 + i * 0.09, 76 + n, 0.06, i / 3 - 0.8, 1.2));                                                                                   // petals
[0, 0.09, 0.2, 0.27, 0.43, 0.62].forEach((o, i) => { const f = [2350, 3120, 2780, 3560, 2540, 3010][i]; put(T.mint + o, 0.22, 0.17, i % 2 ? 0.5 : -0.4, 0.5, (x) => (Math.sin(TAU * f * x) + 0.6 * Math.sin(TAU * f * 1.53 * x)) * Math.exp(-x * 34)); });   // ice
for (let i = 0; i < 9; i++) put(T.berry + i * 0.055, 0.045, 0.1, i % 2 ? 0.7 : -0.7, 0.1, (x) => Math.sign(Math.sin(TAU * (240 + ((i * 7) % 5) * 170) * x)));                                      // static
rooms.forEach((t) => fizz(t + 0.2, 1.1, 0.05));
// The whole club: fill, line up on the beat, six falling notes, then breath in
bar(T.parade, 48, 1, 3); whoosh(T.parade, 0.7, 0.34); for (let i = 0; i < 6; i++) clap(20.8 + i * 0.05, 0.1 + i * 0.05);
thump(T.lineup, 0.7); kick(T.lineup); chord(T.lineup, [56, 59, 64], 0.9, 0.12); bass(T.lineup, 28, 0.9, 0.5); [88, 86, 84, 81, 79, 76].forEach((m, i) => bell(T.lineup + 0.4 + i * 0.07, m, 0.13, i / 2.5 - 1, 1)); kick(22.0); clap(22.25); kick(22.5, 0.7); whoosh(22.9, 1.1, 0.5);
// Frozen
thump(T.end, 0.9); kick(T.end); clap(T.end, 0.4); [45, 52].forEach((m) => put(T.end, 2.9, 0.2, 0, 0.3, (x) => Math.sin(TAU * hz(m - 12) * x) * Math.exp(-x * 1.3))); chord(T.end, [57, 61, 64, 69], 2.6, 0.12); fizz(T.end + 0.05, 2.4, 0.13);
bell(T.end, 81, 0.2, 0, 2.6); [[0.5, 85], [0.75, 88], [1.0, 93]].forEach(([o, m]) => bell(T.end + o, m, 0.12, o - 0.7, 2.2)); { const f = band(2000, 9000); put(T.end + 0.8, 0.09, 0.32, 0, 0.3, (x) => f(rnd()) * 3 * Math.exp(-x * 50)); }

// Room: eight combs and two all-passes a side, then a gentle limiter
const out = wet.map((w, side) => { const y = new Float32Array(N); for (const d of [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116]) { const L = d + side * 23, b = new Float32Array(L); let p = 0, lp = 0; for (let i = 0; i < N; i++) { const v = b[p]; lp = v * 0.72 + lp * 0.28; b[p] = w[i] + lp * 0.8; p = (p + 1) % L; y[i] += v * 0.125; } } for (const L of [556, 225]) { const b = new Float32Array(L); let p = 0; for (let i = 0; i < N; i++) { const v = b[p], x = y[i]; b[p] = x + v * 0.5; y[i] = v - x * 0.5; p = (p + 1) % L; } } return y.map((v, i) => Math.tanh((v * 0.55 + dry[side][i]) * 0.95) * Math.min(1, (N - i) / (R * 0.5))); });
const wav = Buffer.alloc(44 + N * 4); wav.write('RIFF', 0); wav.writeUInt32LE(36 + N * 4, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22); wav.writeUInt32LE(R, 24); wav.writeUInt32LE(R * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) for (const c of [0, 1]) { if (!Number.isFinite(out[c][i])) throw new Error(`bad sample at ${i / R}s`); wav.writeInt16LE(Math.max(-32767, Math.min(32767, out[c][i] * 32000)), 44 + i * 4 + c * 2); }
fs.writeFileSync(process.argv[2] || 'ad.wav', wav);
