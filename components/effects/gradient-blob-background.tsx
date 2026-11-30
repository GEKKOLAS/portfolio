"use client";

import { useEffect, useRef } from "react";

// Prism palette, top → bottom: soft colour spots drifting through the fabric.
const BASE = "#4fa9f6";
const SPOTS = ["#4fa9f6", "#f4c542", "#f08a4b", "#ec4fb0", "#a24df0", "#4d7af2"];

// Global animation speed. The wave terms below each run at their own rate.
const SPEED = 1.5;
// Points along the waving edge; enough that straight segments read as a curve.
const EDGE_STEPS = 48;
// Vertical folds in the fabric.
const FOLDS = 7;

type Layer = {
  /** Where the edge hangs, as a fraction of the canvas width. */
  edge: number;
  /** How far the edge swings, as a fraction of the canvas width. */
  swing: number;
  /** Phase offset so the two layers don't move in lockstep. */
  phase: number;
  alpha: number;
};

// A wider, fainter layer behind and a narrower, stronger one in front give the veil depth.
const LAYERS: Layer[] = [
  { edge: 0.5, swing: 0.07, phase: 2.4, alpha: 0.55 },
  { edge: 0.62, swing: 0.055, phase: 0, alpha: 1 },
];

/**
 * A translucent veil of colour hanging on the right side of the viewport,
 * fixed behind the content. Its edge ripples top to bottom like a curtain in a
 * breeze, vertical folds sway across it and the Prism colours drift through.
 * Canvas 2D, no dependencies. On phones (`mobile`) it renders at device pixel
 * ratio 1 and ~30 fps, and hangs closer to the edge so it clears the title.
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
      // Phones: full DPR isn't noticeable on a soft veil and costs memory.
      dpr = mobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    };
    resize();
    window.addEventListener("resize", resize);

    // The veil leans a little towards the pointer.
    let mx = 0;
    const onPointer = (e: PointerEvent) => {
      mx = e.clientX / w - 0.5;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    // x of the waving edge at height y. Three travelling waves of different
    // length and speed make the ripple look organic rather than periodic.
    const edgeX = (layer: Layer, y: number, t: number, lean: number) => {
      const v = y / h;
      const base = (mobile ? Math.max(layer.edge, 0.68) : layer.edge) * w;
      const swing = layer.swing * w * (mobile ? 0.7 : 1);
      const p = layer.phase;
      return (
        base +
        lean +
        swing *
          (Math.sin(v * 5.2 - t * 1.7 + p) * 0.55 +
            Math.sin(v * 11.3 + t * 2.3 + p * 1.7) * 0.28 +
            Math.sin(v * 2.1 - t * 0.9 + p * 0.6) * 0.45)
      );
    };

    const drawLayer = (layer: Layer, t: number, lean: number) => {
      // Edge path from top to bottom, then out along the right side of the screen.
      ctx.beginPath();
      ctx.moveTo(w + 4, -4);
      for (let i = 0; i <= EDGE_STEPS; i++) {
        const y = -4 + (i / EDGE_STEPS) * (h + 8);
        ctx.lineTo(edgeX(layer, y, t, lean), y);
      }
      ctx.lineTo(w + 4, h + 4);
      ctx.closePath();

      ctx.save();
      ctx.globalAlpha = layer.alpha;
      ctx.clip();

      const left = layer.edge * w - layer.swing * w * 1.3;
      const span = w - left;

      ctx.fillStyle = BASE;
      ctx.fillRect(left - 20, 0, span + 40, h);

      // Colour spots flowing down the fabric, each wrapping around smoothly.
      const r = Math.max(span, h * 0.45) * 0.8;
      SPOTS.forEach((col, i) => {
        const k = i / (SPOTS.length - 1);
        const sx = left + span * (0.5 + Math.sin(t * 0.8 + i * 1.7 + layer.phase) * 0.35);
        const sy = h * (k * 1.1 - 0.05) + Math.sin(t * 0.9 + i * 2.3 + layer.phase) * h * 0.12;
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
        g.addColorStop(0, col);
        g.addColorStop(0.45, `${col}cc`);
        g.addColorStop(1, `${col}00`);
        ctx.fillStyle = g;
        ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
      });

      // Vertical folds: alternating light and shadow bands that sway sideways.
      const folds = ctx.createLinearGradient(left, 0, w, 0);
      for (let i = 0; i <= FOLDS; i++) {
        const pos = i / FOLDS;
        const sway = Math.sin(t * 1.4 + i * 1.3 + layer.phase) * 0.35 / FOLDS;
        const at = Math.min(1, Math.max(0, pos + (i > 0 && i < FOLDS ? sway : 0)));
        folds.addColorStop(at, i % 2 ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.22)");
      }
      ctx.fillStyle = folds;
      ctx.fillRect(left - 20, 0, span + 40, h);

      ctx.restore();
    };

    let t = 0;
    let lean = 0;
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
      lean += (mx * 40 - lean) * 0.05;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const layer of LAYERS) drawLayer(layer, t, lean);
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
