"use client";

import { useEffect, useRef } from "react";
import { createNero } from "@/components/effects/library/create-nero";

/**
 * Nero, the black sun with a ring of dark fire, fixed behind the page. The sun
 * centres on the profile photo and opens wide enough for it. `paused` holds
 * the current frame, e.g. while the Design section is on screen.
 */
export function NeroBackground({ mobile = false, paused = false }: { mobile?: boolean; paused?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const neroRef = useRef<ReturnType<typeof createNero> | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const nero = createNero(canvas, {
      around: ".profile-medallion",
      size: mobile ? 1.05 : 1.15,
      resolution: mobile ? 1 : 1.25,
      fps: mobile ? 24 : 30,
      embers: mobile ? 0.6 : 1,
    });
    neroRef.current = nero;
    return () => {
      nero.destroy();
      neroRef.current = null;
    };
  }, [mobile]);

  // Holds its last frame while paused.
  useEffect(() => {
    if (paused) neroRef.current?.pause();
    else neroRef.current?.play();
  }, [paused, mobile]);

  return (
    <div className="nero-background" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
