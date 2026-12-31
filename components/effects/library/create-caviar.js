/* eslint-disable -- vendored as-is from the UI library */
// Caviar, from the UI library. Dependency-free.

/**
 * Caviar — words and figures piped out in layered beads, for web backgrounds.
 * Dependency-free, Canvas 2D. See README.md for options and framework examples.
 */
// [paper, outline, first layer below, second layer below, ...bead colours]
const CAVIAR_PALETTES = {
  party:  ['#000000', '#2316d8', '#d8d5ee', '#a5a2c0', '#2a1fdc', '#7b46ea', '#f29be8', '#70daf8', '#ec4c34', '#2a1fdc'],
  invite: ['#dcdde6', '#ea9ff2', '#000000', '#ffffff', '#e6332f'],
  soda:   ['#ffe04a', '#141414', '#ffffff', '#141414', '#ff5a24', '#ff93c9', '#1c9a66', '#ffffff'],
  ink:    ['#f4f1ea', '#f4f1ea', '#c9c4b8', '#e2ded3', '#16161a', '#16161a', '#3a3a44'],
};

// A hand-drawn alphabet, one pen stroke at a time, in a box 10 high: [width, path]
const CAVIAR_LETTERS = {
  A: [6, 'M0 10L3 0L6 10M1.2 6.4L4.9 6.1'], B: [6, 'M.5 0L.5 10M.5 .2C6-.4 6 4.6 .6 4.7C7 4.4 7.4 10 .5 9.8'], C: [6, 'M5.8 1.8C4-1.2 .2 .2 .2 5C.2 10 4.2 11 5.9 8'],
  D: [6, 'M.5 0L.5 10M.5 .1C7.5 .4 7.5 9.6 .5 9.9'], E: [6, 'M5.6 .2L.7 .4L.4 9.8L5.8 9M.5 5L5 4.6'], F: [6, 'M5.8 .2L.6 .5L.4 10M.5 5L4.8 4.6'],
  G: [6, 'M5.7 1.8C4-1.2 .2 .2 .2 5C.2 10.4 5.9 11 5.8 5.6L3.4 5.6'], H: [6, 'M.4 0L.4 10M5.6 .3L5.6 10M.4 5.3L5.6 4.8'], I: [2, 'M1 0L1 10'], J: [5, 'M4.6 0L4.6 7C4.6 11 .4 10.8 .2 7.4'],
  K: [6, 'M.4 0L.4 10M5.6 .2L.6 5.6L5.8 10'], L: [5.6, 'M.5 0L.4 9.8L5.4 8.4'], M: [7.6, 'M.2 10L.8 .2L3.7 6.4L6.6 .2L7.4 10'], N: [6, 'M.4 10L.5 .2L5.5 9.8L5.6 0'],
  O: [6, 'M3 .1C-1 .1-1 9.9 3 9.9C7 9.9 7 .1 3 .1'], P: [6, 'M.5 10L.5 .2C6.6-.4 6.8 5.6 .6 5.6'], Q: [6.2, 'M3 .1C-1 .1-1 9.9 3 9.9C7 9.9 7 .1 3 .1M3.6 7L6.2 10.4'],
  R: [6, 'M.5 10L.5 .2C6.6-.4 6.8 5.6 .6 5.6M2.4 5.5L5.8 10'], S: [6, 'M5.6 1.6C4-1 .4 .2 .6 2.8C.9 5.4 5.6 4.4 5.7 7.2C5.8 10.6 1.4 10.9 .2 8.2'], T: [6, 'M0 .6L6 .1M3 .3L3 10'],
  U: [6, 'M.3 0L.3 6.6C.3 11 5.7 11 5.7 6.6L5.7 0'], V: [6, 'M0 0L3 10L6 0'], W: [7.6, 'M0 0L1.9 10L3.8 3.2L5.7 10L7.6 0'], X: [6, 'M.2 0L5.8 10M5.8 0L.2 10'], Y: [6, 'M0 0L3 5.2L6 0M3 5.2L3 10'],
  Z: [6, 'M.2 .4L5.8 .2L.2 9.8L6 9.5'], 'Ñ': [6, 'M.4 10L.5 2.4L5.5 9.8L5.6 2.4M1 .5C2.2-1.2 3.6 1.6 5-.2'],
  0: [6, 'M3 .1C-1 .1-1 9.9 3 9.9C7 9.9 7 .1 3 .1M4.4 3L1.7 7'], 1: [3, 'M.2 2.2L2 0L2 10'], 2: [6, 'M.4 2.4C.8-1 5.6-.8 5.5 2.8C5.4 5 1.6 7.4 .2 9.8L5.9 9.6'],
  3: [6, 'M.5 1.2C2.4-1 5.8 .2 5.3 2.8C5 4.6 3.4 4.8 2.2 4.8C4.2 4.6 6 5.6 5.8 7.6C5.4 10.6 1.4 10.8 .2 8.6'], 4: [6, 'M4.2 10L4.3 0L.2 6.8L6 6.5'],
  5: [6, 'M5.4 .2L1.1 .3L.7 4.6C3.4 3.2 6 4.4 5.8 7C5.6 10.6 1.6 10.8 .2 8.6'], 6: [6, 'M4.9 .2C1.6 1.6 .2 4.4 .3 7C.5 11 5.9 10.8 5.8 7C5.6 4 1.4 3.8 .5 6.6'],
  7: [6, 'M.2 .4L5.8 .2L2 10'], 8: [6, 'M3 4.7C-.4 4 .2 .1 3 .1C5.8 .1 6.4 4 3 4.7C-1 5.4-.8 9.9 3 9.9C6.8 9.9 7 5.4 3 4.7'], 9: [6, 'M1.1 9.8C4.4 8.4 5.8 5.6 5.7 3C5.5-1 .1-.8 .2 3C.4 6 4.6 6.2 5.5 3.4'],
  '!': [2, 'M1 0L1 6.6M1 9.3L1 10'], '?': [5, 'M.2 2.2C.6-1 5-.8 4.8 2.6C4.6 4.6 2.4 4.6 2.4 6.8M2.4 9.3L2.4 10'], '.': [2, 'M1 9.3L1 10'], ',': [2, 'M1.2 9L.6 11'], '-': [4, 'M.3 5.2L3.7 5'], '+': [5, 'M.2 5.2L4.8 5M2.5 2.8L2.5 7.4'],
  "'": [1.6, 'M.8 0L.6 2.2'], ':': [2, 'M1 3L1 3.7M1 7.6L1 8.3'], '/': [4.6, 'M4.4 0L.2 10'], '&': [6.4, 'M6 9.8L1.6 3.4C.4 1 4.2-1 4.2 2C4.2 4.4 .2 5 .3 7.6C.4 10.6 4.8 10.6 5.8 6'],
  '♥': [7, 'M3.5 9.4C-2 5 .4-.4 3.5 2.6C6.6-.4 9 5 3.5 9.4'],
};

// Figures are lists of lines in space, within -1 to 1. Flat ones only sway; the others turn right round.
const CAVIAR_DRAW = (() => {
  const T = Math.PI * 2, run = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), ring = (n, r, z = 0, a0 = 0) => run(n, k => [Math.sin(k * T + a0) * r, -Math.cos(k * T + a0) * r, z]);
  const box = (x, y, z, w, h, d) => { const p = i => [x + (i & 1 ? w : -w), y + (i & 2 ? h : -h), z + (i & 4 ? d : -d)], out = []; for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) out.push([p(i), p(i | b)]); return out; };
  const prism = (pts, d) => [pts.map(([x, y]) => [x, y, -d]), pts.map(([x, y]) => [x, y, d]), ...pts.slice(0, -1).map(([x, y]) => [[x, y, -d], [x, y, d]])];
  const heart = run(60, k => { const a = k * T; return [Math.pow(Math.sin(a), 3) * 0.95, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17 - 0.05, 0]; });
  return {
    cube: () => box(0, 0, 0, 0.62, 0.62, 0.62),
    stairs: () => prism([[-0.8, 0.7], [-0.8, 0.25], [-0.27, 0.25], [-0.27, -0.2], [0.27, -0.2], [0.27, -0.65], [0.8, -0.65], [0.8, 0.7], [-0.8, 0.7]], 0.42),
    pyramid: () => { const b = [[-0.8, 0.6, -0.8], [0.8, 0.6, -0.8], [0.8, 0.6, 0.8], [-0.8, 0.6, 0.8], [-0.8, 0.6, -0.8]]; return [b, ...b.slice(0, 4).map(p => [p, [0, -0.85, 0]])]; },
    helix: () => [run(90, k => [Math.cos(k * T * 3) * 0.55, k * 1.8 - 0.9, Math.sin(k * T * 3) * 0.55]), run(90, k => [-Math.cos(k * T * 3) * 0.55, k * 1.8 - 0.9, -Math.sin(k * T * 3) * 0.55])],
    knot: () => [run(140, k => { const a = k * T; return [(Math.sin(a) + 2 * Math.sin(2 * a)) * 0.3, (Math.cos(a) - 2 * Math.cos(2 * a)) * 0.3, -Math.sin(3 * a) * 0.35]; })],
    globe: () => [ring(50, 0.85), run(50, k => [0, -Math.cos(k * T) * 0.85, Math.sin(k * T) * 0.85]), ...[-0.42, 0, 0.42].map(y => run(50, k => { const r = Math.sqrt(0.7225 - y * y); return [Math.sin(k * T) * r, y, Math.cos(k * T) * r]; }))],
    star: () => prism(run(10, k => { const i = Math.round(k * 10), r = i % 2 ? 0.4 : 0.95, a = i / 10 * T; return [Math.sin(a) * r, -Math.cos(a) * r]; }), 0.2),
    house: () => prism([[-0.6, 0.75], [-0.6, -0.15], [0, -0.8], [0.6, -0.15], [0.6, 0.75], [-0.6, 0.75]], 0.6),
    heart: () => [heart],
    flower: () => [run(120, k => { const a = k * T, r = 0.62 + 0.3 * Math.cos(a * 6); return [Math.sin(a) * r, -Math.cos(a) * r, 0]; }), ring(24, 0.2)],
    smile: () => [ring(60, 0.88), run(20, k => [k * 0.9 - 0.45, 0.25 + Math.sin(k * Math.PI) * 0.28, 0]), [[-0.3, -0.38, 0], [-0.3, -0.14, 0]], [[0.3, -0.38, 0], [0.3, -0.14, 0]]],
    wave: () => [-0.5, 0, 0.5].map(y => run(60, k => [k * 1.9 - 0.95, y + Math.sin(k * T * 1.75) * 0.17, 0])),
    spiral: () => [run(120, k => [Math.sin(k * T * 3) * (0.08 + k * 0.84), -Math.cos(k * T * 3) * (0.08 + k * 0.84), 0])],
    arrow: () => [[[-0.85, 0.75, 0], [0.75, -0.7, 0]], [[-0.1, -0.78, 0], [0.8, -0.75, 0], [0.76, 0.15, 0]]],
    bolt: () => [[[0.25, -0.95], [-0.55, 0.12], [-0.02, 0.12], [-0.25, 0.95], [0.55, -0.2], [0.04, -0.2], [0.25, -0.95]].map(([x, y]) => [x, y, 0])],
    moon: () => [[...run(50, k => { const a = 0.905 + k * (T - 1.81); return [Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0]; }), ...run(40, k => { const a = T - 1.386 - k * (T - 2.772); return [0.4 + Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0]; })]],
    fish: () => [run(90, k => { const a = k * T; return [Math.cos(a) * 0.9 - 0.42 * Math.pow(Math.sin(a), 2), Math.sin(a) * Math.cos(a) * 1.25, 0]; }), [[0.5, -0.12, 0], [0.5, -0.11, 0]]],
    butterfly: () => [run(160, k => { const a = k * T, r = (Math.exp(Math.cos(a)) - 2 * Math.cos(4 * a)) * 0.27; return [Math.sin(a) * r * 1.1, -Math.cos(a) * r + 0.12, 0]; }), [[0, -0.3, 0], [0, 0.55, 0]]],
  };
})();
const CAVIAR_FIGURES = Object.keys(CAVIAR_DRAW);
const CAVIAR_FLAT = ['heart', 'flower', 'smile', 'wave', 'spiral', 'arrow', 'bolt', 'moon', 'fish', 'butterfly'];

// Follows an SVG path and returns its strokes as lists of points.
const caviarTrace = d => {
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d);
  const long = p.getTotalLength(), n = Math.max(2, Math.min(400, Math.ceil(long / 0.25))), step = long / n, out = [[]]; let last = null;
  for (let i = 0; i <= n; i++) {
    const { x, y } = p.getPointAtLength(i * step);
    if (last && Math.hypot(x - last[0], y - last[1]) > step * 1.6) out.push([]); // the pen was lifted
    out[out.length - 1].push(last = [x, y, 0]);
  }
  return out.map(s => s.length > 1 ? s : [s[0], [s[0][0], s[0][1] + 0.01, 0]]);
};
const caviarCache = {};

export function createCaviar(canvas, options = {}) {
  const opt = Object.assign({
    show: ['HELLO', 'cube', 'heart'], // what to pipe out, one after another: words, names from CAVIAR_FIGURES, or SVG paths
    hold: 6,            // seconds each one stays before the beads move on
    look: 'swarm',      // 'swarm' (beads of every size) | 'chain' (one tidy row)
    palette: 'party',   // a built-in name, or [paper, outline, layer, layer, ...beads] colours
    paper: false,       // true paints the paper colour; false keeps the canvas transparent
    area: [0.08, 0.1, 0.84, 0.8], // where it is drawn: [x, y, width, height], as fractions of the canvas
    weight: 1,          // thickness of the strokes
    bead: 1,            // size of the beads
    layers: 3,          // how many layers are stacked below (0–8)
    lift: 1,            // distance between the layers
    wild: 0.5,          // how uneven the handwriting is (0–1)
    flow: 0.5,          // how fast the beads run along the strokes
    turn: 0.5,          // how fast the figures turn
    loose: 0.4,         // how many beads wander off (0–1)
    pulse: 0.5,         // strength of the ripples, like drops on a pond (0–1); 0 turns them off
    push: 0.7,          // how strongly the pointer parts the beads (0–1); a press scatters them
    speed: 1,           // overall animation speed
    seed: 1,            // change it for different handwriting
    fps: 40             // frames per second
  }, options);
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, t = 0, since = 0, turnNo = 0, last = 0, shown = 0, raf = 0, plan = '', art = null, beads = [], drops = [], nextDrop = 1.5;
  let visible = true, running = true, dirty = true, near = false, mx = -999, my = -999, blast = null;

  const fit = () => {
    const w = W, h = H;
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (w && h) beads.forEach(b => { b.x *= W / w; b.y *= H / h; });
    dirty = true;
  };
  const ro = new ResizeObserver(fit); ro.observe(canvas); fit();
  const io = new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; }); io.observe(canvas);
  const onMove = e => {
    const r = canvas.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top;
    near = opt.push > 0 && mx > 0 && mx < r.width && my > 0 && my < r.height;
  };
  const onDown = e => { onMove(e); if (near) blast = [mx, my]; };
  const onLeave = () => { near = false; };
  addEventListener('pointermove', onMove); addEventListener('pointerdown', onDown); document.addEventListener('pointerleave', onLeave);

  const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + opt.seed * 74.7) * 43758.5453; return v - Math.floor(v); };
  const palette = () => Array.isArray(opt.palette) && opt.palette.length > 4 ? opt.palette : CAVIAR_PALETTES[opt.palette] || CAVIAR_PALETTES.party;

  // Measures a line, so a bead can be placed any distance along it.
  const measure = (pts, group) => {
    const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
    return { pts, at, long: at[at.length - 1], group };
  };
  const along = (s, d) => {
    const { pts, at } = s; let a = 0, b = at.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (at[m] > d) b = m; else a = m; }
    const k = at[b] > at[a] ? (d - at[a]) / (at[b] - at[a]) : 0, p = pts[a], q = pts[b]; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
  };

  // Sets the words as large as they will go: tries every number of lines and keeps the best.
  const typeset = (text, bw, bh) => {
    const clean = text.toUpperCase().replace(/[^\n]/g, c => CAVIAR_LETTERS[c] || c === ' ' ? c : c.normalize('NFD')[0]), glyph = c => CAVIAR_LETTERS[c];
    const wide = l => [...l].reduce((a, c) => a + (c === ' ' ? 4 : glyph(c) ? glyph(c)[0] + 2.6 : 0), -2.6); let best = null;
    const words = clean.split(/\s+/).filter(Boolean), sets = clean.includes('\n') ? [clean.split('\n').map(l => l.trim()).filter(Boolean)] : words.map((_, n) => { // n + 1 lines
      const goal = wide(words.join(' ')) / (n + 1), lines = ['']; for (const w of words) { const l = lines[lines.length - 1]; if (l && lines.length <= n && wide(l + ' ' + w) > goal * 1.12) lines.push(w); else lines[lines.length - 1] = l ? l + ' ' + w : w; } return lines; });
    for (const lines of sets) { const sx = bw / Math.max(1, ...lines.map(wide)), sy = bh / (lines.length * 12.6 - 2.6), y = Math.min(sy, sx * 1.75), x = Math.min(sx, y * 1.15), score = x * y; if (!best || score > best.score) best = { lines, x, y, score }; }
    if (!best) return { strokes: [], pen: 1 };
    const { lines, x: sx, y: sy } = best, strokes = [], high = (lines.length * 12.6 - 2.6) * sy; let n = 0;
    lines.forEach((line, r) => {
      let x = -wide(line) * sx / 2;
      for (const c of line) {
        if (c === ' ') { x += 4 * sx; continue; } const g = glyph(c); if (!g) continue; n++;
        const w = g[0] * sx, h = 10 * sy, a = (hash(n, 1) - 0.5) * 0.26 * opt.wild, k = 1 + (hash(n, 2) - 0.5) * 0.24 * opt.wild, dy = (hash(n, 3) - 0.5) * 1.8 * sy * opt.wild, slant = (hash(n, 4) - 0.5) * 0.24 * opt.wild, cx = x + w / 2, cy = r * 12.6 * sy - high / 2 + h / 2 + dy;
        for (const s of caviarCache[g[1]] = caviarCache[g[1]] || caviarTrace(g[1])) strokes.push(measure(s.map(([px, py]) => { let X = (px - g[0] / 2) * sx, Y = (py - 5) * sy * k; X -= Y * slant; return [cx + X * Math.cos(a) - Y * Math.sin(a), cy + X * Math.sin(a) + Y * Math.cos(a), 0]; }), n));
        x += w + 2.6 * sx;
      }
    });
    return { strokes, pen: Math.min(sx, sy) * 1.12, kind: 'text' };
  };

  const compose = () => {
    const list = (Array.isArray(opt.show) ? opt.show : [opt.show]).map(String).filter(s => s.trim()), item = list.length ? list[turnNo % list.length] : ' ';
    const key = [item, W, H, opt.area, opt.wild, opt.seed, opt.look, opt.weight, opt.bead].join('|'); if (key === plan) return; plan = key;
    const [ax, ay, aw, ah] = opt.area, bw = aw * W, bh = ah * H, S = Math.min(bw, bh) / 2, flat = CAVIAR_FLAT.includes(item); let made;
    if (CAVIAR_DRAW[item]) made = { strokes: CAVIAR_DRAW[item]().map((s, i) => measure(s.map(p => [p[0] * S, p[1] * S, (p[2] || 0) * S]), i)), pen: S * 0.075, kind: flat ? 'flat' : 'solid', swing: ['stairs', 'star', 'house'].includes(item) };
    else if (/^\s*m\s*-?[\d.]/i.test(item)) { // an SVG path, fitted to the area
      const raw = caviarTrace(item), all = raw.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = Math.min(bw * 0.9 / (x1 - x0 || 1), bh * 0.9 / (y1 - y0 || 1));
      made = { strokes: raw.map((s, i) => measure(s.map(([x, y]) => [(x - (x0 + x1) / 2) * k, (y - (y0 + y1) / 2) * k, 0]), i)), pen: S * 0.075, kind: 'flat' };
    } else made = typeset(item, bw * 0.95, bh * 0.92);
    const chain = opt.look === 'chain', pen = Math.max(2.2, made.pen * opt.weight * (chain ? 0.82 : 1)), total = made.strokes.reduce((a, s) => a + s.long + pen, 0);
    const gap = chain ? pen * 1.62 * opt.bead : Math.max(pen * 0.15 / Math.max(0.4, opt.bead), total / 1500), old = beads; beads = [];
    made.strokes.forEach((s, si) => {
      const n = Math.max(1, Math.round(s.long / gap)) + (chain ? 1 : Math.ceil(pen / gap * 0.5));
      for (let i = 0; i < n; i++) {
        const id = beads.length, core = !chain && i % 4 === 0, h = core ? 0.9 + hash(id, 5) * 0.25 : hash(id, 5), spread = pen * (core ? 0.2 : 0.62), // big beads down the middle keep the stroke solid
          from = old.length ? old[Math.floor(id * old.length / (total / gap)) % old.length] : null;
        beads.push({ s: si, u: n > 1 ? i / (chain ? n - 1 : n) : 0.5, n, ox: chain ? 0 : (hash(id, 6) * 2 - 1) * spread, oy: chain ? 0 : (hash(id, 7) * 2 - 1) * spread, r: chain ? pen * opt.bead : pen * opt.bead * (0.2 + 0.46 * Math.pow(h, 1.9)), c: Math.floor(hash(id, 8) * 997), k: hash(id, 9), stray: chain ? 1 : hash(id, 10), dir: hash(id, 11) * 6.283,
          x: from ? from.x : null, y: from ? from.y : null, vx: 0, vy: 0, wait: from ? hash(id, 12) * 0.5 : 0.1 + (si + i / n) / made.strokes.length * 1.5, age: from ? 9 : 0 });
      }
    });
    if (chain) for (let i = 0, n = Math.round(opt.loose * 9); i < n && made.strokes.length; i++) // extra beads that wander, so the row keeps no gaps
      beads.push({ s: hash(i, 21) * made.strokes.length | 0, u: hash(i, 22), n: 1, ox: 0, oy: 0, r: pen * opt.bead, c: i, k: hash(i, 23), stray: 0, dir: hash(i, 24) * 6.283, x: null, y: null, vx: 0, vy: 0, wait: 1.4 + hash(i, 25), age: 0 });
    art = { ...made, pen, chain, cx: (ax + aw / 2) * W, cy: (ay + ah / 2) * H, S };
    if (!chain) beads.forEach(b => { b.order = hash(b.c, b.k * 99); }), beads.sort((a, b) => a.order - b.order);
  };

  // Each bead is painted once per colour and size, then stamped.
  let dots = new Map(), dotKey = '';
  const dot = (fill, line, r) => {
    const q = Math.max(1, Math.round(r * dpr * 2) / 2), key = fill + line + q; let c = dots.get(key); if (c) return c;
    c = document.createElement('canvas'); const g = c.getContext('2d'), edge = Math.max(0.8 * dpr, Math.min(art.chain ? 4 * dpr : 1.5 * dpr, q * (art.chain ? 0.2 : 0.16))), m = Math.ceil(q + 1); c.width = c.height = m * 2;
    g.fillStyle = line; g.beginPath(); g.arc(m, m, q, 0, 7); g.fill(); g.fillStyle = fill; g.beginPath(); g.arc(m, m, Math.max(0.4, q - edge), 0, 7); g.fill();
    if (dots.size > 900) dots.clear(); dots.set(key, c); return c;
  };

  const move = dt => {
    const { strokes, kind, chain, pen, cx, cy, S } = art, yaw = kind === 'solid' ? (art.swing ? 0.55 + Math.sin(t * 0.9 * opt.turn) * 0.5 : t * 0.55 * opt.turn + 0.6) : Math.sin(t * 0.7) * 0.28 * Math.min(1, opt.turn * 2), tilt = kind === 'solid' ? 0.5 + Math.sin(t * 0.4) * 0.12 : 0;
    const c1 = Math.cos(yaw), s1 = Math.sin(yaw), c2 = Math.cos(tilt), s2 = Math.sin(tilt), text = kind === 'text', reach = Math.min(W, H) * 0.15;
    if (opt.pulse > 0) {
      drops = drops.filter(d => (d.age += dt) < 3.2);
      if ((nextDrop -= dt) <= 0 && beads.length) { const b = beads[Math.random() * beads.length | 0]; if (b.x !== null) drops.push({ x: b.x, y: b.y, age: 0 }); nextDrop = 1.6 + Math.random() * 1.6; }
    } else drops = [];
    for (const b of beads) {
      if (b.wait > 0) { b.wait -= dt; if (b.x === null) continue; }
      b.age += dt; const s = strokes[b.s]; let u = b.u + t * opt.flow * (chain ? pen * 1.1 : pen * 0.5 * (0.6 + b.k * 0.8)) / Math.max(pen, s.long), jump = Math.floor(u); u -= jump;
      if (chain && b.n > 1) { const q = b.u * (b.n - 1) + (t * opt.flow * 0.7) % 1; u = q / (b.n - 1); if (u > 1) u = 1; }
      const p = along(s, u * s.long); let X = p[0], Y = p[1], Z = p[2];
      if (text) { const w = Math.sin(t * 0.9 + s.group * 1.9) * 0.022 * (0.4 + opt.wild); X += Y * w; Y += X * w * 0.25 + Math.sin(t * 0.7 + s.group * 2.6) * pen * 0.16; }
      else { const x = X * c1 - Z * s1, z = X * s1 + Z * c1; X = x; Z = Y * s2 + z * c2; Y = Y * c2 - z * s2; const f = 1 / (1 + Z / (S * 5.5)); X *= f; Y *= f; }
      const wob = chain ? 0 : pen * 0.09; X += cx + b.ox + Math.sin(t * (0.8 + b.k) + b.c) * wob; Y += cy + b.oy + Math.cos(t * (0.9 + b.k) + b.c) * wob;
      b.out = 0; const many = opt.loose * 0.03;
      if (chain ? !b.stray : b.stray < many) { const q = (t * 0.13 + b.k * 7) % 1; b.out = Math.sin(q * Math.PI); X += Math.cos(b.dir) * b.out * pen * (chain ? 9 : 5); Y += Math.sin(b.dir) * b.out * pen * (chain ? 9 : 5); }
      let swell = 1;
      for (const d of drops) { const dx = X - d.x, dy = Y - d.y, l = Math.hypot(dx, dy) || 1, w = (l - d.age * Math.min(W, H) * 0.32) / (pen * 3.2); if (w > -2.4 && w < 2.4) { const k = Math.exp(-w * w) * Math.cos(w * 2.6) * (1 - d.age / 3.2) * opt.pulse; swell += k * 0.55; X += dx / l * k * pen * 0.7; Y += dy / l * k * pen * 0.7; } }
      if (near) { const dx = X - mx, dy = Y - my, l = Math.hypot(dx, dy) || 1; if (l < reach) { const k = Math.pow(1 - l / reach, 2) * reach * 0.75 * opt.push; X += dx / l * k; Y += dy / l * k; } }
      const ends = chain ? 1 : Math.min(1, Math.min(u, 1 - u) * s.long / pen * 1.4 + 0.25);
      b.size = b.r * swell * Math.min(1, b.age * 3.2) * ends * (chain ? 1 : 0.9 + 0.2 * Math.sin(t * 1.4 + b.c)); b.z = Z;
      if (b.x === null || jump !== b.jump && b.jump !== undefined && !chain) { b.x = X; b.y = Y; b.vx = b.vy = 0; } b.jump = jump;
      if (chain && b.age > 1.6 && !near && Math.hypot(b.vx, b.vy) < 25 && Math.hypot(X - b.x, Y - b.y) < pen * 2.5) { b.x = X; b.y = Y; b.vx = b.vy = 0; continue; } // settled: ride exactly on the line
      if (blast) { const dx = b.x - blast[0], dy = b.y - blast[1], l = Math.hypot(dx, dy) || 1, k = Math.min(W, H) * (1.4 + b.k * 2.2) * Math.exp(-l / (Math.min(W, H) * 0.45)) * opt.push; b.vx += dx / l * k; b.vy += dy / l * k - k * 0.3; b.age = Math.min(b.age, 1); }
      const pull = 60 + b.k * 45; b.vx += ((X - b.x) * pull - b.vx * 11) * dt; b.vy += ((Y - b.y) * pull - b.vy * 11) * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    }
    blast = null;
  };

  const render = () => {
    const [paper, line, l1, l2, ...inks] = palette(), key = [line, l1, l2, dpr, opt.look].join(); if (key !== dotKey) { dots.clear(); dotKey = key; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); if (opt.paper) { ctx.fillStyle = paper; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    const { chain, pen, kind } = art, L = Math.max(0, Math.min(8, Math.round(opt.layers))) + (chain ? 1 : 0), step = pen * (chain ? 0.6 : 0.46) * opt.lift, lean = 1.25 + Math.sin(t * 0.35) * 0.45, dx = Math.cos(lean) * step, dy = Math.sin(lean) * step;
    const seen = beads.filter(b => b.x !== null && b.size > 0.3); if (kind === 'solid') seen.sort((a, b) => b.z - a.z);
    for (let k = L; k > 0; k--) {
      const fill = k % 2 ? l1 : l2, edge = chain ? l1 : k === L ? l2 : line; // a chain keeps its layers sharply outlined
      for (const b of seen) { if (!chain && b.size < pen * 0.24 && b.stray > 0.03) continue; const q = b.out > 0.25 && chain, ox = q ? Math.cos(b.dir + 2.6) * step : dx, oy = q ? Math.sin(b.dir + 2.6) * step : dy, c = dot(fill, edge, b.size), m = c.width / 2; ctx.drawImage(c, (b.x + ox * k) * dpr - m, (b.y + oy * k) * dpr - m); }
    }
    for (const b of seen) { const c = dot(inks[b.c % inks.length], line, b.size), m = c.width / 2; ctx.drawImage(c, b.x * dpr - m, b.y * dpr - m); }
  };

  const draw = now => {
    raf = requestAnimationFrame(draw);
    if (!visible || !W || !H) { last = now; return; }
    if (now - shown < 1000 / Math.max(1, opt.fps) - 4 && !dirty) return;
    const dt = Math.min((now - last) / 1000 || 0, 0.05), moving = running && opt.speed > 0; last = shown = now;
    if (!moving && !near && !dirty) return; // nothing changed, keep the last frame
    dirty = false;
    const step = moving ? dt * opt.speed * (reduce ? 0.15 : 1) : 0; t += step; since += step;
    if (Array.isArray(opt.show) && opt.show.length > 1 && opt.hold > 0 && since > opt.hold) { since = 0; turnNo++; }
    compose(); move(moving ? step : dt * 0.0001); render();
  };
  raf = requestAnimationFrame(draw);

  return {
    set(next) { if (next.show !== undefined && String(next.show) !== String(opt.show)) { turnNo = 0; since = 0; } Object.assign(opt, next); dirty = true; },
    pause() { running = false; },
    play() { running = true; },
    get paused() { return !running; },
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      removeEventListener('pointermove', onMove); removeEventListener('pointerdown', onDown); document.removeEventListener('pointerleave', onLeave);
    }
  };
}
