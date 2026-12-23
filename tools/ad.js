// The commercial. Same 3D world as the site, drawn one frame at a time at 1920x1080, 60 fps.
// Run `node tools/ad-save.mjs`, open http://localhost:5180/tools/ad.html, then call film() in the console.
import '@fontsource-variable/climate-crisis/year.css'; import '@fontsource-variable/familjen-grotesk';
import gsap from 'gsap';
import { createWorld } from '../src/world/world.js';
import { WORDS } from '../src/world/backdrop.js';
import { FLAVORS, IDS, DISPLAY, BODY } from '../src/flavors.js';

const W = 1920, H = 1080, FPS = 60, END = 23, LENGTH = 26.5, BLUR = 4;
// Shared with the score in ad-sound.mjs: when each thing lands
const T = { spin: 2, claim: 5.7, citrus: 7.5, mango: 9.5, cherry: 11.5, lychee: 13.5, mint: 15.5, berry: 17.5, parade: 19.5, lineup: 21.1 };
WORDS.door = [['31', 0.5, 0.66, 0.15, 'l'], ['°', 0.12, 0.27, 0.15, 'r']];
const CLAIM = [['SIX WAYS', 0.6, 0.2, 0.13, 'l'], ['TO COOL', 0.54, 0.2, 0.41, 'l'], ['DOWN', 0.42, 0.2, 0.69, 'l']], BRAND = [['FIZZ', 0.56, 0.25, 0.1, 'l'], ['CLUB', 0.56, 0.25, 0.385, 'l']];
WORDS[2] = CLAIM;

await Promise.all([`100px ${DISPLAY}`, `700 60px ${BODY}`].map((f) => document.fonts.load(f)));
const gl = document.querySelector('#gl'); gl.style.display = 'block'; gl.style.position = 'fixed'; gl.style.left = '-9999px';
const world = await createWorld(gl), { S } = world, c = S.cam, I = S.intro, K = S.club, E = { heat: 31, line: 0, tag: 0, rings: 0 };
world.setQuality(1.5); world.layout();

const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
const to = (o, v, at, duration, ease = 'sine.inOut') => tl.to(o, { ...v, duration, ease }, at), at = (o, v, t) => tl.set(o, v, t), page = (n, t, d = 0.75) => to(S, { page: n }, t, d);

// 31 degrees: the number melts while the can drops in, already turning
Object.assign(S, { heat: 0.25, air: 0.7 }); Object.assign(c, { z: 11 }); Object.assign(S.citrus, { x: 1.75, y: 7, ry: 7, rz: 0.12 });
to(S, { heat: 2.1 }, 0, 2.1, 'power1.in'); to(S.citrus, { y: 0 }, 0.05, 0.75, 'power3.out'); to(S.citrus, { ry: -26 }, 0, 6.6, 'none'); to(S.citrus, { rz: -0.08 }, 0.1, 1.9); to(c, { z: 9.6 }, 0.2, 1.8); to(E, { line: 1 }, 0.35, 0.3); to(E, { line: 0 }, 1.75, 0.2);
// One spin, six skins, six names
page(1, T.spin, 0.6); to(S, { turn: 1.7 }, T.spin - 0.1, 4.6); to(S, { skin: 6 }, 2.45, 3.0, 'none'); to(S, { word: 1 }, 2.35, 0.25); to(S, { word: 0 }, 5.3, 0.3); to(S.banner, { turn: -11 }, T.spin, 4, 'none'); to(S.banner, { to: 1 }, 2.3, 0.6); to(S.banner, { from: 1 }, 5.0, 0.6);
to(S.citrus, { x: 0 }, T.spin - 0.1, 0.7); to(c, { z: 11.4 }, T.spin, 0.9); to(c, { z: 9.8 }, 3.0, 2.4); to(S, { heat: 0.5 }, 2.6, 0.5);
// The promise
page(2, T.claim, 0.6); at(I, { reveal: 0 }, 2.7); to(I, { reveal: 1 }, T.claim + 0.15, 0.9, 'none'); to(S.citrus, { x: 3.7, rz: 0.14 }, T.claim - 0.1, 0.95); to(c, { z: 11.6 }, T.claim, 1); at(S, { skin: 0 }, 5.46); to(S.citrus, { ry: -31.2 }, 6.6, 2.3, 'sine.out'); to(S, { heat: 0 }, 7, 3);

let t = T.citrus - 0.2; page(3, t); at(S, { kick: 1 }, t); to(S, { kick: 0 }, t + 0.1, 1.1, 'power2.out'); to(S.citrus, { x: 0, rz: -0.12 }, t, 0.9); to(S.fruit, { citrus: 1 }, t + 0.15, 0.8, 'power2.out'); to(S.fruit, { slice: 1 }, t + 0.45, 1.1); to(S.fruit, { swirl: 1 }, t + 0.25, 1.1, 'none'); to(S.fruit, { juice: 1 }, t + 0.2, 1.1); to(c, { z: 10.6 }, t + 0.6, 1.5);
t = T.mango - 0.2; page(4, t); to(S.citrus, { y: -7.4 }, t, 0.6, 'sine.in'); to(S.fruit, { citrus: 0, slice: 0.4, juice: 0, swirl: 0 }, t, 0.5, 'sine.in'); at(S.citrus, { on: 0 }, t + 0.62);
at(S.mango, { on: 1, x: 2.7, y: 7.4, rz: -0.22, ry: 5 }, t); to(S.mango, { y: 0, rz: -0.06 }, t + 0.12, 0.85, 'power2.out'); to(S.mango, { ry: -0.35 }, t + 0.12, 1.95, 'sine.out'); to(S.fruit, { mango: 1 }, t + 0.2, 0.8, 'sine.out'); to(S.fruit, { pour: 1 }, t + 0.2, 1.4); to(c, { z: 12 }, t, 0.7); to(c, { z: 11.2 }, t + 0.8, 1.2);
// Cherry arrives as a close-up, then pulls back
t = T.cherry - 0.2; page(5, t, 0.65); to(S.mango, { x: 0, s: 0.02, ry: -5 }, t, 0.5, 'power2.in'); at(S.mango, { on: 0, s: 1 }, t + 0.51); to(S.fruit, { mango: 0 }, t, 0.42, 'sine.in');
at(S.cherry, { on: 1, y: 6, rz: -0.4, ry: 5 }, t + 0.25); to(S.cherry, { y: 0, rz: 0.05 }, t + 0.27, 0.75, 'power2.out'); to(S.cherry, { ry: -0.3 }, t + 0.27, 1.8, 'sine.out'); to(S.fruit, { cherry: 1 }, t + 0.4, 0.85, 'power2.out'); to(c, { z: 7 }, t, 0.6, 'sine.in'); to(c, { z: 11.8 }, t + 0.6, 1.3, 'power2.out');
t = T.lychee - 0.2; page(6, t, 0.85); to(S.cherry, { y: 7.2, rz: 0.25, ry: -1.8 }, t, 0.65, 'sine.in'); at(S.cherry, { on: 0 }, t + 0.67); to(S.fruit, { cherry: 0 }, t, 0.5, 'sine.in');
at(S.lychee, { on: 1, x: -2.6, y: -7.4, rz: 0.4, ry: 5, rx: 0.35 }, t); to(S.lychee, { y: 0, rz: 0.06, rx: 0.04 }, t + 0.1, 0.95, 'power2.out'); to(S.lychee, { ry: -0.3 }, t + 0.1, 2, 'sine.out'); to(S.fruit, { lychee: 1 }, t + 0.2, 0.85, 'sine.out'); to(c, { z: 11.4 }, t + 0.5, 1.4);
// Mint: straight into the condensation
t = T.mint - 0.2; page(7, t, 0.6); at(S, { kick: 1 }, t); to(S, { kick: 0.2 }, t + 0.4, 0.8, 'power2.out'); to(S.lychee, { x: -8.5, ry: -2 }, t, 0.5, 'sine.in'); at(S.lychee, { on: 0 }, t + 0.52); to(S.fruit, { lychee: 0 }, t, 0.45, 'sine.in');
at(S.mint, { on: 1, x: 2.55, y: -7.4, rz: 0.2, ry: 5, cold: 0.3 }, t + 0.05); to(S.mint, { y: -0.05, rz: -0.06 }, t + 0.12, 0.8, 'power2.out'); to(S.mint, { ry: -0.3 }, t + 0.12, 1.95, 'sine.out'); to(S.fruit, { mint: 1 }, t + 0.2, 0.85, 'none'); to(S.mint, { cold: 0.9 }, t + 0.4, 1, 'none'); to(c, { z: 7.4, x: 1.7, tx: 1.7 }, t + 0.75, 1.25, 'sine.inOut');
t = T.berry - 0.2; page(8, t, 0.65); at(S, { kick: 1 }, t); to(S, { kick: 0 }, t + 0.25, 0.9, 'power2.out'); to(S.mint, { y: 7.4, ry: -2 }, t, 0.55, 'sine.in'); at(S.mint, { on: 0 }, t + 0.57); to(S.fruit, { mint: 0 }, t, 0.45, 'sine.in'); to(c, { z: 11.8, x: 0, tx: 0 }, t, 0.7);
at(S.berry, { on: 1, x: -2.75, y: -7.4, rz: 0.15, ry: 5 }, t + 0.05); to(S.berry, { y: 0, rz: 0.05 }, t + 0.15, 0.85, 'power2.out'); to(S.berry, { ry: -0.3 }, t + 0.15, 1.95, 'sine.out'); to(S.fruit, { berry: 1 }, t + 0.2, 0.75, 'sine.out'); to(S.fruit, { wall: 1 }, t + 0.2, 0.9);
// Everyone, then a line
t = T.parade - 0.2; page(9, t, 0.7); to(S.fruit, { wall: 0, berry: 0 }, t, 0.45, 'sine.in');
IDS.forEach((id, i) => { if (id !== 'berry') at(S[id], { on: 1, x: (i - 2) * 1.6, y: i % 2 ? 7.5 : -7.5, z: 0, rx: 0, ry: 2, rz: 0, s: 0.64, cold: 0 }, t); });
at(K, { orbit: Math.PI * 2.4 }, t); to(K, { join: 1 }, t, 0.75, 'none'); to(K, { orbit: 0 }, t, 1.95); to(c, { z: 13, y: 1.5 }, t, 0.6);
t = T.lineup; to(K, { line: 1 }, t - 0.3, 0.75); to(c, { z: 12.6, y: 0.1, ty: 0.1, fov: 10 }, t - 0.3, 0.75); page(10, t - 0.15, 0.55); to(K, { cold: 0.7 }, t, 0.6, 'none');
// Frozen: rings close the line-up and the name is standing there, solid
to(E, { rings: 1 }, END - 0.62, 0.62, 'sine.in');
at(S, { page: 2, kick: 0, heat: 0, air: 0.5 }, END); at(K, { join: 0, line: 0, cold: 0, orbit: 0 }, END); at(c, { z: 10.6, y: 0, ty: 0, fov: 28 }, END); at(E, { rings: 0 }, END); at(I, { reveal: 0 }, END); to(I, { reveal: 1 }, END, 0.8, 'none');
for (const id of IDS) at(S[id], { on: id === 'citrus' ? 1 : 0 }, END);
at(S.citrus, { x: 2.85, y: 5.5, z: 0, s: 1, rx: 0, rz: 0.3, ry: 4, cold: 1 }, END); to(S.citrus, { y: 0, rz: 0.12 }, END + 0.05, 0.75, 'power3.out'); to(S.citrus, { ry: -0.1 }, END + 0.05, 1.7, 'power3.out'); to(E, { tag: 1 }, END + 0.75, 0.4); 
// The thermometer steps down once per flavour
for (const [t, heat] of [[T.citrus, 26], [T.mango, 21], [T.cherry, 16], [T.lychee, 12], [T.mint, 7], [T.berry, 4], [T.lineup, 2]]) to(E, { heat }, t, 0.7);
at({}, {}, LENGTH);

const out = document.querySelector('#out'), g = out.getContext('2d'), ROOM = [[T.citrus, 'citrus'], [T.mango, 'mango'], [T.cherry, 'cherry'], [T.lychee, 'lychee'], [T.mint, 'mint'], [T.berry, 'berry']];
function words(time) {
  g.textBaseline = 'alphabetic';
  if (E.line > 0) { g.globalAlpha = E.line; g.fillStyle = '#4a0410'; g.font = `700 68px ${BODY}`; g.textAlign = 'right'; g.fillText('Way too', W - 62, 920 + (1 - E.line) * 24); g.fillText('hot.', W - 62, 992 + (1 - E.line) * 24); }
  const room = ROOM.filter(([t]) => time >= t + (t === T.citrus ? 0.4 : 0.1)).at(-1);
  if (room && time < T.parade) { g.globalAlpha = Math.min(1, (time - T.citrus - 0.4) * 5); g.fillStyle = FLAVORS[room[1]].text; g.font = `120px ${DISPLAY}`; const left = room[1] === 'mint' || room[1] === 'mango' || room[1] === 'cherry' || room[1] === 'citrus'; g.textAlign = left ? 'left' : 'right'; g.fillText(`${Math.round(E.heat)}°`, left ? 62 : W - 62, 1000); }
  if (time >= T.lineup && time < END) ROOM.forEach(([t, id], i) => { const k = Math.min(1, Math.max(0, (time - T.lineup - 0.35 - i * 0.07) * 5)); g.globalAlpha = k; g.fillStyle = FLAVORS[id].text; g.font = `104px ${DISPLAY}`; g.textAlign = 'center'; g.fillText(`${[26, 21, 16, 12, 7, 4][i]}°`, (i + 0.5) * W / 6 + 10, 985 + (1 - k) * 40); });
  if (E.rings > 0) { g.globalAlpha = 1; const far = Math.hypot(W, H) / 2; [...IDS.map((id) => FLAVORS[id].room), '#ff9dc4'].forEach((col, i) => { const r = Math.max(0, E.rings * 1.75 - i * 0.125) * far; if (r) { g.fillStyle = col; g.beginPath(); g.arc(W / 2, H / 2, r, 0, 7); g.fill(); } }); }
  if (E.tag > 0) { g.globalAlpha = E.tag; g.fillStyle = '#4a0410'; g.textAlign = 'left'; g.font = `700 78px ${BODY}`; g.fillText('Crack open the cold.', 62, 850 + (1 - E.tag) * 24); g.font = `600 50px ${BODY}`; g.fillText('Best served at 2°.', 64, 928 + (1 - E.tag) * 24); }
  g.globalAlpha = 1;
}
let ended = false;
function draw(frame, blur = BLUR) {
  const time = frame / FPS; if ((time >= END) !== ended) { ended = !ended; WORDS[2] = ended ? BRAND : CLAIM; world.layout(); }
  for (let i = 0; i < blur; i++) {                        // a half-open shutter: several moments averaged into one frame
    const t = time + (i / blur) * (0.5 / FPS); tl.time(t); world.render(t, 0, 0); g.globalAlpha = 1 / (i + 1); g.drawImage(gl, 0, 0, W, H);
  }
  g.globalAlpha = 1; words(time);
}
Object.assign(window, { draw, LENGTH, FPS, async sheet(times, w = 480) { const s = document.createElement('canvas'), n = 4; s.width = w * n; s.height = Math.ceil(times.length / n) * w * 9 / 16; const x = s.getContext('2d'); times.forEach((t, i) => { draw(Math.round(t * FPS)); x.drawImage(out, (i % n) * w, Math.floor(i / n) * w * 9 / 16, w, w * 9 / 16); }); await send(s, 'sheet.jpg', 0.85); return 'ok'; },
  async film(from = 0, to = Math.round(LENGTH * FPS)) { const t0 = performance.now(); for (let f = from; f < to; f++) { draw(f); await send(out, `frame-${f}`, 0.97); window.done = f; } await fetch('http://127.0.0.1:5191/end', { method: 'POST' }); return (performance.now() - t0) / 1000; } });
const send = async (canvas, name, q) => { const b = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', q)), r = await fetch(`http://127.0.0.1:5191/${name}`, { method: 'POST', body: b }); if (!r.ok) throw new Error(`${name}: ${r.status}`); };
document.title = 'ready';
