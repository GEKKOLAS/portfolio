"use client";

import { useEffect, useRef } from "react";
import ColourfulText from "@/components/ui/colourful-text";
import { createVoid } from "@/components/effects/void/create-void";
import { createBlaze } from "@/components/effects/blaze/create-blaze";
import { createRiso } from "@/components/effects/riso/create-riso";
import { createBlob } from "@/components/effects/library/create-blob";
import { createBorder } from "@/components/effects/library/create-border";

type Controller = { destroy(): void };
type Piece = {
  name: string;
  // Borders style that lights up around the piece on hover or focus.
  border: "bloom" | "void" | "blaze" | "gothic" | "deco" | "circuit";
  mount: (canvas: HTMLCanvasElement) => Controller;
  // Let the canvas reach past the frame, for effects whose light spills out.
  bleed?: boolean;
};

// The UI library's components, running live with transparent backgrounds so
// they sit directly on the page. Each one pauses itself while off screen.
const pieces: Piece[] = [
  {
    name: "Bloom",
    border: "bloom",
    mount: (canvas) => createBlob(canvas, { x: 0.5, y: 0.5, rx: 0.34, ry: 0.36, morph: 0.28 }),
  },
  {
    name: "Void",
    border: "void",
    bleed: true,
    mount: (canvas) =>
      createVoid(canvas, { avatar: null, background: "transparent", radius: 0.22, layers: { avatar: false } }),
  },
  {
    name: "Blaze",
    border: "blaze",
    bleed: true,
    mount: (canvas) =>
      createBlaze(canvas, { shape: "ring", avatar: null, background: "transparent", radius: 0.24, layers: { avatar: false } }),
  },
  {
    name: "Riso",
    border: "deco",
    mount: (canvas) => createRiso(canvas, { shape: "spiral", paper: null, palette: "press", x: 0.5, y: 0.5, rx: 0.4, ry: 0.4, cell: 9, maxDpr: 1.5 }),
  },
];

function LivePiece({ piece }: { piece: Piece }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    if (!frame || !canvas) return;
    const effect = piece.mount(canvas);
    const border = createBorder(frame, { theme: piece.border, hover: "only", radius: 32 });
    return () => {
      effect.destroy();
      border.destroy();
    };
  }, [piece]);

  return (
    <figure className="m-0">
      <div
        ref={frameRef}
        tabIndex={0}
        aria-label={`${piece.name}, live component`}
        className="design-piece relative aspect-square w-full rounded-[2rem] outline-none"
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={`pointer-events-none absolute ${piece.bleed ? "-inset-[15%] h-[130%] w-[130%]" : "inset-0 h-full w-full"}`}
        />
      </div>
      <figcaption className="mt-3 text-center text-xs font-medium uppercase tracking-[0.35em] text-zinc-500 dark:text-zinc-400">
        {piece.name}
      </figcaption>
    </figure>
  );
}

export const DesignLibrary = () => (
  <section className="portfolio-design w-full py-10 lg:py-16">
    <div className="mb-8">
      <p className="text-sm uppercase tracking-[0.35em] text-fuchsia-400/80">Design · UI library</p>
      <h2 className="colourful-heading mt-2 text-3xl font-semibold text-zinc-950 dark:text-white">
        <ColourfulText text="Motion components designed and coded from scratch" />
      </h2>
    </div>

    <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:gap-x-10">
      {pieces.map((piece) => (
        <LivePiece key={piece.name} piece={piece} />
      ))}
    </div>
    <p className="mt-6 text-center text-xs text-zinc-500 dark:text-zinc-400">Hover or tap a piece to light up its Borders.</p>
  </section>
);
