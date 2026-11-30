"use client";

import { useEffect, useRef } from "react";

// Prism palette, top → bottom: soft colour spots drifting inside the blob.
const BASE = "#4fa9f6";
const SPOTS = ["#4fa9f6", "#f4c542", "#f08a4b", "#ec4fb0", "#a24df0", "#4d7af2"];

// Speed of the morphing (satellites, colour drift).
const SPEED = 1.3;

// The blob is a metaball field: each ball adds r²/d² and the surface is where
// the sum crosses 1, so balls that come close melt together and pull apart
// with a stretching neck. The field is evaluated on a coarse grid (one cell
// per FIELD_SCALE CSS pixels), only inside the blob's bounding box, and
// upscaled as a mask over the colour gradients.
const FIELD_SCALE = { mobile: 3, desktop: 4 };
// Core radius as a fraction of the area the blob roams in.
const CORE = { mobile: 0.22, desktop: 0.2 };
// How quickly the blob drifts towards each new random point (per second).
const WANDER_EASE = 0.28;
// How often a droplet breaks away, in seconds (random within the range).
const SPLIT_EVERY: [number, number] = [5, 9];
// Droplet life, in seconds: stretching out, floating free, coming back.
const SPLIT_OUT = 2.2;
const SPLIT_FREE = 2.8;
const SPLIT_BACK = 2.4;
// Reach in core radii; 3+ always snaps the neck (checked for every satellite phase).
const SPLIT_REACH: [number, number] = [3.0, 3.4];

type Droplet = { angle: number; age: number; size: number; reach: number };
type Ball = { x: number; y: number; r2: number; r: number };

const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * A liquid gradient blob behind the content, fixed to the viewport. Canvas 2D,
 * no dependencies. It wanders slowly to random points, keeps morphing, and
 * every few seconds a droplet stretches away, floats free and melts back in.
 *
 * Desktop: it roams only over the content column on the right (`.right-scroll`),
 * leaving the profile panel clear. Phones (`mobile`): it roams the whole
 * screen, at device pixel ratio 1 and ~30 fps.
 */
export function GradientBlobBackground({ mobile = false }: { mobile?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const field = document.createElement("canvas");
    const fctx = field.getContext("2d");
    if (!canvas || !ctx || !fctx) return;

    const scale = mobile ? FIELD_SCALE.mobile : FIELD_SCALE.desktop;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let fw = 0;
    let fh = 0;
    let fimg: ImageData | null = null;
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
      // Phones: full DPR isn't noticeable on a soft blob and costs memory.
      dpr = mobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      fw = Math.ceil(w / scale);
      fh = Math.ceil(h / scale);
      field.width = fw;
      field.height = fh;
      fimg = fctx.createImageData(fw, fh);
      // White mask pixels; only the alpha channel changes per frame.
      for (let i = 0; i < fimg.data.length; i += 4) {
        fimg.data[i] = 255;
        fimg.data[i + 1] = 255;
        fimg.data[i + 2] = 255;
      }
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
      wanderTimer = rand(7, 12);
    };
    pickTarget();

    const droplets: Droplet[] = [];
    let splitTimer = rand(2, 4);
    const balls: Ball[] = [];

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

    const step = (t: number, dt: number) => {
      if (!fimg) return;
      const R = coreRadius();

      // Wander: ease towards a random point, pick a new one now and then.
      wanderTimer -= dt;
      const dx = target.x - pos.x;
      const dy = target.y - pos.y;
      if (wanderTimer <= 0 || dx * dx + dy * dy < (R * 0.3) ** 2) pickTarget();
      const k = 1 - Math.exp(-dt * WANDER_EASE);
      pos.x += dx * k;
      pos.y += dy * k;

      // Droplets: spawn every few seconds, at most two at a time, aimed roughly
      // at the middle of the roaming area so they stay visible.
      splitTimer -= dt;
      if (splitTimer <= 0 && droplets.length < 2) {
        const towardCentre = Math.atan2(h / 2 - pos.y, area.left + area.width / 2 - pos.x);
        droplets.push({
          angle: towardCentre + rand(-1, 1),
          age: 0,
          size: rand(0.42, 0.55),
          reach: rand(SPLIT_REACH[0], SPLIT_REACH[1]),
        });
        splitTimer = rand(SPLIT_EVERY[0], SPLIT_EVERY[1]);
      }

      balls.length = 0;
      const add = (x: number, y: number, r: number) => balls.push({ x, y, r, r2: r * r });
      // Core: one main ball plus three satellites circling close, so the body keeps morphing.
      add(pos.x, pos.y, R);
      for (let i = 0; i < 3; i++) {
        const a = t * (0.55 + i * 0.18) + i * 2.1;
        const d = R * (0.42 + 0.12 * Math.sin(t * 0.8 + i));
        add(pos.x + Math.cos(a) * d, pos.y + Math.sin(a) * d, R * (0.62 + 0.08 * Math.sin(t * 1.1 + i * 1.7)));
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
        add(pos.x + Math.cos(a) * d, pos.y + Math.sin(a) * d, R * dr.size);
      }

      // Metaball field → alpha mask. Only the cells inside the balls' bounding
      // box (plus a margin where the field can still reach 1) are evaluated.
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      for (const b of balls) {
        const m = b.r * 2.2;
        x0 = Math.min(x0, b.x - m);
        y0 = Math.min(y0, b.y - m);
        x1 = Math.max(x1, b.x + m);
        y1 = Math.max(y1, b.y + m);
      }
      const gx0 = Math.max(0, Math.floor(x0 / scale));
      const gy0 = Math.max(0, Math.floor(y0 / scale));
      const gx1 = Math.min(fw, Math.ceil(x1 / scale));
      const gy1 = Math.min(fh, Math.ceil(y1 / scale));

      const data = fimg.data;
      for (let i = 3; i < data.length; i += 4) data[i] = 0;
      const n = balls.length;
      for (let gy = gy0; gy < gy1; gy++) {
        const y = (gy + 0.5) * scale;
        let o = (gy * fw + gx0) * 4 + 3;
        for (let gx = gx0; gx < gx1; gx++, o += 4) {
          const x = (gx + 0.5) * scale;
          let f = 0;
          for (let b = 0; b < n; b++) {
            const ball = balls[b];
            const ddx = x - ball.x;
            const ddy = y - ball.y;
            f += ball.r2 / (ddx * ddx + ddy * ddy + 1);
          }
          // Narrow band so the edge stays crisp after upscaling, with just enough softness to antialias.
          data[o] = f <= 0.96 ? 0 : f >= 1.04 ? 255 : ((f - 0.96) / 0.08) * 255;
        }
      }
      fctx.putImageData(fimg, 0, 0);

      // Colours follow the blob; the mask cuts them to its shape.
      paintColours(pos.x, pos.y, R * 2.2, t);
      ctx.globalCompositeOperation = "destination-in";
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(field, 0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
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
      const dt = Math.min((now - last) / 1000, 0.05);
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
    };
  }, [mobile]);

  return (
    <div className={`gradient-blob-background${mobile ? " is-mobile" : ""}`} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
