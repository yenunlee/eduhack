"use client";

import { useEffect, useId, useState } from "react";
import { FIGURE } from "./sketch-figure";
import { sunShape } from "./sketch-sun";

type Layers = typeof import("./sketch-paths");

// Mirrors sketch-paths.ts so the frame can be sized before the path data arrives.
export const SKETCH_W = 2598;
export const SKETCH_H = 2646;

const SUN0 = sunShape(0);

/**
 * The About drawing: Meno and Socrates, from behind, before a framed sun. Hard-coded vector
 * layers (frame, sun, three pencil tones) so each can be themed and animated on its own. The
 * painting also holds Socrates' figure, hidden until the About scroll draws it in: the sun
 * becomes the square on the diagonals and pencil lines draw the square and cross around it.
 * Moving parts carry data-ab names for the About scroll engine. The traced layers load on demand.
 */
export function Sketch({ className }: { className?: string }) {
  const [layers, setLayers] = useState<Layers | null>(null);
  const id = `sk${useId().replace(/[^\w-]/g, "")}`;

  useEffect(() => {
    let live = true;
    import("./sketch-paths").then((m) => live && setLayers(m));
    return () => {
      live = false;
    };
  }, []);

  const flip = `translate(0 ${SKETCH_H}) scale(1 -1)`;
  return (
    <svg
      className={`sketch ${className ?? ""}`}
      viewBox={`0 0 ${SKETCH_W} ${SKETCH_H}`}
      role="img"
      aria-label="Two figures, seen from behind, looking at a painting of an orange sun"
    >
      <defs>
        {FIGURE.map((s, k) => (
          <mask key={k} id={`${id}-${k}`} maskUnits="userSpaceOnUse" x="0" y="0" width={SKETCH_W} height={SKETCH_H}>
            <path className="sk-pen" d={s.c} pathLength={1} data-ab="pen" />
          </mask>
        ))}
      </defs>

      {layers && (
        <g className="sk-frame-in" transform={flip}>
          <path className="sk-frame" d={layers.FRAME} />
        </g>
      )}

      <g className="sk-sun-rise">
        <g data-ab="sunLean">
          <path className="sk-sun" d={SUN0.fill} data-ab="sunFill" />
          <path className="sk-sun-fleck" d={SUN0.flecks} data-ab="sunFlecks" />
          <path className="sk-sun-ring" d={SUN0.ring} data-ab="sunRing" />
        </g>
      </g>

      {FIGURE.map((s, k) => (
        <g key={k} mask={`url(#${id}-${k})`}>
          <path className="sk-ink-1" d={s.light} fillRule="evenodd" />
          <path className="sk-ink-2" d={s.dark} fillRule="evenodd" />
        </g>
      ))}

      {layers && (
        <g className="sk-ink" transform={flip}>
          <path className="sk-ink-1" d={layers.INK_LIGHT} />
          <path className="sk-ink-2" d={layers.INK_MID} />
          <path className="sk-ink-3" d={layers.INK_DARK} />
        </g>
      )}
    </svg>
  );
}
