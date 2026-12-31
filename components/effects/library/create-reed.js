/* eslint-disable -- vendored as-is from the UI library */
// Reed, from the UI library. Dependency-free.

/**
 * Reed — drifting colour seen through ribbed glass, for web backgrounds.
 * Dependency-free, Canvas 2D. See README.md for options and framework examples.
 */
const REED_PALETTES = {
  prism:  ['#e8566a', '#f0a13c', '#ea78ab', '#3a4fd0', '#f4bd5c'],
  tide:   ['#12806f', '#8fd3b6', '#2f9fc4', '#1b3f8f', '#f2d27a'],
  velvet: ['#7a2fd0', '#e0488f', '#4b2bb5', '#1f6fe0', '#f0885a'],
  forest: ['#0f8a5f', '#c9d85a', '#17b890', '#0c4f6e', '#e8b04a'],
};

const REED_GLASS = ['reeded', 'wave', 'facet'];

export function createReed(canvas, options = {}) {
  const opt = Object.assign({
    glass: 'reeded',    // 'reeded' | 'wave' | 'facet'
    palette: 'prism',   // a built-in name, or a list of #rrggbb colours
    paper: null,        // background colour; null keeps the canvas transparent
    rib: 72,            // width of each rib, in CSS pixels
    lens: 4.5,          // how much each rib bends the picture (1 = flat glass)
    depth: 0.5,         // strength of the shadows and highlights on the glass (0–1)
    angle: 0,           // tilt of the ribs, in degrees
    blur: 0.6,          // softness of the colours (0.1–1)
    speed: 0.6,         // animation speed
    drift: 0.5,         // how far the colours wander (0–1)
    pulse: 0.5,         // strength of the ripples, like drops on a pond (0–1); 0 turns them off
    beat: 1.3,          // average seconds between drops
    size: 1,            // overall scale
    x: 0.95, y: 0.5,    // centre, as a fraction of the canvas
    rx: 0.5, ry: 0.5,   // radii, as fractions of width / height
    mode: 'full',       // 'full' | 'color' | 'bent' | 'glass'
    follow: true        // the colours lean toward the pointer; the glass stays put
  }, options);
  const ctx = canvas.getContext('2d');
  const strip = document.createElement('canvas'), sctx = strip.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, t = Math.random() * 40, last = 0, raf = 0;
  let visible = true, running = true, dirty = true, mx = 0, my = 0, px = 0, py = 0;

  const fit = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    dirty = true;
  };
  const ro = new ResizeObserver(fit); ro.observe(canvas); fit();
  const io = new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; }); io.observe(canvas);
  const onMove = e => {
    if (!opt.follow) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    mx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width - 0.5));
    my = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height - 0.5));
  };
  addEventListener('pointermove', onMove);

  // The lights behind the glass, painted in this order.
  // [colour index, x, y, radius x, radius y], where 1 is the nominal radius of the whole group.
  const LIGHTS = [
    [4,  0.00,  0.98, 0.72, 0.38],
    [0, -0.20, -0.80, 0.60, 0.46],
    [1, -0.26,  0.00, 0.58, 0.34],
    [2, -0.42,  0.34, 0.62, 0.40],
    [3,  0.24, -0.90, 0.34, 0.36],
    [3,  0.12,  0.18, 0.56, 0.50],
  ];

  // Rain: each drop lands on one of the lights and sends rings of its colour out across the pond.
  // Positions are in units of the group's radii; distances use the smaller one, so rings stay round.
  const LIFE = 4.5, REACH = 0.36, WIDTH = 0.3;
  let drops = [], nextDrop = 0, seed = Math.random() * 1e9 | 0;
  const random = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const rain = step => {
    drops = drops.filter(o => (o.age += step) < LIFE);
    if ((nextDrop -= step) > 0) return;
    nextDrop = opt.beat * (0.7 + random() * 0.6); // never quite regular
    let light, x, y;
    for (let i = 0; i < 12; i++) { // look for a light that is on screen
      light = LIGHTS[random() * LIGHTS.length | 0];
      x = light[1] + (random() - 0.5) * light[3]; y = light[2] + (random() - 0.5) * light[4];
      const sx = opt.x + x * opt.rx * opt.size, sy = opt.y + y * opt.ry * opt.size;
      if (sx > 0.02 && sx < 0.98 && sy > 0.02 && sy < 0.98) break;
    }
    drops.push({ x, y, colour: light[0], age: 0, size: 0.75 + random() * 0.25 });
    if (drops.length > 6) drops.shift();
  };

  let rgbKey = '', rgb = [];
  const colours = () => {
    const list = Array.isArray(opt.palette) && opt.palette.length ? opt.palette : REED_PALETTES[opt.palette] || REED_PALETTES.prism;
    const key = list.join();
    if (key !== rgbKey) {
      rgbKey = key;
      rgb = list.map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
    }
    return rgb;
  };

  // Paints the lights into a small grid covering the box (x0, y0, w, h) of rib space.
  // Colours are premultiplied, so the grid can be blended and sampled freely.
  let field = new Float32Array(0);
  const paint = (fw, fh, x0, y0, w, h, co, si) => {
    const need = fw * fh * 4, cols = colours();
    if (field.length < need) field = new Float32Array(need); else field.fill(0, 0, need);
    const RX = W * opt.rx * opt.size, RY = H * opt.ry * opt.size;
    if (RX <= 0 || RY <= 0) return;
    const cx = W * opt.x + px * W * 0.12, cy = H * opt.y + py * H * 0.12;
    const soft = Math.max(0.1, Math.min(1, opt.blur)), inner = 1 - soft, span = soft * 1.5, reach = inner + span;
    const lights = LIGHTS.map(([c, x, y, rx, ry], i) => {
      const s = 1 + 0.14 * opt.drift * Math.sin(t * 0.41 + i * 1.9); // each one breathes a little
      return [cols[c % cols.length],
        x + opt.drift * (0.24 * Math.sin(t * 0.31 + i * 2.4) + 0.08 * Math.sin(t * 0.73 + i)),
        y + opt.drift * (0.26 * Math.cos(t * 0.27 + i * 1.7) + 0.08 * Math.sin(t * 0.59 + i * 3.1)),
        rx * s, ry * s];
    });
    const small = Math.min(RX, RY), ax = RX / small, ay = RY / small;
    const rings = drops.map(o => {
      const k = o.age / LIFE, rise = Math.min(1, o.age / 0.5);
      return { x: o.x, y: o.y, c: cols[o.colour % cols.length], front: o.age * REACH,
        power: Math.min(1, opt.pulse) * o.size * rise * rise * (3 - 2 * rise) * Math.pow(1 - k, 1.2) };
    });
    for (let j = 0, o = 0; j < fh; j++) {
      const b = y0 + j / (fh - 1) * h - H / 2;
      for (let i = 0; i < fw; i++, o += 4) {
        const a = x0 + i / (fw - 1) * w - W / 2;
        let u = (a * co - b * si + W / 2 - cx) / RX, v = (a * si + b * co + H / 2 - cy) / RY;
        u += 0.09 * opt.drift * Math.sin(v * 2.7 + t * 0.5); // gently warped, so nothing looks like an ellipse
        v += 0.09 * opt.drift * Math.sin(u * 2.3 - t * 0.4);
        // Height of the water here, and the way its slope shifts the colours below.
        let crest = 0, trough = 0, red = 0, green = 0, blue = 0, du = 0, dv = 0;
        for (const g of rings) {
          const x = (u - g.x) * ax, y = (v - g.y) * ay, r = Math.sqrt(x * x + y * y), w = (r - g.front) / WIDTH;
          if (w > 2.2 || w < -2.2) continue;
          const q = g.power * Math.exp(-w * w) * Math.cos(w * 6); // a small train of rings
          if (r > 0.001) { du += q * x / r / ax; dv += q * y / r / ay; }
          if (q > 0) { crest += q; red += g.c[0] * q; green += g.c[1] * q; blue += g.c[2] * q; } else trough -= q;
        }
        u -= du * 0.16; v -= dv * 0.16;
        for (const [c, lx, ly, rx, ry] of lights) {
          const dx = (u - lx) / rx, dy = (v - ly) / ry, d2 = dx * dx + dy * dy;
          if (d2 >= reach * reach) continue;
          let k = 1 - Math.max(0, Math.sqrt(d2) - inner) / span;
          k = k * k * (3 - 2 * k);
          field[o] += (c[0] - field[o]) * k;
          field[o + 1] += (c[1] - field[o + 1]) * k;
          field[o + 2] += (c[2] - field[o + 2]) * k;
          field[o + 3] += (1 - field[o + 3]) * k;
        }
        if (trough) { // troughs thin the colour out
          const k = 1 - Math.min(0.85, trough * 1.5);
          field[o] *= k; field[o + 1] *= k; field[o + 2] *= k; field[o + 3] *= k;
        }
        if (crest) { // crests carry the drop's own colour outward
          const k = Math.min(0.85, crest * 1.1);
          field[o] += (red / crest - field[o]) * k;
          field[o + 1] += (green / crest - field[o + 1]) * k;
          field[o + 2] += (blue / crest - field[o + 2]) * k;
          field[o + 3] += (1 - field[o + 3]) * k;
        }
      }
    }
  };

  // Where a rib looks: k is the position across it (-0.5 to 0.5), the result is in rib widths.
  const bend = k => {
    if (opt.mode === 'color') return k;
    if (opt.glass === 'facet') return 0;
    if (opt.glass === 'wave') return k + (opt.lens - 1) * 0.16 * Math.sin(k * Math.PI * 2); // meets its neighbours smoothly
    return opt.lens * k * (0.7 + 1.2 * k * k); // reeded: every rib restarts the picture
  };

  // Shadows and highlights of one rib: [position, white (+) or black (-) opacity]
  const SHADE = {
    reeded: [[0, -0.3], [0.025, -0.05], [0.07, 0.6], [0.2, 0.42], [0.5, 0], [0.8, -0.08], [0.95, -0.2], [1, -0.42]],
    wave:   [[0, -0.26], [0.2, -0.08], [0.42, 0.4], [0.55, 0.4], [0.8, -0.08], [1, -0.26]],
    facet:  [[0, 0.5], [0.03, 0.3], [0.5, 0], [0.96, -0.12], [1, -0.4]],
  };
  // One rib of shading, drawn once and reused until the glass changes.
  let shadeKey = '', shade = null;
  const shading = n => {
    const key = `${opt.glass}|${opt.depth}|${n}`;
    if (key === shadeKey) return shade;
    shadeKey = key;
    shade = document.createElement('canvas'); shade.width = n; shade.height = 1;
    const g = shade.getContext('2d'), img = g.createImageData(n, 1), S = SHADE[opt.glass] || SHADE.reeded;
    for (let i = 0; i < n; i++) {
      const q = (i + 0.5) / n;
      let s = 0; while (s < S.length - 2 && q > S[s + 1][0]) s++;
      let k = Math.max(0, Math.min(1, (q - S[s][0]) / (S[s + 1][0] - S[s][0])));
      k = k * k * (3 - 2 * k);
      const a = (S[s][1] + (S[s + 1][1] - S[s][1]) * k) * Math.max(0, Math.min(1, opt.depth));
      img.data.fill(a > 0 ? 255 : 0, i * 4, i * 4 + 3);
      if (a <= 0) { img.data[i * 4] = 24; img.data[i * 4 + 1] = 20; img.data[i * 4 + 2] = 32; } // a slightly cool shadow
      img.data[i * 4 + 3] = Math.abs(a) * 255;
    }
    g.putImageData(img, 0, 0);
    return shade;
  };

  const COLS = 20; // samples across each rib
  const render = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (opt.paper) { ctx.fillStyle = opt.paper; ctx.fillRect(0, 0, canvas.width, canvas.height); }

    // Rib space: the canvas turned so that ribs always run top to bottom.
    const ang = opt.angle * Math.PI / 180, co = Math.cos(ang), si = Math.sin(ang), straight = Math.abs(si) < 1e-4 && co > 0;
    const bw = Math.abs(W * co) + Math.abs(H * si), bh = Math.abs(W * si) + Math.abs(H * co);
    const rib = Math.max(6, opt.rib), left = (W - bw) / 2, top = (H - bh) / 2, count = Math.ceil(bw / rib);
    if (!straight) {
      ctx.translate(canvas.width / 2, canvas.height / 2); ctx.rotate(ang); ctx.translate(-canvas.width / 2, -canvas.height / 2);
    }
    // Upright ribs land on whole device pixels to keep their edges crisp.
    const edge = i => { const e = (left + i * rib) * dpr; return straight ? Math.round(e) : e; };
    const y = top * dpr, h = bh * dpr, over = straight ? 0 : 0.6;

    if (opt.mode !== 'glass') {
      const at = Array.from({ length: COLS }, (_, c) => bend((c + 0.5) / COLS - 0.5) + 0.5);
      const pad = rib * Math.max(1, Math.abs(opt.lens)), fx0 = left - pad, fspan = count * rib + pad * 2;
      const grain = Math.max(4, Math.min(9, Math.min(W * opt.rx, H * opt.ry) * opt.size / 45)); // finer when small, so rings stay clear
      const fw = Math.max(2, Math.min(320, Math.ceil(fspan / grain))), fh = Math.max(2, Math.min(180, Math.ceil(bh / grain)));
      paint(fw, fh, fx0, top, fspan, bh, co, si);

      const sw = count * COLS;
      if (strip.width !== sw || strip.height !== fh) { strip.width = sw; strip.height = fh; }
      const img = sctx.createImageData(sw, fh), out = img.data;
      for (let i = 0, s = 0; i < count; i++) for (let c = 0; c < COLS; c++, s++) {
        const f = Math.max(0, Math.min(fw - 1.001, ((left + (i + at[c]) * rib) - fx0) / fspan * (fw - 1)));
        const f0 = f | 0, k = f - f0;
        for (let j = 0, p = f0 * 4, o = s * 4; j < fh; j++, p += fw * 4, o += sw * 4) {
          const a = field[p + 3] + (field[p + 7] - field[p + 3]) * k;
          if (a < 0.002) continue;
          out[o] = (field[p] + (field[p + 4] - field[p]) * k) / a;
          out[o + 1] = (field[p + 1] + (field[p + 5] - field[p + 1]) * k) / a;
          out[o + 2] = (field[p + 2] + (field[p + 6] - field[p + 2]) * k) / a;
          out[o + 3] = a * 255;
        }
      }
      sctx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      // Pictures that run on from rib to rib go down in one piece, so no seam can show.
      if (opt.mode === 'color' || opt.glass === 'wave') ctx.drawImage(strip, 0, 0, sw, fh, edge(0), y, edge(count) - edge(0), h);
      else for (let i = 0; i < count; i++) ctx.drawImage(strip, i * COLS, 0, COLS, fh, edge(i), y, edge(i + 1) - edge(i) + over, h);
    }

    if (opt.depth > 0 && (opt.mode === 'full' || opt.mode === 'glass')) {
      const n = Math.max(6, Math.round(rib * dpr)), s = shading(n);
      if (straight) for (let i = 0; i < count; i++) ctx.drawImage(s, 0, 0, n, 1, edge(i), y, edge(i + 1) - edge(i), h);
      else {
        const tile = ctx.createPattern(s, 'repeat');
        tile.setTransform(new DOMMatrix().translateSelf(edge(0), 0).scaleSelf(rib * dpr / n, 1));
        ctx.fillStyle = tile; ctx.fillRect(edge(0), y, edge(count) - edge(0), h);
      }
    }
  };

  const draw = now => {
    raf = requestAnimationFrame(draw);
    const dt = Math.min((now - last) / 1000 || 0, 0.05); last = now;
    if (!visible || !W || !H) return;
    const raining = opt.pulse > 0 && opt.beat > 0, moving = running && (opt.speed > 0 || raining);
    if (running) {
      const step = dt * (reduce ? 0.15 : 1);
      t += step * opt.speed;
      if (raining) rain(step);
    }
    if (!raining) drops = [];
    const tx = opt.follow ? mx : 0, ty = opt.follow ? my : 0;
    const leaning = Math.abs(tx - px) + Math.abs(ty - py) > 0.002;
    if (!moving && !leaning && !dirty) return; // nothing changed, keep the last frame
    dirty = false;
    px += (tx - px) * 0.05; py += (ty - py) * 0.05;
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
      removeEventListener('pointermove', onMove);
    }
  };
}
