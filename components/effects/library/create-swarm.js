/* eslint-disable -- vendored as-is from the UI library */
// Swarm, from the UI library. Dependency-free.

// Swarm — a poster with things running loose on it. Swarms of tiny stamps cross
// huge block letters, a clump of ink keeps merging and splitting, and little
// moving ornaments and text bands fill the rest. Plain Canvas 2D, no dependencies.

// [ground, light, first ink, second ink]
const SWARM_PALETTES = {
  night: ['#191919', '#cfcfcd', '#ee5d64', '#2b50f0'],
  paper: ['#e8e4d9', '#181818', '#ff4b38', '#1f55ff'],
  acid: ['#11140d', '#e9f0da', '#c4f22e', '#8358ff'],
  pool: ['#1f35e0', '#f5f0e4', '#ffb0d0', '#ff5a36']
};

const SWARM_TAU = Math.PI * 2;
const swarmHash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const swarmClamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const swarmEase = x => { x = swarmClamp(x); return x * x * (3 - 2 * x); };
const swarmDot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, SWARM_TAU); g.fill(); };
const swarmPath = (g, pts, shut = true) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (shut) g.closePath(); };
const swarmArrow = (g, x, y, s) => { g.beginPath(); [[0, 0], [0, 1], [0.24, 0.79], [0.42, 1.17], [0.59, 1.09], [0.42, 0.73], [0.74, 0.71]].forEach(([a, b], i) => i ? g.lineTo(x + a * s, y + b * s) : g.moveTo(x + a * s, y + b * s)); g.closePath(); };

// The block alphabet: width, then outlines as x y pairs on a 10-high grid (a = 10, b = 11, c = 12).
const SWARM_GLYPHS = {
  A: '9 0a0330909a6a67373a/35336365', B: '9 0070929485969a0a/33636434/36666737', C: '8 3080833337878a0a03', D: '9 0060939a0a/33636737',
  E: '8 008083333474763637878a0a', F: '8 00808333347477373a0a', G: '9 309093333767665654949a0a03', H: '9 0030336360909a6a66363a0a', I: '3 00303a0a', J: '8 5080875a0a0757',
  K: 'a 00303360a055aa6a373a0a', L: '8 003037878a0a', M: 'c 00306490c0ca9a9569353a0a', N: 'a 00307570a0aa7a353a0a', O: '9 3090976a0a03/344363665737', P: '9 00909577373a0a/33636434',
  Q: '9 30909a0a03/33636737/6a9a9c', R: 'a 00909476aa6a47373a0a/33636434', S: '8 208083333484886a0a0757560602', T: '9 009093636a3a3303', U: '9 003037676090976a0a', V: 'a 00305670a06a4a',
  W: 'c 003035619590c0ca9a663a0a', X: 'a 00405260a075aa6a584a0a35', Y: 'a 00405360a0767a3a36', Z: '8 00808347878a0a074303', 0: '9 3090976a0a03/344363665737', 1: '5 0330505a2a2404',
  2: '8 0060828447878a0a075303', 3: '8 00808a0a0757562624545303', 4: '8 0030345450808a5a5707', 5: '8 00808333346486886a0a07575606', 6: '8 3080833334848a0a03/36565737', 7: '8 0080835a2a5303',
  8: '8 00808a0a/33535434/36565737', 9: '8 0080875a0a07575606/33535434', '.': '3 07373a0a', ',': '3 07373a1c0a', '!': '3 00303606/07373a0a', '-': '5 04545606'
};
const swarmShapes = {};
for (const k in SWARM_GLYPHS) {
  const [w, ...rest] = SWARM_GLYPHS[k].split(' ');
  swarmShapes[k] = { w: parseInt(w, 16), polys: rest.join('').split('/').map(p => p.match(/../g).map(q => [parseInt(q[0], 16), parseInt(q[1], 16)])) };
}

// Ornaments. Each draws inside a circle of radius 1; line widths are in the same unit.
const SWARM_DRAW = {
  orbit(g, o) {
    g.fillStyle = o.B;
    for (let i = 0; i < 20; i++) { const a = i / 20 * SWARM_TAU + o.t * 0.5, x = Math.cos(a), y = Math.sin(a) * 0.86, X = x * 0.94 - y * 0.22, Y = y * 0.94 + x * 0.1; g.save(); g.translate(X, Y); g.rotate(-o.t); for (let j = 0; j < 3; j++) { g.rotate(SWARM_TAU / 6); g.fillRect(-0.055, -0.014, 0.11, 0.028); } g.restore(); }
    g.fillStyle = o.A; swarmDot(g, 0, 0, 0.44); g.rotate(o.t * 0.4); g.strokeStyle = g.fillStyle = o.L; g.lineWidth = 0.02;
    for (let i = 0; i < 5; i++) { const a = i / 5 * SWARM_TAU, b = a + SWARM_TAU / 10, c = a - SWARM_TAU / 10, p = (q, r) => [Math.sin(q) * r, -Math.cos(q) * r]; swarmPath(g, [[0, 0], p(a, 0.34), p(b, 0.14)]); g.fill(); swarmPath(g, [[0, 0], p(a, 0.34), p(c, 0.14)]); g.stroke(); }
  },
  stairs(g, o) {
    g.fillStyle = o.B; const n = 9, s = 1.6 / n, shift = Math.floor(o.t * 5);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (x + y + shift) % 6; if (k < 2 && (x - y + 90 + Math.floor(shift / 6)) % 5 < 4) g.fillRect(-0.8 + x * s, -0.8 + y * s, s * 1.06, s * 1.06); }
  },
  eye(g, o) {
    const open = Math.max(0.04, 1 - Math.pow(Math.max(0, Math.sin(o.t * 0.9 + o.n)), 60) - o.kick), lx = swarmClamp(o.mx * 0.5, -1, 1) * 0.3, ly = swarmClamp(o.my * 0.5, -1, 1) * 0.12;
    g.fillStyle = o.L; g.beginPath(); g.moveTo(-0.98, 0); g.quadraticCurveTo(0, -1.02 * open, 0.98, 0); g.quadraticCurveTo(0, 1.02 * open, -0.98, 0); g.fill(); g.clip();
    g.fillStyle = o.P; swarmDot(g, lx, ly, 0.43); g.fillStyle = o.L; swarmDot(g, lx * 1.25 - 0.07, ly * 1.25, 0.28);
  },
  tiles(g, o) {
    g.fillStyle = g.strokeStyle = o.A; g.lineWidth = 0.012; const s = 0.46;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const id = x + y * 4, beat = o.t * 0.45 + swarmHash(id + o.n) * 6, k = Math.floor(beat), f = swarmEase((beat % 1) * 4), now = swarmHash(k * 9.1 + id) , was = swarmHash((k - 1) * 9.1 + id), cut = 0.5 * (was > 0.35 ? 1 : 0) * (1 - f) + 0.5 * (now > 0.35 ? 1 : 0) * f, c = s * cut, X = -0.92 + x * s, Y = -0.92 + y * s;
      if ((now * 97) % 1 < 0.12) continue;
      (x + y + k) % 2 ? swarmPath(g, [[X + c, Y], [X + s, Y], [X + s, Y + s - c], [X + s - c, Y + s], [X, Y + s], [X, Y + c]]) : swarmPath(g, [[X, Y], [X + s - c, Y], [X + s, Y + c], [X + s, Y + s], [X + c, Y + s], [X, Y + s - c]]); g.fill(); g.stroke();
    }
  },
  planet(g, o) {
    g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * SWARM_TAU, r = 0.86 + 0.07 * Math.sin(a * 3 + o.t) + 0.05 * Math.sin(a * 5 - o.t * 1.3) + o.kick * 0.1 * Math.sin(a * 8); g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.92); } g.closePath();
    const f = g.createRadialGradient(-0.1, -1, 0, -0.1, -0.9, 2), run = (o.t * 0.12) % 0.5; f.addColorStop(0, run < 0.25 ? o.B : o.A);
    for (let i = -1; i < 5; i++) { const p = i * 0.25 + run; if (p > 0 && p < 1) f.addColorStop(p, i & 1 ? o.A : o.B); } g.fillStyle = f; g.fill();
  },
  spinner(g, o) {
    g.strokeStyle = o.L; g.lineWidth = 0.035; g.beginPath(); const e = 0.12 + 0.1 * Math.sin(o.t); for (let i = 0; i <= 90; i++) { const a = i / 90 * SWARM_TAU * 3 - o.t * 2, r = i / 90 * 0.5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r * (1 - e)); } g.stroke(); g.beginPath(); g.arc(0, 0, 0.56, 0, SWARM_TAU); g.stroke();
    g.fillStyle = o.L; const s = o.word.toUpperCase() + ' '; let n = Math.max(1, Math.round(21 / s.length)); const all = s.repeat(n); g.font = o.font(0.25); g.textAlign = 'center'; g.textBaseline = 'middle'; g.rotate(o.t * 0.35);
    for (const c of all) { g.fillText(c, 0, -0.82); g.rotate(SWARM_TAU / all.length); }
  },
  balls(g, o) {
    const s = o.word.toUpperCase().slice(0, 8), n = s.length; g.font = o.font(0.24); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < n; i++) { const a = i / n * SWARM_TAU + o.t * 0.18, r = n < 2 ? 0 : 0.62 + 0.14 * Math.sin(o.t * 0.9 + i * 2.1) + o.kick * 0.3, x = Math.cos(a) * r, y = Math.sin(a) * r, q = 0.27, f = g.createRadialGradient(x + 0.1 * Math.sin(o.t + i), y - 0.1 * Math.cos(o.t * 1.2 + i), q * 0.45, x, y, q); f.addColorStop(0, o.L); f.addColorStop(0.35, o.L); f.addColorStop(1, o.A); g.fillStyle = f; swarmDot(g, x, y, q); g.fillStyle = o.P; g.fillText(s[i], x, y + 0.01); }
  },
  rings(g, o) {
    g.strokeStyle = o.L; g.lineWidth = 0.05; for (let i = 0; i < 6; i++) { const k = 0.5 + 0.5 * Math.sin(o.t * 0.6 + i * 0.5), a = i * 1.05 + o.t * 0.25; g.beginPath(); g.arc(Math.cos(a) * (0.12 + k * 0.6), Math.sin(a) * (0.12 + k * 0.6), 0.24, 0, SWARM_TAU); g.stroke(); }
  },
  vase(g, o) {
    // a faceted vessel, turned and lit in three flat inks
    const prof = [[0.05, -1], [0.11, -0.95], [0.05, -0.89], [0.17, -0.82], [0.27, -0.66], [0.27, -0.42], [0.32, -0.38], [0.24, -0.3], [0.3, -0.05], [0.5, 0.32], [0.42, 0.56], [0.2, 0.7], [0.23, 0.78], [0.4, 0.93], [0.4, 1]], n = 8, turn = o.t * 0.5 + o.kick * 2;
    for (let i = 0; i < n; i++) {
      const a = i / n * SWARM_TAU + turn % (SWARM_TAU / n), b = a + SWARM_TAU / n, m = (a + b) / 2; if (Math.cos(m) < -0.05) continue;
      for (let j = 0; j < prof.length - 1; j++) { const [r, y] = prof[j], [R, Y] = prof[j + 1], P = (q, d, h) => [Math.sin(q) * d, h + Math.cos(q) * d * 0.12], slope = (R - r) / (Y - y + 0.001), id = Math.floor(turn / (SWARM_TAU / n)), v = Math.sin(m * 2.3 + slope * 1.9 + j * 0.7 + o.t * 0.3); g.fillStyle = v > 0.25 ? o.L : v > -0.5 ? o.B : o.P; g.strokeStyle = o.L; g.lineWidth = 0.01; swarmPath(g, [P(a, r, y), P(b, r, y), P(b, R, Y), P(a, R, Y)]); g.fill(); g.stroke(); if (v > 0.25 && j > 7 && (i + id) % 2) { const t = 0.35, L = q => q * (1 - t) + t; g.fillStyle = o.B; swarmPath(g, [P(a + 0.12, r * 0.98, y + 0.03), P(b - 0.2, r * 0.98, y + 0.03), P(a + 0.2, R * 0.98, Y - 0.03)]); if (L(0)) g.fill(); } }
    }
  },
  cage(g, o) {
    const n = 3, a = o.t * 0.35 + o.kick, ca = Math.cos(a), sa = Math.sin(a), P = (x, y, z) => { const X = x * ca - z * sa, Z = x * sa + z * ca; return [X * 0.72, (y * 0.92 + Z * 0.38) * 0.72]; }; g.strokeStyle = o.L; g.lineWidth = 0.028; g.setLineDash([0.13, 0.05]); g.lineDashOffset = -o.t * 0.15; g.beginPath();
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j += n) { const u = i / n * 2 - 1, v = (j / n * 2 - 1) * 0.6, q = u * 0.6; for (const [p, r] of [[P(u, v, -1), P(u, v, 1)], [P(-1, v, u), P(1, v, u)], [P(u, -0.6, v / 0.6), P(u, 0.6, v / 0.6)], [P(v / 0.6, -0.6, u), P(v / 0.6, 0.6, u)], [P(-1, q, v / 0.6), P(1, q, v / 0.6)], [P(v / 0.6, q, -1), P(v / 0.6, q, 1)]]) { g.moveTo(p[0], p[1]); g.lineTo(r[0], r[1]); } } g.stroke();
  },
  scribble(g, o) {
    // a rough brush stroke that keeps painting itself, with buttons popping up on it
    g.strokeStyle = o.B; g.lineCap = 'butt'; const run = (o.t * 0.12 + o.n) % 1, grow = swarmEase(run * 2.2), gone = swarmEase((run - 0.82) / 0.18), pts = []; for (let i = 0; i <= 60; i++) { const k = i / 60; pts.push([(Math.sin(k * 15) * 0.72) * (1 - k * 0.2) + 0.1 * Math.sin(k * 31), -0.85 + k * 1.7 + 0.1 * Math.cos(k * 15)]); }
    for (let s = 0; s < 9; s++) { const d = (s / 8 - 0.5) * 0.26, a = Math.floor(gone * 60 + swarmHash(s) * 3), b = Math.floor(grow * 60 - swarmHash(s + 5) * 4); g.lineWidth = 0.03 + swarmHash(s + 9) * 0.03; g.beginPath(); for (let i = a; i <= b; i++) g.lineTo(pts[i][0] + d * 0.5 + 0.015 * swarmHash(i + s * 70), pts[i][1] + d + 0.02 * swarmHash(i * 3 + s)); g.stroke(); }
    g.font = o.font(0.2, 500); g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(o.button).width + 0.12;
    [[0.25, -0.5, 0.2], [-0.3, 0, 0.34], [0.15, 0.55, 0.48]].forEach(([x, y, at], i) => { const k = swarmEase((run - at) * 14) * (1 - gone); if (k < 0.05) return; g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = o.white; g.fillRect(-w / 2, -0.14, w, 0.28); g.fillStyle = o.link; g.fillText(o.button, 0, 0); g.fillRect(-w / 2 + 0.06, 0.09, w - 0.12, 0.015); g.restore(); });
  },
  keys(g, o) {
    const beat = (o.t * 0.7) % 2; g.font = o.font(0.2, 600); g.textAlign = 'right'; g.textBaseline = 'alphabetic';
    [[-0.95, -0.6, o.B, 0], [-0.25, -0.02, o.A, 1]].forEach(([x, y, c, i]) => { const down = Math.max(0, 1 - Math.abs(beat - 0.5 - i) * 5) + o.kick, d = Math.min(1, down) * 0.07; g.fillStyle = o.L; g.beginPath(); g.roundRect(x, y + 0.07, 1.2, 0.72, 0.1); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(x, y + d - 0.03, 1.2, 0.72, 0.1); g.fill(); g.fillStyle = o.white; g.fillText(i ? 'paste' : 'copy', x + 1.1, y + d + 0.59); g.fillRect(x + 0.95, y + d + 0.09, 0.14, 0.14); });
  },
  parade(g, o) {
    // four pixel cats out for a walk
    const step = Math.floor(o.t * 5) % 2, body = ['1........1.1', '1........111', '.1......1111', '..11111111..', '..1111111...', '..1111111...'], legs = [['..1.1..1.1..', '..1.1..1.1..'], ['.1...11...1.', '.1...11...1.']], s = 0.046; g.fillStyle = o.L;
    for (let c = 0; c < 4; c++) { const X = -1 + ((c * 0.62 + o.t * 0.09) % 2.48) - 0.24, fr = body.concat(legs[(step + c) % 2]); fr.forEach((r, y) => [...r].forEach((q, x) => { const px = X + x * s; if (q === '1' && px > -1 && px < 1) g.fillRect(px, y * s - 0.18 + (y < 6 && step ^ c & 1 ? -s * 0.4 : 0), s * 1.04, s * 1.04); })); }
  },
  sheet(g, o) {
    g.fillStyle = o.L; g.fillRect(-0.62, -0.85, 1.24, 1.7); g.fillStyle = o.B; g.font = o.font(0.27); g.textAlign = 'center'; g.textBaseline = 'middle'; const s = o.word.toUpperCase() + '\u2022', k = Math.floor(o.t * 2.2);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) g.fillText(s[(x + y * 3 + (k + y > 0 ? Math.floor((k + y) / 5 + (y * 0.2)) : 0) * (y & 1 ? 1 : s.length - 1)) % s.length], -0.42 + x * 0.28, -0.62 + y * 0.31);
  },
  mouse(g, o) {
    g.fillStyle = o.L; const s = 0.085, hit = Math.sin(o.t * 2.4) > 0.8 || o.kick > 0.1, m = ['...11......', '..1..11....', '.1.....1...', '.......1...', '....111111.', '...1..11..1', '..1...11..1', '..1...11..1', '..111111111', '..1.......1', '..1.......1', '..1.......1', '..1.......1', '..1.......1', '...1.....1.', '....11111..']; m.forEach((r, y) => [...r].forEach((q, x) => { if (q === '1') g.fillRect(-0.5 + x * s, -0.72 + y * s, s * 1.07, s * 1.07); })); if (hit) g.fillRect(-0.5 + 3 * s, -0.72 + 5 * s, s * 3, s * 3);
  },
  typed(g, o) {
    g.fillStyle = o.A; g.font = o.font(0.3, 500); g.textAlign = 'left'; g.textBaseline = 'middle'; const s = '> ' + o.word + ' > ' + o.button, k = (o.t * 7) % (s.length + 16), fit = Math.min(1, 1.9 / g.measureText(s + '_').width); g.scale(fit, fit); g.fillText(s.slice(0, Math.floor(k)) + (Math.sin(o.t * 6) > 0 ? '_' : ''), -0.95 / fit, 0);
  }
};
const SWARM_ORNAMENTS = Object.keys(SWARM_DRAW);
const SWARM_STAMPS = ['diamonds', 'squares', 'dots', 'arrows', 'ink'];

export function createSwarm(canvas, options = {}) {
  const opt = {
    palette: 'night',      // night, paper, acid, pool, or [ground, light, first ink, second ink]
    paper: '',             // '#rrggbb' for another ground
    lines: ['SET IT', 'LOOSE'], // big block letters; [] leaves the middle free for your content
    ticker: 'OUT NOW',     // first text band, '' to remove
    ticker2: 'MAKE A MESS', // second, thinner band, '' to remove
    word: 'swarm',         // short word used by the small ornaments
    button: 'click me',    // label on the little buttons
    stamps: SWARM_STAMPS,  // which swarms run: diamonds, squares, dots, arrows, ink
    ornaments: SWARM_ORNAMENTS, // which small pieces, in placing order; [] for none
    amount: 1,             // how many stamps, 0.2–3
    size: 1,               // size of the stamps and ornaments
    roam: 0.6,             // how far the swarms travel, 0–1
    stretch: 0.4,          // how much the letters breathe in width, 0–1
    pulse: 0.5,            // rings that push everything aside, like drops on a pond, 0–1
    pointer: true,         // arrows chase the pointer, the rest dodges it, a press sends a ring
    speed: 1, seed: 1, fps: 60, resolution: 2,
    ...options
  };
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, raf = 0, last = 0, shown = 0, t = 0, visible = true, running = true, dirty = true;
  let mouse = null, rings = [], nextRing = 3, arrows = [], kicks = {}, slots = [], family = 'sans-serif';
  const blot = document.createElement('canvas'), bctx = blot.getContext('2d', { willReadFrequently: true });
  let blotImg = null, grain = null;

  const fit = () => {
    const r = canvas.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, opt.resolution); W = r.width; H = r.height;
    const w = Math.max(1, Math.round(W * dpr)), h = Math.max(1, Math.round(H * dpr)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } family = getComputedStyle(canvas).fontFamily || 'sans-serif'; dirty = true;
  };
  const ro = new ResizeObserver(fit); ro.observe(canvas); fit();
  const io = new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; }); io.observe(canvas);
  const at = e => { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return opt.pointer && x > 0 && y > 0 && x < r.width && y < r.height ? { x, y } : null; };
  const onMove = e => { mouse = at(e); };
  const onDown = e => { const p = at(e); if (!p) return; rings.push({ ...p, age: 0, k: 1 }); if (rings.length > 6) rings.shift(); for (const s of slots) if (Math.hypot(p.x - s.x, p.y - s.y) < s.r * 1.1) kicks[s.id] = 1; };
  const onLeave = () => { mouse = null; };
  addEventListener('pointermove', onMove); addEventListener('pointerdown', onDown); document.addEventListener('pointerleave', onLeave);

  // Where everything sits, for a tall or a wide canvas
  const layout = () => {
    const tall = W / H < 1.05, top = opt.ticker, sub = opt.ticker2, big = opt.lines.length > 0;
    if (tall) {
      const r = Math.min(W * 0.115, H * 0.05) * opt.size;
      return { tall, r, head: [W * 0.06, H * 0.125, W * 0.88, H * 0.3], blob: [W * 0.5, H * 0.565, Math.min(W * 0.27, H * 0.13)], band: [H * 0.7, H * (top ? 0.052 : 0), H * (sub ? 0.032 : 0)],
        at: [[0.13, 0.062], [0.87, 0.062], [0.13, 0.562], [0.87, 0.562], [0.14, 0.845], [0.87, 0.94], [0.13, 0.648], [0.38, 0.94], [0.87, 0.648], [0.62, 0.845], [0.5, 0.062], [0.13, 0.475], [0.87, 0.475], [0.87, 0.842], [0.38, 0.842], [0.62, 0.945]].map(([x, y]) => [x * W, y * H]) };
    }
    const r = Math.min(W * 0.046, H * 0.075) * opt.size, base = 1 - (top ? 0.085 : 0) - (sub ? 0.055 : 0);
    return { tall, r, head: [W * 0.24, H * 0.09, W * 0.52, H * 0.46], blob: [W * 0.5, H * (big ? 0.7 : 0.72) * (base + 0.14), Math.min(W * 0.13, H * 0.17)], band: [H * base, H * (top ? 0.085 : 0), H * (sub ? 0.055 : 0)],
      at: [[0.07, 0.13], [0.93, 0.13], [0.07, 0.36], [0.93, 0.36], [0.17, 0.75], [0.83, 0.75], [0.07, 0.58], [0.31, 0.71], [0.93, 0.58], [0.69, 0.71], [0.165, 0.24], [0.835, 0.24], [0.165, 0.5], [0.835, 0.5], [0.06, 0.78], [0.94, 0.78]].map(([x, y]) => [x * W, y * H]) };
  };

  // Rings and the pointer push points aside
  const push = (x, y, soft = 1) => {
    let dx = 0, dy = 0; const S = Math.min(W, H);
    for (const r of rings) { const d = Math.hypot(x - r.x, y - r.y) || 1, R = r.age * S * 0.5, w = S * 0.09, q = (d - R) / w; if (q > -2.5 && q < 2.5) { const f = Math.exp(-q * q) * r.k * S * 0.06 * Math.max(0, 1 - r.age / 2.4); dx += (x - r.x) / d * f; dy += (y - r.y) / d * f; } }
    if (mouse && soft) { const d = Math.hypot(x - mouse.x, y - mouse.y) || 1, w = S * 0.13; if (d < w) { const f = (1 - d / w) * w * 0.6 * soft; dx += (x - mouse.x) / d * f; dy += (y - mouse.y) / d * f; } }
    return [x + dx, y + dy];
  };
  // A wandering line around a home point; every stamp follows it a little later
  const road = (q, n, hx, hy, rx, ry) => { const a = q + n * 9.7; return [hx + (Math.sin(a * 0.71) * 0.62 + Math.sin(a * 1.37 + n) * 0.38) * rx, hy + (Math.cos(a * 0.83 + n * 2) * 0.6 + Math.sin(a * 1.61) * 0.4) * ry]; };

  const letters = (g, text, x, y, w, h, live) => {
    // returns the natural width when w is 0
    const gap = 0.9, list = [...text.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')].map(c => ({ c, s: swarmShapes[c], w: c === ' ' ? 4 : swarmShapes[c] ? swarmShapes[c].w : 8 }));
    const natural = list.reduce((s, l) => s + l.w + gap, -gap), sy = h / 10; if (!w) return natural * sy;
    let sum = 0; list.forEach((l, i) => { l.q = l.w * (live && l.c !== ' ' ? 1 + opt.stretch * 0.75 * Math.sin(t * 0.7 + i * 1.7 + live * 2.3) * Math.max(0, Math.sin(t * 0.23 + live)) : 1); sum += l.q; });
    const sx = w / (sum + gap * (list.length - 1)); let X = x;
    for (const l of list) {
      const lw = l.q * sx; if (l.c !== ' ') {
        const [px, py] = live ? push(X + lw / 2, y + h / 2, 0) : [X + lw / 2, y + h / 2], ox = px - lw / 2, oy = py - h / 2;
        if (l.s) { const kx = lw / l.w; g.beginPath(); for (const p of l.s.polys) { p.forEach(([a, b], i) => i ? g.lineTo(ox + a * kx, oy + b * sy) : g.moveTo(ox + a * kx, oy + b * sy)); g.closePath(); } g.fill('evenodd'); }
        else { g.font = `900 ${h * 1.36}px ${family}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(l.c, ox + lw / 2, oy + h, lw * 1.1); }
      } X += lw + gap * sx;
    }
    return natural * sy;
  };

  const band = (g, text, y, h, back, front, dir, k) => {
    if (h < 1 || !text) return; g.fillStyle = back; g.fillRect(0, y, W, h); g.fillStyle = front;
    const s = h * k, tw = letters(g, text, 0, 0, 0, s), a = s * 0.95, cell = tw + s * 1.1 + a * 3 + s * 0.6, run = ((t * H * 0.05 * dir) % cell + cell) % cell, turn = swarmEase((t * 0.25 % 1) * 5) + Math.floor(t * 0.25);
    for (let x = run - cell; x < W; x += cell) { letters(g, text, x, y + (h - s) / 2, tw, s); for (let i = 0; i < 3; i++) { g.save(); g.translate(x + tw + s * 1.1 + a * (i + 0.2), y + h / 2); g.rotate(-dir * turn * Math.PI / 2 + (dir > 0 ? 0 : Math.PI)); const q = s * 0.36; swarmPath(g, [[q, -q], [q, q * 0.75], [q * 0.35, q * 0.1], [-q * 0.65, q * 1.1], [-q * 1.1, q * 0.65], [-q * 0.1, -q * 0.35], [-q * 0.75, -q]]); g.fill(); g.restore(); } }
  };

  const ink = (g, L, C) => {
    // beads of ink add up in a small field; where it is thick they join
    const N = 170, [bx, by, R] = L.blob, span = R * (1.55 + opt.roam * 0.35) * Math.sqrt(opt.size); if (blot.width !== N) { blot.width = blot.height = N; blotImg = bctx.createImageData(N, N); }
    if (!grain) { grain = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = (s, o) => { const X = x / s, Y = y / s, i = Math.floor(X), j = Math.floor(Y), a = swarmEase(X - i), b = swarmEase(Y - j), h = (p, q) => swarmHash(p * 3.7 + q * 57.3 + o); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; }; grain[y * N + x] = v(17, 1) * 0.62 + v(6, 9) * 0.2 + swarmHash(x + y * 211) * 0.18; } }
    const f = new Float32Array(N * N), n = Math.round(46 * opt.amount), big = N * 0.05 / Math.sqrt(Math.max(1, opt.amount));
    for (let i = 0; i < n; i++) { const c = i % 4, q = t * 0.32 - (i >> 2) * 0.24 - (i % 9 ? 0 : 1.4), p = road(q, c + opt.seed, bx, by, span * 0.74, span * 0.7), j = span * 0.2, [px, py] = push(p[0] + (swarmHash(i * 3.1) - 0.5) * j, p[1] + (swarmHash(i * 5.3) - 0.5) * j, 0.8), r = big * (0.75 + 0.55 * swarmHash(i + opt.seed)) * (0.9 + 0.12 * Math.sin(t + i)), x = (px - bx) / span * N / 2 + N / 2, y = (py - by) / span * N / 2 + N / 2, R2 = r * 1.75;
      for (let Y = Math.max(0, Math.ceil(y - R2)); Y < Math.min(N, y + R2); Y++) for (let X = Math.max(0, Math.ceil(x - R2)); X < Math.min(N, x + R2); X++) { const d = 1 - ((X - x) ** 2 + (Y - y) ** 2) / (R2 * R2); if (d > 0) f[Y * N + X] += d * d; } }
    const d = blotImg.data, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = rgb(C.B), b = rgb(C.P);
    for (let i = 0; i < f.length; i++) { const v = f[i], e = swarmClamp((v - 0.42) * 9), k = v > 0.62 ? swarmClamp((grain[i] - 0.43 - Math.max(0, v - 2.6) * 0.1) * 14) * swarmClamp((v - 0.62) * 9) : 0; d[i * 4] = a[0] + (b[0] - a[0]) * k; d[i * 4 + 1] = a[1] + (b[1] - a[1]) * k; d[i * 4 + 2] = a[2] + (b[2] - a[2]) * k; d[i * 4 + 3] = e * 255; }
    bctx.putImageData(blotImg, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(blot, bx - span, by - span, span * 2, span * 2);
  };

  const render = dt => {
    const c = Array.isArray(opt.palette) ? opt.palette : SWARM_PALETTES[opt.palette] || SWARM_PALETTES.night, C = { P: opt.paper || c[0], L: c[1], A: c[2] || c[1], B: c[3] || c[2] || c[1] }, g = ctx, L = layout(), u = L.r / 60, has = k => opt.stamps.includes(k);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = C.P; g.fillRect(0, 0, W, H);
    // letters
    const n = opt.lines.length; if (n) {
      const [x, y, w, h] = L.head, gap = h * 0.045, wide = opt.lines.map(s => letters(g, s, 0, 0, 0, 1)), lh = Math.min((h - gap * (n - 1)) / n, w / Math.max(...wide) * 1.7), all = lh * n + gap * (n - 1);
      opt.lines.forEach((s, i) => { g.fillStyle = i < n / 2 ? C.A : C.L; const lw = Math.min(w, wide[i] * lh * 1.12); letters(g, s, x + (w - lw) / 2, y + (h - all) / 2 + i * (lh + gap), lw, lh, i + 1); });
    }
    // ornaments
    slots = []; const font = (s, weight = 700) => `${weight} ${s}px ${family}`;
    opt.ornaments.slice(0, L.at.length).forEach((id, i) => {
      if (!SWARM_DRAW[id]) return; const [hx, hy] = L.at[i], [x, y] = push(hx, hy, 0), k = kicks[id] || 0; slots.push({ id, x, y, r: L.r }); kicks[id] = Math.max(0, k - dt * 1.4);
      g.save(); g.translate(x, y); g.scale(L.r, L.r); SWARM_DRAW[id](g, { ...C, t, n: i, kick: swarmEase(k), mx: mouse ? (mouse.x - x) / L.r / 3 : Math.sin(t * 0.5) * 2, my: mouse ? (mouse.y - y) / L.r / 3 : Math.sin(t * 0.37), word: opt.word || ' ', button: opt.button || ' ', font, white: '#ffffff', link: '#1a3be0' }); g.restore();
    });
    const wide = 0.35 + opt.roam * 0.65, m = Math.min(W, H);
    if (has('ink')) ink(g, L, C);
    // diamonds, half one ink and half the other
    if (has('diamonds')) { const N = Math.round(26 * opt.amount); for (let i = 0; i < N; i++) { const p = road(t * 0.3 - i * 0.075, 1 + opt.seed, W * 0.74, H * (L.tall ? 0.24 : 0.3), W * 0.27 * wide, H * 0.24 * wide), j = swarmHash(i) - 0.5, [x, y] = push(p[0] + j * m * 0.16, p[1] + (swarmHash(i + 50) - 0.5) * m * 0.16), s = 9.5 * u * (0.8 + 0.4 * Math.sin(t * 2 + i)), f = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 0.8); g.fillStyle = C.A; swarmPath(g, [[x, y - s], [x + s, y], [x, y + s], [x - s, y]]); g.fill(); g.fillStyle = C.B; swarmPath(g, [[x, y - s], [x + s * (f * 2 - 1), y], [x, y + s], [x - s, y]]); g.fill(); } }
    // squares, snapped to a grid so they hop
    if (has('squares')) { const N = Math.round(96 * opt.amount), q = 7.4 * u; g.fillStyle = C.A; for (let i = 0; i < N; i++) { const arm = i % 3, p = road(t * 0.26 - (i / N) * 2.4, arm * 0.13 + 3 + opt.seed, W * (L.tall ? 0.74 : 0.72), H * (L.tall ? 0.44 : 0.56), W * 0.25 * wide, H * 0.15 * wide), sp = m * 0.07, [x, y] = push(p[0] + (swarmHash(i * 1.7) + swarmHash(i + 30) - 1) * sp, p[1] + (swarmHash(i * 2.3) + swarmHash(i + 90) - 1) * sp), s = i % 7 ? q * 0.92 : q * 0.6; g.fillRect(Math.round(x / q) * q, Math.round(y / q) * q, s, s); } }
    // soft-footed dots
    if (has('dots')) { const N = Math.round(20 * opt.amount); g.fillStyle = C.A; for (let i = 0; i < N; i++) { const p = road(t * 0.34 - i * 0.05, 5 + opt.seed, W * (L.tall ? 0.17 : 0.24), H * (L.tall ? 0.42 : 0.5), W * 0.16 * wide, H * 0.17 * wide), a = i * 2.4, r = Math.sqrt(i / N) * m * 0.125 * (0.7 + 0.3 * Math.sin(t * 0.8)), [x, y] = push(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r); swarmDot(g, x, y, (i % 5 ? 9.5 : 6.5) * u); } }
    band(g, opt.ticker, L.band[0], L.band[1], C.B, C.L, 1, 0.42); band(g, opt.ticker2, L.band[0] + L.band[1], L.band[2], C.L, C.B, -1, 0.42);
    // arrows chase the pointer, or drift around the ink
    if (has('arrows')) { const N = Math.round(16 * opt.amount); while (arrows.length < N) arrows.push({ x: L.blob[0], y: L.blob[1], vx: 0, vy: 0 }); arrows.length = N; arrows.forEach((b, i) => { const p = road(t * 0.4 - i * 0.21, 7 + opt.seed, ...(mouse ? [mouse.x, mouse.y, m * 0.13, m * 0.11] : [L.blob[0], L.blob[1] + L.blob[2] * 0.4, L.blob[2] * 1.9 * wide, L.blob[2] * 0.9])), k = 5 + 7 * swarmHash(i); b.vx += ((p[0] - b.x) * k - b.vx * 4.6) * dt; b.vy += ((p[1] - b.y) * k - b.vy * 4.6) * dt; b.x += b.vx * dt; b.y += b.vy * dt; const [x, y] = push(b.x + (swarmHash(i * 7.7) - 0.5) * m * 0.12, b.y + (swarmHash(i * 3.9) - 0.5) * m * 0.12, 0), s = 26 * u; g.fillStyle = C.B; swarmArrow(g, x + s * 0.13, y + s * 0.07, s); g.fill(); g.fillStyle = C.A; swarmArrow(g, x, y, s); g.fill(); }); }
  };

  const draw = now => {
    raf = requestAnimationFrame(draw);
    if (!visible || !W || !H) { last = now; return; }
    if (now - shown < 1000 / Math.max(1, opt.fps) - 4 && !dirty) return;
    const dt = Math.min((now - last) / 1000 || 0, 0.05), moving = running && opt.speed > 0; last = shown = now;
    if (!moving && !dirty) return; // nothing changed, keep the last frame
    dirty = false; const s = moving ? dt * opt.speed * (reduce ? 0.15 : 1) : 0; t += s;
    for (const r of rings) r.age += s; rings = rings.filter(r => r.age < 2.4);
    if (opt.pulse > 0 && (nextRing -= s) < 0) { nextRing = 7 - opt.pulse * 4 + swarmHash(t) * 2; rings.push({ x: W * (0.2 + 0.6 * swarmHash(t + 1)), y: H * (0.15 + 0.5 * swarmHash(t + 2)), age: 0, k: opt.pulse }); }
    render(s);
  };
  raf = requestAnimationFrame(draw);
  if (document.fonts) document.fonts.ready.then(() => { dirty = true; });

  return {
    set(next) { const r = opt.resolution; Object.assign(opt, next); dirty = true; if (opt.resolution !== r) fit(); },
    pause() { running = false; },
    play() { running = true; },
    get paused() { return !running; },
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      removeEventListener('pointermove', onMove); removeEventListener('pointerdown', onDown); document.removeEventListener('pointerleave', onLeave);
    }
  };
}
