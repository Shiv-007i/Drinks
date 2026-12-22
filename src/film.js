import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { FLAVORS, IDS } from './flavors.js';

gsap.registerPlugin(ScrollTrigger); gsap.ticker.lagSmoothing(0);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LENGTH = 14.85, PACE = 120;                       // timeline units, and how much scroll (vh) each one gets
const T = { citrus: 1.2, mango: 3.35, cherry: 5.2, lychee: 7.05, mint: 8.9, berry: 10.75, parade: 12.6, lineup: 13.95 };   // when each room takes over
// Chapters: where the player stops, so there is a still moment to buy in
const STOPS = [['door', 'Opening', 0], ['citrus', 'Citrus Riot', 2.95], ['mango', 'Mango Volt', 4.8], ['cherry', 'Cherry Blackout', 6.65], ['lychee', 'Lychee Drift', 8.5], ['mint', 'Mint Condition', 10.35], ['berry', 'Berry Static', 12.2], ['lineup', 'The whole club', 14.75]];
const MARKS = Object.fromEntries(STOPS.map(([id, , t]) => [id, t]));

// Still version only: sets each giant word to an exact fraction of the window width
export function fitType() {
  const range = document.createRange(), full = document.documentElement.clientWidth;
  for (const el of $$('[data-fit]')) {
    el.style.fontSize = '100px'; range.selectNodeContents(el);
    const w = range.getBoundingClientRect().width; if (w) el.style.fontSize = `${(100 * full * el.dataset.fit) / w}px`;
  }
  for (const el of $$('[data-fill]')) {                   // poster names fill their poster
    el.style.fontSize = '50px'; const w = el.getBoundingClientRect().width; if (w) el.style.fontSize = `${(50 * el.parentElement.clientWidth) / w}px`;
  }
}

export function startFilm(world) {
  const { S } = world, root = document.documentElement, film = $('#film'), stage = $('.stage'), c = S.cam;
  root.classList.add('moving'); root.style.setProperty('--film', `${LENGTH * PACE + 100}vh`); fitType();
  const copy = (id) => $(`#${id} .copy`), E = { heat: 31 };
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  const to = (o, v, at, duration, ease = 'power2.inOut') => tl.to(o, { ...v, duration, ease }, at), at = (o, v, t) => tl.set(o, v, t);
  gsap.set($$('.copy'), { visibility: 'hidden' });       // inline start state, so rewinding restores it
  const show = (id, t0, t1, { ease = 'power2.out', ...from } = {}, out = {}) => {
    const el = copy(id), rest = Object.fromEntries(Object.keys(from).map((k) => [k, 0])); gsap.set(el, { opacity: 0, ...from });
    tl.set(el, { visibility: 'visible' }, t0).to(el, { opacity: 1, ...rest, duration: 0.34, ease }, t0);
    if (t1) tl.to(el, { opacity: 0, duration: 0.2, ...out }, t1).set(el, { visibility: 'hidden' }, t1 + 0.2);
  };
  const turnPage = (page, t, d, ease = 'none') => to(S, { page }, t, d, ease);

  // The door: so close it is only metal and colour, then back
  Object.assign(c, { x: 0.25, y: 0.75, z: 6.6, tx: 0.05, ty: 0.55, tz: 0 }); Object.assign(S.citrus, { rz: -0.24, ry: 0.15, rx: 0.12 }); S.air = 0.8; S.page = 2;
  gsap.set(copy('door'), { visibility: 'visible' }); to(copy('door'), { opacity: 0 }, 0.7, 0.2); at(copy('door'), { visibility: 'hidden' }, 0.9);
  to(c, { x: 0, y: 0, z: 12, tx: 0, ty: 0 }, 0, 1.3, 'sine.inOut'); to(S.citrus, { rz: 0, rx: 0.04 }, 0, 1.3, 'sine.inOut');

  // Citrus: one clockwise turn carries the first can from the opening into its own room
  let t = T.citrus; to(S.citrus, { ry: -Math.PI * 2 }, 0.2, 2.6, 'sine.inOut');
  turnPage(3, t, 0.75, 'sine.inOut'); at(S, { kick: 1 }, t - 0.05); to(S, { kick: 0 }, t + 0.05, 1.25, 'power2.out'); to(S.citrus, { rz: -0.13, x: 0.75 }, t + 0.1, 1.5, 'sine.inOut');
  to(S.fruit, { citrus: 1 }, t + 0.3, 1.0, 'power2.out'); to(S.fruit, { slice: 1 }, t + 0.75, 1.15, 'sine.inOut'); to(S.fruit, { swirl: 1 }, t + 0.45, 1.3, 'none'); to(S.fruit, { juice: 1 }, t + 0.4, 1.3, 'sine.inOut');
  show('citrus', t + 1.15, T.mango - 0.05, { y: 30 }, { y: -20 });

  // Mango: everything moves like syrup
  t = T.mango; turnPage(4, t, 0.85, 'sine.inOut');
  to(S.citrus, { y: -7.4, ry: -Math.PI * 2 - 1.6 }, t + 0.02, 0.75, 'sine.in'); to(S.fruit, { citrus: 0, slice: 0.4, juice: 0 }, t, 0.6, 'sine.in'); to(S.fruit, { swirl: 0 }, t, 0.6, 'none'); at(S.citrus, { on: 0 }, t + 0.8);
  at(S.mango, { on: 1, x: 2.7, y: 7.4, rz: -0.22, ry: 3.4 }, t); to(S.mango, { y: 0, rz: -0.06 }, t + 0.2, 1.05, 'sine.out'); to(S.mango, { ry: 0.05 }, t + 0.2, 1.25, 'sine.out');
  to(S.fruit, { mango: 1 }, t + 0.3, 0.95, 'sine.out'); to(S.fruit, { pour: 1 }, t + 0.35, 1.15, 'sine.inOut'); show('mango', t + 0.85, T.cherry - 0.05, { y: 30 }, { y: -20 });

  // Cherry: gravity
  t = T.cherry; turnPage(5, t, 0.8, 'sine.in'); to(S.mango, { x: 0, s: 0.02, ry: -5 }, t, 0.62, 'power2.in'); at(S.mango, { on: 0, s: 1 }, t + 0.63); to(S.fruit, { mango: 0 }, t, 0.55, 'sine.in');
  at(S.cherry, { on: 1, y: 7, rz: -0.5, ry: 4.4 }, t + 0.35); to(S.cherry, { y: 0, rz: 0.05 }, t + 0.4, 0.95, 'power2.out'); to(S.cherry, { ry: 0.05 }, t + 0.4, 1.1, 'sine.out');
  to(S.fruit, { cherry: 1 }, t + 0.45, 0.95, 'power2.out'); show('cherry', t + 0.85, T.lychee - 0.05, { y: 30 }, { y: -20 });

  // Lychee: weightless
  t = T.lychee; turnPage(6, t, 0.9, 'sine.inOut'); to(S.cherry, { y: 7.2, rz: 0.25, ry: -1.6 }, t, 0.8, 'sine.in'); at(S.cherry, { on: 0 }, t + 0.82); to(S.fruit, { cherry: 0 }, t, 0.6, 'sine.in');
  at(S.lychee, { on: 1, x: -2.6, y: -7.4, rz: 0.4, ry: 3.2, rx: 0.35 }, t); to(S.lychee, { y: 0, rz: 0.06, rx: 0.04 }, t + 0.2, 1.1, 'power2.out'); to(S.lychee, { ry: 0.05 }, t + 0.2, 1.25, 'sine.out'); to(S.fruit, { lychee: 1 }, t + 0.3, 1.0, 'sine.out');
  show('lychee', t + 0.85, T.mint - 0.05, { y: 30 }, { y: -20 });

  // Mint: ice slides into place
  t = T.mint; turnPage(7, t, 0.75, 'sine.inOut'); at(S, { kick: 1 }, t); to(S, { kick: 0.22 }, t + 0.45, 0.85, 'power2.out');
  to(S.lychee, { x: -8.5, ry: -2, rz: 0.3 }, t, 0.65, 'sine.in'); at(S.lychee, { on: 0 }, t + 0.67); to(S.fruit, { lychee: 0 }, t, 0.55, 'sine.in');
  at(S.mint, { on: 1, x: 2.55, y: -7.4, rz: 0.2, ry: 3.6 }, t + 0.1); to(S.mint, { y: -0.05, rz: -0.06 }, t + 0.25, 1.0, 'power2.out'); to(S.mint, { ry: 0.05 }, t + 0.25, 1.15, 'sine.out'); to(S.fruit, { mint: 1 }, t + 0.3, 1.0, 'none'); to(S.mint, { cold: 0.65 }, t + 0.6, 0.8, 'none');
  show('mint', t + 0.85, T.berry - 0.05, { y: 30 }, { y: -20 });

  // Berry: tunes in
  t = T.berry; turnPage(8, t, 0.8, 'sine.inOut'); at(S, { kick: 1 }, t); to(S, { kick: 0 }, t + 0.3, 1.0, 'power2.out'); to(S.mint, { y: 7.4, ry: -2 }, t, 0.7, 'sine.in'); at(S.mint, { on: 0 }, t + 0.72); to(S.fruit, { mint: 0 }, t, 0.55, 'sine.in');
  at(S.berry, { on: 1, x: -2.75, y: -7.4, rz: 0.15, ry: 3.4 }, t + 0.1); to(S.berry, { y: 0, rz: 0.05 }, t + 0.25, 1.0, 'power2.out'); to(S.berry, { ry: 0.05 }, t + 0.25, 1.15, 'sine.out'); to(S.fruit, { berry: 1 }, t + 0.3, 0.9, 'sine.out'); to(S.fruit, { wall: 1 }, t + 0.35, 0.95, 'sine.inOut');
  show('berry', t + 0.85, T.parade - 0.05, { y: 30 }, { y: -20 });

  // The parade: everyone rises into one clockwise carousel, which then unrolls into a line
  t = T.parade; const K = S.club; turnPage(9, t, 0.7, 'sine.inOut'); to(S.fruit, { wall: 0 }, t, 0.5, 'sine.in'); to(S.fruit, { berry: 0 }, t, 0.55, 'sine.in'); to(S, { air: 0.4 }, t, 0.5);
  IDS.forEach((id, i) => { if (id !== 'berry') at(S[id], { on: 1, x: (i - 2) * 1.6, y: i % 2 ? 7.5 : -7.5, z: 0, rx: 0, ry: 2, rz: 0, s: 0.64, cold: 0 }, t); });
  at(K, { orbit: Math.PI * 2 }, t); to(K, { join: 1 }, t + 0.05, 0.85, 'none'); to(K, { orbit: 0 }, t + 0.05, 1.7, 'sine.inOut'); to(c, { z: 13.6, y: 1.5 }, t + 0.05, 0.7, 'sine.inOut');
  t = T.lineup; to(K, { line: 1 }, t - 0.3, 0.8, 'sine.inOut'); to(c, { z: 12.6, y: 0, fov: 10 }, t - 0.3, 0.8, 'sine.inOut'); turnPage(10, t - 0.15, 0.6, 'sine.inOut'); to(K, { cold: 0.55 }, t + 0.1, 0.6, 'none'); to(S, { air: 0 }, t, 0.4);
  show('lineup', t + 0.42, 0, { ease: 'sine.out' }); at({}, {}, LENGTH);

  // Temperature falls all the way, and the lettering sets with it
  to(E, { heat: 2 }, 0, T.lineup + 0.6, 'none'); to(S, { heat: 0.35 }, 0, T.citrus, 'none'); to(S, { heat: 0 }, T.citrus, 5, 'none');

  tl.progress(1).progress(0);                             // every tween notes its start value now, before the opening borrows the same objects

  // One clock: the ticker moves the scroll, the scroll moves the timeline, then we draw. Nothing runs out of step.
  const touch = matchMedia('(pointer: coarse)').matches, lenis = new Lenis({ autoRaf: false, lerp: 0.075, wheelMultiplier: 0.9, prevent: (n) => !!n.closest?.('dialog') });
  const st = ScrollTrigger.create({ trigger: film, start: 'top top', end: 'bottom bottom', scrub: touch ? 0.35 : true, animation: tl }); lenis.on('scroll', ScrollTrigger.update);

  // Drag to spin in the line-up
  const off = new AbortController(), on = (el, ev, fn, o) => el.addEventListener(ev, fn, { signal: off.signal, ...o });
  const held = { id: null, x: 0 }, vel = {}, goal = {}; let W = innerWidth, H = innerHeight;
  const inLine = () => tl.time() > T.lineup + 0.55;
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
      if (tl.time() < T.lineup + 0.2) { s.spin = 0; vel[id] = 0; delete goal[id]; facing = 0; }
      else if (goal[id] !== undefined) s.spin += (goal[id] - s.spin) * k;
      else if (held.id !== id) { s.spin += vel[id] || 0; vel[id] = (vel[id] || 0) * 0.95; }
    }
  }

  // The player: press play and it runs like a film, pausing at every can
  const list = $('#chapters'), playBtn = $('#play'), says = $('#play-says'), now = $('#chapter-now');
  const parts = STOPS.map(([id, label, stop], i) => {
    const from = i ? T[id === 'lineup' ? 'parade' : id] : 0, next = STOPS[i + 1]?.[0], to = next ? T[next === 'lineup' ? 'parade' : next] : LENGTH, li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', `Go to ${label}`); b.title = label; b.innerHTML = '<i></i>'; li.style.flex = to - from; li.style.setProperty('--c', FLAVORS[id]?.room || (i ? '#b30a12' : '#ff9dc4')); li.append(b); list.append(li);
    on(b, 'click', () => { pause(); jump(id); }); return { id, label, stop, from, to, b, fill: b.firstChild, p: -1 };
  });
  let playing = false; const yAt = (time) => st.start + (time / LENGTH) * (st.end - st.start);
  const setPlaying = (v) => { playing = v; playBtn.classList.toggle('on', v); };
  function pause() { if (!playing) return; setPlaying(false); lenis.stop(); lenis.start(); }
  function play() {
    const t = tl.time(), next = STOPS.find(([, , s]) => s > t + 0.12); if (!next) return jump('preorder');
    setPlaying(true); lenis.scrollTo(yAt(next[2]), { duration: Math.max(1.2, (next[2] - t) * 2.15), easing: (x) => (1 - Math.cos(Math.PI * x)) / 2, onComplete: () => setPlaying(false) });
  }
  on(playBtn, 'click', () => (playing ? pause() : play()));
  lenis.on('virtual-scroll', () => { if (playing) setPlaying(false); }); on(window, 'touchstart', () => setPlaying(false), { passive: true });
  on(document, 'keydown', (e) => { if (playing && /^(Arrow|Page|Home|End)/.test(e.key)) pause(); });
  on(document, 'click', (e) => { if (e.target.closest('.buy, .bar')) pause(); });

  const temp = $('#temp'); let last = {}, slow = 0, frames = 0, prev = performance.now();
  function tick(time) {
    lenis.raf(time * 1000);
    const nowMs = performance.now(), ms = nowMs - prev, dt = Math.min(0.05, ms / 1000); prev = nowMs;
    const y = lenis.scroll, end = st.end, past = y > end + H * 0.9, h = Math.round(E.heat), grab = inLine(), at = tl.time();
    if (h !== last.h) temp.textContent = `${last.h = h}°`;
    if (past !== last.past) root.classList.toggle('past', last.past = past);
    if (grab !== last.grab) stage.classList.toggle('grab', last.grab = grab);
    let here = parts[0]; for (const c of parts) { if (at >= c.from) here = c; const p = Math.round(Math.min(1, Math.max(0, (at - c.from) / (c.to - c.from))) * 200) / 200; if (p !== c.p) c.fill.style.transform = `scaleX(${c.p = p})`; }
    if (here !== last.here) { last.here?.b.removeAttribute('aria-current'); here.b.setAttribute('aria-current', 'true'); now.textContent = here.label; last.here = here; }
    const word = playing ? 'Pause' : at > MARKS.lineup - 0.15 ? 'Go to cart' : at < 0.1 ? 'Play' : 'Keep playing'; if (word !== last.word) says.textContent = last.word = word;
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
  // Going far away is a cut, not a rewind: six stripes close, we change place behind them, they open again
  const cutEl = $('#cut'), I = S.intro; cutEl.replaceChildren(...IDS.map((id) => { const d = document.createElement('i'); d.style.background = FLAVORS[id].room; return d; }));
  const whirl = () => gsap.fromTo(I, { ry: Math.PI * 2 }, { ry: 0, duration: 1.7, ease: 'power3.out', overwrite: true });
  const wipe = (from, to, easing) => Promise.all([...cutEl.children].map((d, i) => d.animate([{ transform: from }, { transform: to }], { duration: 380, delay: i * 38, easing, fill: 'both' }).finished));
  let cutting = false;
  async function jump(id, now) {
    const y = id in MARKS ? yAt(MARKS[id]) : $(`#${id}`).offsetTop, far = Math.abs(y - lenis.scroll) / H, land = () => { lenis.scrollTo(y, { immediate: true, force: true }); const late = touch && st.getTween(); if (late) late.progress(1); };
    if (now) return land(); if (cutting) return;
    if (far < 0.02) return id === 'door' && whirl();
    if (far < 1.6) return lenis.scrollTo(y, { duration: 1.3, easing: glide });
    cutting = true; cutEl.classList.add('on');
    try {
      await wipe('translateY(101%)', 'translateY(0)', 'cubic-bezier(.65,0,.3,1)'); land();
      for (let i = 0; i < 3; i++) await new Promise((r) => { requestAnimationFrame(r); setTimeout(r, 60); });   // the new place is drawn before we reveal it
      if (id === 'door') whirl();
      await wipe('translateY(0)', 'translateY(-101%)', 'cubic-bezier(.65,0,.3,1)');
    } finally { cutEl.classList.remove('on'); for (const d of cutEl.children) d.getAnimations().forEach((a) => a.cancel()); cutting = false; }
  }
  on(document, 'click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a || a.hash.length < 2) return;
    e.preventDefault(); pause(); const skip = a.classList.contains('skip'); jump(a.hash.slice(1), skip); if (skip) $('#picks button')?.focus({ preventScroll: true });
  });
  if (/^#[a-z]+$/.test(location.hash) && $(location.hash)) jump(location.hash.slice(1), true);

  return { tl, st, S, E, LENGTH, STOPS, world, lenis, tick, play, stop() {   // back to the still version
    off.abort(); gsap.ticker.remove(tick); lenis.destroy(); st.kill(); tl.kill(); root.classList.remove('moving', 'past'); root.removeAttribute('style');
    $$('.copy').forEach((el) => el.removeAttribute('style')); list.replaceChildren(); fitType();
  } };
}
