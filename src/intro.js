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

export async function playOpening(film) {
  const { S, world, lenis } = film, first = scrollY < innerHeight * 0.2, I = S.intro, copy = document.querySelector('#door .copy');
  if (first) { Object.assign(I, { y: 7.5, ry: 7.5, rz: 0.35, reveal: 0 }); gsap.set(copy, { opacity: 0 }); lenis.stop(); }
  for (let i = 0; i < 3; i++) await new Promise((r) => { requestAnimationFrame(r); setTimeout(r, 80); });   // let the first real frames land behind the curtain
  el.classList.add('go');
  const rings = [...IDS.map((id) => FLAVORS[id].room), '#ff9dc4'].map((c, i, all) => {
    const d = document.createElement('i'); d.style.background = c; el.append(d);
    return d.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 760, delay: 120 + i * 78, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' });
  });
  await rings.at(-1).finished;
  dropOpening();
  if (!first) return;
  gsap.timeline({ onComplete: () => lenis.start() })
    .to(I, { reveal: 1, duration: 1.5, ease: 'none' }, 0)
    .to(I, { y: 0, duration: 1.5, ease: 'power3.out' }, 0.12).to(I, { ry: 0, duration: 2.1, ease: 'power3.out' }, 0.12).to(I, { rz: 0, duration: 1.6, ease: 'power2.out' }, 0.12)
    .add(() => lenis.start(), 0.9)
    .fromTo(copy, { x: -40 }, { x: 0, opacity: 1, duration: 0.6, ease: 'power3.out', onComplete: () => gsap.set(copy, { clearProps: 'transform' }) }, 0.85)
    .fromTo('.player', { yPercent: 160 }, { yPercent: 0, duration: 0.8, ease: 'power3.out', clearProps: 'transform' }, 0.8)
    .fromTo('.bar', { yPercent: -110 }, { yPercent: 0, duration: 0.6, ease: 'power3.out', clearProps: 'transform' }, 0.7);
}
