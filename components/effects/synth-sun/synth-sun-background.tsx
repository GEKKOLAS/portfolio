"use client";

import { useEffect, useRef } from "react";

// Sunset palette: gold → hot pink → purple, as in the theme's sun and signage.
const SUN_STOPS: [number, string][] = [
  [0, "#ffe36e"],
  [0.35, "#ff9a3d"],
  [0.62, "#ff2e88"],
  [1, "#9b2cff"],
];
const GRID = "45, 226, 230"; // turquoise neon, the theme's #2de2e6

/**
 * Synthwave sun for the Sunset theme, drawn behind the profile photo on a
 * transparent canvas: a striped gold-to-purple sun whose slats drift down,
 * a pulsing neon glow, and a perspective grid scrolling towards the horizon
 * below it. Canvas 2D, no dependencies; pauses off screen and nearly stops
 * with reduced motion.
 */
export function SynthSunBackground({
  className,
  radius = 0.3,
  y = 0.5,
}: {
  className?: string;
  /** Sun radius as a fraction of the smaller canvas side. */
  radius?: number;
  /** Sun centre as a fraction of the canvas height. */
  y?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0;
    let H = 0;
    let dpr = 1;
    const fit = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    fit();
    let visible = true;
    const io = new IntersectionObserver((e) => {
      visible = e[0].isIntersecting;
    });
    io.observe(canvas);

    let t = 0;
    let last = 0;
    let raf = 0;

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const dt = Math.min((now - last) / 1000 || 0, 0.1);
      last = now;
      if (!visible || !W || !H) return;
      t += dt * (reduce ? 0.15 : 1);

      const cx = W / 2;
      const cy = H * y;
      const R = Math.min(W, H) * radius;
      const pulse = 1 + 0.06 * Math.sin(t * 1.6);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // Glow around the sun.
      const glow = ctx.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * 1.9 * pulse);
      glow.addColorStop(0, "rgba(255,46,136,0.55)");
      glow.addColorStop(0.5, "rgba(255,154,61,0.18)");
      glow.addColorStop(1, "rgba(155,44,255,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      // Perspective grid below the horizon, scrolling towards the viewer.
      const horizon = cy + R * 0.55;
      const floor = H;
      if (floor > horizon) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, horizon, W, floor - horizon);
        ctx.clip();
        const fade = ctx.createLinearGradient(0, horizon, 0, floor);
        fade.addColorStop(0, `rgba(${GRID},0)`);
        fade.addColorStop(0.25, `rgba(${GRID},0.75)`);
        fade.addColorStop(1, `rgba(${GRID},0.35)`);
        ctx.strokeStyle = fade;
        ctx.lineWidth = 1.4;
        ctx.shadowColor = `rgba(${GRID},0.9)`;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        // Vertical lines converge on the vanishing point at the sun's centre.
        const spread = W * 1.6;
        for (let i = -12; i <= 12; i++) {
          const xBottom = cx + (i / 12) * spread;
          ctx.moveTo(cx + (xBottom - cx) * 0.02, horizon);
          ctx.lineTo(xBottom, floor);
        }
        // Horizontal lines: evenly spaced in depth, so they bunch near the horizon.
        const depth = floor - horizon;
        const scroll = (t * 0.45) % 1;
        for (let k = 0; k < 14; k++) {
          const z = (k + scroll) / 14; // 0 at the horizon, 1 at the front
          const yy = horizon + depth * z * z;
          ctx.moveTo(0, yy);
          ctx.lineTo(W, yy);
        }
        ctx.stroke();
        ctx.restore();
      }

      // The sun: vertical gradient, with slats cut into its lower half that
      // drift downward and widen towards the bottom.
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();
      const sun = ctx.createLinearGradient(0, cy - R, 0, cy + R);
      for (const [p, c] of SUN_STOPS) sun.addColorStop(p, c);
      ctx.fillStyle = sun;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      ctx.globalCompositeOperation = "destination-out";
      const top = cy - R * 0.1;
      const band = R * 0.16;
      const shift = (t * 0.35) % 1;
      for (let i = -1; i < 8; i++) {
        const p = (i + shift) / 7; // 0 at the first slat, 1 at the bottom
        if (p < 0) continue;
        const yy = top + p * (cy + R - top);
        const h = band * (0.12 + 0.55 * p);
        ctx.fillRect(cx - R, yy, R * 2, h);
      }
      ctx.restore();
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [radius, y]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
