import * as THREE from 'three';

// Bubbles drawn as lit rings on points: thousands cost almost nothing.
export function bubbles(count, place, sizes = [0.03, 0.12]) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(count * 3), rnd = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    pos.set(place(i, Math.random), i * 3);
    rnd[i * 2] = sizes[0] + (sizes[1] - sizes[0]) * Math.random() ** 3; rnd[i * 2 + 1] = Math.random();
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.BufferAttribute(rnd, 2));
  const u = { uTime: { value: 0 }, uRise: { value: 0 }, uSpan: { value: 1 }, uTop: { value: 0 }, uAlpha: { value: 1 }, uPx: { value: 1 }, uSpread: { value: 1 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 aR; uniform float uTime,uRise,uSpan,uTop,uPx,uSpread; varying float vA;
      void main(){ vec3 p = position; p.xz *= uSpread;
        float y = mod(p.y + (uTime * .35 + uRise) * (.4 + aR.y + aR.x * 3.), uSpan); p.y = uTop - uSpan + y;
        p.x += sin(uTime * 1.7 + aR.y * 40.) * aR.x * .8;
        vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v;
        gl_PointSize = min(aR.x * uPx / max(.05, -v.z), 260.);
        vA = smoothstep(0., .12, y / uSpan) * (1. - smoothstep(.88, 1., y / uSpan)) * smoothstep(.15, .6, -v.z); }`,
    fragmentShader: `uniform float uAlpha; varying float vA;
      void main(){ vec2 q = gl_PointCoord * 2. - 1.; float d = length(q); if (d > 1.) discard;
        float ring = smoothstep(.55, .93, d) * (1. - smoothstep(.93, 1., d));
        float spot = 1. - smoothstep(.0, .24, length(q - vec2(-.38, -.42)));
        float low = smoothstep(.5, .9, d) * smoothstep(.1, .9, q.y) * .5;
        float a = (ring * .75 + spot + low + .07) * uAlpha * vA; gl_FragColor = vec4(vec3(1.), min(a, 1.)); }`,
  });
  const points = new THREE.Points(g, m); points.frustumCulled = false;
  return { points, u };
}
