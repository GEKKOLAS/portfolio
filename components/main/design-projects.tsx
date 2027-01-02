"use client";

import { useEffect, useRef } from "react";
import ColourfulText from "@/components/ui/colourful-text";
import { createRiso } from "@/components/effects/riso/create-riso";
import { createCaviar } from "@/components/effects/library/create-caviar";
import { createCascade } from "@/components/effects/library/create-cascade";
import { createGekko } from "@/components/effects/library/create-gekko";
import { createSkyline } from "@/components/effects/library/create-skyline";
import { createZine } from "@/components/effects/library/create-zine";

type Controller = { destroy(): void };
type Piece = {
  name: string;
  // The discipline, shown under the name.
  kind: string;
  mount: (canvas: HTMLCanvasElement) => Controller;
  // Let the canvas reach past the frame, for effects whose light spills out.
  bleed?: boolean;
  // Effects that paint their own ground get rounded corners.
  clip?: boolean;
};

// Design projects, each one running live in the page. Transparent pieces sit
// directly on the page; the ones that paint a scene are clipped to a rounded
// frame. Each one pauses itself while off screen.
const pieces: Piece[] = [
  {
    name: "Gekko",
    kind: "Generative creature",
    clip: true,
    mount: (canvas) => createGekko(canvas, { x: 0.62, y: 0.42, size: 0.62 }),
  },
  {
    name: "Cascade",
    kind: "Pixel-art landscape",
    clip: true,
    mount: (canvas) => createCascade(canvas, { x: 0.62, cell: 3 }),
  },
  {
    name: "Riso",
    kind: "Risograph print",
    mount: (canvas) =>
      createRiso(canvas, { shape: "spiral", paper: null, palette: "press", x: 0.5, y: 0.5, rx: 0.4, ry: 0.4, cell: 9, maxDpr: 1.5 }),
  },
  {
    name: "Skyline",
    kind: "ASCII city",
    clip: true,
    mount: (canvas) => createSkyline(canvas, { paper: true, x: 0.55, cell: 6, horizon: 0.86, name: "GEKKOLAS" }),
  },
  {
    name: "Zine",
    kind: "Cut-and-paste poster",
    mount: (canvas) => createZine(canvas, { size: 0.5, ticker: "NEW WORK", tickerY: 0.82 }),
  },
  {
    name: "Caviar",
    kind: "Bead lettering",
    mount: (canvas) => createCaviar(canvas, { show: ["HELLO", "cube", "heart"], area: [0.08, 0.08, 0.84, 0.84] }),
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
    return () => effect.destroy();
  }, [piece]);

  const canvas = (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute ${piece.bleed ? "-inset-[15%] h-[130%] w-[130%]" : "inset-0 h-full w-full"}`}
    />
  );

  return (
    <figure className="m-0">
      <div
        ref={frameRef}
        tabIndex={0}
        aria-label={`${piece.name}, ${piece.kind.toLowerCase()}`}
        className="design-piece relative aspect-square w-full rounded-[2rem] outline-none"
      >
        {piece.clip ? (
          <div className="absolute inset-0 overflow-hidden rounded-[2rem] shadow-2xl ring-1 ring-white/10">{canvas}</div>
        ) : (
          canvas
        )}
      </div>
      <figcaption className="mt-3 text-center">
        <span className="block text-xs font-medium uppercase tracking-[0.35em] text-zinc-700 dark:text-zinc-200">{piece.name}</span>
        <span className="mt-1 block text-xs text-zinc-500 dark:text-zinc-400">{piece.kind}</span>
      </figcaption>
    </figure>
  );
}

export const DesignProjects = () => (
  <section className="portfolio-design w-full py-10 lg:py-16">
    <div className="mb-8">
      <p className="text-sm uppercase tracking-[0.35em] text-fuchsia-400/80">Design projects</p>
      <h2 className="colourful-heading mt-2 text-3xl font-semibold text-zinc-950 dark:text-white">
        <ColourfulText text="Visual and motion design, from concept to code" />
      </h2>
    </div>

    <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-3 lg:gap-x-8">
      {pieces.map((piece) => (
        <LivePiece key={piece.name} piece={piece} />
      ))}
    </div>
    <p className="mt-6 text-center text-xs text-zinc-500 dark:text-zinc-400">Every piece is live: move over it or tap.</p>
  </section>
);
