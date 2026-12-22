import * as THREE from 'three';

// Condensation baked to one texture: RGB = droplet normals, A = the order droplets appear in (0 = no droplet).
export function dropsTexture(w = 1536, h = 960) {
  const height = new Float32Array(w * h), rank = new Float32Array(w * h);
  let seed = 20261;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const placed = [];
  const cell = 64, grid = new Map(), key = (x, y) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
  const clear = (x, y, R) => {
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
      for (const p of grid.get(`${cx + i},${cy + j}`) || []) if (Math.hypot(p[0] - x, p[1] - y) < (p[2] + R) * 1.06) return false;
    return true;
  };
  const stamp = (x, y, R, k) => {
    const squash = R > 6 ? 1.08 + r() * 0.3 : 0.9 + r() * 0.2, a1 = r() * 7, a2 = r() * 7, B = Math.ceil(R * 1.6);
    for (let dy = -B; dy <= B; dy++) for (let dx = -B; dx <= B; dx++) {
      const a = Math.atan2(dy, dx), wob = 1 + 0.09 * Math.sin(a * 2 + a1) + 0.05 * Math.sin(a * 3 + a2);
      const d = Math.hypot(dx, dy / squash) / (R * wob);
      if (d >= 1) continue;
      const yy = y + dy; if (yy < 0 || yy >= h) continue;
      const i = yy * w + ((x + dx + w) % w);
      const z = Math.sqrt(1 - d * d) * R * 0.62;
      if (z > height[i]) { height[i] = z; rank[i] = k; }
    }
  };
  // Uneven on purpose: dense patches, bare patches, a few heavy beads.
  const patch = (x, y) => 0.5 + 0.5 * Math.sin((x / w) * 6.283 * 2 + Math.sin(y / 170) * 1.6) * Math.cos(y / 230 + (x / w) * 6.283);
  for (const [n, lo, hi] of [[70, 13, 21], [420, 6.5, 13], [1500, 3.2, 6.5], [4200, 1.5, 3]]) {
    for (let i = 0; i < n; i++) {
      const x = Math.floor(r() * w), y = Math.floor(r() * h), R = lo + (hi - lo) * r() ** 2;
      if (r() > 0.25 + 0.85 * patch(x, y) || !clear(x, y, R)) continue;
      const p = [x, y, R]; placed.push(p);
      const k = key(x, y); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p);
      stamp(x, y, R, 0.15 + 0.85 * Math.min(1, (R / 21) * 0.6 + r() * 0.45));
    }
  }
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, hx = height[y * w + ((x + 1) % w)] - height[y * w + ((x - 1 + w) % w)];
    const hy = height[Math.min(h - 1, y + 1) * w + x] - height[Math.max(0, y - 1) * w + x];
    let nx = -hx * 0.9, ny = -hy * 0.9, nz = 1; const l = Math.hypot(nx, ny, nz);
    out[i * 4] = (nx / l * 0.5 + 0.5) * 255; out[i * 4 + 1] = (ny / l * 0.5 + 0.5) * 255;
    out[i * 4 + 2] = (nz / l * 0.5 + 0.5) * 255; out[i * 4 + 3] = rank[i] * 255;
  }
  const t = new THREE.DataTexture(out, w, h);
  t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
