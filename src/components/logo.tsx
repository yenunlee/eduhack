import { useId, type CSSProperties } from "react";
import { MARK } from "./logo-paths";

/**
 * The Meno mark: the doubled square from Plato's Meno, hand-traced. With `draw`, each stroke
 * is revealed along its centre line in the order a hand would draw it.
 */
export function Logo({ size = 20, draw = false, className }: { size?: number; draw?: boolean; className?: string }) {
  const id = `mk${useId().replace(/[^\w-]/g, "")}`;
  return (
    <svg
      className={`logo${draw ? " logo-draw" : ""}${className ? ` ${className}` : ""}`}
      viewBox="5 5 90 90"
      width={size}
      height={size}
      aria-hidden
    >
      {draw && (
        <defs>
          {MARK.map((s, k) => (
            <mask key={k} id={`${id}-${k}`} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
              <path className="logo-pen" d={s.c} pathLength={1} style={{ "--k": k } as CSSProperties} />
            </mask>
          ))}
        </defs>
      )}
      {MARK.map((s, k) => (
        <path
          key={k}
          className={s.tone === "ink" ? "logo-ink" : "logo-sun"}
          d={s.d}
          fillRule="evenodd"
          mask={draw ? `url(#${id}-${k})` : undefined}
        />
      ))}
    </svg>
  );
}
