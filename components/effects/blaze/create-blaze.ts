/**
 * Blaze — procedural fire for profile-picture backgrounds.
 * A ring of flames around the photo, or a wall of fire rising from the bottom,
 * with bloom, drifting embers, smoke and firelight on the subject.
 * Flames come from animated fractal value noise mapped through a colour ramp.
 * Dependency-free, Canvas 2D.
 *
 * Ported to TypeScript from the owner's "Blaze" component (createBlaze.js).
 * The drawing logic is unchanged; the one addition is the `background`
 * option, so the fire can sit on top of a page theme instead of a dark fill.
 */

type Stops = [number, string][];

export const BLAZE_PALETTES: Record<"fire" | "blue" | "jade" | "violet", Stops> = {
  fire: [[0, "#000000"], [0.18, "#3a0500"], [0.36, "#9e1600"], [0.55, "#f04a00"], [0.72, "#ff9a1f"], [0.88, "#ffd76a"], [1, "#fffbe8"]],
  blue: [[0, "#000000"], [0.2, "#00103a"], [0.4, "#0634a8"], [0.58, "#1f7bff"], [0.75, "#5cc8ff"], [0.9, "#bff0ff"], [1, "#ffffff"]],
  jade: [[0, "#000000"], [0.2, "#012a12"], [0.4, "#06752e"], [0.58, "#1fd35a"], [0.75, "#8dff6a"], [0.9, "#e3ffb8"], [1, "#ffffff"]],
  violet: [[0, "#000000"], [0.2, "#1c0333"], [0.4, "#5a10a8"], [0.58, "#a93cff"], [0.75, "#e08bff"], [0.9, "#ffd6ff"], [1, "#ffffff"]],
};

export type BlazeLayers = { fire: boolean; glow: boolean; embers: boolean; smoke: boolean; avatar: boolean };
type Drawable = HTMLImageElement | ImageBitmap | HTMLCanvasElement;

export type BlazeOptions = {
  /** 'ring' (flames around the photo) | 'wall' (flames rising from the bottom). */
  shape: "ring" | "wall";
  /** A named palette or custom stops [[0,'#000'],…,[1,'#fff']]. */
  palette: keyof typeof BLAZE_PALETTES | Stops;
  /** Image URL, HTMLImageElement, ImageBitmap or canvas. */
  avatar: string | Drawable | null;
  /** 'circle' | 'cutout'; default: circle for ring, cutout for wall. */
  avatarMode: "circle" | "cutout" | null;
  avatarScale: number;
  /** Grayscale photo (the firelight still colours it). */
  monochrome: boolean;
  /** Ring radius, as a fraction of the smaller canvas side. */
  radius: number;
  /** Ring centre, as fractions of the canvas. */
  x: number;
  y: number;
  /** Brightness of the flames (0.4–1.6). */
  intensity: number;
  /** Flame length (0.4–1.8). */
  height: number;
  /** Amount of embers (0–2). */
  embers: number;
  /** Smoke opacity (0–1). */
  smoke: number;
  /** Firelight on the photo (0–1). */
  rimLight: number;
  /** A few flames pass in front of the photo. */
  front: boolean;
  /** Animation speed. */
  speed: number;
  /** Fire resolution: pixels on the smaller side (90–260). */
  quality: number;
  /** 'full' | 'field' (raw noise field, for explaining the effect). */
  mode: "full" | "field";
  seed: number;
  /**
   * 'dark' paints the night behind the fire, as in the original.
   * 'transparent' leaves the canvas clear so a page theme shows through: the
   * fire's opacity follows its brightness, the heat glow fades out inside the
   * canvas and the vignette is skipped, so no dark square appears.
   */
  background: "dark" | "transparent";
  layers: BlazeLayers;
};

export type BlazeInput = Partial<Omit<BlazeOptions, "layers">> & { layers?: Partial<BlazeLayers> };

export type BlazeInstance = {
  set(next: BlazeInput): void;
  pause(): void;
  play(): void;
  readonly paused: boolean;
  /** Flare up: brighter, taller flames and a shower of embers. */
  flare(): void;
  /** PNG data URL of the current frame (the avatar must be same-origin or CORS-enabled). */
  snapshot(): string;
  destroy(): void;
};

type Ember = { x: number; y: number; vx: number; vy: number; ph: number; sw: number; sz: number; life: number; max: number; c: number };
type Puff = { x: number; y: number; r: number; vy: number; vx: number; life: number; max: number };

export function createBlaze(canvas: HTMLCanvasElement, options: BlazeInput = {}): BlazeInstance {
  const LAYERS: BlazeLayers = { fire: true, glow: true, embers: true, smoke: true, avatar: true };
  const opt: BlazeOptions = Object.assign(
    {
      shape: "ring",
      palette: "fire",
      avatar: null,
      avatarMode: null,
      avatarScale: 1,
      monochrome: false,
      radius: 0.3,
      x: 0.5,
      y: 0.5,
      intensity: 1,
      height: 1,
      embers: 1,
      smoke: 0.5,
      rimLight: 0.6,
      front: true,
      speed: 1,
      quality: 170,
      mode: "full",
      seed: 11,
      background: "dark",
      layers: { ...LAYERS },
    } as BlazeOptions,
    options,
  );
  opt.layers = Object.assign({}, LAYERS, options.layers);

  const ctx = canvas.getContext("2d")!;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 0, H = 0, S = 0, R = 0, dpr = 1, t = 0, last = 0, raf = 0, visible = true, running = true, flare = 0;
  let buf: HTMLCanvasElement | null = null;
  let bctx!: CanvasRenderingContext2D;
  let bimg!: ImageData;
  let bw = 0, bh = 0;
  let small!: HTMLCanvasElement;
  let sctx!: CanvasRenderingContext2D;
  let front!: HTMLCanvasElement;
  let fctx!: CanvasRenderingContext2D;
  let vign!: HTMLCanvasElement;
  let img: Drawable | null = null;
  let avBase: HTMLCanvasElement | null = null, avKey = "";
  const lut = new Uint8ClampedArray(1024);
  let glow = [255, 110, 20];
  let auto = 1, cost = 0, frames = 0; // adaptive resolution: shrinks the fire buffer on slow devices
  const embers: Ember[] = [], puffs: Puff[] = [];

  // --- seeded value noise ---
  const perm = new Uint8Array(512), grad = new Float32Array(256);
  const seedNoise = (seed: number) => {
    let s = seed >>> 0 || 1;
    const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    const p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [p[i], p[j]] = [p[j], p[i]];
    }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
    for (let i = 0; i < 256; i++) grad[i] = r();
  };
  const OFF = 1e5; // keeps noise coordinates positive so |0 can replace Math.floor
  const noise = (x: number, y: number) => {
    const xi = x | 0, yi = y | 0, xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
    const a = grad[perm[X + perm[Y]]], b = grad[perm[X + 1 + perm[Y]]];
    const c = grad[perm[X + perm[Y + 1]]], d = grad[perm[X + 1 + perm[Y + 1]]];
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm2 = (x: number, y: number) => {
    x += OFF;
    y += OFF;
    return (noise(x, y) * 0.5 + noise(x * 2.01 - OFF, y * 2.03 - OFF) * 0.25) / 0.75;
  };
  const fbm4 = (x: number, y: number) => {
    let s = 0, a = 0.5;
    x += OFF;
    y += OFF;
    for (let i = 0; i < 4; i++) {
      s += a * noise(x, y);
      x = x * 2.01 - OFF;
      y = y * 2.03 - OFF;
      a *= 0.5;
    }
    return s / 0.9375;
  };

  // --- colour ramp ---
  const hex = (h: string) => {
    h = h.replace("#", "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16));
  };
  const buildLut = () => {
    const source = Array.isArray(opt.palette) ? opt.palette : BLAZE_PALETTES[opt.palette] || BLAZE_PALETTES.fire;
    const stops = source.map(([p, c]) => [p, hex(c)] as [number, number[]]);
    const at = (x: number) => {
      let i = 0;
      while (i < stops.length - 2 && x > stops[i + 1][0]) i++;
      const [p0, c0] = stops[i], [p1, c1] = stops[i + 1], k = Math.min(1, Math.max(0, (x - p0) / (p1 - p0 || 1)));
      return c0.map((v, j) => v + (c1[j] - v) * k);
    };
    for (let i = 0; i < 256; i++) {
      const c = opt.mode === "field" ? [i, i, i] : at(i / 255);
      lut[i * 4] = c[0];
      lut[i * 4 + 1] = c[1];
      lut[i * 4 + 2] = c[2];
      lut[i * 4 + 3] = 255;
    }
    glow = at(0.6);
  };

  // --- avatar ---
  const loadAvatar = (src: BlazeOptions["avatar"]) => {
    img = null;
    if (!src) return;
    if (typeof src === "string") {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => {
        img = im;
      };
      im.src = src;
    } else img = src;
  };

  const mk = (w: number, h: number) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, w);
    c.height = Math.max(1, h);
    return c;
  };
  const buildBuffers = () => {
    if (!W || !H) return;
    let sc = Math.max(90, Math.min(260, opt.quality)) / S;
    if (W * H * sc * sc > 50000) sc = Math.sqrt(50000 / (W * H));
    sc *= auto;
    bw = Math.max(8, Math.round(W * sc));
    bh = Math.max(8, Math.round(H * sc));
    buf = mk(bw, bh);
    bctx = buf.getContext("2d")!;
    bimg = bctx.createImageData(bw, bh);
    small = mk(Math.ceil(bw / 4), Math.ceil(bh / 4));
    sctx = small.getContext("2d")!;
    front = mk(bw, bh);
    fctx = front.getContext("2d")!;
    vign = mk(bw, bh);
    const vc = vign.getContext("2d")!;
    const vg = vc.createRadialGradient(bw / 2, bh / 2, Math.min(bw, bh) * 0.45, bw / 2, bh / 2, Math.hypot(bw, bh) * 0.62);
    vg.addColorStop(0, "#ffffff");
    vg.addColorStop(1, "#737373");
    vc.fillStyle = vg;
    vc.fillRect(0, 0, bw, bh);
    avKey = "";
  };
  const fit = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    S = Math.min(W, H);
    R = S * opt.radius;
    buildBuffers();
  };

  seedNoise(opt.seed);
  buildLut();
  loadAvatar(opt.avatar);
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  fit();
  const io = new IntersectionObserver((e) => {
    visible = e[0].isIntersecting;
  });
  io.observe(canvas);

  // --- the flame field, rendered at low resolution ---
  // flame profile: noise is contrast-stretched so it breaks into tongues, and fades with height
  const flame = (base: number, n: number) => {
    if (base <= 0) return 0;
    let c = (n - 0.2) / 0.62;
    c = c < 0 ? 0 : c > 1 ? 1 : c * c * (3 - 2 * c);
    return Math.pow(base, 1.35) * (0.38 + 1.25 * c) - 0.1;
  };
  const renderField = (gain: number) => {
    const d = bimg.data, bmin = Math.min(bw, bh), wall = opt.shape === "wall";
    const clear = opt.background === "transparent" && opt.mode !== "field";
    const hgt = 0.5 * opt.height, bcx = bw * opt.x, bcy = bh * opt.y, bR = bmin * opt.radius;
    const maxOut = 0.42 * opt.height * 1.45 + 0.15;
    for (let y = 0; y < bh; y++) {
      const v = 1 - (y + 0.5) / bh;
      for (let x = 0; x < bw; x++) {
        let I = 0;
        if (wall) {
          if (v < hgt * 1.25) {
            const u = x / bmin, vv = (bh - y) / bmin;
            const w = fbm2(u * 2.4, vv * 1.8 - t * 0.8);
            const n = fbm4(u * 5.5 + w * 1.6, vv * 2.0 - t * 2.6);
            I = flame(1 - v / hgt, n) * 0.8; // a wall has far more fuel than a ring: keep its base from burning out to white
          }
        } else {
          const dx = (x - bcx) / bR, dy = (y - bcy) / bR, dd = Math.sqrt(dx * dx + dy * dy);
          if (dd > 0.78 && dd < 1 + maxOut) {
            const out = dd - 1, up = Math.max(0, -dy / (dd || 1));
            const len = 0.42 * opt.height * (0.55 + 0.9 * up);
            const base = out >= 0 ? 1 - out / len : 1 + out * 9;
            const w = fbm2(dx * 1.8, dy * 1.4 + t * 0.8);
            const n = fbm4(dx * 4.5 + w * 1.4, dy * 2.0 + t * 2.6);
            I = flame(base, n);
          }
        }
        I *= gain;
        const k = I <= 0 ? 0 : I >= 1 ? 255 : (I * 255) | 0, o = (y * bw + x) * 4, l = k * 4;
        d[o] = lut[l];
        d[o + 1] = lut[l + 1];
        d[o + 2] = lut[l + 2];
        // Transparent background: dark parts of the ramp become see-through,
        // reaching full opacity a little below mid-brightness.
        d[o + 3] = clear ? (k * 2.2 > 255 ? 255 : k * 2.2) : 255;
      }
    }
    bctx.putImageData(bimg, 0, 0);
  };

  // --- particles ---
  const rnd = Math.random;
  const spawnEmber = (): Ember => {
    let x: number, y: number;
    if (opt.shape === "wall") {
      x = rnd() * W;
      y = H - rnd() * H * 0.5 * opt.height * 0.8;
    } else {
      const a = -Math.PI / 2 + (rnd() - 0.5) * Math.PI * 1.7, r = R * (1 + rnd() * 0.35 * opt.height);
      x = W * opt.x + Math.cos(a) * r;
      y = H * opt.y + Math.sin(a) * r;
    }
    const k = S / 400;
    return {
      x,
      y,
      vx: (rnd() - 0.5) * 24 * k,
      vy: -(30 + rnd() * 100) * k,
      ph: rnd() * 6.3,
      sw: (8 + rnd() * 26) * k,
      sz: Math.max(0.7, (0.7 + rnd() * 1.9) * k),
      life: 0,
      max: 1 + rnd() * 2.6,
      c: 170 + ((rnd() * 80) | 0),
    };
  };
  const spawnPuff = (): Puff => {
    const top = opt.shape === "wall" ? H * (1 - 0.5 * opt.height * 1.1) : H * opt.y - R * (1 + 0.5 * opt.height);
    const x = opt.shape === "wall" ? rnd() * W : W * opt.x + (rnd() - 0.5) * R * 1.4;
    return {
      x,
      y: top + rnd() * S * 0.1,
      r: S * (0.08 + rnd() * 0.12),
      vy: -S * (0.03 + rnd() * 0.05),
      vx: (rnd() - 0.5) * S * 0.03,
      life: 0,
      max: 3 + rnd() * 4,
    };
  };

  const drawAvatar = () => {
    if (!img || !opt.layers.avatar || opt.mode === "field") return;
    const iw = (img as HTMLImageElement).naturalWidth || img.width, ih = (img as HTMLImageElement).naturalHeight || img.height;
    if (!iw || !ih) return;
    const mode = opt.avatarMode || (opt.shape === "ring" ? "circle" : "cutout");
    const cx = W * opt.x, cy = H * opt.y, s = opt.avatarScale;
    let x: number, y: number, w: number, h: number;
    if (mode === "circle") {
      const r = (opt.shape === "ring" ? R * 0.9 : S * 0.28) * s;
      x = cx - r;
      y = (opt.shape === "ring" ? cy : H * 0.55) - r;
      w = h = 2 * r;
    } else {
      const ref = opt.shape === "ring" ? R : S * 0.42;
      const topY = opt.shape === "ring" ? cy - R * 0.62 * s : H * 0.3;
      w = Math.max(ref * 1.75 * s, ((H - topY) * iw) / ih);
      h = (w * ih) / iw;
      x = cx - w / 2;
      y = H - h;
    }
    // the processed photo and its firelight layer are cached; only their opacity changes per frame
    const key = [(img as HTMLImageElement).src || iw, mode, Math.round(w), Math.round(h), dpr, opt.monochrome, opt.rimLight, glow.join()].join("|");
    if (key !== avKey) {
      avKey = key;
      const pw = Math.ceil(w * dpr), ph = Math.ceil(h * dpr);
      avBase = mk(pw, ph);
      const g = avBase.getContext("2d")!;
      g.scale(dpr, dpr);
      if (opt.monochrome) g.filter = "grayscale(1) contrast(1.1)";
      if (mode === "circle") {
        g.beginPath();
        g.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
        g.clip();
        const sc = Math.max(w / iw, h / ih);
        g.drawImage(img, (w - iw * sc) / 2, (h - ih * sc) / 2, iw * sc, ih * sc);
      } else g.drawImage(img, 0, 0, w, h);
      const avRim = mk(pw, ph), r = avRim.getContext("2d")!;
      r.drawImage(avBase, 0, 0);
      r.globalCompositeOperation = "source-in";
      r.scale(dpr, dpr);
      const gc = `${glow[0] | 0},${glow[1] | 0},${glow[2] | 0}`;
      const lg =
        mode === "circle"
          ? r.createRadialGradient(w / 2, h * 0.75, w * 0.1, w / 2, h / 2, w * 0.62)
          : r.createLinearGradient(0, h, 0, h * 0.35);
      if (mode === "circle") {
        lg.addColorStop(0, `rgba(${gc},0)`);
        lg.addColorStop(0.75, `rgba(${gc},.4)`);
        lg.addColorStop(1, `rgba(${gc},1)`);
      } else {
        lg.addColorStop(0, `rgba(${gc},1)`);
        lg.addColorStop(1, `rgba(${gc},0)`);
      }
      r.fillStyle = lg;
      r.fillRect(0, 0, w, h);
      // bake the firelight into the photo so each frame is a single draw
      const b = avBase.getContext("2d")!;
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.filter = "none";
      b.globalAlpha = Math.min(1, opt.rimLight * 0.6);
      b.drawImage(avRim, 0, 0);
      b.globalAlpha = 1;
    }
    ctx.drawImage(avBase!, x, y, w, h);
    return mode;
  };

  // --- frame ---
  const draw = (now: number) => {
    raf = requestAnimationFrame(draw);
    const dt = Math.min((now - last) / 1000 || 0, 0.05);
    last = now;
    if (!visible || !W || !H || !buf) return;
    const k = running ? dt * opt.speed * (reduce ? 0.15 : 1) : 0;
    t += k;
    flare = Math.max(0, flare - k * 0.8);
    const flick = 1 + 0.06 * Math.sin(t * 13) + 0.04 * Math.sin(t * 23 + 1) + 0.6 * flare;
    const gain = opt.intensity * flick;
    const field = opt.mode === "field";
    const clear = opt.background === "transparent" && !field;
    const cx = W * opt.x, cy = H * opt.y, gc = `${glow[0] | 0},${glow[1] | 0},${glow[2] | 0}`;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    if (clear) ctx.clearRect(0, 0, W, H);
    else {
      ctx.fillStyle = field ? "#000" : "#070302";
      ctx.fillRect(0, 0, W, H);
    }

    // flames, then bloom, heat glow and vignette, all composed in the small buffer
    // so the full-size canvas only receives one scaled-up copy
    if (opt.layers.fire || opt.layers.glow || field) {
      const t0 = performance.now();
      if (opt.layers.fire || field) renderField(field ? 1 : gain);
      else if (clear) bctx.clearRect(0, 0, bw, bh);
      else {
        bctx.fillStyle = "#000";
        bctx.fillRect(0, 0, bw, bh);
      }
      cost = cost * 0.9 + (performance.now() - t0) * 0.1;
      if (++frames > 40 && cost > 9 && auto > 0.5) {
        auto *= 0.85;
        frames = 0;
        cost = 0;
        buildBuffers();
      }
      if (!field && opt.layers.glow) {
        const bx = bw / W;
        bctx.globalCompositeOperation = "lighter";
        if (opt.layers.fire) {
          sctx.clearRect(0, 0, small.width, small.height);
          sctx.drawImage(buf, 0, 0, small.width, small.height);
          bctx.globalAlpha = Math.min(1, 0.32 * gain);
          bctx.drawImage(small, 0, 0, bw, bh);
          bctx.globalAlpha = 1;
        }
        // Transparent: keep the heat glow inside the canvas so no square edge shows.
        const ringGlow = R * bx * (2.4 + opt.height * 0.6);
        const g =
          opt.shape === "wall"
            ? bctx.createRadialGradient(bw / 2, bh * 1.05, 0, bw / 2, bh * 1.05, Math.max(bw, bh) * 0.85)
            : bctx.createRadialGradient(cx * bx, cy * bx, R * bx * 0.8, cx * bx, cy * bx, clear ? Math.min(ringGlow, Math.min(bw, bh) / 2) : ringGlow);
        g.addColorStop(0, `rgba(${gc},${Math.min(0.5, 0.2 * gain)})`);
        g.addColorStop(1, `rgba(${gc},0)`);
        bctx.fillStyle = g;
        bctx.fillRect(0, 0, bw, bh);
        // The vignette darkens the night around the fire; with a clear
        // background it would only turn the transparent area opaque.
        if (!clear) {
          bctx.globalCompositeOperation = "multiply";
          bctx.drawImage(vign, 0, 0);
        }
        bctx.globalCompositeOperation = "source-over";
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.globalCompositeOperation = field || clear ? "source-over" : "lighter";
      ctx.drawImage(buf, 0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
    }
    if (field) return;

    // smoke rising above the flames
    if (opt.layers.smoke && opt.smoke > 0) {
      const n = Math.round(12 * opt.smoke);
      while (puffs.length < n) puffs.push(spawnPuff());
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.life += k;
        p.y += p.vy * k;
        p.x += p.vx * k;
        p.r += S * 0.02 * k;
        if (p.life > p.max) {
          if (puffs.length > n) puffs.splice(i, 1);
          else puffs[i] = spawnPuff();
          continue;
        }
        const a = Math.sin((p.life / p.max) * Math.PI) * 0.16 * opt.smoke;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, `rgba(70,62,58,${a})`);
        g.addColorStop(1, "rgba(70,62,58,0)");
        ctx.fillStyle = g;
        ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
    }

    // the photo, lit by the fire
    const mode = drawAvatar();

    // flames passing in front of the photo
    if (mode && opt.front && opt.layers.fire) {
      fctx.globalCompositeOperation = "source-over";
      fctx.clearRect(0, 0, bw, bh);
      fctx.drawImage(buf, 0, 0);
      fctx.globalCompositeOperation = "destination-in";
      const y0 = opt.shape === "wall" ? bh * (1 - 0.3 * opt.height) : bh * opt.y + (R * 0.45 * bh) / H;
      const y1 = opt.shape === "wall" ? bh : bh * opt.y + (R * 1.0 * bh) / H;
      const fg = fctx.createLinearGradient(0, y0, 0, y1);
      fg.addColorStop(0, "rgba(0,0,0,0)");
      fg.addColorStop(1, "rgba(0,0,0,1)");
      fctx.fillStyle = fg;
      fctx.fillRect(0, 0, bw, bh);
      if (!(opt.shape === "ring" && mode === "circle")) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.9;
        ctx.drawImage(front, 0, 0, W, H);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
    }

    // embers
    if (opt.layers.embers && opt.embers > 0) {
      const n = Math.round(90 * opt.embers);
      while (embers.length < n) embers.push(spawnEmber());
      if (flare > 0.97) for (let i = 0; i < 40; i++) embers.push(spawnEmber());
      ctx.globalCompositeOperation = "lighter";
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.life += k;
        e.x += (e.vx + Math.sin(t * 3 + e.ph) * e.sw) * k;
        e.y += e.vy * k;
        if (e.life > e.max || e.y < -10) {
          if (embers.length > n) embers.splice(i, 1);
          else embers[i] = spawnEmber();
          continue;
        }
        const f = 1 - e.life / e.max, l = e.c * 4;
        const col = `${lut[l]},${lut[l + 1]},${lut[l + 2]}`;
        ctx.fillStyle = `rgba(${col},${0.16 * f})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.sz * 2.2, 0, 7);
        ctx.fill();
        ctx.fillStyle = `rgba(${col},${f})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.sz, 0, 7);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
    }
  };
  raf = requestAnimationFrame(draw);

  return {
    set(next) {
      if ("avatar" in next) loadAvatar(next.avatar ?? null);
      avKey = "";
      const { layers, ...rest } = next;
      const refit = ["radius", "quality"].some((key) => key in next);
      const relut = ["palette", "mode"].some((key) => key in next);
      Object.assign(opt, rest);
      if (layers) opt.layers = Object.assign({}, opt.layers, layers);
      if ("seed" in next) seedNoise(opt.seed);
      if (relut) buildLut();
      if (refit) fit();
      if ("shape" in next) {
        embers.length = 0;
        puffs.length = 0;
      }
    },
    pause() {
      running = false;
    },
    play() {
      running = true;
    },
    get paused() {
      return !running;
    },
    flare() {
      flare = 1;
    },
    snapshot() {
      return canvas.toDataURL("image/png");
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    },
  };
}
