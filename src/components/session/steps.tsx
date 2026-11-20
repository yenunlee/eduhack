"use client";

import { useEffect } from "react";
import { Matching } from "../matching";
import { Results } from "../results";
import { Words } from "../ui";
import { SessionFailure, useSession } from "./shell";
import type { Signal } from "@/lib/interpret";
import type { Phase } from "@/lib/flow";
import type { VoiceStatus } from "@/lib/voice";

/**
 * One view per product route. The shell above keeps the conversation and the chrome; each
 * step only draws its own part, so a failure in one step stays inside that step's boundary.
 */

/** ?fixture=error: throw inside the step, to exercise the route's error boundary. */
function useFixtureFailure(phase: Phase) {
  const { failing } = useSession();
  if (failing === phase) throw new Error(`Fixture: the ${phase} step failed on purpose.`);
}

/** A question and the live answer: adaptive questions and refinements after the evaluation. */
export function DialogueStep({ phase, index }: { phase: "dialogue" | "follow-up"; index: number }) {
  useFixtureFailure(phase);
  const s = useSession();
  const { prompt } = s;
  const committing = s.committing === `${phase}:${index}`;
  // The demo's hints are instructions for typing it by hand; Play demo answers for you (D-052, D-055).
  const hint = s.demo ? "" : prompt.hint;

  return (
    <div className="dialogue" data-kind={phase}>
      <h1 className="question" aria-live="polite">
        <Words key={`${prompt.text}:${committing}`} text={prompt.text} out={committing} delay={index === 0 ? 280 : 60} />
      </h1>
      <p className={`hint ${committing ? "fade-out" : "fade-in"}`}>{hint}</p>

      <div className="answer">
        {s.isTyping ? (
          <textarea
            className="answer-input"
            autoFocus
            rows={2}
            disabled={s.busy}
            maxLength={4000}
            value={s.draft}
            placeholder="Type your answer, then press Enter"
            onChange={(e) => s.setDraft(e.target.value)}
            aria-label={prompt.text}
          />
        ) : (
          <p className="transcript" data-empty={!s.text}>
            {s.text ? (
              <>
                <span className="t-final">{s.heard.final}</span> <span className="t-interim">{s.heard.interim}</span>
              </>
            ) : s.auto ? (
              "Demo autopilot is answering…"
            ) : (
              <ListeningLabel status={s.voiceStatus} />
            )}
          </p>
        )}
        <span className="commit-bar" data-on={s.countdown !== null}>
          <i key={s.countdown ?? 0} />
        </span>
      </div>

      {s.busy && <p className="session-status mono" role="status">Considering your answer…</p>}
      <SessionFailure />
      {!s.demo && s.assessment?.summary && <p className="session-summary">{s.assessment.summary}</p>}
      <ul className="chips" aria-label="Needs identified so far">
        {s.signals.map((sig) => (
          <li key={sig.key} className="chip" data-kind={sig.kind} data-neg={sig.weight < 0}>
            <ChipText s={sig} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MatchingStep() {
  useFixtureFailure("matching");
  const s = useSession();
  if (!s.result) return null;
  return <Matching profile={s.result.profile} result={s.result.match} onSpace={s.onSpace} onGates={s.onGates} onDone={s.onMatched} />;
}

export function ResultsStep() {
  useFixtureFailure("results");
  const s = useSession();
  const { onSpace } = s;
  // Refresh the orb when topK or a refined profile changes the result, too.
  useEffect(() => {
    onSpace();
  }, [onSpace]);
  if (!s.result) return null;
  return <Results profile={s.result.profile} result={s.result.match} hover={s.hover} assessment={s.assessment} topK={s.topK} onTopK={s.setTopK} busy={s.busy} />;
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
