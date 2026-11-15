import { FilePenLine, Layers3, Sparkles } from "lucide-react";
import type { Tool } from "@/lib/catalogue";

export function BrandMark() {
  return (
    <svg
      className="brand-icon"
      aria-hidden="true"
      viewBox="0 0 34 34"
      fill="none"
    >
      <path
        d="m4 22 13 7 13-7"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="m4 16 13 7 13-7"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M4 10.5 17 3.8l13 6.7L17 17.3z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AngleDiagram() {
  // The rays meet at (62, 125). The arc, graduations and label share the same origin.
  return (
    <svg className="angle-diagram" viewBox="0 0 280 170" fill="none">
      <g transform="translate(62 125)">
        <path
          d="M-33 0a102 102 0 0 1 198 0"
          stroke="#64a8ff"
          opacity=".2"
          strokeDasharray="3 5"
          transform="translate(-68 0)"
        />
        <path
          d="M0 0 92.15 -82.98A124 124 0 0 1 124 0Z"
          fill="#3182f6"
          fillOpacity=".28"
          stroke="#64a8ff"
          strokeOpacity=".55"
        />
        <path
          d="M0 0 57.2 -51.5A77 77 0 0 1 77 0Z"
          fill="#3182f6"
          fillOpacity=".28"
        />
        {Array.from({ length: 31 }, (_, i) => (
          <line
            key={i}
            x1={i % 5 === 0 ? 114 : 119}
            x2={124}
            y1={0}
            y2={0}
            transform={"rotate(" + -3 * i + ")"}
            stroke="#64a8ff"
            opacity={i % 5 === 0 ? 0.8 : 0.45}
          />
        ))}
        <path
          d="M-18 0H177 M0 0 112 -100.8"
          stroke="#a3acb9"
          strokeWidth="1.4"
        />
        <path
          d="M0 0H159 M0 0 101 -90.94"
          stroke="#64a8ff"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M53 0a53 53 0 0 0-13.6-35.5"
          stroke="#f4f6f9"
          strokeWidth="1.5"
        />
        {[
          [0, 0],
          [159, 0],
          [101, -90.94],
        ].map(([x, y]) => (
          <circle
            key={x}
            cx={x}
            cy={y}
            r="4.8"
            stroke="#64a8ff"
            strokeWidth="2"
            fill="#f4f6f9"
          />
        ))}
        <text
          x="73"
          y="-15"
          fill="#f4f6f9"
          fontSize="17"
          fontWeight="600"
          fontFamily="inherit"
        >
          42°
        </text>
      </g>
    </svg>
  );
}
function FractionDiagram() {
  return (
    <div className="fraction-stack">
      {[1, 2, 3].map((n) => (
        <div className={"fraction-tile fraction-" + n} key={n}>
          <svg viewBox="0 0 68 68" fill="none">
            <circle cx="34" cy="34" r="28" fill="#e8f3ff" />
            {[0, 1, 2, 3].map((i) => (
              <path
                key={i}
                d="M34 34V6a28 28 0 0 1 28 28Z"
                transform={"rotate(" + 90 * i + " 34 34)"}
                fill={i < n ? "#3182f6" : "#e8f3ff"}
                stroke="#ffffff"
                strokeWidth="2"
              />
            ))}
          </svg>
          <span>
            {n}
            <b>⁄</b>4
          </span>
        </div>
      ))}
    </div>
  );
}
function WritingDiagram() {
  return (
    <div className="writing-scene">
      <div className="writing-sheet rear" />
      <div className="writing-sheet">
        <div className="sheet-top">
          <FilePenLine size={14} strokeWidth={1.8} /> Draft
        </div>
        <i />
        <i />
        <i />
        <mark />
        <i />
      </div>
      <span className="annotation">
        <Sparkles size={14} strokeWidth={2} /> Revise
      </span>
    </div>
  );
}
export function TileArt({ kind }: { kind: Tool["art"] }) {
  return (
    <div className={"tile-art " + kind} aria-hidden="true">
      <div className="art-inner">
        {kind === "angle" ? (
          <AngleDiagram />
        ) : kind === "fraction" ? (
          <FractionDiagram />
        ) : kind === "paper" ? (
          <WritingDiagram />
        ) : (
          <Layers3 size={60} strokeWidth={1.5} />
        )}
      </div>
    </div>
  );
}
