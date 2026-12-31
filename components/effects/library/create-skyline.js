/* eslint-disable -- vendored as-is from the UI library */
// Skyline, from the UI library. Dependency-free.

/**
 * Skyline — a city at night, typed out in characters, for web backgrounds.
 * Dependency-free, Canvas 2D. See README.md for options and framework examples.
 */
// [paper, lines, windows, accent, green, cool]
const SKYLINE_PALETTES = {
  night: ['#070a16', '#e9ecf5', '#f0bd62', '#ee4a5c', '#4fcf72', '#8ea4e6'],
  neon:  ['#0c0618', '#f3e6ff', '#ff5fc4', '#22e3f0', '#8b6bff', '#a48cff'],
  amber: ['#0d0803', '#ffd9a0', '#ffab3d', '#ff6a2b', '#d9a441', '#b98650'],
  paper: ['#f3ecdc', '#1d2433', '#c9771c', '#d2323f', '#2c8a4c', '#4a62a8'],
};
const SKYLINE_SHOWS = ['ribbon', 'butterfly', 'rings', 'waves', 'bars', 'text'];

// What plays on the big screen. x runs from -1 to 1 along the front, y from -1 (top) to 1, a is its shape (width / height).
// Each returns how bright that spot is (0–1) and which ink it uses.
const SKYLINE_SCREEN = {
  ribbon(x, y, t, a) { // a present being wrapped
    const grow = Math.min(1, t / 1.6), sway = Math.sin(t * 1.3) * 0.03, X = (x + 0.3) * a, Y = y + 0.08;
    const band = Math.abs(y + 0.08 - 0.16 * Math.sin(x * 2.4 + t * 0.5) * Math.abs(x + 0.3)) < 0.13 && Math.abs(x + 0.3) < grow * 1.5;
    const post = Math.abs(X) < 0.13 && Math.abs(Y) < grow * 1.3 && Y < 0;
    let v = band ? 0.62 + 0.3 * Math.sin(x * 5 - t * 2) : post ? 0.7 : 0;
    const open = Math.max(0, Math.min(1, (t - 1.2) / 0.9));
    if (open) for (const s of [-1, 1]) {
      const u = X * s / open, l = Math.hypot((u - 0.36) / 0.36, (Y + 0.12 + u * 0.32 + sway * s) / 0.27); // the loops
      if (l < 1) v = l > 0.62 ? 1 : 0.28 + 0.2 * l;
      const tail = u - (Y * 0.42 + sway * s); if (Y > 0 && Y < 0.92 * open && Math.abs(tail - 0.05) < 0.1 && !(Y > 0.78 && Math.abs(tail - 0.05) < (Y - 0.78) * 0.7)) v = 0.85;
    }
    if (open && Math.hypot(X, Y) < 0.15) v = 1;
    return [v, 3];
  },
  butterfly(x, y, t, a) {
    const flap = 0.35 + 0.65 * Math.abs(Math.cos(t * 2.2)), X = (x - Math.sin(t * 0.5) * 0.25) * a, Y = y - Math.sin(t * 1.1) * 0.1, u = Math.abs(X) / flap;
    if (Math.abs(X) < 0.035 && Math.abs(Y) < 0.42) return [1, 1];
    const top = Math.hypot((u - 0.42 + Y * 0.25) / 0.42, (Y + 0.3) / 0.4), low = Math.hypot((u - 0.3 - Y * 0.1) / 0.3, (Y - 0.32) / 0.32), d = Math.min(top, low);
    return [d < 1 ? (d > 0.78 ? 1 : 0.4 + 0.35 * Math.sin(u * 16 + Y * 6)) : 0, 5];
  },
  rings(x, y, t, a) { // drops on a pond
    let v = 0;
    for (let i = 0; i < 3; i++) {
      const p = t * 0.4 + i / 3, n = Math.floor(p), age = p - n, h = Math.sin(n * 91.7 + i * 47.3) * 0.5, k = Math.cos(n * 57.1 + i * 13.9) * 0.4;
      const d = Math.hypot((x - h) * a, y - k) - age * 1.9; v += Math.exp(-d * d * 30) * Math.cos(d * 14) * (1 - age) * 1.5;
    }
    return [Math.max(0, v), 5];
  },
  waves(x, y, t, a) {
    const k = Math.sin(y * 7 + Math.sin(x * a * 2.2 + t * 1.1) * 1.7 - t * 1.2); return [k > 0.1 ? 0.25 + k * 0.75 : 0, y + Math.sin(x * 2 + t * 0.4) * 0.3 > 0 ? 3 : 2];
  },
  bars(x, y, t) {
    const n = Math.floor((x + 1) * 9), h = 0.5 + 0.28 * Math.sin(t * 2.3 + n * 1.7) + 0.22 * Math.sin(t * 3.7 + n * 0.9), up = (1 - y) / 2;
    if ((x + 1) * 9 - n > 0.74 || up > h * 0.94) return [0, 4]; return [0.55 + 0.45 * up / h, up > 0.62 ? 3 : up > 0.36 ? 2 : 4];
  },
};

export function createSkyline(canvas, options = {}) {
  const opt = Object.assign({
    view: 'city',       // 'city' | 'landmark' (only the building with the screen)
    palette: 'night',   // a built-in name, or [paper, lines, windows, accent, green, cool] colours
    paper: false,       // true paints the paper colour; false keeps the canvas transparent
    name: 'SKYLINE',    // the sign on the landmark
    signs: ['HOTEL', 'RADIO', '24H', 'CINEMA', 'BAR', 'NOODLES'], // signs on the other buildings
    shows: null,        // what plays on the screen, from SKYLINE_SHOWS; null plays them all
    text: 'HELLO',      // the word for the 'text' show
    hold: 8,            // seconds each show stays on
    weather: 'clear',   // 'clear' | 'rain' | 'snow'
    x: 0.68,            // where the landmark stands, as a fraction of the width
    horizon: 0.78,      // where the street begins, as a fraction of the height
    clear: null,        // [x, y, width, height] the buildings stay below, as fractions of the canvas
    cell: 9,            // width of a character, in CSS pixels
    lights: 0.5,        // how many windows are lit (0–1)
    traffic: 0.6,       // how busy the street is (0–1)
    glow: 0.7,          // how much the lights bloom (0–1)
    speed: 1,           // overall animation speed
    seed: 1,            // change it for a different city
    fps: 20,            // frames per second
    pointer: true,      // windows light up near the pointer, and a press sets off a firework
    font: '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace'
  }, options);
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, t = 0, last = 0, shown = 0, raf = 0, plan = '', city = null;
  let visible = true, running = true, dirty = true, near = false, mx = -99, my = -99, cars = [], sparks = [], word = null;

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
    near = opt.pointer && mx > 0 && mx < r.width && my > 0 && my < r.height;
  };
  const onDown = e => {
    onMove(e); if (!near || !city || opt.view !== 'city') return;
    const g = city.big, x = mx / g.w, y = Math.min(my / g.h, city.street - 6), n = [2, 3, 4, 5][Math.random() * 4 | 0];
    sparks.push({ x, y: city.street, vx: 0, vy: 0, to: Math.max(3, y), ink: n, age: 0, rocket: true });
  };
  const onLeave = () => { near = false; };
  addEventListener('pointermove', onMove); addEventListener('pointerdown', onDown); document.addEventListener('pointerleave', onLeave);

  const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + opt.seed * 74.7) * 43758.5453; return v - Math.floor(v); };

  // A sheet of characters. Only the ones that change are drawn again.
  const sheet = (cols, rows, w, h) => {
    const layer = document.createElement('canvas'), g = layer.getContext('2d'), pw = Math.max(2, Math.round(w * dpr)), ph = Math.max(2, Math.round(h * dpr));
    layer.width = cols * pw; layer.height = rows * ph;
    const type = document.createElement('canvas'), k = type.getContext('2d'), slots = new Map(), across = 32; type.width = pw * across; type.height = ph * 24;
    k.textAlign = 'center'; k.textBaseline = 'middle';
    return {
      cols, rows, w: pw / dpr, h: ph / dpr, layer, base: new Uint32Array(cols * rows), now: new Uint32Array(cols * rows), old: new Uint32Array(cols * rows),
      // level runs from 0 (off) to 15 (bright)
      put(x, y, c, ink, level, base) {
        x |= 0; y |= 0; if (x < 0 || y < 0 || x >= cols || y >= rows) return;
        (base ? this.base : this.now)[y * cols + x] = c === ' ' ? 0 : c.charCodeAt(0) | ink << 16 | Math.max(0, Math.min(15, Math.round(level))) << 20;
      },
      write(x, y, text, ink, level, base) { for (let i = 0; i < text.length; i++) if (text[i] !== '\u00a0') this.put(x + i, y, text[i], ink, level, base); },
      flush(inks) {
        const { now, old } = this;
        for (let i = 0; i < now.length; i++) {
          const v = now[i]; if (v === old[i]) continue; old[i] = v;
          const x = i % cols * pw, y = (i / cols | 0) * ph; g.clearRect(x, y, pw, ph);
          const level = v >>> 20; if (!level) continue;
          const key = v & 0xfffff; let s = slots.get(key);
          if (s === undefined) {
            s = slots.size % (across * 24); slots.set(key, s); const sx = s % across * pw, sy = (s / across | 0) * ph;
            k.clearRect(sx, sy, pw, ph); k.save(); k.beginPath(); k.rect(sx, sy, pw, ph); k.clip();
            k.font = `700 ${Math.min(pw * 1.62, ph * 1.16)}px ${opt.font}`; k.fillStyle = inks[key >> 16]; k.fillText(String.fromCharCode(key & 0xffff), sx + pw / 2, sy + ph * 0.54); k.restore();
          }
          g.globalAlpha = level / 15; g.drawImage(type, s % across * pw, (s / across | 0) * ph, pw, ph, x, y, pw, ph);
        }
      },
    };
  };

  // Draws up the whole city once: what never moves goes in the base, windows go in a list.
  const build = inks => {
    const key = [W, H, dpr, opt.cell, opt.seed, opt.view, opt.x, opt.horizon, opt.clear, opt.name, opt.signs, opt.font, inks].join('|');
    if (key === plan) return; plan = key;
    const w = Math.max(4, opt.cell), h = w * 1.3, cols = Math.ceil(W / w) + 1, rows = Math.ceil(H / h) + 1, big = sheet(cols, rows, w, h);
    const only = opt.view === 'landmark', street = only ? rows - 7 : Math.round(rows * opt.horizon), windows = [], blinkers = [], stars = [];
    const roof = c => { // the highest row a building may reach in this column
      if (!opt.clear) return 3; const [a, b, cw, ch] = opt.clear, u = c / cols; return u > a - 0.01 && u < a + cw + 0.01 ? Math.ceil((b + ch) * rows) + 1 : 3;
    };
    const P = (x, y, c, ink, l) => big.put(x, y, c, ink, l, true);
    const solid = new Uint8Array(cols * rows), wall = (x, y) => { P(x, y, ' '); if (x >= 0 && y >= 0 && x < cols && y < rows) solid[y * cols + x] = 1; }; // hides the sky
    // the landmark, a front that bulges toward us
    const lw = Math.round(only ? cols * 0.88 : Math.max(24, Math.min(cols * 0.86, 62, cols * 0.42 + 8))), lx = Math.round(only ? (cols - lw) / 2 : Math.max(1, Math.min(cols - lw - 1, cols * opt.x - lw / 2)));
    const bow = Math.max(2, Math.round(lw * 0.09)), foot = street - 1, tallest = Math.max(12, Math.min(lw * 0.62, foot - Math.max(only ? 4 : 7, roof(lx + lw / 2)) - 1)), head = foot - tallest;
    const top = u => head + u * u * bow, bottom = u => foot - 3 - u * u * bow * 0.7;

    if (!only) {
      for (let i = 0; i < cols * rows * 0.012; i++) stars.push([hash(i, 1) * cols | 0, hash(i, 2) * street * 0.8 | 0, hash(i, 3)]);
      // hills
      let y = street - rows * 0.3; for (let x = 0; x < cols; x++) { const s = Math.sin(x * 0.07 + opt.seed) + Math.sin(x * 0.031 + opt.seed * 2) * 1.4, n = Math.max(roof(x), Math.round(street - rows * 0.2 - s * rows * 0.05)); P(x, n, n < y ? '/' : n > y ? '\\' : '-', 5, 3); y = n; }
      const tower = (x, bw, peak, near, n) => {
        const limit = Math.max(roof(x), roof(x + bw - 1), 3), l = near ? 8 : 4, kind = Math.floor(hash(n, 11) * 5), end = x + bw - 1, tint = hash(n, 12) < 0.35 ? 5 : 1;
        peak = Math.round(Math.max(limit + 2 + (limit > 3 ? hash(n, 22) * (street - limit) * 0.4 : 0), Math.min(street - 4, peak)));
        for (let r = peak; r < street; r++) for (let c = x; c <= end; c++) wall(c, r);
        for (let r = peak; r < street; r++) { P(x, r, '|', tint, l); P(end, r, '|', tint, l); }
        let first = peak + 2;
        if (kind === 1 && peak - bw / 2 > limit) { // a pitched roof
          for (let i = 0; i < bw / 2; i++) { const r = peak - 1 - (i >> 1); for (let c = x + i; c <= end - i; c++) for (let q = r; q < peak + 1; q++) wall(c, q); P(x + i, r, '/', tint, l); P(end - i, r, '\\', tint, l); }
        } else {
          for (let c = x; c <= end; c++) P(c, peak, '=', tint, l + 2);
          if (kind === 2 && bw > 7 && peak - 2 > limit) { for (let c = x + 2; c <= end - 2; c++) { P(c, peak - 2, '=', tint, l + 1); P(c, peak - 1, ' '); } P(x + 2, peak - 1, '|', tint, l); P(end - 2, peak - 1, '|', tint, l); }
          if (kind === 3) { const c = x + (bw >> 1), up = Math.max(limit, peak - 3 - (hash(n, 13) * 4 | 0)); for (let r = up + 1; r < peak; r++) P(c, r, '|', tint, l); blinkers.push([c, up, hash(n, 14) * 3]); }
        }
        const sign = (opt.signs || [])[n % Math.max(1, (opt.signs || []).length)];
        if (near && sign && hash(n, 15) < 0.75 && street - peak > 8) {
          if (sign.length + 2 <= bw - 1) { blinkers.push([x + ((bw - sign.length) >> 1), peak + 2, hash(n, 16) * 9, sign, 1 + (hash(n, 17) * 5 | 0)]); first += 2; }
          else if (sign.length + 4 < street - peak && end + 3 < cols) for (let i = 0; i < sign.length; i++) blinkers.push([end + 1, peak + 2 + i, hash(n, 16) * 9, `[${sign[i]}]`, 2 + (hash(n, 17) * 4 | 0)]);
        }
        const step = hash(n, 18) < 0.6 ? 2 : 3, mark = ['#', '#', ':', '=', '|'][Math.floor(hash(n, 19) * 5)], drop = mark === '|' ? 1 : hash(n, 20) < 0.5 ? 1 : 2;
        for (let r = first; r < street - 1; r += drop) for (let c = x + 2; c < end - 0.5; c += step) windows.push([c, r, mark, hash(c * 3.1, r * 1.7), near ? 1 : 0.5, hash(n, 21) < 0.75 ? 2 : 5]);
      };
      let n = 0;
      for (let x = -2; x < cols; n++) { const bw = 6 + (hash(n, 5) * 7 | 0); tower(x, bw, street - rows * (0.2 + 0.36 * Math.pow(hash(n, 6), 1.4)), false, n + 40); x += bw + (hash(n, 7) * 3 | 0) - 1; }
      for (let x = (hash(0, 8) * 4 | 0) - 3; x < cols; n++) { const bw = 8 + (hash(n, 5) * 9 | 0); tower(x, bw, street - rows * (0.12 + 0.34 * hash(n, 6)), true, n); x += bw + 1 + (hash(n, 7) * 7 | 0); }
    }
    // cut the landmark out of whatever is behind it, then draw its frame
    let before = null; const keep = new Uint8Array(cols * rows);
    for (let c = lx - 1; c <= lx + lw; c++) {
      const u = Math.max(-1, Math.min(1, (c - lx - (lw - 1) / 2) / ((lw - 1) / 2))), a = Math.round(top(u)), b = Math.round(bottom(u));
      for (let r = a - 2; r <= b + 5; r++) { wall(c, r); if (r >= 0 && r < rows && c >= 0 && c < cols) keep[r * cols + c] = 1; }
      const slope = before === null ? 0 : a - before; before = a;
      const inside = c >= lx && c < lx + lw; if (!inside) continue;
      P(c, a - 1, slope < 0 ? '/' : slope > 0 ? '\\' : '=', 1, 15); if (Math.abs(u) < 0.86) P(c, a - 2, u < -0.3 ? '/' : u > 0.3 ? '\\' : '=', 1, 6);
      if (c === lx || c === lx + lw - 1) for (let r = a; r <= b + 3; r++) P(c, r, '|', 1, 14);
      else {
        P(c, b, '=', 1, 13); P(c, b + 2, '#', 4, Math.abs(u) < 0.5 || Math.abs(u) > 0.8 ? 13 : 8);
        const door = Math.abs(u) < 0.13, post = (c - lx) % 6 === 0; P(c, b + 3, door ? ((c - lx) % 3 ? '#' : '|') : post ? '|' : ':', 2, door ? 15 : post ? 11 : 8);
        P(c, b + 4, door ? ((c - lx) % 3 ? '#' : '|') : u < 0 ? '\\' : '/', door ? 2 : 1, door ? 15 : 9);
      }
    }
    for (let i = windows.length - 1; i >= 0; i--) { const [c, r] = windows[i]; if (keep[r * cols + c]) windows.splice(i, 1); }
    const signs = blinkers.filter(([c, r, , s]) => { for (let i = 0; i < (s ? s.length : 1); i++) if (c + i < 0 || keep[r * cols + c + i]) return false; return true; });
    if (opt.name) { const s = `* ${opt.name} *`; if (s.length < lw - 4) { const x = lx + ((lw - s.length) >> 1), y = Math.round(top(0)) - 3; for (let i = -1; i <= s.length; i++) P(x + i, y, ' '); signs.push([x, y, 0, s, 1, true]); } }
    // the screen itself is typed twice as small
    const y0 = Math.floor(top(0)) , y1 = Math.ceil(bottom(0)), fine = sheet((lw - 2) * 2, Math.max(2, (y1 - y0) * 2), big.w / 2, big.h / 2);
    const trees = []; if (!only) for (let c = 3; c < cols - 3; c += 9 + (hash(c, 31) * 9 | 0)) if (c < lx - 3 || c > lx + lw + 2) trees.push([c, hash(c, 32) < 0.55]);
    city = { cols, rows, big, fine, street, windows, signs, stars: stars.filter(([x, y]) => !solid[y * cols + x]), trees, lx, lw, y0, only, top, bottom, moon: only || cols < 60 ? null : [Math.round(cols * 0.93) - 1, Math.max(4, Math.round(rows * (cols < 90 ? 0.07 : 0.13)))] };
    cars = [];
  };

  // Turns the word into a small picture the screen can scroll.
  const spell = () => {
    const key = String(opt.text || ' '); if (word && word.key === key) return word;
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), font = '900 40px "Arial Black", Arial, sans-serif'; g.font = font;
    c.width = Math.max(1, Math.ceil(g.measureText(key).width) + 4); c.height = 40; g.font = font; g.textBaseline = 'middle'; g.fillText(key, 2, 22);
    return word = { key, w: c.width, d: g.getImageData(0, 0, c.width, 40).data };
  };

  const playScreen = () => {
    const { fine, lw, lx, y0, top, bottom, big } = city, list = (opt.shows || SKYLINE_SHOWS).filter(s => SKYLINE_SHOWS.includes(s));
    const hold = Math.max(2, opt.hold), turn = Math.floor(t / hold), local = t - turn * hold, show = list.length ? list[turn % list.length] : null, prior = list.length > 1 && turn ? list[(turn - 1) % list.length] : null;
    const shape = (lw * big.w) / ((bottom(0) - top(0)) * big.h), px = (mx / big.w - lx - 1) * 2, py = (my / big.h - y0) * 2, letters = spell();
    fine.now.fill(0);
    for (let i = 0; i < fine.cols; i++) {
      const u = (i + 0.5) / fine.cols * 2 - 1, s = Math.asin(u * 0.96) / Math.asin(0.96), a = (top(u) - y0) * 2, b = (bottom(u) - y0) * 2, bay = (s + 1) * 5, edge = Math.abs(bay - Math.round(bay)) * fine.cols / 10 * Math.sqrt(1.02 - u * u) < 0.75;
      for (let j = Math.max(0, Math.ceil(a)); j < Math.min(fine.rows, b); j++) {
        const v = (j + 0.5 - a) / (b - a), floor = v * 5, slab = Math.abs(floor - Math.round(floor)) * (b - a) / 5 < 0.55;
        // the show, with a scattered change from one to the next
        let name = show; if (prior && local < 1.1 && hash(i * 1.3, j * 2.1) > local / 1.1) name = prior;
        let k = 0, ink = 3;
        if (name === 'text') { const tx = Math.floor(((s + 1) * 0.5 * shape + (name === show ? local : local + hold) * 0.3 - 0.8 * shape) * 118), ty = Math.floor((v - 0.32) / 0.34 * 40); if (ty >= 0 && ty < 40 && tx > -30) { const q = ((tx % (letters.w + 26)) + letters.w + 26) % (letters.w + 26); if (q < letters.w) k = letters.d[(ty * letters.w + q) * 4 + 3] / 255; } ink = v < 0.5 ? 3 : 2; }
        else if (name) [k, ink] = SKYLINE_SCREEN[name](s, v * 2 - 1, name === show ? local : local + hold, shape);
        const lamp = near ? Math.max(0, 1 - Math.hypot(i - px, (j - py) * 1.3) / 15) : 0;
        if (k > 0.12) { k = Math.min(1, k + lamp * 0.3); fine.put(i, j, k > 0.8 ? '@' : k > 0.55 ? '%' : k > 0.32 ? '#' : '+', ink, 6.5 + k * 10); continue; }
        if (edge) { fine.put(i, j, '|', 1, 8 + lamp * 6); continue; } if (slab) { fine.put(i, j, '=', 1, 7 + lamp * 6); continue; }
        // rooms behind the glass, lit on a slant
        const cellN = hash(Math.floor(bay) + 3, Math.floor(floor) + 7), q = Math.sin((bay % 1) * 2.4 + (1 - floor % 1) * 2.6 + cellN * 5 + t * 0.12) * 0.5 + 0.5 + (hash(i, j) - 0.5) * 0.35 + lamp * 0.6, lit = cellN < opt.lights + 0.35;
        if (lit && q > 0.42) fine.put(i, j, q > 0.8 ? '#' : q > 0.6 ? '+' : ':', 2, 3 + q * 7); else if (hash(i * 5, j * 3) > 0.985) fine.put(i, j, '.', 1, 6 + 6 * Math.sin(t * 3 + i)); else if (hash(i, j * 7) > 0.55) fine.put(i, j, '.', 2, 2);
      }
    }
  };

  const vehicle = c => {
    const { big } = city, x = Math.round(c.x), go = c.dir;
    if (c.bus) {
      const l = 17, body = [['/' + '='.repeat(l - 2) + '\\', 1, 12], ['|' + '::|'.repeat((l - 2) / 3) + '|', 2, 12], ['#'.repeat(l), 3, 15], ['\u00a0\u00a0O' + '\u00a0'.repeat(l - 6) + 'O\u00a0\u00a0', 1, 11]];
      body.forEach(([s, ink, lv], i) => big.write(x, c.y - 3 + i, s, ink, lv)); big.put(go > 0 ? x + l : x - 1, c.y - 1, '@', 2, 15); return;
    }
    big.write(x, c.y - 1, go > 0 ? '\u00a0/=\\\u00a0' : '\u00a0/=\\\u00a0', 1, 9); big.write(x, c.y, go > 0 ? 'o##o>' : '<o##o', c.ink, 12);
    for (let i = 1; i < 13; i++) { // light trails: red behind, pale in front
      big.put(go > 0 ? x - i : x + 4 + i, c.y, i < 6 ? '=' : '-', 3, 13 - i); if (i < 8) big.put(go > 0 ? x + 4 + i : x - i, c.y, i < 4 ? '=' : '-', 1, 12 - i * 1.5);
    }
  };

  const animate = dt => {
    const { cols, rows, big, street, windows, signs, stars, trees, lx, lw, only, moon } = city;
    big.now.set(big.base);
    const cx = mx / big.w, cy = my / big.h;
    for (const [x, y, n] of stars) if (!big.now[y * cols + x]) big.put(x, y, n > 0.75 ? '*' : '.', n > 0.5 ? 1 : 2, 3 + n * 4 + 3 * Math.sin(t * (0.6 + n) + n * 40));
    if (moon) for (let j = -3; j <= 3; j++) for (let i = -5; i <= 5; i++) { const d = Math.hypot(i * 0.77, j), e = Math.hypot((i - 2.4) * 0.77, j + 0.7); if (d < 3.4 && e > 2.7) { const X = moon[0] + i, Y = moon[1] + j; if (!(big.base[Y * cols + X])) big.put(X, Y, d > 2.8 ? '+' : e < 3.3 ? '%' : '@', 1, 11); } }
    for (const [x, y, c, n, l, ink] of windows) {
      const on = hash(n * 99, Math.floor(t * 0.09 + n * 7)) < opt.lights * 0.8, lamp = near ? Math.max(0, 1 - Math.hypot(x - cx, (y - cy) * 1.3) / 10) : 0;
      if (on || lamp > n * 0.8) big.put(x, y, c, ink, (6 + n * 8) * l + lamp * 6); else big.put(x, y, ':', 5, 2.4 * l);
    }
    for (const [x, y, n, s, ink, steady] of signs) {
      if (!s) { big.put(x, y, '*', 3, Math.sin(t * 2.4 + n) > 0.2 ? 15 : 3); continue; }
      big.write(x, y, s, ink, !steady && hash(Math.floor(t * 7), n) < 0.035 ? 4 : 15);
    }
    // lamps along the landmark's canopy
    for (let c = lx + 1; c < lx + lw - 1; c++) { const u = (c - lx - (lw - 1) / 2) / ((lw - 1) / 2); big.put(c, Math.round(city.bottom(u)) + 1, '*', 1 + (c % 3 === Math.floor(t * 2) % 3 ? 1 : 0), c % 3 === Math.floor(t * 2) % 3 ? 15 : 9); }
    if (only) return;
    for (const [x, tree] of trees) {
      if (tree) { big.write(x, street - 3, '\u00a0^\u00a0', 4, 11); big.write(x, street - 2, '/#\\', 4, 11); big.put(x + 1, street - 1, '|', 2, 6); if (Math.sin(t * 2 + x) > 0) big.put(x + 1, street - 2, '*', 2, 14); }
      else { big.put(x, street - 3, '*', 2, 15); big.put(x, street - 2, '|', 1, 8); big.put(x, street - 1, '|', 1, 8); }
    }
    // the wet street, holding on to the light above it
    const deep = rows - street;
    for (let r = Math.max(0, street); r < rows; r++) for (let c = 0; c < cols; c++) {
      if (big.now[r * cols + c]) continue;
      const q = (r - street) / deep, over = Math.max(0, 1 - Math.abs(c - lx - lw / 2) / (lw * 0.62));
      const n = Math.sin(c * 0.21 + r * 2.7 + t * 0.7) + Math.sin(c * 0.09 - r * 1.9 - t * 0.45) + Math.sin(c * 0.37 + r * 5.1 + t * 0.2) * 0.6, k = n * 0.4 + over * 0.75 - q * 0.45;
      if (k > 0.32) big.put(c, r, k > 0.72 ? '=' : k > 0.5 ? '~' : '-', over > 0.35 ? 2 : 5, 1.5 + k * 4.5);
    }
    const lanes = []; for (let r = street + 3; r < rows - 1; r += 4) lanes.push(r);
    for (const r of lanes) if (r + 2 < rows) for (let c = 0; c < cols; c++) if (c % 13 < 4) big.put(c, r + 2, '-', 1, 6);
    // people on the pavement
    for (let i = 0; i < cols / 14; i++) { const d = hash(i, 61) < 0.5 ? 1 : -1, x = ((hash(i, 62) * cols + d * t * (0.7 + hash(i, 63))) % cols + cols) % cols; big.put(x, street, 'o', 1, 10); big.put(x, street + 1, Math.floor(t * 3 + i) % 2 ? 'A' : 'H', 1 + i % 5, 9); }
    const wanted = Math.round(opt.traffic * lanes.length * Math.max(1, cols / 55));
    if (cars.length < wanted && Math.random() < 0.12 + (cars.length ? 0 : 1) && lanes.length) {
      const i = Math.random() * lanes.length | 0, dir = i % 2 ? -1 : 1, bus = Math.random() < 0.22 && !cars.some(c => c.bus), x = dir > 0 ? -22 : cols + 6;
      if (!cars.some(c => c.lane === i && Math.abs(c.x - x) < 34)) cars.push({ lane: i, y: lanes[i], dir, bus, x, v: (7 + i * 2.5) * (bus ? 0.8 : 1), ink: 1 + (Math.random() * 5 | 0) });
    }
    cars.forEach(c => { c.x += c.dir * c.v * dt; }); cars = cars.filter(c => c.x > -40 && c.x < cols + 40 && lanes.includes(c.y)); [...cars].sort((a, b) => a.y - b.y).forEach(vehicle);
    // fireworks
    for (const s of sparks) {
      s.age += dt;
      if (s.rocket) { s.y -= dt * 34; big.put(s.x, s.y, '|', 2, 14); big.put(s.x, s.y + 1, ':', 2, 8); if (s.y <= s.to) { s.age = 9; for (let i = 0; i < 54; i++) { const a = i / 54 * 6.283, v = 5 + (i % 3) * 5; sparks.push({ x: s.x, y: s.to, vx: Math.cos(a) * v * 1.35, vy: Math.sin(a) * v, ink: i % 3 ? s.ink : 1, age: -dt }); } } continue; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 1 - dt * 1.3; s.vy += dt * 4 - s.vy * dt * 1.3; const k = 1 - s.age / 1.9; if (k > 0) big.put(s.x, s.y, k > 0.66 ? '*' : k > 0.33 ? '+' : '.', s.ink, 3 + k * 12);
    }
    sparks = sparks.filter(s => s.age < 1.9).slice(-400);
  };

  const weather = () => {
    if (opt.weather === 'clear') return; const { cols, rows, big } = city, rain = opt.weather === 'rain', n = cols * rows * (rain ? 0.028 : 0.022);
    for (let i = 0; i < n; i++) {
      const v = rain ? 26 + hash(i, 71) * 16 : 2 + hash(i, 71) * 2.6, y = (hash(i, 72) * rows + t * v) % rows, x = ((hash(i, 73) * cols + (rain ? -y * 0.25 : Math.sin(t * 0.6 + i) * 2 + t * 0.5)) % cols + cols) % cols;
      if (rain) { big.put(x, y, '/', 5, 4 + hash(i, 74) * 5); } else big.put(x, y, hash(i, 74) > 0.6 ? '*' : '.', 1, 6 + hash(i, 75) * 7);
    }
  };

  const bloom = document.createElement('canvas'), bctx = bloom.getContext('2d');
  const render = dt => {
    const inks = Array.isArray(opt.palette) ? opt.palette : SKYLINE_PALETTES[opt.palette] || SKYLINE_PALETTES.night;
    build(inks); animate(dt); weather(); playScreen(); city.big.flush(inks); city.fine.flush(inks);
    const { big, fine, lx, y0 } = city, fx = (lx + 1) * big.w * dpr, fy = y0 * big.h * dpr;
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (opt.paper) { ctx.fillStyle = inks[0]; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    const dark = parseInt(inks[0].slice(1, 3), 16) + parseInt(inks[0].slice(3, 5), 16) + parseInt(inks[0].slice(5, 7), 16) < 330;
    if (opt.glow > 0 && dark) { // the whole picture, shrunk and laid back on top as light
      const k = 7 * dpr, w = Math.ceil(canvas.width / k), h = Math.ceil(canvas.height / k); if (bloom.width !== w || bloom.height !== h) { bloom.width = w; bloom.height = h; } else bctx.clearRect(0, 0, w, h);
      bctx.imageSmoothingQuality = 'high'; bctx.drawImage(big.layer, 0, 0, big.layer.width / k, big.layer.height / k); bctx.drawImage(fine.layer, fx / k, fy / k, big.w * (city.lw - 2) * dpr / k, fine.rows * big.h / 2 * dpr / k);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.globalCompositeOperation = opt.paper ? 'lighter' : 'source-over'; ctx.globalAlpha = Math.min(1, opt.glow * 0.95); ctx.drawImage(bloom, 0, 0, w * k, h * k);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    ctx.drawImage(big.layer, 0, 0); ctx.drawImage(fine.layer, fx, fy, big.w * (city.lw - 2) * dpr, fine.rows * big.h / 2 * dpr);
  };

  const draw = now => {
    raf = requestAnimationFrame(draw);
    if (!visible || !W || !H) { last = now; return; }
    if (now - shown < 1000 / Math.max(1, opt.fps) - 4 && !dirty) return;
    const dt = Math.min((now - last) / 1000 || 0, 0.2), moving = running && opt.speed > 0; last = shown = now;
    if (!moving && !near && !dirty) return; // nothing changed, keep the last frame
    dirty = false;
    const step = moving ? dt * opt.speed * (reduce ? 0.15 : 1) : 0; t += step;
    render(step);
  };
  raf = requestAnimationFrame(draw);
  if (document.fonts) document.fonts.ready.then(() => { plan = ''; dirty = true; });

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
