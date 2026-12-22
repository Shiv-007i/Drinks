import * as THREE from 'three';
import { FLAVORS, IDS, DISPLAY } from '../flavors.js';
import { studioEnv } from './studio.js';
import { buildCan } from './can.js';
import { citrusSlice, juice, syrup, passionfruit, cherries, lychee, mint, berryWall, raspberry } from './fruit.js';
import { bubbles } from './bubbles.js';
import { createBackdrop } from './backdrop.js';

const frame = () => new Promise((r) => { requestAnimationFrame(r); setTimeout(r, 80); });   // one heavy step per frame; the timer keeps loading alive in a background tab

export async function createWorld(canvas, onStep = () => {}) {
  const worker = new Worker(new URL('./paint.worker.js', import.meta.url), { type: 'module' });
  const inbox = {}, waiting = {}; let failed;
  const fail = (e) => { failed = e; Object.values(waiting).forEach((w) => w.no(e)); };
  worker.onmessage = ({ data }) => { if (data.error) return fail(new Error(data.error)); inbox[data.key] = data; waiting[data.key]?.ok(data); };
  worker.onerror = (e) => fail(new Error(e.message || 'The texture painter failed'));
  const painted = (key) => (failed ? Promise.reject(failed) : inbox[key] ? Promise.resolve(inbox[key]) : new Promise((ok, no) => { waiting[key] = { ok, no }; }));
  worker.postMessage(IDS);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.autoClear = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.5, 90), back = createBackdrop();
  scene.add(back.mesh);
  const texture = (bitmap, srgb) => { const t = new THREE.Texture(bitmap); t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; renderer.initTexture(t); return t; };
  const metalEnv = studioEnv(renderer, '#f3eef2', { floor: '#ffffff' }).tex; await frame();
  const lid = texture((await painted('lid')).maps[0], true); lid.repeat.setScalar(0.5 / 0.69); lid.offset.setScalar(0.5);

  // Condensation arrives last; until then the skins share an empty texture of the same kind
  const drops = new THREE.DataTexture(new Uint8Array([128, 128, 255, 0]), 1, 1); drops.needsUpdate = true;
  const cans = {}, env = {};
  for (const [i, id] of IDS.entries()) {
    const { maps } = await painted(id), light = studioEnv(renderer, FLAVORS[id].wall); env[id] = light.cube;
    const map = texture(maps[0], true); await frame();
    cans[id] = buildCan({ map, orm: texture(maps[1]) }, light.tex, metalEnv, drops, lid); scene.add(cans[id].group);
    onStep(i + 1, id); await frame();
  }

  // Banners of type that whirl round the can
  const banner = (words, paper, ink, y, tilt, R) => {
    const c = document.createElement('canvas'); c.width = 4096; c.height = 200; const g = c.getContext('2d'); g.fillStyle = paper; g.fillRect(0, 0, 4096, 200); g.fillStyle = ink; g.textBaseline = 'middle';
    g.font = `100px ${DISPLAY}`; const w = g.measureText(words).width, k = 4096 / w; g.save(); g.scale(k, 1.32); g.fillText(words, 0, 82); g.restore();
    const map = new THREE.CanvasTexture(c); map.anisotropy = 8; map.generateMipmaps = true; const geo = new THREE.CylinderGeometry(R, R, 0.52, 160, 1, true);
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: { map: { value: map } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform sampler2D map; varying vec2 vU; void main(){ vec3 c = texture2D(map, vU).rgb; gl_FragColor = vec4(gl_FrontFacing ? c : c * .6, 1.); }' }));
    const tip = new THREE.Group(); tip.position.y = y; tip.rotation.set(0.16, 0, tilt); tip.add(mesh); scene.add(tip);
    return { tip, set(from, to, turn) { const a = Math.round(from * 160), b = Math.round(to * 160); tip.visible = b > a; geo.setDrawRange(a * 6, (b - a) * 6); mesh.rotation.y = turn; } };
  };
  const banners = [banner('CITRUS RIOT  *  MANGO VOLT  *  CHERRY BLACKOUT  *  ', '#4a0410', '#ffd5e4', 0.82, 0.2, 1.62), banner('LYCHEE DRIFT  *  MINT CONDITION  *  BERRY STATIC  *  ', '#fff6e6', '#b30a12', -0.78, -0.16, 1.78)];
  const air = bubbles(110, (_, r) => [(r() - 0.5) * 15, r() * 9, (r() - 0.5) * 7 - 0.5], [0.03, 0.2]); air.u.uSpan.value = 9; air.u.uTop.value = 4.5;
  scene.add(air.points); await frame();

  const G = Object.fromEntries(IDS.map((id) => { const g = new THREE.Group(); scene.add(g); return [id, g]; }));
  const sun = citrusSlice(env.citrus, { light: '#ff5533', deep: '#a80620', rind: '#ff9a1f' }); sun.group.position.z = -2.6; G.citrus.add(sun.group);
  // [angle, distance, depth, size]: each lemon rides a clockwise spiral out from behind the slice
  const yuzu = [[2.75, 4.7, 0.6, 0.62], [0.42, 4.75, 0.2, 0.74], [-0.62, 4.5, 1.4, 0.5], [1.35, 3.55, -1.6, 0.5], [-1.3, 4.6, -1.9, 0.6]].map(([a, d, z, s], i) => { const c = citrusSlice(env.citrus, { light: '#ffe14a', deep: '#f5a300', rind: '#ffd61f', pith: '#fffbe6' }); c.group.scale.setScalar(s); c.group.userData = { a, d, z, i }; G.citrus.add(c.group); return c; });
  const whirl = juice(env.citrus, '#ffb21a', '#ff3d0a'); whirl.rotation.set(0.3, 0, 0.2); G.citrus.add(whirl);
  await frame();
  const pour = syrup(env.mango), pf = [passionfruit(env.mango), passionfruit(env.mango)]; G.mango.add(pour.group, ...pf); await frame();
  const ch = cherries(env.cherry); G.cherry.add(ch.ring, ...ch.pairs); await frame();
  const ly = lychee(env.lychee); G.lychee.add(...ly.open, ly.whole, ly.petals); await frame();
  const mi = mint(env.mint), limes = [0, 1].map(() => citrusSlice(env.mint, { light: '#c9f04a', deep: '#5fae1f', rind: '#2f9e2f', pith: '#f4ffd6' })); G.mint.add(mi.cubes, mi.leaves, ...limes.map((l) => l.group)); await frame();
  const wall = berryWall(env.berry), rasp = [raspberry(env.berry), raspberry(env.berry)]; wall.mesh.position.z = -2.6; G.berry.add(wall.mesh, ...rasp); await frame();

 
  const fog = await painted('drops'); worker.terminate();
  drops.dispose(); drops.image = { data: fog.data, width: fog.w, height: fog.h }; drops.wrapS = THREE.RepeatWrapping; drops.magFilter = THREE.LinearFilter; drops.minFilter = THREE.LinearMipmapLinearFilter; drops.generateMipmaps = true; drops.needsUpdate = true;

  // Everything scroll controls. The film timeline writes here; render() reads.
  const can = () => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, on: 0, cold: 0, frost: 0, tab: 0, flap: 0, spin: 0 });
  const S = { cam: { x: 0, y: 0, z: 12, tx: 0, ty: 0, tz: 0, fov: 28 }, page: 0, heat: 1, kick: 0, turn: 0, word: 0, air: 0, skin: 0, banner: { from: 0, to: 0, turn: 0 }, club: { join: 0, orbit: 0, line: 0, cold: 0 },
    fruit: Object.fromEntries([...IDS, 'slice', 'swirl', 'juice', 'pour', 'wall'].map((k) => [k, 0])), intro: { y: 0, ry: 0, rz: 0, reveal: 1 } };
  for (const id of IDS) S[id] = can();
  S.citrus.on = 1;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 }, swing = { a: 0, v: 0 };   // swing: a spring pushed by scroll speed
  let dpr = 1, tall = false, travel = 0;
  const size = () => [canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight];
  function resize() {
    const [W, H] = size(); tall = W < H;
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
    air.u.uPx.value = (H * dpr) / Math.tan(THREE.MathUtils.degToRad(14));
  }
  const layout = () => { const k = Math.min(devicePixelRatio || 1, 1.5), [W, H] = size(); back.layout(W * k, H * k); };
  const setQuality = (q) => { dpr = Math.min(devicePixelRatio || 1, q); resize(); };
  setQuality(1.75); layout();

  const TAN14 = Math.tan(THREE.MathUtils.degToRad(14)), target = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), { sin, cos, max, min } = Math;
  function render(time, dt = 1 / 60, speed = 0) {
    const k = 1 - Math.exp(-dt * 4); mouse.x += (mouse.tx - mouse.x) * k; mouse.y += (mouse.ty - mouse.y) * k;
    const push = max(-1, min(1, speed)), step = min(dt, 1 / 30); swing.v += (push * 26 - swing.a * 60 - swing.v * 9) * step; swing.a += swing.v * step; travel += Math.abs(push) * step * 2.2;
    const c = S.cam, club = S.club, asp = camera.aspect, still = club.line, sway = 1 - still, f = S.fruit, I = S.intro, sw = swing.a * sway, sx = tall ? 0.4 : max(0.85, min(1.3, asp / 1.78));
    // A longer lens moves back so the framing never changes, only the perspective flattens
    const lens = TAN14 / Math.tan(THREE.MathUtils.degToRad(c.fov / 2)), far = c.z * (tall ? 1.32 : 1) * lens;
    camera.position.set(c.x + mouse.x * 0.35 * sway, c.y - mouse.y * 0.2 * sway, far); camera.lookAt(target.set(c.tx, c.ty, c.tz));
    if (camera.fov !== c.fov) { camera.fov = c.fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();

    // The line-up is measured from the window, so every can sits dead centre on its stripe at any size
    const wide = 2 * TAN14 * c.z * (tall ? 1.32 : 1) * asp, col = wide / (tall ? 3 : 6), size = min(tall ? 0.6 : 0.72, col * 0.385), gap = max(col, 1.75), arc = Math.PI / 3, bend = max(1e-4, 1 - still), skin = S.skin % 6, layer = Math.floor(skin), wet = skin - layer;
    IDS.forEach((id, i) => {
      const o = cans[id], s = S[id], g = o.group, shade = back.u.sh.value[i], turn = back.u.shR.value[i], clip = o.uniforms.uClip.value; clip.set(-1, 3); shade.z = 0; turn.y = 0;
      const painting = wet > 0.001 || layer > 0;             // during the spin, skins wipe over one another on the same can
      if (painting) { const edge = 1.12 - wet * 1.24; g.visible = i === layer || i === (layer + 1) % 6; if (i === layer) clip.set(-1, edge); else clip.set(edge, 3); } else g.visible = s.on > 0.5;
      if (!g.visible) return;
      const p = painting ? S.citrus : s, first = S.page < 2.5, bob = 1 - club.join, join = min(1, max(0, club.join * 1.75 - i * 0.15)), j = join * join * (3 - 2 * join);
      let x = p.x * sx, y = p.y + sin(time * 0.9 + (painting ? 0 : i * 2)) * 0.045 * bob - sw * 0.22 + (first ? I.y : 0), z = p.z, ry = p.ry + mouse.x * 0.1 * sway + (first ? I.ry : 0), size2 = p.s;
      if (j > 0) {                                           // a ring of cans that unrolls into a line
        const slot = (i - 2.5) * arc, ang = slot * bend + club.orbit, ring = 1 - still, R = (gap / arc / bend) * (1 + 0.45 * ring);
        let lx = sin(ang) * R, lz = (cos(ang) - 1) * R + (gap / arc) * 0.55 * ring, ly = -sin(ang) * 0.42 * ring * bend + 0.46 * still;
        if (tall) { const e = still * still * (3 - 2 * still), rx = sin(slot + club.orbit) * 1.9, rz = cos(slot + club.orbit) * 1.9 - 1; lx = rx + (((i % 3) - 1) * col - rx) * e; lz = rz * (1 - e); ly = (i < 3 ? 1.95 : -1.25) * e - rx * 0.2 * (1 - e); }
        x += (lx - x) * j; y += (ly - y) * j; z += (lz - z) * j; ry += (ang * (tall ? 1 - still : 1) - ry) * j; size2 += (size * (1 + (tall ? 0 : 0.4) * ring) - size2) * j;
      }
      g.position.set(x, y, z); g.scale.setScalar(size2);
      g.rotation.set(p.rx + sw * 0.12, ry + s.spin, p.rz * (1 - j) + sin(time * 0.7 + i) * 0.01 * bob + (first ? I.rz : 0), 'ZXY');
      o.uniforms.uCold.value = max(p.cold, club.cold * j); o.uniforms.uFrost.value = 0;
      if (painting && i !== layer) return;                   // where this can's shadow lands on the wall
      b.set(0, 1, 0).applyQuaternion(g.quaternion).multiplyScalar(2 * g.scale.x).add(g.position).project(camera); a.copy(g.position).project(camera);
      const h = Math.hypot((b.x - a.x) * asp, b.y - a.y) / 2; shade.set(a.x / 2 + 0.5 + (0.12 * h * (1 - still)) / asp, a.y / 2 + 0.5 - 0.17 * h, h * 0.5, h); turn.set(-g.rotation.z, max(0, min(1, 1 + z * 0.35)));
    });

    const u = back.u; back.show(S.page); u.t.value = time; u.turn.value = S.turn; const say = S.skin + 0.5, who = Math.floor(say); u.word.value = S.word; u.pop.value = say - who; u.tW.value = back.tex[3 + (who % 6)]; u.heat.value = S.heat; u.kick.value = S.kick; u.reveal.value = I.reveal;
    for (const [i, n] of banners.entries()) { n.set(S.banner.from, S.banner.to, S.banner.turn * (i ? 0.8 : 1) + i * 2); n.tip.position.y = (i ? -0.78 : 0.82) - sw * 0.3; }
    air.points.visible = S.air > 0.01; air.u.uAlpha.value = S.air; air.u.uTime.value = time + travel * 6;

    for (const id of IDS) { G[id].visible = f[id] > 0.005; G[id].rotation.z = sw * 0.03; G[id].position.set(id === 'berry' ? 0 : S[id].x * sx, -sw * 0.45, 0); }
    if (G.citrus.visible) {
      sun.burst(f.slice); sun.group.rotation.set(0, mouse.x * 0.06, -f.citrus * 2.2 - f.slice * 0.9 - time * 0.05); sun.group.scale.setScalar(max(0.001, 2.75 * f.citrus)); sun.group.position.z = -2.6;
      yuzu.forEach((y) => { const q = y.group.userData, k = min(1, max(0, f.swirl * 1.4 - q.i * 0.1)), e = 1 - (1 - k) ** 3, ang = q.a + (1 - e) * 3.4 + 0.05 * sin(time * 0.3 + q.i); y.group.visible = k > 0.001;
        y.group.position.set(cos(ang) * q.d * e * (tall ? 0.45 : sx), sin(ang) * q.d * e * 0.52, q.z * e - 2.4 * (1 - e)); y.group.rotation.set(0.35 + 0.25 * sin(q.i * 2 + time * 0.4), -0.4 + q.i * 0.3, -e * 3.5 - q.i - time * 0.12); y.group.scale.setScalar(max(0.001, [0.62, 0.74, 0.5, 0.5, 0.6][q.i] * min(1, e * 1.6))); y.burst(0); });
      whirl.visible = f.juice > 0.01; whirl.material.uniforms.grow.value = f.juice; whirl.material.uniforms.time.value = time; whirl.position.y = -0.1 + sw * 0.2;
    }
    if (G.mango.visible) {
      const m = 1 - f.mango; pour.grow(f.pour); pour.group.rotation.y = sin(time * 0.25) * 0.08 + f.pour * 0.5;
      pf[0].position.set(-3.75, -1.55 - m * 5, 1); pf[0].scale.setScalar(1.05); pf[0].rotation.set(0.95 + sw * 0.4, 0.2 + time * 0.05, 0.35 + sin(time * 0.4) * 0.05);
      pf[1].position.set(1.75, 2.2 + m * 4, -1.8); pf[1].scale.setScalar(0.8); pf[1].rotation.set(0.75, time * 0.05, -0.6 - sw * 0.4);
    }
    if (G.cherry.visible) {
      const m = 1 - f.cherry; ch.orbit(time * 0.22 + f.cherry * 1.6 + sw, f.cherry); ch.ring.rotation.set(0.32, 0, -0.24); ch.ring.position.y = -0.1;
      ch.pairs[0].position.set(-4.7, 0.05 + m * 7, 0.6); ch.pairs[0].scale.setScalar(0.72); ch.pairs[0].rotation.set(0, 0.5, 0.12 + sin(time * 0.8) * 0.05 + sw * 0.5);
      ch.pairs[1].position.set(4.55, -1.5 + m * 8, 0.9); ch.pairs[1].scale.setScalar(0.66); ch.pairs[1].rotation.set(0, -0.6, -0.1 + sin(time * 0.7 + 2) * 0.05 + sw * 0.5);
    }
    if (G.lychee.visible) {
      const m = 1 - f.lychee; ly.drift(time + travel * 3, f.lychee); ly.petals.position.x = -G.lychee.position.x;
      ly.open[0].position.set(1.95, -1.75 - m * 5 + sin(time * 0.6) * 0.08, 1.5); ly.open[0].scale.setScalar(0.82); ly.open[0].rotation.set(0.55 + sw * 0.4, time * 0.1, -0.35);
      ly.open[1].position.set(-2.3, 2.05 + m * 4 + sin(time * 0.5 + 2) * 0.08, -1.2); ly.open[1].scale.setScalar(0.72); ly.open[1].rotation.set(0.9, -time * 0.08, 0.7);
      ly.whole.position.set(-1.95, -2.15 - m * 5 + sin(time * 0.55 + 4) * 0.08, 0.9); ly.whole.scale.setScalar(0.66); ly.whole.rotation.set(time * 0.05, time * 0.12, 0.3);
    }
    if (G.mint.visible) {
      mi.land(f.mint, time);
      [[-2.15, 0.35, -1.5, 1.15, 0.35], [2.05, 0.75, -1.9, 1.0, -0.4]].forEach(([x, y, z, s, r], i) => { const g = limes[i].group; g.position.set(x, y - (1 - f.mint) * 5, z); g.scale.setScalar(s * min(1, f.mint * 1.3) + 1e-4); g.rotation.set(0.1, r, time * 0.06 * (i ? -1 : 1) + sw * 0.4); });
    }
    if (G.berry.visible) {
      const m = 1 - f.berry; wall.play(f.wall, time);
      rasp[0].position.set(0.6, -2.4 - m * 4, 2.6); rasp[0].scale.setScalar(0.72); rasp[0].rotation.set(3.5 + sw * 0.5, time * 0.12, 0.6);
      rasp[1].position.set(-5.3, 2.1 + m * 3, 0.4); rasp[1].scale.setScalar(0.62); rasp[1].rotation.set(-0.5, 0, time * 0.1 + sw * 0.5);
    }
    renderer.clear(false, true, false); renderer.render(scene, camera);
  }

 
  // Draw every object once while the opening still covers the screen, so nothing hitches on its first appearance
  scene.traverse((o) => { o.userData.cull = o.frustumCulled; o.frustumCulled = false; });
  back.show(0); await renderer.compileAsync(scene, camera); await frame();
  camera.position.set(0, 0, 12); camera.lookAt(0, 0, 0);
  const all = scene.children.slice(1); for (const o of all) o.visible = false;
  for (const o of all) { o.visible = true; renderer.render(scene, camera); o.visible = false; await frame(); }
  scene.traverse((o) => { o.frustumCulled = o.userData.cull; });
  for (const t of back.tex) renderer.initTexture(t);
 
  return { S, render, resize, layout, setQuality, mouse, renderer, get dpr() { return dpr; } };
}
