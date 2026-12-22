// Paints every texture off the main thread, so the opening animation never stutters.
import display from '@fontsource-variable/climate-crisis/files/climate-crisis-latin-year-normal.woff2?url';
import body from '@fontsource-variable/familjen-grotesk/files/familjen-grotesk-latin-wght-normal.woff2?url';
import { paintLabel, paintLid } from './label.js';
import { paintDrops } from './drops.js';

const send = async (key, canvases) => {
  const maps = await Promise.all(canvases.map((c) => createImageBitmap(c, { imageOrientation: 'flipY' })));
  postMessage({ key, maps }, maps);
};
onmessage = async ({ data: { ids, detail } }) => {
  try {
    const fonts = [new FontFace('Climate Crisis Variable', `url(${display})`), new FontFace('Familjen Grotesk Variable', `url(${body})`, { weight: '400 700' })];
    for (const f of fonts) self.fonts.add(await f.load());
    await send('lid', [paintLid()]);
    for (const id of ids) await send(id, paintLabel(id, detail));
    const drops = paintDrops(); postMessage({ key: 'drops', ...drops }, [drops.data.buffer]);
  } catch (e) { postMessage({ error: String(e) }); }
};
