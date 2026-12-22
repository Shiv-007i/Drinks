import * as THREE from 'three';

const gloss = (env, o) => new THREE.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, envMap: env, envMapIntensity: 0.9, ...o });

function pulpTexture(base, light, dark) {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d'); g.translate(512, 512);
  g.fillStyle = base; g.fillRect(-512, -512, 1024, 1024);
  for (let i = 0; i < 2600; i++) {            // juice sacs, all pointing at the core
    const a = Math.random() * 7, r = 60 + Math.random() * 480, l = 24 + Math.random() * 60;
    g.save(); g.rotate(a); g.translate(r, 0);
    g.globalAlpha = 0.1 + Math.random() * 0.22; g.fillStyle = Math.random() < 0.55 ? light : dark;
    g.beginPath(); g.ellipse(0, 0, l, 4 + r / 60 + Math.random() * 6, 0, 0, 7); g.fill(); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(0.5, 0.5); t.offset.set(0.5, 0.5); return t;   // extrude UVs run -1..1
}

const N = 10;
function wedge() {
  const s = new THREE.Shape(), h = Math.PI / N, p = (r, a) => [Math.cos(a) * r, Math.sin(a) * r], e = 0.05;
  s.moveTo(...p(0.13, 0)); s.lineTo(...p(0.76, h - e)); s.quadraticCurveTo(...p(0.86, h - e), ...p(0.87, h - e * 3));
  s.absarc(0, 0, 0.87, h - e * 3, -h + e * 3, true); s.quadraticCurveTo(...p(0.86, -h + e), ...p(0.76, -h + e)); s.closePath();
  return s;
}

// A citrus slice whose segments can break away. burst: 0 = whole, 1 = scattered.
export function citrusSlice(env, { flesh, light, dark, rind, pith = '#ffe3c4' }) {
  const group = new THREE.Group(), segs = [];
  const mat = [gloss(env, { map: pulpTexture(flesh, light, dark), emissive: flesh, emissiveIntensity: 0.22, roughness: 0.2 }), gloss(env, { color: pith, emissive: flesh, emissiveIntensity: 0.12, roughness: 0.3 })];   // face, membrane
  const ex = { depth: 0.1, bevelSize: 0.022, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 14 };
  const base = wedge();
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, g = new THREE.ExtrudeGeometry(base, ex).rotateZ(a);
    const uv = g.attributes.uv, pos = g.attributes.position;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, pos.getX(k), pos.getY(k));
    const m = new THREE.Mesh(g, mat); m.userData.a = a; group.add(m); segs.push(m);
  }
  const ringShape = (ro, ri) => { const s = new THREE.Shape(); s.absarc(0, 0, ro, 0, 7); const h = new THREE.Path(); h.absarc(0, 0, ri, 0, 7, true); s.holes.push(h); return s; };
  const ring = new THREE.Group();
  const add = (g, m) => ring.add(new THREE.Mesh(g, m));
  add(new THREE.ExtrudeGeometry(ringShape(0.965, 0.9), { depth: 0.07, bevelSize: 0.012, bevelThickness: 0.015, curveSegments: 90 }), gloss(env, { color: pith, roughness: 0.6, clearcoat: 0.2 }));
  add(new THREE.ExtrudeGeometry(ringShape(1.0, 0.97), { depth: 0.09, bevelSize: 0.016, bevelThickness: 0.02, curveSegments: 90 }), gloss(env, { color: rind, roughness: 0.35 }));
  group.add(ring);
  return { group, ring, burst(v) {
    segs.forEach((m, i) => {
      const k = v * (0.55 + ((i * 7) % 5) * 0.14);
      m.position.set(Math.cos(m.userData.a) * k, Math.sin(m.userData.a) * k, v * (((i * 3) % 4) * 0.22));
      m.rotation.set(v * (i % 2 ? 0.5 : -0.4), v * (i % 3 ? -0.5 : 0.6), 0);
    });
    ring.scale.setScalar(1 + v * 0.45);
  } };
}

// Thick syrup that winds round the can. grow: 0..1
export function syrup(env) {
  const pts = [];
  for (let i = 0; i <= 90; i++) {
    const k = i / 90, a = k * Math.PI * 2 * 2.35 - 2.2, r = 1.55 + 0.32 * Math.sin(k * 9) + (1 - k) * 0.7;
    pts.push(new THREE.Vector3(Math.sin(a) * r, 4.6 - k * 7.4 + 0.16 * Math.sin(a * 2), Math.cos(a) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts), T = 420, R = 22;
  const g = new THREE.TubeGeometry(curve, T, 1, R);
  // Vary the thickness so it reads as liquid rather than hose
  const pos = g.attributes.position, nor = g.attributes.normal, c = new THREE.Vector3();
  const thick = (k) => 0.2 + 0.075 * Math.sin(k * 21) + 0.05 * Math.sin(k * 47 + 1);
  for (let i = 0; i <= T; i++) { curve.getPointAt(i / T, c); for (let j = 0; j <= R; j++) {
    const n = i * (R + 1) + j, t = thick(i / T); pos.setXYZ(n, c.x + nor.getX(n) * t, c.y + nor.getY(n) * t, c.z + nor.getZ(n) * t); } }
  const mat = gloss(env, { color: '#ff5200', emissive: '#d13a00', emissiveIntensity: 0.38, roughness: 0.1, envMapIntensity: 0.8 });
  const mesh = new THREE.Mesh(g, mat), head = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), mat), group = new THREE.Group();
  group.add(mesh, head);
  return { group, grow(v) {
    const i = Math.floor(v * T); g.setDrawRange(0, i * R * 6); group.visible = v > 0.004;
    curve.getPointAt(Math.min(1, i / T), head.position); head.scale.setScalar(thick(i / T) * (1.12 + 0.35 * v)); head.scale.y *= 1.12;
  } };
}

export function passionfruit(env) {
  const g = new THREE.Group(), add = (geo, m) => { const o = new THREE.Mesh(geo, m); g.add(o); return o; };
  add(new THREE.SphereGeometry(1, 64, 32, 0, 7, Math.PI / 2, Math.PI / 2), gloss(env, { color: '#4a0d36', roughness: 0.4 }));
  add(new THREE.TorusGeometry(0.93, 0.075, 20, 90).rotateX(Math.PI / 2), gloss(env, { color: '#ffd9d0', roughness: 0.6, clearcoat: 0.2 }));
  add(new THREE.SphereGeometry(0.9, 64, 24, 0, 7, 0, Math.PI / 2).scale(1, 0.16, 1), gloss(env, { color: '#ff8a00', emissive: '#e86a00', emissiveIntensity: 0.4, roughness: 0.1, envMapIntensity: 0.6 }));
  const seeds = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 20, 14).scale(0.72, 0.6, 1.15), gloss(env, { color: '#1c0a10', roughness: 0.15 }), 30);
  const sacs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 20, 14), gloss(env, { color: '#ff9a00', emissive: '#ff7a00', emissiveIntensity: 0.35, roughness: 0.06, transparent: true, opacity: 0.62, envMapIntensity: 0.7 }), 30);
  const o = new THREE.Object3D();
  for (let i = 0; i < 30; i++) {
    const r = 0.76 * Math.sqrt((i + 0.6) / 30), a = i * 2.39996;
    o.position.set(Math.cos(a) * r, 0.1 * (1 - r * r) + 0.05, Math.sin(a) * r); o.rotation.set(0, -a, 0); o.updateMatrix(); sacs.setMatrixAt(i, o.matrix);
    o.position.y += 0.06; o.updateMatrix(); seeds.setMatrixAt(i, o.matrix);
  }
  g.add(seeds, sacs); return g;
}

function blueberryGeo() {
  const g = new THREE.SphereGeometry(1, 40, 32), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {           // dent the pole and pull up a little five-point crown
    v.fromBufferAttribute(p, i); const r = Math.hypot(v.x, v.z), a = Math.atan2(v.z, v.x);
    if (v.y > 0) { const crown = 0.36 + 0.07 * Math.cos(a * 5);
      v.y += 0.2 * Math.exp(-(((r - crown) / 0.09) ** 2)) - 0.34 * Math.exp(-((r / 0.27) ** 4)); }
    p.setXYZ(i, v.x, v.y * 0.93, v.z);
  }
  g.computeVertexNormals(); return g;
}

// A wall of blueberries behaving like an equaliser.
export function berryWall(env, cols = 17, rows = 9) {
  const mesh = new THREE.InstancedMesh(blueberryGeo(), gloss(env, { color: '#ffffff', roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 }), cols * rows);
  const o = new THREE.Object3D(), blue = new THREE.Color('#2b2ea8'), pink = new THREE.Color('#ff1f74');
  for (let i = 0; i < cols * rows; i++) mesh.setColorAt(i, (i * 7919) % 11 === 0 ? pink : blue);
  mesh.frustumCulled = false;
  const noise = (c, t) => { const s = Math.sin(c * 127.1 + t * 311.7) * 43758.5; return s - Math.floor(s); };
  return { mesh, play(level, time) {
    const tick = Math.floor(time * 7), f = Math.min(1, (time * 7 - tick) * 2.2);   // hold, jump, hold
    for (let c = 0; c < cols; c++) {
      const h = (0.18 + 0.82 * (noise(c, tick) * (1 - f) + noise(c, tick + 1) * f)) * level * rows * (c > 10 ? 0 : 1);   // leave the right side clear for the words
      for (let r = 0; r < rows; r++) {
        const s = THREE.MathUtils.clamp(h - r, 0, 1) * 0.31;
        o.position.set((c - (cols - 1) / 2) * 0.72, -3.1 + r * 0.7, 0);
        o.rotation.set(1.15 + 0.3 * Math.sin(c * 3 + r), 0, 0.5 * Math.sin(c + r * 2)); o.scale.setScalar(Math.max(s, 1e-4));
        o.updateMatrix(); mesh.setMatrixAt(c * rows + r, o.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  } };
}

export function raspberry(env) {
  const n = 74, m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 22, 16), gloss(env, { color: '#ff1a63', emissive: '#a30036', emissiveIntensity: 0.35, roughness: 0.16 }), n);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 1.86, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996;
    o.position.set(Math.cos(a) * r * 0.86, -y * 1.02, Math.sin(a) * r * 0.86); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
  }
  return m;
}
