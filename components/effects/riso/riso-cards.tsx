"use client";

import { useEffect, useRef } from "react";
import { createRiso } from "./create-riso";
import "./riso-cards.css";

// Rebel's inks: poster red and black.
const INKS = ["#e5001c", "#3a3a3a"] as const;
// The content cards it prints inside. The project modal is portalled outside
// .right-scroll, so it keeps its plain white paper.
const CARDS = ".right-scroll .theme-paper";

/**
 * Rebel theme: one Riso halftone shared by all the white content cards.
 *
 * A single canvas is fixed behind the content and clipped to wherever cards are
 * on screen, so the same moving print shows through every card (their own
 * background is made transparent) and vanishes in the gaps between sections.
 * When no card is on screen it is hidden and paused.
 */
export function RisoCards({ mobile = false }: { mobile?: boolean }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const canvas = canvasRef.current;
    if (!layer || !canvas) return;
    const root = document.documentElement;
    root.classList.add("riso-cards-on");

    const riso = createRiso(canvas, {
      shape: "spiral",
      palette: INKS,
      cell: mobile ? 10 : 13,
      pulse: 0.6,
      follow: !mobile,
      // A background behind text: 30 fps and at most 1.5× resolution is plenty.
      fps: 30,
      maxDpr: 1.5,
    });

    // Centre the print on the content column (desktop) or the screen (phones).
    const place = () => {
      const column = document.querySelector<HTMLElement>(".right-scroll")?.getBoundingClientRect();
      const w = window.innerWidth;
      if (mobile || !column || column.width === 0) {
        riso.set({ x: 0.55, y: 0.5, rx: 0.75, ry: 0.42 });
      } else {
        riso.set({ x: (column.left + column.width * 0.62) / w, y: 0.5, rx: (column.width / w) * 0.55, ry: 0.62 });
      }
    };
    place();
    window.addEventListener("resize", place);

    // Each frame: clip the layer to the cards on screen (one rectangle each).
    let frame = 0;
    let lastPath = "";
    const track = () => {
      frame = requestAnimationFrame(track);
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      let path = "";
      const regions: { x: number; y: number; w: number; h: number }[] = [];
      document.querySelectorAll<HTMLElement>(CARDS).forEach((card) => {
        const r = card.getBoundingClientRect();
        if (r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw || r.width === 0) return;
        // Inset by the 4px poster border so the print stays inside it.
        const x = r.left + 4, y = r.top + 4, w = r.width - 8, h = r.height - 8;
        if (w <= 0 || h <= 0) return;
        path += `M${x.toFixed(1)} ${y.toFixed(1)}h${w.toFixed(1)}v${h.toFixed(1)}h${(-w).toFixed(1)}Z`;
        regions.push({ x, y, w, h });
      });
      if (path === lastPath) return;
      lastPath = path;
      // Only the dots inside cards are printed: the rest would be clipped away anyway.
      riso.set({ regions });
      if (path) {
        layer.style.clipPath = `path("${path}")`;
        layer.style.visibility = "visible";
        if (riso.paused) riso.play();
      } else {
        layer.style.visibility = "hidden";
        riso.pause();
      }
    };
    frame = requestAnimationFrame(track);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", place);
      riso.destroy();
      root.classList.remove("riso-cards-on");
    };
  }, [mobile]);

  return (
    <div ref={layerRef} className="riso-cards" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
