/* eslint-disable -- vendored as-is from the UI library */
// Zine, from the UI library. Dependency-free.

/**
 * Zine — a living collage of printed scraps, for web backgrounds.
 * Dependency-free, Canvas 2D. See README.md for options and framework examples.
 */
// [paper, ink, first colour, second colour]
const ZINE_PALETTES = {
  poster: ['#cfcfcd', '#191919', '#2a50f2', '#f0606a'],
  citrus: ['#f3ecd2', '#1c2a1f', '#f0592a', '#2f9a62'],
  bubble: ['#f7d9e4', '#2a1238', '#7a3cf0', '#ff5a3c'],
  night:  ['#131218', '#f2efe6', '#6f63ff', '#ff6b4a'],
};

const ZINE_TAU = Math.PI * 2;
const zineMix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const zineDot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, ZINE_TAU); g.fill(); };
const zineLine = (g, pts, close) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); };
const zineBall = (g, x, y, r, light, dark, k = 0.15) => {
  const f = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * k, x, y, r);
  f.addColorStop(0, light); f.addColorStop(1, dark); g.fillStyle = f; zineDot(g, x, y, r);
};
const zineText = (g, o, text, x, y, size, wide) => {
  g.font = `900 100px ${o.font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const fit = Math.min(size / 100, wide ? wide / Math.max(1, g.measureText(text).width) : 9);
  g.save(); g.translate(x, y); g.scale(fit, fit); g.fillText(text, 0, 6); g.restore();
};
const zineFlower = (g, x, y, r, turn, n = 6) => {
  for (let i = 0; i < n; i++) {
    const a = turn + i / n * ZINE_TAU;
    g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, r * 0.42, r * 0.2, a, 0, ZINE_TAU); g.fill();
  }
};
// Corners and edges of a box, turned in space and flattened.
const zineBox = (g, turn, tilt, x, y, w, h, d) => {
  const p = [];
  for (let i = 0; i < 8; i++) {
    const X = (i & 1 ? 1 : -1) * w, Y = (i & 2 ? 1 : -1) * h, Z = (i & 4 ? 1 : -1) * d;
    const a = X * Math.cos(turn) - Z * Math.sin(turn), b = X * Math.sin(turn) + Z * Math.cos(turn);
    p.push([x + a, y + Y * Math.cos(tilt) - b * Math.sin(tilt)]);
  }
  g.beginPath();
  for (let i = 0; i < 8; i++) for (const bit of [1, 2, 4]) if (!(i & bit)) { g.moveTo(...p[i]); g.lineTo(...p[i | bit]); }
  g.stroke();
};

// Every scrap is drawn in a box from -1 to 1. o holds the time, the inks and a word:
// t, ink, paper, a, b, word, font, lw (one thin line), r(n) (a fixed random number per slot).
const ZINE_DRAW = {
  // a soft pebble with bands of colour rolling through it
  pebble(g, o) {
    zineLine(g, Array.from({ length: 60 }, (_, i) => {
      const a = i / 60 * ZINE_TAU, r = 0.86 + 0.06 * Math.sin(a * 3 + o.t * 0.9) + 0.05 * Math.sin(a * 5 - o.t * 0.7);
      return [Math.cos(a) * r, Math.sin(a) * r];
    }), true);
    const f = g.createRadialGradient(-0.3 + 0.2 * Math.sin(o.t * 0.5), -0.5, 0, -0.1, -0.2, 1.7), s = o.t * 0.12 % 0.5;
    for (let i = 0; i <= 10; i++) f.addColorStop(i / 10, zineMix(o.a, o.b, 0.5 - 0.5 * Math.cos((i / 10 - s) * ZINE_TAU * 2)));
    g.fillStyle = f; g.fill();
  },
  // a double string of metal beads
  beads(g, o) {
    for (let i = 0; i < 11; i++) {
      const k = i / 10, side = i % 2 ? 0.2 : -0.2, w = Math.sin(o.t * 1.1 + k * 5) * 0.16;
      zineBall(g, -0.6 + k * 1.2 + side + w, -0.85 + k * 1.7 - side * 0.5, 0.21, zineMix(o.ink, o.paper, 0.85), zineMix(o.ink, o.paper, 0.12), 0.05);
    }
  },
  // a wandering outline that never settles
  doodle(g, o) {
    g.strokeStyle = o.b; g.lineWidth = o.lw * 1.3;
    for (const s of [1, 0.72]) {
      zineLine(g, Array.from({ length: 140 }, (_, i) => {
        const a = i / 140 * ZINE_TAU, r = s * (0.74 + 0.15 * Math.sin(a * 9 + o.t) + 0.1 * Math.sin(a * 5 - o.t * 1.3 + o.r(1) * 6));
        return [Math.cos(a) * r, Math.sin(a) * r];
      }), true); g.stroke();
    }
  },
  // two wire cubes caught in each other
  cubes(g, o) {
    g.strokeStyle = o.a; g.lineWidth = o.lw * 2.6; g.lineJoin = 'round';
    zineBox(g, o.t * 0.5, 0.5, -0.24, -0.24, 0.36, 0.36, 0.36); zineBox(g, -o.t * 0.5 + 0.6, 0.5, 0.26, 0.28, 0.36, 0.36, 0.36);
    for (let i = 0; i < 3; i++) { const a = -0.9 + i * 0.35; g.beginPath(); g.moveTo(Math.cos(a) * 0.86, Math.sin(a) * 0.86); g.lineTo(Math.cos(a) * 1.02, Math.sin(a) * 1.02); g.stroke(); }
  },
  // a long dashed crate
  crate(g, o) {
    g.strokeStyle = o.ink; g.lineWidth = o.lw * 1.4; g.setLineDash([0.09, 0.05]); g.lineDashOffset = -o.t * 0.12;
    zineBox(g, o.t * 0.35, 0.55, 0, 0, 0.8, 0.32, 0.32); zineBox(g, o.t * 0.35, 0.55, 0, 0, 0.27, 0.32, 0.32); g.setLineDash([]);
  },
  // a round sticker with stacked words
  stamp(g, o) {
    g.rotate(Math.sin(o.t * 0.6) * 0.14); g.fillStyle = o.a; zineDot(g, 0, 0, 0.95); g.fillStyle = o.b;
    [-0.46, 0, 0.46].forEach((y, i) => zineText(g, o, o.words[(o.n + i) % o.words.length], 0, y, 0.44, i === 1 ? 1.55 : 1.15));
  },
  // pixel stairs marching sideways
  stairs(g, o) {
    g.fillStyle = o.b; g.beginPath(); g.rect(-0.95, -0.95, 1.9, 1.9); g.clip();
    const s = 0.19, m = Math.floor(o.t * 3);
    for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) if (((x + y + m) % 6 + 6) % 6 < 3 && y % 5 !== 4) g.fillRect(-0.95 + x * s, -0.95 + y * s, s * 1.02, s * 1.02);
  },
  // two sets of lines beating against each other
  moire(g, o) {
    g.fillStyle = o.b; const n = 26, m = 34;
    for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) {
      const u = x / n * 2 - 1, v = y / m * 2 - 1, wave = Math.sin(Math.hypot(u * 1.5 + 0.4, v + 0.2 * Math.sin(o.t * 0.4)) * 13 - o.t * 1.6) + Math.sin(v * 9 + u * 3 + o.t);
      const w = 1 / n * (0.5 + 0.42 * wave); if (w > 0.004) g.fillRect(u * 0.8, v * 0.98, w * 1.6, 1.7 / m);
    }
  },
  // a word running rings around a face that blinks
  orbit(g, o) {
    const text = (o.word + ' ').repeat(Math.max(2, Math.round(20 / (o.word.length + 1)))), n = text.length;
    g.fillStyle = g.strokeStyle = o.ink;
    for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * ZINE_TAU + o.t * 0.4); zineText(g, o, text[i], 0, -0.84, 0.27); g.restore(); }
    g.lineWidth = o.lw * 1.8; g.beginPath(); g.arc(0, 0, 0.6, 0, ZINE_TAU); g.stroke();
    const shut = o.t % 3.4 < 0.18 ? 0.02 : 0.1, look = Math.sin(o.t * 0.8) * 0.05;
    for (const s of [-1, 1]) {
      g.beginPath(); g.ellipse(s * 0.24, -0.1, 0.14, shut, 0, 0, ZINE_TAU); g.stroke(); if (shut > 0.05) zineDot(g, s * 0.24 + look, -0.1, 0.055);
      g.beginPath(); g.moveTo(s * 0.4, -0.27); g.quadraticCurveTo(s * 0.22, -0.36, s * 0.09, -0.27); g.stroke();
    }
    g.beginPath(); g.moveTo(0.02, -0.12); g.lineTo(-0.07, 0.14); g.lineTo(0.05, 0.15); g.moveTo(-0.16, 0.32); g.quadraticCurveTo(0, 0.4, 0.17, 0.3); g.stroke();
  },
  // little flowers walking in single file
  trail(g, o) {
    g.fillStyle = o.b;
    for (let i = 0; i < 12; i++) {
      const k = (i / 12 + o.t * 0.04) % 1, x = Math.sin(k * 6.5 + o.r(2) * 6) * 0.62;
      zineFlower(g, x, k * 2 - 1, 0.15 * Math.min(1, Math.sin(k * Math.PI) * 3), o.t * (i % 2 ? 1 : -1));
    }
  },
  // pixels that move like a flock
  swarm(g, o) {
    g.fillStyle = o.a;
    for (let i = 0; i < 70; i++) {
      const p = o.t * 0.5 + i * 0.045, h = o.r(i + 10), q = o.r(i + 90), wide = 0.32 * (0.4 + h);
      const x = Math.sin(p * 1.3) * 0.62 + Math.cos(h * 40 + o.t) * wide, y = Math.sin(p * 0.9 + 1) * 0.62 + Math.sin(q * 40 + o.t * 0.8) * wide, s = 0.075;
      g.fillRect(Math.round(x / 0.04) * 0.04 - s / 2, Math.round(y / 0.04) * 0.04 - s / 2, s, s);
    }
  },
  // stacked blocks with dots climbing around them
  terrace(g, o) {
    const steps = [[-0.95, 0.1, 0.7, 0.42], [-0.72, -0.28, 0.9, 1.1], [-0.38, -0.6, 1.2, 0.62], [-0.05, -0.92, 0.26, 0.4]];
    g.fillStyle = o.a; steps.forEach(([x, y, w, h], i) => g.fillRect(x + Math.round(Math.sin(o.t * 0.7 + i) * 2) * 0.03, y, w, h));
    g.fillStyle = o.b;
    for (let i = 0; i < 13; i++) { const a = i / 13 * ZINE_TAU + o.t * 0.25, r = 0.72 + 0.16 * Math.sin(a * 3 + 1); zineDot(g, Math.cos(a) * r * 1.05, Math.sin(a) * r * 0.85, 0.1); }
  },
  // a waving coral with letters on its joints
  coral(g, o) {
    const arms = [-2.5, -1.95, -1.42, -0.45, 0.4, 1.35, 2.9], joints = [];
    const limbs = arms.map((a, i) => {
      const w = Math.sin(o.t * 0.9 + i * 1.7) * 0.16, l = 0.72 + o.r(i + 3) * 0.24, mid = [Math.cos(a + w * 0.4) * l * 0.5, Math.sin(a + w * 0.4) * l * 0.5], end = [Math.cos(a + w) * l, Math.sin(a + w) * l];
      joints.push(end); if (i % 2) joints.push(mid); return [mid, end];
    });
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [colour, width] of [[o.a, 0.25], [o.paper, 0.25 - o.lw * 3]]) {
      g.strokeStyle = colour; g.lineWidth = width; g.beginPath();
      for (const [m, e] of limbs) { g.moveTo(0, 0); g.quadraticCurveTo(m[0] * 1.25, m[1] * 0.8, e[0], e[1]); } g.stroke();
    }
    g.setLineDash([0.03, 0.07]); g.strokeStyle = o.a; g.lineWidth = o.lw * 1.4; g.beginPath();
    for (const [m, e] of limbs) { g.moveTo(0, 0); g.quadraticCurveTo(m[0] * 1.25, m[1] * 0.8, e[0], e[1]); } g.stroke(); g.setLineDash([]);
    joints.forEach(([x, y], i) => { g.fillStyle = o.b; zineDot(g, x, y, 0.1); if (o.word[i]) { g.fillStyle = o.paper; zineText(g, o, o.word[i], x, y, 0.13); } });
  },
  // soft balls with a letter each
  marbles(g, o) {
    [[-0.55, -0.5], [0.12, -0.28], [0.62, -0.62], [-0.62, 0.42], [0.02, 0.5], [0.64, 0.24]].forEach(([x, y], i) => {
      y += Math.sin(o.t * 1.1 + i * 1.3) * 0.08; x += Math.cos(o.t * 0.7 + i) * 0.04;
      const f = g.createRadialGradient(x + 0.1, y + 0.04, 0.08, x, y, 0.31); f.addColorStop(0, o.paper); f.addColorStop(0.45, o.paper); f.addColorStop(1, o.b);
      g.fillStyle = f; zineDot(g, x, y, 0.31); g.fillStyle = o.ink; zineText(g, o, o.word[i % o.word.length], x + 0.05, y, 0.22);
    });
  },
  // cut panels sliding past a drawing
  shutters(g, o) {
    g.save(); g.beginPath();
    for (let c = 0; c < 2; c++) for (let i = -1; i < 3; i++) {
      const x = -0.82 + c * 0.85, y = -1.1 + i * 0.95 + (c ? -1 : 1) * (o.t * 0.12 % 0.95);
      g.moveTo(x, y + 0.45); g.lineTo(x + 0.78, y); g.lineTo(x + 0.78, y + 0.68); g.lineTo(x, y + 1.13); g.closePath();
    }
    const cut = new Path2D(); cut.rect(-0.85, -0.98, 1.7, 1.96); g.clip(); g.clip(cut);
    g.fillStyle = o.b; g.fillRect(-1, -1, 2, 2); g.strokeStyle = o.ink; g.lineWidth = o.lw;
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(0.1, 0.1, 0.16 + i * 0.13, 0.1 + i * 0.15, 0.5, 0, ZINE_TAU); g.stroke(); }
    g.restore();
  },
  // a folded star on a dark button
  badge(g, o) {
    g.fillStyle = o.ink; zineDot(g, 0, 0, 0.9); g.rotate(o.t * 0.3);
    for (let i = 0; i < 16; i++) {
      const p = k => { const a = k / 16 * ZINE_TAU, r = k % 2 ? 0.24 : k % 4 ? 0.5 : 0.78; return [Math.sin(a) * r, -Math.cos(a) * r]; };
      zineLine(g, [[0, 0], p(i), p(i + 1)], true); g.fillStyle = zineMix(o.ink, o.paper, i % 2 ? 0.95 : 0.35); g.fill();
    }
  },
  // one fat asterisk, ticking round like a clock
  bloom(g, o) { g.fillStyle = [o.ink, o.a, o.b][o.n % 3]; zineFlower(g, 0, 0, 0.92, Math.floor(o.t * 2) * Math.PI / 12); },
  // a strip of film with someone walking across it
  walker(g, o) {
    for (let i = 0; i < 3; i++) {
      const y = -0.66 + i * 0.66; g.fillStyle = o.a; g.fillRect(-0.62, y - 0.31, 1.24, 0.62);
      g.fillStyle = zineMix(o.a, o.ink, 0.35); for (const x of [-0.3, 0.02, 0.34]) g.fillRect(x, y - 0.31, o.lw * 0.8, 0.62);
      const s = o.t * 4 + i * 1.1, x = ((o.t * 0.18 + i * 0.33) % 1) * 1 - 0.5, swing = Math.sin(s) * 0.5, up = y + Math.abs(Math.cos(s)) * 0.015;
      g.strokeStyle = g.fillStyle = o.paper; g.lineWidth = 0.055; g.lineCap = g.lineJoin = 'round'; zineDot(g, x + 0.02, up - 0.2, 0.055);
      g.beginPath(); g.moveTo(x + 0.01, up - 0.13); g.lineTo(x, up + 0.04);
      for (const d of [1, -1]) {
        const a = swing * d, knee = Math.max(0, -Math.cos(s) * d) * 0.7;
        g.moveTo(x, up + 0.04); g.lineTo(x + Math.sin(a) * 0.11, up + 0.04 + Math.cos(a) * 0.11); g.lineTo(x + Math.sin(a) * 0.11 + Math.sin(a - knee) * 0.12, up + 0.04 + Math.cos(a) * 0.11 + Math.cos(a - knee) * 0.12);
        g.moveTo(x + 0.01, up - 0.1); g.lineTo(x - Math.sin(a) * 0.14, up - 0.1 + Math.cos(a) * 0.13);
      } g.stroke();
    }
  },
  // chunky arrows on the move
  arrows(g, o) {
    g.beginPath(); g.rect(-1, -0.45, 2, 0.9); g.clip(); g.fillStyle = o.ink;
    for (let i = -1; i < 4; i++) { const x = -0.95 + (i + o.t * 0.4 % 1) * 0.66; zineLine(g, [[x + 0.02, -0.28], [x + 0.56, -0.28], [x + 0.56, 0.28], [x + 0.36, 0.28], [x + 0.36, 0.06], [x + 0.14, 0.28], [x, 0.14], [x + 0.22, -0.08], [x + 0.02, -0.08]], true); g.fill(); }
  },
  // a word cut in slices that slide out of line
  melt(g, o) {
    g.fillStyle = o.ink; const n = 16;
    for (let i = 0; i < n; i++) {
      const y = i / n - 0.5, off = 0.24 * Math.sin(i * 0.55 + o.t * 1.2) * Math.pow(Math.sin(o.t * 0.5 + i * 0.12), 2);
      g.save(); g.beginPath(); g.rect(-1.4, y, 2.8, 1 / n + 0.004); g.clip(); g.translate(off, 0);
      g.save(); g.scale(1, 1.5); zineText(g, o, o.word, 0, 0, 0.7, 1.85); g.restore(); g.restore();
    }
  },
  // rain on a sheet of halftone dots
  pond(g, o) {
    g.fillStyle = o.a; const n = 15;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n * 2 - 1, v = (y + 0.5) / n * 2 - 1; let h = 0;
      for (let i = 0; i < 3; i++) { const p = o.t * 0.33 + i / 3, c = Math.floor(p), age = p - c, d = Math.hypot(u - (o.r(c * 3 + i) - 0.5) * 1.3, v - (o.r(c * 5 + i + 40) - 0.5) * 1.3) - age * 1.7; h += Math.exp(-d * d * 14) * Math.cos(d * 11) * (1 - age) * Math.min(1, age * 6); }
      zineDot(g, u * 0.95, v * 0.95, (0.42 + 0.62 * h) / n);
    }
  },
  // a tilted map with drifting contour lines
  map(g, o) {
    g.rotate(o.r(4) * 0.8 - 0.4); g.fillStyle = o.a; g.fillRect(-0.72, -0.72, 1.44, 1.44); g.beginPath(); g.rect(-0.72, -0.72, 1.44, 1.44); g.clip();
    g.strokeStyle = o.paper; g.lineWidth = o.lw;
    for (let l = -3; l < 10; l++) { g.beginPath(); for (let i = 0; i <= 30; i++) { const x = i / 15 - 1; g.lineTo(x, l * 0.2 - 0.6 + 0.17 * Math.sin(x * 4 + l * 0.5 + o.t * 0.4) + 0.12 * Math.sin(x * 7 - l + o.t * 0.3)); } g.stroke(); }
  },
  // a ribbon folded into a zigzag
  ribbon(g, o) {
    g.beginPath(); g.rect(-1, -1, 2, 2); g.clip(); g.fillStyle = o.b;
    for (const y of [-0.5, 0.1, 0.7]) for (let i = -2; i < 6; i++) {
      const x = -1 + (i + o.t * 0.3 % 1) * 0.5; zineLine(g, [[x, y + 0.2], [x + 0.17, y + 0.2], [x + 0.33, y - 0.2], [x + 0.16, y - 0.2]], true); g.fill();
      zineLine(g, [[x + 0.25, y - 0.2], [x + 0.42, y - 0.2], [x + 0.58, y + 0.2], [x + 0.41, y + 0.2]], true); g.fill();
    }
  },
  // someone still editing a curve
  bezier(g, o) {
    const s = Math.sin(o.t * 0.8), p = [[-0.8, 0.6], [-0.7, -0.9 + s * 0.3], [0.5 + s * 0.3, -0.95], [0.75, 0.25]], q = 0.06;
    g.strokeStyle = g.fillStyle = o.b; g.lineWidth = o.lw; g.strokeRect(-0.9, -0.9, 1.8, 1.7);
    zineLine(g, [p[0], p[1]]); g.stroke(); zineLine(g, [p[2], p[3]]); g.stroke(); zineDot(g, ...p[1], q); zineDot(g, ...p[2], q);
    for (const [x, y] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.8], [0.9, 0.8]]) g.fillRect(x - q, y - q, q * 2, q * 2);
    g.strokeStyle = o.a; g.lineWidth = o.lw * 3; g.beginPath(); g.moveTo(...p[0]); g.bezierCurveTo(...p[1], ...p[2], ...p[3]); g.stroke();
    const [x, y] = p[2]; g.fillStyle = o.ink; zineLine(g, [[x, y], [x, y + 0.36], [x + 0.09, y + 0.28], [x + 0.16, y + 0.42], [x + 0.22, y + 0.39], [x + 0.16, y + 0.25], [x + 0.27, y + 0.25]], true); g.fill();
  },
};
const ZINE_PIECES = Object.keys(ZINE_DRAW);

export function createZine(canvas, options = {}) {
  const opt = Object.assign({
    layout: 'collage',  // 'collage' | 'solo'
    pieces: null,       // names from ZINE_PIECES; null uses them all
    words: ['MAKE', 'PLAY', 'PRINT', 'CUT', 'LOOP', 'REMIX'], // used on the stickers, rings and marbles
    ticker: 'NEW WORK', // text on the moving band; null hides it
    tickerY: 0.8,       // where the band sits, as a fraction of the height
    palette: 'poster',  // a built-in name, or [paper, ink, colour, colour]
    paper: false,       // true paints the paper colour; false keeps the canvas transparent
    clear: null,        // [x, y, width, height] to keep free for your content, as fractions
    size: 1,            // size of the scraps
    density: 0.95,      // how many places are filled (0–1)
    shuffle: 2.5,       // seconds between one scrap swapping for another; 0 never swaps
    speed: 1,           // overall animation speed
    seed: 1,            // change it for a different arrangement
    fps: 24,            // frames per second; try 8 for a stop-motion look
    push: 0.6,          // how far scraps slide away from the pointer (0–1)
    font: null          // font for the letters; null uses the canvas's own CSS font
  }, options);
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, t = 0, last = 0, shown = 0, raf = 0, slots = [], plan = '', nextSwap = 1.5, font = 'sans-serif';
  let visible = true, running = true, dirty = true, near = false, gust = 0, mx = 0, my = 0, px = 0, py = 0;

  const fit = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    dirty = true;
  };
  const ro = new ResizeObserver(fit); ro.observe(canvas); fit();
  const io = new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; }); io.observe(canvas);
  const onMove = e => {
    const r = canvas.getBoundingClientRect();
    mx = e.clientX - r.left; my = e.clientY - r.top;
    const inside = mx > 0 && mx < r.width && my > 0 && my < r.height;
    if (inside && !near && gust < 0.02) { px = mx; py = my; } // start under the pointer, not across the page
    near = inside;
  };
  const onLeave = () => { near = false; };
  addEventListener('pointermove', onMove);
  document.addEventListener('pointerleave', onLeave);

  const pick = (k, salt) => { const v = Math.sin(k * 127.1 + salt * 311.7 + opt.seed * 74.7) * 43758.5453; return v - Math.floor(v); };
  const names = () => { const l = (opt.pieces || []).filter(n => ZINE_DRAW[n]); return l.length ? l : ZINE_PIECES; };
  const band = () => Math.max(34, Math.min(84, Math.min(W, H) * 0.085)) * Math.sqrt(opt.size);

  // Lays the scraps out on a loose grid, some of them twice the size, around the free area and the band.
  const arrange = () => {
    const key = [W, H, opt.layout, opt.size, opt.density, opt.seed, opt.clear, opt.ticker, opt.tickerY, opt.pieces].join('|');
    if (key === plan) return;
    plan = key; slots = [];
    const list = names().map((n, i) => [pick(i, 8), n]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
    if (opt.layout === 'solo') { slots = [{ x: W / 2, y: H / 2, r: Math.min(W, H) * 0.4 * opt.size, piece: names()[0], n: Math.round(opt.seed), age: 9 }]; return; }
    const cell = Math.max(84, Math.min(176, Math.sqrt(W * H) * 0.155)) * opt.size;
    const cols = Math.max(1, Math.round(W / cell)), rows = Math.max(1, Math.round(H / cell)), cw = W / cols, ch = H / rows, used = new Set();
    const free = (c, r) => {
      if (c >= cols || r >= rows || used.has(c + r * cols)) return false;
      const x = c * cw, y = r * ch;
      if (opt.ticker && opt.layout !== 'solo' && Math.abs(y + ch / 2 - H * opt.tickerY) < ch * 0.42) return false;
      if (!opt.clear) return true;
      const [a, b, w, h] = opt.clear;
      return x + cw * 0.8 < a * W || x + cw * 0.2 > (a + w) * W || y + ch * 0.8 < b * H || y + ch * 0.2 > (b + h) * H;
    };
    for (let r = 0, n = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (!free(c, r)) continue;
      const k = c + r * cols, big = pick(k, 1) < 0.3 && free(c + 1, r) && free(c, r + 1) && free(c + 1, r + 1), s = big ? 2 : 1;
      for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) used.add(c + i + (r + j) * cols);
      if (pick(k, 2) > opt.density) continue;
      const R = Math.min(cw, ch) * s / 2 * (big ? 0.88 : 0.88 + pick(k, 3) * 0.24);
      slots.push({ x: (c + s / 2) * cw + (pick(k, 4) - 0.5) * cw * 0.2, y: (r + s / 2) * ch + (pick(k, 5) - 0.5) * ch * 0.2, r: R, piece: list[n % list.length], n: n++, age: 9 });
    }
  };

  const swap = () => {
    const s = slots[Math.random() * slots.length | 0], count = {};
    slots.forEach(o => { count[o.piece] = (count[o.piece] || 0) + 1; });
    const options = names().filter(n => n !== s.piece), least = Math.min(...options.map(n => count[n] || 0)), rare = options.filter(n => (count[n] || 0) === least);
    if (rare.length) { s.piece = rare[Math.random() * rare.length | 0]; s.age = 0; s.n += 7; }
  };

  const drawBand = (paper, ink, b) => {
    const h = band(), y = H * opt.tickerY - h / 2, zig = h * 0.34, step = zig * 1.5, slide = t * 38;
    ctx.fillStyle = b;
    for (let x = -step * 2 + (slide * 0.4 % (step * 2)); x < W + step; x += step * 2) {
      zineLine(ctx, [[x, y + h], [x + step * 0.62, y + h], [x + step * 1.3, y + h + zig], [x + step * 0.68, y + h + zig]], true); ctx.fill();
      zineLine(ctx, [[x + step * 1.38, y + h], [x + step * 2, y + h], [x + step * 1.32, y + h + zig], [x + step * 0.7, y + h + zig]], true); ctx.fill();
    }
    ctx.fillStyle = ink; ctx.fillRect(0, y, W, h);
    ctx.save(); ctx.beginPath(); ctx.rect(0, y, W, h); ctx.clip(); ctx.fillStyle = paper;
    ctx.font = `900 ${h * 0.48}px ${font}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const text = ctx.measureText(opt.ticker).width, a = h * 0.36, gap = h * 0.5, long = text + gap * 2 + a * 3.9;
    for (let x = -(slide % long); x < W; x += long) {
      ctx.fillText(opt.ticker, x, y + h * 0.53);
      for (let i = 0; i < 3; i++) { // arrows pointing down the line
        const X = x + text + gap + i * a * 1.3, Y = y + h / 2 - a / 2;
        zineLine(ctx, [[X + a * 0.25, Y], [X + a, Y], [X + a, Y + a * 0.75], [X + a * 0.72, Y + a * 0.47], [X + a * 0.2, Y + a], [X, Y + a * 0.8], [X + a * 0.52, Y + a * 0.28]], true); ctx.fill();
      }
    }
    ctx.restore();
  };

  const render = () => {
    const [paper, ink, a, b] = Array.isArray(opt.palette) ? opt.palette : ZINE_PALETTES[opt.palette] || ZINE_PALETTES.poster;
    const words = (Array.isArray(opt.words) && opt.words.length ? opt.words : ['ZINE']).map(String).filter(Boolean);
    font = opt.font || getComputedStyle(canvas).fontFamily || 'sans-serif';
    arrange();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (opt.paper) { ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H); }
    for (const s of slots) {
      const dx = s.x - px, dy = s.y - py, d = Math.hypot(dx, dy) || 1, shove = gust * Math.exp(-d * d / 26000) * 60;
      const pop = s.age < 0.08 ? 0.3 : s.age < 0.16 ? 0.75 : s.age < 0.26 ? 1.12 : 1; // snaps in like a scrap being stuck down
      ctx.save(); ctx.translate(s.x + dx / d * shove, s.y + dy / d * shove); ctx.rotate(shove * 0.006 * (s.n % 2 ? 1 : -1)); ctx.scale(s.r * pop, s.r * pop);
      ZINE_DRAW[s.piece](ctx, { t: t + s.n * 1.37, n: s.n, ink, paper, a, b, words, word: words[s.n % words.length], font, lw: Math.max(1, Math.min(2, s.r / 45)) / s.r, r: k => pick(k, s.n + 11) });
      ctx.restore();
    }
    if (opt.ticker && opt.layout !== 'solo') drawBand(paper, ink, b);
  };

  const draw = now => {
    raf = requestAnimationFrame(draw);
    if (!visible || !W || !H) { last = now; return; }
    if (now - shown < 1000 / Math.max(1, opt.fps) - 4 && !dirty) return;
    const dt = Math.min((now - last) / 1000 || 0, 0.2); last = shown = now;
    const moving = running && opt.speed > 0, goal = near ? opt.push : 0;
    const pushing = Math.abs(goal - gust) > 0.004 || gust > 0.004 && Math.abs(mx - px) + Math.abs(my - py) > 0.5;
    if (!moving && !pushing && !dirty) return; // nothing changed, keep the last frame
    dirty = false;
    if (moving) {
      const step = dt * opt.speed * (reduce ? 0.15 : 1);
      t += step; slots.forEach(s => { s.age += dt; });
      if (opt.shuffle > 0 && slots.length > 1 && (nextSwap -= step) <= 0) { swap(); nextSwap = opt.shuffle * (0.6 + Math.random() * 0.8); }
    }
    gust += (goal - gust) * 0.16; px += (mx - px) * 0.25; py += (my - py) * 0.25;
    render();
  };
  raf = requestAnimationFrame(draw);
  if (document.fonts) document.fonts.ready.then(() => { dirty = true; });

  return {
    set(next) { Object.assign(opt, next); dirty = true; },
    pause() { running = false; },
    play() { running = true; },
    get paused() { return !running; },
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      removeEventListener('pointermove', onMove); document.removeEventListener('pointerleave', onLeave);
    }
  };
}
