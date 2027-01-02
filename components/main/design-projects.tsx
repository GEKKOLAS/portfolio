"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import ColourfulText from "@/components/ui/colourful-text";

type Controller = { play(): void; pause(): void; destroy(): void };
type Piece = {
  name: string;
  // The discipline, shown under the name.
  kind: string;
  // A still of the piece, shown until it is brought to life.
  poster: string;
  // Loads the piece's code only when it is first needed.
  mount: (canvas: HTMLCanvasElement) => Promise<Controller>;
  // Effects that paint their own ground get rounded corners.
  clip?: boolean;
};

// Design projects. Each one shows a still until the pointer rests on it (or
// it is tapped or focused); then it comes alive, and only one runs at a time.
const pieces: Piece[] = [
  {
    name: "Gekko",
    kind: "Generative creature",
    poster: "/design/gekko.webp",
    clip: true,
    mount: async (canvas) =>
      (await import("@/components/effects/library/create-gekko")).createGekko(
        canvas,
        { x: 0.62, y: 0.42, size: 0.62 },
      ),
  },
  {
    name: "Cascade",
    kind: "Pixel-art landscape",
    poster: "/design/cascade.webp",
    clip: true,
    mount: async (canvas) =>
      (
        await import("@/components/effects/library/create-cascade")
      ).createCascade(canvas, { x: 0.62, cell: 3 }),
  },
  {
    name: "Janus",
    kind: "Two-faced mask",
    poster: "/design/janus.webp",
    clip: true,
    mount: async (canvas) =>
      (await import("@/components/effects/library/create-janus")).createJanus(
        canvas,
        {
          x: 0.5,
          y: 0.5,
          size: 0.9,
          resolution: 1.5,
          fps: 30,
        },
      ),
  },
  {
    name: "Morpho",
    kind: "Fluorescent butterflies",
    poster: "/design/morpho.webp",
    mount: async (canvas) =>
      (await import("@/components/effects/library/create-morpho")).createMorpho(
        canvas,
        {
          paper: null,
          flight: "swirl",
          count: 9,
        },
      ),
  },
  {
    name: "Zine",
    kind: "Cut-and-paste poster",
    poster: "/design/zine.webp",
    mount: async (canvas) =>
      (await import("@/components/effects/library/create-zine")).createZine(
        canvas,
        {
          size: 0.5,
          ticker: "NEW WORK",
          tickerY: 0.82,
        },
      ),
  },
  {
    name: "Caviar",
    kind: "Bead lettering",
    poster: "/design/caviar.webp",
    mount: async (canvas) =>
      (await import("@/components/effects/library/create-caviar")).createCaviar(
        canvas,
        {
          show: ["HELLO", "cube", "heart"],
          area: [0.08, 0.08, 0.84, 0.84],
        },
      ),
  },
];

function LivePiece({
  piece,
  active,
  onActive,
}: {
  piece: Piece;
  active: boolean;
  onActive: (on: boolean) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const effectRef = useRef<Controller | null>(null);
  const loadingRef = useRef(false);
  const activeRef = useRef(active);
  const pointerRef = useRef("mouse");
  // True once the live canvas has drawn, so the still can step aside.
  const [live, setLive] = useState(false);

  useEffect(() => {
    activeRef.current = active;
    const effect = effectRef.current;
    if (effect) {
      if (active) effect.play();
      else effect.pause();
      return;
    }
    if (!active || loadingRef.current || !canvasRef.current) return;
    loadingRef.current = true;
    const canvas = canvasRef.current;
    piece.mount(canvas).then((created) => {
      effectRef.current = created;
      if (!activeRef.current) created.pause();
      requestAnimationFrame(() => requestAnimationFrame(() => setLive(true)));
    });
  }, [active, piece]);

  useEffect(() => () => effectRef.current?.destroy(), []);

  const layers = (
    <>
      <Image
        src={piece.poster}
        alt=""
        fill
        sizes="(min-width: 1024px) 280px, 45vw"
        className={`pointer-events-none object-cover transition-opacity duration-300 ${live ? "opacity-0" : "opacity-100"}`}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
    </>
  );

  return (
    <figure className="m-0">
      <div
        tabIndex={0}
        role="button"
        aria-pressed={active}
        aria-label={`${piece.name}, ${piece.kind.toLowerCase()}. Play animation`}
        onPointerEnter={(event) => {
          pointerRef.current = event.pointerType;
          if (event.pointerType === "mouse") onActive(true);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") onActive(false);
        }}
        onPointerDown={(event) => {
          pointerRef.current = event.pointerType;
        }}
        onClick={() => {
          if (pointerRef.current !== "mouse") onActive(!activeRef.current);
        }}
        onFocus={(event) => {
          // Keyboard focus only; a tap is handled by onClick.
          if (event.currentTarget.matches(":focus-visible")) onActive(true);
        }}
        onBlur={() => onActive(false)}
        className="design-piece relative aspect-square w-full cursor-pointer rounded-[2rem] outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400/70"
      >
        {piece.clip ? (
          <div className="absolute inset-0 overflow-hidden rounded-[2rem] shadow-2xl ring-1 ring-white/10">
            {layers}
          </div>
        ) : (
          layers
        )}
      </div>
      <figcaption className="mt-3 text-center">
        <span className="block text-xs font-medium uppercase tracking-[0.35em] text-zinc-700 dark:text-zinc-200">
          {piece.name}
        </span>
        <span className="mt-1 block text-xs text-zinc-500 dark:text-zinc-400">
          {piece.kind}
        </span>
      </figcaption>
    </figure>
  );
}

export const DesignProjects = ({
  onInView,
}: {
  onInView?: (inView: boolean) => void;
}) => {
  const [active, setActive] = useState<string | null>(null);
  const [still, setStill] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  // Tells the page when the section is on screen, so heavy background
  // effects can rest meanwhile. The section is taller than the screen, so it
  // counts while it crosses the middle band of the viewport.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !onInView) return;
    const io = new IntersectionObserver(
      ([entry]) => onInView(entry.isIntersecting),
      {
        rootMargin: "-35% 0px -35% 0px",
      },
    );
    io.observe(section);
    return () => {
      io.disconnect();
      onInView(false);
    };
  }, [onInView]);

  useEffect(() => {
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  return (
    <section
      ref={sectionRef}
      className="portfolio-design w-full py-10 lg:py-16"
    >
      <div className="mb-8">
        <p className="text-sm uppercase tracking-[0.35em] text-fuchsia-400/80">
          Design projects
        </p>
        <h2 className="colourful-heading mt-2 text-3xl font-semibold text-zinc-950 dark:text-white">
          <ColourfulText text="Visual and motion design, from concept to code" />
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-3 lg:gap-x-8">
        {pieces.map((piece) => (
          <LivePiece
            key={piece.name}
            piece={piece}
            active={!still && active === piece.name}
            onActive={(on) =>
              setActive((current) =>
                on ? piece.name : current === piece.name ? null : current,
              )
            }
          />
        ))}
      </div>
      <p className="mt-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
        Rest the pointer on a piece, or tap it, to bring it to life.
      </p>
    </section>
  );
};
