import * as THREE from 'three';
import { FLAVORS, IDS, DISPLAY } from '../flavors.js';

// Everything behind the cans, in one shader: room colour, giant lettering, melting, transitions and shadows.
export const SCENES = ['door', 'spin', 'door', ...IDS, 'parade', 'lineup'];
const MODE = { door: 0, citrus: 1, mango: 2, cherry: 3, lychee: 4, mint: 5, berry: 6, parade: 7, lineup: 8, spin: 9 };
const THEME = { door: ['#ff9dc4', '#b30a12'], parade: ['#ff9dc4', '#b30a12'], spin: ['#ff9dc4', '#b30a12'], lineup: ['#ffffff', '#ffffff'] };
for (const id of IDS) THEME[id] = [FLAVORS[id].room, FLAVORS[id].type];

// [word, width, cap height, top edge, side] as fractions of the window, so words can never collide.
export const WORDS = {
  door: [['CRACK', 0.52, 0.2, 0.13, 'l'], ['OPEN', 0.44, 0.2, 0.41, 'r'], ['THE COLD', 0.94, 0.24, 0.7, 'l']],
  citrus: [['CITRUS', 0.66, 0.24, 0.13, 'l'], ['RIOT', 0.5, 0.26, 0.56, 'r']],
  mango: [['MANGO', 0.7, 0.24, 0.13, 'l'], ['VOLT', 0.6, 0.23, 0.4, 'l']],
  cherry: [['CHERRY', 0.94, 0.25, 0.13, 'l'], ['BLACKOUT', 0.94, 0.22, 0.41, 'l']],
  lychee: [['LYCHEE', 0.64, 0.24, 0.13, 'r'], ['DRIFT', 0.56, 0.23, 0.4, 'r']],
  mint: [['MINT', 0.52, 0.26, 0.13, 'l'], ['CONDITION', 0.74, 0.2, 0.42, 'l']],
  berry: [['BERRY', 0.6, 0.24, 0.13, 'r'], ['STATIC', 0.64, 0.23, 0.4, 'r']],
  parade: [['THE WHOLE', 0.94, 0.27, 0.13, 'l'], ['CLUB', 0.94, 0.36, 0.45, 'l']],
};

function drawWords(canvas, scene, W, H, head) {
  const g = canvas.getContext('2d'), pad = Math.max(18, W * 0.03), tall = H > W;
  canvas.width = W; canvas.height = H; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  (WORDS[scene] || []).forEach(([word, fit, cap, top, side], i) => {
    if (tall) { const three = scene === 'door'; fit = 0.92; cap = three ? 0.082 : 0.1; top = head + i * (three ? 0.096 : 0.114); }   // stacked under the header
    g.font = `100px ${DISPLAY}`; const m = g.measureText(word), w = m.actualBoundingBoxRight + m.actualBoundingBoxLeft;
    const sx = (fit * W) / w, sy = (cap * H) / m.actualBoundingBoxAscent;
    const x = side === 'l' ? pad : side === 'r' ? W - pad - fit * W : (W - fit * W) / 2;
    g.save(); g.translate(x + m.actualBoundingBoxLeft * sx, (top + cap) * H); g.scale(sx, sy); g.fillText(word, 0, 0); g.restore();
  });
}

const frag = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tA, tB; uniform vec3 roomA, typeA, roomB, typeB, bands[6]; uniform int modeA, modeB;
uniform sampler2D tW; uniform vec2 split; uniform float p, t, turn, word, pop, heat, reveal, kick, asp; uniform vec4 sh[6]; uniform vec2 shR[6];
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.), f * f * (3. - 2. * f)); }
float n2(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float sat(float x){ return clamp(x, 0., 1.); }
// nearest cell: xy = offset to it, z = its random id, w = distance to the border
vec4 cells(vec2 q){ vec2 g = floor(q), f = fract(q), bo = vec2(0.); float b1 = 9., b2 = 9., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), c = g + o, r = o + .15 + .7 * vec2(h2(c), h2(c + 7.3)) - f; float d = dot(r, r);
    if (d < b1) { b2 = b1; b1 = d; bo = r; id = h2(c + 3.1); } else if (d < b2) b2 = d; }
  return vec4(bo, id, sqrt(b2) - sqrt(b1)); }

// Overlapping petals, each opening in its own time. x = depth inside the topmost petal, y = its shade, z = coverage
vec3 petals(vec2 q, float p){ vec2 g = floor(q), f = fract(q), best = vec2(-9., 0.); float cover = -9.;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 o = vec2(x, y), c = g + o; float a = h2(c + 3.1) * 6.283, s = p * 2.35 - h2(c + 8.7) * .8; if (s <= 0.) continue;
    vec2 r = f - o - .15 - .7 * vec2(h2(c), h2(c + 7.3)); r = mat2(cos(a), -sin(a), sin(a), cos(a)) * r; float w = 1. - .34 * smoothstep(-.6, .9, r.y / s) + .12 * exp(-pow(r.x / (s * .16), 2.)) * step(0., r.y);
    float k = s * w - length(r * vec2(1.15, .9)); cover = max(cover, k); if (k > 0. && (best.x < 0. || h2(c + 1.7) > best.y)) best = vec2(k, h2(c + 1.7)); else if (best.x < 0.) best.x = max(best.x, k); }
  return vec3(best, cover); }
// Letters run downwards while it is hot
float ink(sampler2D tx, vec2 q){
  float c = textureLod(tx, q, 0.).r; if (heat < .02) return c;
  float n = n1(q.x * 46.) * .6 + n1(q.x * 17. + 4.) * .4, len = heat * (asp < 1. ? .055 : .125) * pow(n, 2.6) * (.8 + .2 * sin(t * .6 + q.x * 30.));
  for (int i = 1; i <= 9; i++) c = max(c, textureLod(tx, q + vec2(0., len * float(i) / 9.), 0.).r);
  return c;
}
// Six rays, winding clockwise
vec3 rays(vec2 uv){ vec2 d = (uv - .5) * vec2(asp, 1.); float r = length(d), a = atan(d.x, d.y) / 6.28318 - turn - .16 * r, x = fract(a) * 12., f = fract(x), w = max(fwidth(r) / max(r, .02) * 2.5, .004); int i = int(mod(floor(x), 6.)), j = i == 5 ? 0 : i + 1;
  return mix(bands[i], bands[j], smoothstep(1. - w, 1., f)) * (.9 + .16 * smoothstep(.1, .9, r)); }
vec3 page(sampler2D tx, vec3 room, vec3 type, int mode, vec2 uv){
  vec3 result = room;
  if (mode == 8) { float i = asp > 1. ? floor(uv.x * 6.) : floor(uv.x * 3.) + (uv.y < .5 ? 3. : 0.); return bands[int(clamp(i, 0., 5.))]; }
  if (mode == 9) {                                            // each flavour's name punches forward as its skin arrives
    result = rays(uv); vec2 w = (uv - .5) / (.78 + .5 * pop) + .5; float k = word * smoothstep(0., .16, pop) * smoothstep(1., .84, pop);
    if (k > 0. && w.x > 0. && w.x < 1. && w.y > 0. && w.y < 1.) result = mix(result, vec3(1., .96, .9), textureLod(tW, w, 0.).r * k); return result; }
  vec2 q = uv; float c, side = 0.;
  if (mode == 0) {                                            // three rows arrive one after another
    float row = uv.y > split.x ? 0. : uv.y > split.y ? 1. : 2., k = 1. - pow(1. - sat(reveal * 1.9 - row * .4), 4.);
    float lo = row < .5 ? split.x : row < 1.5 ? split.y : 0., hi = row < .5 ? 1. : row < 1.5 ? split.x : split.y;
    q.y += (1. - k) * .3; if (q.y > hi || q.y < lo - .001) return result;
  } else if (mode == 1) {                                     // unwinds clockwise into place
    vec2 d = (uv - .5) * vec2(asp, 1.); float a = -kick * 1.5 * exp(-length(d) * 1.1), cs = cos(a), sn = sin(a); d = mat2(cs, sn, -sn, cs) * d; q = d / vec2(asp, 1.) + .5; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return result;
  } else if (mode == 2) {                                     // syrup sway
    q += vec2(sin(uv.y * 9. + t * .9) * .007, sin(uv.x * 7. - t * 1.1) * .014);
  } else if (mode == 3) {                                     // space bends round the can
    vec2 d = (uv - .5) * vec2(asp, 1.); float r = length(d); q -= normalize(d + 1e-5) / vec2(asp, 1.) * (asp < 1. ? .005 : .024) / (r + .16) * smoothstep(.02, .3, r) * (1. + .15 * sin(t));
  } else if (mode == 4) {                                     // weightless
    q += (vec2(n2(uv * 3. + t * .12), n2(uv * 3. + 9. - t * .1)) - .5) * .034;
  } else if (mode == 5) {                                     // cracked ice
    vec4 v = cells(uv * vec2(asp, 1.) * 4.2); q += (vec2(v.z, h1(v.z * 9.)) - .5) * .045 * kick; side = smoothstep(.03, .0, v.w) * kick * .5;
  } else if (mode == 6) {                                     // interference
    float i = floor(uv.y * 34.); q.x += sin(i * 1.7 + t * 1.3) * sin(i * .37 - t * .6) * (.006 + .05 * kick);
  }
  c = ink(tx, q); result = mix(room, type, c * (1. - side)); return result;
}
void main(){
  vec2 uv = vUv, s = vec2(asp, 1.), ua = uv; vec3 col; float fw = 1.5 * fwidth(uv.y);
  if (p <= .0001) col = page(tA, roomA, typeA, modeA, uv);
  else if (p >= .9999) col = page(tB, roomB, typeB, modeB, uv);
  else {
    float m = 0., hi = 0., lo = 0.; vec2 ub = uv;
    if (modeB == 2) {                                         // syrup pours down the glass
      float e = p * 1.4 - .12 + (pow(n1(uv.x * 11.), 2.2) * .62 + n1(uv.x * 29.) * .05) * sin(3.1416 * sat(p)), d = e - (1. - uv.y);
      m = smoothstep(0., fw, d); hi = smoothstep(.004, .012, d) * smoothstep(.032, .016, d) * .55; lo = smoothstep(-.05, 0., d) * .28 * (1. - m); ub.y += .03 * smoothstep(.09, 0., d);
    } else if (modeB == 3) {                                  // a black hole opens
      vec2 d = (uv - .5) * s; float r = length(d), a = atan(d.y, d.x), R = pow(p, 1.6) * 1.25 * (1. + .03 * sin(a * 5. + p * 9.) + .02 * sin(a * 9. - p * 14.)), k = R - r;
      m = smoothstep(0., fw, k); ua += d / max(r, .001) / s * .16 * exp(-max(-k, 0.) * 7.) * sin(3.1416 * p); hi = smoothstep(.02, .008, k) * m * .3; lo = exp(k * 9.) * .45 * (1. - m);
    } else if (modeB == 4) {                                  // petals settle until they cover the page
      vec3 k = petals(uv * s * 2.3 + vec2(0., p * .4), p);
      m = smoothstep(0., .008, k.z); hi = m * (smoothstep(.09, .0, k.x) * .6 + k.y * .3 * (1. - smoothstep(.75, 1., p))); lo = smoothstep(-.14, 0., k.z) * .3 * (1. - m);
    } else if (modeB == 5) {                                  // ice slams in, shard by shard
      vec4 v = cells(uv * s * 3.4); float on = p * 1.5 - v.z * .55 - abs(uv.x - .8) * .45; m = smoothstep(.0, .05, on);
      hi = m * (smoothstep(.2, .0, on) * .75 + smoothstep(.035, .0, v.w) * .5 * smoothstep(.5, .1, on));
    } else if (modeB == 6) {
      float i = floor(uv.y * 22.), q = sat(p * 1.6 - h1(i + 9.) * .6); q = q * q * (3. - 2. * q) * 1.02; float e = mod(i, 2.) < .5 ? uv.x : 1. - uv.x; m = smoothstep(q, q - .004, e) * step(.0001, q); hi = smoothstep(q - .06, q, e) * m * .5;
    } else if (modeB == 7) {                                  // every flavour ripples past, then pink
      float r = length((uv - .5) * s), k = p * (1.15 * asp + 1.3) - r; m = smoothstep(0., fw, k); lo = exp(min(k, 0.) * 9.) * .3 * (1. - m);
      if (k > 0. && k < .9) { float i = floor(k / .15), e = fract(k / .15); vec3 ringc = bands[int(clamp(5. - i, 0., 5.))]; vec3 A = m < .999 ? page(tA, roomA, typeA, modeA, ua) : vec3(0.); ringc *= .9 + .1 * smoothstep(0., .12, e); gl_FragColor = vec4(mix(A * (1. - lo), ringc, m), 1.); return; }
    } else if (modeB == 9 || modeB == 0) {                                  // the rays whirl open from behind the can
      vec2 d = (uv - .5) * s; float r = length(d), a = atan(d.x, d.y), k = p * (asp * .75 + .55) * (1. + .16 * sin(a * 3. - turn * 19. - r * 5.)) - r; m = smoothstep(0., fw, k); lo = exp(min(k, 0.) * 9.) * .35 * (1. - m);
    } else if (modeB == 1) {                                  // a clock hand sweeps clockwise
      vec2 d = (uv - .5) * s; float r = length(d), a = fract(atan(d.x, d.y) / 6.28318 + 1. - .1 * r), k = (p * 1.02 - a) * r * 6.28; m = p > .995 ? 1. : smoothstep(0., fw, k); hi = smoothstep(.05, .0, k) * m * .5 * step(p, .98); lo = exp(min(k, 0.) * 12.) * .3 * (1. - m);
    } else if (modeB == 8) {
      float i = asp > 1. ? floor(uv.x * 6.) : floor(uv.x * 3.), q = sat(p * 1.6 - i * .12 * (asp > 1. ? 1. : 1.6)); q = 1. - pow(1. - q, 3.); m = mod(i, 2.) < .5 ? step(uv.y, q) : step(1. - q, uv.y);
    } else m = step(.5, p);
    vec3 A = m < .999 ? page(tA, roomA, typeA, modeA, ua) : vec3(0.), B = m > .001 ? page(tB, roomB, typeB, modeB, ub) : vec3(0.);
    col = mix(A * (1. - lo), mix(B, vec3(1.), hi), m);
  }
  float dark = 0.;                                            // soft shadows give the cans weight
  for (int i = 0; i < 6; i++) { if (sh[i].z <= 0. || shR[i].y <= 0.) continue; vec2 d = (uv - sh[i].xy) * s; float cs = cos(shR[i].x), sn = sin(shR[i].x); d = mat2(cs, -sn, sn, cs) * d;
    vec2 b = abs(d) - sh[i].zw * .82; float k = length(max(b, 0.)) + min(max(b.x, b.y), 0.); dark = max(dark, shR[i].y * (1. - smoothstep(-.05, .17, k))); }
  col = mix(col, col * col * .62, dark * .5);
  col *= 1.035 - .07 * length((uv - vec2(.35, .7)) * vec2(1., .8));   // one lamp, high on the left
  gl_FragColor = vec4(col + (h2(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

export function createBackdrop() {
  const vec = (hex) => { const n = parseInt(hex.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
  const tex = SCENES.map(() => { const t = new THREE.CanvasTexture(document.createElement('canvas')); t.format = THREE.RedFormat; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; });
  const colours = SCENES.map((s) => THEME[s].map(vec));
  const u = {
    tA: { value: tex[0] }, tB: { value: tex[1] }, roomA: { value: null }, typeA: { value: null }, roomB: { value: null }, typeB: { value: null }, modeA: { value: 0 }, modeB: { value: 1 },
    p: { value: 0 }, t: { value: 0 }, turn: { value: 0 }, word: { value: 0 }, split: { value: new THREE.Vector2(0.64, 0.34) }, pop: { value: 0 }, tW: { value: tex[3] }, heat: { value: 1 }, reveal: { value: 1 }, kick: { value: 0 }, asp: { value: 1.7 },
    bands: { value: IDS.map((id) => vec(FLAVORS[id].room)) }, sh: { value: IDS.map(() => new THREE.Vector4()) }, shR: { value: IDS.map(() => new THREE.Vector2()) },
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: frag }));
  mesh.frustumCulled = false; mesh.renderOrder = -100;
  return {
    mesh, u, tex,
    layout(W, H, head) { if (H > W) u.split.value.set(1 - head - 0.089, 1 - head - 0.185); else u.split.value.set(0.64, 0.34); const k = Math.min(1, 1920 / Math.max(W, H)); u.asp.value = W / H; SCENES.forEach((s, i) => { const key = i in WORDS ? i : s; if (!WORDS[key]) return; drawWords(tex[i].image, key, Math.round(W * k), Math.round(H * k), head); tex[i].dispose(); tex[i].needsUpdate = true; }); },
    // page: 2.4 means scene 2 is 40% of the way to becoming scene 3
    show(page) {
      const a = Math.min(SCENES.length - 1, Math.floor(page + 1e-4)), b = Math.min(SCENES.length - 1, a + 1);
      u.p.value = Math.max(0, page - a); u.modeA.value = MODE[SCENES[a]]; u.modeB.value = MODE[SCENES[b]]; u.tA.value = tex[a]; u.tB.value = tex[b];
      [u.roomA.value, u.typeA.value] = colours[a]; [u.roomB.value, u.typeB.value] = colours[b];
    },
  };
}
