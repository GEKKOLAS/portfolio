/* eslint-disable -- vendored as-is from the UI library */
// Janus, from the UI library. Dependency-free.

// Janus — one mask with two faces: a porcelain fox and the red skull under it.
// The golden crack between them follows the pointer. Ink lines and flat shades,
// flowers, loose hair and one big word. Plain Canvas 2D, no dependencies.

// [ground, porcelain, ink, lacquer, gold, second flower]
const JANUS_PALETTES = {
  warning: ['#050506', '#ece8dc', '#1b2236', '#c31d2e', '#f0b63c', '#cdb48a'],
  jade: ['#04080a', '#e6efe6', '#122b2e', '#0f9a78', '#f2c14e', '#8fb8a4'],
  plum: ['#08040c', '#f0e6ee', '#291a3d', '#a3279b', '#ffc76b', '#c79bc4'],
  paper: ['#e9e3d6', '#fbf8f0', '#16161c', '#d0262c', '#d99a1e', '#b9a98a']
};

const JANUS_TAU = Math.PI * 2;
const janusHash = n => { const s = Math.sin(n * 103.7 + 8.3) * 43758.5453; return s - Math.floor(s); };
const janusClamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const janusEase = x => { x = janusClamp(x); return x * x * (3 - 2 * x); };
const janusMix = (a, b, k) => { const p = i => { const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16); return Math.round(x + (y - x) * k).toString(16).padStart(2, '0'); }; return '#' + p(1) + p(3) + p(5); };
const janusFade = (c, a) => c + Math.round(janusClamp(a) * 255).toString(16).padStart(2, '0');

// Half of the mask, from the middle of the forehead round the ear to the chin. The other half is its mirror.
const JANUS_EDGE = [[0.07, -0.41, 0.1, -0.43, 0.135, -0.465], [0.17, -0.6, 0.25, -0.73, 0.345, -0.84], [0.39, -0.68, 0.43, -0.5, 0.415, -0.335], [0.455, -0.23, 0.475, -0.11, 0.45, 0], [0.43, 0.11, 0.34, 0.2, 0.25, 0.275], [0.185, 0.335, 0.165, 0.45, 0.085, 0.495], [0.05, 0.512, 0.02, 0.515, 0, 0.515]];
const janusShape = (() => {
  let full = null; return () => {
    if (full) return full; full = new Path2D(); full.moveTo(0, -0.4); for (const c of JANUS_EDGE) full.bezierCurveTo(...c);
    const back = []; let from = [0, -0.4]; for (const c of JANUS_EDGE) { back.push([c[2], c[3], c[0], c[1], from[0], from[1]]); from = [c[4], c[5]]; } back.reverse().forEach(c => full.bezierCurveTo(-c[0], c[1], -c[2], c[3], -c[4], c[5])); full.closePath(); return full;
  };
})();

export function createJanus(canvas, options = {}) {
  const opt = {
    palette: 'warning',  // warning, jade, plum, paper, or six '#rrggbb' colours
    x: 0.5, y: 0.46,     // middle of the mask, as fractions of the canvas
    size: 1,             // size of the mask
    word: 'BEWARE',      // the big word behind it, '' to remove
    split: 0.5,          // where the crack rests, from 0 (all porcelain) to 1 (all skull)
    follow: 0.8,         // how far the crack and the eyes go after the pointer, 0–1
    flowers: 1,          // how many flowers, 0–1.5
    hair: 1,             // how much loose hair, 0–1.5
    petals: 1,           // petals drifting down, 0–3
    wind: 0.5,           // how much everything sways, 0–1
    glitch: 0.5,         // how often the word breaks up, 0–1
    font: '',            // font for the word; empty uses a heavy condensed one, or the nearest the visitor has
    speed: 1, seed: 1, fps: 60, resolution: 2,
    ...options
  };
  const g = canvas.getContext('2d'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, raf = 0, last = 0, shown = 0, t = 3, visible = true, running = true, dirty = true;
  let mouse = null, lx = 0, ly = 0, cut = null, gust = 0, flare = 0, burst = 0, blink = 0, nextBurst = 4, sprites = null, spriteKey = '', loose = [], drop = 0;

  const fit = () => { const r = canvas.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, opt.resolution); W = r.width; H = r.height; const w = Math.max(1, Math.round(W * dpr)), h = Math.max(1, Math.round(H * dpr)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } dirty = true; };
  const ro = new ResizeObserver(fit); ro.observe(canvas); fit();
  const io = new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; }); io.observe(canvas);
  const scene = () => { const u = Math.min(H * 0.6, W * 0.66) * opt.size; return { u, ox: W * opt.x, oy: H * opt.y + u * 0.1 }; }; // one unit is about three quarters of the mask
  const at = e => { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = scene(); return x > 0 && y > 0 && x < r.width && y < r.height ? { x: (x - s.ox) / s.u, y: (y - s.oy) / s.u } : null; };
  const onMove = e => { const p = at(e); if (p && mouse) gust = janusClamp(gust + (p.x - mouse.x) * 1.4, -1.6, 1.6); mouse = p; };
  const onDown = e => { const p = at(e); if (!p) return; mouse = p; flare = 1; burst = 1; drop += 16; };
  const onLeave = () => { mouse = null; };
  addEventListener('pointermove', onMove); addEventListener('pointerdown', onDown); document.addEventListener('pointerleave', onLeave);
  const R = n => janusHash(n + opt.seed * 19.1);

  // A tapering stroke through points [x, y, half width]; returns its outline
  const stroke = pts => {
    const P = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < 7; k++) { const s = k / 7; P.push([0, 1, 2].map(q => b[q] + 0.5 * s * (c[q] - a[q] + s * (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q] + s * (3 * (b[q] - c[q]) + d[q] - a[q]))))); } } P.push(pts[pts.length - 1]);
    const L = [], M = []; P.forEach(([x, y, w], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; L.push([x - dy / l * w, y + dx / l * w]); M.push([x + dy / l * w, y - dx / l * w]); });
    const p = new Path2D(); L.concat(M.reverse()).forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p;
  };
  const mark = (c, pts) => { g.fillStyle = c; g.fill(stroke(pts)); };
  const curve = (c, w, ...a) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 6) g.bezierCurveTo(a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4], a[i + 5]); g.stroke(); };
  const patch = (c, ...a) => { g.fillStyle = c; g.beginPath(); g.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 6) g.bezierCurveTo(a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4], a[i + 5]); g.closePath(); g.fill(); };
  const both = fn => { for (const q of [-1, 1]) { g.save(); g.scale(q, 1); fn(q); g.restore(); } };

  // Flowers are drawn once and kept as small pictures
  const grow = C => {
    const px = Math.round(Math.min(260, Math.max(90, scene().u * 0.3 * dpr)) / 20) * 20, key = C.join('') + px + opt.seed; if (key === spriteKey) return; spriteKey = key; sprites = [];
    [[C[1], 0], [C[2], 1], [C[5], 0], [C[3], 1], [C[1], 1], [C[2], 2], [C[5], 2]].forEach(([c, kind], n) => {
      const cv = document.createElement('canvas'), k = cv.getContext('2d'); cv.width = cv.height = px; k.translate(px / 2, px / 2); k.scale(px * 0.47, px * 0.47); k.lineJoin = 'round'; const dark = c === C[2], line = dark ? janusMix(C[2], C[1], 0.42) : C[2], deep = janusMix(c, dark ? '#000000' : C[2], dark ? 0.5 : 0.42), pale = janusMix(c, '#ffffff', dark ? 0.14 : 0.35), r = i => janusHash(i + n * 51 + opt.seed);
      const petal = (a, len, w, notch) => { k.save(); k.rotate(a); k.beginPath(); k.moveTo(0, 0); k.bezierCurveTo(-w * 1.1, -len * 0.25, -w * 1.15, -len * 0.95, -w * 0.3, -len); k.quadraticCurveTo(0, -len * (1 - notch), w * 0.34, -len * 0.98); k.bezierCurveTo(w * 1.2, -len * 0.9, w, -len * 0.25, 0, 0); k.closePath(); const f = k.createLinearGradient(0, 0, 0, -len); f.addColorStop(0, deep); f.addColorStop(0.42, deep); f.addColorStop(0.5, c); f.addColorStop(0.86, c); f.addColorStop(0.9, pale); k.fillStyle = f; k.fill(); k.strokeStyle = line; k.lineWidth = 0.024; k.stroke(); k.lineWidth = 0.011; k.beginPath(); for (let i = -1; i <= 1; i++) { k.moveTo(i * w * 0.12, -len * 0.4); k.lineTo(i * w * 0.34, -len * (0.72 - Math.abs(i) * 0.08)); } k.stroke(); k.restore(); };
      if (kind === 2) { for (let i = 0; i < 5; i++) petal(i / 5 * JANUS_TAU + 0.2, 0.9, 0.36, 0.16); k.fillStyle = C[4]; for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.05 * Math.sqrt(i); k.beginPath(); k.arc(Math.cos(a) * q * 1.4, Math.sin(a) * q * 1.4, 0.05, 0, 7); k.fill(); k.strokeStyle = line; k.lineWidth = 0.012; k.stroke(); } }
      else { const rows = kind ? [[7, 1, 0.5], [6, 0.8, 0.44], [5, 0.6, 0.37], [4, 0.42, 0.28], [3, 0.27, 0.2]] : [[9, 1, 0.36], [8, 0.82, 0.34], [7, 0.62, 0.28], [6, 0.43, 0.22]]; rows.forEach(([m, len, w], j) => { for (let i = 0; i < m; i++) petal((i + j * 0.45) / m * JANUS_TAU + r(i + j * 9) * 0.25, len * (0.93 + 0.12 * r(i * 3 + j)), w, 0.05 + 0.08 * r(i + j)); });
        if (kind) { k.strokeStyle = line; k.lineWidth = 0.03; k.beginPath(); for (let i = 0; i < 26; i++) { const a = i * 0.42, q = 0.012 * i * 0.55; k.lineTo(Math.cos(a) * q, Math.sin(a) * q); } k.stroke(); } else { for (let i = 0; i < 14; i++) { const a = i * 2.4, q = 0.045 * Math.sqrt(i); k.fillStyle = C[4]; k.beginPath(); k.arc(Math.cos(a) * q, Math.sin(a) * q, 0.03, 0, 7); k.fill(); } } }
      sprites.push(cv);
    });
  };

  const sway = (n, k) => (Math.sin(t * 0.9 + n * 1.7) * 0.5 + Math.sin(t * 0.53 + n * 0.9) * 0.5) * opt.wind * k + gust * k * 0.9;
  const strands = (C, side) => {
    const fair = side > 0, base = fair ? janusMix(C[1], C[5], 0.16) : janusMix(C[2], C[1], 0.05), line = fair ? C[2] : janusMix(C[2], '#000000', 0.6), shine = fair ? '#ffffff' : janusMix(C[2], C[1], 0.42), shade = fair ? janusMix(C[1], C[2], 0.28) : janusMix(C[2], '#000000', 0.4), n = Math.round(46 * opt.hair);
    for (let j = 0; j < n; j++) {
      const i = j + (fair ? 100 : 0), k = ((j * 0.618) % 1), y0 = -0.3 + k * 0.52, a = -0.5 + k * 1.15 + (R(i) - 0.5) * 0.7, len = (0.5 + 0.55 * R(i + 5)) * (1.08 - 0.25 * k), w = 0.005 + 0.0115 * R(i + 3) * R(i + 4) * 2, s = sway(i * 0.21, 0.13), fall = 0.16 + 0.3 * R(i + 9), flick = (R(i + 13) - 0.62) * 0.34, x0 = 0.36 - Math.max(0, k - 0.45) * 0.32, cx = Math.cos(a), cy = Math.sin(a);
      const at = (q, sag, sw) => [x0 + cx * len * q + s * side * sw, y0 + cy * len * q + sag + s * 0.12 * sw], A = at(0, 0, 0), B = at(0.3, fall * 0.1, 0.15), D = at(0.62, fall * 0.48, 0.55), E = at(0.86, fall * 0.95, 0.95), F = at(1.04, fall * 1.25 + flick, 1.4), p = [[...A, w * 0.9], [...B, w * 1.15], [...D, w], [...E, w * 0.62], [...F, 0.0006]].map(([x, y, q]) => [x * side, y, q]);
      const path = stroke(p); g.fillStyle = j % 3 ? base : shade; g.fill(path); g.strokeStyle = line; g.lineWidth = 0.0032; g.stroke(path); if (w > 0.007) { g.globalAlpha = fair ? 0.9 : 0.7; mark(shine, [[p[1][0], p[1][1] - w * 0.35, 0.0004], [p[2][0], p[2][1] - w * 0.35, w * 0.2], [p[3][0], p[3][1] - w * 0.15, 0.0004]]); g.globalAlpha = 1; }
    }
  };

  const porcelain = C => {
    const ink = C[2], base = C[1], shade = janusMix(base, ink, 0.2), deep = janusMix(base, ink, 0.4), red = C[3], px = lx * 0.016, py = ly * 0.012;
    g.fillStyle = base; g.fillRect(-1, -1, 2, 2);
    both(q => {
      // the side away from the light, under the brow, and beside the muzzle
      if (q < 0) patch(shade, 0.47, -0.34, 0.3, -0.24, 0.34, 0.06, 0.2, 0.17, 0.13, 0.24, 0.12, 0.4, 0.05, 0.53, 0.3, 0.53, 0.5, 0.2, 0.5, -0.2); else patch(shade, 0.48, -0.2, 0.43, -0.05, 0.4, 0.1, 0.26, 0.19, 0.17, 0.27, 0.15, 0.42, 0.06, 0.53, 0.3, 0.55, 0.5, 0.2, 0.48, -0.2);
      patch(shade, 0.055, -0.02, 0.09, -0.1, 0.2, -0.17, 0.33, -0.165, 0.22, -0.13, 0.11, -0.05, 0.085, 0.05); patch(shade, 0.03 + px * q, 0.06, 0.07, 0.12, 0.07, 0.2, 0.045 + px * q, 0.27, 0.1, 0.22, 0.13, 0.12, 0.085, 0.05);
      // ear
      patch(q < 0 ? janusMix(red, ink, 0.35) : red, 0.2, -0.455, 0.225, -0.57, 0.28, -0.69, 0.332, -0.765, 0.365, -0.62, 0.375, -0.5, 0.35, -0.36, 0.31, -0.41, 0.25, -0.445, 0.2, -0.455); for (let i = 0; i < 5; i++) mark(base, [[0.215 + i * 0.03, -0.425 + i * 0.016, 0.014], [0.24 + i * 0.026, -0.53 + i * 0.015, 0.009], [0.285 + i * 0.014, -0.63 + i * 0.035, 0.0006]]);
      // painted marks
      const m = (x, y) => [x + px * q * 0.6, y + py * 0.6]; mark(red, [[...m(0.13, -0.215), 0.004], [...m(0.165, -0.245), 0.0175], [...m(0.215, -0.262), 0.003]]);
      for (let i = 0; i < 3; i++) mark(red, [[0.445 - i * 0.022, 0.0 + i * 0.05, 0.011], [0.36 - i * 0.018, 0.032 + i * 0.047, 0.008], [0.255 + i * 0.002, 0.045 + i * 0.05, 0.0006]]);
      for (let i = 0; i < 3; i++) { g.fillStyle = ink; g.beginPath(); g.arc(0.085 + i * 0.026 + px * q, 0.3 - i * 0.012 + (i % 2) * 0.018, 0.0042, 0, 7); g.fill(); }
      curve(deep, 0.004, 0.3, -0.3, 0.2, -0.34, 0.12, -0.36, 0.06, -0.36); curve(deep, 0.003, 0.4, -0.25, 0.42, -0.17, 0.425, -0.1, 0.415, -0.05);
    });
    // forehead flower of flame
    g.save(); g.translate(px * 0.8, -0.235 + py * 0.8); mark(red, [[0, 0.055, 0.001], [0, 0.0, 0.016], [0, -0.1, 0.0006]]); both(() => { mark(red, [[0.004, 0.05, 0.001], [0.034, 0.0, 0.011], [0.046, -0.062, 0.0006]]); }); g.fillStyle = C[4]; g.beginPath(); g.arc(0, 0.075, 0.0085, 0, 7); g.fill(); g.restore();
    // light on the glaze
    g.globalAlpha = 0.9; patch('#ffffff', 0.06, -0.375, 0.13, -0.38, 0.19, -0.35, 0.235, -0.3, 0.18, -0.325, 0.12, -0.345, 0.06, -0.345); patch('#ffffff', 0.012 + px, 0.1, 0.03, 0.14, 0.03, 0.18, 0.014 + px, 0.225, 0.002, 0.18, 0.002, 0.14, 0.012 + px, 0.1); g.globalAlpha = 1;
    eyes(C, false, px, py);
    // nose and smile
    g.save(); g.translate(px * 1.5, py * 1.5); patch(ink, 0, 0.255, 0.035, 0.25, 0.055, 0.26, 0.05, 0.275, 0.04, 0.3, 0.015, 0.312, 0, 0.314, -0.015, 0.312, -0.04, 0.3, -0.05, 0.275, -0.055, 0.26, -0.035, 0.25, 0, 0.255); g.fillStyle = janusMix(ink, '#ffffff', 0.5); g.beginPath(); g.ellipse(0.014, 0.269, 0.014, 0.005, 0.1, 0, 7); g.fill();
    curve(ink, 0.006, 0, 0.312, 0, 0.33, 0, 0.34, 0, 0.352); both(() => { mark(ink, [[0, 0.352, 0.003], [0.05, 0.388, 0.0055], [0.115, 0.378, 0.0045], [0.19, 0.315, 0.0007]]); }); patch(red, -0.035, 0.384, -0.01, 0.376, 0.01, 0.376, 0.035, 0.384, 0.02, 0.404, -0.02, 0.404, -0.035, 0.384); g.restore();
  };

  const eyes = (C, skull, px, py) => both(q => {
    const ink = C[2], black = janusMix(ink, '#000000', 0.75), open = (1 - blink) * (1 + flare * 0.18), ex = 0.212 + px * q, ey = -0.03 + py, vx = lx * q;
    if (skull) {
      g.save(); g.translate(0.205 + px * q * 0.5, -0.028 + py * 0.5); g.rotate(-0.32); g.fillStyle = janusMix(C[3], '#ffffff', 0.34); g.beginPath(); g.ellipse(0.004, 0.006, 0.142, 0.116, 0, 0, 7); g.fill(); g.fillStyle = black; g.beginPath(); g.ellipse(0, 0, 0.136, 0.11, 0, 0, 7); g.fill(); g.restore();
      const x = ex + vx * 0.034, y = ey + ly * 0.026, r = 0.036 * (1 + flare * 0.35) * (0.4 + 0.6 * open), f = g.createRadialGradient(x, y, 0, x, y, r * 3.2); f.addColorStop(0, janusFade(C[3], 0.85)); f.addColorStop(1, janusFade(C[3], 0)); g.fillStyle = f; g.beginPath(); g.arc(x, y, r * 3.2, 0, 7); g.fill(); g.fillStyle = janusMix(C[3], '#ffffff', 0.18); g.beginPath(); g.ellipse(x, y, r, r * Math.max(0.08, open), 0, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, r * 0.42, r * 0.42 * Math.max(0.1, open), 0, 0, 7); g.fill(); return;
    }
    const lid = new Path2D(), k = Math.max(0.04, open); lid.moveTo(0.082 + px * q, 0.04 + py); lid.bezierCurveTo(0.13 + px * q, -0.03 - 0.035 * k + py, 0.24 + px * q, -0.075 - 0.052 * k + py, 0.362 + px * q, -0.118 + py); lid.bezierCurveTo(0.32 + px * q, -0.075 + 0.06 * k + py, 0.21 + px * q, 0 + 0.058 * k + py, 0.082 + px * q, 0.04 + py);
    g.fillStyle = black; g.fill(lid); g.save(); g.clip(lid); const x = ex + vx * 0.05, y = ey + 0.008 + ly * 0.02, r = 0.058, f = g.createRadialGradient(x, y + 0.02, 0.004, x, y, r); f.addColorStop(0, '#ffffff'); f.addColorStop(0.35, C[4]); f.addColorStop(0.85, janusMix(C[4], C[3], 0.45)); f.addColorStop(1, ink); g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = janusFade(ink, 0.5); g.lineWidth = 0.0024; g.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * JANUS_TAU; g.moveTo(x + Math.cos(a) * 0.026, y + Math.sin(a) * 0.026); g.lineTo(x + Math.cos(a) * 0.05, y + Math.sin(a) * 0.05); } g.stroke(); g.fillStyle = black; g.beginPath(); g.ellipse(x, y, 0.013 + flare * 0.01, 0.034, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 0.019 * q, y - 0.02, 0.0105, 0, 7); g.fill(); g.beginPath(); g.arc(x + 0.02 * q, y + 0.018, 0.005, 0, 7); g.fill(); g.restore();
    const m = (a, b) => [a + px * q, b + py]; mark(ink, [[...m(0.07, 0.052), 0.002], [...m(0.125, -0.022 - 0.022 * k), 0.0095], [...m(0.235, -0.075 - 0.03 * k), 0.013], [...m(0.35, -0.122), 0.011], [...m(0.43, -0.185), 0.0006]]); mark(ink, [[...m(0.3, -0.115), 0.006], [...m(0.37, -0.125), 0.006], [...m(0.425, -0.14), 0.0005]]); mark(C[3], [[...m(0.15, 0.055), 0.0008], [...m(0.24, 0.032), 0.007], [...m(0.345, -0.065), 0.006], [...m(0.4, -0.125), 0.0006]]);
  });

  const skull = C => {
    const ink = C[2], red = C[3], dark = janusMix(red, '#000000', 0.45), deep = janusMix(red, '#000000', 0.72), lit = janusMix(red, '#ffffff', 0.3), black = janusMix(ink, '#000000', 0.7), px = lx * 0.016, py = ly * 0.012, bone = janusMix(C[1], C[5], 0.12);
    g.fillStyle = red; g.fillRect(-1, -1, 2, 2);
    both(q => {
      patch(dark, 0.48, -0.34, 0.4, -0.25, 0.39, -0.14, 0.4, -0.02, 0.36, 0.08, 0.28, 0.12, 0.22, 0.2, 0.18, 0.28, 0.14, 0.4, 0.08, 0.53, 0.3, 0.53, 0.52, 0.2, 0.5, -0.2); patch(deep, 0.33, 0.09, 0.27, 0.085, 0.2, 0.115, 0.14, 0.17, 0.2, 0.17, 0.27, 0.19, 0.285, 0.2, 0.32, 0.17, 0.34, 0.12, 0.33, 0.09);
      patch(dark, 0.06, -0.06, 0.09, -0.15, 0.2, -0.2, 0.34, -0.19, 0.24, -0.15, 0.12, -0.1, 0.09, 0.04, 0.07, 0.02, 0.06, -0.02, 0.06, -0.06);
      patch(black, 0.19, -0.45, 0.215, -0.58, 0.275, -0.7, 0.335, -0.78, 0.375, -0.62, 0.385, -0.5, 0.355, -0.35, 0.31, -0.41, 0.25, -0.44, 0.19, -0.45); for (let i = 0; i < 4; i++) mark(dark, [[0.225 + i * 0.033, -0.42 + i * 0.018, 0.009], [0.255 + i * 0.026, -0.54 + i * 0.02, 0.006], [0.305 + i * 0.01, -0.66 + i * 0.05, 0.0006]]);
      // cheekbone and brow catch the light
      mark(lit, [[0.115, 0.1, 0.001], [0.2, 0.108, 0.007], [0.33, 0.055, 0.006], [0.385, -0.03, 0.0008]]); mark(lit, [[0.09, -0.155, 0.0008], [0.17, -0.218, 0.006], [0.3, -0.222, 0.004], [0.36, -0.19, 0.0006]]); mark(lit, [[0.045, -0.355, 0.0008], [0.11, -0.365, 0.007], [0.19, -0.335, 0.0008]]);
      // old cracks
      g.strokeStyle = deep; g.lineJoin = 'round'; for (const c of [[[0.17, -0.4], [0.15, -0.345], [0.175, -0.315], [0.15, -0.27], [0.165, -0.235]], [[0.37, -0.24], [0.335, -0.255], [0.315, -0.235]], [[0.15, -0.345], [0.11, -0.325], [0.1, -0.29]], [[0.42, 0.02], [0.37, 0.035], [0.355, 0.075]]]) { g.lineWidth = 0.0055; g.beginPath(); c.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); }
    });
    eyes(C, true, px, py);
    g.save(); g.translate(px * 1.2, py * 1.2); both(() => { patch(black, 0.006, 0.145, 0.03, 0.15, 0.062, 0.22, 0.058, 0.262, 0.05, 0.282, 0.028, 0.275, 0.01, 0.245, 0.004, 0.21, 0.004, 0.17, 0.006, 0.145); mark(lit, [[0.04, 0.135, 0.0006], [0.07, 0.2, 0.0045], [0.072, 0.262, 0.0006]]); });
    both(() => {
      const top = k => [0.315 * k, 0.335 + 0.03 * Math.sin(k * 2.2) - 0.185 * k * k * k], gap = k => 0.052 * (1 - k * 0.55) + 0.012 * flare;
      g.fillStyle = black; g.beginPath(); for (let i = 0; i <= 14; i++) { const [x, y] = top(i / 14); g.lineTo(x, y - 0.012); } for (let i = 14; i >= 0; i--) { const [x, y] = top(i / 14); g.lineTo(x * 0.985, y + gap(i / 14) + 0.055 * (1 - i / 22)); } g.closePath(); g.fill();
      for (const up of [0, 1]) for (let i = 0; i < 8; i++) { const a = (i + 0.06) / 8.2, b = (i + 0.96) / 8.2, [x0, y0] = top(a), [x1, y1] = top(b), fang = i === 2, l = (up ? 0.056 : 0.046) * (1 - i * 0.065) * (fang ? 1.65 : 1), d = up ? 1 : -1, e = up ? -0.008 : gap((a + b) / 2) + 0.05 * (1 - i / 14), mx = (x0 + x1) / 2, my = (y0 + y1) / 2; g.beginPath(); g.moveTo(x0, y0 + e); g.quadraticCurveTo(x0 + (fang ? 0.006 : -0.001), y0 + e + d * l * 0.8, mx, my + e + d * l); g.quadraticCurveTo(x1 - (fang ? 0.006 : -0.001), y1 + e + d * l * 0.8, x1, y1 + e); g.quadraticCurveTo(mx, my + e - d * 0.01, x0, y0 + e); g.fillStyle = i > 4 ? janusMix(bone, ink, 0.3) : bone; g.fill(); g.strokeStyle = black; g.lineWidth = 0.0042; g.stroke(); g.strokeStyle = janusMix(bone, ink, 0.45); g.lineWidth = 0.0022; g.beginPath(); g.moveTo(mx + 0.004, my + e + d * 0.006); g.lineTo(mx + 0.005, my + e + d * l * 0.55); g.stroke(); }
    }); g.restore();
  };

  const crack = s => {
    const p = [], n = 21; let d = 1, x = 0; for (let i = 0; i <= n; i++) { if (R(i + 320) > 0.3) d = -d; x = x * 0.55 + d * (0.006 + 0.036 * R(i + 300)); p.push([s + x + lx * 0.016, -0.95 + (i + (R(i + 340) - 0.5) * 0.85) / n * 1.6]); } return p;
  };

  const mask = C => {
    const shape = janusShape(), s = (cut - 0.5) * 1.06, line = crack(s), ink = janusMix(C[2], '#000000', 0.45), part = (fn, edge) => { g.save(); g.clip(shape); g.beginPath(); g.moveTo(edge, -1); line.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(edge, 1); g.closePath(); g.clip(); fn(C); g.restore(); };
    g.save(); g.translate(0.02, 0.028); g.fillStyle = janusFade(janusMix(C[2], '#000000', 0.7), 0.55); g.fill(shape); g.restore();
    part(skull, -1.2); part(porcelain, 1.2);
    g.save(); g.clip(shape);
    // shards at the break, then gold poured into it
    for (let i = 2; i < 20; i++) { const [x, y] = line[i], b = R(i + 400); if (b < 0.45) continue; const l = 0.03 + 0.075 * R(i + 420), a = (R(i + 440) - 0.5) * 1.5, q = R(i + 460) > 0.5 ? 1 : -1; g.strokeStyle = q > 0 ? C[4] : janusMix(C[3], '#000000', 0.6); g.lineWidth = 0.0036; g.beginPath(); g.moveTo(x, y); g.lineTo(x + q * l * 0.5, y + a * l * 0.4); g.lineTo(x + q * l, y + a * l); g.stroke(); }
    g.lineJoin = 'miter'; for (const [w, c] of [[0.018, ink], [0.0105, C[4]], [0.0032, janusMix(C[4], '#ffffff', 0.7)]]) { g.strokeStyle = c; g.lineWidth = w * (1 + flare * 0.5); g.beginPath(); line.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); } g.restore();
    g.strokeStyle = ink; g.lineWidth = 0.0095; g.lineJoin = 'round'; g.stroke(shape); g.save(); g.clip(shape); g.globalAlpha = 0.4; g.strokeStyle = '#ffffff'; g.lineWidth = 0.007; g.translate(0.006, 0.008); g.stroke(shape); g.restore();
  };

  const tassel = (C, q) => {
    const a = sway(q * 3, 0.24), x = q * 0.425, y = -0.3, n = 0.3, P = k => [x + Math.sin(a * k * 1.2) * n * k * 1.6 + q * 0.035 * k, y + n * k]; g.save(); g.strokeStyle = C[4]; g.lineWidth = 0.011; g.beginPath(); g.arc(x, y - 0.01, 0.024, 0, 7); g.stroke(); g.strokeStyle = C[3]; g.lineWidth = 0.008; g.beginPath(); for (let i = 0; i <= 10; i++) g.lineTo(...P(i / 10)); g.stroke();
    const [ex, ey] = P(1); g.translate(ex, ey); g.rotate(-a * 1.5); const ink = janusMix(C[2], '#000000', 0.45); g.fillStyle = C[4]; g.strokeStyle = ink; g.lineWidth = 0.005; g.beginPath(); g.arc(0, 0, 0.026, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-0.024, 0.004); g.lineTo(0.024, 0.004); g.moveTo(0, 0.006); g.lineTo(0, 0.024); g.stroke(); for (let i = 0; i < 9; i++) { const k = i / 8 - 0.5; mark(i % 2 ? C[3] : janusMix(C[3], '#000000', 0.3), [[k * 0.024, 0.026, 0.0035], [k * 0.05 - a * 0.03, 0.09, 0.0048], [k * 0.06 - a * 0.08, 0.165 + 0.02 * R(i), 0.0012]]); } g.fillStyle = C[4]; g.fillRect(-0.016, 0.026, 0.032, 0.013); g.restore();
  };

  // Where the flowers sit: a heavy bunch on one temple, a few on the other cheek
  const BED = [[-0.36, -0.36, 0.115, 0], [-0.25, -0.43, 0.088, 2], [-0.44, -0.22, 0.1, 1], [-0.47, -0.4, 0.084, 1], [-0.335, -0.235, 0.076, 4], [-0.155, -0.46, 0.06, 5], [-0.5, -0.09, 0.088, 0], [-0.42, -0.07, 0.056, 3], [-0.27, -0.335, 0.05, 6], [-0.56, -0.27, 0.062, 2], [-0.5, 0.05, 0.062, 1], [-0.2, -0.375, 0.038, 3], [-0.45, 0.07, 0.04, 6], [0.43, 0.17, 0.078, 1], [0.36, 0.25, 0.062, 0], [0.47, 0.08, 0.046, 6], [0.305, 0.32, 0.04, 3], [0.445, 0.265, 0.045, 2]];
  const flowers = C => { const n = Math.min(BED.length, Math.round(BED.length * opt.flowers)), order = BED.slice(0, n); order.slice().sort((a, b) => b[2] - a[2]).forEach(([x, y, r, k], i) => { const b = r * (1 + 0.025 * Math.sin(t * 0.8 + i * 1.3) + flare * 0.07) * Math.max(1, opt.flowers * 0.95), a = R(i) * 6 + sway(i, 0.09); for (const q of [0.9, 2.5]) { const d = q + R(i + 60) * 3 + a * 0.5; g.save(); g.translate(x, y); g.rotate(d); mark(janusMix(C[2], '#000000', 0.25), [[0, 0, 0.002], [r * 0.85, 0, r * 0.24], [r * 1.5, r * 0.1, 0.0005]]); g.strokeStyle = janusMix(C[2], C[1], 0.35); g.lineWidth = 0.003; g.beginPath(); g.moveTo(r * 0.6, 0); g.lineTo(r * 1.4, r * 0.08); g.stroke(); g.restore(); } g.save(); g.translate(x, y); g.rotate(a); g.drawImage(sprites[k], -b * 1.06, -b * 1.06, b * 2.12, b * 2.12); g.restore(); }); };

  const word = (C, ghost) => {
    const s = String(opt.word || '').toUpperCase(); if (!s) return; const top = 0.33, h = 0.3, w = 1.46, fam = opt.font || 'Anton, Impact, "Haettenschweiler", "Arial Narrow", "Roboto Condensed", sans-serif'; g.save(); g.font = `900 100px ${fam}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const m = g.measureText(s), tall = m.actualBoundingBoxAscent || 72, wide = (m.actualBoundingBoxRight || m.width) + (m.actualBoundingBoxLeft || 0), kx = w / wide, ky = h / tall, put = (dx, c, line) => { g.save(); g.translate(-w / 2 + dx, top + h); g.scale(kx, ky); g.translate(m.actualBoundingBoxLeft || 0, 0); if (line) { g.strokeStyle = c; g.lineWidth = line; g.strokeText(s, 0, 0); } else { g.fillStyle = c; g.fillText(s, 0, 0); } g.restore(); };
    const b = janusEase(burst); if (ghost) { if (b > 0.02) { g.globalAlpha = b * 0.9; for (let i = 0; i < 4; i++) { const k = Math.floor(t * 14) + i * 7, y = top + h * janusHash(k), d = h * (0.05 + 0.12 * janusHash(k + 3)); g.save(); g.beginPath(); g.rect(-2, y, 4, d); g.clip(); put((janusHash(k + 5) - 0.5) * 0.3 * b, i % 2 ? C[1] : C[3]); g.restore(); } } g.restore(); return; }
    if (b < 0.02) put(0, C[3]); else { for (let i = 0; i < 9; i++) { const k = Math.floor(t * 12) + i * 3, j = janusHash(k) > 0.55 ? (janusHash(k + 1) - 0.5) * 0.24 * b : 0; g.save(); g.beginPath(); g.rect(-2, top + h * i / 9 - 0.002, 4, h / 9 + 0.003); g.clip(); put(j + 0.02 * b, C[4]); put(j, C[3]); g.restore(); } }
    // worn print
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = janusFade(C[0], 0.16); for (let i = 0; i < 26; i++) g.fillRect(-0.8 + 1.6 * R(i + 700), top + h * R(i + 730), 0.02 + 0.16 * R(i + 760), 0.0026); g.restore();
  };

  const dots = C => {
    const step = 0.0265, far = 0.8, cx = 0, cy = -0.16; g.fillStyle = C[3]; g.beginPath(); for (let y = -far; y <= far; y += step) for (let x = -far; x <= far; x += step) { const i = Math.round(y / step) & 1, X = x + i * step / 2, d = Math.hypot(X, y), q = d / far + 0.05 * Math.sin(Math.atan2(y, X) * 3 + t * 0.25); if (q > 1 || q < 0.34) continue; const z = step * 0.56 * (1 - q) * (1.15 + flare * 0.5) + step * 0.1 * Math.sin(d * 16 - t * 1.4) * (1 - q); if (z > 0.0009) { g.moveTo(cx + X + z, cy + y); g.arc(cx + X, cy + y, z, 0, 7); } } g.globalAlpha = 0.5; g.fill(); g.globalAlpha = 1;
  };

  const render = dt => {
    const base = JANUS_PALETTES.warning, C = Array.isArray(opt.palette) ? base.map((c, i) => opt.palette[i] || c) : JANUS_PALETTES[opt.palette] || base, s = scene(); grow(C);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = C[0]; g.fillRect(0, 0, W, H);
    const halo = g.createRadialGradient(s.ox, s.oy, s.u * 0.1, s.ox, s.oy, s.u * 1.15); halo.addColorStop(0, janusFade(C[3], 0.3 + flare * 0.25)); halo.addColorStop(0.55, janusFade(C[2], 0.3)); halo.addColorStop(1, janusFade(C[2], 0)); g.fillStyle = halo; g.fillRect(0, 0, W, H);
    g.translate(s.ox, s.oy + Math.sin(t * 0.8) * s.u * 0.006); g.scale(s.u, s.u); g.lineCap = 'round';
    dots(C); g.save(); g.rotate(lx * 0.02); strands(C, -1); strands(C, 1); g.restore(); word(C, false); g.rotate(lx * 0.035 + Math.sin(t * 0.5) * 0.008);
    tassel(C, -1); tassel(C, 1); mask(C); flowers(C); word(C, true);
    // petals
    const want = opt.petals * 1.6 * dt; if (janusHash(t * 31) < want) drop += 1; while (drop >= 1 && loose.length < 90) { drop--; const q = Math.random(); loose.push({ x: -0.55 + q * 0.5, y: -0.45 + Math.random() * 0.5, vx: (Math.random() - 0.4) * 0.16, vy: 0.02 + Math.random() * 0.06 - flare * 0.12, a: q * 6, s: 0.014 + 0.018 * Math.random(), c: [C[1], C[3], C[5], C[3], C[2]][Math.floor(Math.random() * 5)], n: Math.random() * 9, age: 0 }); } if (drop >= 1) drop = 0;
    for (const p of loose) { p.age += dt; p.vy += (0.13 - p.vy) * dt * 0.8; p.vx += ((opt.wind * 0.12 + gust * 0.4) - p.vx) * dt * 0.7; p.x += (p.vx + Math.sin(t * 1.6 + p.n) * 0.05) * dt; p.y += p.vy * dt; g.save(); g.globalAlpha = janusClamp(p.age * 4) * janusClamp((9 - p.age) / 2); g.translate(p.x, p.y); g.rotate(p.a + t * 0.7 * (p.n > 4 ? 1 : -1)); g.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + p.n))); g.fillStyle = p.c; g.beginPath(); g.moveTo(0, p.s); g.bezierCurveTo(-p.s * 1.2, p.s * 0.2, -p.s * 0.7, -p.s, 0, -p.s * 0.75); g.bezierCurveTo(p.s * 0.7, -p.s, p.s * 1.2, p.s * 0.2, 0, p.s); g.fill(); g.strokeStyle = janusMix(C[2], p.c === C[2] ? C[1] : '#000000', 0.3); g.lineWidth = 0.0024; g.stroke(); g.restore(); } loose = loose.filter(p => p.age < 9);
  };

  const draw = now => {
    raf = requestAnimationFrame(draw);
    if (!visible || !W || !H) { last = now; return; }
    if (now - shown < 1000 / Math.max(1, opt.fps) - 4 && !dirty) return;
    const dt = Math.min((now - last) / 1000 || 0, 0.05), moving = running && opt.speed > 0; last = shown = now;
    if (!moving && !dirty) return; // nothing changed, keep the last frame
    dirty = false; const s = moving ? dt * opt.speed * (reduce ? 0.15 : 1) : 0, ease = 1 - Math.exp(-s * 4.5); t += s; if (cut === null) cut = opt.split;
    const far = mouse ? Math.max(0.45, Math.hypot(mouse.x, mouse.y)) : 1, gx = mouse ? mouse.x / far * opt.follow : Math.sin(t * 0.4) * 0.4, gy = mouse ? mouse.y / far * opt.follow : Math.sin(t * 0.29) * 0.3; lx += (gx - lx) * ease; ly += (gy - ly) * ease;
    const rest = opt.split + Math.sin(t * 0.33) * 0.035, goal = mouse && Math.abs(mouse.x) < 0.75 && Math.abs(mouse.y) < 0.95 ? rest + (janusClamp(mouse.x / 1.06 + 0.5, -0.02, 1.02) - rest) * opt.follow : rest; cut += (goal - cut) * (s ? ease : 1);
    gust *= Math.exp(-s * 1.8); flare = Math.max(0, flare - s * 0.8); burst = Math.max(0, burst - s * 1.5); if (opt.glitch > 0 && (nextBurst -= s) < 0) { nextBurst = 2 + 9 * (1 - opt.glitch) + 3 * janusHash(t); burst = Math.max(burst, 0.75); }
    const b = t % (3.7 + R(1)); blink = b < 0.16 ? Math.sin(b / 0.16 * Math.PI) : 0;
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
