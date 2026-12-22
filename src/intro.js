import gsap from 'gsap';
import { FLAVORS, IDS } from './flavors.js';

// The opening. Its wheel is a real progress bar: one wedge per flavour as each can is built.
const el = document.querySelector('#opening'), num = el?.querySelector('b'), root = document.documentElement;
const count = { n: 0 };

export function openingStep(i, id) {
  if (!el) return;
  el.querySelector(`[data-w="${id}"]`)?.animate([{ transform: 'scale(0) rotate(-70deg)' }, { transform: 'scale(1.12) rotate(6deg)', offset: 0.65 }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' });
  gsap.to(count, { n: (31 * i) / IDS.length, duration: 0.45, ease: 'power2.out', overwrite: true, onUpdate: () => { num.textContent = `${Math.round(count.n)}°`; } });
}
export function dropOpening() { root.classList.remove('loading'); if (el) el.hidden = true; }


// The motion graphic: the can spins through all six flavours, then lands as the first can you can buy.
// It borrows the film's own objects and hands them back exactly as it found them.
export async function playOpening(film) {
  const { S, lenis, tl } = film, first = scrollY < innerHeight * 0.2, I = S.intro, copy = document.querySelector('#door .copy'), pose = { ...pick(S.cam, 'x y z tx ty') }, lean = pick(S.citrus, 'rx rz');
  if (first) {
    Object.assign(I, { y: 7.5, ry: Math.PI * 8, rz: 0, reveal: 0 }); S.page = 0; Object.assign(S.cam, { x: 0, y: 0, z: 12.4, tx: 0, ty: 0 }); Object.assign(S.citrus, { rx: 0.03, rz: 0.04 });
    gsap.set(copy, { opacity: 0 }); gsap.set('.player', { yPercent: 200 }); gsap.set('.bar', { yPercent: -160 }); lenis.stop();
  }
  for (let i = 0; i < 3; i++) await new Promise((r) => { requestAnimationFrame(r); setTimeout(r, 80); });   // let the first real frames land behind the curtain
  el.classList.add('go');
  const rings = [...IDS.map((id) => FLAVORS[id].room), '#ff9dc4'].map((c, i) => {
    const d = document.createElement('i'); d.style.background = c; el.append(d);
    return d.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 760, delay: 120 + i * 78, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' });
  });
  await rings.at(-1).finished;
  dropOpening();
  if (!first) return;

  const off = new AbortController(), go = gsap.timeline({ defaults: { ease: 'sine.inOut' }, onComplete() {
    off.abort(); gsap.set(copy, { clearProps: 'transform' }); gsap.set(['.player', '.bar'], { clearProps: 'transform' }); lenis.start(); const at = tl.progress(); tl.progress(0).progress(at);
  } });
  film.opening = go;
  go.to(I, { y: 0, duration: 1.1, ease: 'power3.out' }, 0).to(I, { ry: 0, duration: 5.3, ease: 'power1.inOut' }, 0)
    .to(S, { page: 1, duration: 0.85 }, 0.3).to(S, { turn: 1.25, duration: 5 }, 0.2).to(S, { word: 1, duration: 0.4 }, 0.75).to(S, { skin: 6, duration: 3.1 }, 0.95)
    .to(S.banner, { turn: -9.5, duration: 4 }, 0.6).to(S.banner, { to: 1, duration: 0.8 }, 0.75).to(S.banner, { from: 1, duration: 0.7 }, 3.45)
    .to(S.cam, { z: 11, duration: 1.8 }, 0.6).to(S.cam, { ...pose, duration: 1.9 }, 3.5).to(S.citrus, { rz: -0.1, duration: 1.6 }, 0.8).to(S.citrus, { ...lean, duration: 1.9 }, 3.5)
    .to(S, { word: 0, duration: 0.4 }, 3.95).to(S, { page: 2, duration: 0.9 }, 4.0).to(I, { reveal: 1, duration: 1.4, ease: 'none' }, 4.15)
    .fromTo(copy, { x: -40 }, { x: 0, opacity: 1, duration: 0.6, ease: 'power3.out' }, 4.75).to('.player', { yPercent: 0, duration: 0.7, ease: 'power3.out' }, 4.7).to('.bar', { yPercent: 0, duration: 0.7, ease: 'power3.out' }, 4.6)
    .set(S, { skin: 0, turn: 0 }, 5.4).set(S.banner, { from: 0, to: 0, turn: 0 }, 5.4);
  // Anyone in a hurry can scroll, tap or press a key to rush through it
  const rush = (e) => { if (/^( |Arrow|Page|Home|End)/.test(e.key || '')) e.preventDefault(); gsap.to(go, { timeScale: 6, duration: 0.2 }); };
  for (const ev of ['wheel', 'touchmove', 'pointerdown', 'keydown']) addEventListener(ev, rush, { signal: off.signal, passive: false });
}
const pick = (o, keys) => Object.fromEntries(keys.split(' ').map((k) => [k, o[k]]));
