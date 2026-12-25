/**
 * Riso: a two-ink halftone, in six shapes, for web backgrounds.
 * Ported from the "Riso — Case Study" artifact; the drawing logic is unchanged.
 * Dependency-free, Canvas 2D.
 */

export const RISO_PALETTES = {
  press: ["#2b3590", "#e06c4c"],
  orchid: ["#5b2a9d", "#f2a03d"],
  lagoon: ["#0b6e6e", "#f07a9a"],
  poppy: ["#1f4fa8", "#f0c23a"],
} as const;

export type RisoShape = "spiral" | "blob" | "rings" | "flower" | "burst" | "wave";

export type RisoOptions = {
  shape: RisoShape;
  /** Number of spiral arms. */
  arms: number;
  /** A built-in name, or [first, second] ink colours (#rrggbb). */
  palette: keyof typeof RISO_PALETTES | readonly [string, string];
  /** Background colour; null keeps the canvas transparent. */
  paper: string | null;
  /** Distance between dots, in CSS pixels. */
  cell: number;
  /** Screen angle of each ink, in degrees. */
  angles: [number, number];
  speed: number;
  /** How much the outline wobbles (0–0.35). */
  morph: number;
  /** How tightly the inside curls (0–2). */
  swirl: number;
  /** Strength of the beat (0–1); 0 turns it off. */
  pulse: number;
  /** Seconds between beats. */
  beat: number;
  size: number;
  /** Centre, as a fraction of the canvas. */
  x: number;
  y: number;
  /** Radii, as fractions of width / height. */
  rx: number;
  ry: number;
  mode: "full" | "first" | "second" | "tone";
  /** Drift slightly toward the pointer. */
  follow: boolean;
  /** Frame-rate cap; 0 draws on every frame. */
  fps: number;
  /** Highest device pixel ratio to render at. */
  maxDpr: number;
  /** If set, only dots inside these rectangles (CSS px) are printed. */
  regions: { x: number; y: number; w: number; h: number }[] | null;
};

export type RisoController = {
  set(next: Partial<RisoOptions>): void;
  pause(): void;
  play(): void;
  readonly paused: boolean;
  destroy(): void;
};

export function createRiso(canvas: HTMLCanvasElement, options: Partial<RisoOptions> = {}): RisoController {
  const opt: RisoOptions = Object.assign(
    {
      shape: "spiral",
      arms: 2,
      palette: "press",
      paper: null,
      cell: 11,
      angles: [45, 15],
      speed: 0.6,
      morph: 0.2,
      swirl: 1,
      pulse: 0.8,
      beat: 1.6,
      size: 1,
      x: 0.92,
      y: 0.6,
      rx: 0.46,
      ry: 0.62,
      mode: "full",
      follow: true,
      fps: 0,
      maxDpr: 2,
      regions: null,
    } satisfies RisoOptions,
    options,
  );
  const ctx = canvas.getContext("2d")!;
  const plate = document.createElement("canvas");
  const pctx = plate.getContext("2d")!;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 0, H = 0, dpr = 1, t = Math.random() * 20, phase = 0, last = 0, raf = 0;
  let visible = true, running = true, dirty = true, mx = 0, my = 0, px = 0, py = 0;

  const fit = () => {
    dpr = Math.min(devicePixelRatio || 1, opt.maxDpr);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = plate.width = Math.round(W * dpr);
    canvas.height = plate.height = Math.round(H * dpr);
    dirty = true;
  };
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  fit();
  const io = new IntersectionObserver((e) => {
    visible = e[e.length - 1].isIntersecting;
  });
  io.observe(canvas);
  const onMove = (e: PointerEvent) => {
    if (!opt.follow) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    mx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width - 0.5));
    my = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height - 0.5));
  };
  addEventListener("pointermove", onMove);

  // Ink density by depth: 0 is the edge of the shape, 1 is well inside. [depth, density]
  const CURVES = [
    [[0, 0], [0.1, 0.06], [0.26, 0.42], [0.37, 0.9], [0.43, 0.84], [0.52, 0.26], [0.62, 0.32], [0.74, 1], [0.87, 1], [0.98, 0.34], [1.08, 0.36], [1.2, 1], [1.5, 1]],
    [[0, 0], [0.12, 0.05], [0.26, 0.17], [0.38, 0.24], [0.44, 0.5], [0.52, 0.97], [0.66, 1], [0.86, 1], [0.99, 0.3], [1.08, 0.4], [1.2, 1], [1.5, 1]],
  ];
  const LUT = CURVES.map((c) =>
    Float32Array.from({ length: 256 }, (_, n) => {
      const q = (n / 255) * 1.5;
      let i = 0;
      while (i < c.length - 2 && q > c[i + 1][0]) i++;
      let k = Math.max(0, Math.min(1, (q - c[i][0]) / (c[i + 1][0] - c[i][0])));
      k = k * k * (3 - 2 * k);
      return c[i][1] + (c[i + 1][1] - c[i][1]) * k;
    }),
  );

  // Two ripples per beat, one behind each hit. Each entry is [position, strength].
  const ripples: [number, number][] = [[0, 0], [0, 0]];

  // How deep a point sits, in shape space (1 = nominal radius); negative means outside.
  const depth = (u: number, v: number) => {
    const blob = opt.shape === "blob", warp = blob ? 1 : opt.morph * 1.5;
    const wu = u + warp * (0.1 * Math.sin(v * 2.3 + t * 0.5) + 0.05 * Math.sin(v * 4.1 - t * 0.37));
    const wv = v + warp * 0.1 * Math.sin(u * 2.1 - t * 0.43 + 1.7);
    const r = Math.sqrt(wu * wu + wv * wv), a = Math.atan2(wv, wu);
    let edge =
      1 +
      opt.morph * (blob ? 1 : 0.5) *
        (Math.sin(a * 2 + t * 0.35 + 0.6) * 0.55 + Math.sin(a * 3 - t * 0.28 + 1.3) * 0.4 + Math.sin(a * 5 + t * 0.4 + 2.1) * 0.12);
    if (opt.shape === "flower") edge *= 0.74 + 0.26 * Math.cos(5 * (a + r * opt.swirl * 0.5 - t * 0.25));
    else if (opt.shape === "burst") edge *= 0.46 + 0.54 * Math.abs(Math.cos(6 * (a + r * opt.swirl * 0.35 - t * 0.12)));
    const d = 1 - r / edge;
    if (d <= 0) return -1;

    let q: number;
    const fade = Math.min(1, d * 2.6); // stripes thin out toward the edge
    switch (opt.shape) {
      case "spiral":
        q = fade * (0.39 + 0.39 * Math.cos(opt.arms * a - opt.swirl * 11 * Math.pow(r, 0.75) + t * 1.6)) + 0.5 * Math.exp(-r * r * 60);
        break;
      case "rings":
        q = fade * (0.39 + 0.39 * Math.cos(r * 17 - t * 2.4 + opt.swirl * 0.7 * Math.sin(a * 2 + t * 0.5)));
        break;
      case "wave":
        q = fade * (0.39 + 0.39 * Math.cos(wv * 9 + opt.swirl * 1.7 * Math.sin(wu * 3.2 - t * 1.3) + t * 0.8));
        break;
      case "flower":
      case "burst":
        q = d * 1.45 + opt.swirl * 0.1 * Math.min(1, d * 2) * Math.sin(r * 9 - t * 1.4);
        break;
      default:
        q = d * 1.35 + opt.swirl * 0.27 * Math.min(1, d * 2) * Math.sin(a + r * 4.8 - t * 0.6 + 2.6);
    }
    for (const [at, power] of ripples)
      if (power) {
        const w = (r - at) / 0.17;
        q += power * Math.exp(-w * w) * Math.min(1, d * 2.5);
      }
    return q;
  };
  // A heartbeat: a hard hit, a softer second one, then rest. Starts and ends at 0.
  const SECOND = 0.26;
  const ease = (k: number) => k * k * (3 - 2 * k);
  const hit = (p: number) => (p <= 0 || p >= 0.6 ? 0 : p < 0.07 ? ease(p / 0.07) : Math.pow(1 - (p - 0.07) / 0.53, 2.2));
  const swell = (p: number) => Math.min(1.15, hit(p) + 0.65 * hit(p - SECOND));
  const tone = (ink: number, q: number) => (q <= 0 ? 0 : LUT[ink][Math.min(255, ((q / 1.5) * 255) | 0)]);

  // Every dot size is drawn once into a sprite sheet, then stamped.
  type Sheet = { key: string; c: HTMLCanvasElement; box: number };
  const STEPS = 64;
  const sheets: (Sheet | null)[] = [null, null];
  const sheet = (ink: number, col: string): Sheet => {
    const key = `${col}|${opt.cell}|${dpr}`, old = sheets[ink];
    if (old && old.key === key) return old;
    const max = opt.cell * dpr * 0.75, box = Math.ceil(max * 2) + 4;
    const c = document.createElement("canvas");
    c.width = c.height = box * 8;
    const g = c.getContext("2d")!;
    g.fillStyle = col;
    for (let i = 0; i < STEPS; i++) {
      g.beginPath();
      g.arc(((i % 8) + 0.5) * box, ((i >> 3) + 0.5) * box, (max * (i + 1)) / STEPS, 0, Math.PI * 2);
      g.fill();
    }
    return (sheets[ink] = { key, c, box });
  };

  const inks = (): readonly [string, string] =>
    Array.isArray(opt.palette) ? (opt.palette as readonly [string, string]) : RISO_PALETTES[opt.palette as keyof typeof RISO_PALETTES] || RISO_PALETTES.press;

  const print = (ink: number, col: string, cx: number, cy: number, rx: number, ry: number) => {
    const { c, box } = sheet(ink, col), cell = Math.max(3, opt.cell);
    const ang = (opt.angles[ink] * Math.PI) / 180, co = Math.cos(ang), si = Math.sin(ang);
    const reach = 1.25 + opt.morph; // the furthest the shape can extend
    let x0 = Math.max(-cell, cx - rx * reach), x1 = Math.min(W + cell, cx + rx * reach);
    let y0 = Math.max(-cell, cy - ry * reach), y1 = Math.min(H + cell, cy + ry * reach);
    // Regions: shrink to their bounding box, then skip dots outside all of them.
    const regions = opt.regions;
    if (regions) {
      let rx0 = Infinity, ry0 = Infinity, rx1 = -Infinity, ry1 = -Infinity;
      for (const g of regions) {
        rx0 = Math.min(rx0, g.x - cell); ry0 = Math.min(ry0, g.y - cell);
        rx1 = Math.max(rx1, g.x + g.w + cell); ry1 = Math.max(ry1, g.y + g.h + cell);
      }
      x0 = Math.max(x0, rx0); y0 = Math.max(y0, ry0); x1 = Math.min(x1, rx1); y1 = Math.min(y1, ry1);
    }
    if (x1 <= x0 || y1 <= y0) return;
    const pad = cell * 0.75; // a dot's radius can reach this far past its centre
    const inRegion = (x: number, y: number) => {
      if (!regions) return true;
      for (const g of regions)
        if (x > g.x - pad && x < g.x + g.w + pad && y > g.y - pad && y < g.y + g.h + pad) return true;
      return false;
    };
    // the visible box, in the rotated space of this ink's dot grid
    const us = [x0 * co + y0 * si, x1 * co + y0 * si, x0 * co + y1 * si, x1 * co + y1 * si];
    const vs = [y0 * co - x0 * si, y0 * co - x1 * si, y1 * co - x0 * si, y1 * co - x1 * si];
    const i0 = Math.floor(Math.min(...us) / cell), i1 = Math.ceil(Math.max(...us) / cell);
    const j0 = Math.floor(Math.min(...vs) / cell), j1 = Math.ceil(Math.max(...vs) / cell);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const x = (i * co - j * si) * cell, y = (i * si + j * co) * cell;
        if (x < x0 || x > x1 || y < y0 || y > y1 || !inRegion(x, y)) continue;
        const k = tone(ink, depth((x - cx) / rx, (y - cy) / ry));
        if (k < 0.012) continue;
        const n = Math.min(STEPS - 1, (Math.sqrt(k) * STEPS) | 0);
        pctx.drawImage(c, (n % 8) * box, (n >> 3) * box, box, box, x * dpr - box / 2, y * dpr - box / 2, box, box);
      }
  };

  // The smooth picture behind the dots, drawn small and scaled up (mode: 'tone').
  const smooth = (cols: readonly string[], cx: number, cy: number, rx: number, ry: number) => {
    const w = Math.max(1, Math.ceil(W / 4)), h = Math.max(1, Math.ceil(H / 4)), img = pctx.createImageData(w, h);
    const rgb = cols.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255));
    for (let y = 0, o = 0; y < h; y++)
      for (let x = 0; x < w; x++, o += 4) {
        const q = depth((x * 4 + 2 - cx) / rx, (y * 4 + 2 - cy) / ry), a = tone(0, q), b = tone(1, q);
        const cover = 1 - (1 - a) * (1 - b);
        for (let i = 0; i < 3; i++) {
          const v = (1 - a + a * rgb[0][i]) * (1 - b + b * rgb[1][i]);
          img.data[o + i] = cover ? (255 * (v - 1 + cover)) / cover : 0;
        }
        img.data[o + 3] = 255 * cover;
      }
    pctx.putImageData(img, 0, 0);
    ctx.drawImage(plate, 0, 0, w, h, 0, 0, w * 4 * dpr, h * 4 * dpr);
  };

  const draw = (now: number) => {
    raf = requestAnimationFrame(draw);
    // A little slack so 60 Hz screens land on every second frame at 30 fps.
    if (opt.fps > 0 && now - last < 1000 / opt.fps - 4) return;
    const dt = Math.min((now - last) / 1000 || 0, opt.fps > 0 ? 0.1 : 0.05);
    last = now;
    if (!visible || !W || !H) return;
    const beating = opt.pulse > 0 && opt.beat > 0;
    const moving = running && (opt.speed > 0 || beating);
    if (running) {
      const step = dt * (reduce ? 0.15 : 1);
      if (beating) phase = (phase + step / opt.beat) % 1;
      t += step * opt.speed * (beating ? 1 + opt.pulse * 3 * swell(phase) : 1); // each hit gives it a push
    }
    const tx = opt.follow ? mx : 0, ty = opt.follow ? my : 0;
    const drifting = Math.abs(tx - px) + Math.abs(ty - py) > 0.002;
    if (!moving && !drifting && !dirty) return; // nothing changed, keep the last frame
    dirty = false;
    px += (tx - px) * 0.04;
    py += (ty - py) * 0.04;
    const pulse = beating ? opt.pulse : 0, scale = opt.size * (1 + pulse * 0.26 * swell(phase));
    ripples.forEach((rip, i) => {
      const k = (phase - i * SECOND) / 0.7; // each ripple crosses the shape in 70% of a beat
      rip[0] = k * 1.2;
      rip[1] = k > 0 && k < 1 ? pulse * (i ? 0.4 : 0.62) * Math.sin(Math.PI * Math.sqrt(k)) : 0;
    });
    const rx = W * opt.rx * scale, ry = H * opt.ry * scale;
    const cx = W * opt.x + px * 28, cy = H * opt.y + py * 28;
    const cols = inks();
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (opt.paper) {
      ctx.fillStyle = opt.paper;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    if (rx <= 0 || ry <= 0) return;
    ctx.globalCompositeOperation = "multiply"; // overlapping inks darken, like on paper
    if (opt.mode === "tone") {
      pctx.clearRect(0, 0, plate.width, plate.height);
      smooth(cols, cx, cy, rx, ry);
      return;
    }
    for (let ink = 0; ink < 2; ink++) {
      if ((opt.mode === "first" && ink === 1) || (opt.mode === "second" && ink === 0)) continue;
      pctx.clearRect(0, 0, plate.width, plate.height);
      print(ink, cols[ink], cx, cy, rx, ry);
      ctx.drawImage(plate, 0, 0);
    }
  };
  raf = requestAnimationFrame(draw);

  return {
    set(next) {
      Object.assign(opt, next);
      dirty = true;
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
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      removeEventListener("pointermove", onMove);
    },
  };
}
