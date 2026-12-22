import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { FLAVORS, IDS } from './flavors.js';

gsap.registerPlugin(ScrollTrigger); gsap.ticker.lagSmoothing(0);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LENGTH = 18.4, PACE = 118;                        // timeline units, and how much scroll (vh) each one gets
const T = { citrus: 4.32, mango: 5.75, cherry: 7.35, lychee: 8.95, mint: 10.55, berry: 12.15, freeze: 13.9, lineup: 16.2 };   // when each room takes over
const MARKS = { door: 0, citrus: 5.0, mango: 7.05, cherry: 8.65, lychee: 10.25, mint: 11.85, berry: 13.4, freeze: 15.5, lineup: 17.8 };

// Still version only: sets each giant word to an exact fraction of the window width
export function fitType() {
  const range = document.createRange(), full = document.documentElement.clientWidth;
  for (const el of $$('[data-fit]')) {
    el.style.fontSize = '100px'; range.selectNodeContents(el);
    const w = range.getBoundingClientRect().width; if (w) el.style.fontSize = `${(100 * full * el.dataset.fit) / w}px`;
  }
}

export function startFilm(world) {
  const { S, LID_Y, MOUTH_Z, TUNNEL } = world, root = document.documentElement, film = $('#film'), stage = $('.stage'), c = S.cam;
  root.classList.add('moving'); root.style.setProperty('--film', `${LENGTH * PACE + 100}vh`); fitType();
  const copy = (id) => $(`#${id} .copy`), E = { heat: 31, fg: '#4a0410', nav: '#4a0410' };
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  const to = (o, v, at, duration, ease = 'power2.inOut') => tl.to(o, { ...v, duration, ease }, at), at = (o, v, t) => tl.set(o, v, t);
  gsap.set($$('.copy'), { visibility: 'hidden' });       // inline start state, so rewinding restores it
  const show = (id, t0, t1, { ease = 'power3.out', ...from } = {}, out = {}) => {
    const el = copy(id), rest = Object.fromEntries(Object.keys(from).map((k) => [k, 0])); gsap.set(el, { opacity: 0, ...from });
    tl.set(el, { visibility: 'visible' }, t0).to(el, { opacity: 1, ...rest, duration: 0.24, ease }, t0);
    if (t1) tl.to(el, { opacity: 0, duration: 0.16, ...out }, t1).set(el, { visibility: 'hidden' }, t1 + 0.16);
  };
  const turnPage = (page, t, d, ease = 'none') => to(S, { page }, t, d, ease);

  // The door: so close it is only metal and colour, then back
  Object.assign(c, { x: 0.25, y: 0.75, z: 6.6, tx: 0.05, ty: 0.55, tz: 0 }); Object.assign(S.citrus, { rz: -0.24, ry: -0.35, rx: 0.12 }); S.air = 0.8;
  gsap.set(copy('door'), { visibility: 'visible' }); to(copy('door'), { opacity: 0 }, 0.7, 0.2); at(copy('door'), { visibility: 'hidden' }, 0.9);
  to(c, { x: 0, y: 0, z: 12, tx: 0, ty: 0 }, 0, 1, 'sine.inOut'); to(S.citrus, { rz: 0, ry: 0, rx: 0.05 }, 0, 1.05, 'sine.inOut');
  // The crack
  to(c, { y: 6.2, z: 3.6, ty: LID_Y - 0.1, tz: 0.1, up: 0.25 }, 1.05, 0.7); to(S.citrus, { rx: 0 }, 1.06, 0.5); to(S, { air: 0 }, 1.1, 0.4);
  to(S.citrus, { tab: 0.55 }, 1.7, 0.34, 'power2.in'); to(S.citrus, { tab: 1.05 }, 2.05, 0.12, 'power4.in'); to(S.citrus, { flap: 1.75 }, 2.12, 0.14, 'back.out(1.6)');
  to(S, { burst: 1 }, 2.14, 0.06); to(S, { burstRise: 5 }, 2.14, 1, 'power3.out'); to(S, { burst: 0 }, 2.75, 0.3); to(S.citrus, { tab: 0.1 }, 2.35, 0.35);
  // The dive
  to(c, { y: LID_Y + 1.5, z: MOUTH_Z + 0.02, ty: LID_Y - 3, tz: MOUTH_Z, up: 1, fov: 42 }, 2.35, 0.64);
  to(c, { y: LID_Y - 0.55, ty: LID_Y - 5, z: 0.03, tz: 0 }, 3, 0.44, 'power1.in'); to(S, { rush: 1 }, 3.22, 0.15); at(S, { page: 1 }, 3.18);
  to(S, { tunnel: 1 }, 3.18, 0.3, 'power1.inOut'); to(c, { fov: 62 }, 3.3, 0.7); to(c, { y: LID_Y - TUNNEL + 0.9, ty: LID_Y - TUNNEL - 6 }, 3.45, 0.85, 'power2.in'); to(S, { rush: 0 }, 4.18, 0.11);

  // Citrus: same can, new room. Snaps, never glides.
  let t = T.citrus;
  at(c, { x: 0, y: 0, z: 12, tx: 0, ty: 0, tz: 0, up: 0, fov: 28 }, t); at(S, { tunnel: 0 }, t); at(S.citrus, { y: -6.5, ry: -3.4, rz: 0.5 }, t);
  to(S.citrus, { y: -0.05, ry: 0.12, rz: 0.13 }, t + 0.02, 0.42, 'back.out(1.5)'); to(S.fruit, { citrus: 1 }, t + 0.12, 0.34, 'back.out(1.7)'); to(S, { air: 0.7 }, t, 0.3);
  show('citrus', t + 0.28, T.mango - 0.02, { x: -80 }, { x: -60 });
  for (const [d, slice, ry] of [[0.72, 0.3, 0.5], [0.97, 0.6, -0.35], [1.22, 1, 0.2]]) { to(S.fruit, { slice }, t + d, 0.1, 'expo.out'); to(S, { kick: slice }, t + d, 0.1, 'expo.out'); to(S.citrus, { ry, rz: -ry * 0.3 }, t + d + 0.02, 0.12, 'expo.out'); }

  // Mango: everything moves like syrup
  t = T.mango; turnPage(2, t, 0.62, 'sine.inOut'); at(S, { kick: 0 }, t + 0.62);
  to(S.citrus, { y: -7, rz: -0.6 }, t + 0.03, 0.5, 'power2.in'); to(S.fruit, { citrus: 0 }, t + 0.1, 0.3, 'power2.in'); at(S.citrus, { on: 0 }, t + 0.6);
  at(S.mango, { on: 1, x: 2.7, y: 7, rz: -0.35, ry: 1.6 }, t); to(S.mango, { y: 0, rz: -0.1, ry: -0.15 }, t + 0.22, 0.75, 'sine.out');
  to(S.fruit, { mango: 1 }, t + 0.3, 0.7, 'sine.out'); to(S.fruit, { pour: 1 }, t + 0.36, 1.15, 'sine.inOut'); to(S.mango, { ry: 0.5, rz: 0.04 }, t + 0.98, 0.6, 'sine.inOut');
  show('mango', t + 0.72, T.cherry - 0.02, { y: 40, ease: 'sine.out' }, { y: 40 });

  // Cherry: gravity. The can swings in on an invisible stem while everything else orbits.
  t = T.cherry; turnPage(3, t, 0.55, 'power1.in'); to(S.mango, { x: 0, s: 0.02, ry: 5 }, t, 0.4, 'power2.in'); at(S.mango, { on: 0, s: 1 }, t + 0.42); to(S.fruit, { mango: 0 }, t, 0.35, 'power2.in');
  at(S.cherry, { on: 1, x: -3.4, y: 6.6, rz: -1.3, ry: -2.2 }, t + 0.36); to(S.cherry, { x: 0, y: 0, ry: 0 }, t + 0.38, 0.5, 'power3.out'); to(S.cherry, { rz: 0.06 }, t + 0.38, 0.95, 'elastic.out(1, 0.45)');
  to(S.fruit, { cherry: 1 }, t + 0.42, 0.6, 'power3.out'); to(S.cherry, { ry: 0.55 }, t + 0.95, 0.65, 'sine.inOut'); show('cherry', t + 0.75, T.lychee - 0.02, { y: -40 }, { y: -30 });

  // Lychee: weightless
  t = T.lychee; turnPage(4, t, 0.7, 'sine.inOut'); to(S.cherry, { y: 6.8, rz: 0.5, ry: 1.4 }, t, 0.6, 'power1.in'); at(S.cherry, { on: 0 }, t + 0.62); to(S.fruit, { cherry: 0 }, t, 0.45, 'power1.in');
  at(S.lychee, { on: 1, x: -2.6, y: -7, rz: 0.7, ry: -2.6, rx: 0.5 }, t); to(S.lychee, { y: 0, rz: 0.14, ry: -0.2, rx: 0.06 }, t + 0.2, 0.9, 'power2.out'); to(S.fruit, { lychee: 1 }, t + 0.3, 0.85, 'power2.out');
  to(S.lychee, { ry: 0.45, rz: 0.02, y: 0.12 }, t + 1.1, 0.48, 'sine.inOut'); show('lychee', t + 0.75, T.mint - 0.02, { ease: 'sine.out' });

  // Mint: struck once, like ice
  t = T.mint; turnPage(5, t, 0.42); to(S, { kick: 1 }, t + 0.3, 0.05); to(S, { kick: 0.35 }, t + 0.5, 0.5, 'expo.out');
  to(S.lychee, { x: -8, rz: 0.9 }, t, 0.24, 'power3.in'); at(S.lychee, { on: 0 }, t + 0.25); to(S.fruit, { lychee: 0 }, t, 0.22, 'power2.in');
  at(S.mint, { on: 1, x: 2.55, y: -7.5, rz: 0.3, ry: 2.4 }, t + 0.1); to(S.mint, { y: -0.05, rz: -0.09, ry: -0.1 }, t + 0.22, 0.4, 'back.out(1.7)'); to(S.fruit, { mint: 1 }, t + 0.24, 0.6, 'none');
  to(S.mint, { ry: 0.4, rz: 0.03 }, t + 0.8, 0.7, 'sine.inOut'); to(S.mint, { cold: 0.7 }, t + 0.5, 0.8); show('mint', t + 0.55, T.berry - 0.02, { x: -50, ease: 'expo.out' }, { x: -40 });

  // Berry switches on
  t = T.berry; turnPage(6, t, 0.42); at(S, { kick: 1 }, t); to(S, { kick: 0.2 }, t + 0.45, 0.5); at(S.mint, { on: 0 }, t + 0.21); at(S.fruit, { mint: 0 }, t + 0.21); at(S.berry, { x: -2.75, rz: 0.12, ry: -0.6 }, t);
  for (const [d, on] of [[0.23, 1], [0.27, 0], [0.33, 1], [0.36, 0], [0.41, 1]]) at(S.berry, { on, x: on && d < 0.38 ? -2.2 : -2.75 }, t + d);
  to(S.fruit, { berry: 1 }, t + 0.23, 0.35, 'power3.out'); to(S.fruit, { wall: 1 }, t + 0.28, 0.5, 'steps(9)'); show('berry', t + 0.52, T.freeze - 0.1, { x: 60, ease: 'steps(4)' }, { x: 40 }); to(S.berry, { ry: 0.25, rz: -0.06 }, t + 0.48, 1.15, 'sine.inOut');

  // The freeze: almost nothing moves
  t = T.freeze; to(S.fruit, { wall: 0 }, t - 0.1, 0.3, 'steps(7)'); to(S.fruit, { berry: 0 }, t - 0.05, 0.35); turnPage(7, t, 0.7, 'sine.out'); to(S, { air: 0, kick: 0 }, t, 0.4);
  to(S.berry, { x: 0, rz: 0, ry: 0 }, t - 0.05, 0.75); to(c, { z: 6.4, y: 0.5, ty: 0.42 }, t + 0.2, 1.3, 'sine.inOut'); to(S.berry, { cold: 1 }, t + 0.2, 1.2, 'none'); to(S.berry, { frost: 0.36 }, t + 0.35, 1.3, 'none');
  show('freeze', t + 0.95, T.lineup - 0.05, { y: 16, ease: 'sine.out' }); to(S.berry, { ry: 0.35, rz: 0.07 }, t + 1.1, 1.1, 'sine.inOut');

  // The line-up
  t = T.lineup; turnPage(8, t, 0.62); to(c, { z: 12.6, y: 0, ty: 0 }, t, 0.6);
  IDS.forEach((id, i) => {
    const s = S[id], rest = { x: (i - 2.5) * 1.87, y: 0, ry: 0, rz: 0, rx: 0, s: 0.62, cold: 0.55, frost: 0, tab: 0, flap: 0 };
    if (id === 'berry') return to(s, rest, t + 0.05, 0.6);
    at(s, { ...rest, on: 1, y: i % 2 ? 6 : -6, ry: i % 2 ? 3 : -3 }, t + 0.12); to(s, { y: 0, ry: 0 }, t + 0.18 + i * 0.05, 0.5, 'back.out(1.3)');
  });
  show('lineup', t + 0.7, 0, { ease: 'none' }); at({}, {}, LENGTH);

  // Temperature falls all the way, and the lettering sets with it
  for (const [heat, a, b] of [[24, 0, 4.3], [20, 4.3, 7], [16, 7, 8.9], [12, 8.9, 10.5], [8, 10.5, 12.1], [6, 12.1, 13.8], [2, 13.8, 15.4]]) to(E, { heat }, a, b - a, 'none');
  to(S, { heat: 0.42 }, 0, 4.3, 'none'); to(S, { heat: 0 }, 4.3, 7.5, 'none');
  at(E, { fg: '#ffffff', nav: '#ffffff' }, 3.4); at(E, { fg: '#3d0209', nav: '#3d0209' }, 4.3);
  for (const [id, d] of [['mango', 0.3], ['cherry', 0.42], ['lychee', 0.4], ['mint', 0.2], ['berry', 0.15]]) at(E, { fg: FLAVORS[id].text, nav: FLAVORS[id].text }, T[id] + d);
  at(E, { fg: '#0a2470', nav: '#0a2470' }, T.freeze + 0.25); at(E, { fg: '#26060f', nav: '#ffffff' }, T.lineup + 0.3);

  // One clock: the ticker moves the scroll, the scroll moves the timeline, then we draw. Nothing runs out of step.
  const touch = matchMedia('(pointer: coarse)').matches, lenis = new Lenis({ autoRaf: false, lerp: 0.085, wheelMultiplier: 0.95, prevent: (n) => !!n.closest?.('dialog') });
  const st = ScrollTrigger.create({ trigger: film, start: 'top top', end: 'bottom bottom', scrub: touch ? 0.35 : true, animation: tl }); lenis.on('scroll', ScrollTrigger.update);

  // Drag to spin in the line-up
  const off = new AbortController(), on = (el, ev, fn, o) => el.addEventListener(ev, fn, { signal: off.signal, ...o });
  const held = { id: null, x: 0 }, vel = {}, goal = {}; let W = innerWidth, H = innerHeight;
  const inLine = () => tl.time() > T.lineup + 0.8;
  on(stage, 'pointerdown', (e) => {
    if (!inLine() || e.target.closest('button')) return;
    const col = Math.floor((e.clientX / W) * (W < H ? 3 : 6)); held.id = IDS[Math.min(5, col + (W < H && e.clientY > H / 2 ? 3 : 0))]; held.x = e.clientX; delete goal[held.id]; stage.classList.add('held');
  });
  on(window, 'pointermove', (e) => { world.mouse.tx = (e.clientX / W) * 2 - 1; world.mouse.ty = (e.clientY / H) * 2 - 1; if (held.id) { const d = (e.clientX - held.x) * 0.014; held.x = e.clientX; S[held.id].spin += d; vel[held.id] = d; } }, { passive: true });
  for (const ev of ['pointerup', 'pointercancel']) on(window, ev, () => { held.id = null; stage.classList.remove('held'); });
  let facing = 0; on($('#turn-all'), 'click', () => { facing++; IDS.forEach((id, i) => setTimeout(() => { goal[id] = facing * Math.PI; vel[id] = 0; }, i * 70)); });
  function spin(dt) {
    const k = 1 - Math.exp(-dt * 6);
    for (const id of IDS) {
      const s = S[id];
      if (tl.time() < T.lineup + 0.1) { s.spin = 0; vel[id] = 0; delete goal[id]; facing = 0; }
      else if (goal[id] !== undefined) s.spin += (goal[id] - s.spin) * k;
      else if (held.id !== id) { s.spin += vel[id] || 0; vel[id] = (vel[id] || 0) * 0.95; }
    }
  }

  const temp = $('#temp'); let last = {}, slow = 0, frames = 0, prev = performance.now();
  function tick(time) {
    lenis.raf(time * 1000);
    const now = performance.now(), ms = now - prev, dt = Math.min(0.05, ms / 1000); prev = now;
    const y = lenis.scroll, end = st.end, past = y > end + H * 0.9, h = Math.round(E.heat), fg = past ? '#0a2470' : E.fg, nav = past ? fg : E.nav, grab = inLine();
    if (h !== last.h) temp.textContent = `${last.h = h}°`;
    if (past !== last.past) root.classList.toggle('past', last.past = past);
    if (fg !== last.fg) root.style.setProperty('--fg', last.fg = fg);
    if (nav !== last.nav) { root.style.setProperty('--nav', last.nav = nav); root.style.setProperty('--nav-ink', nav === '#ffffff' ? '#1512a0' : nav === FLAVORS.cherry.text ? '#4d0417' : '#fff'); }
    if (grab !== last.grab) stage.classList.toggle('grab', last.grab = grab);
    if (document.hidden || y > end + H) return;           // asleep while the film is off screen
    if (ms < 200 && ++frames > 90) {                      // drop resolution only if the machine keeps struggling
      slow = Math.max(0, slow + (ms > 22 ? 1 : -0.4));
      if (slow > 40 && world.dpr > 0.8) { world.setQuality(Math.max(0.75, world.dpr * 0.8)); slow = 0; frames = 0; }
    }
    spin(dt); world.render(time, dt, (lenis.velocity || 0) / 60);
  }
  let lastW = stage.clientWidth, lastH = stage.clientHeight, timer;
  function onResize() {
    W = stage.clientWidth; H = stage.clientHeight; world.resize();
    if (W !== lastW || Math.abs(H - lastH) > 120) { lastW = W; lastH = H; clearTimeout(timer); timer = setTimeout(world.layout, 120); ScrollTrigger.refresh(); }

  }
  on(window, 'resize', onResize); onResize(); gsap.ticker.add(tick);

  const glide = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
  const jump = (id, now) => lenis.scrollTo(id in MARKS ? st.start + (MARKS[id] / LENGTH) * (st.end - st.start) : $(`#${id}`), now ? { immediate: true, force: true } : { duration: 1.9, easing: glide });
  on(document, 'click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a || a.hash.length < 2) return;
    e.preventDefault(); const skip = a.classList.contains('skip'); jump(a.hash.slice(1), skip); if (skip) $('#order-form button')?.focus({ preventScroll: true });
  });
  if (/^#[a-z]+$/.test(location.hash) && $(location.hash)) jump(location.hash.slice(1), true);

  return { tl, st, S, E, LENGTH, world, lenis, stop() {   // back to the still version
    off.abort(); gsap.ticker.remove(tick); lenis.destroy(); st.kill(); tl.kill(); root.classList.remove('moving', 'past'); root.removeAttribute('style');
    $$('.copy').forEach((el) => el.removeAttribute('style')); fitType();
  } };
}
