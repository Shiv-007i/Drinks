import { FLAVORS, IDS } from './flavors.js';

// Flat screen-print artwork for the shop: one motif per flavour, in plain SVG. CSS moves it when a poster is touched.
const { sin, cos, PI } = Math, TAU = PI * 2, times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const at = (r, a) => `${(cos(a) * r).toFixed(1)} ${(sin(a) * r).toFixed(1)}`;
const blob = (R, k, n, turn) => `M${times(72, (i) => { const a = (i / 72) * TAU; return `${i ? 'L' : ''}${at(R + k * sin(a * n + turn), a)}`; })}Z`;
const petal = 'M0 46C-46 6-32-44 0-32C32-44 46 6 0 46Z', leaf = 'M0 0C-44-34-40-104 0-150C40-104 44-34 0 0Z';
const cherry = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ff2e4d"/><path d="M${x - r * 0.55} ${y - r * 0.1}A${r * 0.56} ${r * 0.56} 0 0 1 ${x - r * 0.1} ${y - r * 0.56}" fill="none" stroke="#ffd5d9" stroke-width="${r * 0.15}" stroke-linecap="round"/>`;

const ART = {
  citrus: () => `<g class="turn"><circle r="190" fill="#ffc21f"/><circle r="174" fill="#ffe9cf"/><g fill="#d5121f" stroke="#d5121f" stroke-width="12" stroke-linejoin="round">${times(10, (i) => { const a = (i / 10) * TAU; return `<path d="M${at(34, a)}L${at(152, a - 0.22)}A152 152 0 0 1 ${at(152, a + 0.22)}Z"/>`; })}</g></g>`,
  mango: () => `<path class="turn" d="${blob(176, 14, 5, 0)}" fill="#ff7a12"/><path class="back" d="${blob(138, 13, 4, 1)}" fill="#c4124f"/><path class="turn" d="${blob(98, 11, 5, 2)}" fill="#ff7a12"/><path class="back" d="${blob(60, 8, 3, 0)}" fill="#ffe27a"/>`,
  cherry: () => `<g fill="none" stroke="#a01030" stroke-width="5">${times(4, (i) => `<circle r="${70 + i * 38}"/>`)}</g><g class="turn">${cherry(-108, 0, 30)}${cherry(74, 80, 22)}${cherry(20, -145, 26)}</g><g class="back">${cherry(184, 0, 15)}${cherry(-90, 160, 19)}${cherry(-60, -36, 14)}</g>`,
  lychee: () => ['turn', 'back'].map((c, k) => `<g class="${c}">${times(9, (i) => { const n = i * 2 + k, a = n * 2.4, r = 44 + n * 8.4; return `<path d="${petal}" transform="translate(${at(r, a)}) rotate(${n * 67}) scale(${0.72 + (n % 4) * 0.16})" fill="${['#fff4f1', '#ff7f93', '#e0294a'][n % 3]}"/>`; })}</g>`).join(''),
  mint: () => `<g class="turn" fill="#00724a">${times(9, (i) => `<path d="M0 0L${at(200, (i / 9) * TAU)}L${at(150, (i / 9) * TAU + 0.36)}Z"/>`)}</g><g class="back">${times(6, (i) => `<g transform="rotate(${i * 60 + 12}) translate(0 -18)"><path d="${leaf}" fill="${i % 2 ? '#c8f04a' : '#dcff66'}"/><path d="M0-14V-128M0-50l-17-17M0-50l17-17M0-84l-13-14M0-84l13-14" fill="none" stroke="#00a86b" stroke-width="5" stroke-linecap="round"/></g>`)}</g>`,
  berry: () => times(9, (i) => { const n = 3 + ((i * 5) % 7); return `<g class="bar" style="--i:${i}">${times(n, (j) => `<rect x="${-196 + i * 44}" y="${160 - j * 38}" width="36" height="28" rx="6" fill="${(i * 3 + j) % 4 ? '#ff2f86' : '#8fa2ff'}"/>`)}</g>`; }),
};
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html; return t.content.firstElementChild; };   // only ever given the strings above
export const posterArt = (id) => el(`<svg class="art" viewBox="-200 -200 400 400" aria-hidden="true">${ART[id]()}</svg>`);

// The can, redrawn as flat print: outline, ink, lettering, two strips of light
const BODY = 'M36 34H164C176 54 188 60 188 82V290C188 312 178 320 166 338H34C22 320 12 312 12 290V82C12 60 24 54 36 34Z', SHAPE = `<path d="${BODY}"/><rect x="29" y="10" width="142" height="22" rx="9"/><rect x="36" y="334" width="128" height="18" rx="8"/>`;
let made = 0;
export function flatCan(id) {
  const F = FLAVORS[id], k = `can${made++}`, line = (word, x) => `<text transform="translate(${x} 312) rotate(-90)" font-size="92" textLength="244" lengthAdjust="spacingAndGlyphs">${word}</text>`;
  return el(`<svg class="flat-can" viewBox="-10 0 226 372" aria-hidden="true"><clipPath id="${k}"><path d="${BODY}"/></clipPath>
    <g transform="translate(9 11)" opacity=".28" stroke="#000" stroke-width="13" stroke-linejoin="round">${SHAPE}</g><g fill="#fff" stroke="#fff" stroke-width="13" stroke-linejoin="round">${SHAPE}</g>
    <rect x="36" y="334" width="128" height="18" rx="8" fill="#9aa7af"/><path d="M34 34L40 24H160L166 34Z" fill="#aab6bd"/><rect x="29" y="10" width="142" height="17" rx="8" fill="#d6dde1"/><rect x="46" y="14" width="62" height="5" rx="2.5" fill="#fff"/>
    <g clip-path="url(#${k})"><rect width="200" height="372" fill="${F.field}"/><g transform="translate(118 236) scale(.72)" opacity="${{ citrus: 0.42, lychee: 0.4, mint: 0.45, mango: 0.75 }[id] || 1}">${ART[id]()}</g><rect y="318" width="200" height="30" fill="#c3ccd2"/><rect y="314" width="200" height="6" fill="${F.deep}"/>
    <g fill="${F.ink}" font-family="Climate Crisis Variable" style="font-variation-settings:'YEAR' 1979">${line('FIZZ', 93)}${line('CLUB', 171)}</g><rect x="24" y="30" width="11" height="320" fill="#fff" opacity=".5"/><rect x="174" y="30" width="20" height="320" opacity=".16"/></g></svg>`);
}

export const rays = () => el(`<svg class="rays" viewBox="-100 -100 200 200" aria-hidden="true">${times(36, (i) => `<path fill="${FLAVORS[IDS[i % 6]].room}" d="M0 0L${at(140, (i / 36) * TAU)}L${at(140, ((i + 1.04) / 36) * TAU)}Z"/>`)}</svg>`);

// Payments, for now: a sign on the till
export const paymentSign = () => el(`<svg class="sign" viewBox="0 0 520 300" role="img" aria-label="Payments are coming soon"><g transform="rotate(9 400 190)"><rect x="276" y="106" width="226" height="144" rx="18" fill="#2320e6"/><rect x="276" y="134" width="226" height="28" fill="#0a0560"/><rect x="298" y="184" width="42" height="30" rx="6" fill="#ffc21f"/><circle cx="446" cy="214" r="19" fill="#ff2f86"/><circle cx="470" cy="214" r="19" fill="#ffc21f" opacity=".9"/></g>
  <g class="swing"><path d="M52 122L190 24L328 122" fill="none" stroke="#4a0410" stroke-width="7" stroke-linejoin="round"/><rect x="20" y="118" width="340" height="150" rx="20" fill="#4a0410" transform="translate(8 9)"/><rect x="20" y="118" width="340" height="150" rx="20" fill="#ffb70f"/><rect x="33" y="131" width="314" height="124" rx="12" fill="none" stroke="#4a0410" stroke-width="4"/>
  <g fill="#b30a12" font-family="Climate Crisis Variable" text-anchor="middle" style="font-variation-settings:'YEAR' 1979"><text x="190" y="190" font-size="46" textLength="270" lengthAdjust="spacingAndGlyphs">COMING</text><text x="190" y="240" font-size="46" textLength="270" lengthAdjust="spacingAndGlyphs">SOON</text></g></g><circle cx="190" cy="24" r="11" fill="#b30a12"/></svg>`);

// The bento: each layer holds twelve six-packs. A full layer slides aside to show the one below, seen from above.
const FITS = 12, line = []; let layer = 0, wanted = 0, seen = false, trays = [];
const bento = document.querySelector('#box'), says = document.querySelector('#box-says'), nav = document.querySelector('#layers'), [up, down] = nav.querySelectorAll('button');
// Lids are drawn once and only repainted when their six-pack changes. Sliding just moves the finished tray.
function newTray() {
  const t = document.createElement('div'); t.className = 'tray'; t.style.zIndex = 50 - trays.length;
  t.append(...Array.from({ length: FITS }, () => { const d = document.createElement('div'); d.className = 'pack none'; d.innerHTML = '<i></i>'.repeat(6); return d; }));
  trays.push(t); bento.append(t);
}
function paintLids(fresh) {
  trays.forEach((t, k) => [...t.children].forEach((d, i) => {
    const n = k * FITS + i, id = line[n] || ''; if ((d.dataset.id || '') === id) return;
    d.dataset.id = id; d.className = `pack${id ? '' : ' none'}${id && n >= fresh ? ' fresh' : ''}`; if (id) d.style.setProperty('--c', FLAVORS[id].room);
  }));
}
function place() {
  trays.forEach((t, k) => { t.classList.toggle('aside', k < layer); t.classList.toggle('below', k > layer); });
  nav.hidden = trays.length < 2; up.disabled = !layer; down.disabled = layer >= trays.length - 1; nav.querySelector('span').textContent = `Layer ${layer + 1} of ${trays.length}`;
}
function goLayer(k) { wanted = Math.min(trays.length - 1, Math.max(0, k)); if (seen) { layer = wanted; place(); } }
export function fillBox(cart) {
  const before = line.length; let first = Infinity;
  for (const id of IDS) { let n = line.filter((x) => x === id).length; for (; n < cart[id]; n++) { first = Math.min(first, line.length); line.push(id); } for (; n > cart[id]; n--) line.splice(line.lastIndexOf(id), 1); }
  const need = Math.max(1, Math.ceil(line.length / FITS));
  while (trays.length < need) newTray();
  while (trays.length > need) trays.pop().remove();
  layer = Math.min(layer, need - 1); wanted = Math.min(wanted, need - 1); paintLids(first); place();
  if (line.length > before) goLayer(Math.floor((line.length - 1) / FITS));
  says.textContent = !line.length ? 'Your box is empty. Pick a poster and watch it fill.' : `${line.length * 6} cans in your box${need > 1 ? `, packed in ${need} layers` : ''}.`;
}
up.addEventListener('click', () => goLayer(layer - 1)); down.addEventListener('click', () => goLayer(layer + 1));
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && wanted !== layer) setTimeout(() => goLayer(wanted), 450); }, { threshold: 0.35 }).observe(bento);   // layers slide when you can see them
{ // drag a layer from side to side
  let x0 = null, t = null, dx = 0; const free = () => { if (t) { t.style.transition = t.style.transform = ''; } t = null; x0 = null; };
  bento.addEventListener('pointerdown', (e) => { if (trays.length > 1) { x0 = e.clientX; dx = 0; bento.setPointerCapture(e.pointerId); } });
  bento.addEventListener('pointermove', (e) => { if (x0 === null) return; dx = e.clientX - x0; const next = dx < 0 ? trays[layer + 1] && trays[layer] : trays[layer - 1]; if (t && t !== next) { t.style.transition = t.style.transform = ''; } t = next; if (t) { t.style.transition = 'none'; t.style.transform = dx < 0 ? `translateX(${dx}px)` : `translateX(calc(-100% - 40px + ${dx}px))`; } });
  bento.addEventListener('pointerup', () => { const go = Math.abs(dx) > 60 && t ? (dx < 0 ? 1 : -1) : 0; free(); if (go) goLayer(layer + go); }); bento.addEventListener('pointercancel', free);
}

// Posters spring to life the first time they come into view
export function wakePosters() {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('awake'); io.unobserve(e.target); } }), { threshold: 0.25 });
  document.querySelectorAll('.poster, .mix').forEach((p) => io.observe(p));
}
