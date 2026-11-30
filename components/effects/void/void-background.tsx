"use client";

import { useEffect, useRef } from "react";
import { createVoid, type VoidLayers, type VoidOptions } from "./create-void";

type Props = Partial<Omit<VoidOptions, "layers">> & {
  layers?: Partial<VoidLayers>;
  className?: string;
};

/**
 * React wrapper for createVoid: a canvas that fills its container and draws
 * the Void burst. The effect is created on mount and destroyed on unmount;
 * option changes are applied to the running instance.
 */
export function VoidBackground({ className, layers, ...options }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<ReturnType<typeof createVoid> | null>(null);
  const optionsKey = JSON.stringify({ ...options, layers });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fx = createVoid(canvas, { ...options, layers });
    fxRef.current = fx;
    return () => {
      fx.destroy();
      fxRef.current = null;
    };
    // Created once; later option changes go through set() below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fxRef.current?.set({ ...options, layers });
    // optionsKey captures every option value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [optionsKey]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
