import * as THREE from 'three';
import { FLAVORS, IDS } from '../flavors.js';
import { studioEnv } from './studio.js';
import { buildCan, LID_Y, MOUTH_Z } from './can.js';
import { citrusSlice, syrup, passionfruit, cherries, lychee, mint, berryWall, raspberry } from './fruit.js';
import { bubbles } from './bubbles.js';
import { createBackdrop } from './backdrop.js';

const TUNNEL = 17;
const frame = () => new Promise((r) => requestAnimationFrame(r));   // one heavy step per frame keeps the opening moving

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
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.02, 80), back = createBackdrop();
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

  const tunnelMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { glow: { value: new THREE.Color(FLAVORS.citrus.room) }, t: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 glow; uniform float t; varying vec2 vU;
      float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); }
      float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); float w = 24.; return mix(mix(h(vec2(mod(i.x,w),i.y)), h(vec2(mod(i.x+1.,w),i.y)), f.x), mix(h(vec2(mod(i.x,w),i.y+1.)), h(vec2(mod(i.x+1.,w),i.y+1.)), f.x), f.y); }
      void main(){ float a = vU.x * 6.28318, d = 1. - vU.y;
        float soft = pow(.5 + .5 * cos(a * 2. + .6 + d * 1.4), 7.) * 1.25 + pow(.5 + .5 * cos(a * 3. - 1.4 + d * .8), 18.) + .09;
        float rings = .86 + .14 * smoothstep(.3, .5, abs(fract(d * 26.) - .5)), brush = .88 + .12 * h(vec2(floor(vU.x * 900.), 1.));
        vec3 c = vec3(.86, .5, .5) * soft * brush * rings;                       // aluminium lit from below
        c = mix(c, glow * (.42 + soft * .8), smoothstep(.1, .9, d));
        float k = n(vec2(vU.x * 24., d * 34. - t * 1.6)), l = n(vec2(vU.x * 24. + 7., d * 20. - t * 1.1));   // light rippling through liquid
        c += mix(vec3(1., .75, .6), glow * 1.6, d) * pow(1. - abs(k - l), 14.) * (.12 + .6 * d);
        gl_FragColor = vec4(c + glow * pow(d, 7.) * 1.2, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(0.97, 0.97, 1, 96, 1, true).translate(0, -0.5, 0), tunnelMat); tunnel.position.y = LID_Y - 0.06;
  // The next room's colour, seen at the bottom of the can until the page behind has changed
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.97, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: FLAVORS.citrus.room, toneMapped: false })); glow.position.y = LID_Y - 3.6;
  const polar = (r, q0, q1) => { const a = r() * 7, q = q0 + (q1 - q0) * Math.sqrt(r()); return [Math.cos(a) * q, Math.sin(a) * q]; };
  const rush = bubbles(900, (_, r) => { const [x, z] = polar(r, 0.25, 0.93); return [x, r() * TUNNEL, z]; }, [0.015, 0.1]); rush.points.material.depthTest = false;
  rush.u.uSpan.value = TUNNEL + 2; rush.u.uTop.value = LID_Y + 0.4;
  const burst = bubbles(300, (_, r) => { const [x, z] = polar(r, 0, 1); return [x * 0.28, r() * 2.6, z * 0.24 + MOUTH_Z]; }, [0.02, 0.13]); burst.u.uSpan.value = 2.6; burst.u.uTop.value = LID_Y + 2.5;
  const air = bubbles(110, (_, r) => [(r() - 0.5) * 15, r() * 9, (r() - 0.5) * 7 - 0.5], [0.03, 0.2]); air.u.uSpan.value = 9; air.u.uTop.value = 4.5;
  scene.add(tunnel, glow, rush.points, burst.points, air.points); await frame();

  const G = Object.fromEntries(IDS.map((id) => { const g = new THREE.Group(); scene.add(g); return [id, g]; }));
  const sun = citrusSlice(env.citrus, { light: '#ff5533', deep: '#a80620', rind: '#ff9a1f' }); sun.group.position.z = -2.6; G.citrus.add(sun.group);
  const yuzu = [[-4.7, 0.5, 1.2, 0.62], [4.5, 1.9, 0.3, 0.78], [3.5, -2.35, 2.2, 0.46]].map(([x, y, z, s], i) => { const c = citrusSlice(env.citrus, { light: '#ffe14a', deep: '#f5a300', rind: '#ffd61f', pith: '#fffbe6' }); c.group.scale.setScalar(s); c.group.userData = { x, y, z, i }; G.citrus.add(c.group); return c; });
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
  const S = { cam: { x: 0, y: 0, z: 12, tx: 0, ty: 0, tz: 0, up: 0, fov: 28 }, page: 0, heat: 1, kick: 0, tunnel: 0, rush: 0, burst: 0, burstRise: 0, air: 0,
    fruit: Object.fromEntries([...IDS, 'slice', 'pour', 'wall'].map((k) => [k, 0])), intro: { y: 0, ry: 0, rz: 0, reveal: 1 } };
  for (const id of IDS) S[id] = can();
  S.citrus.on = 1;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 }, swing = { a: 0, v: 0 };   // swing: a spring pushed by scroll speed
  let dpr = 1, tall = false, travel = 0;
  const size = () => [canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight];
  function resize() {
    const [W, H] = size(); tall = W < H;
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
    for (const b of [rush, burst, air]) b.u.uPx.value = (H * dpr) / Math.tan(THREE.MathUtils.degToRad(14));
  }
  const layout = () => { const k = Math.min(devicePixelRatio || 1, 1.5), [W, H] = size(); back.layout(W * k, H * k); };
  const setQuality = (q) => { dpr = Math.min(devicePixelRatio || 1, q); resize(); };
  setQuality(1.75); layout();

  const target = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), { sin, cos, max, min } = Math;
  function render(time, dt = 1 / 60, speed = 0) {
    const k = 1 - Math.exp(-dt * 4); mouse.x += (mouse.tx - mouse.x) * k; mouse.y += (mouse.ty - mouse.y) * k;
    const push = max(-1, min(1, speed)), step = min(dt, 1 / 30); swing.v += (push * 26 - swing.a * 60 - swing.v * 9) * step; swing.a += swing.v * step; travel += Math.abs(push) * step * 2.2;
    const c = S.cam, sway = 1 - max(S.tunnel, c.up), f = S.fruit, I = S.intro, sw = swing.a * sway, sx = tall ? 0.4 : 1;
    camera.position.set(c.x + mouse.x * 0.35 * sway, c.y - mouse.y * 0.2 * sway, tall && c.up < 0.01 ? c.z * 1.32 : c.z);
    camera.up.set(0, cos((c.up * Math.PI) / 2), -sin((c.up * Math.PI) / 2)); camera.lookAt(target.set(c.tx, c.ty, c.tz));
    if (camera.fov !== c.fov) { camera.fov = c.fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();

    IDS.forEach((id, i) => {
      const o = cans[id], s = S[id], g = o.group, shade = back.u.sh.value[i], turn = back.u.shR.value[i]; g.visible = s.on > 0.5; shade.z = 0; if (!g.visible) return;
      const first = id === 'citrus' && S.page < 0.5, bob = sway * (1 - min(1, S.burst)), lined = S.page > 7.01;
      const px = tall && lined ? ((i % 3) - 1) * 1.42 : s.x * sx, py = tall && lined ? s.y + (i < 3 ? 1.75 : -1.75) : s.y;
      g.position.set(px, py + sin(time * 0.9 + i * 2) * 0.05 * bob - sw * 0.25 + (first ? I.y : 0), s.z); g.scale.setScalar(s.s * (tall && lined ? 0.74 : 1));
      g.rotation.set(s.rx + sw * 0.16, s.ry + s.spin + mouse.x * 0.12 * sway + sw * 0.5 + (first ? I.ry : 0), s.rz + sin(time * 0.7 + i) * 0.012 * bob - sw * 0.05 + (first ? I.rz : 0), 'ZXY');
      o.uniforms.uCold.value = s.cold; o.uniforms.uFrost.value = s.frost; o.tab.rotation.x = s.tab; o.flap.rotation.x = s.flap; o.base.visible = S.tunnel < 0.01;
      if (c.up < 0.3) {                                      // where this can's shadow lands on the wall
        b.set(0, 1, 0).applyQuaternion(g.quaternion).multiplyScalar(2 * g.scale.x).add(g.position).project(camera); a.copy(g.position).project(camera);
        const h = Math.hypot((b.x - a.x) * camera.aspect, b.y - a.y) / 2; shade.set(a.x / 2 + 0.5 + (0.12 * h) / camera.aspect, a.y / 2 + 0.5 - 0.17 * h, h * 0.5, h); turn.set(-g.rotation.z, 1 - c.up / 0.3);
      }
    });

    const u = back.u; back.show(S.page); u.t.value = time; u.heat.value = S.heat; u.kick.value = S.kick; u.reveal.value = I.reveal;
    tunnel.visible = c.up > 0.01 && S.citrus.flap > 0.01; tunnel.scale.y = THREE.MathUtils.lerp(3.6, TUNNEL, S.tunnel); tunnelMat.uniforms.t.value = time; glow.visible = tunnel.visible && S.tunnel === 0;
    rush.points.visible = S.rush > 0.01; burst.points.visible = S.burst > 0.01; air.points.visible = S.air > 0.01;
    rush.u.uAlpha.value = S.rush; burst.u.uAlpha.value = S.burst; air.u.uAlpha.value = S.air; rush.u.uTime.value = burst.u.uTime.value = time; air.u.uTime.value = time + travel * 6; burst.u.uRise.value = S.burstRise;

    for (const id of IDS) { G[id].visible = f[id] > 0.005; G[id].rotation.z = sw * 0.03; G[id].position.set(id === 'citrus' || id === 'berry' ? 0 : S[id].x * sx, -sw * 0.45, 0); }
    if (G.citrus.visible) {
      sun.burst(f.slice); sun.group.rotation.set(sw * 0.12, mouse.x * 0.08, f.slice * 0.5 + time * 0.03 + sw * 0.35); sun.group.scale.setScalar(3.15 * f.citrus);
      yuzu.forEach((y) => { const q = y.group.userData, m = f.citrus * (1 + f.slice * 0.25); y.group.position.set(q.x * m, q.y * m, q.z); y.group.rotation.set(0.5 + q.i * 0.6 + f.slice + sin(time * 0.5 + q.i) * 0.12, -0.5 + q.i * 0.5, f.slice * 2 + q.i + sw); y.burst(max(0, f.slice - 0.5) * 0.5); });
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
 
  return { S, render, resize, layout, setQuality, mouse, renderer, get dpr() { return dpr; }, LID_Y, MOUTH_Z, TUNNEL };
}
