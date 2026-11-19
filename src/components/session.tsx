"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Orb } from "./orb/orb";
import { orb } from "./orb/engine";
import { Hud, Spinner, Words } from "./ui";
import { Matching } from "./matching";
import { Results } from "./results";
import { readAnswer, buildProfile, type Profile, type Signal } from "@/lib/interpret";
import { match, type MatchResult } from "@/lib/match";
import { DEMO_ANSWERS, PROMPTS } from "@/lib/questions";
import { useVoice, type VoiceStatus } from "@/lib/voice";
import { CATALOG } from "@/lib/catalog";

type Phase = "dialogue" | "matching" | "results";

const pad = (n: number) => String(n).padStart(2, "0");
const SILENCE_MS = 1900;
const COMMIT_MS = 1500;

export function Session({
  pillSlot,
  autopilot: startAuto,
  onHome,
  onRestart,
}: {
  pillSlot: HTMLElement | null;
  autopilot: boolean;
  onHome: () => void;
  onRestart: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("dialogue");
  const [qi, setQi] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [heard, setHeard] = useState({ final: "", interim: "" });
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const [auto, setAuto] = useState(startAuto);
  const [committing, setCommitting] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [result, setResult] = useState<{ profile: Profile; match: MatchResult } | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const typingRef = useRef(false);
  const committingRef = useRef(false);

  const voice = useVoice({
    enabled: phase === "dialogue" && !auto,
    onWords: (final, interim) => {
      if (!typingRef.current && !committingRef.current) setHeard({ final, interim });
    },
  });
  const clearVoice = voice.clear;
  const forcedTyping = voice.status === "denied" || voice.status === "unsupported";
  const isTyping = typing || (forcedTyping && !auto);

  const text = isTyping ? draft : `${heard.final} ${heard.interim}`.trim();
  const signals = useMemo(() => readAnswer(text, qi).sort((a, b) => a.at - b.at), [text, qi]);

  const latest = useRef({ text, qi, answers });
  const chipEls = useRef(new Map<string, HTMLElement>());
  const slotEl = useRef<HTMLDivElement>(null);
  const seenChips = useRef(0);

  useEffect(() => {
    latest.current = { text, qi, answers };
    typingRef.current = isTyping;
    committingRef.current = committing;
  });

  // Orb mode follows the phase.
  useEffect(() => {
    if (phase === "dialogue") orb.setMode(committing ? "think" : "listen");
  }, [phase, committing]);

  useEffect(() => {
    orb.setSpace(null);
    orb.setMode("listen");
    return () => {
      orb.setMode("idle");
      orb.setSpace(null);
      orb.setAmplitude(0);
      orb.focusId = null;
      orb.hoverId = null;
    };
  }, []);

  // A ring sweeps through the orb each time a new phrase is captured.
  useEffect(() => {
    if (signals.length > seenChips.current) orb.pulse();
    seenChips.current = signals.length;
  }, [signals.length]);

  const startMatching = useCallback((all: string[]) => {
    const profile = buildProfile(all);
    setResult({ profile, match: match(profile) });
    setPhase("matching");
    orb.setMode("think");
  }, []);

  const commit = useCallback(() => {
    if (committingRef.current) return;
    committingRef.current = true;
    setCommitting(true);
    setCountdown(null);
    orb.pulse();

    // Captured phrases fly into the orb.
    const slot = slotEl.current?.getBoundingClientRect();
    if (slot && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const cx = slot.left + slot.width / 2;
      const cy = slot.top + slot.height / 2;
      [...chipEls.current.values()].forEach((el, n) => {
        const r = el.getBoundingClientRect();
        el.animate(
          [
            { transform: "translate(0,0) scale(1)", opacity: 1, filter: "blur(0px)" },
            { transform: `translate(${cx - (r.left + r.width / 2)}px, ${cy - (r.top + r.height / 2)}px) scale(0.35)`, opacity: 0, filter: "blur(3px)" },
          ],
          { duration: 720, delay: n * 55, easing: "cubic-bezier(0.55, 0, 0.75, 0.2)", fill: "forwards" },
        );
      });
    }

    window.setTimeout(() => {
      const { text: t, qi: q, answers: prev } = latest.current;
      const next = [...prev, t];
      setAnswers(next);
      clearVoice();
      setHeard({ final: "", interim: "" });
      setDraft("");
      committingRef.current = false;
      setCommitting(false);
      if (q + 1 < PROMPTS.length) setQi(q + 1);
      else startMatching(next);
    }, 950);
  }, [startMatching, clearVoice]);

  // Always-on listening: a pause after speaking moves on, unless speech resumes.
  useEffect(() => {
    if (phase !== "dialogue" || auto || isTyping || committing) return;
    let started: number | null = null;
    const id = window.setInterval(() => {
      const now = performance.now();
      const heardAt = voice.heardAt.current;
      const quiet = heardAt > 0 && now - heardAt > SILENCE_MS && voice.level.current < 0.4;
      const enough = latest.current.text.length > 8;
      if (quiet && enough) {
        if (started === null) {
          started = now;
          setCountdown(now);
        } else if (now - started > COMMIT_MS) {
          window.clearInterval(id);
          commit();
        }
      } else if (started !== null) {
        started = null;
        setCountdown(null);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, auto, isTyping, committing, commit, voice.heardAt, voice.level]);

  // Autopilot: speaks the scripted demo answers, word by word, with a synthetic voice envelope.
  useEffect(() => {
    if (!auto || phase !== "dialogue" || committing) return;
    const words = (DEMO_ANSWERS[qi] ?? "").split(" ");
    const timers: number[] = [];
    let at = 1100;
    words.forEach((_, n) => {
      timers.push(
        window.setTimeout(() => {
          setHeard({ final: "", interim: words.slice(0, n + 1).join(" ") });
          orb.setAmplitude(0.35 + Math.random() * 0.45);
        }, at),
      );
      timers.push(window.setTimeout(() => orb.setAmplitude(0.08 + Math.random() * 0.1), at + 120));
      at += 150 + Math.random() * 90 + (/[.,]$/.test(words[n]) ? 260 : 0);
    });
    timers.push(window.setTimeout(() => orb.setAmplitude(0), at));
    timers.push(window.setTimeout(() => commit(), at + 900));
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      orb.setAmplitude(0);
    };
  }, [auto, phase, qi, committing, commit]);

  // Keyboard: Enter commits, D toggles the demo autopilot, Escape leaves.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const inField = (e.target as HTMLElement | null)?.tagName === "INPUT";
      if (e.key === "Escape") onHome();
      if (phase !== "dialogue") return;
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        commit();
      }
      if (!inField && (e.key === "d" || e.key === "D") && !e.metaKey && !e.ctrlKey) setAuto((a) => !a);
      if (!inField && (e.key === "t" || e.key === "T") && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setTyping((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, commit, onHome]);

  const prompt = PROMPTS[qi];
  const label = phase === "dialogue" ? "Dialogue" : phase === "matching" ? "Matching" : "Results";
  const eligible = result ? result.match.ranked.length : CATALOG.length;
  const counter =
    phase === "dialogue" ? `${pad(qi + 1)} / ${pad(PROMPTS.length)}` : phase === "matching" ? `${pad(PROMPTS.length)} / ${pad(PROMPTS.length)}` : `3 of ${eligible}`;

  return (
    <section className="view session" data-phase={phase}>
      <Hud label={label} counter={counter} />
      <div className="orb-slot" ref={slotEl}>
        <Orb className="orb-canvas" interactive={phase === "results"} onHover={setHover} />
      </div>

      {phase === "dialogue" && (
        <div className="dialogue" key={qi}>
          <h1 className="question" aria-live="polite">
            <Words text={prompt.text} out={committing} delay={qi === 0 ? 280 : 60} />
          </h1>
          <p className={`hint ${committing ? "fade-out" : "fade-in"}`}>{prompt.hint}</p>

          <div className={`answer ${committing ? "fade-out" : ""}`}>
            {isTyping ? (
              <input
                className="answer-input"
                autoFocus
                value={draft}
                placeholder="Type your answer, then press Enter"
                onChange={(e) => setDraft(e.target.value)}
                aria-label={prompt.text}
              />
            ) : (
              <p className="transcript" data-empty={!text}>
                {text ? (
                  <>
                    <span className="t-final">{heard.final}</span> <span className="t-interim">{heard.interim}</span>
                  </>
                ) : auto ? (
                  "Autopilot is answering…"
                ) : (
                  <ListeningLabel status={voice.status} />
                )}
              </p>
            )}
            <span className="commit-bar" data-on={countdown !== null}>
              <i key={countdown ?? 0} />
            </span>
          </div>

          <ul className="chips" aria-label="What Meno heard">
            {signals.map((s) => (
              <li
                key={s.key}
                ref={(el) => {
                  if (el) chipEls.current.set(s.key, el);
                  else chipEls.current.delete(s.key);
                }}
                className="chip"
                data-kind={s.kind}
                data-neg={s.weight < 0}
              >
                <ChipText s={s} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {phase === "matching" && result && (
        <Matching
          profile={result.profile}
          result={result.match}
          onSpace={() => {
            orb.setSpace(result.match.space);
            orb.setMode("space");
          }}
          onGates={() => orb.showGates()}
          onDone={() => setPhase("results")}
        />
      )}

      {phase === "results" && result && <Results profile={result.profile} result={result.match} hover={hover} />}

      {pillSlot &&
        createPortal(
          <SessionPill
            key={phase}
            phase={phase}
            status={voice.status}
            auto={auto}
            typing={isTyping}
            forcedTyping={forcedTyping}
            level={voice.level}
            onType={() => setTyping((v) => !v)}
            onNext={commit}
            onAuto={() => setAuto((a) => !a)}
            onHome={onHome}
            onRestart={onRestart}
          />,
          pillSlot,
        )}
    </section>
  );
}

function ListeningLabel({ status }: { status: VoiceStatus }) {
  if (status === "starting" || status === "off") return <>Waking the microphone…</>;
  return <>Listening. Take your time.</>;
}

function ChipText({ s }: { s: Signal }) {
  if (s.kind === "dim") {
    return (
      <>
        <span>{s.label}</span>
        <span className="chip-dim">
          {s.weight < 0 ? "↓" : "↑"} {s.dim}
        </span>
      </>
    );
  }
  return <span>{s.label}</span>;
}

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

function SessionPill({
  phase,
  status,
  auto,
  typing,
  forcedTyping,
  level,
  onType,
  onNext,
  onAuto,
  onHome,
  onRestart,
}: {
  phase: Phase;
  status: VoiceStatus;
  auto: boolean;
  typing: boolean;
  forcedTyping: boolean;
  level: React.RefObject<number>;
  onType: () => void;
  onNext: () => void;
  onAuto: () => void;
  onHome: () => void;
  onRestart: () => void;
}) {
  if (phase === "matching") {
    return (
      <div className="pill-row pill-swap">
        <span className="pill-status">
          <Spinner />
          Matching your classroom
        </span>
      </div>
    );
  }
  if (phase === "results") {
    return (
      <div className="pill-row pill-swap">
        <button className="pill-btn pill-btn-solid" onClick={onRestart}>
          New dialogue
        </button>
        <button className="pill-btn" onClick={onHome}>
          Meno
        </button>
      </div>
    );
  }
  const live = status === "listening" && !auto;
  return (
    <div className="pill-row pill-swap">
      <span className="pill-status" data-live={live}>
        {auto ? (
          <>
            <span className="auto-dot" aria-hidden />
            Autopilot
          </>
        ) : forcedTyping ? (
          <>Mic unavailable · typing</>
        ) : (
          <>
            <LevelMeter level={level} />
            {status === "listening" ? "Listening" : "Starting"}
          </>
        )}
      </span>
      {!forcedTyping && !auto && (
        <button className="pill-btn" onClick={onType} aria-pressed={typing}>
          {typing ? "Speak" : "Type"}
        </button>
      )}
      <button className="pill-btn" onClick={onAuto} aria-pressed={auto} title="Demo autopilot (D)">
        {auto ? "Stop demo" : "Demo"}
      </button>
      <button className="pill-btn pill-btn-solid" onClick={onNext}>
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
