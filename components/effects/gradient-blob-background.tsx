"use client";

import { useEffect, useRef } from "react";

// Prism palette, top → bottom: soft colour spots drifting inside the blob.
const BASE = "#4fa9f6";
const SPOTS = ["#4fa9f6", "#f4c542", "#f08a4b", "#ec4fb0", "#a24df0", "#4d7af2"];

const POINTS = 10;
const SPEED = 1.3;
const MORPH = 0.4;

const radius = (a: number, t: number) =>
  1 + MORPH * (Math.sin(a * 2 + t * 0.9) * 0.55 + Math.sin(a * 3 - t * 0.7 + 1.3) * 0.35 + Math.sin(a * 5 + t * 1.3 + 2.1) * 0.15);

// ── Phone mode: a wandering metaball blob ──────────────────────────────────
// The blob is a metaball field: each ball adds r²/d² and the surface is where
// the sum crosses 1, so balls that come close melt together and pull apart
// with a stretching neck. It is evaluated on a grid at 1/FIELD_SCALE
// resolution and upscaled as a soft mask over the colour gradients.
const FIELD_SCALE = 3;
// How quickly the blob drifts towards each new random point (per second).
const WANDER_EASE = 0.28;
// How often a droplet breaks away, in seconds (random within the range).
const SPLIT_EVERY: [number, number] = [5, 9];
// Droplet life, in seconds: stretching out, floating free, coming back.
const SPLIT_OUT = 2.2;
const SPLIT_FREE = 2.8;
const SPLIT_BACK = 2.4;

type Droplet = { angle: number; age: number; size: number; reach: number };

const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * A liquid gradient blob behind the content, fixed to the viewport. Canvas 2D,
 * no dependencies.
 *
 * Desktop: it morphs on the right side and leans towards the pointer.
 * Phones (`mobile`): it wanders slowly across the whole screen to random
 * points, and every few seconds a droplet stretches away from it, floats free
 * and melts back in. It renders at device pixel ratio 1 and ~30 fps there.
 */
export function GradientBlobBackground({ mobile = false }: { mobile?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;

    // Low-resolution metaball mask (phones only).
    const field = document.createElement("canvas");
    const fctx = field.getContext("2d");
    let fw = 0;
    let fh = 0;
    let fimg: ImageData | null = null;

    const resize = () => {
      // Phones: full DPR isn't noticeable on a soft blob and costs memory.
      dpr = mobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      if (mobile && fctx) {
        fw = Math.ceil(w / FIELD_SCALE);
        fh = Math.ceil(h / FIELD_SCALE);
        field.width = fw;
        field.height = fh;
        fimg = fctx.createImageData(fw, fh);
      }
    };
    resize();
    window.addEventListener("resize", resize);

    // The blob leans a little towards the pointer (desktop).
    let mx = 0;
    let my = 0;
    const onPointer = (e: PointerEvent) => {
      mx = e.clientX / w - 0.5;
      my = e.clientY / h - 0.5;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    const blobPath = (cx: number, cy: number, rx: number, ry: number, t: number) => {
      const p: [number, number][] = [];
      for (let i = 0; i < POINTS; i++) {
        const a = (i / POINTS) * Math.PI * 2;
        const r = radius(a, t);
        p.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]);
      }
      const mid = (a: [number, number], b: [number, number]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      ctx.beginPath();
      const s = mid(p[POINTS - 1], p[0]);
      ctx.moveTo(s[0], s[1]);
      for (let i = 0; i < POINTS; i++) {
        const n = p[(i + 1) % POINTS];
        const m = mid(p[i], n);
        ctx.quadraticCurveTo(p[i][0], p[i][1], m[0], m[1]);
      }
      ctx.closePath();
    };

    // Colour spots drifting through the blob, centred on (cx, cy).
    const paintColours = (cx: number, cy: number, rx: number, ry: number, t: number) => {
      ctx.fillStyle = BASE;
      ctx.fillRect(cx - rx * 2, cy - ry * 2, rx * 4, ry * 4);
      SPOTS.forEach((col, i) => {
        const k = i / (SPOTS.length - 1);
        const sx = cx + Math.sin(t * 0.5 + i * 1.7) * rx * 0.45;
        const sy = cy - ry * 0.95 + k * ry * 1.9 + Math.cos(t * 0.4 + i * 2.3) * ry * 0.12;
        const r = Math.max(rx, ry) * 0.75;
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
        g.addColorStop(0, col);
        g.addColorStop(0.45, `${col}ee`);
        g.addColorStop(1, `${col}00`);
        ctx.fillStyle = g;
        ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
      });
    };

    let t = 0;
    let px = 0;
    let py = 0;

    const drawDesktop = () => {
      const rx = Math.min(w * 0.32, h * 0.42);
      const ry = h * 0.62;
      const cx = w * 0.8 + px * 18;
      const cy = h * 0.56 + py * 18;
      ctx.save();
      blobPath(cx, cy, rx, ry, t);
      ctx.clip();
      paintColours(cx, cy, rx, ry, t);
      ctx.restore();
    };

    // ── Phone state ──
    const pos = { x: w * 0.7, y: h * 0.75 };
    const target = { x: pos.x, y: pos.y };
    let wanderTimer = 0;
    const pickTarget = () => {
      target.x = rand(0.15, 0.85) * w;
      target.y = rand(0.12, 0.88) * h;
      wanderTimer = rand(7, 12);
    };
    pickTarget();
    const droplets: Droplet[] = [];
    let splitTimer = rand(2, 4);
    const balls: { x: number; y: number; r2: number }[] = [];

    const drawMobile = (dt: number) => {
      if (!fctx || !fimg) return;
      const R = Math.min(w, h) * 0.22;

      // Wander: ease towards a random point, pick a new one now and then.
      wanderTimer -= dt;
      const dx = target.x - pos.x;
      const dy = target.y - pos.y;
      if (wanderTimer <= 0 || dx * dx + dy * dy < (R * 0.3) ** 2) pickTarget();
      const k = 1 - Math.exp(-dt * WANDER_EASE);
      pos.x += dx * k;
      pos.y += dy * k;

      // Droplets: spawn every few seconds, at most two at a time.
      splitTimer -= dt;
      if (splitTimer <= 0 && droplets.length < 2) {
        // Aim roughly towards the middle of the screen so the droplet stays visible.
        const towardCentre = Math.atan2(h / 2 - pos.y, w / 2 - pos.x);
        // Far enough that the neck snaps and the droplet floats free before returning.
        droplets.push({ angle: towardCentre + rand(-1, 1), age: 0, size: rand(0.42, 0.55), reach: rand(3.0, 3.4) });
        splitTimer = rand(SPLIT_EVERY[0], SPLIT_EVERY[1]);
      }

      balls.length = 0;
      // Core: one main ball plus three satellites circling close, so the body
      // itself keeps morphing like the desktop blob.
      balls.push({ x: pos.x, y: pos.y, r2: R * R });
      for (let i = 0; i < 3; i++) {
        const a = t * (0.55 + i * 0.18) + i * 2.1;
        const d = R * (0.42 + 0.12 * Math.sin(t * 0.8 + i));
        const r = R * (0.62 + 0.08 * Math.sin(t * 1.1 + i * 1.7));
        balls.push({ x: pos.x + Math.cos(a) * d, y: pos.y + Math.sin(a) * d, r2: r * r });
      }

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
        const a = dr.angle + 0.25 * Math.sin(dr.age * 0.7);
        const d = R * dr.reach * out;
        const r = R * dr.size;
        balls.push({ x: pos.x + Math.cos(a) * d, y: pos.y + Math.sin(a) * d, r2: r * r });
      }

      // Metaball field → alpha mask, with a soft band around the threshold.
      const data = fimg.data;
      const n = balls.length;
      let o = 0;
      for (let gy = 0; gy < fh; gy++) {
        const y = (gy + 0.5) * FIELD_SCALE;
        for (let gx = 0; gx < fw; gx++) {
          const x = (gx + 0.5) * FIELD_SCALE;
          let f = 0;
          for (let b = 0; b < n; b++) {
            const ball = balls[b];
            const ddx = x - ball.x;
            const ddy = y - ball.y;
            f += ball.r2 / (ddx * ddx + ddy * ddy + 1);
          }
          data[o] = 255;
          data[o + 1] = 255;
          data[o + 2] = 255;
          // Narrow band so the edge stays crisp after upscaling, with just enough softness to antialias.
          data[o + 3] = f <= 0.96 ? 0 : f >= 1.04 ? 255 : ((f - 0.96) / 0.08) * 255;
          o += 4;
        }
      }
      fctx.putImageData(fimg, 0, 0);

      // Colours follow the blob; the mask cuts them to its shape.
      paintColours(pos.x, pos.y, R * 2.2, R * 2.2, t);
      ctx.globalCompositeOperation = "destination-in";
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(field, 0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
    };

    let last = performance.now();
    let frame = 0;
    // 30 fps on phones to save battery; full frame rate on desktop.
    const minFrameMs = mobile ? 1000 / 30 : 0;

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      // A little slack so 60 Hz screens land on every second frame (~30 fps).
      if (now - last < minFrameMs - 4) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt * SPEED;
      px += (mx - px) * 0.04;
      py += (my - py) * 0.04;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (mobile) drawMobile(dt);
      else drawDesktop();
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [mobile]);

  return (
    <div className={`gradient-blob-background${mobile ? " is-mobile" : ""}`} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
