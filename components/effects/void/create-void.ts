/**
 * Void — a glowing "void portal" burst for profile-picture backgrounds.
 * A blinding disk with a cracked, splattered rim, debris flung outward,
 * radiating speed lines and film grain. All textures are generated in code.
 * Dependency-free, Canvas 2D.
 *
 * Ported to TypeScript from the owner's "Void" component (createVoid.js);
 * the drawing logic is unchanged.
 */

export type VoidLayers = {
  crack: boolean;
  rim: boolean;
  debris: boolean;
  /** Dark specks floating inside the disk (part of the debris). */
  specks: boolean;
  lines: boolean;
  glow: boolean;
  grain: boolean;
  avatar: boolean;
};

export type VoidAvatar = string | HTMLImageElement | ImageBitmap | HTMLCanvasElement | null;

export type VoidOptions = {
  /** Image URL, HTMLImageElement, ImageBitmap or canvas. */
  avatar: VoidAvatar;
  /** 'cutout' (transparent PNG emerging from the void) | 'circle'. */
  avatarMode: "cutout" | "circle";
  /** Avatar size multiplier. */
  avatarScale: number;
  /** Grayscale + contrast on the avatar, to match the manga look. */
  monochrome: boolean;
  /** Disk radius as a fraction of the smaller canvas side. */
  radius: number;
  /** Disk centre, as fractions of the canvas. */
  x: number;
  y: number;
  /** Glow strength (0.3–1.6). */
  intensity: number;
  /** Amount of flying debris (0–2). */
  debris: number;
  /** Amount of speed lines (0–2). */
  lines: number;
  /** Film-grain opacity (0–0.3). */
  grain: number;
  /** Animation speed. */
  speed: number;
  /** Colour of the light; white keeps it black-and-white. */
  tint: string;
  /** Seconds between pulses (0 = never). */
  flashEvery: number;
  /**
   * 'black' paints the void black, as in the original. 'transparent' leaves
   * it clear so whatever is behind the canvas (e.g. a page theme) shows
   * through; the halo then fades out inside the canvas and grain/tint stay on
   * the disk, so no square edge appears.
   */
  background: "black" | "transparent";
  layers: VoidLayers;
  seed: number;
};

export type VoidInstance = {
  set(next: Partial<Omit<VoidOptions, "layers">> & { layers?: Partial<VoidLayers> }): void;
  pause(): void;
  play(): void;
  readonly paused: boolean;
  /** Fire the pulse now. */
  burst(): void;
  /** PNG data URL of the current frame (the avatar must be same-origin or CORS-enabled). */
  snapshot(): string;
  destroy(): void;
};

type Blob = { a: number; off: number; sz: number; ph: number; shade: number; al: number; pts: number[] };
type Line = { a: number; r0: number; len: number; w: number; al: number; life: number; max: number; born: number };
type Part = { x: number; y: number; vx: number; vy: number; sz: number; rot: number; vr: number; life: number; max: number; inside: boolean };
type Drawable = HTMLImageElement | ImageBitmap | HTMLCanvasElement;

const DEFAULT_LAYERS: VoidLayers = { crack: true, rim: true, debris: true, specks: true, lines: true, glow: true, grain: true, avatar: true };

export function createVoid(
  canvas: HTMLCanvasElement,
  options: Partial<Omit<VoidOptions, "layers">> & { layers?: Partial<VoidLayers> } = {},
): VoidInstance {
  const opt: VoidOptions = Object.assign(
    {
      avatar: null,
      avatarMode: "cutout",
      avatarScale: 1,
      monochrome: true,
      radius: 0.36,
      x: 0.5,
      y: 0.5,
      intensity: 1,
      debris: 1,
      lines: 1,
      grain: 0.09,
      speed: 1,
      tint: "#ffffff",
      flashEvery: 7,
      background: "black",
      layers: { ...DEFAULT_LAYERS },
      seed: 7,
    } as VoidOptions,
    options,
  );
  opt.layers = Object.assign({ ...DEFAULT_LAYERS }, options.layers);

  const ctx = canvas.getContext("2d")!;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 0, H = 0, R = 0, dpr = 1, t = 0, last = 0, raf = 0, visible = true, running = true;
  let crackTex: HTMLCanvasElement | null = null;
  let grainPat: CanvasPattern | null = null;
  let rimBlobs: Blob[] = [];
  let jag: number[] = [];
  const lines: Line[] = [];
  const parts: Part[] = [];
  let flash = 0, nextFlash = 3;
  let img: Drawable | null = null;

  // --- deterministic random so textures look the same on every load ---
  let s = opt.seed >>> 0 || 1;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const rr = (a: number, b: number) => a + rnd() * (b - a);

  // --- avatar loading ---
  const loadAvatar = (src: VoidAvatar) => {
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
  loadAvatar(opt.avatar);

  // --- procedural textures ---
  const makeCanvas = (w: number, h: number) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  };

  const buildCrackTexture = () => {
    const D = Math.ceil(R * 2.3), c = makeCanvas(Math.ceil(D * dpr), Math.ceil(D * dpr)), g = c.getContext("2d")!;
    g.scale(dpr, dpr);
    g.translate(D / 2, D / 2);
    g.lineCap = "round";
    s = opt.seed >>> 0 || 1;
    const crack = (x: number, y: number, ang: number, len: number, w: number, depth: number) => {
      let px = x, py = y;
      const steps = Math.floor(rr(5, 12));
      for (let i = 0; i < steps; i++) {
        ang += rr(-0.55, 0.55);
        const nx = px + Math.cos(ang) * len, ny = py + Math.sin(ang) * len;
        g.strokeStyle = `rgba(110,110,110,${rr(0.35, 0.8)})`;
        g.lineWidth = Math.max(0.4, w * (1 - i / steps));
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(nx, ny);
        g.stroke();
        px = nx;
        py = ny;
        if (depth < 2 && rnd() < 0.22) crack(px, py, ang + rr(-1.2, 1.2), len * 0.75, w * 0.6, depth + 1);
      }
    };
    // veins growing inward from the rim
    for (let i = 0; i < 46; i++) {
      const a = rr(0, Math.PI * 2), r0 = R * rr(0.9, 1.0);
      crack(Math.cos(a) * r0, Math.sin(a) * r0, a + Math.PI + rr(-0.6, 0.6), R * rr(0.025, 0.05), rr(1.2, 2.6), 0);
    }
    // grey splatter hugging the rim
    for (let i = 0; i < 260; i++) {
      const a = rr(0, Math.PI * 2), r = R * (1 - Math.pow(rnd(), 2.2) * 0.22), sz = R * rr(0.004, 0.022);
      const v = Math.floor(rr(140, 215));
      g.fillStyle = `rgba(${v},${v},${v},${rr(0.5, 0.95)})`;
      g.beginPath();
      g.ellipse(Math.cos(a) * r, Math.sin(a) * r, sz, sz * rr(0.4, 1), rr(0, 3), 0, 7);
      g.fill();
    }
    // a few dark specks floating inside the light
    for (let i = 0; i < 70; i++) {
      const a = rr(0, Math.PI * 2), r = R * Math.sqrt(rnd()) * 0.95, sz = R * rr(0.003, 0.012);
      g.fillStyle = `rgba(20,20,20,${rr(0.55, 0.95)})`;
      g.beginPath();
      g.ellipse(Math.cos(a) * r, Math.sin(a) * r, sz, sz * rr(0.5, 1), rr(0, 3), 0, 7);
      g.fill();
    }
    return c;
  };

  const buildGrain = () => {
    const n = 180, c = makeCanvas(n, n), g = c.getContext("2d")!, d = g.createImageData(n, n);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random() * 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    return ctx.createPattern(c, "repeat");
  };

  const buildStatic = () => {
    s = (opt.seed * 31) >>> 0 || 1;
    jag = Array.from({ length: 96 }, () => rr(-1, 1));
    rimBlobs = Array.from({ length: 380 }, () => {
      const dark = rnd() < 0.16;
      return {
        a: rr(0, Math.PI * 2),
        off: dark ? rr(0, 0.07) : rr(-0.035, 0.03),
        sz: dark ? rr(0.004, 0.014) : rr(0.006, 0.026),
        ph: rr(0, 6.3),
        shade: dark ? rr(10, 35) : rr(105, 205),
        al: dark ? 0.95 : rr(0.55, 0.95),
        pts: Array.from({ length: 6 }, () => rr(0.55, 1.15)),
      };
    });
    crackTex = buildCrackTexture();
    grainPat = buildGrain();
  };

  const fit = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    R = Math.min(W, H) * opt.radius;
    if (W && H) buildStatic();
  };
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  fit();
  const io = new IntersectionObserver((e) => {
    visible = e[0].isIntersecting;
  });
  io.observe(canvas);

  // --- geometry ---
  const jagAt = (a: number) => {
    const f = ((((a / (Math.PI * 2)) % 1) + 1) % 1) * jag.length, i = Math.floor(f), k = f - i;
    const p = jag[i % jag.length], q = jag[(i + 1) % jag.length];
    return p + (q - p) * (k * k * (3 - 2 * k));
  };
  const edge = (a: number, Rp: number) =>
    Rp *
    (1 +
      0.022 * Math.sin(a * 7 + t * 1.3) +
      0.014 * Math.sin(a * 13 - t * 2.1) +
      0.009 * Math.sin(a * 31 + t * 3.4) +
      0.02 * jagAt(a));
  const diskPath = (cx: number, cy: number, Rp: number) => {
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const a = (i / 200) * Math.PI * 2, r = edge(a, Rp);
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.closePath();
  };

  // --- speed lines & debris ---
  const newLine = (born: number): Line => ({
    a: Math.random() * Math.PI * 2,
    r0: rr(1.12, 1.6),
    len: rr(0.6, 2.2),
    w: rr(0.6, 3.2),
    al: rr(0.12, 0.55),
    life: 0,
    max: rr(0.25, 1.4),
    born,
  });
  const spawn = (cx: number, cy: number, Rp: number, inside: boolean): Part => {
    const a = Math.random() * Math.PI * 2;
    if (inside) {
      const r = Rp * Math.sqrt(Math.random()) * 0.9;
      return {
        x: cx + Math.cos(a) * r,
        y: cy + Math.sin(a) * r,
        vx: rr(-6, 6),
        vy: rr(-10, 4),
        sz: R * rr(0.004, 0.011),
        rot: rr(0, 6),
        vr: rr(-2, 2),
        life: 0,
        max: rr(2, 5),
        inside: true,
      };
    }
    const r = edge(a, Rp) * rr(0.96, 1.04), sp = R * rr(0.08, 0.7);
    return {
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      sz: R * rr(0.005, 0.02),
      rot: rr(0, 6),
      vr: rr(-4, 4),
      life: 0,
      max: rr(0.8, 3),
      inside: false,
    };
  };
  const shard = (p: Part) => {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.beginPath();
    ctx.moveTo(-p.sz, -p.sz * 0.4);
    ctx.lineTo(p.sz * 0.2, -p.sz * 0.7);
    ctx.lineTo(p.sz, p.sz * 0.1);
    ctx.lineTo(-p.sz * 0.3, p.sz * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  const drawAvatar = (cx: number, cy: number, Rp: number) => {
    if (!img || !opt.layers.avatar) return;
    const iw = (img as HTMLImageElement).naturalWidth || img.width, ih = (img as HTMLImageElement).naturalHeight || img.height;
    if (!iw || !ih) return;
    ctx.save();
    if (opt.monochrome) ctx.filter = "grayscale(1) contrast(1.15)";
    if (opt.avatarMode === "circle") {
      const r = Rp * 0.74 * opt.avatarScale, sc = Math.max((2 * r) / iw, (2 * r) / ih);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, cx - (iw * sc) / 2, cy - (ih * sc) / 2, iw * sc, ih * sc);
    } else {
      // anchored to the bottom edge, so the subject rises out of the void
      // on tall canvases, grow so the head still reaches into the light
      const reach = ((H - (cy - Rp * 0.62 * opt.avatarScale)) * iw) / ih;
      const w = Math.max(Rp * 1.75 * opt.avatarScale, reach), h = (w * ih) / iw;
      ctx.drawImage(img, cx - w / 2, H - h, w, h);
    }
    ctx.restore();
  };

  // --- frame ---
  const draw = (now: number) => {
    raf = requestAnimationFrame(draw);
    const dt = Math.min((now - last) / 1000 || 0, 0.05);
    last = now;
    if (!visible || !W || !H) return;
    const k = running ? dt * opt.speed * (reduce ? 0.15 : 1) : 0;
    t += k;

    if (opt.flashEvery > 0 && running && !reduce) {
      nextFlash -= k;
      if (nextFlash <= 0) {
        flash = 1;
        nextFlash = opt.flashEvery * rr(0.7, 1.3);
      }
    }
    flash = Math.max(0, flash - k * 1.6);

    const cx = W * opt.x, cy = H * opt.y;
    const Rp = R * (1 + 0.012 * Math.sin(t * 2.2) + 0.04 * flash * flash);
    const I = opt.intensity * (1 + 0.35 * flash);
    const far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy));

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    const clear = opt.background === "transparent";
    if (clear) {
      ctx.clearRect(0, 0, W, H);
    } else {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W, H);
    }

    // halo
    if (opt.layers.glow) {
      // Transparent: fade out before the nearest canvas edge so no square shows.
      const haloEnd = clear ? Math.max(Rp * 1.05, Math.min(cx, cy, W - cx, H - cy)) : Math.max(far, Rp * 2.2);
      const g = ctx.createRadialGradient(cx, cy, Rp * 0.9, cx, cy, haloEnd);
      g.addColorStop(0, `rgba(255,255,255,${Math.min(1, 0.75 * I)})`);
      g.addColorStop(0.12, `rgba(200,200,200,${Math.min(1, 0.45 * I)})`);
      g.addColorStop(0.4, `rgba(70,70,70,${0.5 * I})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    // speed lines behind the disk
    const nLines = Math.round(46 * opt.lines);
    while (lines.length < nLines) lines.push(newLine(t));
    if (lines.length > nLines) lines.length = nLines;
    const drawLines = (alphaMul: number) => {
      if (!opt.layers.lines) return;
      ctx.fillStyle = "#fff";
      for (const L of lines) {
        const life = L.life / L.max, fade = Math.sin(Math.min(1, life) * Math.PI);
        const r1 = Rp * L.r0, r2 = r1 + Rp * L.len, a = L.a;
        const px = Math.cos(a + Math.PI / 2), py = Math.sin(a + Math.PI / 2), w = L.w * (1 + flash);
        ctx.globalAlpha = L.al * fade * alphaMul * Math.min(1.4, I);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2 + px * w, cy + Math.sin(a) * r2 + py * w);
        ctx.lineTo(cx + Math.cos(a) * r2 - px * w, cy + Math.sin(a) * r2 - py * w);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    for (const L of lines) {
      L.life += k;
      if (L.life > L.max) Object.assign(L, newLine(t));
    }
    drawLines(1);

    // the disk
    ctx.save();
    diskPath(cx, cy, Rp);
    ctx.clip();
    const dg = ctx.createRadialGradient(cx, cy - Rp * 0.2, 0, cx, cy, Rp * 1.05);
    dg.addColorStop(0, "#ffffff");
    dg.addColorStop(0.7, "#fbfbfb");
    dg.addColorStop(1, "#dcdcdc");
    ctx.fillStyle = dg;
    ctx.fillRect(cx - Rp * 1.2, cy - Rp * 1.2, Rp * 2.4, Rp * 2.4);
    if (opt.layers.crack && crackTex) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.025);
      const sc = Rp / R;
      ctx.scale(sc, sc);
      const D = crackTex.width / dpr;
      ctx.globalAlpha = 0.9;
      ctx.drawImage(crackTex, -D / 2, -D / 2, D, D);
      ctx.restore();
    }
    // inner floating specks
    if (opt.layers.debris && opt.layers.specks) {
      ctx.fillStyle = "#151515";
      for (const p of parts)
        if (p.inside) {
          ctx.globalAlpha = Math.sin(Math.min(1, p.life / p.max) * Math.PI);
          shard(p);
        }
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // blotchy rim
    if (opt.layers.rim) {
      // crust: a soft grey band riding the jagged edge
      diskPath(cx, cy, Rp * 0.985);
      ctx.lineWidth = R * 0.035;
      ctx.strokeStyle = "rgba(150,150,150,.55)";
      ctx.stroke();
      ctx.lineWidth = R * 0.012;
      ctx.strokeStyle = "rgba(95,95,95,.6)";
      ctx.stroke();
      // irregular blotches, stretched along the rim
      for (const b of rimBlobs) {
        const a = b.a + t * 0.025, r = edge(a, Rp) * (1 + b.off + 0.008 * Math.sin(t * 3 + b.ph));
        const v = b.shade | 0, sz = R * b.sz * (1 + 0.15 * Math.sin(t * 2 + b.ph));
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        ctx.fillStyle = `rgba(${v},${v},${v},${b.al})`;
        ctx.beginPath();
        for (let j = 0; j < 6; j++) {
          const q = (j / 6) * Math.PI * 2, rad = sz * b.pts[j];
          const lx = Math.cos(q) * rad * 1.6, ly = Math.sin(q) * rad * 0.7;
          const px = x + lx * Math.cos(a + Math.PI / 2) - ly * Math.sin(a + Math.PI / 2);
          const py = y + lx * Math.sin(a + Math.PI / 2) + ly * Math.cos(a + Math.PI / 2);
          if (j) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
    }

    // bright bloom over the edge
    if (opt.layers.glow) {
      ctx.globalCompositeOperation = "lighter";
      const bg = ctx.createRadialGradient(cx, cy, Rp * 0.8, cx, cy, Rp * 1.35);
      bg.addColorStop(0, "rgba(255,255,255,0)");
      bg.addColorStop(0.45, `rgba(255,255,255,${0.22 * I})`);
      bg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
    }

    // flying debris
    const nParts = Math.round(150 * opt.debris);
    if (opt.layers.debris) {
      while (parts.length < nParts) parts.push(spawn(cx, cy, Rp, Math.random() < 0.3));
      if (flash > 0.95) for (let i = 0; i < 30 * opt.debris; i++) parts.push(spawn(cx, cy, Rp, false));
      ctx.fillStyle = "#0d0d0d";
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life += k;
        p.x += p.vx * k;
        p.y += p.vy * k;
        p.rot += p.vr * k;
        if (p.life > p.max) {
          if (parts.length > nParts) parts.splice(i, 1);
          else parts[i] = spawn(cx, cy, Rp, p.inside);
          continue;
        }
        if (!p.inside) {
          ctx.globalAlpha = 1 - p.life / p.max;
          shard(p);
        }
      }
      ctx.globalAlpha = 1;
    }

    // colour of the light (transparent: only on the disk, or it would fill the clear area)
    if (opt.tint && opt.tint.toLowerCase() !== "#ffffff" && opt.tint.toLowerCase() !== "#fff") {
      ctx.save();
      if (clear) {
        diskPath(cx, cy, Rp * 1.02);
        ctx.clip();
      }
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = opt.tint;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    drawAvatar(cx, cy, Rp);
    drawLines(0.35); // a few lines streak over the subject

    // film grain
    if (opt.layers.grain && opt.grain > 0 && grainPat) {
      ctx.save();
      // Transparent: keep the grain on the disk, or it would show as a grey square.
      if (clear) {
        diskPath(cx, cy, Rp * 1.02);
        ctx.clip();
      }
      ctx.globalAlpha = opt.grain;
      ctx.globalCompositeOperation = "overlay";
      ctx.translate((Math.random() * 180) | 0, (Math.random() * 180) | 0);
      ctx.fillStyle = grainPat;
      ctx.fillRect(-180, -180, W + 360, H + 360);
      ctx.restore();
    }
  };
  raf = requestAnimationFrame(draw);

  return {
    set(next) {
      const rebuild = "radius" in next || "seed" in next;
      if ("avatar" in next) loadAvatar(next.avatar ?? null);
      const { layers, ...rest } = next;
      Object.assign(opt, rest);
      if (layers) opt.layers = Object.assign({}, opt.layers, layers);
      if (rebuild) fit();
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
    burst() {
      flash = 1;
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
