/* eslint-disable -- vendored as-is from the UI library */
// Morpho, from the UI library. Dependency-free.

/**
 * Morpho — fluorescent butterflies fluttering about, for web backgrounds.
 * Dependency-free, Canvas 2D. See README.md for options and framework examples.
 */
// [light near the body, wing, wing edge, glow]
const MORPHO_PALETTES = {
  electric: ['#d2feff', '#10b4ff', '#0a2be0', '#1f86ff'],
  lagoon:   ['#e2fff4', '#00d9e8', '#046a9c', '#00c8ff'],
  ultra:    ['#e3d9ff', '#5a4bff', '#2a0fa8', '#6a4dff'],
  neon:     ['#fff3ff', '#ff3fd0', '#8a0fa8', '#ff45d8'],
};
const MORPHO_GROUNDS = { white: '#ffffff', beige: '#f1e8d8', black: '#05060a' };

const morphoRgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const morphoMix = (a, b, k) => { const x = morphoRgb(a), y = morphoRgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k))})`; };

// Wings lie in a box: x runs from the body (0) to the tip (1), y from the head (-0.9) to the tail (1).
const MORPHO_WINGS = {
  fore: {
    edge: 'M0-.1C.2-.42.62-.86.93-.84C1.03-.82.98-.62.93-.5C.86-.32.86-.16.8-.02C.56.12.24.14 0 .08Z',
    veins: 'M.02-.05C.3-.36.6-.66.9-.78M.02-.04C.34-.3.62-.5.92-.6M.02-.03C.34-.2.62-.3.9-.36M.02-.01C.32-.08.6-.12.84-.14',
    spots: [[0.86, -0.7], [0.87, -0.57], [0.83, -0.42], [0.81, -0.28], [0.77, -0.13]],
  },
  hind: {
    edge: 'M0-.02C.26-.06.56-.06.72.06C.8.16.74.24.76.34C.72.42.72.5.66.58C.6.62.58.7.5.74C.42.76.38.84.3.84C.18.8.08.52 0 .3Z',
    veins: 'M.02.06C.28.08.5.12.72.2M.02.09C.28.18.5.3.68.44M.02.12C.22.28.4.46.54.66M.02.15C.12.36.22.56.32.78',
    spots: [[0.68, 0.2], [0.67, 0.34], [0.6, 0.5], [0.48, 0.65], [0.32, 0.74]],
  },
};

export function createMorpho(canvas, options = {}) {
  const opt = Object.assign({
    flight: 'wander',   // 'wander' | 'swirl' | 'stream'
    palette: 'electric', // a built-in name, or [light, wing, edge, glow] colours
    paper: null,        // 'white', 'beige', 'black' or any #rrggbb; null keeps the canvas transparent
    dark: null,         // true for dark pages, false for light ones; null decides from paper
    count: null,        // how many butterflies; null picks a number that suits the canvas
    size: 1,            // size of the butterflies
    depth: 0.6,         // difference between near and far ones (0–1)
    glow: 0.7,          // strength of the fluorescent halo (0–1)
    dust: 0.5,          // glowing dust they leave behind (0–1)
    flap: 1,            // how fast the wings beat
    speed: 1,           // how fast they fly
    clear: null,        // [x, y, width, height] they stay out of, as fractions of the canvas
    perch: null,        // places to rest: a list of [x, y] fractions
    pointer: 'follow',  // 'follow' | 'flee' | 'none'; a press always scatters them
    fps: 60             // frames per second
  }, options);
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, t = Math.random() * 100, last = 0, shown = 0, raf = 0, dark = false;
  let visible = true, running = true, dirty = true, near = false, mx = 0, my = 0, flock = [], dust = [], startle = 0;

  const fit = () => {
    const w = W, h = H;
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (w && h) flock.forEach(b => { b.x *= W / w; b.y *= H / h; });
    dirty = true;
  };
  const ro = new ResizeObserver(fit); ro.observe(canvas); fit();
  const io = new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; }); io.observe(canvas);
  const onMove = e => {
    const r = canvas.getBoundingClientRect();
    mx = e.clientX - r.left; my = e.clientY - r.top;
    near = mx > 0 && mx < r.width && my > 0 && my < r.height;
  };
  const onDown = e => { onMove(e); if (near && opt.pointer !== 'none') startle = 1; };
  const onLeave = () => { near = false; };
  addEventListener('pointermove', onMove); addEventListener('pointerdown', onDown);
  document.addEventListener('pointerleave', onLeave);

  // Wing pictures, painted once: the bright upper side, the duller underside, and the halo.
  let artKey = '', art = null;
  const paint = () => {
    const cols = Array.isArray(opt.palette) ? opt.palette : MORPHO_PALETTES[opt.palette] || MORPHO_PALETTES.electric;
    const px = Math.max(32, Math.min(256, Math.ceil(base() * 1.5 * dpr / 16) * 16)), key = [cols, px, dark].join();
    if (key === artKey) return art;
    artKey = key;
    const [light, wing, edge, glow] = cols;
    const side = (part, under) => {
      const c = document.createElement('canvas'), g = c.getContext('2d'), { edge: d, veins, spots } = MORPHO_WINGS[part], shape = new Path2D(d);
      c.width = Math.ceil(px * 1.1); c.height = Math.ceil(px * 1.96); g.scale(px, px); g.translate(0.02, 0.92);
      const f = g.createRadialGradient(0, 0, 0, 0.1, 0, 1.15);
      const dull = (a, b, k) => under ? morphoMix(edge, wing, k) : morphoMix(a, b, k);
      f.addColorStop(0, dull(light, wing, 0.35)); f.addColorStop(0.28, dull(light, wing, 0.62)); f.addColorStop(0.62, under ? morphoMix(edge, wing, 0.75) : wing);
      f.addColorStop(0.86, morphoMix(wing, edge, 0.7)); f.addColorStop(1, edge);
      g.fillStyle = f; g.fill(shape); g.save(); g.clip(shape);
      g.strokeStyle = edge; g.globalAlpha = 0.75; g.lineWidth = 0.11; g.stroke(shape); // dark rim, inside the outline only
      g.globalAlpha = 0.45; g.lineWidth = 0.014; g.stroke(new Path2D(veins)); g.globalAlpha = 1;
      if (!under) { // a sheen across the middle, like light on scales
        const s = g.createLinearGradient(0.1, -0.5, 0.75, 0.4); s.addColorStop(0.2, 'rgba(255,255,255,0)'); s.addColorStop(0.45, 'rgba(255,255,255,.38)'); s.addColorStop(0.62, 'rgba(255,255,255,0)');
        g.fillStyle = s; g.fillRect(0, -1, 1.1, 2);
      }
      g.fillStyle = light; spots.forEach(([x, y], i) => { g.beginPath(); g.arc(x, y, 0.017 + 0.006 * (i % 2), 0, 7); g.fill(); });
      g.restore(); return c;
    };
    const halo = document.createElement('canvas'), h = halo.getContext('2d'), [r, g, b] = morphoRgb(glow); halo.width = halo.height = 96;
    const f = h.createRadialGradient(48, 48, 0, 48, 48, 48);
    [[0, 1], [0.16, 0.66], [0.4, 0.24], [0.72, 0.05], [1, 0]].forEach(([k, a]) => f.addColorStop(k, `rgba(${r},${g},${b},${a})`));
    h.fillStyle = f; h.fillRect(0, 0, 96, 96);
    return art = { px, halo, light, body: dark ? morphoMix(edge, light, 0.25) : morphoMix(edge, '#000000', 0.55), up: { fore: side('fore'), hind: side('hind') }, down: { fore: side('fore', true), hind: side('hind', true) } };
  };

  const base = () => Math.max(15, Math.min(34, Math.sqrt(W * H) * 0.029)) * opt.size; // length of one wing
  const born = first => {
    const a = Math.random() * 6.28, z = Math.random();
    return { x: first ? Math.random() * W : Math.random() < 0.5 ? -40 : W + 40, y: Math.random() * H, vx: Math.cos(a) * 40, vy: Math.sin(a) * 30, z, n: Math.random() * 1000,
      beat: Math.random() * 6.28, power: 1, roll: 0, rest: -1, calm: 4 + Math.random() * 14, open: 0 };
  };

  // Decides where each butterfly wants to go, then lets it get there in its own clumsy way.
  const fly = dt => {
    const want = opt.count == null ? Math.max(9, Math.min(46, Math.round(W * H / 30000 / Math.max(0.5, opt.size)))) : Math.max(0, Math.round(opt.count));
    while (flock.length < want) flock.push(born(shown === 0 || dirty)); flock.length = Math.min(flock.length, want);
    const S = Math.sqrt(W * H), pace = opt.speed, perches = Array.isArray(opt.perch) ? opt.perch : [];
    startle = Math.max(0, startle - dt * 1.6);
    flock.forEach((b, i) => {
      const r = base() * (1 - opt.depth * 0.62 * (1 - b.z));
      const mxd = b.x - mx, myd = b.y - my, md = Math.hypot(mxd, myd) || 1, scared = near && (startle > 0 && md < S * 0.45 || opt.pointer === 'flee' && md < S * 0.16);
      b.calm -= dt;
      // resting
      if (b.rest >= 0) {
        const p = perches[b.rest];
        if (!p || scared || b.calm < 0) { b.rest = -1; b.calm = 7 + Math.random() * 16; b.vy = -70; b.vx = (Math.random() - 0.5) * 120; }
        else {
          const tx = p[0] * W, ty = p[1] * H, dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy);
          if (d > 5 && b.open === 0) { const k = Math.min(1, d / 90) * 95 + 14; b.vx += (dx / d * k - b.vx) * dt * 4; b.vy += (dy / d * k - b.vy) * dt * 4; b.x += b.vx * dt * pace; b.y += b.vy * dt * pace; b.beat += dt * 40 * opt.flap; b.power = 1; }
          else { b.x += dx * dt * 6; b.y += dy * dt * 6; b.vx *= 1 - dt * 5; b.vy *= 1 - dt * 5; b.open += dt; }
          return;
        }
      }
      b.open = 0;
      if (perches.length && b.calm < 0) {
        const spot = Math.random() * perches.length | 0;
        if (!flock.some(o => o.rest === spot)) { b.rest = spot; b.calm = 7 + Math.random() * 9; return; }
        b.calm = 3;
      }
      // flying
      const wob = Math.sin(t * 0.7 + b.n) * 2.2 + Math.sin(t * 1.9 + b.n * 2.3) * 1.1 + Math.sin(t * 4.3 + b.n * 3.1) * 0.5;
      let ax = Math.cos(wob + b.n) * 90, ay = Math.sin(wob * 1.2 + b.n * 1.7) * 75;
      if (opt.flight === 'swirl') {
        const cx = b.x - W / 2, cy = b.y - H / 2, u = cx / (W * 0.34), v = cy / (H * 0.32), d = Math.hypot(u, v) || 1, ring = 0.55 + 0.6 * ((b.n * 7) % 1), pull = (ring - d) * 170;
        ax = ax * 0.55 + u / d * pull - v / d * 105; ay = ay * 0.55 + v / d * pull + u / d * 80;
      } else if (opt.flight === 'stream') { ax = ax * 0.6 + 85; ay = ay * 0.7 + Math.sin(b.x / S * 5 + t * 0.4) * 70 + (H * (0.2 + 0.6 * ((b.n * 13) % 1)) - b.y) * 0.5; }
      if (near && !scared && opt.pointer === 'follow' && (i % 3 !== 0)) { // two in three are curious, and circle rather than sit on it
        const pull = Math.max(0, 1 - md / (S * 0.55)), ring = S * 0.07 + (b.n % 1) * S * 0.09, k = md > ring ? -1 : 1.4;
        ax += (mxd / md * k * 150 - myd / md * 90) * pull; ay += (myd / md * k * 150 + mxd / md * 90) * pull;
      }
      if (scared) { const k = 900 * (startle || 0.7); ax += mxd / md * k; ay += myd / md * k; }
      if (opt.clear) { // slip round the free area by the shortest way out
        const [cx, cy, cw, ch] = opt.clear, x0 = cx * W - r, y0 = cy * H - r, x1 = (cx + cw) * W + r, y1 = (cy + ch) * H + r;
        if (b.x > x0 && b.x < x1 && b.y > y0 && b.y < y1) {
          const outs = [[b.x - x0, -1, 0, x0 > r], [x1 - b.x, 1, 0, x1 < W - r], [b.y - y0, 0, -1, y0 > r], [y1 - b.y, 0, 1, y1 < H - r]].filter(o => o[3]).sort((p, q) => p[0] - q[0])[0];
          if (outs) { ax += outs[1] * 420; ay += outs[2] * 420; }
        }
      }
      const pad = 46;
      if (opt.flight === 'stream') { if (b.x > W + 70) { b.x = -60; b.y = Math.random() * H; } }
      else { if (b.x < pad) ax += (pad - b.x) * 5; if (b.x > W - pad) ax -= (b.x - W + pad) * 5; }
      if (b.y < pad) ay += (pad - b.y) * 5; if (b.y > H - pad) ay -= (b.y - H + pad) * 5;
      for (const o of flock) if (o !== b) { const dx = b.x - o.x, dy = b.y - o.y, d2 = dx * dx + dy * dy, room = r * 3.2; if (d2 < room * room && d2 > 0.01) { const d = Math.sqrt(d2), k = (1 - d / room) * 170; ax += dx / d * k; ay += dy / d * k; } }
      b.vx += ax * dt * 1.5; b.vy += ay * dt * 1.5;
      const v = Math.hypot(b.vx, b.vy) || 1, top = (56 + 42 * b.z) * (scared ? 3.6 : 1) * (S > 700 ? 1.15 : 0.85);
      if (v > top) { const k = 1 - Math.min(1, dt * 5) * (1 - top / v); b.vx *= k; b.vy *= k; }
      // bursts of beating, then a short glide
      const gliding = Math.sin(t * 1.1 + b.n * 5) > 0.72 && !scared && b.vy > -25;
      b.power += ((gliding ? 0.12 : 1) - b.power) * Math.min(1, dt * 7);
      b.beat += dt * opt.flap * (gliding ? 7 : 27 + 9 * ((b.n * 3) % 1) + (scared ? 14 : 0));
      b.roll += (Math.max(-0.8, Math.min(0.8, ax * 0.003)) - b.roll) * Math.min(1, dt * 3);
      b.x += b.vx * dt * pace; b.y += (b.vy + Math.cos(b.beat) * 34 * b.power + (gliding ? 16 : 0)) * dt * pace;
      if (opt.dust > 0 && Math.random() < dt * opt.dust * 7 * (0.4 + b.z)) dust.push({ x: b.x, y: b.y + r * 0.2, vx: b.vx * 0.12 + (Math.random() - 0.5) * 14, vy: 6 + Math.random() * 12, r: r * (0.05 + Math.random() * 0.08), age: 0, life: 0.9 + Math.random() * 1.3 });
    });
    dust = dust.filter(d => (d.age += dt) < d.life).slice(-240);
    for (const d of dust) { d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= 1 - dt; }
  };

  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(n => n / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  // Each wing is a flat picture turned in space, so its flattened shape is a plain 2D transform.
  const drawOne = b => {
    const r = base() * (1 - opt.depth * 0.62 * (1 - b.z)), sit = Math.min(1, b.open * 2), v = Math.hypot(b.vx, b.vy) || 1;
    const tilt = Math.sin(b.n) * 0.5; // the way it leans when it rests
    const f = unit([b.vx / v * (1 - sit) + Math.sin(tilt) * sit, (b.vy / v * 0.8 - 0.5) * (1 - sit) - Math.cos(tilt) * sit, 0.12]);
    let up = [0, -0.62 * (1 - sit), 0.8]; const k = up[0] * f[0] + up[1] * f[1] + up[2] * f[2];
    up = unit(up.map((n, i) => n - k * f[i]));
    let right = cross(f, up); const cr = Math.cos(b.roll * (1 - sit)), sr = Math.sin(b.roll * (1 - sit)), R = right.map((n, i) => n * cr + up[i] * sr); up = up.map((n, i) => n * cr - right[i] * sr); right = R;
    const swing = p => { // wings go from slightly below the body to nearly touching above it
      const beat = 0.42 + 0.86 * Math.sin(p) * b.power, calm = 0.62 + 0.5 * Math.sin(b.open * 1.7 - 1.2);
      return beat * (1 - sit) + calm * sit;
    };
    const X = b.x * dpr, Y = b.y * dpr, R0 = r * dpr, s = R0 / art.px;
    if (opt.glow > 0) {
      const g = r * (dark ? 6.4 : 5) * dpr * (0.94 + 0.06 * Math.sin(t * 2 + b.n)); ctx.setTransform(1, 0, 0, 1, X, Y);
      ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over'; ctx.globalAlpha = opt.glow * (dark ? 0.85 : 0.5) * (0.45 + 0.55 * b.z);
      ctx.drawImage(art.halo, -g / 2, -g / 2, g, g); ctx.globalCompositeOperation = 'source-over';
    }
    const show = 1 - opt.depth * 0.5 * (1 - b.z);
    const wings = [];
    for (const m of [1, -1]) for (const [part, lag] of [['hind', 0.45], ['fore', 0]]) {
      const a = swing(b.beat - lag), o = right.map((n, i) => n * m * Math.cos(a) + up[i] * Math.sin(a));
      wings.push({ part, o, m, a });
    }
    const wing = ({ part, o, m }) => {
      const face = (o[1] * f[0] - o[0] * f[1]) * -m; // which side of the wing faces us
      ctx.globalAlpha = show; ctx.setTransform(o[0] * s, o[1] * s, -f[0] * s, -f[1] * s, X, Y);
      const img = (face > 0 ? art.up : art.down)[part]; ctx.drawImage(img, -0.02 * art.px, -0.92 * art.px);
      const flash = face > 0 ? Math.pow(Math.max(0, face), 6) : 0; // the blue flares when a wing turns flat to the light
      if (flash > 0.05) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = flash * (dark ? 0.55 : 0.12) * show; ctx.drawImage(img, -0.02 * art.px, -0.92 * art.px); ctx.globalCompositeOperation = 'source-over'; }
    };
    const back = wings.filter(w => w.o[2] < 0), front = wings.filter(w => w.o[2] >= 0);
    back.forEach(wing);
    ctx.globalAlpha = show; ctx.setTransform(right[0] * R0, right[1] * R0, -f[0] * R0, -f[1] * R0, X, Y);
    ctx.fillStyle = ctx.strokeStyle = art.body; ctx.lineCap = 'round';
    const thick = Math.max(0.055, 0.075 * (1 - Math.abs(right[0] * f[1] - right[1] * f[0])));
    ctx.beginPath(); ctx.ellipse(0, 0.12, thick, 0.4, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, -0.3, thick * 1.1, 0.075, 0, 0, 7); ctx.fill();
    ctx.lineWidth = 0.022; ctx.beginPath(); for (const m of [1, -1]) { ctx.moveTo(0, -0.34); ctx.quadraticCurveTo(m * 0.1, -0.55, m * 0.24, -0.68); } ctx.stroke();
    front.sort((p, q) => p.o[2] - q.o[2]).forEach(wing);
  };

  const render = () => {
    const paper = MORPHO_GROUNDS[opt.paper] || opt.paper;
    const lum = /^#[0-9a-f]{6}$/i.test(paper || '') ? morphoRgb(paper).reduce((a, n, i) => a + n * [0.3, 0.59, 0.11][i], 0) : 255;
    dark = opt.dark == null ? lum < 110 : !!opt.dark;
    paint();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (paper) { ctx.fillStyle = paper; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    ctx.imageSmoothingQuality = 'high';
    ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
    for (const d of dust) {
      const k = 1 - d.age / d.life, g = d.r * dpr * (dark ? 5 : 4);
      ctx.globalAlpha = Math.min(1, k * 1.3) * (0.6 + 0.4 * Math.sin(d.age * 14 + d.x)); ctx.drawImage(art.halo, d.x * dpr - g, d.y * dpr - g, g * 2, g * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
    [...flock].sort((a, b) => a.z - b.z).forEach(drawOne);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  };

  const draw = now => {
    raf = requestAnimationFrame(draw);
    if (!visible || !W || !H) { last = now; return; }
    if (now - shown < 1000 / Math.max(1, opt.fps) - 4 && !dirty) return;
    const dt = Math.min((now - last) / 1000 || 0, 0.05), moving = running && opt.speed > 0; last = now;
    if (!moving && !dirty) return; // nothing changed, keep the last frame
    const step = moving ? dt * (reduce ? 0.15 : 1) : 0;
    t += step; fly(step); shown = now; dirty = false;
    render();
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
