/* eslint-disable @typescript-eslint/no-unused-expressions -- vendored as-is from the UI library */
// Borders, from the UI library. Dependency-free Canvas 2D.
/**
 * Borders — animated card borders themed after the library's components.
 *   bloom:   a flowing gradient line with a soft glow
 *   void:    a crackling edge with crust, flying shards and speed lines
 *   blaze:   procedural flames licking up from the edge, with embers
 *   gothic:  an ornamental frame: quatrefoil medallions, lancet finials, scrollwork, thorny vines
 *   deco:    an Art Deco frame: stepped notches, sunburst fans, chevrons, chasing marquee lights
 *   circuit: circuit-board traces branching off the edge, with light pulses
 * Adds one canvas around any element. Dependency-free, Canvas 2D.
 * See README.md for options and framework examples.
 */
export function createBorder(el, options = {}) {
  const opt = Object.assign({
    theme: 'blaze',      // 'bloom' | 'void' | 'blaze' | 'gothic' | 'deco' | 'circuit'
    tone: 'auto',        // background the card sits on: 'auto' | 'dark' | 'light'
    hover: 'boost',      // 'boost' (stronger on hover/focus) | 'only' (hidden until hover) | 'always' (full strength)
    idle: 0.45,          // strength when not hovered, with hover: 'boost'
    intensity: 1,
    speed: 1,
    spread: null,        // px the effect may reach outside the card; default per theme
    radius: null,        // corner radius in px; default: the element's own border-radius
    width: 2,            // bloom: line width
    colors: ['#4fa9f6', '#f4c542', '#f08a4b', '#ec4fb0', '#a24df0', '#4d7af2'], // bloom
    palette: 'fire',     // blaze: 'fire' | 'blue' | 'jade' | 'violet' | custom stops
    metal: 'auto',       // gothic & deco: 'auto' | 'gold' | 'silver' | 'iron' | 'bone' | custom gradient colours
    neon: '#22d3ee',     // circuit: trace colour
    seed: 5
  }, options);

  const SPREAD = { bloom: 18, void: 30, blaze: 46, gothic: 46, deco: 44, circuit: 32 };
  const ORNATE = ['gothic', 'deco', 'circuit'];
  const PALETTES = {
    fire:   [[0, '#000000'], [0.18, '#3a0500'], [0.36, '#9e1600'], [0.55, '#f04a00'], [0.72, '#ff9a1f'], [0.88, '#ffd76a'], [1, '#fffbe8']],
    blue:   [[0, '#000000'], [0.2, '#00103a'], [0.4, '#0634a8'], [0.58, '#1f7bff'], [0.75, '#5cc8ff'], [0.9, '#bff0ff'], [1, '#ffffff']],
    jade:   [[0, '#000000'], [0.2, '#012a12'], [0.4, '#06752e'], [0.58, '#1fd35a'], [0.75, '#8dff6a'], [0.9, '#e3ffb8'], [1, '#ffffff']],
    violet: [[0, '#000000'], [0.2, '#1c0333'], [0.4, '#5a10a8'], [0.58, '#a93cff'], [0.75, '#e08bff'], [0.9, '#ffd6ff'], [1, '#ffffff']]
  };

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hostStyle = getComputedStyle(el);
  if (hostStyle.position === 'static') el.style.position = 'relative';
  if (hostStyle.overflow !== 'visible') console.warn('[createBorder] The element clips its overflow, so the border effect will be cut off. Move overflow: hidden to an inner wrapper.', el);
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.borderEffect = '';
  Object.assign(canvas.style, { position: 'absolute', pointerEvents: 'none', zIndex: '2' });
  el.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  let W = 0, H = 0, dpr = 1, sp = 0, x0 = 0, y0 = 0, w = 0, h = 0, r = 0, dark = true;
  let t = 0, last = 0, raf = 0, visible = true, running = true, hovered = false, level = 0, flash = 0, nextFlash = 4;
  let P = null, crust = [], shards = [], streaks = [], embers = [], phases = [];
  let buf, bctx, bimg, bw = 0, bh = 0, small, sctx, lut = new Uint8ClampedArray(1024), cell = 3;

  // --- seeded random + value noise (for the flames) ---
  let seedState = 1;
  const srnd = () => ((seedState = (seedState * 1664525 + 1013904223) >>> 0) / 4294967296);
  const perm = new Uint8Array(512), grad = new Float32Array(256);
  const reseed = () => {
    seedState = opt.seed >>> 0 || 1;
    const p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(srnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
    for (let i = 0; i < 256; i++) grad[i] = srnd();
    phases = Array.from({ length: 6 }, () => srnd() * 6.28);
  };
  const OFF = 1e5;
  const noise = (x, y) => {
    const xi = x | 0, yi = y | 0, xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
    const a = grad[perm[X + perm[Y]]], b = grad[perm[X + 1 + perm[Y]]];
    const c = grad[perm[X + perm[Y + 1]]], d = grad[perm[X + 1 + perm[Y + 1]]];
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm2 = (x, y) => { x += OFF; y += OFF; return (noise(x, y) * 0.5 + noise(x * 2.01 - OFF, y * 2.03 - OFF) * 0.25) / 0.75; };
  const fbm4 = (x, y) => {
    let s = 0, a = 0.5; x += OFF; y += OFF;
    for (let i = 0; i < 4; i++) { s += a * noise(x, y); x = x * 2.01 - OFF; y = y * 2.03 - OFF; a *= 0.5; }
    return s / 0.9375;
  };
  const flame = (base, n) => {
    if (base <= 0) return 0;
    let c = (n - 0.2) / 0.62; c = c < 0 ? 0 : c > 1 ? 1 : c * c * (3 - 2 * c);
    return Math.pow(base, 1.35) * (0.38 + 1.25 * c) - 0.1;
  };
  const hex = s => { s = s.replace('#', ''); if (s.length === 3) s = s.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(s.substr(i, 2), 16)); };
  const buildLut = () => {
    const stops = (Array.isArray(opt.palette) ? opt.palette : PALETTES[opt.palette] || PALETTES.fire).map(([p, c]) => [p, hex(c)]);
    for (let i = 0; i < 256; i++) {
      const x = i / 255; let j = 0;
      while (j < stops.length - 2 && x > stops[j + 1][0]) j++;
      const [p0, c0] = stops[j], [p1, c1] = stops[j + 1], k = Math.min(1, Math.max(0, (x - p0) / ((p1 - p0) || 1)));
      for (let ch = 0; ch < 3; ch++) lut[i * 4 + ch] = c0[ch] + (c1[ch] - c0[ch]) * k;
      // on light backgrounds the dim red tail would read as soot, so it fades out sooner
      lut[i * 4 + 3] = 255 * Math.min(1, Math.max(0, dark ? x * 1.7 : (x - 0.14) * 2.3));
    }
  };

  // --- what the card sits on: light or dark ---
  const detectTone = () => {
    if (opt.tone !== 'auto') return opt.tone === 'dark';
    for (let n = el; n; n = n.parentElement) {
      const m = getComputedStyle(n).backgroundColor.match(/[\d.]+/g);
      if (m && (m.length < 4 || +m[3] > 0.5)) {
        const [rr, gg, bb] = m.map(Number);
        return (0.2126 * rr + 0.7152 * gg + 0.0722 * bb) / 255 < 0.5;
      }
    }
    return matchMedia('(prefers-color-scheme: dark)').matches;
  };

  // --- rounded-rectangle geometry ---
  const roundRect = (g, x, y, ww, hh, rad) => {
    rad = Math.min(rad, ww / 2, hh / 2);
    g.beginPath();
    g.moveTo(x + rad, y); g.arcTo(x + ww, y, x + ww, y + hh, rad); g.arcTo(x + ww, y + hh, x, y + hh, rad);
    g.arcTo(x, y + hh, x, y, rad); g.arcTo(x, y, x + ww, y, rad); g.closePath();
  };
  const perimeter = () => {
    const rad = Math.max(0.001, r), a = Math.max(0, w - 2 * rad), b = Math.max(0, h - 2 * rad), q = Math.PI * rad / 2;
    return { rad, a, b, q, L: 2 * a + 2 * b + 4 * q };
  };
  // point on the edge at arc length s: [x, y, normalX, normalY]
  const at = s => {
    const { rad, a, b, q, L } = P; s = ((s % L) + L) % L;
    const cxa = x0 + rad, cya = y0 + rad, cxb = x0 + w - rad, cyb = y0 + h - rad;
    const arc = (cx, cy, ang) => [cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, Math.cos(ang), Math.sin(ang)];
    if (s < a) return [cxa + s, y0, 0, -1]; s -= a;
    if (s < q) return arc(cxb, cya, -Math.PI / 2 + s / rad); s -= q;
    if (s < b) return [x0 + w, cya + s, 1, 0]; s -= b;
    if (s < q) return arc(cxb, cyb, s / rad); s -= q;
    if (s < a) return [cxb - s, y0 + h, 0, 1]; s -= a;
    if (s < q) return arc(cxa, cyb, Math.PI / 2 + s / rad); s -= q;
    if (s < b) return [x0, cyb - s, -1, 0]; s -= b;
    return arc(cxa, cya, Math.PI + s / rad);
  };

  // --- layout ---
  const fit = () => {
    const cs = getComputedStyle(el);
    w = el.offsetWidth; h = el.offsetHeight;
    S = Math.max(0.85, Math.min(1.3, Math.min(w, h) / 280)); // ornament scale follows the card size
    sp = opt.spread ?? (SPREAD[opt.theme] ?? 30) * (ORNATE.includes(opt.theme) ? S : 1);
    r = opt.radius ?? (parseFloat(cs.borderTopLeftRadius) || 0);
    r = Math.min(r, w / 2, h / 2);
    const bl = parseFloat(cs.borderLeftWidth) || 0, bt = parseFloat(cs.borderTopWidth) || 0;
    W = w + sp * 2; H = h + sp * 2; x0 = sp; y0 = sp;
    dpr = Math.min(devicePixelRatio || 1, 2);
    Object.assign(canvas.style, { left: -(sp + bl) + 'px', top: -(sp + bt) + 'px', width: W + 'px', height: H + 'px' });
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    dark = detectTone();
    if (!w || !h) return;
    P = perimeter();
    seedState = (opt.seed * 7) >>> 0 || 1;
    crust = Array.from({ length: Math.round(P.L / 7) }, () => {
      const speck = srnd() < 0.18;
      return { s: srnd() * P.L, off: speck ? 1 + srnd() * 5 : -1.5 + srnd() * 3.5, sz: speck ? 0.8 + srnd() * 1.4 : 1.4 + srnd() * 3,
        ph: srnd() * 6.3, shade: speck ? (dark ? 230 : 20) : (dark ? 140 + srnd() * 90 : 40 + srnd() * 90), pts: Array.from({ length: 6 }, () => 0.55 + srnd() * 0.6) };
    });
    if (opt.theme === 'blaze') {
      cell = W * H > 260000 ? 4 : 3;
      bw = Math.ceil(W / cell); bh = Math.ceil(H / cell);
      buf = document.createElement('canvas'); buf.width = bw; buf.height = bh; bctx = buf.getContext('2d'); bimg = bctx.createImageData(bw, bh);
      small = document.createElement('canvas'); small.width = Math.ceil(bw / 3); small.height = Math.ceil(bh / 3); sctx = small.getContext('2d');
      buildLut();
    }
    orn = null; vinePts = []; thorns = []; leaves = []; bulbs = []; traces = []; motes.length = 0; pulses.length = 0;
    if (opt.theme === 'gothic') buildGothic();
    else if (opt.theme === 'deco') buildDeco();
    else if (opt.theme === 'circuit') buildCircuit();
    if (orn) buildFx();
  };

  reseed();
  const ro = new ResizeObserver(fit); ro.observe(el);
  const io = new IntersectionObserver(e => { visible = e[0].isIntersecting; }, { rootMargin: '60px' }); io.observe(el);
  const on = () => { hovered = true; };
  const off = () => { hovered = el.matches(':focus-within'); };
  const blur = () => { hovered = el.matches(':hover'); };
  el.addEventListener('pointerenter', on); el.addEventListener('pointerleave', off);
  el.addEventListener('focusin', on); el.addEventListener('focusout', blur);

  // --- themes ---
  const ink = a => dark ? `rgba(255,255,255,${a})` : `rgba(17,16,20,${a})`;

  const drawBloom = (L, I) => {
    const cx = x0 + w / 2, cy = y0 + h / 2, cols = opt.colors;
    const g = ctx.createConicGradient ? ctx.createConicGradient(t * 0.9, cx, cy) : ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
    cols.forEach((c, i) => g.addColorStop(i / cols.length, c)); g.addColorStop(1, cols[0]);
    ctx.strokeStyle = g;
    if (dark) ctx.globalCompositeOperation = 'lighter';
    for (const [lw, a] of [[18, 0.07], [10, 0.14], [5, 0.22]]) {
      ctx.globalAlpha = a * L * I; ctx.lineWidth = lw; roundRect(ctx, x0, y0, w, h, r); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = Math.min(1, (0.35 + 0.65 * L) * I); ctx.lineWidth = opt.width;
    roundRect(ctx, x0, y0, w, h, r); ctx.stroke();
    // a bright streak travelling along the edge
    const head = (t * 140) % P.L, seg = 36, len = 90;
    ctx.lineCap = 'round'; ctx.strokeStyle = dark ? '#ffffff' : cols[3 % cols.length];
    let prev = at(head);
    for (let i = 1; i <= seg; i++) {
      const cur = at(head - i * len / seg), f = 1 - i / seg;
      ctx.globalAlpha = f * L * I * (dark ? 0.95 : 0.75); ctx.lineWidth = opt.width * 0.6 + 2.2 * f;
      ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(cur[0], cur[1]); ctx.stroke();
      prev = cur;
    }
    ctx.lineCap = 'butt'; ctx.globalAlpha = 1;
  };

  const jitter = s => Math.sin(s * 0.11 + t * 2.1 + phases[0]) * 0.5 + Math.sin(s * 0.27 - t * 3.3 + phases[1]) * 0.3 + Math.sin(s * 0.61 + t * 5.2 + phases[2]) * 0.2;
  const drawVoid = (L, I, k) => {
    const amp = (1.2 + 2.2 * L) * (1 + flash), step = 5;
    // halo
    if (dark) ctx.globalCompositeOperation = 'lighter';
    for (const [lw, a] of [[22, 0.025], [12, 0.05], [6, 0.1]]) {
      ctx.globalAlpha = a * L * I * (1 + flash); ctx.strokeStyle = ink(1); ctx.lineWidth = lw;
      roundRect(ctx, x0, y0, w, h, r); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    // speed lines
    const nStreak = Math.round(26 * L * opt.intensity);
    while (streaks.length < nStreak) streaks.push({ s: Math.random() * P.L, off: 5 + Math.random() * 6, len: 8 + Math.random() * 22, life: 0, max: 0.15 + Math.random() * 0.5, wd: 0.6 + Math.random() * 1.4 });
    if (streaks.length > nStreak) streaks.length = nStreak;
    for (const s of streaks) {
      s.life += k; if (s.life > s.max) Object.assign(s, { s: Math.random() * P.L, life: 0, len: 8 + Math.random() * 22 * (1 + flash) });
      const [px, py, nx, ny] = at(s.s), f = Math.sin(Math.min(1, s.life / s.max) * Math.PI);
      ctx.strokeStyle = ink(0.55 * f * I); ctx.lineWidth = s.wd;
      ctx.beginPath(); ctx.moveTo(px + nx * s.off, py + ny * s.off); ctx.lineTo(px + nx * (s.off + s.len), py + ny * (s.off + s.len)); ctx.stroke();
    }
    // crackling edge
    ctx.beginPath();
    for (let s = 0; s <= P.L; s += step) {
      const [px, py, nx, ny] = at(s), j = jitter(s) * amp;
      s ? ctx.lineTo(px + nx * j, py + ny * j) : ctx.moveTo(px + nx * j, py + ny * j);
    }
    ctx.closePath();
    ctx.strokeStyle = ink(Math.min(1, (0.55 + 0.45 * L) * I)); ctx.lineWidth = 1.6 + L; ctx.stroke();
    // crust
    for (const c of crust) {
      const [px, py, nx, ny] = at(c.s + t * 4), o = c.off * (0.6 + 0.6 * L) + Math.sin(t * 3 + c.ph) * 0.6;
      const x = px + nx * o, y = py + ny * o, sz = c.sz * (0.6 + 0.5 * L), tx = -ny, ty = nx, v = c.shade | 0;
      ctx.fillStyle = `rgba(${v},${v},${v},${0.35 + 0.6 * L})`;
      ctx.beginPath();
      for (let j = 0; j < 6; j++) {
        const ang = j / 6 * Math.PI * 2, rad = sz * c.pts[j], lx = Math.cos(ang) * rad * 1.7, ly = Math.sin(ang) * rad * 0.7;
        const qx = x + lx * tx + ly * nx, qy = y + lx * ty + ly * ny;
        j ? ctx.lineTo(qx, qy) : ctx.moveTo(qx, qy);
      }
      ctx.closePath(); ctx.fill();
    }
    // shards flung outward
    const nShard = Math.round(36 * L * opt.intensity);
    while (shards.length < nShard) {
      const s = Math.random() * P.L, [px, py, nx, ny] = at(s), v = (18 + Math.random() * 70) * (0.6 + L);
      shards.push({ x: px, y: py, vx: nx * v + (Math.random() - 0.5) * 12, vy: ny * v + (Math.random() - 0.5) * 12, sz: 0.8 + Math.random() * 2.2, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 8, life: 0, max: 0.5 + Math.random() * 1.2 });
    }
    ctx.fillStyle = dark ? '#e9e9e9' : '#111014';
    for (let i = shards.length - 1; i >= 0; i--) {
      const p = shards[i]; p.life += k; p.x += p.vx * k; p.y += p.vy * k; p.rot += p.vr * k;
      if (p.life > p.max) { shards.splice(i, 1); continue; }
      ctx.globalAlpha = (1 - p.life / p.max) * I;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.beginPath(); ctx.moveTo(-p.sz, -p.sz * 0.4); ctx.lineTo(p.sz * 0.2, -p.sz * 0.7); ctx.lineTo(p.sz, p.sz * 0.1); ctx.lineTo(-p.sz * 0.3, p.sz * 0.6); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  };

  const drawBlaze = (L, I, k) => {
    const d = bimg.data; d.fill(0);
    const cx = x0 + w / 2, cy = y0 + h / 2, hw = w / 2 - r, hh = h / 2 - r;
    const len0 = sp * 0.95 * (0.35 + 0.65 * L), gain = I * (1 + 0.06 * Math.sin(t * 13) + 0.04 * Math.sin(t * 23 + 1) + 0.5 * flash);
    const maxLen = len0 * 1.3;
    for (let yy = 0; yy < bh; yy++) {
      const py = (yy + 0.5) * cell, dy = py - cy, qy = Math.abs(dy) - hh;
      for (let xx = 0; xx < bw; xx++) {
        const px = (xx + 0.5) * cell, qx = Math.abs(px - cx) - hw;
        const mx = Math.max(qx, 0), my = Math.max(qy, 0), outer = Math.sqrt(mx * mx + my * my);
        const sd = outer + Math.min(Math.max(qx, qy), 0) - r;
        if (sd < -6 || sd > maxLen) continue;
        // which way the edge faces: flames are longest on top, shortest underneath
        let ny = qy > qx ? Math.sign(dy) : 0;
        if (qx > 0 && qy > 0) ny = Math.sign(dy) * my / (outer || 1);
        const up = Math.max(0, -ny), len = len0 * (0.55 + 0.75 * up);
        const base = sd >= 0 ? 1 - sd / len : 1 + sd / 6;
        if (base <= 0) continue;
        const X = px / 46, Y = py / 46;
        const wv = fbm2(X * 1.6, Y * 1.3 + t * 0.8);
        const n = fbm4(X * 3.6 + wv * 1.3, Y * 1.8 + t * 2.6);
        // a continuous hot line along the edge, so short flames never break into dots
        const rim = Math.abs(sd) < 5 ? (1 - Math.abs(sd) / 5) * (0.42 + 0.25 * L) : 0;
        const v = Math.max(flame(base, n), rim) * gain;
        if (v <= 0) continue;
        const li = (v >= 1 ? 255 : (v * 255) | 0) * 4, o = (yy * bw + xx) * 4;
        d[o] = lut[li]; d[o + 1] = lut[li + 1]; d[o + 2] = lut[li + 2]; d[o + 3] = lut[li + 3];
      }
    }
    bctx.putImageData(bimg, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (dark) {
      ctx.globalCompositeOperation = 'lighter';
      sctx.clearRect(0, 0, small.width, small.height); sctx.drawImage(buf, 0, 0, small.width, small.height);
      ctx.globalAlpha = 0.45 * Math.min(1, I); ctx.drawImage(small, 0, 0, W, H); ctx.globalAlpha = 1;
    }
    ctx.drawImage(buf, 0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    // embers
    const nEmber = Math.round(16 * L * opt.intensity);
    while (embers.length < nEmber) {
      let s, e; do { s = Math.random() * P.L; e = at(s); } while (e[3] > 0.2 && Math.random() < 0.8);
      embers.push({ x: e[0] + e[2] * 4, y: e[1] + e[3] * 4, vy: -(18 + Math.random() * 50), sw: 6 + Math.random() * 14, ph: Math.random() * 6.3, sz: 0.7 + Math.random() * 1.4, life: 0, max: 0.8 + Math.random() * 1.6, c: 180 + ((Math.random() * 70) | 0) });
    }
    if (dark) ctx.globalCompositeOperation = 'lighter';
    for (let i = embers.length - 1; i >= 0; i--) {
      const e = embers[i]; e.life += k; e.y += e.vy * k; e.x += Math.sin(t * 3 + e.ph) * e.sw * k;
      if (e.life > e.max || e.y < 0) { embers.splice(i, 1); continue; }
      const f = 1 - e.life / e.max, l = e.c * 4;
      ctx.fillStyle = `rgba(${lut[l]},${lut[l + 1]},${lut[l + 2]},${f})`;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.sz, 0, 7); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  };


  // ---------- ornamental themes: gothic, deco, circuit ----------
  // Each builds a static layer once per size (the heavy filigree), then animates on top of it.
  const METALS = {
    gold:   ['#5e4113', '#b8892f', '#f6e3a1', '#c99a3c', '#6b4a16'],
    silver: ['#3e434b', '#9aa3ae', '#f4f7fa', '#a7afba', '#4a4f58'],
    iron:   ['#0f0d10', '#2f2a2e', '#5a5258', '#2f2a2e', '#141114'],
    bone:   ['#5e5344', '#c9b994', '#fbf3dd', '#d1c29f', '#6e6252']
  };
  let orn = null, tmp = null, tctx = null, glowC = null, S = 1, neonRGB = [34, 211, 238];
  let vinePts = [], thorns = [], leaves = [], bulbs = [], traces = [];
  const motes = [], pulses = [];
  const layer = () => {
    const c = document.createElement('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return [c, g];
  };
  const metalStops = () => Array.isArray(opt.metal) ? opt.metal
    : METALS[opt.metal !== 'auto' ? opt.metal : opt.theme === 'gothic' && !dark ? 'iron' : 'gold'] || METALS.gold;
  const metalFill = g => {
    const m = metalStops(), gr = g.createLinearGradient(0, 0, W, H);
    m.forEach((c, i) => gr.addColorStop(i / (m.length - 1), c));
    return gr;
  };
  const corners = () => [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  // which straight edge a perimeter position is on: k = 0 at the corner end, 1 at the middle
  const edgeKey = q => {
    const segs = [P.a, P.q, P.b, P.q, P.a, P.q, P.b, P.q];
    let acc = 0;
    for (let i = 0; i < 8; i++) {
      const len = segs[i];
      if (q < acc + len) {
        if (i % 2) return null;
        const u = q - acc;
        return { k: 1 - Math.abs(u - len / 2) / (len / 2 || 1), dEnd: Math.min(u, len - u) };
      }
      acc += len;
    }
    return null;
  };

  const buildGothic = () => {
    const s = S, d1 = 4 * s, d2 = 12 * s, mid = 8 * s;
    let g; [orn, g] = layer();
    const fill = metalFill(g);
    g.strokeStyle = fill; g.fillStyle = fill; g.lineCap = 'round'; g.lineJoin = 'round';
    // double rule
    g.lineWidth = 1.6 * s; roundRect(g, x0 - d2, y0 - d2, w + 2 * d2, h + 2 * d2, r + d2); g.stroke();
    g.lineWidth = 1 * s; roundRect(g, x0 - d1, y0 - d1, w + 2 * d1, h + 2 * d1, r + d1); g.stroke();
    // a chain of diamonds between the rules, kept clear of the corners
    const zone = 44 * s, box = [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]];
    for (let q = 0; q < P.L; q += 15 * s) {
      const [px, py, nx, ny] = at(q), x = px + nx * mid, y = py + ny * mid;
      if (box.some(([cx, cy]) => Math.hypot(x - cx, y - cy) < zone)) continue;
      g.save(); g.translate(x, y); g.rotate(Math.atan2(ny, nx)); g.beginPath();
      g.moveTo(-2.4 * s, 0); g.lineTo(0, -1.5 * s); g.lineTo(2.4 * s, 0); g.lineTo(0, 1.5 * s); g.closePath(); g.fill();
      g.restore();
    }
    // spires at the middle of each edge (+x points away from the card)
    const spire = (x, y, ang, tall) => {
      g.save(); g.translate(x, y); g.rotate(ang);
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, 0, 3.6 * s, 0, 7); g.fill();
      g.globalCompositeOperation = 'source-over';
      const L = (tall ? 18 : 11) * s;
      g.beginPath(); g.moveTo(0, -3.2 * s); g.quadraticCurveTo(L * 0.5, -3.8 * s, L, 0); g.quadraticCurveTo(L * 0.5, 3.8 * s, 0, 3.2 * s); g.closePath(); g.fill();
      g.beginPath(); g.arc(L + 2.4 * s, 0, 1.5 * s, 0, 7); g.fill();
      g.lineWidth = 1 * s;
      for (const a of [-1, 0, 1]) { g.beginPath(); g.arc((-4 + Math.abs(a) * 1.6) * s, a * 3.3 * s, 1.8 * s, 0, 7); g.stroke(); }
      g.restore();
    };
    spire(x0 + w / 2, y0 - d2, -Math.PI / 2, true); spire(x0 + w / 2, y0 + h + d2, Math.PI / 2, true);
    spire(x0 - d2, y0 + h / 2, Math.PI, false); spire(x0 + w + d2, y0 + h / 2, 0, false);
    // corner medallions with a lancet finial and scrollwork; drawn once, mirrored to each corner
    const lift = 0.2929 * (r + d2) + 3 * s;
    for (const [sx, sy] of corners()) {
      const ccx = sx > 0 ? x0 + r : x0 + w - r, ccy = sy > 0 ? y0 + r : y0 + h - r;
      g.save(); g.translate(ccx - sx * 0.7071 * (r + d2), ccy - sy * 0.7071 * (r + d2)); g.scale(sx, sy);
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, 0, 12.5 * s, 0, 7); g.fill();
      g.globalCompositeOperation = 'source-over';
      g.lineWidth = 1.8 * s; g.beginPath(); g.arc(0, 0, 11 * s, 0, 7); g.stroke();
      g.lineWidth = 0.9 * s; g.beginPath(); g.arc(0, 0, 8.6 * s, 0, 7); g.stroke();
      // a quatrefoil of four pointed lobes, with a cross at its heart
      g.lineWidth = 1.2 * s;
      for (let i = 0; i < 4; i++) {
        g.save(); g.rotate(i * Math.PI / 2); g.beginPath();
        g.moveTo(0, 0); g.quadraticCurveTo(-4.6 * s, -3.4 * s, 0, -7.6 * s); g.quadraticCurveTo(4.6 * s, -3.4 * s, 0, 0); g.stroke();
        g.restore();
      }
      g.beginPath(); g.arc(0, 0, 1.6 * s, 0, 7); g.fill();
      g.save(); g.rotate(-3 * Math.PI / 4);
      g.beginPath(); g.moveTo(11 * s, 0); g.quadraticCurveTo(19 * s, -5 * s, 30 * s, 0); g.quadraticCurveTo(19 * s, 5 * s, 11 * s, 0); g.fill();
      g.beginPath(); g.arc(33 * s, 0, 1.7 * s, 0, 7); g.fill();
      for (const side of [-1, 1]) { g.beginPath(); g.moveTo(16 * s, side * 2.2 * s); g.lineTo(12.5 * s, side * 6.8 * s); g.lineTo(18.5 * s, side * 3 * s); g.fill(); }
      g.restore();
      for (const swap of [false, true]) {
        g.save(); if (swap) g.transform(0, 1, 1, 0, 0, 0); g.translate(0, -lift + 6 * s);
        g.lineWidth = 1.3 * s; g.beginPath();
        g.moveTo(9 * s, 0); g.bezierCurveTo(16 * s, -7 * s, 26 * s, 2 * s, 35 * s, -3 * s); g.stroke();
        g.beginPath(); g.arc(35 * s, 0.4 * s, 3.4 * s, -Math.PI / 2, Math.PI * 0.9); g.stroke();
        g.beginPath(); g.ellipse(21 * s, -4.5 * s, 3.2 * s, 1.3 * s, -0.5, 0, 7); g.fill();
        g.restore();
      }
      g.restore();
    }
    // thorny vines along the edges: geometry only, drawn (and grown) every frame
    const dv = d2 + 6 * s, per = 26 * s, amp = 2.6 * s;
    for (let q = 0; q < P.L; q += 2.5 * s) {
      const e = edgeKey(q), [px, py, nx, ny] = at(q);
      const gap = !e || e.dEnd + r < 40 * s;
      const off = dv + Math.sin(q / per * Math.PI * 2) * amp;
      vinePts.push({ x: px + nx * off, y: py + ny * off, k: e ? e.k : 2, gap });
    }
    for (let q = per * 0.25; q < P.L; q += per) {
      for (const [dq, kind] of [[0, 'thorn'], [per / 2, 'leaf']]) {
        const qq = q + dq, e = edgeKey(qq);
        if (!e || e.dEnd + r < 44 * s) continue;
        const [px, py, nx, ny] = at(qq), off = dv + (kind === 'thorn' ? amp : -amp), x = px + nx * off, y = py + ny * off;
        if (kind === 'thorn') thorns.push({ k: e.k, pts: [[x - ny * 1.6 * s, y + nx * 1.6 * s], [x + nx * 5 * s, y + ny * 5 * s], [x + ny * 1.6 * s, y - nx * 1.6 * s]] });
        else leaves.push({ k: e.k, x: x - nx * 2.6 * s, y: y - ny * 2.6 * s, rot: Math.atan2(ny, nx) + 0.6 });
      }
    }
  };

  const buildDeco = () => {
    const s = S;
    let g; [orn, g] = layer();
    const fill = metalFill(g);
    g.strokeStyle = fill; g.fillStyle = fill; g.lineJoin = 'miter';
    // three stepped, notched frames
    [[4, 14, 1], [8, 10, 1.8], [12, 6, 1]].forEach(([o, c, lw]) => {
      o *= s; c *= s;
      const L = x0 - o, T = y0 - o, R = x0 + w + o, B = y0 + h + o;
      g.lineWidth = lw * s; g.beginPath();
      g.moveTo(L + c, T); g.lineTo(R - c, T); g.lineTo(R - c, T + c); g.lineTo(R, T + c); g.lineTo(R, B - c); g.lineTo(R - c, B - c);
      g.lineTo(R - c, B); g.lineTo(L + c, B); g.lineTo(L + c, B - c); g.lineTo(L, B - c); g.lineTo(L, T + c); g.lineTo(L + c, T + c); g.closePath(); g.stroke();
    });
    // nested chevrons at the middle of each edge (+x points away from the card)
    const chevrons = (x, y, ang) => {
      g.save(); g.translate(x, y); g.rotate(ang); g.lineWidth = 1.3 * s;
      for (let i = 0; i < 3; i++) {
        const half = (9 - 3 * i) * s, base = (3 + 3.2 * i) * s, tip = base + (5 - i) * s;
        g.beginPath(); g.moveTo(base, -half); g.lineTo(tip, 0); g.lineTo(base, half); g.stroke();
      }
      g.restore();
    };
    const o3 = 12 * s;
    chevrons(x0 + w / 2, y0 - o3, -Math.PI / 2); chevrons(x0 + w / 2, y0 + h + o3, Math.PI / 2);
    chevrons(x0 - o3, y0 + h / 2, Math.PI); chevrons(x0 + w + o3, y0 + h / 2, 0);
    // marquee bulbs along the middle frame, numbered in order around the card
    const o = 8 * s, c = 10 * s, stepB = 13 * s, gapMid = 16 * s;
    const runs = [[x0 - o + c, y0 - o, x0 + w + o - c, y0 - o], [x0 + w + o, y0 - o + c, x0 + w + o, y0 + h + o - c],
      [x0 + w + o - c, y0 + h + o, x0 - o + c, y0 + h + o], [x0 - o, y0 + h + o - c, x0 - o, y0 - o + c]];
    let idx = 0;
    for (const [ax, ay, bx, by] of runs) {
      const len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.floor(len / stepB));
      const mx = (ax + bx) / 2, my = (ay + by) / 2;
      for (let i = 0; i <= n; i++) {
        const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n;
        if (Math.hypot(x - mx, y - my) < gapMid) continue; // leave room for the chevrons
        bulbs.push({ x, y, i: idx++ });
      }
    }
  };

  const buildCircuit = () => {
    const s = S, rgb = hex(opt.neon || '#22d3ee');
    neonRGB = dark ? rgb : rgb.map(v => Math.round(v * 0.6));
    const col = neonRGB.join(',');
    let g; [orn, g] = layer();
    g.lineCap = 'round'; g.lineJoin = 'round';
    seedState = (opt.seed * 13) >>> 0 || 1;
    const n = Math.max(8, Math.round(P.L / (30 * s)));
    for (let i = 0; i < n; i++) {
      const q = (i + 0.2 + srnd() * 0.6) / n * P.L, [px, py, nx, ny] = at(q);
      const tx = -ny, ty = nx, dir = srnd() < 0.5 ? -1 : 1;
      const a = (4 + srnd() * 8) * s, b = (4 + srnd() * 5) * s, c = (8 + srnd() * 26) * s;
      const p1 = [px + nx * a, py + ny * a], p2 = [p1[0] + (nx + tx * dir) * b * 0.7071, p1[1] + (ny + ty * dir) * b * 0.7071];
      const pts = [[px, py], p1, p2, [p2[0] + tx * dir * c, p2[1] + ty * dir * c]];
      const cum = [0];
      for (let j = 1; j < pts.length; j++) cum.push(cum[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
      traces.push({ pts, cum, len: cum[cum.length - 1] });
      g.strokeStyle = `rgba(${col},${dark ? 0.55 : 0.7})`; g.lineWidth = 1.1 * s;
      g.beginPath(); pts.forEach(([x, y], j) => j ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
      const [ex, ey] = pts[pts.length - 1];
      g.lineWidth = 1 * s; g.beginPath(); g.arc(ex, ey, 2 * s, 0, 7); g.stroke();
      if (srnd() < 0.35) { g.fillStyle = `rgba(${col},${dark ? 0.6 : 0.75})`; g.fillRect(p1[0] - 1.4 * s, p1[1] - 1.4 * s, 2.8 * s, 2.8 * s); }
    }
    g.strokeStyle = `rgba(${col},${dark ? 0.75 : 0.85})`; g.lineWidth = 1.3;
    roundRect(g, x0, y0, w, h, r); g.stroke();
  };

  const buildFx = () => {
    [tmp, tctx] = layer();
    glowC = document.createElement('canvas');
    glowC.width = Math.max(1, Math.round(orn.width / 4)); glowC.height = Math.max(1, Math.round(orn.height / 4));
    glowC.getContext('2d').drawImage(orn, 0, 0, glowC.width, glowC.height);
  };

  const drawOrnament = (L, I, k, live, gleam) => {
    if (dark) {
      const fl = opt.theme === 'gothic' ? 0.85 + 0.1 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 13.7 + 1) : 1;
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, 0.55 * L * fl * I);
      ctx.drawImage(glowC, 0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = Math.min(1, (0.5 + 0.5 * L) * I); ctx.drawImage(orn, 0, 0, W, H); ctx.globalAlpha = 1;
    live(L, I, k);
    if (!gleam) return;
    // a sheen sweeping across the metal
    const gp = ((t * 0.22 * (1 + L)) % 1.7) - 0.35, cl = v => Math.min(1, Math.max(0, v));
    if (gp < -0.08 || gp > 1.08) return;
    tctx.globalCompositeOperation = 'source-over'; tctx.clearRect(0, 0, W, H); tctx.drawImage(orn, 0, 0, W, H);
    tctx.globalCompositeOperation = 'source-atop';
    const gg = tctx.createLinearGradient(0, 0, W, H);
    gg.addColorStop(cl(gp - 0.07), 'rgba(255,255,255,0)'); gg.addColorStop(cl(gp), 'rgba(255,255,255,0.95)'); gg.addColorStop(cl(gp + 0.07), 'rgba(255,255,255,0)');
    tctx.fillStyle = gg; tctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
    ctx.globalAlpha = Math.min(1, (0.35 + 0.65 * L) * I * (dark ? 0.9 : 0.7));
    ctx.drawImage(tmp, 0, 0, W, H);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  };

  const drawGothicLive = (L, I, k) => {
    // vines grow from the corners toward the middle of each edge
    const grow = Math.min(1, 0.12 + 0.88 * L), fill = metalFill(ctx);
    ctx.strokeStyle = fill; ctx.fillStyle = fill; ctx.lineWidth = 1.1 * S; ctx.lineCap = 'round';
    ctx.globalAlpha = Math.min(1, (0.5 + 0.5 * L) * I);
    ctx.beginPath(); let pen = false;
    for (const p of vinePts) {
      if (!p.gap && p.k <= grow) { pen ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); pen = true; } else pen = false;
    }
    ctx.stroke();
    for (const th of thorns) if (th.k <= grow) {
      ctx.beginPath(); ctx.moveTo(th.pts[0][0], th.pts[0][1]); ctx.lineTo(th.pts[1][0], th.pts[1][1]); ctx.lineTo(th.pts[2][0], th.pts[2][1]); ctx.closePath(); ctx.fill();
    }
    for (const lf of leaves) if (lf.k <= grow - 0.05) { ctx.beginPath(); ctx.ellipse(lf.x, lf.y, 2.8 * S, 1.2 * S, lf.rot, 0, 7); ctx.fill(); }
    ctx.lineCap = 'butt'; ctx.globalAlpha = 1;
    // dust drifting in candlelight (dark pages only)
    if (!dark) return;
    const n = Math.round(12 * L);
    while (motes.length < n) {
      const [px, py, nx, ny] = at(Math.random() * P.L), off = (6 + Math.random() * 20) * S;
      motes.push({ x: px + nx * off, y: py + ny * off, vy: -(3 + Math.random() * 9), ph: Math.random() * 6.3, sz: 0.6 + Math.random() * 0.9, life: 0, max: 2 + Math.random() * 3 });
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i]; m.life += k; m.y += m.vy * k; m.x += Math.sin(t + m.ph) * 3 * k;
      if (m.life > m.max) { motes.splice(i, 1); continue; }
      const a = Math.sin(m.life / m.max * Math.PI) * (0.6 + 0.4 * Math.sin(t * 5 + m.ph));
      ctx.fillStyle = `rgba(255,214,140,${a * I})`; ctx.beginPath(); ctx.arc(m.x, m.y, m.sz, 0, 7); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  };

  const drawDecoLive = (L, I) => {
    const s = S, fill = metalFill(ctx), o = 12 * s;
    // sunburst fans opening from each outer corner
    for (const [sx, sy] of corners()) {
      ctx.save(); ctx.translate(sx > 0 ? x0 - o : x0 + w + o, sy > 0 ? y0 - o : y0 + h + o); ctx.scale(sx, sy);
      ctx.fillStyle = fill;
      for (let i = 0; i < 9; i++) {
        const ang = Math.PI + (i + 0.5) / 9 * Math.PI / 2, long = i % 2 === 0;
        const len = (long ? 27 : 16) * s * (0.45 + 0.55 * L), wv = 0.5 + 0.5 * Math.sin(t * 3 - i * 0.7), half = long ? 0.085 : 0.065;
        ctx.globalAlpha = Math.min(1, (0.45 + 0.55 * L * (0.6 + 0.4 * wv)) * I);
        ctx.beginPath(); ctx.moveTo(Math.cos(ang) * 4 * s, Math.sin(ang) * 4 * s);
        ctx.lineTo(Math.cos(ang - half) * len, Math.sin(ang - half) * len); ctx.lineTo(Math.cos(ang + half) * len, Math.sin(ang + half) * len);
        ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = Math.min(1, I); ctx.strokeStyle = fill; ctx.lineWidth = 1.2 * s;
      ctx.beginPath(); ctx.arc(0, 0, 4 * s, Math.PI, Math.PI * 1.5); ctx.stroke();
      ctx.restore();
    }
    // marquee lights chasing around the frame
    for (const b of bulbs) {
      const on = Math.sin(b.i * 0.8 - t * 6) > 0.45 - 0.35 * (1 - L);
      if (on) {
        if (dark) {
          ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,220,150,${0.35 * L * I})`;
          ctx.beginPath(); ctx.arc(b.x, b.y, 4.2 * s, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
        }
        ctx.fillStyle = dark ? '#fff4d6' : '#8a6420';
      } else ctx.fillStyle = dark ? 'rgba(120,92,40,.7)' : 'rgba(20,16,10,.18)';
      ctx.globalAlpha = Math.min(1, I); ctx.beginPath(); ctx.arc(b.x, b.y, 1.6 * s, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const tracePoint = (tr, u) => {
    let j = 1; while (j < tr.cum.length - 1 && tr.cum[j] < u) j++;
    const [ax, ay] = tr.pts[j - 1], [bx, by] = tr.pts[j], f = (u - tr.cum[j - 1]) / ((tr.cum[j] - tr.cum[j - 1]) || 1);
    return [ax + (bx - ax) * f, ay + (by - ay) * f];
  };
  const drawCircuitLive = (L, I, k) => {
    const n = Math.round((4 + 12 * L) * opt.intensity), col = neonRGB.join(',');
    while (pulses.length < n && traces.length) {
      const edge = Math.random() < 0.2;
      pulses.push({ tr: traces[(Math.random() * traces.length) | 0], edge, q: Math.random() * P.L, u: 0, v: (45 + Math.random() * 75) * S });
    }
    if (pulses.length > n) pulses.length = n;
    if (dark) ctx.globalCompositeOperation = 'lighter';
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i], len = p.edge ? 70 * S : p.tr.len;
      p.u += p.v * k;
      if (p.u > len + 14 * S) { pulses.splice(i, 1); continue; }
      for (let j = 0; j < 7; j++) {
        const u = p.u - j * 2.2 * S; if (u < 0 || u > len) continue;
        const [x, y] = p.edge ? at(p.q + u) : tracePoint(p.tr, u), f = 1 - j / 7;
        ctx.fillStyle = j === 0 && dark ? `rgba(255,255,255,${I})` : `rgba(${col},${f * I})`;
        ctx.beginPath(); ctx.arc(x, y, (0.9 + f) * S, 0, 7); ctx.fill();
      }
      if (!p.edge && p.u > len && p.u < len + 14 * S) { // the end pad flashes when a pulse arrives
        const [ex, ey] = p.tr.pts[p.tr.pts.length - 1];
        ctx.fillStyle = `rgba(${col},${(1 - (p.u - len) / (14 * S)) * I})`; ctx.beginPath(); ctx.arc(ex, ey, 2.4 * S, 0, 7); ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  };

  // --- frame ---
  const draw = now => {
    raf = requestAnimationFrame(draw);
    const dt = Math.min((now - last) / 1000 || 0, 0.05); last = now;
    if (!visible || !P) return;
    const k = running ? dt * opt.speed * (reduce ? 0.15 : 1) : 0;
    t += k;
    const target = opt.hover === 'always' ? 1 : hovered ? 1 : opt.hover === 'only' ? 0 : opt.idle;
    level += (target - level) * Math.min(1, dt * 5);
    if (running && !reduce && (nextFlash -= k) <= 0) { flash = 1; nextFlash = 5 + Math.random() * 4; }
    flash = Math.max(0, flash - k * 1.8);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (level < 0.01) return;
    const I = opt.intensity;
    if (opt.theme === 'bloom') drawBloom(level, I);
    else if (opt.theme === 'void') drawVoid(level, I, k);
    else if (opt.theme === 'blaze') drawBlaze(level, I, k);
    else if (orn) drawOrnament(level, I, k, opt.theme === 'gothic' ? drawGothicLive : opt.theme === 'deco' ? drawDecoLive : drawCircuitLive, opt.theme !== 'circuit');
  };
  fit();
  raf = requestAnimationFrame(draw);

  return {
    set(next) {
      const relayout = ['theme', 'spread', 'radius', 'tone', 'seed', 'metal', 'neon'].some(key => key in next);
      Object.assign(opt, next);
      if ('seed' in next) reseed();
      if ('palette' in next && opt.theme === 'blaze') buildLut();
      if (relayout) { shards.length = 0; streaks.length = 0; embers.length = 0; fit(); }
    },
    /** Re-measure after the card's size or corners change without a resize event. */
    refresh() { fit(); },
    pause() { running = false; },
    play() { running = true; },
    get paused() { return !running; },
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      el.removeEventListener('pointerenter', on); el.removeEventListener('pointerleave', off);
      el.removeEventListener('focusin', on); el.removeEventListener('focusout', blur);
      canvas.remove();
    }
  };
}
