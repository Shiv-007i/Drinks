import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { IDS } from './flavors.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LENGTH = 13.2;                                   // screens of scroll
const MARKS = { door: 0, citrus: 4.85, mango: 7.1, berry: 8.6, freeze: 10.7, lineup: 12.7 };

// Room edges, one per flavour. Each returns an SVG path for clip-path.
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const WIPES = {
  syrup(p, W, H) {                                     // runs down from the top in uneven drips
    let d = 'M0,0'; const n = 108, lanes = 9;
    for (let i = 0; i <= n; i++) {
      const x = i / n, lane = Math.min(lanes - 1, Math.floor(x * lanes)), t = x * lanes - lane;
      const drip = Math.sin(Math.PI * t) ** 1.6 * (0.18 + 0.62 * hash(lane + 3));
      d += `L${(x * W).toFixed(1)},${(H * (p * 1.12 - 0.02 + drip * Math.sin(Math.PI * p) * 0.9)).toFixed(1)}`;
    }
    return `${d}L${W},0Z`;
  },
  static(p, W, H) {                                    // bars switch on out of order
    let d = ''; const n = 22, h = H / n;
    for (let i = 0; i < n; i++) {
      const q = Math.round(clamp01(p * 1.7 - hash(i + 9) * 0.7) * 7) / 7; if (!q) continue;
      d += `M${i % 2 ? W * (1 - q) : 0},${i * h - 1}h${W * q}v${h + 2}h${-W * q}Z`;
    }
    return d || 'M0,0Z';
  },
  frost(p, W, H) {                                     // crystals close in from the edges
    let d = `M0,0H${W}V${H}H0Z`; const n = 120, R = Math.hypot(W, H) * 0.8 * (1 - p);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, spike = (i % 2 ? 1 : 0.8 - 0.3 * hash(i)) * (0.86 + 0.14 * Math.sin(a * 5));
      d += `${i ? 'L' : 'M'}${(W / 2 + Math.cos(a) * R * spike).toFixed(1)},${(H / 2 + Math.sin(a) * R * spike).toFixed(1)}`;
    }
    return `${d}Z`;
  },
};

// Sets each giant word to an exact fraction of the window width
export function fitType() {
  const range = document.createRange(), full = document.documentElement.clientWidth;
  for (const el of $$('[data-fit]')) {
    el.style.fontSize = '100px'; range.selectNodeContents(el);
    const w = range.getBoundingClientRect().width;
    if (w) el.style.fontSize = `${(100 * full * el.dataset.fit) / w}px`;
  }
}

export function startFilm(world) {
  const { S, LID_Y, MOUTH_Z, TUNNEL } = world, root = document.documentElement, film = $('#film'), stage = $('.stage'), c = S.cam;
  root.classList.add('moving'); root.style.setProperty('--film', `${(LENGTH + 1) * 100}vh`);
  for (const el of $$('[data-letters]')) if (!el.children.length) el.innerHTML = [...el.textContent].map((l) => `<span>${l}</span>`).join('');
  const letters = Object.fromEntries(IDS.map((id) => [id, $$(`.${id}-type [data-letters] span`)]));

  const bg = (id) => $(`#${id} .backdrop`), copy = (id) => $(`#${id} .copy`), bands = $$('.bands i');
  const E = { heat: 31, year: 2027, syrup: 0, static: 0, frost: 0, fg: '#4a0410', nav: '#4a0410' };
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  const to = (o, v, at, duration, ease = 'power2.inOut') => tl.to(o, { ...v, duration, ease }, at);
  const at = (o, v, t) => tl.set(o, v, t);
  const show = (id, t0, t1, { ease = 'power3.out', ...from } = {}, out = {}) => {
    const rest = Object.fromEntries(Object.keys(from).map((k) => [k, 0]));
    gsap.set(copy(id), { opacity: 0, ...from });
    tl.set(copy(id), { visibility: 'visible' }, t0).to(copy(id), { opacity: 1, ...rest, duration: 0.22, ease }, t0);
    if (t1) tl.to(copy(id), { opacity: 0, duration: 0.14, ...out }, t1).set(copy(id), { visibility: 'hidden' }, t1 + 0.14);
  };

  // The door. So close it is only metal and colour, then back.
  Object.assign(c, { x: 0.25, y: 0.75, z: 6.6, tx: 0.05, ty: 0.55, tz: 0 }); Object.assign(S.citrus, { rz: -0.24, ry: -0.35, rx: 0.12 }); S.air = 0.8;
  gsap.set($$('.backdrop, .copy'), { visibility: 'hidden' });   // inline start state, so rewinding restores it
  gsap.set([bg('door'), copy('door')], { visibility: 'visible' });
  to(copy('door'), { opacity: 0 }, 0.75, 0.2); at(copy('door'), { visibility: 'hidden' }, 0.95);
  to(c, { x: 0, y: 0, z: 12, tx: 0, ty: 0 }, 0, 1, 'sine.inOut'); to(S.citrus, { rz: 0, ry: 0, rx: 0.05 }, 0, 1.05, 'sine.inOut');

  // The crack
  to(c, { y: 6.2, z: 3.6, ty: LID_Y - 0.1, tz: 0.1, up: 0.25 }, 1.05, 0.7); to(S.citrus, { rx: 0 }, 1.06, 0.5); to(S, { air: 0 }, 1.1, 0.4);
  to(S.citrus, { tab: 0.55 }, 1.7, 0.34, 'power2.in');
  to(S.citrus, { tab: 1.05 }, 2.05, 0.12, 'power4.in'); to(S.citrus, { flap: 1.75 }, 2.12, 0.14, 'back.out(1.6)');
  to(S, { burst: 1 }, 2.14, 0.06); to(S, { burstRise: 5 }, 2.14, 1, 'power3.out'); to(S, { burst: 0 }, 2.75, 0.3);
  to(S.citrus, { tab: 0.1 }, 2.35, 0.35);
  // The dive
  to(c, { y: LID_Y + 1.5, z: MOUTH_Z + 0.02, ty: LID_Y - 3, tz: MOUTH_Z, up: 1, fov: 42 }, 2.35, 0.64);
  to(c, { y: LID_Y - 0.55, ty: LID_Y - 5, z: 0.03, tz: 0 }, 3, 0.44, 'power1.in'); to(S, { rush: 1 }, 3.22, 0.15);
  at(bg('door'), { visibility: 'hidden' }, 3.18); at(bg('citrus'), { visibility: 'visible' }, 3.18);
  to(S, { tunnel: 1 }, 3.18, 0.3, 'power1.inOut'); to(c, { fov: 62 }, 3.3, 0.7);
  to(c, { y: LID_Y - TUNNEL + 0.9, ty: LID_Y - TUNNEL - 6 }, 3.45, 0.85, 'power2.in');
  to(S, { rush: 0 }, 4.18, 0.11);

  // Same can, new room
  const cut = 4.32;
  at(c, { x: 0, y: 0, z: 12, tx: 0, ty: 0, tz: 0, up: 0, fov: 28 }, cut); at(S, { tunnel: 0 }, cut);
  at(S.citrus, { y: -6.5, ry: -3.4, rz: 0.5 }, cut);
  to(S.citrus, { y: -0.05, ry: 0.12, rz: 0.13 }, cut + 0.02, 0.42, 'back.out(1.5)');
  to(S.fruit, { citrus: 1 }, cut + 0.12, 0.3, 'back.out(1.9)'); to(S, { air: 0.7 }, cut, 0.3);
  show('citrus', 4.58, 5.62, { x: -80, ease: 'steps(3)' }, { x: -60 });
  for (const [t, slice, ry] of [[5.0, 0.3, 0.5], [5.25, 0.6, -0.35], [5.5, 1, 0.2]]) {   // snaps, never glides
    to(S.fruit, { slice }, t, 0.09, 'power4.out'); to(S.citrus, { ry, rz: -ry * 0.3 }, t + 0.02, 0.1, 'power4.out');
  }

  // Mango pours in over the top
  at(bg('mango'), { visibility: 'visible' }, 5.6); to(E, { syrup: 1 }, 5.65, 0.62, 'sine.inOut');
  to(S.citrus, { y: -7, rz: -0.6 }, 5.68, 0.5, 'power2.in'); to(S.fruit, { citrus: 0 }, 5.72, 0.3, 'power2.in'); at(S.citrus, { on: 0 }, 6.2);
  at(S.mango, { on: 1, x: 2.7, y: 7, rz: -0.35, ry: 1.6 }, 5.6); to(S.mango, { y: 0, rz: -0.1, ry: -0.15 }, 5.85, 0.7, 'sine.out');
  to(S.fruit, { mango: 1 }, 5.95, 0.65, 'sine.out'); to(S.fruit, { pour: 1 }, 6.0, 1.2, 'sine.inOut');
  show('mango', 6.4, 7.42, { y: 40, ease: 'sine.out' }, { y: 40 }); to(S.mango, { ry: 0.5, rz: 0.04 }, 6.58, 0.9, 'sine.inOut');

  // Berry switches on
  at(bg('berry'), { visibility: 'visible' }, 7.45); to(E, { static: 1 }, 7.47, 0.42, 'none');
  at(S.mango, { on: 0 }, 7.68); at(S.fruit, { mango: 0 }, 7.68);
  at(S.berry, { x: -2.75, rz: 0.12, ry: -0.6 }, 7.45);
  for (const [t, on] of [[7.7, 1], [7.74, 0], [7.8, 1], [7.83, 0], [7.88, 1]]) at(S.berry, { on, x: on && t < 7.85 ? -2.2 : -2.75 }, t);
  to(S.fruit, { berry: 1 }, 7.7, 0.3, 'power3.out'); to(S.fruit, { wall: 1 }, 7.75, 0.5, 'steps(9)');
  show('berry', 7.98, 9.12, { x: 60, ease: 'steps(4)' }, { x: 40, ease: 'steps(3)' }); to(S.berry, { ry: 0.25, rz: -0.06 }, 7.95, 1.2, 'sine.inOut');

  // The freeze. Almost nothing moves.
  to(S.fruit, { wall: 0 }, 9.15, 0.3, 'steps(7)'); to(S.fruit, { berry: 0 }, 9.2, 0.35);
  at(bg('freeze'), { visibility: 'visible' }, 9.25); to(E, { frost: 1 }, 9.27, 0.6, 'power1.out');
  to(S.berry, { x: 0, rz: 0, ry: 0 }, 9.2, 0.7); to(S, { air: 0 }, 9.2, 0.4);
  to(c, { z: 6.4, y: 0.5, ty: 0.42 }, 9.45, 1.2, 'sine.inOut'); to(S.berry, { cold: 1 }, 9.45, 1.1, 'none'); to(S.berry, { frost: 0.36 }, 9.6, 1.2, 'none');
  show('freeze', 10.1, 11.2, { ease: 'none' }); to(S.berry, { ry: 0.35, rz: 0.07 }, 10.3, 0.95, 'sine.inOut');

  // The line-up
  at(bg('lineup'), { visibility: 'visible', background: 'transparent' }, 11.25);
  bands.forEach((b, i) => tl.fromTo(b, { yPercent: i === 1 ? -101 : 101 }, { yPercent: 0, duration: 0.38, ease: 'power3.inOut' }, 11.28 + i * 0.07));
  to(c, { z: 12.6, y: 0, ty: 0 }, 11.25, 0.6); to(S.berry, { x: 3.65, y: -0.1, ry: 0, rz: 0, s: 0.86, cold: 0.6, frost: 0 }, 11.28, 0.55);
  at(S.citrus, { on: 1, x: -3.65, y: -7, rz: 0, ry: -2.5, s: 0.86, cold: 0.6, tab: 0, flap: 0 }, 11.3); at(S.mango, { on: 1, x: 0, y: 7, rz: 0, ry: 2.5, s: 0.86, cold: 0.6 }, 11.3);
  to(S.citrus, { y: -0.1, ry: 0 }, 11.42, 0.5, 'back.out(1.2)'); to(S.mango, { y: -0.1, ry: 0 }, 11.42, 0.6, 'sine.out');
  show('lineup', 11.95, 0, { ease: 'none' });
  at({}, {}, LENGTH);

  // Temperature falls all the way; the lettering refreezes with it
  for (const [heat, year, t, d] of [[24, 2016, 0, 4.2], [15, 1999, 4.3, 2.9], [9, 1988, 7.3, 1.8], [2, 1979, 9.2, 1.2]]) to(E, { heat, year }, t, d, 'none');
  // Header colour follows the room
  for (const [t, fg] of [[3.4, '#fff'], [4.3, '#3d0209'], [5.95, '#55072c'], [7.6, '#fff'], [9.5, '#0a2470'], [11.45, '#26060f']]) at(E, { fg, nav: t > 11 ? '#fff' : fg }, t);

  let last = {}, W = 1, H = 1;
  const clip = (id, fn, p) => { if (last[id] === p) return; last[id] = p; bg(id).style.clipPath = p >= 1 ? 'none' : `path(evenodd, "${WIPES[fn](p, W, H)}")`; };
  function paint(t, now) {
    clip('mango', 'syrup', E.syrup); clip('berry', 'static', E.static); clip('freeze', 'frost', E.frost);
    const y = Math.round(E.year), h = Math.round(E.heat);
    if (y !== last.y) root.style.setProperty('--year', last.y = y);
    if (h !== last.h) $('#temp').textContent = `${last.h = h}°`;
    const past = scrollY > st.end + innerHeight * 0.9, fg = past ? '#0a2470' : E.fg, nav = past ? fg : E.nav;
    if (past !== last.past) root.classList.toggle('past', last.past = past);
    if (fg !== last.fg) root.style.setProperty('--fg', last.fg = fg);
    if (nav !== last.nav) { root.style.setProperty('--nav', last.nav = nav); root.style.setProperty('--nav-ink', nav === '#fff' ? '#1512a0' : '#fff'); }
    // Each room's lettering has its own physics
    if (t > 4.2 && t < 6.3) {
      const k = S.fruit.slice;
      letters.citrus.forEach((l, i) => { l.style.transform = `translate(${k * (i % 2 ? 9 : -7)}%, ${k * ((i % 3) - 1) * 16}%) rotate(${k * (i % 2 ? 7 : -9)}deg)`; });
    }
    if (t > 5.6 && t < 7.95) letters.mango.forEach((l, i) => { const a = now * 1.1 - i * 0.75; l.style.transform = `translateY(${Math.sin(a) * 7}%) scaleY(${1 + Math.sin(a) * 0.1}) skewX(${Math.cos(a) * 4}deg)`; });
    const n = Math.floor(now * 9);
    if (t > 7.4 && t < 9.9 && n !== last.n) { last.n = n; letters.berry.forEach((l, i) => { const r = hash(n * 3 + i * 17); l.style.transform = r > 0.86 ? `translateX(${(r - 0.93) * 170}%) scaleY(${0.85 + hash(n + i) * 0.3})` : ''; }); }
  }

  const st = ScrollTrigger.create({ trigger: film, start: 'top top', end: 'bottom bottom', scrub: 0.7, animation: tl });

  // Drag to spin in the line-up
  const off = new AbortController(), on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: off.signal });
  const held = { id: null, x: 0 }, vel = {}, goal = {}, order = ['citrus', 'mango', 'berry'];
  const inLine = () => tl.time() > 11.9;
  on(stage, 'pointerdown', (e) => {
    if (!inLine() || e.target.closest('button')) return;
    held.id = order[Math.min(2, Math.floor((e.clientX / innerWidth) * 3))]; held.x = e.clientX; delete goal[held.id]; stage.classList.add('held');
  });
  on(window, 'pointermove', (e) => {
    world.mouse.tx = (e.clientX / innerWidth) * 2 - 1; world.mouse.ty = (e.clientY / innerHeight) * 2 - 1;
    if (held.id) { const d = (e.clientX - held.x) * 0.011; held.x = e.clientX; S[held.id].spin += d; vel[held.id] = d; }
  });
  for (const ev of ['pointerup', 'pointercancel']) on(window, ev, () => { held.id = null; stage.classList.remove('held'); });
  $$('[data-spin]').forEach((b) => on(b, 'click', () => { const id = b.dataset.spin; goal[id] = (Math.round((goal[id] ?? S[id].spin) / Math.PI) + 1) * Math.PI; vel[id] = 0; }));
  function spin() {
    stage.classList.toggle('grab', inLine());
    for (const id of IDS) {
      const s = S[id];
      if (tl.time() < 11.3) { s.spin = 0; vel[id] = 0; delete goal[id]; }
      else if (goal[id] !== undefined) s.spin += (goal[id] - s.spin) * 0.09;
      else if (held.id !== id) { s.spin += vel[id] || 0; vel[id] = (vel[id] || 0) * 0.95; }
    }
  }

  // Render loop: sleeps when the film is off screen, drops resolution if the machine struggles
  let slow = 0, frames = 0, prev = performance.now();
  function tick() {
    const now = performance.now(), dt = now - prev; prev = now;
    paint(tl.time(), now / 1000);
    if (document.hidden || film.getBoundingClientRect().bottom <= 0) return;
    if (dt < 200 && ++frames > 60) {
      slow = Math.max(0, slow + (dt > 24 ? 1 : -0.5));
      if (slow > 45 && world.dpr > 0.8) { world.setQuality(Math.max(0.75, world.dpr * 0.75)); slow = frames = 0; }
    }
    spin(); world.render(now / 1000);
  }

  let lastW = 0;
  function onResize() {
    W = stage.clientWidth; H = stage.clientHeight; last = {}; world.resize();
    if (W !== lastW) { lastW = W; fitType(); ScrollTrigger.refresh(); }
  }
  on(window, 'resize', onResize); onResize(); gsap.ticker.add(tick);

  const jump = (id) => {
    const y = id in MARKS ? st.start + (MARKS[id] / LENGTH) * (st.end - st.start) : $(`#${id}`).getBoundingClientRect().top + scrollY;
    scrollTo({ top: y, behavior: Math.abs(y - scrollY) > innerHeight * 4 ? 'instant' : 'smooth' });
  };
  on(document, 'click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a || a.hash.length < 2) return;
    e.preventDefault(); jump(a.hash.slice(1));
    if (a.classList.contains('skip')) $('#order-form button')?.focus({ preventScroll: true });
  });
  if (/^#[a-z]+$/.test(location.hash) && $(location.hash)) jump(location.hash.slice(1));

  return { tl, st, S, E, LENGTH, world, stop() {               // back to the still version
    off.abort(); gsap.ticker.remove(tick); st.kill(); tl.kill(); root.classList.remove('moving', 'past'); root.removeAttribute('style');
    $$('.backdrop, .copy, [data-letters] span').forEach((el) => el.removeAttribute('style'));
    gsap.set(bands, { clearProps: 'transform' }); fitType();
  } };
}
