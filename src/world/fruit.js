import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { matter } from './matter.js';

const { sin, cos, PI, floor, abs, max, min, sqrt, exp } = Math, GOLD = 2.39996;
const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const O = new THREE.Object3D();
const place = (mesh, i, f) => { O.position.set(0, 0, 0); O.rotation.set(0, 0, 0); O.scale.setScalar(1); f(O); O.updateMatrix(); mesh.setMatrixAt(i, O.matrix); };
const many = (geo, mat, n, f) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; for (let i = 0; i < n; i++) place(m, i, (o) => f(o, i)); return m; };

/* ---- Citrus ---- */
const N = 10;
function wedge() {
  const s = new THREE.Shape(), h = PI / N, p = (r, a) => [cos(a) * r, sin(a) * r], e = 0.045;
  s.moveTo(...p(0.12, 0)); s.lineTo(...p(0.76, h - e)); s.quadraticCurveTo(...p(0.86, h - e), ...p(0.87, h - e * 3));
  s.absarc(0, 0, 0.87, h - e * 3, -h + e * 3, true); s.quadraticCurveTo(...p(0.86, -h + e), ...p(0.76, -h + e)); s.closePath(); return s;
}
let wedgeGeo;
// A slice whose segments can break away. burst: 0 = whole, 1 = scattered.
export function citrusSlice(env, { light, deep, rind, pith = '#ffe9cf' }) {
  wedgeGeo ??= Array.from({ length: N }, (_, i) => new THREE.ExtrudeGeometry(wedge(), { depth: 0.09, bevelSize: 0.03, bevelThickness: 0.045, bevelSegments: 5, curveSegments: 14 }).rotateZ((i / N) * PI * 2));
  const group = new THREE.Group(), pulp = matter('PULP', env, { a: light, b: deep, c: pith });
  const segs = wedgeGeo.map((g, i) => { const m = new THREE.Mesh(g, pulp); m.userData.a = (i / N) * PI * 2; group.add(m); return m; });
  const ring = new THREE.Group(), profile = (r0, r1, z0, z1, k) => new THREE.LatheGeometry(new THREE.SplineCurve([[r0, z0], [(r0 + r1) / 2, z0 - k], [r1, (z0 + z1) / 2], [(r0 + r1) / 2, z1 + k], [r0, z1], [r0 - 0.012, (z0 + z1) / 2], [r0, z0]].map((v) => new THREE.Vector2(...v))).getPoints(26), 128).rotateX(PI / 2);
  ring.add(new THREE.Mesh(profile(0.905, 0.965, -0.02, 0.1, 0.02), matter('', env, { a: pith, b: '#f0c79c', c: null, rough: 0.7, coat: 0.3 })), new THREE.Mesh(profile(0.962, 1.03, -0.035, 0.115, 0.012), matter('', env, { a: rind, b: rind, c: null, rough: 0.25, bump: 1 })));
  group.add(ring);
  return { group, ring, burst(v) {
    segs.forEach((m, i) => { const q = min(1, max(0, v * 1.7 - ((N - i) % N) * 0.07)), k = q * q * (3 - 2 * q), a = m.userData.a;
      m.position.set(cos(a) * k * 0.3, sin(a) * k * 0.3, k * 0.12); m.rotation.set(sin(a) * k * 0.22, -cos(a) * k * 0.22, 0); });
    ring.scale.setScalar(1 + v * 0.3);
  } };
}

// A ribbon of juice, shaped entirely in the vertex shader. grow: 0..1
export function juice(env, a, b) {
  const m = matter('JUICE', env, { a, b, rough: 0.05, side: THREE.DoubleSide }); m.uniforms.grow = { value: 0 };
  m.vertexShader = `uniform float time, grow; varying vec3 vP, vNo, vN, vW; varying vec2 vUv; varying vec3 vC;
vec3 at(vec2 q){ float a = 2.6 + q.x * grow * 7.4 + time * .35, w = q.y * 6.28318, taper = smoothstep(0., .12, q.x) * smoothstep(1., .8, q.x);
  float R = 2.2 + .2 * sin(a * 2. - time * .7) + .08 * sin(a * 5. + time * 1.3), y = .3 * sin(a * 3. - time * .9) + .1 * sin(a * 7. + time * 1.6);
  float h = taper * (.15 + .08 * sin(a * 4. - time * 1.1) + .045 * sin(a * 9. + time * 1.9)) + .001;
  return vec3(cos(a), 0., sin(a)) * (R + cos(w) * h * 1.5) + vec3(0., y + sin(w) * h, 0.); }
void main(){ vec3 p = at(uv), n = cross(at(uv + vec2(.002, 0.)) - p, at(uv + vec2(0., .02)) - p); vec3 c = (at(uv) + at(uv + vec2(0., .5))) * .5; if (dot(n, p - c) < 0.) n = -n;
  vP = p; vNo = n; vUv = uv; vC = vec3(1.); vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; vN = mat3(modelMatrix) * normalize(n); gl_Position = projectionMatrix * viewMatrix * w; }`;
  m.fragmentShader = m.fragmentShader.replace('if (!gl_FrontFacing) N = -N;', '');
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 260, 16), m); mesh.frustumCulled = false; return mesh;
}

/* ---- Mango ---- */
// Thick syrup that winds round the can. grow: 0..1
export function syrup(env) {
  const pts = Array.from({ length: 91 }, (_, i) => { const k = i / 90, a = k * PI * 2 * 2.35 - 2.2, r = 1.52 + 0.26 * sin(k * 9) + (1 - k) * 0.7;
    return new THREE.Vector3(sin(a) * r, 4.6 - k * 7.4 + 0.16 * sin(a * 2), cos(a) * r); });
  const curve = new THREE.CatmullRomCurve3(pts), T = 340, R = 20, g = new THREE.TubeGeometry(curve, T, 1, R);
  const pos = g.attributes.position, nor = g.attributes.normal, c = new THREE.Vector3(), centres = [];
  const thick = (k) => 0.16 + 0.07 * sin(k * 21) + 0.055 * sin(k * 47 + 1) + 0.03 * sin(k * 90);   // beads and necks, like real honey
  for (let i = 0; i <= T; i++) { curve.getPointAt(i / T, c); centres.push(c.clone()); for (let j = 0; j <= R; j++) {
    const n = i * (R + 1) + j, sag = 1 + 0.22 * max(0, -nor.getY(n)), t = thick(i / T) * sag; pos.setXYZ(n, c.x + nor.getX(n) * t, c.y + nor.getY(n) * t, c.z + nor.getZ(n) * t); } }
  g.computeVertexNormals();
  const mat = matter('JUICE', env, { a: '#ffc400', b: '#ff6a00', rough: 0.05 }), head = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), mat), group = new THREE.Group();
  group.add(new THREE.Mesh(g, mat), head);
  return { group, grow(v) { const i = floor(v * T); g.setDrawRange(0, i * R * 6); group.visible = v > 0.004; head.position.copy(centres[i]); head.scale.setScalar(thick(i / T) * (1.15 + 0.4 * v)); head.scale.y *= 1.2; } };
}

export function passionfruit(env) {
  const g = new THREE.Group(), r = rnd(99), n = 34, spots = Array.from({ length: n }, (_, i) => { const q = 0.78 * sqrt((i + 0.5) / n), a = i * GOLD; return [cos(a) * q, sin(a) * q, q, r()]; });
  const shell = new THREE.LatheGeometry(new THREE.SplineCurve([[0.001, -1], [0.55, -0.86], [0.92, -0.42], [1, -0.04], [0.985, 0.045], [0.93, 0.06], [0.86, 0.0], [0.8, -0.1]].map((v) => new THREE.Vector2(...v))).getPoints(60), 72);
  const col = [], p = shell.attributes.position, skin = new THREE.Color('#5a1040'), pith = new THREE.Color('#ffe0d2');
  for (let i = 0; i < p.count; i++) { const inner = p.getY(i) > 0.02 || (p.getY(i) > -0.12 && Math.hypot(p.getX(i), p.getZ(i)) < 0.95); (inner ? pith : skin).toArray(col, i * 3); }
  shell.setAttribute('instanceColor', new THREE.Float32BufferAttribute(col, 3));
  const rind = matter('', env, { a: '#ffffff', b: '#5a3048', c: null, rough: 0.35 }); rind.defines.RIND = 1; rind.vertexShader = rind.vertexShader.replace('varying vec3 vC;', 'varying vec3 vC; attribute vec3 instanceColor;').replace('vC = vec3(1.);', 'vC = instanceColor;');
  rind.side = THREE.DoubleSide; g.add(new THREE.Mesh(shell, rind));
  const pool = new THREE.Mesh(new THREE.SphereGeometry(0.88, 48, 20, 0, 7, 0, PI / 2).scale(1, 0.1, 1), matter('JUICE', env, { a: '#ffc02a', b: '#ff8a00', rough: 0.3 })); pool.position.y = -0.06; g.add(pool);
  g.add(many(new THREE.SphereGeometry(0.095, 18, 12).scale(0.62, 0.5, 1.1), matter('', env, { a: '#2a1016', b: '#0c0306', c: null, rough: 0.05, coat: 1.4 }), n, (o, i) => { const [x, z, q, k] = spots[i]; o.position.set(x, 0.17 * (1 - q * q) + 0.05, z); o.rotation.set(k - 0.5, k * 7, 0); }));
  const sac = matter('JUICE', env, { a: '#ffd23a', b: '#ff9a00', rough: 0.05 }); sac.transparent = true; sac.fragmentShader = sac.fragmentShader.replace('vec4(col, 1.)', 'vec4(col, .5 + .5 * F)'); sac.depthWrite = false;
  g.add(many(new THREE.SphereGeometry(0.165, 22, 16).scale(1, 0.85, 1.08), sac, n, (o, i) => { const [x, z, q, k] = spots[i]; o.position.set(x, 0.15 * (1 - q * q) + 0.04, z); o.rotation.y = k * 7; o.scale.setScalar(0.9 + k * 0.25); }));
  return g;
}

/* ---- Cherry ---- */
function cherryGeo(seg) {
  const g = new THREE.SphereGeometry(1, seg, floor(seg * 0.75)), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), cleft = 0.05 * exp(-((z / 0.16) ** 2)) * max(0, x) * (1 - y * y);
    p.setXYZ(i, x * (1.04 - cleft), y * 0.94 - (y > 0 ? 0.34 * exp(-((r / 0.3) ** 2)) : 0), z); }
  g.computeVertexNormals(); return g;
}
export function cherries(env) {
  const skin = matter('', env, { a: '#d3062a', b: '#3d0010', c: null, rough: 0.02, coat: 1.5 }), stem = matter('', env, { a: '#7fa336', b: '#4a3512', c: null, rough: 0.5, coat: 0.4 });
  const pair = () => { const g = new THREE.Group(), geo = cherryGeo(56), top = new THREE.Vector3(0.1, 3.1, 0);
    for (const [x, y, s] of [[-0.95, 0, 1], [1.05, -0.35, 0.92]]) { const m = new THREE.Mesh(geo, skin); m.position.set(x, y, 0); m.scale.setScalar(s); m.rotation.set(0.25, x, x * -0.12); g.add(m);
      const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, y + 0.5 * s, 0), new THREE.Vector3(x * 0.9, y + 2, 0.1), top), t = new THREE.TubeGeometry(c, 30, 0.045, 10); g.add(new THREE.Mesh(t, stem)); }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12).scale(1.4, 0.8, 1), stem); knot.position.copy(top); g.add(knot); return g; };
  const n = 22, ring = new THREE.InstancedMesh(cherryGeo(30), skin, n); ring.frustumCulled = false;
  return { pairs: [pair(), pair()], ring, orbit(a, open) {
    for (let i = 0; i < n; i++) place(ring, i, (o) => { const k = (i / n) * PI * 2 + a, w = 2.15 + 0.32 * sin(i * 5.1) + (1 - open) * 5; o.position.set(cos(k) * w, sin(k * 2 + i) * 0.06 + 0.12 * sin(i * 9), sin(k) * w); o.rotation.set(i, k * 2, i * 2); o.scale.setScalar((0.15 + 0.1 * abs(sin(i * 3.7))) * min(1, open * 1.5)); });
    ring.instanceMatrix.needsUpdate = true; } };
}

/* ---- Lychee ---- */
export function lychee(env) {
  const dots = Array.from({ length: 230 }, (_, i) => { const y = 1 - ((i + 0.5) / 230) * 2, r = sqrt(1 - y * y); return [cos(i * GOLD) * r, y, sin(i * GOLD) * r]; });
  const ball = weld(new THREE.IcosahedronGeometry(1, 30)), base = ball.attributes.position, near = new Float32Array(base.count);
  for (let i = 0; i < base.count; i++) { const x = base.getX(i), y = base.getY(i), z = base.getZ(i); let m = 9; for (const d of dots) { const q = (d[0] - x) ** 2 + (d[1] - y) ** 2 + (d[2] - z) ** 2; if (q < m) m = q; } near[i] = 1 + 0.075 * max(0, 1 - sqrt(m) / 0.12) ** 0.8; }
  const shell = (cut) => {                    // cut: peel away the top, leaving a torn edge
    const g = ball.clone(), p = g.attributes.position, idx = g.index.array, keep = [];
    const gone = (i) => cut && base.getY(i) > 0.12 + 0.1 * sin(Math.atan2(base.getZ(i), base.getX(i)) * 6);
    for (let i = 0; i < idx.length; i += 3) if (!gone(idx[i]) || !gone(idx[i + 1]) || !gone(idx[i + 2])) keep.push(idx[i], idx[i + 1], idx[i + 2]);
    for (let i = 0; i < p.count; i++) p.setXYZ(i, base.getX(i) * near[i], base.getY(i) * near[i] * 1.04, base.getZ(i) * near[i]);
    g.setIndex(keep); g.computeVertexNormals(); return g; };
  const rind = matter('', env, { a: '#f0425c', b: '#8f0f2e', c: '#ffb3a8', rough: 0.35, coat: 0.7 }), geoWhole = shell(false), geoCut = shell(true); rind.side = THREE.DoubleSide;
  const flesh = matter('PEARL', env, { a: '#fffaf6', b: '#ffb3bd' });
  const open = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(geoCut, rind)); const f = new THREE.Mesh(new THREE.SphereGeometry(0.93, 56, 40).scale(1, 1.06, 1), flesh); f.position.y = 0.05; g.add(f); return g; };
  const petal = new THREE.PlaneGeometry(1, 1.15, 12, 14), p = petal.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = max(0, p.getY(i) / 1.15 + 0.5), w = 0.2 + 0.86 * sin(PI * min(1, v * 0.86 + 0.05)) ** 0.8, notch = v > 0.86 ? (v - 0.86) * 0.7 * exp(-((u / 0.3) ** 2)) : 0; p.setXYZ(i, u * 0.5 * w, (v - 0.5) * 1.15 - notch, 0.28 * u * u * w - 0.4 * (v - 0.4) ** 2); }
  petal.computeVertexNormals();
  const n = 46, r = rnd(717), seeds = Array.from({ length: n }, () => [r(), r(), r(), r()]);
  const petals = new THREE.InstancedMesh(petal, matter('SHEET', env, { a: '#ffe9ec', b: '#ff7d95', c: '#ff9fb0', coat: 0.6, side: THREE.DoubleSide }), n); petals.frustumCulled = false;
  return { open: [open(), open()], whole: new THREE.Mesh(geoWhole, rind), petals, drift(t, k) {
    seeds.forEach(([a, b, c, d], i) => place(petals, i, (o) => { const y = ((b * 9 - t * (0.16 + 0.12 * c)) % 9 + 9) % 9 - 4.5, z = c * 7 - 4.5; o.position.set((a - 0.5) * 13 + sin(t * 0.5 + d * 7) * 0.5, y + (1 - k) * 7, z); o.rotation.set(t * 0.4 * (0.5 + d) + a * 7, t * 0.3 + b * 7, sin(t * 0.6 + c * 9)); o.scale.setScalar(0.2 + 0.26 * d); }));
    petals.instanceMatrix.needsUpdate = true; } };
}
function weld(g) {                            // shared vertices = smooth bumps
  const p = g.attributes.position, seen = new Map(), idx = [], pos = [];
  for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], k = v.map((n) => Math.round(n * 2e3)).join(); let j = seen.get(k); if (j === undefined) { j = pos.length / 3; seen.set(k, j); pos.push(...v); } idx.push(j); }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); s.setIndex(idx); return s;
}

/* ---- Mint ---- */
export function mint(env) {
  const ice = matter('JUICE', env, { a: '#ffffff', b: '#bff5dc', rough: 0.12, coat: 0.8, bump: 0.42 }), cube = new RoundedBoxGeometry(1, 1, 1, 6, 0.14);
  const p = cube.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * (1 + 0.05 * sin(y * 5)), y * (1 + 0.05 * sin(z * 6 + 1)), z * (1 + 0.05 * sin(x * 5 + 2))); }
  const spots = [[-1.75, -1.75, 0.9, 0.95], [1.7, -1.9, 1.2, 1.05], [-1.35, -2.75, 1.9, 0.8], [0.75, -2.7, 2.1, 0.85], [2.6, -2.75, 0.2, 0.9], [-2.7, -2.7, -0.4, 1.1], [0, -2.9, -1.2, 1.2], [1.6, 1.9, -1.6, 0.7], [-1.9, 1.3, -1.4, 0.55]];
  const cubes = new THREE.InstancedMesh(cube, ice, spots.length); cubes.frustumCulled = false;
  const leaf = new THREE.PlaneGeometry(1, 1.7, 18, 26), q = leaf.attributes.position;
  for (let i = 0; i < q.count; i++) { const u = q.getX(i) * 2, v = max(0, q.getY(i) / 1.7 + 0.5), w = sin(PI * min(1, v ** 0.82)) * (1 + 0.045 * sin(v * 62)) + 0.02; q.setXYZ(i, u * 0.5 * w, (v - 0.5) * 1.7, 0.2 * abs(u) * w + 0.045 * sin((v - abs(u) * 0.34) * 44) * abs(u) - 0.55 * (v - 0.4) ** 2); }
  leaf.computeVertexNormals();
  const at = [[-1.5, 1.75, -0.9, 0.9, 0.7], [-0.75, 2.35, -1.2, 1.05, 0.1], [0.55, 2.4, -1.1, 1, -0.5], [1.45, 1.75, -0.9, 0.85, -1.1], [-2.2, -0.9, 0.7, 0.75, 1.5], [2.15, -0.8, 0.9, 0.7, -1.6], [0.2, 2.1, -1.7, 1.2, -0.15]];
  const leaves = many(leaf, matter('SHEET', env, { a: '#1fae4b', b: '#0b6b33', c: '#c9f56a', bump: 1, coat: 1, side: THREE.DoubleSide }), at.length, (o, i) => { const [x, y, z, s, r] = at[i]; o.position.set(x, y, z); o.rotation.set(-0.35, x * 0.2, r); o.scale.setScalar(s); });
  return { cubes, leaves, land(k, t) {
    spots.forEach(([x, y, z, s], i) => place(cubes, i, (o) => { const d = min(1, max(0, k * 1.7 - i * 0.075)), e = d === 1 ? 1 : 1 - (1 - d) ** 3; const top = i > 6; o.position.set(x, y + (1 - e) * (top ? 6 : -4) + (top ? 0.08 * sin(t + i) : 0), z); o.rotation.set(i * 0.7 + (1 - e) * 3, i * 1.3 + (top ? t * 0.15 : 0), i * 0.4 + (1 - e) * 2); o.scale.setScalar(s); })); cubes.instanceMatrix.needsUpdate = true;
    leaves.scale.setScalar(max(0.001, min(1, k * 1.4 - 0.3))); } };
}

/* ---- Berry ---- */
function blueberryGeo() {
  const g = new THREE.SphereGeometry(1, 40, 30), p = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const q = PI * (1 - uv.getY(i)) ** 1.55, w = uv.getX(i) * PI * 2; v.set(cos(w) * sin(q), cos(q), sin(w) * sin(q)); const r = Math.hypot(v.x, v.z), a = Math.atan2(v.z, v.x);   // dent the pole and pull up a five-point crown
    if (v.y > 0) v.y += 0.17 * exp(-(((r - 0.37 - 0.05 * cos(a * 5)) / 0.1) ** 2)) - 0.3 * exp(-((r / 0.3) ** 4));
    p.setXYZ(i, v.x * 1.03, v.y * 0.92, v.z * 1.03); }
  g.index.array.reverse(); g.computeVertexNormals(); return g;
}
// A wall of blueberries behaving like an equaliser.
export function berryWall(env, cols = 11, rows = 9) {
  const mesh = new THREE.InstancedMesh(blueberryGeo(), matter('', env, { a: '#ffffff', b: '#08062e', c: '#8fa2ff', rough: 0.7, coat: 0.22 }), cols * rows);
  const blue = new THREE.Color('#343a9e'), pink = new THREE.Color('#ff2f7d'); mesh.frustumCulled = false;
  for (let i = 0; i < cols * rows; i++) mesh.setColorAt(i, (i * 7919) % 11 === 0 ? pink : blue);
  const noise = (c, t) => { const s = sin(c * 127.1 + t * 311.7) * 43758.5; return s - floor(s); };
  return { mesh, play(level, time) {
    const beat = time * 1.7, tick = floor(beat), g = beat - tick, f = g * g * g * (g * (6 * g - 15) + 10);   // breathes like a slow equaliser
    for (let c = 0; c < cols; c++) { const h = (0.2 + 0.8 * (noise(c, tick) * (1 - f) + noise(c, tick + 1) * f)) * level * rows;
      for (let r = 0; r < rows; r++) place(mesh, c * rows + r, (o) => { o.position.set((c - 8) * 0.72, -3.1 + r * 0.7, 0); o.rotation.set(1.15 + 0.3 * sin(c * 3 + r), 0, 0.5 * sin(c + r * 2)); o.scale.setScalar(max(min(1, max(0, h - r)) * 0.325, 1e-4)); }); }
    mesh.instanceMatrix.needsUpdate = true; } };
}
export function raspberry(env) {
  const n = 78, core = new THREE.Mesh(new THREE.SphereGeometry(0.84, 24, 18).scale(0.9, 1.05, 0.9), matter('', env, { a: '#a3002f', b: '#4a0016', c: null })), g = new THREE.Group();
  g.add(core, many(new THREE.SphereGeometry(0.2, 22, 16), matter('JUICE', env, { a: '#ff7aa2', b: '#f5004f', rough: 0.08 }), n, (o, i) => { const y = 1 - (i / (n - 1)) * 1.86, r = sqrt(max(0, 1 - y * y)), a = i * GOLD; o.position.set(cos(a) * r * 0.86, -y * 1.02, sin(a) * r * 0.86); o.scale.setScalar(0.92 + 0.14 * sin(i * 7)); }));
  return g;
}
