"use client";
import React from "react";
import Image from "next/image";
import { Navbar } from "./navbar";
import { Social } from "./socialnet";
import { BackgroundBeams } from "../ui/background-beams";
// CosmicAura (../effects/cosmic-aura) used to sit behind the avatar; it is kept
// in the repo, unused, in case it comes back.
import { VoidBackground } from "../effects/void/void-background";
import { BlazeBackground } from "../effects/blaze/blaze-background";
import { SynthSunBackground } from "../effects/synth-sun/synth-sun-background";
import { PixelFireReveal } from "../effects/pixel-fire-reveal";
import { ThemeSwitcher } from "../ui/theme-switcher";
import { useOriginalEffects, usePortfolioTheme } from "../ui/theme-provider";
import { SoundToggle } from "../ui/sound-toggle";

export const Profile = () => {
  const { isRebel, isSunset, isGrimoire, isTransitioning } = usePortfolioTheme();
  const originalEffects = useOriginalEffects();
  // Ritual's fire mounts once the theme transition has finished, like the
  // Original effects, so it never competes with the transition itself.
  const ritualFire = isGrimoire && !isTransitioning;
  const rebelInk = isRebel && !isTransitioning;
  const sunsetSun = isSunset && !isTransitioning;
  return (
    <div className="portfolio-profile relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden py-6 sm:py-10 md:py-12 lg:h-full lg:min-h-0 lg:py-4 xl:py-6 2xl:py-8">
      {originalEffects && (
        <div className="absolute inset-0 -z-10 w-full h-full">
          <BackgroundBeams />
        </div>
      )}
      <div className="mx-auto flex w-full max-w-screen-lg flex-1 flex-col justify-center px-3 sm:px-6 lg:px-1 xl:px-3 2xl:px-4">
        <div className="portfolio-controls">
          <ThemeSwitcher />
          <SoundToggle />
        </div>
        <Navbar />
        <div>
          <div className="flex items-center justify-between lg:mb-2 xl:mb-4">
            <div className="flex w-full flex-col items-center justify-center gap-2 sm:gap-3 lg:gap-2 2xl:gap-4">
              <div className="flex justify-center">
                <div className="profile-medallion relative h-36 w-36 overflow-visible rounded-full bg-transparent p-0 shadow-lg sm:h-44 sm:w-44 md:h-48 md:w-48 lg:h-32 lg:w-32 xl:h-40 xl:w-40 2xl:h-48 2xl:w-48">
                  <div className="relative w-full h-full">
                    {/* Void burst behind the avatar. Its background is transparent so the
                        page theme shows through. The canvas extends 40% past the photo
                        circle on each side (1.8× its size), so the halo, speed lines and
                        debris burst out around the photo, while the light disk still fills
                        the circle (radius 0.29 of the canvas ≈ the circle's radius). A
                        radial mask fades it out before the canvas edge. It sits at a
                        negative z-index so the nav and the heading stay on top of it.
                        The photo is drawn by <Image> on top, so Void's avatar layer is off. */}
                    {originalEffects && (
                      <div
                        className="pointer-events-none absolute -inset-[40%] -z-[1]"
                        style={{
                          maskImage: "radial-gradient(circle closest-side, #000 55%, transparent 100%)",
                          WebkitMaskImage: "radial-gradient(circle closest-side, #000 55%, transparent 100%)",
                        }}
                      >
                        <VoidBackground
                          className="block h-full w-full"
                          background="transparent"
                          radius={0.29}
                          y={0.5}
                          // A clean disk: no cracks, specks or film grain inside.
                          layers={{ avatar: false, crack: false, specks: false, grain: false }}
                        />
                      </div>
                    )}

                    {/* Ritual: a ring of fire (Blaze) burning around the medallion, like a
                        summoning circle. Same layering as Void: transparent background,
                        behind the nav and heading, faded out with a radial mask. The
                        canvas is 2.1× the photo, and radius 0.26 puts the ring just
                        outside the cream medallion and its dashed gold ring, so the
                        flames rise around it rather than over the photo. */}
                    {ritualFire && (
                      <div
                        className="pointer-events-none absolute -inset-[55%] -z-[1]"
                        style={{
                          maskImage: "radial-gradient(circle closest-side, #000 60%, transparent 100%)",
                          WebkitMaskImage: "radial-gradient(circle closest-side, #000 60%, transparent 100%)",
                        }}
                      >
                        <BlazeBackground
                          className="block h-full w-full"
                          background="transparent"
                          shape="ring"
                          palette="fire"
                          radius={0.26}
                          y={0.5}
                          height={1.1}
                          layers={{ avatar: false }}
                        />
                      </div>
                    )}

                    {/* Rebel: the Void burst in ink, like a comic panel exploding behind
                        the photo. Same placement as Original's Void. */}
                    {rebelInk && (
                      <div
                        className="pointer-events-none absolute -inset-[40%] -z-[1]"
                        style={{
                          maskImage: "radial-gradient(circle closest-side, #000 55%, transparent 100%)",
                          WebkitMaskImage: "radial-gradient(circle closest-side, #000 55%, transparent 100%)",
                        }}
                      >
                        <VoidBackground
                          className="block h-full w-full"
                          background="transparent"
                          radius={0.3}
                          y={0.5}
                          lines={1.4}
                          debris={1.3}
                          grain={0.12}
                          layers={{ avatar: false, crack: false }}
                        />
                      </div>
                    )}

                    {/* Sunset: a striped synthwave sun rising behind the photo, with a
                        neon grid scrolling towards the horizon below it. */}
                    {sunsetSun && (
                      <div
                        className="pointer-events-none absolute -inset-[55%] -z-[1]"
                        style={{
                          maskImage: "radial-gradient(circle closest-side, #000 62%, transparent 100%)",
                          WebkitMaskImage: "radial-gradient(circle closest-side, #000 62%, transparent 100%)",
                        }}
                      >
                        <SynthSunBackground className="block h-full w-full" radius={0.32} y={0.44} />
                      </div>
                    )}

                    <div className="profile-portrait relative z-10 rounded-full overflow-hidden bg-transparent w-full h-full">
                      <PixelFireReveal>
                        <Image
                          className="rounded-full w-full h-full bg-transparent object-cover border-0"
                          src="/HeroProfile3.png"
                          alt="Nicolás Murillo, International Business Professional and Full-Stack Developer"
                          width={500}
                          height={300}
                          style={{ objectPosition: "center 3%" }}
                          priority
                        />
                      </PixelFireReveal>
                    </div>
                  </div>
                  <span className="grimoire-ribbon" aria-hidden="true">Since 2019 · Full Stack</span>
                </div>
              </div>
              <div className="w-full max-w-2xl text-center">
                <p className="grimoire-chapter">{isRebel ? "Rebel" : isSunset ? "Sunset" : "Grimoire"} <span aria-hidden="true">{isRebel ? "★" : isSunset ? "☀" : "✦"}</span> Chapter I</p>
                <h1 className="profile-heading scroll-m-20 font-newyork text-3xl font-bold leading-tight tracking-tight text-gray-900 dark:text-white sm:text-4xl md:text-5xl lg:text-2xl lg:leading-tight xl:text-3xl 2xl:text-5xl">
                  Hey there! I&apos;m{" "}
                  <span className="profile-name text-yellow-500">
                    {isRebel ? <>
                      <span className="sr-only">Nicolás</span>
                      {Array.from("Nicolás").map((letter, index) => (
                        <span key={index} className="rebel-name-letter" aria-hidden="true">{letter}</span>
                      ))}
                    </> : "Nicolás"}
                  </span>
                  {/* The degree comes first: it is Nicolás's highest academic qualification. */}
                  {/* Pink-to-fuchsia so it doesn't blend into the yellow name above. */}
                  <span className="profile-role profile-degree block">
                    <span className="bg-gradient-to-r from-pink-400 via-rose-500 to-fuchsia-500 bg-clip-text text-transparent">
                      International Business Professional
                    </span>
                  </span>
                  <span className="profile-role block">
                    <span className="bg-gradient-to-r from-green-400 via-blue-500 to-purple-500 bg-clip-text text-transparent">
                      &amp; Full-Stack Developer
                    </span>
                  </span>
                  <span className="profile-tagline mt-1 block text-[0.5em] font-semibold leading-snug text-zinc-600 dark:text-zinc-300">
                    bridging{" "}
                    <span className="text-amber-500">business</span>,{" "}
                    <span className="text-pink-500">design</span>,{" "}
                    <span className="text-cyan-400">marketing</span> &amp;{" "}
                    <span className="text-green-400">code</span>
                  </span>
                </h1>
                <div className="h-3 sm:h-4 lg:h-2 xl:h-3" />
                <Social />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
