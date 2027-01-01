"use client";

import { useEffect, useRef, useState } from "react";
import ColourfulText from "@/components/ui/colourful-text";
import { createVoid } from "@/components/effects/void/create-void";
import { createBlaze } from "@/components/effects/blaze/create-blaze";
import { createRiso } from "@/components/effects/riso/create-riso";
import { createBlob } from "@/components/effects/library/create-blob";
import { createBorder } from "@/components/effects/library/create-border";
import { createCascade } from "@/components/effects/library/create-cascade";
import { createCaviar } from "@/components/effects/library/create-caviar";
import { createEmulsion } from "@/components/effects/library/create-emulsion";
import { createFlare } from "@/components/effects/library/create-flare";
import { createGekko } from "@/components/effects/library/create-gekko";
import { createMorpho } from "@/components/effects/library/create-morpho";
import { createPetri } from "@/components/effects/library/create-petri";
import { createReed } from "@/components/effects/library/create-reed";
import { createSkyline } from "@/components/effects/library/create-skyline";
import { createSpritz } from "@/components/effects/library/create-spritz";
import { createSwarm } from "@/components/effects/library/create-swarm";
import { createZine } from "@/components/effects/library/create-zine";

type Controller = { destroy(): void };
type BorderTheme = "bloom" | "void" | "blaze" | "gothic" | "deco" | "circuit";
type Piece = {
  name: string;
  // The discipline, shown under the name.
  kind: string;
  // Borders style that lights up around the piece on hover or focus.
  border: BorderTheme;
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
    name: "Bloom",
    kind: "Living gradient",
    border: "bloom",
    mount: (canvas) => createBlob(canvas, { x: 0.5, y: 0.5, rx: 0.34, ry: 0.36, morph: 0.28 }),
  },
  {
    name: "Void",
    kind: "Profile picture effect",
    border: "void",
    bleed: true,
    mount: (canvas) =>
      createVoid(canvas, { avatar: null, background: "transparent", radius: 0.22, layers: { avatar: false } }),
  },
  {
    name: "Blaze",
    kind: "Procedural fire",
    border: "blaze",
    bleed: true,
    mount: (canvas) =>
      createBlaze(canvas, { shape: "ring", avatar: null, background: "transparent", radius: 0.24, layers: { avatar: false } }),
  },
  {
    name: "Gekko",
    kind: "Generative creature",
    border: "circuit",
    clip: true,
    mount: (canvas) => createGekko(canvas, { x: 0.62, y: 0.42, size: 0.62 }),
  },
  {
    name: "Riso",
    kind: "Risograph print",
    border: "deco",
    mount: (canvas) =>
      createRiso(canvas, { shape: "spiral", paper: null, palette: "press", x: 0.5, y: 0.5, rx: 0.4, ry: 0.4, cell: 9, maxDpr: 1.5 }),
  },
  {
    name: "Morpho",
    kind: "Fluorescent butterflies",
    border: "bloom",
    mount: (canvas) => createMorpho(canvas, { paper: null, flight: "swirl", count: 9 }),
  },
  {
    name: "Cascade",
    kind: "Pixel-art landscape",
    border: "gothic",
    clip: true,
    mount: (canvas) => createCascade(canvas, { x: 0.62, cell: 3 }),
  },
  {
    name: "Reed",
    kind: "Ribbed glass",
    border: "bloom",
    clip: true,
    mount: (canvas) => createReed(canvas, { rib: 28, x: 0.5, y: 0.5, rx: 0.6, ry: 0.6 }),
  },
  {
    name: "Petri",
    kind: "False-colour cells",
    border: "circuit",
    clip: true,
    mount: (canvas) => createPetri(canvas, { scale: 0.6 }),
  },
  {
    name: "Caviar",
    kind: "Bead lettering",
    border: "deco",
    mount: (canvas) => createCaviar(canvas, { show: ["HELLO", "cube", "heart"], area: [0.08, 0.08, 0.84, 0.84] }),
  },
  {
    name: "Spritz",
    kind: "Spray paint",
    border: "bloom",
    mount: (canvas) => createSpritz(canvas, { layout: "scatter", size: 0.55 }),
  },
  {
    name: "Flare",
    kind: "Film light leaks",
    border: "void",
    clip: true,
    mount: (canvas) => createFlare(canvas, { layout: "halo", size: 0.7 }),
  },
  {
    name: "Emulsion",
    kind: "Burnt film",
    border: "blaze",
    clip: true,
    mount: (canvas) => createEmulsion(canvas, { scale: 0.6 }),
  },
  {
    name: "Skyline",
    kind: "ASCII city",
    border: "circuit",
    clip: true,
    mount: (canvas) => createSkyline(canvas, { paper: true, x: 0.55, cell: 6, horizon: 0.86, name: "GEKKOLAS" }),
  },
  {
    name: "Zine",
    kind: "Cut-and-paste poster",
    border: "gothic",
    mount: (canvas) => createZine(canvas, { size: 0.5, ticker: "NEW WORK", tickerY: 0.82 }),
  },
  {
    name: "Swarm",
    kind: "Kinetic poster",
    border: "deco",
    clip: true,
    mount: (canvas) => createSwarm(canvas, { lines: ["SET IT", "LOOSE"], size: 0.5, amount: 0.6 }),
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

// Borders: a card whose frame is always on and cycles through the six styles.
const BORDER_STYLES = ["gothic", "deco", "circuit", "bloom", "void", "blaze"] as const;
const BORDER_LABELS: Record<(typeof BORDER_STYLES)[number], string> = {
  gothic: "Gothic",
  deco: "Art Deco",
  circuit: "Circuit",
  bloom: "Bloom",
  void: "Void",
  blaze: "Blaze",
};

function BordersPiece() {
  const cardRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const borderRef = useRef<ReturnType<typeof createBorder> | null>(null);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const border = createBorder(card, { theme: BORDER_STYLES[0], hover: "always", radius: 24 });
    borderRef.current = border;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % BORDER_STYLES.length), 3500);
    return () => {
      window.clearInterval(timer);
      border.destroy();
      borderRef.current = null;
    };
  }, []);

  useEffect(() => {
    borderRef.current?.set({ theme: BORDER_STYLES[index] });
  }, [index]);

  return (
    <figure className="col-span-2 m-0">
      <div className="relative aspect-[2/1] w-full">
        <div
          ref={cardRef}
          className="absolute inset-x-[16%] inset-y-[22%] flex items-center justify-center rounded-[24px] border border-white/10 bg-white/50 backdrop-blur-sm dark:bg-zinc-950/50"
        >
          <span aria-live="polite" className="text-xs font-medium uppercase tracking-[0.35em] text-zinc-600 dark:text-zinc-300">
            {BORDER_LABELS[BORDER_STYLES[index]]}
          </span>
        </div>
      </div>
      <figcaption className="mt-3 text-center">
        <span className="block text-xs font-medium uppercase tracking-[0.35em] text-zinc-700 dark:text-zinc-200">Borders</span>
        <span className="mt-1 block text-xs text-zinc-500 dark:text-zinc-400">Ornamental frames</span>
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
      <BordersPiece />
    </div>
    <p className="mt-6 text-center text-xs text-zinc-500 dark:text-zinc-400">Every piece is live: move over it, hover or tap.</p>
  </section>
);
