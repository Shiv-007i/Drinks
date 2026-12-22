import * as THREE from 'three';
import { FLAVORS, IDS } from '../flavors.js';
import { studioEnv } from './studio.js';
import { makeLabel } from './label.js';
import { dropsTexture } from './drops.js';
import { buildCan, LID_Y, MOUTH_Z } from './can.js';
import { citrusSlice, syrup, passionfruit, berryWall, raspberry } from './fruit.js';
import { bubbles } from './bubbles.js';

const TUNNEL = 17;
const next = () => new Promise((r) => setTimeout(r));   // let the page breathe between heavy steps

export async function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.02, 80);
  const drops = dropsTexture(); await next();
  const metalEnv = studioEnv(renderer, '#f3eef2', { floor: '#ffffff' });

  const cans = {}, envs = {};
  for (const id of IDS) {
    envs[id] = studioEnv(renderer, FLAVORS[id].wall);
    cans[id] = buildCan(makeLabel(id, 8), envs[id], metalEnv, drops);
    scene.add(cans[id].group); await next();
  }

  // Inside the can: brushed walls with the next room glowing at the far end
  const tunnelMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { uGlow: { value: new THREE.Color(FLAVORS.citrus.room) } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uGlow; varying vec2 vU;
      float h(float n){ return fract(sin(n) * 43758.5); }
      void main(){ float a = vU.x * 6.28318, d = 1. - vU.y;
        float brush = .5 + .5 * h(floor(vU.x * 900.));
        float soft = pow(.5 + .5 * cos(a * 2. + .6), 7.) * 1.2 + pow(.5 + .5 * cos(a * 3. - 1.4), 16.) * .9 + .1;
        float rings = .84 + .16 * smoothstep(.3, .5, abs(fract(d * 22.) - .5));
        vec3 metal = vec3(.8, .84, .9) * soft * (.82 + .18 * brush) * rings;
        vec3 c = mix(metal * vec3(.62, .3, .34), uGlow * (.45 + soft * .9), smoothstep(.15, .95, d));
        c += uGlow * pow(d, 7.) * 1.2;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(0.97, 0.97, 1, 128, 1, true).translate(0, -0.5, 0), tunnelMat);
  tunnel.position.y = LID_Y - 0.06; scene.add(tunnel);
  // The next room's colour, seen at the bottom of the can until the page behind has changed
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.97, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: FLAVORS.citrus.room, toneMapped: false }));
  glow.position.y = LID_Y - 3.6; scene.add(glow);
  const rush = bubbles(1100, (_, r) => { const a = r() * 7, q = 0.25 + 0.68 * Math.sqrt(r()); return [Math.cos(a) * q, r() * TUNNEL, Math.sin(a) * q]; }, [0.015, 0.1]);
  rush.points.material.depthTest = false;   // never sliced by the wall
  rush.u.uSpan.value = TUNNEL + 2; rush.u.uTop.value = LID_Y + 0.4;
  const burst = bubbles(320, (_, r) => { const a = r() * 7, q = Math.sqrt(r()); return [Math.cos(a) * q * 0.28, r() * 2.6, Math.sin(a) * q * 0.24 + MOUTH_Z]; }, [0.02, 0.13]);
  burst.u.uSpan.value = 2.6; burst.u.uTop.value = LID_Y + 2.5;
  const air = bubbles(120, (_, r) => [(r() - 0.5) * 15, r() * 9, (r() - 0.5) * 7 - 0.5], [0.03, 0.2]);
  air.u.uSpan.value = 9; air.u.uTop.value = 4.5;
  scene.add(rush.points, burst.points, air.points);

  // Citrus: one enormous slice, and a few small ones thrown clear
  const citrus = new THREE.Group();
  const sun = citrusSlice(envs.citrus, { flesh: '#e0182c', light: '#ff7a52', dark: '#b00a22', rind: '#ffab1a' });
  sun.group.position.z = -2.6; citrus.add(sun.group);
  const yuzu = [[-4.7, 0.5, 1.2, 0.62], [4.5, 1.9, 0.3, 0.78], [3.5, -2.35, 2.2, 0.46]].map(([x, y, z, s], i) => {
    const slice = citrusSlice(envs.citrus, { flesh: '#ffc400', light: '#fff07a', dark: '#f08a00', rind: '#ffe14d', pith: '#fff8d8' });
    slice.group.scale.setScalar(s); slice.group.userData = { x, y, z, i }; citrus.add(slice.group); return slice;
  });
  await next();
  const mango = new THREE.Group(), pour = syrup(envs.mango), pf = [passionfruit(envs.mango), passionfruit(envs.mango)];
  mango.add(pour.group, ...pf);
  const berry = new THREE.Group(), wall = berryWall(envs.berry), rasp = [raspberry(envs.berry), raspberry(envs.berry)];
  wall.mesh.position.z = -2.6; berry.add(wall.mesh, ...rasp);
  scene.add(citrus, mango, berry);

  // Everything scroll controls. The film timeline writes here; render() reads.
  const can = (o) => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, on: 0, cold: 0, frost: 0, tab: 0, flap: 0, spin: 0, ...o });
  const S = {
    cam: { x: 0, y: 0, z: 12, tx: 0, ty: 0, tz: 0, up: 0, fov: 28 },
    citrus: can({ on: 1 }), mango: can(), berry: can(),
    tunnel: 0, rush: 0, burst: 0, burstRise: 0, air: 0,
    fruit: { citrus: 0, slice: 0, mango: 0, pour: 0, berry: 0, wall: 0 },
  };
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let dpr = 1;
  function resize() {
    const W = canvas.clientWidth || innerWidth, H = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    const px = (H * dpr) / Math.tan(THREE.MathUtils.degToRad(14));
    for (const b of [rush, burst, air]) b.u.uPx.value = px;
  }
  const setQuality = (q) => { dpr = Math.min(devicePixelRatio || 1, q); resize(); };
  setQuality(2);

  const target = new THREE.Vector3();
  function render(time) {
    mouse.x += (mouse.tx - mouse.x) * 0.06; mouse.y += (mouse.ty - mouse.y) * 0.06;
    const tall = camera.aspect < 1, c = S.cam, sway = 1 - Math.max(S.tunnel, c.up);
    camera.position.set(c.x + mouse.x * 0.35 * sway, c.y - mouse.y * 0.2 * sway, tall && c.up < 0.01 ? c.z * 1.32 : c.z);
    camera.up.set(0, Math.cos((c.up * Math.PI) / 2), -Math.sin((c.up * Math.PI) / 2));
    camera.lookAt(target.set(c.tx, c.ty, c.tz));
    if (camera.fov !== c.fov) { camera.fov = c.fov; camera.updateProjectionMatrix(); }
    IDS.forEach((id, i) => {
      const o = cans[id], s = S[id], g = o.group; g.visible = s.on > 0.5; if (!g.visible) return;
      const bob = sway * (1 - Math.min(1, S.burst));
      g.position.set(s.x * (tall ? 0.4 : 1), s.y + Math.sin(time * 0.9 + i * 2) * 0.05 * bob, s.z);
      g.scale.setScalar(s.s * (tall && s.s < 1 ? 0.62 : 1));
      g.rotation.set(s.rx, s.ry + s.spin + mouse.x * 0.12 * sway, s.rz + Math.sin(time * 0.7 + i) * 0.012 * bob, 'ZXY');
      o.uniforms.uCold.value = s.cold; o.uniforms.uFrost.value = s.frost;
      o.tab.rotation.x = s.tab; o.flap.rotation.x = s.flap;
      o.base.visible = S.tunnel < 0.01;
    });
    tunnel.visible = c.up > 0.01 && S.citrus.flap > 0.01;
    glow.visible = tunnel.visible && S.tunnel === 0;
    tunnel.scale.y = THREE.MathUtils.lerp(3.6, TUNNEL, S.tunnel);
    rush.points.visible = S.rush > 0.01; burst.points.visible = S.burst > 0.01; air.points.visible = S.air > 0.01;
    rush.u.uAlpha.value = S.rush; burst.u.uAlpha.value = S.burst; air.u.uAlpha.value = S.air;
    rush.u.uTime.value = burst.u.uTime.value = air.u.uTime.value = time; burst.u.uRise.value = S.burstRise;

    const f = S.fruit;
    citrus.visible = f.citrus > 0.01; mango.visible = f.mango > 0.01; berry.visible = f.berry > 0.01;
    if (citrus.visible) {
      sun.burst(f.slice); sun.group.rotation.z = f.slice * 0.5 + time * 0.03; sun.group.scale.setScalar(3.15 * f.citrus);
      yuzu.forEach((y) => {
        const u = y.group.userData, k = f.citrus * (1 + f.slice * 0.25);
        y.group.position.set(u.x * k, u.y * k, u.z); y.group.rotation.set(0.5 + u.i * 0.6 + f.slice, -0.5 + u.i * 0.5, f.slice * 2 + u.i);
        y.burst(Math.max(0, f.slice - 0.5) * 0.5);
      });
    }
    if (mango.visible) {
      mango.position.x = S.mango.x * (tall ? 0.4 : 1); pour.grow(f.pour); pour.group.rotation.y = Math.sin(time * 0.25) * 0.08 + f.pour * 0.5;
      pf[0].position.set(-3.9, -1.5 - (1 - f.mango) * 5, 1); pf[0].scale.setScalar(1.05); pf[0].rotation.set(1.05, 0.2 + time * 0.05, 0.35 + Math.sin(time * 0.4) * 0.05);
      pf[1].position.set(1.75, 2.2 + (1 - f.mango) * 4, -1.8); pf[1].scale.setScalar(0.8); pf[1].rotation.set(0.75, time * 0.05, -0.6);
    }
    if (berry.visible) {
      wall.play(f.wall, time);
      rasp[0].position.set(0.6, -2.4 - (1 - f.berry) * 4, 2.6); rasp[0].scale.setScalar(0.72); rasp[0].rotation.set(0.5, time * 0.12, 0.6);
      rasp[1].position.set(-5.3, 2.1 + (1 - f.berry) * 3, 0.4); rasp[1].scale.setScalar(0.62); rasp[1].rotation.set(2.4, 0, time * 0.1);
    }
    renderer.render(scene, camera);
  }

  // Compile and upload everything up front so no scene hitches the first time it appears
  await renderer.compileAsync(scene, camera);
  for (const id of IDS) for (const t of ['map', 'metalnessMap']) renderer.initTexture(cans[id].body.material[t]);
  return { S, render, resize, setQuality, mouse, get dpr() { return dpr; }, LID_Y, MOUTH_Z, TUNNEL };
}
