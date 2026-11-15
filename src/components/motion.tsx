import { ArrowUpRight } from "lucide-react";
import type { CSSProperties } from "react";
export function RollLabel({ children }: { children: string }) {
  const letters = Array.from(children).map((letter, i) => (
    <i key={i} style={{ "--i": i } as CSSProperties}>
      {letter}
    </i>
  ));
  return (
    <>
      <span className="sr-only">{children}</span>
      <span className="roll" aria-hidden="true">
        <span>{letters}</span>
        <span>{letters}</span>
      </span>
    </>
  );
}
export function CornerArrow() {
  return (
    <span className="corner-arrow" aria-hidden="true">
      <ArrowUpRight />
      <ArrowUpRight />
    </span>
  );
}
