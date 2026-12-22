import * as THREE from 'three';

// One hand-written shader family for everything edible. Lit only by the studio cube map, so it is far cheaper
// than physical materials and can fake what they can't: light passing through juice, pulp, ice and petals.
const vert = `
varying vec3 vP, vNo, vN, vW; varying vec2 vUv; varying vec3 vC;
void main(){
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
    m = modelMatrix * instanceMatrix;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vC = instanceColor;
  #else
    vC = vec3(1.);
  #endif
  vP = position; vNo = normal; vUv = uv; vec4 w = m * vec4(position, 1.); vW = w.xyz; vN = mat3(m) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const frag = `
uniform samplerCube env; uniform vec3 a, b, c; uniform float rough, coat, bump, time;
varying vec3 vP, vNo, vN, vW; varying vec2 vUv; varying vec3 vC;
float h3(vec3 q){ return fract(sin(dot(q, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 q){ vec3 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 look(vec3 d, float l){ return textureLod(env, d, l).rgb; }
vec3 lift(vec3 N, float h){ vec3 dx = dFdx(vW), dy = dFdy(vW), r1 = cross(dy, N), r2 = cross(N, dx); float det = dot(dx, r1);
  return normalize(abs(det) * N - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); }
void main(){
  vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 col;
#ifdef PULP
  // a, b = flesh light and deep, c = pith. Juice sacs are stretched cells pointing at the core.
  float r = length(vP.xy), an = atan(vP.y, vP.x), face = smoothstep(.5, .9, abs(vNo.z)), W = 3.14159 / 10.;
  vec2 q = vec2(an * 19., r * 6.5 + h3(vec3(floor(an * 19.), 1., 2.)) * .8), g = floor(q), f = fract(q); float d1 = 9., d2 = 9., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y); vec3 k = vec3(g + o, 5.); vec2 e = o + .5 + (vec2(h3(k), h3(k + 3.)) - .5) * .75 - f; e.y *= .62; float d = dot(e, e); if (d < d1) { d2 = d1; d1 = d; id = h3(k + 9.); } else if (d < d2) d2 = d; }
  float edge = sqrt(d2) - sqrt(d1), wall = (W - abs(mod(an + W, 2. * W) - W)) * r, skin = max(smoothstep(.052, .022, wall), smoothstep(.835, .875, r));
  N = lift(N, face * (1. - skin) * (smoothstep(0., .3, edge) * .012 - d1 * .006));
  float NV = max(dot(N, V), 0.); vec3 flesh = mix(b, a, .25 + .55 * id + .35 * smoothstep(.3, .85, r)); flesh *= .72 + .4 * smoothstep(0., .22, edge);
  flesh = mix(flesh, c, max(skin * .85, 1. - face)); vec3 lit = look(N, 5.5) * .42 + .5;
  col = flesh * lit + flesh * flesh * .28 * (1. - NV) + look(reflect(-V, N), 1.2) * (.035 + .5 * pow(1. - NV, 5.)) * mix(1., .4, skin);
#elif defined(JUICE)
  // a = thin colour, b = deep colour. Clear liquid or ice: look through it, tint by depth.
  if (bump > 0.) N = normalize(N + bump * (vec3(n3(vP * 3.1), n3(vP * 3.1 + 5.), n3(vP * 3.1 + 11.)) - .5) + bump * .5 * (vec3(n3(vP * 9.), n3(vP * 9. + 5.), n3(vP * 9. + 11.)) - .5));
  float NV = max(dot(N, V), 0.), F = .03 + .97 * pow(1. - NV, 5.); vec3 T = refract(-V, N, .74), inside = look(T, 1.5 + rough * 3.) * .55 + look(-N, 4.5) * .3 + (bump > 0. ? .22 : .52);
  vec3 tint = mix(a, b, smoothstep(.15, 1., NV) * coat); col = tint * inside + a * a * pow(1. - NV, 2.) * .55; col = mix(col, look(reflect(-V, N), rough * 4.), F * .85 + .03);
  if (bump > 0.) { float crack = smoothstep(.5, .485, abs(n3(vP * 4.3 + 3.) - .5) + .47); col += crack * .16; }
#elif defined(SHEET)
  // a = body, b = base or veins, c = lit from behind. Leaves (bump = 1) and petals (bump = 0).
  float x = (vUv.x - .5) * 2., v = vUv.y, NV = max(dot(N, V), 0.); vec3 base = mix(b, a, smoothstep(0., .45 - .3 * bump, v));
  if (bump > .5) { float vein = smoothstep(.05, .0, abs(x) * .6) + .6 * smoothstep(.13, .02, abs(fract((v - abs(x) * .34) * 7.) - .5)); base = mix(base, c, vein * .4); N = lift(N, -vein * .02); }
  else base *= .93 + .07 * sin(x * 26.);
  col = base * (look(N, 5.5) * .4 + .42) + c * max(0., look(-N, 5.5).g) * .13 + look(reflect(-V, N), 2.5) * (.03 + .35 * pow(1. - NV, 4.)) * coat;
#elif defined(PEARL)
  // Peeled lychee: milky, lit from inside, wet on top. a = flesh, b = the pink deep within.
  N = normalize(N + .05 * (vec3(n3(vP * 4.), n3(vP * 4. + 5.), n3(vP * 4. + 9.)) - .5)); float NV = max(dot(N, V), 0.);
  float vein = smoothstep(.12, .0, abs(n3(vP * vec3(5., 1.4, 5.)) - .5)); vec3 base = mix(a, b, .5 * pow(1. - NV, 1.6) + .12 * vein + .12 * smoothstep(.2, -.9, N.y));
  col = base * (look(N, 5.5) * .3 + .68) + look(reflect(-V, N), 1.4) * (.05 + .5 * pow(1. - NV, 5.));
#else
  // Skins. a = colour, b = shade, c = bloom, the dusty wax on a berry.
  float NV = max(dot(N, V), 0.); if (bump > 0.) N = lift(N, bump * n3(vP * 26.) * .01);
  float dust = .35 + .65 * smoothstep(.2, .9, n3(vP * 1.7 + 3.) * .75 + n3(vP * 6.) * .25); vec3 base = mix(b, a * vC, .35 + .65 * smoothstep(-.9, .7, N.y + NV * .6));
  col = base * (look(N, 5.5) * .62 + .3); col = mix(col, c * (look(N, 6.).g * .35 + .35), dust * rough * (.35 + .4 * (1. - NV)));
  col += look(reflect(-V, N), .6 + rough * 4.) * (.04 + .7 * pow(1. - NV, 5.)) * coat;
#endif
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const black = new THREE.Color(0);
export function matter(kind, env, { a = '#ffffff', b = a, c = '#ffffff', rough = 0.2, coat = 1, bump = 0, side = THREE.FrontSide } = {}) {
  const col = (v) => (v ? new THREE.Color(v) : black);
  return new THREE.ShaderMaterial({ defines: kind ? { [kind]: 1 } : {}, vertexShader: vert, fragmentShader: frag, side,
    uniforms: { env: { value: env }, a: { value: col(a) }, b: { value: col(b) }, c: { value: col(c) }, rough: { value: rough }, coat: { value: coat }, bump: { value: bump }, time: { value: 0 } } });
}
