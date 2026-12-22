import * as THREE from 'three';
import { FLAVORS, DISPLAY, BODY } from '../flavors.js';

const W = 3200, H = 2000;
const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// Painted twice: once in colour, once as roughness (G) / metalness (B), so ink and bare metal behave differently.
const FINISH = {
  foil: 'rgb(0,72,150)',   // translucent ink, aluminium shines through
  ink: 'rgb(0,105,60)',    // opaque ink
  metal: 'rgb(0,60,255)',  // unprinted can
};

function layer(draw) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  draw(c.getContext('2d')); return c;
}

// The logotype: two rotated lines as tall as the can.
function logotype(color) {
  return layer((g) => {
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    { const cx = W * 0.5;
      g.save(); g.translate(cx, H * 0.475); g.rotate(-Math.PI / 2);
      for (const [word, y] of [['FIZZ', -24], ['CLUB', 449]]) {
        g.font = `100px ${DISPLAY}`;
        const m = g.measureText(word);
        const sx = 1560 / m.width, sy = 425 / m.actualBoundingBoxAscent;
        g.save(); g.translate(0, y); g.scale(sx, sy); g.fillText(word, 0, 0); g.restore();
      }
      g.restore();
    }
  });
}

const segment = (g, r, a0, a1) => {      // one rounded citrus segment
  const mid = (a0 + a1) / 2, k = 0.12 * r;
  const p = (rr, a) => [Math.cos(a) * rr, Math.sin(a) * rr];
  const pad = 0.045;
  g.beginPath(); g.moveTo(...p(k, mid));
  g.lineTo(...p(r * 0.86, a0 + pad)); g.quadraticCurveTo(...p(r * 0.99, a0 + pad), ...p(r, a0 + pad * 3));
  g.arc(0, 0, r, a0 + pad * 3, a1 - pad * 3);
  g.quadraticCurveTo(...p(r * 0.99, a1 - pad), ...p(r * 0.86, a1 - pad)); g.closePath(); g.fill();
};

const ART = {
  citrus(g, c, F) {
    g.fillStyle = c(F.field, 'foil'); g.fillRect(0, 0, W, H);
    for (const [x, y, r, rot, rind, flesh] of [
      [W * 0.27, 420, 640, 0.2, F.accent, F.deep], [W * 0.73, 1560, 700, 0.5, F.accent, F.deep],
      [W * 0.78, 250, 330, 0.1, F.deep, F.accent], [W * 0.2, 1700, 360, 0.3, F.deep, F.accent]]) {
      g.save(); g.translate(x, y); g.rotate(rot);
      g.fillStyle = c(rind, 'foil'); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
      g.fillStyle = c(F.field, 'foil'); g.beginPath(); g.arc(0, 0, r * 0.93, 0, 7); g.fill();
      g.fillStyle = c(flesh, 'foil');
      for (let i = 0; i < 10; i++) segment(g, r * 0.88, (i * Math.PI) / 5, ((i + 1) * Math.PI) / 5);
      g.restore();
    }
  },
  berry(g, c, F) {
    g.fillStyle = c(F.field, 'foil'); g.fillRect(0, 0, W, H);
    const r = rnd(77);
    for (let y = 0; y < H; y += 40) {        // static: broken scan lines, dense at the middle
      let x = 0; const heat = Math.exp(-(((y - 1050) / 620) ** 2));
      while (x < W) {
        const len = 30 + r() * 420, on = r() < 0.25 + heat * 0.5;
        if (on) { g.fillStyle = c(r() < 0.3 + heat * 0.35 ? F.accent : F.deep, 'foil'); g.fillRect(x, y, len, 26); }
        x += len + 20;
      }
    }
    for (const [x, y, R] of [[W * 0.24, 560, 330], [W * 0.76, 1480, 380]]) {
      for (let yy = -R; yy < R; yy += 40) {
        const hw = Math.sqrt(R * R - yy * yy), dx = (r() - 0.5) * 90;
        g.fillStyle = c(F.accent, 'foil'); g.fillRect(x - hw + dx, y + yy, hw * 2, 28);
      }
    }
  },
  mango(g, c, F) {
    g.fillStyle = c(F.field, 'foil'); g.fillRect(0, 0, W, H);
    const bands = [[1.0, F.accent], [0.84, F.deep], [0.66, F.accent], [0.5, F.field], [0.38, '#ffd84a'], [0.24, F.field]];
    for (const [k, col] of bands) {          // slow syrup, seamless around the can
      g.fillStyle = c(col, 'foil'); g.beginPath(); g.moveTo(0, 0);
      for (let x = 0; x <= W; x += 10) {
        const a = (x / W) * Math.PI * 2;
        g.lineTo(x, H * (0.12 + k * 0.62) + 210 * k * Math.sin(a * 2 + k * 2.2) + 120 * Math.sin(a * 3 - k * 4) + 40 * Math.sin(a * 7 + k * 9));
      }
      g.lineTo(W, 0); g.closePath(); g.fill();
    }
  },
};

// Each flavour moves its lettering its own way.
const TYPE = {
  citrus(g, t) {                              // snapped along diagonal cuts
    const cuts = [-400, 620, 1080, 1560, 2600], off = [0, 70, -46, 60];
    for (let i = 0; i < 4; i++) {
      g.save(); g.beginPath();
      g.moveTo(0, cuts[i] + 260); g.lineTo(W / 2, cuts[i] - 60); g.lineTo(W / 2, cuts[i] + 260); g.lineTo(W, cuts[i] - 60);
      g.lineTo(W, cuts[i + 1] - 72); g.lineTo(W / 2, cuts[i + 1] + 248); g.lineTo(W / 2, cuts[i + 1] - 72); g.lineTo(0, cuts[i + 1] + 248);
      g.clip(); g.drawImage(t, off[i], 0); g.restore();
    }
  },
  berry(g, t) {
    const r = rnd(4242), row = 100;
    for (let y = 0; y < H; y += row) {
      const j = r() < 0.32 ? (r() - 0.5) * 130 : 0;
      g.drawImage(t, 0, y, W, row - 7, j, y, W, row - 7);
    }
  },
  mango(g, t) {
    for (let y = 0; y < H; y += 2) g.drawImage(t, 0, y, W, 2, Math.sin(y / 210) * 62, y, W, 2.5);
  },
};

function small(g, c, F, id) {
  const cx = W * 0.5;
  // Foot band, all the way round
  g.fillStyle = c('#ffffff', 'metal'); g.fillRect(0, H - 150, W, 150);
  g.fillStyle = c(F.deep, 'ink'); g.fillRect(0, H - 158, W, 14);
  g.textBaseline = 'middle';
  for (let i = 0; i < 4; i++) {
    const x = (i + 0.5) * (W / 4);
    g.textAlign = 'center'; g.fillStyle = c(F.deep, 'ink');
    g.font = `700 42px ${BODY}`; g.fillText(`${F.name}   ${F.taste}`, x, H - 88);
  }
  // Shoulder text
  g.fillStyle = c(F.ink, 'ink'); g.font = `700 46px ${BODY}`;
  for (const x of [cx, 0, W]) g.fillText('Sparkling drink. Open cold. 330 ml', x, 92);
  back(g, c, F, id, -210); back(g, c, F, id, W - 210);   // drawn on both sides of the seam
}

function back(g, c, F, id, bx) {
  const by = 560, bw = 460;
  g.fillStyle = c(F.ink, 'ink'); g.beginPath(); g.roundRect(bx - 20, by, bw, 830, 26); g.fill();
  g.fillStyle = c(F.deep, 'ink'); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = `56px ${DISPLAY}`; g.fillText('House rules', bx + 14, by + 92, bw - 70);
  g.font = `600 33px ${BODY}`;
  ['Chill to 2 degrees. No lower,', 'it gets ideas. Pull the tab', 'like you mean it. Share with', 'one person, lie to the rest.', '', 'Sparkling water, real juice,', 'and an unreasonable', 'number of bubbles.']
    .forEach((l, i) => g.fillText(l, bx + 14, by + 160 + i * 43, bw - 60));
  const r = rnd(id.length * 991); let x = bx + 14;
  while (x < bx + 250) { const w = 3 + Math.floor(r() * 4) * 3; g.fillRect(x, by + 540, w, 110); x += w + 4 + Math.floor(r() * 3) * 3; }
  // The hidden thing: a door stamp with tonight's password
  g.save(); g.translate(bx + 300, by + 690); g.rotate(-0.2);
  g.strokeStyle = g.fillStyle = c(F.accent === '#ffc21f' ? F.field : F.accent, 'ink'); g.lineWidth = 9;
  g.beginPath(); g.ellipse(0, 0, 190, 92, 0, 0, 7); g.stroke();
  g.textAlign = 'center'; g.font = `600 30px ${BODY}`; g.fillText("Tonight's password", 0, -22);
  g.font = `44px ${DISPLAY}`; g.fillText('STAY COLD', 0, 36, 320); g.restore();
}

export function makeLabel(id, maxAniso = 8) {
  const F = FLAVORS[id];
  const paint = (c) => layer((g) => {
    ART[id](g, c, F);
    TYPE[id](g, logotype(c(F.ink, 'ink')));
    small(g, c, F, id);
  });
  const tex = (canvas, srgb) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping; t.anisotropy = maxAniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: tex(paint((col) => col), true), orm: tex(paint((_, kind) => FINISH[kind]), false) };
}
