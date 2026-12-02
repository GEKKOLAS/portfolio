"use client";

import { useEffect, useRef } from "react";
import { createBlaze, type BlazeInput } from "./create-blaze";

type Props = BlazeInput & { className?: string };

/**
 * React wrapper for createBlaze: a canvas that fills its container and draws
 * the fire. The effect is created on mount and destroyed on unmount; option
 * changes are applied to the running instance.
 */
export function BlazeBackground({ className, ...options }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<ReturnType<typeof createBlaze> | null>(null);
  const optionsKey = JSON.stringify(options);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fx = createBlaze(canvas, options);
    fxRef.current = fx;
    return () => {
      fx.destroy();
      fxRef.current = null;
    };
    // Created once; later option changes go through set() below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fxRef.current?.set(options);
    // optionsKey captures every option value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [optionsKey]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
