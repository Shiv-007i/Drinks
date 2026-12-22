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

// The box, seen from above: every six-pack in the cart is six lids in it
const SHOWN = 12, had = {};
export function fillBox(cart) {
  const box = document.querySelector('#box'), all = IDS.flatMap((id) => Array.from({ length: cart[id] }, (_, i) => ({ id, fresh: i >= (had[id] ?? 24) }))), extra = Math.max(0, all.length - SHOWN);
  for (const id of IDS) had[id] = cart[id];
  box.replaceChildren(...Array.from({ length: SHOWN }, (_, i) => {
    const p = all[i], d = document.createElement('div'); d.className = `pack${p ? '' : ' none'}${p?.fresh ? ' fresh' : ''}`; if (p) d.style.setProperty('--c', FLAVORS[p.id].room); d.innerHTML = '<i></i>'.repeat(6); return d;
  }));
  document.querySelector('#box-says').textContent = !all.length ? 'Your box is empty. Pick a poster and watch it fill.' : `${all.length * 6} cans in your box${extra ? `, ${extra * 6} of them hiding underneath` : ''}.`;
}

// Posters spring to life the first time they come into view
export function wakePosters() {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('awake'); io.unobserve(e.target); } }), { threshold: 0.25 });
  document.querySelectorAll('.poster, .mix').forEach((p) => io.observe(p));
}
