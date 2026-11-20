"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Spinner } from "./ui";
import type { Profile } from "@/lib/interpret";
import type { MatchResult } from "@/lib/match";
import { DIMS } from "@/lib/dimensions";

const STEP_MS = 1050;

/** The working state: a quiet status card while the orb becomes the fit space. */
export function Matching({
  profile,
  result,
  onSpace,
  onGates,
  onDone,
}: {
  profile: Profile;
  result: MatchResult;
  onSpace: () => void;
  onGates: () => void;
  onDone: () => void;
}) {
  const steps = [
    "Reading your classroom needs and context",
    `Normalizing ${DIMS.length} need and capability dimensions`,
    `Selecting ${result.category.name.toLowerCase()}`,
    `Checking eligibility before shortlisting`,
    `Keeping up to ${result.shortlist.topK} tools by compatibility`,
    "Ordering the shortlist by product competitiveness",
  ];
  const total = steps.length * STEP_MS;
  const [step, setStep] = useState(0);
  const [pct, setPct] = useState(0);
  const cb = useRef({ onSpace, onGates, onDone });

  useEffect(() => {
    cb.current = { onSpace, onGates, onDone };
  });

  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    let last = -1;
    const tick = (now: number) => {
      const t = now - start;
      const s = Math.min(steps.length, Math.floor(t / STEP_MS));
      if (s !== last) {
        last = s;
        setStep(s);
        if (s === 2) cb.current.onSpace();
        if (s === 3) cb.current.onGates();
      }
      setPct(Math.min(100, Math.round((t / total) * 100)));
      if (t < total + 700) raf = requestAnimationFrame(tick);
      else cb.current.onDone();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [steps.length, total]);

  return (
    <div className="matching">
      <div className="status-card enter">
        <div className="status-head mono">
          <span>
            Matching · {profile.contextLabel}
          </span>
          <span>{pct}%</span>
        </div>
        <div className="status-bar">
          <i style={{ transform: `scaleX(${pct / 100})` }} />
        </div>
        <ol className="status-steps">
          {steps.map((label, i) => {
            const state = i < step ? "done" : i === step ? "live" : "next";
            if (i < step - 1 || i > step) return null;
            return (
              <li key={label} data-state={state}>
                {state === "done" ? <Check /> : <Spinner />}
                <span>{label}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
