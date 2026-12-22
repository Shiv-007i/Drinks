import * as THREE from 'three';

// A photo studio in code: big soft lights with dark gaps between them. This is what the metal reflects.
let gen;
export function studioEnv(renderer, wall, { floor = wall, gap = 0.1, cool = 0 } = {}) {
  const s = new THREE.Scene();
  const w = new THREE.Color(wall), f = new THREE.Color(floor);
  const white = new THREE.Color().setRGB(1, 1 - cool * 0.03, 1).lerp(new THREE.Color('#d8f0ff'), cool);
  const box = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20),
    [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      color: (i === 3 ? f.clone().multiplyScalar(0.55) : w.clone().multiplyScalar(i === 4 ? 0.62 : 0.34)).addScalar(gap * 0.12),
    })));
  s.add(box);
  const light = (x, y, z, sx, sy, power, color = white) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sy),
      new THREE.MeshBasicMaterial({ color: color.clone().multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  const dark = new THREE.Color(0, 0, 0);
  light(-8, 1.5, 3.2, 3.4, 15, 9);        // key: tall softbox, camera left
  light(-6.2, 1, 7, 0.5, 14, 0, dark);    // flag beside it, gives the crisp edge
  light(8.5, 0.5, 1.2, 1.5, 16, 12);      // rim strip, right
  light(6.4, 0, 6.6, 0.45, 12, 3.2);      // thin kicker
  light(0, 9.4, 1, 12, 7, 5);             // overhead bank
  light(0, 9.2, 1, 12, 0.5, 0, dark);
  light(-2.5, 7, -7, 3, 5, 7); light(2.8, 8, -5.5, 1.4, 6, 9);   // what the lid sees from above
  light(3, 3, -9.5, 9, 3, 4, w.clone().lerp(white, 0.35)); // backdrop glow
  light(1.5, -9.3, 4, 10, 4, 0.9, f);     // bounce off the floor
  gen ??= new THREE.PMREMGenerator(renderer);
  const tex = gen.fromScene(s, 0.012, 0.1, 50).texture;
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  new THREE.CubeCamera(0.1, 50, rt).update(renderer, s);       // the same studio for the hand-written shaders
  s.traverse((o) => { o.geometry?.dispose(); });
  return { tex, cube: rt.texture };
}
