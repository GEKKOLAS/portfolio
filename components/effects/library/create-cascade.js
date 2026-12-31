/* eslint-disable -- vendored as-is from the UI library */
// Cascade, from the UI library. Dependency-free.

/**
 * Cascade — a pixel-art valley with a waterfall that never stops, for web backgrounds.
 * Dependency-free, Canvas 2D. See README.md for options and framework examples.
 */
// Every list runs from dark to light. fall says what drifts through the air.
const CASCADE_LAND = {
  winter: { sky: ['#6f7fa8', '#9aa3c4', '#c9c6d8', '#f3dcc4'], cloud: ['#aab2cc', '#d5d9e8', '#f6f4f4'], lit: ['#4a2430', '#7a3a35', '#a8563f', '#c67a58', '#dea382'], dim: ['#1d1938', '#2c254c', '#3d3360', '#544577', '#6f5f92'],
    water: ['#5c86b8', '#7ba6d2', '#a3c8e8', '#e4f3fb'], ground: ['#7d8bb4', '#a9b6d6', '#d3dcee', '#f8f9fc'], leaf: ['#5f6da3', '#8c9acb', '#b9c4e6', '#e3e8f8', '#ffffff'], pine: ['#1f2f48', '#3c5570', '#dfe7f2'], bark: ['#1c1722', '#3a2b33', '#5d4543'], cap: '#eef2fb', haze: '#a9b9da', air: ['#ffffff', '#f7d7e2'], fall: 'snow' },
  spring: { sky: ['#5fa6d8', '#93c8e8', '#c9e6ef', '#fdeedd'], cloud: ['#bcd9ea', '#e6f2f6', '#ffffff'], lit: ['#4d2f35', '#83503f', '#b27a52', '#cfa06e', '#e8c795'], dim: ['#243042', '#34465a', '#476072', '#5f7d88', '#83a09f'],
    water: ['#3b93b8', '#62b7d2', '#98dbe6', '#effcfb'], ground: ['#2f7148', '#4c9a50', '#7dbf5a', '#b9df7e'], leaf: ['#a84a7c', '#d76b9c', '#f095b8', '#fbc0d4', '#fff0f4'], pine: ['#1d4a3d', '#2f6f4d', '#5b9d5c'], bark: ['#2a1a1f', '#4d3030', '#76504a'], cap: '#6fb058', haze: '#c4e3e6', air: ['#ffd3e2', '#ff9fc2'], fall: 'petals' },
  autumn: { sky: ['#8d6f8f', '#c98f86', '#eeb98a', '#fde3b0'], cloud: ['#c99a94', '#ecc3a4', '#fdebcb'], lit: ['#47202a', '#7d3430', '#b3553a', '#d98350', '#f0b478'], dim: ['#271a36', '#3b2648', '#543657', '#744c66', '#976a78'],
    water: ['#4a6f90', '#6f97ae', '#a8c5cb', '#f7f0e0'], ground: ['#5f3a2c', '#8e5a33', '#bd8440', '#e2b45c'], leaf: ['#7e2226', '#b93a26', '#e0622a', '#f39838', '#fdd06a'], pine: ['#23332f', '#3f5140', '#7b7443'], bark: ['#1f1419', '#3f2627', '#674136'], cap: '#c08a45', haze: '#e0b79c', air: ['#f39838', '#d6472a'], fall: 'leaves' },
  night:  { sky: ['#060a1f', '#0d1636', '#1a2a55', '#35507d'], cloud: ['#121d40', '#20315c', '#3a5180'], lit: ['#0f1230', '#1b2148', '#2b3463', '#414f83', '#6277a6'], dim: ['#070919', '#0d1128', '#161c3a', '#212b50', '#33416b'],
    water: ['#16305e', '#23508a', '#4585bd', '#c4ecff'], ground: ['#0d1a2f', '#152a40', '#204254', '#356a70'], leaf: ['#0d2436', '#16404c', '#23635f', '#3d8f78', '#83cfa0'], pine: ['#070d1c', '#0f1c30', '#1f3850'], bark: ['#05060f', '#11111f', '#262338'], cap: '#5470a0', haze: '#2f4d80', air: ['#f8ff9a', '#b6f56a'], fall: 'fireflies' },
};
const CASCADE_SEASONS = Object.keys(CASCADE_LAND);

export function createCascade(canvas, options = {}) {
  const opt = Object.assign({
    season: 'winter',   // 'winter' | 'spring' | 'autumn' | 'night', or your own set of colours
    cell: 4,            // size of a pixel, in CSS pixels
    dots: 0.6,          // how much it looks like a dot-matrix screen (0–1)
    x: 0.6,             // where the waterfall stands, as a fraction of the width
    tree: true,         // the tree, the bench and the lamp
    water: 1,           // how fast the water falls
    mist: 0.7,          // spray at the foot of the falls (0–1)
    air: 0.6,           // snow, petals, leaves or fireflies (0–1)
    wind: 0.4,          // from -1 (left) to 1 (right)
    pulse: 0.6,         // rings on the pool (0–1)
    speed: 1,           // overall animation speed
    seed: 1,            // change it for a different valley
    fps: 20,            // frames per second
    pointer: true       // the pointer stirs the air; a press shakes the tree and rings the water
  }, options);
  const ctx = canvas.getContext('2d'), small = document.createElement('canvas'), sctx = small.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, t = 0, last = 0, shown = 0, raf = 0, plan = '', land = null, bits = [], rings = [], nextRing = 0.5;
  let visible = true, running = true, dirty = true, near = false, mx = 0, my = 0, ox = 0, gust = 0, shake = 0;

  const fit = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    dirty = true;
  };
  const ro = new ResizeObserver(fit); ro.observe(canvas); fit();
  const io = new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; }); io.observe(canvas);
  const onMove = e => {
    const r = canvas.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top;
    const inside = opt.pointer && mx > 0 && mx < r.width && my > 0 && my < r.height;
    if (inside && near) gust = Math.max(-60, Math.min(60, gust + (mx - ox) * 0.5)); ox = mx; near = inside;
  };
  const onDown = e => { onMove(e); if (!near || !land) return; shake = 1; const y = my / H * land.h; if (y > land.shore) rings.push({ x: mx / W * land.w, y, age: 0, big: 1.6 }); };
  const onLeave = () => { near = false; };
  addEventListener('pointermove', onMove); addEventListener('pointerdown', onDown); document.addEventListener('pointerleave', onLeave);

  // Smooth random numbers from a small table.
  let table = new Float32Array(1024), tableSeed = null;
  const seedTable = () => { if (tableSeed === opt.seed) return; tableSeed = opt.seed; let s = (opt.seed * 7919 + 13) & 0x7fffffff; for (let i = 0; i < 1024; i++) table[i] = (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; };
  const at = (x, y) => table[(x * 57 + y * 131 + ((x * y) & 63) * 7) & 1023];
  const noise = (x, y = 0) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1 + 3) * 0.29 + noise(x * 4.3 + 1, y * 4.3 + 9) * 0.16;
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ease = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, frac = v => v - Math.floor(v);
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  // Picks a colour from a ramp, with a checkered step between neighbours like old pixel art.
  const shade = (ramp, v, x, y, rough = 0.7) => ramp[clamp(Math.floor(v * ramp.length + ((BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5) * rough), 0, ramp.length - 1)];
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

  // Paints everything that stands still, once.
  const paint = () => {
    const cell = Math.max(1, Math.round(Math.max(1.5, opt.cell) * dpr)), w = Math.max(8, Math.ceil(canvas.width / cell)), h = Math.max(8, Math.ceil(canvas.height / cell));
    const key = [w, h, cell, typeof opt.season === 'string' ? opt.season : JSON.stringify(opt.season), opt.x, opt.seed, opt.tree].join('|'); if (key === plan) return; plan = key; seedTable();
    const set = { ...CASCADE_LAND.winter, ...(typeof opt.season === 'object' && opt.season || CASCADE_LAND[opt.season] || {}) }, C = {};
    for (const k in set) C[k] = Array.isArray(set[k]) ? set[k].map(rgb) : k === 'fall' ? set[k] : rgb(set[k]);
    small.width = w; small.height = h; const img = sctx.createImageData(w, h), base = new Uint8ClampedArray(w * h * 4), cx = opt.x * w, LIP = 0.2, FOOT = 0.79;
    const put = (buf, x, y, c, k = 1) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; if (k >= 1 || !buf[i + 3]) { buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255; } else { buf[i] += (c[0] - buf[i]) * k; buf[i + 1] += (c[1] - buf[i + 1]) * k; buf[i + 2] += (c[2] - buf[i + 2]) * k; } };
    const night = C.fall === 'fireflies';
    const inner = (y, side) => { const d = clamp((y - LIP) / (FOOT - LIP)); return 0.115 + 0.05 * d + (noise(y * 16 + side * 40) - 0.5) * 0.022; }; // how far the rock stands from the middle of the falls
    const crest = X => X < 0 ? 0.205 - 0.055 * clamp((-X - 0.12) * 1.6) + (noise(X * 6 + 20) - 0.5) * 0.05 : 0.2 - 0.2 * clamp((X - 0.14) * 1.1, 0, 0.7) + (noise(X * 7 + 50) - 0.5) * 0.05;
    const bank = X => 0.905 - 0.055 * ease(-0.1, -0.75, X) - 0.05 * ease(0.2, 0.7, X) + (noise(X * 5 + 70) - 0.5) * 0.03;

    // sky, clouds and far hills
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = (x - cx) / h, Y = y / h; let c = shade(C.sky, Math.pow(clamp(Y / 0.24), 1.25) * 0.98, x, y, 1);
      if (night && Y < 0.24 && at(x * 3 + 1, y * 5) > 0.988) c = [220, 232, 255];
      const puff = fbm(X * 3.4 + 4, Y * 15) - 0.46 - 0.16 * (1 - Y / 0.25); if (puff > 0) c = shade(C.cloud, clamp(puff * 5 + (noise(X * 14, Y * 40) - 0.5) * 0.3), x, y);
      const hill = 0.185 - 0.05 * fbm(X * 4 + 30, 2) - 0.018 * noise(X * 22); if (Y > hill) { const p = shade(C.pine, 0.3 + (Y - hill) * -6 + noise(X * 60, Y * 60) * 0.5, x, y); c = p.map((v, i) => v + (C.haze[i] - v) * 0.62); }
      put(base, x, y, c);
    }
    if (night) { const X = cx + h * 0.1, Y = h * 0.085, r = h * 0.032; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y < r * r) put(base, X + x, Y + y, noise((x + 90) / r * 1.6, (y + 90) / r * 1.6) > 0.62 ? [196, 208, 232] : [240, 244, 255]); }

    // rock: leaning columns, thin layers, and ledges that hold snow or moss
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = (x - cx) / h, Y = y / h, side = X < 0 ? -1 : 1, A = Math.abs(X); if (Y < crest(X) || A < inner(Y, side)) continue;
      const d = clamp((Y - LIP) / (FOOT - LIP)), col = X * 5.2 + noise(Y * 2.4 + side * 9, 3) * 0.8 + noise(X * 2.2 + 5, Y * 1.5) * 0.9, id = Math.floor(col), f = col - id;
      const layer = fbm(X * 4.5 + id * 3, Y * 30 + X * 7 * side), sun = side < 0 && A > 0.135 + 0.27 * Math.pow(d, 1.15) + (noise(Y * 11, X * 6) - 0.5) * 0.07;
      let v = 0.62 - 0.34 * f + (at(id & 31, 9) - 0.5) * 0.22 + (layer - 0.5) * 0.85; if (f < 0.045) v -= 0.4; if (f > 0.93) v -= 0.14;
      if (!sun) v = v * 0.8 + 0.02 + (side > 0 ? 0.1 * clamp(A) : 0);
      let c = shade(sun ? C.lit : C.dim, clamp(v), x, y);
      const k = Y * 12 + X * 1.5 * side + noise(X * 4 + id * 7, 6) * 1.5, step = Math.floor(k), hold = noise(X * 15 + step * 9, 4) - 0.46; // ledges
      if (hold > 0 && k - step < hold * 0.62) c = sun ? C.cap : C.cap.map((n, i) => n + (C.dim[3][i] - n) * 0.45);
      const top = Y - crest(X); if (top < 0.018 + noise(X * 30, 8) * 0.022) c = shade(C.ground, 0.92 - top * 16 - (side > 0 ? 0.2 : 0), x, y);
      const fog = ease(0.62, 0.9, Y) * 0.6; put(base, x, y, c.map((n, i) => n + (C.haze[i] - n) * fog));
    }
    // what hangs from the right-hand edge
    for (let i = 0; i < 46; i++) { const X = 0.125 + at(i, 21) * 0.85, x = cx + X * h, y0 = crest(X) * h, long = h * (0.012 + 0.075 * Math.pow(at(i, 22), 3)); for (let j = 0; j < long; j++) { put(base, x + Math.round(noise(j * 0.3, i) * 1.4), y0 + j, j < long * 0.5 ? C.cap : C.cap.map((n, q) => n + (C.pine[0][q] - n) * 0.35)); if (long - j > h * 0.02 && j % 3 === 0) put(base, x + 1, y0 + j, C.pine[1]); } }
    const pine = (x, y, tall) => { // firs with a load on every branch
      for (let j = 0; j < tall; j++) { const k = j / tall, half = Math.max(0.6, tall * 0.27 * k * (0.55 + 0.6 * frac(k * 5.3))) * (0.85 + 0.3 * at(j & 63, x & 31)); for (let i = -Math.ceil(half); i <= half; i++) { const n = at((x + i) & 255, (y + j) & 255), load = frac(k * 5.3) < 0.42 && n > 0.3 - i / half * 0.18; put(base, x + i, y - tall + j, load && k < 0.96 ? C.pine[2] : n > 0.55 ? C.pine[1] : C.pine[0]); } }
      for (let j = 0; j < tall * 0.08; j++) put(base, x, y + j, C.bark[0]);
    };
    for (let i = 0; i < 70; i++) { const X = (at(i, 31) - 0.5) * 2 * Math.max(cx, w - cx) / h; if (Math.abs(X) < 0.15) continue; pine(Math.round(cx + X * h), Math.round((crest(X) + 0.012) * h), Math.round(h * (0.05 + 0.095 * at(i, 33)))); }

    // the near shore, kept apart so the water can move behind it
    const front = new Uint8ClampedArray(w * h * 4);
    for (let x = 0; x < w; x++) { const X = (x - cx) / h, edge = bank(X); for (let y = Math.max(0, Math.floor(edge * h)); y < h; y++) {
      const Y = y / h, d = Y - edge, path = Math.abs(Y - (0.965 + 0.03 * Math.sin(X * 5 + 1) - X * 0.06)) - 0.013 - 0.012 * noise(X * 9, 2);
      let c = shade(C.ground, 0.98 - fbm(X * 5 + 8, Y * 16) * 0.75 - d * 1.2 + (d < 0.008 ? 0.3 : 0), x, y); if (d > 0.012 && path < 0) c = shade(C.water, 0.25 + noise(X * 26, Y * 90) * 0.5, x, y); else if (d > 0.012 && path < 0.008) c = C.bark[2]; put(front, x, y, c); } }
    for (let i = 0; i < w / 7; i++) { const x = at(i, 41) * w, X = (x - cx) / h; if (Math.abs(X) < 0.16) continue; const y = (bank(X) + at(i, 42) * 0.03) * h, r = h * (0.006 + 0.02 * Math.pow(at(i, 43), 2)); for (let b = -r; b <= r * 0.6; b++) for (let a = -r * 1.7; a <= r * 1.7; a++) if (a * a / 2.9 + b * b < r * r * (0.7 + 0.5 * at((x + a) & 63, (b + 40) & 63))) put(front, x + a, y + b, b < -r * 0.15 ? C.cap : at((x + a) & 63, (b + 9) & 63) > 0.5 ? C.pine[1] : C.pine[0]); }

    let tree = null, lamp = null;
    if (opt.tree) {
      const X = Math.max(-0.52, -cx / h + 0.17), tx = Math.round(cx + X * h), ty = Math.round((bank(X) + 0.035) * h), S = h * 0.44, bw = Math.ceil(S * 1.2), bh = Math.ceil(S * 1.12), buf = new Uint8ClampedArray(bw * bh * 4), mid = bw / 2;
      const dab = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= bw || y >= bh) return; const i = (y * bw + x) * 4; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255; };
      const limb = (x, y, a, l, r, n) => { const steps = Math.ceil(l); for (let i = 0; i <= steps; i++) { const k = i / steps, q = r * (1 - k * 0.45), px = x + Math.sin(a) * i + (noise(i * 0.12, r * 9 + n) - 0.5) * r * 1.5, py = y - Math.cos(a) * i; for (let s = -q; s <= q; s += 0.7) dab(px + s, py, s < -q * 0.35 ? C.bark[2] : s < q * 0.4 ? C.bark[1] : C.bark[0]); if (i === steps && n > 0) for (const m of [-1, 1]) limb(px, py, a + m * (0.35 + 0.35 * at(n * 5 + (m > 0 ? 1 : 0), 51)), l * (0.62 + 0.2 * at(n, 52)), q * 0.72, n - 1); } };
      const puff = (px, py, r, n) => { for (let y = -r * 1.1; y <= r; y++) for (let x = -r * 1.35; x <= r * 1.35; x++) { const X1 = px * S + mid + x, Y1 = bh - py * S + y, q = Math.hypot(x / 1.3, y) / r + (noise(X1 * 0.3 + n * 9, Y1 * 0.3) - 0.5) * 0.62; if (q > 1) continue; const l = 0.5 - y / r * 0.42 - x / r * 0.16 + (noise(X1 * 0.42, Y1 * 0.42 + n * 5) - 0.5) * 0.75 + (at(X1 & 127, Y1 & 127) - 0.5) * 0.25; dab(X1, Y1, shade(C.leaf, clamp(l), X1 | 0, Y1 | 0, 0.4)); } };
      const back = [[-0.02, 0.78, 0.2], [-0.27, 0.6, 0.16], [0.24, 0.62, 0.17], [-0.36, 0.46, 0.13], [0.34, 0.45, 0.13]], fore = [[0.02, 0.86, 0.13], [-0.16, 0.72, 0.13], [0.19, 0.74, 0.12], [-0.3, 0.55, 0.12], [0.05, 0.62, 0.13], [0.31, 0.54, 0.11], [-0.12, 0.5, 0.1], [0.19, 0.44, 0.1], [-0.4, 0.4, 0.08], [0.41, 0.38, 0.07]];
      back.forEach((p, i) => puff(p[0], p[1], p[2] * S, i)); limb(mid, bh - 1, 0.03, S * 0.32, S * 0.038, 3); for (let i = -4; i <= 4; i++) limb(mid + i * S * 0.012, bh - 1, i * 0.12, S * 0.06, S * 0.014, 0);
      fore.forEach((p, i) => puff(p[0] + (at(i, 53) - 0.5) * 0.05, p[1] + (at(i, 54) - 0.5) * 0.04, p[2] * S, i + 9));
      tree = { buf, w: bw, h: bh, x: tx - Math.round(mid), y: ty - bh, cx: tx, top: ty - bh, S };
      // a bench, and a lamp that comes on at night
      const bx = Math.round(tx + h * 0.13), by = Math.round((bank((bx - cx) / h) + 0.045) * h), L = Math.round(h * 0.075), u = Math.max(1, Math.round(h / 220));
      for (let r = 0; r < 4; r++) for (let q = 0; q < u + (r === 3 ? 1 : 0); q++) for (let i = 0; i < L; i++) put(front, bx + i, by - Math.round(h * (0.038 - r * 0.0095)) + q, r === 0 && q === 0 ? C.cap : C.bark[r === 3 ? 2 : 1]);
      for (const i of [u, L - u * 2]) for (let j = 0; j < h * 0.052; j++) for (let q = 0; q < u; q++) put(front, bx + i + q, by - Math.round(h * 0.042) + j, C.bark[0]);
      const lx = bx + L + Math.round(h * 0.03), lh = Math.round(h * 0.115); for (let j = 0; j < lh; j++) for (let q = 0; q < u; q++) put(front, lx + q, by + Math.round(h * 0.008) - j, C.bark[0]);
      const ly = by + Math.round(h * 0.008) - lh; for (let a = -u - 1; a <= u * 2; a++) for (let b = -u * 3; b <= 0; b++) put(front, lx + a, ly + b, b === -u * 3 ? C.bark[0] : night ? [255, 226, 140] : C.cap); lamp = [lx + u / 2, ly - u];
    }
    const list = []; for (let i = 0; i < w * h; i++) if (front[i * 4 + 3]) list.push(i);
    // the parts that move: water between the rocks, and the pool below
    const fall = []; for (let y = Math.floor(LIP * h) - 1; y < FOOT * h + 2; y++) { const Y = y / h, a = Math.max(0, Math.ceil(cx - inner(Y, -1) * h)), b = Math.min(w - 1, Math.floor(cx + inner(Y, 1) * h)); if (b >= a) fall.push([y, a, b]); }
    land = { w, h, cell, img, base, front, list, fall, cx, C, night, tree, lamp, lip: LIP, foot: FOOT, shore: Math.round(FOOT * h), bank: Float32Array.from({ length: w }, (_, x) => bank((x - cx) / h) * h) }; bits = [];
    // the dark grid between the lights
    const tile = document.createElement('canvas'); tile.width = tile.height = cell; const g = tile.getContext('2d'), gap = Math.max(1, cell * 0.17); g.fillStyle = night ? '#02030a' : '#141a33'; g.fillRect(0, 0, cell, cell); g.globalCompositeOperation = 'destination-out'; g.beginPath(); if (g.roundRect) g.roundRect(gap / 2, gap / 2, cell - gap, cell - gap, cell * 0.24); else g.rect(gap / 2, gap / 2, cell - gap, cell - gap); g.fill(); land.grid = ctx.createPattern(tile, 'repeat');
  };

  const step = dt => {
    const { w, h, tree, C, bank: shore } = land, u = Math.max(1, h / 220), kind = C.fall, want = Math.round(w * h * 0.0042 * opt.air * (kind === 'snow' ? 1 : kind === 'fireflies' ? 0.22 : 0.5)), blow = opt.wind * 9 * u + gust * 0.4 * u;
    gust *= 1 - Math.min(1, dt * 1.6); shake = Math.max(0, shake - dt * 1.4);
    const fresh = any => ({ x: Math.random() * w, y: any ? Math.random() * h : -2, z: Math.random(), n: Math.random() * 99, c: Math.random() < 0.7 ? 0 : 1 });
    while (bits.length < want) bits.push(fresh(true)); if (bits.length > want + 160) bits.length = want + 160;
    if (tree && (shake > 0.6 || kind !== 'snow' && kind !== 'fireflies' && Math.random() < dt * 5 * opt.air)) for (let i = 0; i < (shake > 0.6 ? 5 : 1); i++) if (bits.length < want + 160) bits.push({ ...fresh(), x: tree.cx + (Math.random() - 0.5) * tree.S * 0.8, y: tree.top + tree.S * (0.25 + Math.random() * 0.4), extra: true });
    const px = mx / W * w, py = my / H * h;
    bits = bits.filter(b => {
      if (kind === 'fireflies' && !b.extra) { b.x += Math.sin(t * 0.7 + b.n) * 5 * u * dt + blow * 0.12 * dt; b.y += Math.cos(t * 0.9 + b.n * 2) * 4 * u * dt; if (b.y < h * 0.5) b.y += 6 * dt * u; }
      else { const v = kind === 'snow' ? 11 : 15; b.y += (v + b.z * v) * u * dt; b.x += (blow * (0.5 + b.z) + Math.sin(t * (kind === 'snow' ? 1 : 2.2) + b.n) * (kind === 'snow' ? 4 : 12) * u) * dt; }
      if (near) { const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy) || 1, k = Math.max(0, 1 - d / (h * 0.13)) * 60 * u * dt; b.x += dx / d * k; b.y += dy / d * k; }
      if (b.x < -3) b.x = w + 2; if (b.x > w + 3) b.x = -2; if (b.y < h + 2) return true; if (b.extra) return false; Object.assign(b, fresh()); return true;
    });
    if (opt.pulse > 0 && (nextRing -= dt) <= 0) { nextRing = 0.35 + Math.random() * 0.7; const x = Math.random() * w | 0, top = land.shore + h * 0.02, low = shore[x]; if (low > top) rings.push({ x, y: top + Math.random() * (low - top), age: 0, big: 0.7 + Math.random() * 0.5 }); }
    rings = rings.filter(r => (r.age += dt) < 2.4).slice(-14);
  };

  const render = () => {
    const { w, h, img, base, front, list, fall, cx, C, night, tree, lamp, shore, bank: edge, foot, lip } = land, d = img.data, u = h / 220, run = t * opt.water; d.set(base);
    const mix = (x, y, c, k) => { if (x < 0 || y < 0 || x >= w || y >= h || k <= 0) return; if (k > 1) k = 1; const i = (y * w + x) * 4; d[i] += (c[0] - d[i]) * k; d[i + 1] += (c[1] - d[i + 1]) * k; d[i + 2] += (c[2] - d[i + 2]) * k; };
    // falling water: long streaks that speed up on the way down
    for (const [y, a, b] of fall) {
      const k = clamp((y / h - lip) / (foot - lip)), sink = Math.pow(k, 0.72) * 5; // seen from further along, the same streak
      for (let x = a; x <= b; x++) { const q = (x - cx) / (b - a + 1) * 2, X = q * 9; let v = noise(X * 2.1 + 40, sink - run * 1.5) * 0.4 + noise(X * 5 + 9, sink * 1.7 - run * 2.4) * 0.34 + (at(Math.round((q + 1) * 30), 77) - 0.4) * 0.3; v += k * k * 0.26 + (k < 0.03 ? 0.3 : 0) - Math.pow(Math.abs(q), 5) * 0.28; const c = shade(C.water, clamp(v), x, y, 0.8), i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; }
    }
    // the pool, brighter under the falls
    for (let x = 0; x < w; x++) { const q = Math.abs(x - cx) / h, low = Math.min(h - 1, Math.ceil(edge[x])); for (let y = shore; y <= low; y++) { const m = (y - shore) / (h * 0.11), v = 0.18 + noise((x / h) * 16 + (x < cx ? run : -run) * 0.35, y / h * 95 - run * 0.8) * 0.5 + Math.max(0, 0.5 - q * 1.7) * (1.1 - m); const c = shade(C.water, clamp(y - shore < 1.5 * u ? v * 0.5 : v), x, y), i = (y * w + x) * 4; if (y === shore && noise(x * 0.2, 5) > 0.5) continue; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; } }
    for (const r of rings) { const k = r.age / 2.4, R = (2 + k * 26 * r.big) * u, n = Math.ceil(R * 5); for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = Math.round(r.x + Math.cos(a) * R), y = Math.round(r.y + Math.sin(a) * R * 0.3); if (x >= 0 && x < w && y > shore && y < edge[x]) mix(x, y, C.water[3], (1 - k) * 0.85 * Math.min(1, opt.pulse * 1.4)); } }
    // spray, rolling up and out from the foot
    if (opt.mist > 0) { const top = Math.floor((foot - 0.24) * h), low = Math.min(h, Math.ceil((foot + 0.09) * h)), span = Math.ceil(h * 0.62), c = C.water[3].map((n, i) => n * 0.82 + C.haze[i] * 0.18); for (let y = top; y < low; y++) for (let x = Math.max(0, Math.floor(cx - span)); x < Math.min(w, cx + span); x++) { const X = (x - cx) / h, Y = (y / h - foot) / (y / h < foot ? 0.23 : 0.1), e = 1 - Y * Y - X * X / 0.36; if (e <= 0) continue; const n = fbm(X * 5.5 - (X > 0 ? 1 : -1) * t * 0.12 + 20, y / h * 9 + t * 0.4); mix(x, y, c, clamp((n - 0.7 + e * 0.62) * 2.5) * opt.mist * (night ? 0.55 : 1)); } }
    for (let j = 0; j < list.length; j++) { const i = list[j] * 4; d[i] = front[i]; d[i + 1] = front[i + 1]; d[i + 2] = front[i + 2]; }
    if (tree) { const { buf, w: tw, h: th, x: tx, y: ty } = tree, sway = (0.7 + Math.abs(opt.wind) * 1.6 + Math.abs(gust) * 0.04) * u; for (let y = 0; y < th; y++) { const Y = ty + y; if (Y < 0 || Y >= h) continue; const k = Math.pow(1 - y / th, 1.4), off = Math.round((Math.sin(t * 1.1 + y * 0.05 / u) * 0.6 + Math.sin(t * 0.47 + y * 0.02) * 0.5 + opt.wind * 0.5 + gust * 0.02) * sway * k + (shake ? Math.sin(t * 34) * shake * 2.4 * u * k : 0)); for (let x = 0; x < tw; x++) { const s = (y * tw + x) * 4; if (!buf[s + 3]) continue; const X = tx + x + off; if (X < 0 || X >= w) continue; const i = (Y * w + X) * 4; d[i] = buf[s]; d[i + 1] = buf[s + 1]; d[i + 2] = buf[s + 2]; } } }
    if (night && lamp) { const R = h * 0.13; for (let y = -R | 0; y < R; y++) for (let x = -R | 0; x < R; x++) { const k = 1 - Math.hypot(x, y) / R; if (k > 0) mix(Math.round(lamp[0] + x), Math.round(lamp[1] + y), [255, 205, 110], k * k * (0.52 + 0.05 * Math.sin(t * 9))); } }
    // whatever is in the air
    for (const b of bits) { const c = C.air[b.c % C.air.length], x = Math.round(b.x), y = Math.round(b.y), s = Math.max(1, Math.round((b.z > 0.72 ? 1.7 : 0.8) * u));
      if (C.fall === 'fireflies' && !b.extra) { const k = Math.pow(Math.max(0, Math.sin(t * 1.4 + b.n * 7)), 2); mix(x, y, c, k); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) mix(x + i, y + j, c, k * 0.4); continue; }
      const turn = C.fall !== 'snow' && Math.sin(t * 3 + b.n) > 0 ? 1 : 0; for (let j = 0; j < s; j++) for (let i = 0; i < s + turn; i++) mix(x + i, y + j, c, C.fall === 'snow' ? 0.55 + b.z * 0.45 : 1); }
    sctx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(small, 0, 0, w * land.cell, h * land.cell);
    if (opt.dots > 0 && land.cell > 2) { ctx.globalAlpha = Math.min(1, opt.dots); ctx.fillStyle = land.grid; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.globalAlpha = 1; }
  };

  const draw = now => {
    raf = requestAnimationFrame(draw);
    if (!visible || !W || !H) { last = now; return; }
    if (now - shown < 1000 / Math.max(1, opt.fps) - 4 && !dirty) return;
    const dt = Math.min((now - last) / 1000 || 0, 0.12), moving = running && opt.speed > 0; last = shown = now;
    if (!moving && !dirty) return; // nothing changed, keep the last frame
    dirty = false; paint();
    const s = moving ? dt * opt.speed * (reduce ? 0.15 : 1) : 0; t += s; step(s); render();
  };
  raf = requestAnimationFrame(draw);

  return {
    set(next) { Object.assign(opt, next); dirty = true; },
    pause() { running = false; },
    play() { running = true; },
    get paused() { return !running; },
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      removeEventListener('pointermove', onMove); removeEventListener('pointerdown', onDown); document.removeEventListener('pointerleave', onLeave);
    }
  };
}
