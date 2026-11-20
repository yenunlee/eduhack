"use client";

import { useEffect, useRef } from "react";
import { orb } from "./engine";
import { getTheme } from "@/lib/theme";

interface OrbProps {
  className?: string;
  /** Enables picking tools in fit space. */
  interactive?: boolean;
  onHover?: (id: string | null) => void;
  label?: string;
}

/** A canvas that draws the shared orb engine at its own size. */
export function Orb({ className, interactive, onHover, label = "Meno orb" }: OrbProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const hoverRef = useRef(onHover);

  useEffect(() => {
    hoverRef.current = onHover;
  });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    orb.setTheme(getTheme());
    let w = 0;
    let h = 0;
    let dpr = 1;
    let last = 0;
    const paint = (now: number) => {
      if (w > 0 && h > 0) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        orb.draw(ctx, w, h, now);
      }
    };
    // Resizing a canvas clears it, and the observer runs after this frame's draw: while the
    // slot animates its size, repaint at once (same timestamp, so the engine does not advance),
    // or every frame of the transition shows an empty canvas.
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = rect.width;
      h = rect.height;
      const cw = Math.round(w * dpr);
      const ch = Math.round(h * dpr);
      if (canvas.width === cw && canvas.height === ch) return;
      canvas.width = cw;
      canvas.height = ch;
      if (last) paint(last);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    let raf = 0;
    const frame = (now: number) => {
      last = now;
      paint(now);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !interactive) return;
    const move = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      let best: string | null = null;
      let bestD = 18;
      for (const p of orb.projected) {
        if (p.depth < 0.3) continue;
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) {
          bestD = d;
          best = p.id;
        }
      }
      if (best !== orb.hoverId) {
        orb.hoverId = best;
        canvas.style.cursor = best ? "pointer" : "";
        hoverRef.current?.(best);
      }
    };
    const leave = () => {
      orb.hoverId = null;
      hoverRef.current?.(null);
    };
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    return () => {
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, [interactive]);

  return <canvas ref={ref} className={className} role="img" aria-label={label} />;
}
