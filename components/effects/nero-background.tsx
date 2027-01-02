"use client";

import { useEffect, useRef } from "react";
import { createNero } from "@/components/effects/library/create-nero";

/**
 * Nero, the black sun with a ring of dark fire, fixed behind the page. The sun
 * centres on the profile photo and opens wide enough for it.
 */
export function NeroBackground({ mobile = false }: { mobile?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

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
    return () => nero.destroy();
  }, [mobile]);

  return (
    <div className="nero-background" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
