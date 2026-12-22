// Label artwork, painted with plain canvas calls so it can run in a worker.
import { FLAVORS, DISPLAY, BODY } from '../flavors.js';

const W = 3200, H = 2000;                     // drawing units; the real canvas is smaller
const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// Painted twice: once in colour, once as roughness (G) / metalness (B), so ink and bare metal behave differently.
const FINISH = {
  foil: 'rgb(0,72,150)',   // translucent ink, aluminium shines through
  ink: 'rgb(0,105,60)',    // opaque ink
  metal: 'rgb(0,60,255)',  // unprinted can
};

function layer(scale, draw) {
  const c = new OffscreenCanvas(W * scale, H * scale), g = c.getContext('2d');
  g.scale(scale, scale); draw(g); return c;
}

// The logotype: two rotated lines as tall as the can.
const logotype = (scale, color) => layer(scale, (g) => {
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.translate(W / 2, H * 0.475); g.rotate(-Math.PI / 2);
  for (const [word, y] of [['FIZZ', -24], ['CLUB', 449]]) {
    g.font = `100px ${DISPLAY}`;
    const m = g.measureText(word);
    g.save(); g.translate(0, y); g.scale(1560 / m.width, 425 / m.actualBoundingBoxAscent); g.fillText(word, 0, 0); g.restore();
  }
});

const segment = (g, r, a0, a1) => {      // one rounded citrus segment
  const mid = (a0 + a1) / 2, p = (rr, a) => [Math.cos(a) * rr, Math.sin(a) * rr], pad = 0.045;
  g.beginPath(); g.moveTo(...p(r * 0.12, mid));
  g.lineTo(...p(r * 0.86, a0 + pad)); g.quadraticCurveTo(...p(r * 0.99, a0 + pad), ...p(r, a0 + pad * 3));
  g.arc(0, 0, r, a0 + pad * 3, a1 - pad * 3);
  g.quadraticCurveTo(...p(r * 0.99, a1 - pad), ...p(r * 0.86, a1 - pad)); g.closePath(); g.fill();
};
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

const ART = {
  citrus(g, c, F) {
    for (const [x, y, r, rot, rind, flesh] of [
      [W * 0.27, 420, 640, 0.2, F.accent, F.deep], [W * 0.73, 1560, 700, 0.5, F.accent, F.deep],
      [W * 0.78, 250, 330, 0.1, F.deep, F.accent], [W * 0.2, 1700, 360, 0.3, F.deep, F.accent]]) {
      g.save(); g.translate(x, y); g.rotate(rot);
      g.fillStyle = c(rind, 'foil'); disc(g, 0, 0, r); g.fillStyle = c(F.field, 'foil'); disc(g, 0, 0, r * 0.93);
      g.fillStyle = c(flesh, 'foil'); for (let i = 0; i < 10; i++) segment(g, r * 0.88, (i * Math.PI) / 5, ((i + 1) * Math.PI) / 5);
      g.restore();
    }
  },
  mango(g, c, F) {
    for (const [k, col] of [[1.0, F.accent], [0.84, F.deep], [0.66, F.accent], [0.5, F.field], [0.38, '#ffd84a'], [0.24, F.field]]) {
      g.fillStyle = c(col, 'foil'); g.beginPath(); g.moveTo(0, 0);           // slow syrup, seamless around the can
      for (let x = 0; x <= W; x += 10) { const a = (x / W) * Math.PI * 2;
        g.lineTo(x, H * (0.12 + k * 0.62) + 210 * k * Math.sin(a * 2 + k * 2.2) + 120 * Math.sin(a * 3 - k * 4) + 40 * Math.sin(a * 7 + k * 9)); }
      g.lineTo(W, 0); g.closePath(); g.fill();
    }
  },
  cherry(g, c, F) {                           // two dark planets and everything that orbits them
    for (const [x, y, r] of [[W * 0.26, 1330, 470], [W * 0.74, 640, 560]]) {
      g.lineWidth = 15;
      for (let i = 1; i < 7; i++) { g.strokeStyle = c(i % 2 ? F.accent : '#a01030', 'foil'); g.beginPath(); g.ellipse(x, y, r + i * 88, (r + i * 88) * 0.86, 0.35, 0, 7); g.stroke(); }
      g.fillStyle = c(F.deep, 'foil'); disc(g, x, y, r + 30); g.fillStyle = c(F.accent, 'foil'); disc(g, x, y, r);
      g.fillStyle = c('#b30a2b', 'foil'); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); disc(g, x + r * 0.28, y + r * 0.26, r * 0.98); g.restore();
      g.fillStyle = c('#ffb3bd', 'ink'); g.beginPath(); g.ellipse(x - r * 0.42, y - r * 0.45, r * 0.2, r * 0.11, -0.7, 0, 7); g.fill();
    }
  },
  lychee(g, c, F) {                           // petals settling on each other
    const r = rnd(5151), tones = ['#ffd3db', '#ff9fb1', '#ffe6e8', '#ff8ba0'];
    for (let i = 0; i < 34; i++) {
      const x = r() * W, y = r() * H, s = 210 + r() * 260, a = r() * 7, t = tones[i % 4];
      for (const dx of [-W, 0, W]) {
        g.save(); g.translate(x + dx, y); g.rotate(a); g.fillStyle = c(t, 'foil');
        g.beginPath(); g.moveTo(0, s); g.bezierCurveTo(-s * 1.05, s * 0.1, -s * 0.7, -s, 0, -s * 0.72); g.bezierCurveTo(s * 0.7, -s, s * 1.05, s * 0.1, 0, s); g.fill(); g.restore();
      }
    }
  },
  mint(g, c, F) {                             // ice struck once
    const tones = ['#00a86b', F.deep, '#19c98a', '#006b48', F.accent], r = rnd(808);
    for (const [cx, cy] of [[W * 0.24, 620], [W * 0.76, 1380]]) {
      const n = 17, A = Array.from({ length: n }, (_, i) => ((i + r() * 0.7) / n) * Math.PI * 2);
      A.forEach((a, i) => {
        const b = i + 1 < n ? A[i + 1] : A[0] + Math.PI * 2, r0 = 60 + r() * 130, r1 = 420 + r() * 420;
        g.fillStyle = c(tones[Math.floor(r() * 4.4)], 'foil'); g.beginPath();
        g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a + 0.05) * r1, cy + Math.sin(a + 0.05) * r1);
        g.lineTo(cx + Math.cos(b - 0.05) * r1 * 0.72, cy + Math.sin(b - 0.05) * r1 * 0.72); g.closePath(); g.fill();
      });
    }
  },
  berry(g, c, F) {
    const r = rnd(77);
    for (let y = 0; y < H; y += 40) {         // static: broken scan lines, dense at the middle
      let x = 0; const heat = Math.exp(-(((y - 1050) / 620) ** 2));
      while (x < W) {
        const len = 30 + r() * 420;
        if (r() < 0.25 + heat * 0.5) { g.fillStyle = c(r() < 0.3 + heat * 0.35 ? F.accent : F.deep, 'foil'); g.fillRect(x, y, len, 26); }
        x += len + 20;
      }
    }
    for (const [x, y, R] of [[W * 0.24, 560, 330], [W * 0.76, 1480, 380]]) for (let yy = -R; yy < R; yy += 40) {
      const hw = Math.sqrt(R * R - yy * yy); g.fillStyle = c(F.accent, 'foil'); g.fillRect(x - hw + (r() - 0.5) * 90, y + yy, hw * 2, 28);
    }
  },
};

// Each flavour moves its lettering its own way. t is the logotype canvas.
const TYPE = {
  citrus(g, t) {                              // snapped along diagonal cuts
    const cuts = [-400, 620, 1080, 1560, 2600], off = [0, 70, -46, 60];
    for (let i = 0; i < 4; i++) {
      g.save(); g.beginPath();
      g.moveTo(0, cuts[i] + 260); g.lineTo(W / 2, cuts[i] - 60); g.lineTo(W / 2, cuts[i] + 260); g.lineTo(W, cuts[i] - 60);
      g.lineTo(W, cuts[i + 1] - 72); g.lineTo(W / 2, cuts[i + 1] + 248); g.lineTo(W / 2, cuts[i + 1] - 72); g.lineTo(0, cuts[i + 1] + 248);
      g.clip(); g.drawImage(t, off[i], 0, W, H); g.restore();
    }
  },
  mango: (g, t) => rows(g, t, 4, (y) => [Math.sin(y / 210) * 62, 1]),
  cherry: (g, t) => rows(g, t, 4, (y) => [0, 1 + 0.3 * Math.exp(-(((y - 1000) / 420) ** 2)) - 0.12]),   // swells under its own gravity
  lychee(g, t) { for (const [a, d] of [[0.22, 64], [0.4, 32], [1, 0]]) { g.globalAlpha = a; g.drawImage(t, d, -d * 0.6, W, H); } g.globalAlpha = 1; },
  mint(g, t) {                                // cracked into facets that nearly line up
    const xs = [1000, 1330, 1600, 1890, 2250];
    for (let i = 0; i < 4; i++) for (const up of [0, 1]) {
      g.save(); g.beginPath();
      const [a, b] = [xs[i], xs[i + 1]], k = i % 2 ? 1 : -1;
      if (up) { g.moveTo(a, 0); g.lineTo(b - 6, 0); g.lineTo(b - 6, 1000 + k * 380); g.lineTo(a, 1000 - k * 380); }
      else { g.moveTo(a, 1012 - k * 380); g.lineTo(b - 6, 1012 + k * 380); g.lineTo(b - 6, H); g.lineTo(a, H); }
      g.clip(); g.drawImage(t, up ? k * 16 : -k * 14, (up ? 1 : -1) * (i * 9 - 14), W, H); g.restore();
    }
  },
  berry(g, t) { const r = rnd(4242); for (let y = 0; y < H; y += 100) strip(g, t, y, 93, r() < 0.32 ? (r() - 0.5) * 130 : 0, 1); },
};
const strip = (g, t, y, h, dx, sx) => { const k = t.width / W; g.drawImage(t, 0, y * k, t.width, h * k, W / 2 - (W / 2) * sx + dx, y, W * sx, h + 0.6); };
const rows = (g, t, step, f) => { for (let y = 0; y < H; y += step) strip(g, t, y, step, ...f(y)); };

function small(g, c, F, id) {
  g.fillStyle = c('#ffffff', 'metal'); g.fillRect(0, H - 150, W, 150);
  g.fillStyle = c(F.deep, 'ink'); g.fillRect(0, H - 158, W, 14);
  g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = `700 42px ${BODY}`;
  for (let i = 0; i < 4; i++) g.fillText(`${F.name}   ${F.taste}`, (i + 0.5) * (W / 4), H - 88);
  g.fillStyle = c(F.ink, 'ink'); g.font = `700 46px ${BODY}`;
  for (const x of [W / 2, 0, W]) g.fillText('Sparkling drink. Open cold. 330 ml', x, 92);
  back(g, c, F, id, -210); back(g, c, F, id, W - 210);   // drawn on both sides of the seam
}

function back(g, c, F, id, bx) {
  const by = 560, bw = 460;
  g.fillStyle = c(F.paper, 'ink'); g.beginPath(); g.roundRect(bx - 20, by, bw, 830, 26); g.fill();
  g.fillStyle = c(F.deep, 'ink'); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = `56px ${DISPLAY}`; g.fillText('House rules', bx + 14, by + 92, bw - 70);
  g.font = `600 33px ${BODY}`;
  ['Chill to 2 degrees. No lower,', 'it gets ideas. Pull the tab', 'like you mean it. Share with', 'one person, lie to the rest.', '', 'Sparkling water, real juice,', 'and an unreasonable', 'number of bubbles.']
    .forEach((l, i) => g.fillText(l, bx + 14, by + 160 + i * 43, bw - 60));
  const r = rnd(id.length * 991); let x = bx + 14;
  while (x < bx + 250) { const w = 3 + Math.floor(r() * 4) * 3; g.fillRect(x, by + 540, w, 110); x += w + 4 + Math.floor(r() * 3) * 3; }
  // The hidden thing: a door stamp with tonight's password
  g.save(); g.translate(bx + 300, by + 690); g.rotate(-0.2);
  g.strokeStyle = g.fillStyle = c(id === 'citrus' || id === 'mint' ? F.field : id === 'lychee' ? F.ink : F.accent, 'ink'); g.lineWidth = 9;
  g.beginPath(); g.ellipse(0, 0, 190, 92, 0, 0, 7); g.stroke();
  g.textAlign = 'center'; g.font = `600 30px ${BODY}`; g.fillText("Tonight's password", 0, -22);
  g.font = `44px ${DISPLAY}`; g.fillText('STAY COLD', 0, 36, 320); g.restore();
}

export function paintLabel(id, detail = 0.8) {
  const F = FLAVORS[id];
  const paint = (scale, c) => layer(scale, (g) => {
    g.fillStyle = c(F.field, 'foil'); g.fillRect(0, 0, W, H);
    ART[id](g, c, F); TYPE[id](g, logotype(scale, c(F.ink, 'ink'))); small(g, c, F, id);
  });
  return [paint(detail, (col) => col), paint(detail / 2, (_, kind) => FINISH[kind])];
}

// The lid: brushed rings, stamped words, and soft shade where the tab and rim sit.
export function paintLid() {
  const c = new OffscreenCanvas(1024, 1024), g = c.getContext('2d'), r = rnd(31);
  g.fillStyle = '#e9edf0'; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512);
  for (let i = 0; i < 520; i++) { g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(70,80,92,.07)'; g.lineWidth = 0.6 + r() * 1.6; g.beginPath(); g.arc(0, 0, r() * 500, r() * 7, r() * 7 + 2.5); g.stroke(); }
  let s = g.createRadialGradient(0, 0, 380, 0, 0, 512); s.addColorStop(0, 'rgba(40,48,60,0)'); s.addColorStop(1, 'rgba(40,48,60,.55)'); g.fillStyle = s; g.fillRect(-512, -512, 1024, 1024);
  g.save(); g.shadowColor = 'rgba(30,36,48,.62)'; g.shadowBlur = 32; g.shadowOffsetX = 3000; g.fillStyle = '#000'; g.beginPath(); g.roundRect(-3150, -330, 316, 480, 150); g.fill(); g.restore();   // only the shadow lands on the lid; Safari has no canvas blur
  g.fillStyle = 'rgba(60,70,84,.75)'; g.font = `700 34px ${BODY}`; g.textAlign = 'center';
  const arc = (text, a0, rad) => { for (let i = 0; i < text.length; i++) { g.save(); g.rotate(a0 + i * 0.077); g.fillText(text[i], 0, -rad); g.restore(); } };
  arc('Pull like you mean it', 0.75, 398); arc('Members only past here', -2.45, 398);
  return c;
}
