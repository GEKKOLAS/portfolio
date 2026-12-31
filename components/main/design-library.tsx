"use client";

import { useEffect, useRef } from "react";
import ColourfulText from "@/components/ui/colourful-text";

type DesignComponent = {
  name: string;
  kind: string;
  description: string;
  tags: string[];
  // Where it runs live on this site, if anywhere.
  liveOn?: string;
  clip: string;
};

// The motion components of my UI library. Each clip is a seamless loop
// captured frame by frame from the component's own demo page.
const components: DesignComponent[] = [
  {
    name: "Bloom",
    kind: "Living gradient",
    description:
      "A soft colour blob that keeps reshaping itself, filled with pools of colour drifting past each other. A light alternative to video or 3D mesh gradients.",
    tags: ["Canvas 2D", "Metaballs", "4 palettes"],
    liveOn: "Background of the Original theme",
    clip: "bloom",
  },
  {
    name: "Void",
    kind: "Profile picture effect",
    description:
      "A blinding disk that cracks open behind a profile photo, with shards, speed lines and film grain. Every texture is generated in code; no image files.",
    tags: ["Canvas 2D", "Procedural textures", "Photo cutout"],
    liveOn: "Behind the profile photo, Original and Rebel themes",
    clip: "void",
  },
  {
    name: "Blaze",
    kind: "Procedural fire",
    description:
      "A ring or wall of fire with embers, smoke and firelight on the photo. Moving noise mapped through a colour ramp, with four fuels to choose from.",
    tags: ["Canvas 2D", "Fractal noise", "4 fuels"],
    liveOn: "Behind the profile photo, Ritual theme",
    clip: "blaze",
  },
  {
    name: "Riso",
    kind: "Two-ink halftone",
    description:
      "A risograph-style background: two inks printed as rotated dot grids that multiply where they overlap, in six animated shapes with a heartbeat.",
    tags: ["Canvas 2D", "Halftone", "6 shapes"],
    liveOn: "Inside the cards, Rebel theme",
    clip: "riso",
  },
  {
    name: "Borders",
    kind: "Animated card borders",
    description:
      "Six border styles, three that carry the look of the library's effects and three ornamental frames (Gothic, Art Deco, Circuit). Subtle at rest, they flare up on hover or keyboard focus and adapt to light and dark pages.",
    tags: ["Canvas 2D", "Vector frames", "Hover & focus"],
    clip: "borders",
  },
];

/** A looping preview that only plays while it is on screen. */
function Clip({ name, label }: { name: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.25 },
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      className="design-clip aspect-square w-full object-cover"
      src={`/design/${name}.mp4`}
      poster={`/design/${name}.jpg`}
      muted
      loop
      playsInline
      preload="none"
      aria-label={label}
    />
  );
}

export const DesignLibrary = () => (
  <section className="portfolio-design w-full py-10 lg:py-16">
    <div className="mb-8 flex flex-col gap-3">
      <div>
        <p className="text-sm uppercase tracking-[0.35em] text-fuchsia-400/80">Design · UI library</p>
        <h2 className="colourful-heading mt-2 text-3xl font-semibold text-zinc-950 dark:text-white">
          <ColourfulText text="Motion components designed and coded from scratch" />
        </h2>
      </div>
      <p className="max-w-[40rem] text-sm leading-7 text-zinc-600 dark:text-zinc-400">
        A library of animated backgrounds, profile effects and borders. Each one is a single dependency-free function in plain
        Canvas 2D, ready for React and Angular, and several of them are running on this site right now.
      </p>
    </div>

    <div className="grid gap-6 sm:grid-cols-2">
      {components.map((item, index) => {
        const wide = index === components.length - 1 && components.length % 2 === 1;
        return (
          <article
            key={item.name}
            className={`theme-paper design-card group relative overflow-hidden rounded-[2rem] border border-white/20 bg-white/70 p-4 backdrop-blur-xl dark:bg-zinc-900/70 ${
              wide ? "sm:col-span-2 sm:grid sm:grid-cols-2 sm:items-center sm:gap-6" : ""
            }`}
          >
            <div className="design-card-media overflow-hidden rounded-[1.5rem] border border-white/20 bg-zinc-950 shadow-2xl">
              <Clip name={item.clip} label={`${item.name}: ${item.kind} preview`} />
            </div>
            <div className="px-1 pb-1 pt-5">
              <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.35em] text-fuchsia-500/80">
                <span className="h-2 w-2 rounded-full bg-fuchsia-500 shadow-[0_0_14px_rgba(217,70,239,0.9)]" />
                {item.kind}
              </div>
              <h3 className="text-2xl font-semibold text-zinc-950 dark:text-white">{item.name}</h3>
              <p className="mt-3 text-sm leading-7 text-zinc-600 dark:text-zinc-400">{item.description}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {item.tags.map((tag) => (
                  <span
                    key={tag}
                    className="project-card-chip rounded-full border border-fuchsia-400/20 bg-fuchsia-500/10 px-3 py-1 text-xs font-medium text-fuchsia-700 dark:text-fuchsia-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              {item.liveOn ? (
                <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="font-semibold text-zinc-700 dark:text-zinc-200">Live on this site:</span> {item.liveOn}
                </p>
              ) : null}
            </div>
          </article>
        );
      })}
    </div>
  </section>
);
