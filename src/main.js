import { fitType, startFilm } from './film.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const fonts = ['100px "Climate Crisis Variable"', '700 40px "Familjen Grotesk Variable"', '600 30px "Familjen Grotesk Variable"'];

import('./club.js').catch((e) => console.error('Preorders could not start', e));

await Promise.allSettled(fonts.map((f) => document.fonts.load(f)));
fitType();
addEventListener('resize', () => { if (!document.documentElement.classList.contains('moving')) fitType(); });

// No motion wanted, or no 3D available: the page stays as designed posters. ?still shows it on demand.
if (!still.matches && !new URLSearchParams(location.search).has('still')) {
  try {
    const canvas = document.querySelector('#gl'), { createWorld } = await import('./world/world.js');
    const film = startFilm(await createWorld(canvas));
    if (import.meta.env.DEV) window.film = film;
    canvas.addEventListener('webglcontextlost', () => film.stop());
    still.addEventListener('change', (e) => { if (e.matches) film.stop(); });
  } catch (e) { console.warn('3D is not available, showing the still version', e); }
}
