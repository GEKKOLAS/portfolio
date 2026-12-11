"use client";

import { useEffect, useRef } from "react";
import { SDF_SIZE, SHAPES, shapeField } from "./blob-shapes";

// Prism palette, top → bottom: soft colour spots drifting inside the blob.
const BASE = "#4fa9f6";
const SPOTS = ["#4fa9f6", "#f4c542", "#f08a4b", "#ec4fb0", "#a24df0", "#4d7af2"];

// Speed of the morphing and colour drift.
const SPEED = 1.8;
// How much each shape's outline ripples, same formula and amount as the
// original blob: the radius in direction a is r × radius(a, t).
const MORPH = 0.4;
const radius = (a: number, t: number) =>
  1 + MORPH * (Math.sin(a * 2 + t * 0.9) * 0.55 + Math.sin(a * 3 - t * 0.7 + 1.3) * 0.35 + Math.sin(a * 5 + t * 1.3 + 2.1) * 0.15);
// Largest value radius() can reach, for sizing the sampled area.
const MAX_RADIUS = 1 + MORPH * 1.05;
// The ripple is looked up per sample from a small per-frame table.
const LUT_SIZE = 256;

// The blob is a metaball field: each ball adds r²/d² and the surface is where
// the sum crosses 1, so balls that come close melt together and pull apart
// with a stretching neck. The field is sampled on a coarse grid (one sample
// every GRID CSS pixels) and its outline is traced with marching squares,
// interpolated along each cell edge, then drawn as a smooth vector path at
// full device resolution, so the edge stays crisp.
const GRID = { mobile: 4, desktop: 6 };
const THRESHOLD = 1;
// Core radius as a fraction of the area the blob roams in.
const CORE = { mobile: 0.27, desktop: 0.25 };
// How quickly the blob drifts towards each new random point (per second).
const WANDER_EASE = 0.56;
// How often a droplet breaks away, in seconds (random within the range).
const SPLIT_EVERY: [number, number] = [3, 6];
// Droplet life, in seconds: stretching out, floating free, coming back.
const SPLIT_OUT = 1.5;
const SPLIT_FREE = 2;
const SPLIT_BACK = 1.6;
// Reach in core radii; 3+ always snaps the neck, even with both outlines rippling
// (checked numerically over random phases and directions).
const SPLIT_REACH: [number, number] = [3.0, 3.4];

// Now and then the blob melts into a silhouette (globe, </>, gear, chart,
// lightbulb), holds it, then melts back. Desktop: also when the cursor comes
// near it, holding while the cursor stays close.
const SHAPE_EVERY: [number, number] = [15, 25];
const SHAPE_FIRST: [number, number] = [10, 14];
const SHAPE_IN = 1.3;
const SHAPE_HOLD = 3;
const SHAPE_OUT = 1.3;
// Pause after melting back before the cursor can trigger the next shape.
const SHAPE_COOLDOWN = 1.5;
// Half the side of the square a shape is drawn in, in core radii.
const SHAPE_HALF = 1.25;
// Cursor counts as "on the blob" within this many core radii of its centre.
const HOVER_REACH = 1.3;

type Droplet = { angle: number; age: number; size: number; reach: number; phase: number };
// lut holds (r × radius(angle, t))² for LUT_SIZE angles around the ball.
type Ball = { x: number; y: number; r: number; lut: Float32Array };

// Fast atan2 (max error ~2e-4 rad, far below the 2π/LUT_SIZE table step),
// several times cheaper than Math.atan2 in
// the per-sample loop.
const atan2 = (y: number, x: number) => {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  const a = Math.min(ax, ay) / (Math.max(ax, ay) + 1e-9);
  const s = a * a;
  let r = ((-0.0464964749 * s + 0.15931422) * s - 0.327622764) * s * a + a;
  if (ay > ax) r = 1.57079637 - r;
  if (x < 0) r = 3.14159274 - r;
  return y < 0 ? -r : r;
};

const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const rand = (a: number, b: number) => a + Math.random() * (b - a);

// Marching squares: for each corner-inside bitmask (tl=8, tr=4, br=2, bl=1),
// the cell edges each outline segment joins (0 top, 1 right, 2 bottom, 3 left).
// The two saddle cases (5, 10) are resolved from the field at the cell centre.
const SEGMENTS: number[][] = [
  [], [3, 2], [2, 1], [3, 1], [0, 1], [], [0, 2], [3, 0],
  [3, 0], [0, 2], [], [0, 1], [3, 1], [2, 1], [3, 2], [],
];

/**
 * A liquid gradient blob behind the content, fixed to the viewport. Canvas 2D,
 * no dependencies. It wanders slowly to random points, keeps morphing, and
 * every few seconds a droplet stretches away, floats free and melts back in.
 * Every 15–25 s it melts into a silhouette (globe, </>, gear, chart, lightbulb)
 * for a few seconds; on desktop, also when the cursor comes near it.
 *
 * Desktop: it roams only over the content column on the right (`.right-scroll`),
 * leaving the profile panel clear. Phones (`mobile`): it roams the whole
 * screen at ~30 fps.
 */
export function GradientBlobBackground({ mobile = false }: { mobile?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const grid = mobile ? GRID.mobile : GRID.desktop;
    let w = 0;
    let h = 0;
    let dpr = 1;
    // Area the blob roams in, in CSS pixels.
    const area = { left: 0, width: 0 };

    const measureArea = () => {
      if (mobile) {
        area.left = 0;
        area.width = w;
        return;
      }
      const panel = document.querySelector<HTMLElement>(".right-scroll");
      const rect = panel?.getBoundingClientRect();
      area.left = rect && rect.width > 0 ? rect.left : w * 0.35;
      area.width = rect && rect.width > 0 ? rect.width : w * 0.65;
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, mobile ? 2 : 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      measureArea();
    };
    resize();
    window.addEventListener("resize", resize);

    const coreRadius = () => Math.min(area.width, h) * (mobile ? CORE.mobile : CORE.desktop);

    const pos = { x: area.left + area.width * 0.6, y: h * 0.6 };
    const target = { x: pos.x, y: pos.y };
    let wanderTimer = 0;
    const pickTarget = () => {
      measureArea();
      if (mobile) {
        target.x = rand(0.15, 0.85) * w;
      } else {
        // Keep the whole body inside the content column on the left; it may
        // bleed off the right edge of the screen, where nothing is covered.
        const R = coreRadius();
        const min = area.left + R * 1.45;
        const max = area.left + area.width - R * 0.3;
        target.x = max > min ? rand(min, max) : area.left + area.width / 2;
      }
      target.y = rand(0.12, 0.88) * h;
      wanderTimer = rand(4, 7);
    };
    pickTarget();

    const droplets: Droplet[] = [];
    let splitTimer = rand(2, 4);
    const balls: Ball[] = [];
    const luts: Float32Array[] = [];

    // Reused buffers for the field and the contour tracing.
    let values = new Float32Array(0);
    let edgeX = new Float32Array(0);
    let edgeY = new Float32Array(0);
    let linkA = new Int32Array(0);
    let linkB = new Int32Array(0);
    let seen = new Uint8Array(0);
    const used: number[] = [];

    const lutScale = LUT_SIZE / (Math.PI * 2);
    const fieldAt = (x: number, y: number) => {
      let f = 0;
      for (let b = 0; b < balls.length; b++) {
        const ball = balls[b];
        const dx = x - ball.x;
        const dy = y - ball.y;
        // Direction from the ball → its rippled radius², linearly interpolated
        // between table entries so the outline has no steps.
        const fi = (atan2(dy, dx) + Math.PI) * lutScale;
        let i0 = fi | 0;
        if (i0 >= LUT_SIZE) i0 -= LUT_SIZE;
        const i1 = i0 + 1 === LUT_SIZE ? 0 : i0 + 1;
        const lut = ball.lut;
        f += (lut[i0] + (lut[i1] - lut[i0]) * (fi - (fi | 0))) / (dx * dx + dy * dy + 1e-3);
      }
      return f;
    };

    // Shape state: m is how far the outline has melted into the shape (0–1).
    const fields = SHAPES.map(shapeField);
    const shape = {
      index: Math.floor(Math.random() * SHAPES.length),
      phase: "idle" as "idle" | "in" | "hold" | "out",
      time: 0,
      next: rand(SHAPE_FIRST[0], SHAPE_FIRST[1]),
      cooldown: 0,
      m: 0,
      // Placement for this frame: centre, half size, tilt.
      cx: 0,
      cy: 0,
      half: 1,
      cos: 1,
      sin: 0,
      // Distance scale of the shape's field, in CSS pixels.
      soft: 1,
    };

    // Signed distance (CSS px) from the current shape's outline, negative inside.
    const shapeDistance = (x: number, y: number) => {
      const dx = x - shape.cx;
      const dy = y - shape.cy;
      const lx = dx * shape.cos + dy * shape.sin;
      const ly = -dx * shape.sin + dy * shape.cos;
      const toTexel = SDF_SIZE / (shape.half * 2);
      const u = (lx + shape.half) * toTexel - 0.5;
      const v = (ly + shape.half) * toTexel - 0.5;
      const max = SDF_SIZE - 1;
      const cu = Math.min(max, Math.max(0, u));
      const cv = Math.min(max, Math.max(0, v));
      const i0 = Math.min(max - 1, cu | 0);
      const j0 = Math.min(max - 1, cv | 0);
      const fu = cu - i0;
      const fv = cv - j0;
      const sdf = fields[shape.index];
      const a = sdf[j0 * SDF_SIZE + i0];
      const b = sdf[j0 * SDF_SIZE + i0 + 1];
      const c = sdf[(j0 + 1) * SDF_SIZE + i0];
      const d = sdf[(j0 + 1) * SDF_SIZE + i0 + 1];
      let dist = a + (b - a) * fu + (c - a + (d - c - b + a) * fu) * fv;
      // Outside the box: add the distance to it.
      dist += Math.hypot(u - cu, v - cv);
      return dist / toTexel;
    };

    // The blob's field, blended towards the shape in log space (like
    // interpolating distance fields), so the outline morphs instead of fading.
    // The metaball field is capped so its huge core doesn't keep holes in the
    // shape (the gear's centre, the globe's gaps) filled until the very end.
    const sampleAt = (x: number, y: number) => {
      const m = shape.m;
      if (m <= 0) return fieldAt(x, y);
      const s = Math.exp(-shapeDistance(x, y) / shape.soft);
      if (m >= 1) return s;
      return Math.pow(Math.min(fieldAt(x, y), 6) + 1e-6, 1 - m) * Math.pow(s, m);
    };

    // Colour spots drifting through the blob, centred on (cx, cy).
    const paintColours = (cx: number, cy: number, size: number, t: number) => {
      ctx.fillStyle = BASE;
      ctx.fillRect(cx - size * 2, cy - size * 2, size * 4, size * 4);
      SPOTS.forEach((col, i) => {
        const k = i / (SPOTS.length - 1);
        const sx = cx + Math.sin(t * 0.5 + i * 1.7) * size * 0.45;
        const sy = cy - size * 0.95 + k * size * 1.9 + Math.cos(t * 0.4 + i * 2.3) * size * 0.12;
        const r = size * 0.75;
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
        g.addColorStop(0, col);
        g.addColorStop(0.45, `${col}ee`);
        g.addColorStop(1, `${col}00`);
        ctx.fillStyle = g;
        ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
      });
    };

    // Trace the THRESHOLD outline of the field and add it to the current path
    // as smooth closed curves. Returns false if nothing is inside.
    const traceOutline = () => {
      // Grid covering every ball plus a margin where the field is < 1 by
      // construction: with n balls, each contributes < 1/n once the distance
      // exceeds MAX_RADIUS·r·√n, so the outline always closes inside the grid,
      // even where it runs off screen.
      const margin = MAX_RADIUS * Math.sqrt(balls.length) * 1.05;
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      for (const b of balls) {
        const m = b.r * margin;
        x0 = Math.min(x0, b.x - m);
        y0 = Math.min(y0, b.y - m);
        x1 = Math.max(x1, b.x + m);
        y1 = Math.max(y1, b.y + m);
      }
      if (shape.m > 0) {
        // Covers the rotated box with room for the field to drop below 1.
        const m = shape.half * 1.5;
        x0 = Math.min(x0, shape.cx - m);
        y0 = Math.min(y0, shape.cy - m);
        x1 = Math.max(x1, shape.cx + m);
        y1 = Math.max(y1, shape.cy + m);
      }
      const gx0 = Math.floor(x0 / grid);
      const gy0 = Math.floor(y0 / grid);
      const nx = Math.ceil(x1 / grid) - gx0 + 1;
      const ny = Math.ceil(y1 / grid) - gy0 + 1;

      const nv = nx * ny;
      if (values.length < nv) values = new Float32Array(nv * 1.5);
      for (let j = 0; j < ny; j++) {
        const y = (gy0 + j) * grid;
        for (let i = 0; i < nx; i++) {
          const border = i === 0 || j === 0 || i === nx - 1 || j === ny - 1;
          values[j * nx + i] = border ? 0 : sampleAt((gx0 + i) * grid, y);
        }
      }

      // Edge ids: horizontal edges first (between (i,j) and (i+1,j)), then vertical.
      const hCount = (nx - 1) * ny;
      const ne = hCount + nx * (ny - 1);
      if (edgeX.length < ne) {
        const size = Math.ceil(ne * 1.5);
        edgeX = new Float32Array(size);
        edgeY = new Float32Array(size);
        linkA = new Int32Array(size).fill(-1);
        linkB = new Int32Array(size).fill(-1);
        seen = new Uint8Array(size);
      }
      used.length = 0;

      // Point where the outline crosses an edge, interpolated from the corner values.
      const point = (e: number) => {
        let ax: number, ay: number, bx: number, by: number;
        if (e < hCount) {
          const j = Math.floor(e / (nx - 1));
          const i = e - j * (nx - 1);
          ax = i; ay = j; bx = i + 1; by = j;
        } else {
          const k = e - hCount;
          const j = Math.floor(k / nx);
          const i = k - j * nx;
          ax = i; ay = j; bx = i; by = j + 1;
        }
        const va = values[ay * nx + ax];
        const vb = values[by * nx + bx];
        const s = Math.min(1, Math.max(0, (THRESHOLD - va) / (vb - va || 1e-6)));
        edgeX[e] = (gx0 + ax + (bx - ax) * s) * grid;
        edgeY[e] = (gy0 + ay + (by - ay) * s) * grid;
      };
      const half = (e: number, other: number) => {
        if (linkA[e] === -1 && linkB[e] === -1) {
          point(e);
          used.push(e);
        }
        if (linkA[e] === -1) linkA[e] = other;
        else linkB[e] = other;
      };
      const link = (a: number, b: number) => {
        half(a, b);
        half(b, a);
      };

      for (let j = 0; j < ny - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
          const tl = values[j * nx + i] >= THRESHOLD ? 8 : 0;
          const tr = values[j * nx + i + 1] >= THRESHOLD ? 4 : 0;
          const br = values[(j + 1) * nx + i + 1] >= THRESHOLD ? 2 : 0;
          const bl = values[(j + 1) * nx + i] >= THRESHOLD ? 1 : 0;
          const c = tl | tr | br | bl;
          if (c === 0 || c === 15) continue;
          const edges = [
            j * (nx - 1) + i, // top
            hCount + j * nx + i + 1, // right
            (j + 1) * (nx - 1) + i, // bottom
            hCount + j * nx + i, // left
          ];
          if (c === 5 || c === 10) {
            const centreIn = sampleAt((gx0 + i + 0.5) * grid, (gy0 + j + 0.5) * grid) >= THRESHOLD;
            // 5 = tr+bl, 10 = tl+br. Joined through the centre → cut off the other two corners.
            const pairs =
              (c === 5) === centreIn
                ? [[3, 0], [2, 1]] // cut off tl and br
                : [[0, 1], [3, 2]]; // cut off tr and bl
            for (const [a, b] of pairs) link(edges[a], edges[b]);
          } else {
            const [a, b] = SEGMENTS[c];
            link(edges[a], edges[b]);
          }
        }
      }

      // Walk the links into closed loops and draw each as a smooth curve
      // through the midpoints of consecutive points.
      let any = false;
      const loop: number[] = [];
      for (const start of used) {
        if (seen[start]) continue;
        loop.length = 0;
        let prev = -1;
        let cur = start;
        while (cur !== -1 && !seen[cur]) {
          seen[cur] = 1;
          loop.push(cur);
          const next = linkA[cur] !== prev ? linkA[cur] : linkB[cur];
          prev = cur;
          cur = next;
        }
        if (loop.length < 3) continue;
        any = true;
        const n = loop.length;
        const mid = (a: number, b: number) => [(edgeX[a] + edgeX[b]) / 2, (edgeY[a] + edgeY[b]) / 2];
        const [sx, sy] = mid(loop[n - 1], loop[0]);
        ctx.moveTo(sx, sy);
        for (let k = 0; k < n; k++) {
          const p = loop[k];
          const [mx, my] = mid(p, loop[(k + 1) % n]);
          ctx.quadraticCurveTo(edgeX[p], edgeY[p], mx, my);
        }
        ctx.closePath();
      }

      for (const e of used) {
        linkA[e] = -1;
        linkB[e] = -1;
        seen[e] = 0;
      }
      return any;
    };

    // Desktop: last cursor position, in CSS pixels (null when it left the page).
    let pointer: { x: number; y: number } | null = null;
    const onPointerMove = (e: PointerEvent) => {
      pointer = e.pointerType === "mouse" ? { x: e.clientX, y: e.clientY } : null;
    };
    const onPointerOut = (e: PointerEvent) => {
      if (!e.relatedTarget) pointer = null;
    };
    if (!mobile) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.addEventListener("pointerout", onPointerOut);
    }

    // Park the blob where the whole shape fits on screen (desktop: inside the column).
    const parkForShape = (R: number) => {
      const half = R * SHAPE_HALF * 1.05;
      const clamp = (v: number, lo: number, hi: number) => (hi > lo ? Math.min(hi, Math.max(lo, v)) : (lo + hi) / 2);
      target.x = clamp(pos.x, area.left + Math.max(half, mobile ? half : R * 1.45), area.left + area.width - half);
      target.y = clamp(pos.y, half, h - half);
    };

    const updateShape = (t: number, dt: number, R: number) => {
      const near = !!pointer && Math.hypot(pointer.x - pos.x, pointer.y - pos.y) < R * HOVER_REACH;
      const start = () => {
        shape.index = (shape.index + 1) % SHAPES.length;
        shape.phase = "in";
        shape.time = 0;
        measureArea();
        parkForShape(R);
      };
      shape.time += dt;
      switch (shape.phase) {
        case "idle":
          shape.next -= dt;
          shape.cooldown -= dt;
          if (shape.next <= 0 || (near && shape.cooldown <= 0)) start();
          break;
        case "in":
          if (shape.time >= SHAPE_IN) {
            shape.phase = "hold";
            shape.time = 0;
          }
          break;
        case "hold":
          // Stays while the cursor is on it.
          if (shape.time >= SHAPE_HOLD && !near) {
            shape.phase = "out";
            shape.time = 0;
          }
          break;
        case "out":
          if (near) {
            // Cursor came back: reverse from where it is.
            const m = shape.m;
            shape.phase = "in";
            shape.time = SHAPE_IN * (m < 0.5 ? Math.sqrt(m / 2) : 1 - Math.sqrt(2 * (1 - m)) / 2);
          } else if (shape.time >= SHAPE_OUT) {
            shape.phase = "idle";
            shape.next = rand(SHAPE_EVERY[0], SHAPE_EVERY[1]);
            shape.cooldown = SHAPE_COOLDOWN;
          }
          break;
      }
      shape.m =
        shape.phase === "idle"
          ? 0
          : shape.phase === "in"
            ? ease(Math.min(1, shape.time / SHAPE_IN))
            : shape.phase === "hold"
              ? 1
              : 1 - ease(Math.min(1, shape.time / SHAPE_OUT));
      // Placement: follows the body, breathing and tilting slightly.
      const tilt = 0.07 * Math.sin(t * 0.35);
      shape.cx = pos.x;
      shape.cy = pos.y;
      shape.half = R * SHAPE_HALF * (1 + 0.025 * Math.sin(t * 0.8));
      shape.cos = Math.cos(tilt);
      shape.sin = Math.sin(tilt);
      shape.soft = R * 0.12;
    };

    const step = (t: number, dt: number) => {
      const R = coreRadius();
      updateShape(t, dt, R);
      const shaping = shape.phase !== "idle";

      // Wander: ease towards a random point, pick a new one now and then.
      // While showing a shape it stays parked so the shape is readable.
      wanderTimer -= dt;
      const dx = target.x - pos.x;
      const dy = target.y - pos.y;
      if (!shaping && (wanderTimer <= 0 || dx * dx + dy * dy < (R * 0.3) ** 2)) pickTarget();
      // Settles quickly when parking for a shape, so it reads while still.
      const k = 1 - Math.exp(-dt * (shaping ? 2.5 : WANDER_EASE));
      pos.x += dx * k;
      pos.y += dy * k;

      // Droplets: spawn every few seconds, at most two at a time, aimed roughly
      // at the middle of the roaming area so they stay visible.
      splitTimer -= dt;
      if (splitTimer <= 0 && droplets.length < 2 && !shaping) {
        const towardCentre = Math.atan2(h / 2 - pos.y, area.left + area.width / 2 - pos.x);
        let angle = towardCentre + rand(-1, 1);
        const size = rand(0.42, 0.55);
        const reach = rand(SPLIT_REACH[0], SPLIT_REACH[1]);
        // Desktop: if the droplet would cross into the profile panel at its
        // farthest point (reach grows by up to 12% while floating and the
        // direction sways ±0.25 rad), send it the mirrored way, to the right.
        const leftmost = (a: number) =>
          pos.x + Math.min(Math.cos(a - 0.25), Math.cos(a), Math.cos(a + 0.25)) * R * reach * 1.12 - R * size * MAX_RADIUS;
        if (!mobile && leftmost(angle) < area.left) angle = Math.PI - angle;
        droplets.push({
          angle,
          age: 0,
          size,
          reach,
          // Own ripple timing, so the droplet doesn't mirror the body.
          phase: rand(5, 40),
        });
        splitTimer = rand(SPLIT_EVERY[0], SPLIT_EVERY[1]);
      }

      balls.length = 0;
      let lutCount = 0;
      const add = (x: number, y: number, r: number, phase: number) => {
        // Reuse lookup tables between frames.
        const lut = (luts[lutCount++] ??= new Float32Array(LUT_SIZE));
        for (let i = 0; i < LUT_SIZE; i++) {
          const k = radius((i / LUT_SIZE) * Math.PI * 2 - Math.PI, t + phase);
          lut[i] = (r * k) ** 2;
        }
        balls.push({ x, y, r, lut });
      };
      // Body: one rippling shape, like the original blob.
      add(pos.x, pos.y, R, 0);

      const life = SPLIT_OUT + SPLIT_FREE + SPLIT_BACK;
      for (let i = droplets.length - 1; i >= 0; i--) {
        const dr = droplets[i];
        dr.age += dt;
        if (dr.age >= life) {
          droplets.splice(i, 1);
          continue;
        }
        // Distance from the core: 0 → reach (stretch and break off), drift, → 0 (melt back).
        let out: number;
        if (dr.age < SPLIT_OUT) out = ease(dr.age / SPLIT_OUT);
        else if (dr.age < SPLIT_OUT + SPLIT_FREE) out = 1 + 0.12 * Math.sin(((dr.age - SPLIT_OUT) / SPLIT_FREE) * Math.PI);
        else out = 1 - ease((dr.age - SPLIT_OUT - SPLIT_FREE) / SPLIT_BACK);
        const a = dr.angle + 0.25 * Math.sin(dr.age * 1.1);
        const d = R * dr.reach * out;
        add(pos.x + Math.cos(a) * d, pos.y + Math.sin(a) * d, R * dr.size, dr.phase);
      }

      ctx.save();
      ctx.beginPath();
      if (traceOutline()) {
        // Even-odd so separate droplets and any hole are filled correctly.
        ctx.clip("evenodd");
        paintColours(pos.x, pos.y, R * 2.2, t);
      }
      ctx.restore();
    };

    let t = 0;
    let last = performance.now();
    let frame = 0;
    // 30 fps on phones to save battery; full frame rate on desktop.
    const minFrameMs = mobile ? 1000 / 30 : 0;

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      // A little slack so 60 Hz screens land on every second frame (~30 fps).
      if (now - last < minFrameMs - 4) return;
      // Cap a step at 0.1 s: avoids a jump after a long pause (e.g. a background
      // tab) without slowing the animation on devices running at ~10 fps.
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      t += dt * SPEED;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      step(t, dt);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerout", onPointerOut);
    };
  }, [mobile]);

  return (
    <div className={`gradient-blob-background${mobile ? " is-mobile" : ""}`} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
