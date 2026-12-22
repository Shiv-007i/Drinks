import * as THREE from 'three';

const V = (r, y) => new THREE.Vector2(r, y);
const SEG = 128;
export const LID_Y = 1.93, MOUTH_Z = 0.34;

const smooth = (pts, n) => new THREE.SplineCurve(pts.map((p) => V(...p))).getPoints(n);

function lathe(pts, uvByLength) {
  const g = new THREE.LatheGeometry(pts, SEG, Math.PI, Math.PI * 2); // seam at the back, u=0.5 faces the camera
  if (uvByLength) {
    const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const uv = g.attributes.uv; const total = len.at(-1);
    for (let i = 0; i <= SEG; i++) for (let j = 0; j < pts.length; j++) uv.setY(i * pts.length + j, len[j] / total);
  }
  return g;
}

let geo;
function geometry() {
  if (geo) return geo;
  const body = [
    ...smooth([[0.885, -1.885], [0.95, -1.81], [0.99, -1.72], [1, -1.62]], 14),
    ...Array.from({ length: 12 }, (_, i) => V(1, -1.55 + i * 0.262)),
    ...smooth([[1, 1.38], [0.985, 1.5], [0.93, 1.64], [0.868, 1.76], [0.836, 1.85]], 26),
  ];
  const base = smooth([[0.001, -1.72], [0.35, -1.75], [0.62, -1.86], [0.7, -1.98], [0.745, -2.03], [0.79, -2.0], [0.84, -1.93], [0.885, -1.885]], 60);
  const neck = [
    ...smooth([[0.836, 1.85], [0.826, 1.885], [0.832, 1.915], [0.862, 1.935]], 10),
    ...smooth([[0.878, 1.95], [0.886, 1.985], [0.876, 2.03], [0.845, 2.048], [0.812, 2.034], [0.798, 1.99]], 20),
    ...smooth([[0.79, 1.93], [0.779, 1.86], [0.76, 1.832], [0.738, 1.85], [0.722, 1.91], [0.7, 1.945], [0.672, 1.95]], 26),
  ];
  const mouth = (k = 1) => { const p = new THREE.Path(); p.absellipse(0, -MOUTH_Z, 0.3 * k, 0.25 * k, 0, Math.PI * 2, true); return p; };
  const flat = (g) => g.rotateX(-Math.PI / 2);
  const panelShape = new THREE.Shape(); panelShape.absarc(0, 0, 0.675, 0, Math.PI * 2); panelShape.holes.push(mouth());
  const panel = flat(new THREE.ExtrudeGeometry(panelShape, { depth: 0.012, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 72 }));
  const flapShape = new THREE.Shape(mouth(0.955).getPoints(60));
  const flap = flat(new THREE.ExtrudeGeometry(flapShape, { depth: 0.006, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 })).translate(0, 0, -0.1);
  // Pull tab, pivot (the rivet) at the origin
  const t = new THREE.Shape();
  t.moveTo(-0.17, -0.02); t.bezierCurveTo(-0.17, -0.19, 0.17, -0.19, 0.17, -0.02);
  t.lineTo(0.2, 0.36); t.bezierCurveTo(0.2, 0.62, -0.2, 0.62, -0.2, 0.36); t.closePath();
  const ring = new THREE.Path(); ring.moveTo(-0.125, 0.2); ring.lineTo(-0.128, 0.36); ring.bezierCurveTo(-0.128, 0.52, 0.128, 0.52, 0.128, 0.36);
  ring.lineTo(0.125, 0.2); ring.bezierCurveTo(0.1, 0.13, -0.1, 0.13, -0.125, 0.2); t.holes.push(ring);
  const tab = flat(new THREE.ExtrudeGeometry(t, { depth: 0.018, bevelSize: 0.018, bevelThickness: 0.017, bevelSegments: 5, curveSegments: 28 }));
  const rivet = new THREE.SphereGeometry(0.062, 32, 12, 0, 7, 0, Math.PI / 2).scale(1, 0.55, 1);
  const bead = new THREE.TorusGeometry(0.612, 0.013, 12, 120).rotateX(Math.PI / 2).scale(1, 0.7, 1);
  geo = { body: lathe(body, true), base: lathe(base), neck: lathe(neck), panel, flap, tab, rivet, bead };
  return geo;
}

// Printed skin with condensation: droplets bend the artwork, frost fogs it.
function skin({ map, orm }, env, drops) {
  const uniforms = { uCold: { value: 0 }, uFrost: { value: 0 }, uClip: { value: V(-1, 3) } };
  const m = new THREE.MeshPhysicalMaterial({
    map, metalnessMap: orm, roughnessMap: orm, metalness: 1, roughness: 1, normalMap: drops, normalScale: V(1.15, 1.15),
    clearcoat: 0.55, clearcoatRoughness: 0.12, envMap: env, envMapIntensity: 1,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec2 uClip; uniform float uCold, uFrost; float dropM, frostM;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }`)
      .replace('#include <map_fragment>', `
        float cv = vMapUv.y + .035 * sin(vMapUv.x * 12.566) + .018 * sin(vMapUv.x * 31.416); if (cv < uClip.x || cv > uClip.y) discard;   // a wet edge repaints the can
        vec4 dropT = texture2D(normalMap, vNormalMapUv);
        dropM = smoothstep(0.04, 0.12, dropT.a) * smoothstep(1.02 - uCold, 1.1 - uCold, 1.02 - dropT.a * 0.98 + 0.1);
        vec2 bend = (dropT.xy - 0.5) * dropM;
        vec4 ink = texture2D(map, vMapUv - bend * 0.055);
        float n = vn(vMapUv * vec2(26., 16.)) * .55 + vn(vMapUv * vec2(140., 88.)) * .3 + vn(vMapUv * vec2(420., 260.)) * .15;
        float edge = 1. - vMapUv.y * .62;
        frostM = smoothstep(1. - uFrost * 1.25, 1.35 - uFrost * 1.25, n * .34 + edge * .72) * (1. - dropM);
        ink.rgb *= 1. - dropM * smoothstep(.0, .5, bend.y) * .55;
        ink.rgb = mix(ink.rgb, vec3(.86, .95, 1.), frostM * (.5 + .35 * n));
        ink.rgb = mix(ink.rgb, vec3(1.), .85 * smoothstep(.045, .0, min(abs(cv - uClip.x), abs(cv - uClip.y))));
        diffuseColor *= ink;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(mix(roughnessFactor, .8, frostM), .06, dropM);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor * (1. - frostM * .75), metalnessFactor * .7, dropM);`)
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * dropM;'))
      .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>
        clearcoatNormal = normalize(mix(clearcoatNormal, normal, dropM));`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        material.clearcoat *= 1. - frostM * .95;`);
  };
  return { material: m, uniforms };
}

export function buildCan(label, env, metalEnv, drops, lid) {
  const g = geometry(), group = new THREE.Group();
  const metal = new THREE.MeshPhysicalMaterial({ color: '#dfe4e8', metalness: 1, roughness: 0.2, envMap: metalEnv });
  const lidMetal = new THREE.MeshPhysicalMaterial({ map: lid, color: '#d5dade', metalness: 1, roughness: 0.3, anisotropy: 0.75, envMap: metalEnv });
  const tabMetal = new THREE.MeshPhysicalMaterial({ color: '#e4e8ea', metalness: 1, roughness: 0.16, envMap: metalEnv });
  const { material, uniforms } = skin(label, env, drops);
  const add = (geom, mat, parent = group) => { const m = new THREE.Mesh(geom, mat); parent.add(m); return m; };
  const body = add(g.body, material), base = add(g.base, metal); add(g.neck, metal);
  const panel = add(g.panel, lidMetal); panel.position.y = LID_Y; add(g.bead, lidMetal).position.y = LID_Y + 0.018;
  const flap = new THREE.Group(); flap.position.set(0, LID_Y + 0.004, 0.1); add(g.flap, lidMetal, flap); group.add(flap);
  const tab = new THREE.Group(); tab.position.set(0, LID_Y + 0.05, 0.02); add(g.tab, tabMetal, tab); group.add(tab);
  add(g.rivet, tabMetal).position.set(0, LID_Y + 0.078, 0.02);
  return { group, body, base, tab, flap, uniforms };
}
