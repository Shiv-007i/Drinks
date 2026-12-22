import '@fontsource-variable/climate-crisis'; import '@fontsource-variable/familjen-grotesk';
import * as THREE from 'three';
import { studioEnv } from '../src/world/studio.js'; import { makeLabel } from '../src/world/label.js';
import { dropsTexture } from '../src/world/drops.js'; import { buildCan } from '../src/world/can.js'; import { FLAVORS, IDS } from '../src/flavors.js';
await Promise.all(['100px "Climate Crisis Variable"', '700 40px "Familjen Grotesk Variable"', '600 30px "Familjen Grotesk Variable"'].map((f) => document.fonts.load(f)));
const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
r.setSize(760, 1360); r.toneMapping = THREE.NeutralToneMapping; document.body.append(r.domElement);
const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 760 / 1360, .01, 100), drops = dropsTexture(), metal = studioEnv(r, '#f3eef2', { floor: '#ffffff' });
cam.position.set(0, 1.1, 13.2); cam.lookAt(0, 0, 0); window.sent = [];
for (const id of IDS) {
  const c = buildCan(makeLabel(id), studioEnv(r, FLAVORS[id].wall), metal, drops); s.add(c.group);
  for (const cold of id === 'berry' ? [0, 1] : [0]) {
    c.uniforms.uCold.value = cold; c.uniforms.uFrost.value = cold * .36; c.group.rotation.set(0, 0, 0); r.render(s, cam);
    const b = await new Promise((k) => r.domElement.toBlob(k, 'image/webp', .9));
    window.sent.push([id, b.size, await (await fetch(`http://127.0.0.1:5190/${id}${cold ? '-cold' : ''}.webp`, { method: 'POST', body: b })).text()]);
  }
  s.remove(c.group);
}
