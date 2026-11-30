"use client";

import { useEffect, useRef } from "react";

// Prism palette, top → bottom: soft colour spots drifting inside the blob.
const BASE = "#4fa9f6";
const SPOTS = ["#4fa9f6", "#f4c542", "#f08a4b", "#ec4fb0", "#a24df0", "#4d7af2"];

const POINTS = 10;
const SPEED = 0.6;
const MORPH = 0.25;

const radius = (a: number, t: number) =>
  1 + MORPH * (Math.sin(a * 2 + t * 0.9) * 0.55 + Math.sin(a * 3 - t * 0.7 + 1.3) * 0.35 + Math.sin(a * 5 + t * 1.3 + 2.1) * 0.15);

/**
 * A liquid gradient blob that slowly morphs behind the content, fixed to the
 * viewport. Canvas 2D, no dependencies. On phones (`mobile`) it renders at
 * device pixel ratio 1 and 30 fps, and sits at the bottom right so it doesn't
 * cover the photo and name.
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
    const resize = () => {
      // Phones: full DPR isn't noticeable on a soft blob and costs memory.
      dpr = mobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    };
    resize();
    window.addEventListener("resize", resize);

    // The blob leans a little towards the pointer.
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

    let t = 0;
    let px = 0;
    let py = 0;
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
      // Phones: smaller and tucked into the bottom-right corner, away from the title.
      const rx = mobile ? w * 0.5 : Math.min(w * 0.32, h * 0.42);
      const ry = mobile ? h * 0.26 : h * 0.62;
      const cx = (mobile ? w * 0.86 : w * 0.8) + px * 18;
      const cy = (mobile ? h * 0.92 : h * 0.56) + py * 18;

      ctx.save();
      blobPath(cx, cy, rx, ry, t);
      ctx.clip();
      ctx.fillStyle = BASE;
      ctx.fillRect(cx - rx * 2, cy - ry * 2, rx * 4, ry * 4);
      SPOTS.forEach((col, i) => {
        const k = i / (SPOTS.length - 1);
        const sx = cx + Math.sin(t * 0.5 + i * 1.7) * rx * 0.45;
        const sy = cy - ry * 0.95 + k * ry * 1.9 + Math.cos(t * 0.4 + i * 2.3) * ry * 0.12;
        const r = Math.max(rx, ry) * 0.75;
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
        g.addColorStop(0, col);
        g.addColorStop(0.45, `${col}cc`);
        g.addColorStop(1, `${col}00`);
        ctx.fillStyle = g;
        ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
      });
      ctx.restore();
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
