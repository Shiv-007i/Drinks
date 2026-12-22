import { fitType, startFilm } from './film.js';
import { openingStep, playOpening, dropOpening } from './intro.js';

const still = matchMedia('(prefers-reduced-motion: reduce)'), root = document.documentElement;
const fonts = ['100px "Climate Crisis Variable"', '700 40px "Familjen Grotesk Variable"', '600 30px "Familjen Grotesk Variable"'];

await Promise.allSettled(fonts.map((f) => document.fonts.load(f)));
fitType();
let resized; addEventListener('resize', () => { clearTimeout(resized); resized = setTimeout(fitType, 80); });
const club = () => import('./club.js').catch((e) => console.error('Preorders could not start', e));

// index.html adds .loading only when motion is welcome. Otherwise the page stays as designed posters (also at ?still).
if (root.classList.contains('loading')) {
  try {
    const canvas = document.querySelector('#gl'), { createWorld } = await import('./world/world.js');
    root.classList.add('moving');
    const film = startFilm(await createWorld(canvas, openingStep));
    if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) window.film = film;
    canvas.addEventListener('webglcontextlost', () => { film.stop(); dropOpening(); });
    still.addEventListener('change', (e) => { if (e.matches) film.stop(); });
    club(); await playOpening(film);
  } catch (e) { console.warn('3D is not available, showing the still version', e); root.classList.remove('moving'); dropOpening(); fitType(); club(); }
} else club();
