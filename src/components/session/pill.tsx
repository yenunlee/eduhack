"use client";

import { useEffect, useRef } from "react";
import { Spinner } from "../ui";
import type { Phase } from "@/lib/flow";
import type { VoiceStatus } from "@/lib/voice";

/** The session's half of the floating pill: status and controls for the current phase. */

function LevelMeter({ level }: { level: React.RefObject<number> }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    const bars = ref.current?.children;
    const tick = (now: number) => {
      if (bars) {
        for (let i = 0; i < bars.length; i++) {
          const wobble = 0.55 + 0.45 * Math.sin(now / 90 + i * 1.7);
          const h = 0.18 + Math.min(1, (level.current ?? 0) * 1.4) * wobble * 0.82;
          (bars[i] as HTMLElement).style.transform = `scaleY(${h.toFixed(3)})`;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [level]);
  return (
    <span className="meter" ref={ref} aria-hidden>
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

export function SessionPill({
  phase,
  status,
  auto,
  demo,
  busy,
  canSubmit,
  hasResults,
  error,
  typing,
  forcedTyping,
  level,
  onType,
  onNext,
  onAuto,
  onHome,
  onRestart,
  onTalk,
  onToResults,
}: {
  phase: Phase;
  status: VoiceStatus;
  auto: boolean;
  demo: boolean;
  busy: boolean;
  canSubmit: boolean;
  hasResults: boolean;
  error: boolean;
  typing: boolean;
  forcedTyping: boolean;
  level: React.RefObject<number>;
  onType: () => void;
  onNext: () => void;
  onAuto: () => void;
  onHome: () => void;
  onRestart: () => void;
  onTalk: () => void;
  onToResults: () => void;
}) {
  if (phase === "evaluation") {
    return (
      <div className="pill-row pill-swap">
        <button className="pill-btn" onClick={onTalk} disabled={busy || error} title="Something off? Tell Meno">
          Talk it through
        </button>
        <button className="pill-btn pill-btn-solid" onClick={onToResults} disabled={busy || error || !hasResults}>
          See the tools <span aria-hidden>→</span>
        </button>
        <button className="pill-btn pill-icon" onClick={onHome} aria-label="End dialogue">
          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden>
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    );
  }
  if (phase === "matching") {
    return (
      <div className="pill-row pill-swap">
        <span className="pill-status">
          {!error && <Spinner />}
          {error ? "Matching paused" : "Matching your classroom"}
        </span>
      </div>
    );
  }
  if (phase === "results") {
    return (
      <div className="pill-row pill-swap">
        <button className="pill-btn" onClick={onTalk} disabled={busy || error}>Talk it through</button>
        <button className="pill-btn pill-btn-solid" onClick={onRestart} disabled={busy}>
          New dialogue
        </button>
        <button className="pill-btn" onClick={onHome}>
          Meno
        </button>
      </div>
    );
  }
  const live = status === "listening" && !auto && !typing && !busy && !error;
  return (
    <div className="pill-row pill-swap">
      <span className="pill-status" data-live={live}>
        {busy ? (<><Spinner /> Thinking…</>) : error ? (<>Answer kept</>) : auto ? (
          <>
            <span className="auto-dot" aria-hidden />
            Demo autopilot
          </>
        ) : typing || forcedTyping ? (
          <>{forcedTyping ? "Mic unavailable · typing" : "Typing"}</>
        ) : (
          <>
            <LevelMeter level={level} />
            {status === "listening" ? "Listening" : "Starting"}
          </>
        )}
      </span>
      {!forcedTyping && !auto && (
        <button className="pill-btn" onClick={onType} disabled={busy} aria-pressed={typing}>
          {typing ? "Speak" : "Type"}
        </button>
      )}
      <button className="pill-btn" onClick={onAuto} disabled={busy} aria-pressed={auto} title="Demo autopilot (D)">
        {auto ? "Pause demo" : demo ? "Play demo" : "Demo"}
      </button>
      <button className="pill-btn pill-btn-solid" onClick={onNext} disabled={busy || !canSubmit}>
        Next <span aria-hidden>→</span>
      </button>
      <button className="pill-btn pill-icon" onClick={onHome} aria-label="End dialogue">
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden>
          <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
