"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Orb } from "../orb/orb";
import { orb } from "../orb/engine";
import { useStage } from "../stage";
import { CtaButton, Hud, Words } from "../ui";
import { saveReview } from "./store";
import { CATEGORIES, type Tool } from "@/lib/catalog";
import {
  MY_TOOLS,
  REVIEW_FOLLOW_UP,
  classroomPrompts,
  demoReview,
  educatorPrompts,
  quantifyReview,
  readReview,
  type Audience,
} from "@/lib/reviews";
import { useVoice } from "@/lib/voice";
import "./reviews.css";

/**
 * A review is a conversation, in the same voice interface as the dialogue: a few open questions,
 * answered aloud. Meno then reads the review onto the evaluation criteria and shows the score it
 * gives, with the reviewer's own words behind each part. The reviewer never picks a number.
 */

const pad = (n: number) => String(n).padStart(2, "0");
const SILENCE_MS = 1900;
const COMMIT_MS = 1500;
const EMPTY = { final: "", interim: "" };

type Stage = "asking" | "reading" | "result";

export function ReviewFlow({ tool, audience, back }: { tool: Tool; audience: Audience; back: string }) {
  const router = useRouter();
  const { pillSlot } = useStage();
  const base = useMemo(() => (audience === "classroom" ? classroomPrompts(tool) : educatorPrompts(tool)), [tool, audience]);
  const [extra, setExtra] = useState(0);
  const prompts = useMemo(() => [...base, ...Array.from({ length: extra }, () => REVIEW_FOLLOW_UP)], [base, extra]);
  const [answers, setAnswers] = useState<string[]>([]);
  const [stage, setStage] = useState<Stage>("asking");
  const [heard, setHeard] = useState(EMPTY);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const [auto, setAuto] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const busy = useRef(false);
  const slotEl = useRef<HTMLDivElement>(null);
  const sectionEl = useRef<HTMLElement>(null);
  const i = Math.min(answers.length, prompts.length - 1);
  const prompt = prompts[i];
  const weeks = audience === "classroom" ? (MY_TOOLS.find((u) => u.toolId === tool.id)?.weeks ?? null) : null;

  // ?demo starts the autopilot, as in the dialogue.
  useEffect(() => {
    queueMicrotask(() => {
      if (new URLSearchParams(window.location.search).has("demo")) setAuto(true);
    });
  }, []);

  const voice = useVoice({
    enabled: stage === "asking" && !auto,
    onWords: (final, interim) => {
      if (!busy.current && !typing) setHeard({ final, interim });
    },
  });
  const clearVoice = voice.clear;
  const forcedTyping = voice.status === "denied" || voice.status === "unsupported";
  const isTyping = typing || (forcedTyping && !auto);
  const text = isTyping ? draft : `${heard.final} ${heard.interim}`.trim();
  const cues = useMemo(() => readReview(text), [text]);
  const result = useMemo(() => (stage === "result" ? quantifyReview(tool, answers, audience) : null), [stage, tool, answers, audience]);

  const latest = useRef({ text, answers, prompts });
  useEffect(() => {
    latest.current = { text, answers, prompts };
  });

  // The orb listens while asking, thinks while reading the review, rests on the result.
  useEffect(() => {
    orb.setSpace(null);
    return () => {
      orb.setMode("idle");
      orb.setAmplitude(0);
    };
  }, []);
  useEffect(() => {
    orb.setMode(stage === "result" ? "idle" : stage === "reading" || committing ? "think" : "listen");
  }, [stage, committing]);
  const seen = useRef(0);
  useEffect(() => {
    if (cues.length > seen.current) orb.pulse();
    seen.current = cues.length;
  }, [cues.length]);

  const commit = useCallback(() => {
    if (busy.current) return;
    busy.current = true;
    setCommitting(true);
    setCountdown(null);
    orb.pulse();
    const slot = slotEl.current?.getBoundingClientRect();
    if (slot && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const cx = slot.left + slot.width / 2;
      const cy = slot.top + slot.height / 2;
      sectionEl.current?.querySelectorAll<HTMLElement>(".chips .chip").forEach((el, n) => {
        const r = el.getBoundingClientRect();
        el.animate(
          [
            { transform: "translate(0,0) scale(1)", opacity: 1 },
            { transform: `translate(${cx - (r.left + r.width / 2)}px, ${cy - (r.top + r.height / 2)}px) scale(0.35)`, opacity: 0 },
          ],
          { duration: 720, delay: n * 55, easing: "cubic-bezier(0.55, 0, 0.75, 0.2)", fill: "forwards" },
        );
      });
    }
    window.setTimeout(() => {
      const { text: t, answers: prev, prompts: all } = latest.current;
      const next = [...prev, t];
      clearVoice();
      setHeard(EMPTY);
      setDraft("");
      setAnswers(next);
      setCommitting(false);
      busy.current = false;
      if (next.length >= all.length) {
        setStage("reading");
        window.setTimeout(() => setStage("result"), 1400);
      }
    }, 950);
  }, [clearVoice]);

  // A pause after speaking moves on, unless speech resumes.
  useEffect(() => {
    if (stage !== "asking" || auto || isTyping || committing) return;
    let started: number | null = null;
    const id = window.setInterval(() => {
      const now = performance.now();
      const quiet = voice.heardAt.current > 0 && now - voice.heardAt.current > SILENCE_MS && voice.level.current < 0.4;
      if (quiet && latest.current.text.length > 8) {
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
  }, [stage, auto, isTyping, committing, commit, voice.heardAt, voice.level]);

  // Autopilot: speaks a scripted review, word by word.
  useEffect(() => {
    if (!auto || stage !== "asking" || committing) return;
    const script = demoReview(tool, audience)[answers.length];
    if (!script) return;
    const words = script.split(" ");
    const timers: number[] = [];
    let at = 1000;
    words.forEach((_, n) => {
      timers.push(
        window.setTimeout(() => {
          setHeard({ final: "", interim: words.slice(0, n + 1).join(" ") });
          orb.setAmplitude(0.35 + Math.random() * 0.4);
        }, at),
      );
      timers.push(window.setTimeout(() => orb.setAmplitude(0.1), at + 120));
      at += 140 + Math.random() * 80 + (/[.,;]$/.test(words[n]) ? 240 : 0);
    });
    timers.push(window.setTimeout(() => orb.setAmplitude(0), at));
    timers.push(window.setTimeout(() => commit(), at + 800));
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      orb.setAmplitude(0);
    };
  }, [auto, stage, committing, answers.length, tool, audience, commit]);

  const leave = useCallback(() => router.push(back), [router, back]);
  const talkMore = () => {
    setExtra((n) => n + 1);
    setStage("asking");
  };
  const publish = () => {
    if (!result || result.score === null) return;
    saveReview({ toolId: tool.id, audience, score: result.score, weeks, at: Date.now() });
    router.push(back);
  };

  // Keyboard: Enter moves on, D toggles the autopilot, T typing, Escape leaves.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const inField = (e.target as HTMLElement | null)?.tagName === "INPUT";
      if (e.key === "Escape") leave();
      if (stage !== "asking") return;
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        commit();
      }
      if (!inField && !e.metaKey && !e.ctrlKey && (e.key === "d" || e.key === "D")) setAuto((a) => !a);
      if (!inField && !e.metaKey && !e.ctrlKey && (e.key === "t" || e.key === "T")) {
        e.preventDefault();
        setTyping((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage, commit, leave]);

  const category = CATEGORIES[tool.category];
  const counter = stage === "asking" ? `${pad(i + 1)} / ${pad(prompts.length)}` : audience === "classroom" ? "Teacher review" : "Educator review";

  return (
    <section className="view session review" data-phase={stage === "result" ? "review-result" : "dialogue"} ref={sectionEl}>
      <Hud label={`Review · ${tool.name}`} counter={counter} />
      <div className="orb-slot" ref={slotEl}>
        <Orb className="orb-canvas" />
      </div>

      {stage === "asking" && (
        <div className="dialogue" key={`q${answers.length}`}>
          <h1 className="question" aria-live="polite">
            <Words text={prompt.text} out={committing} delay={answers.length === 0 ? 280 : 60} />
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
                ) : voice.status === "listening" ? (
                  "Listening. Take your time."
                ) : (
                  "Waking the microphone…"
                )}
              </p>
            )}
            <span className="commit-bar" data-on={countdown !== null}>
              <i key={countdown ?? 0} />
            </span>
          </div>
          <ul className="chips" aria-label="What Meno heard">
            {cues.map((c) => (
              <li key={c.key} className="chip" data-neg={c.weight < 0}>
                <span>{c.label}</span>
                <span className="chip-dim">
                  {c.weight < 0 ? "↓" : "↑"} {c.criterion}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {stage === "reading" && (
        <div className="dialogue">
          <p className="hint fade-in">Reading your review against what matters for {category.phrase}…</p>
        </div>
      )}

      {stage === "result" && result && (
        <div className="dialogue rv-result">
          <p className="rv-kicker mono">{result.score === null ? "Meno needs a little more" : "Meno reads your review as"}</p>
          {result.score !== null ? (
            <p className="rv-score" aria-label={`${result.score} out of 100`}>
              {result.score}
              <small>of 100</small>
            </p>
          ) : (
            <p className="rv-note">Your review spoke to too little of what matters for {category.phrase} to score it fairly.</p>
          )}
          {result.criteria.length > 0 && (
            <>
              <p className="rv-note">
                From {result.criteria.length} criteri{result.criteria.length === 1 ? "on" : "a"}, {Math.round(result.coverage * 100)}% of what matters for {category.phrase}.
                {weeks !== null && ` After ${weeks} weeks of use, it carries ${weeks >= 12 ? "full" : "partial"} weight.`}
              </p>
              <ol className="rv-criteria">
                {result.criteria.map((c, k) => (
                  <li key={c.id} style={{ "--k": k } as CSSProperties}>
                    <span className="mono rv-id">{c.id}</span>
                    <span className="rv-name">{c.name}</span>
                    <span className="rv-bar">
                      <i style={{ "--w": c.score / 100 } as CSSProperties} data-low={c.score < 50 || undefined} />
                    </span>
                    <span className="mono rv-val">{c.score}</span>
                    <span className="rv-quote">“{c.quote}”</span>
                  </li>
                ))}
              </ol>
            </>
          )}
          <div className="rv-actions">
            {result.score !== null && (
              <CtaButton variant="primary" onClick={publish}>
                Publish review
              </CtaButton>
            )}
            <CtaButton variant={result.score === null ? "primary" : "ghost"} onClick={talkMore}>
              Talk it through
            </CtaButton>
          </div>
        </div>
      )}

      {pillSlot &&
        createPortal(
          <div className="pill-row pill-swap review-pill" key={stage}>
            {stage === "asking" ? (
              <>
                <span className="pill-status" data-live={voice.status === "listening" && !auto}>
                  {auto ? (
                    <>
                      <span className="auto-dot" aria-hidden />
                      Autopilot
                    </>
                  ) : forcedTyping ? (
                    <>Mic unavailable · typing</>
                  ) : (
                    <>{voice.status === "listening" ? "Listening" : "Starting"}</>
                  )}
                </span>
                {!forcedTyping && !auto && (
                  <button className="pill-btn" onClick={() => setTyping((v) => !v)} aria-pressed={typing}>
                    {typing ? "Speak" : "Type"}
                  </button>
                )}
                <button className="pill-btn" onClick={() => setAuto((a) => !a)} aria-pressed={auto} title="Demo autopilot (D)">
                  {auto ? "Pause demo" : "Play demo"}
                </button>
                <button className="pill-btn pill-btn-solid" onClick={commit}>
                  Next <span aria-hidden>→</span>
                </button>
              </>
            ) : (
              <span className="pill-status">{stage === "reading" ? "Reading your review" : audience === "classroom" ? "Teacher review" : "Educator review"}</span>
            )}
            <button className="pill-btn pill-icon" onClick={leave} aria-label="Leave the review">
              <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden>
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </button>
          </div>,
          pillSlot,
        )}
    </section>
  );
}
