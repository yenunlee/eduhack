"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { Orb } from "../orb/orb";
import { orb } from "../orb/engine";
import { useStage } from "../stage";
import { Hud, Spinner } from "../ui";
import { SessionPill } from "./pill";
import type { Profile, Signal } from "@/lib/interpret";
import type { InterviewRequest, InterviewResponse } from "@/lib/interview-contract";
import { claimsFor, type Claim } from "@/lib/heard";
import type { MatchResult } from "@/lib/match";
import { INTERVIEW_DEMO_ANSWERS, demoAnswerFor, demoStep } from "@/lib/questions";
import { DIMENSIONS } from "@/lib/dimensions";
import { useVoice, type VoiceStatus } from "@/lib/voice";
import type { CategoryId } from "@/lib/catalog";
import { CRITERIA, criteriaFor } from "@/lib/criteria";
import { SESSION_START, pathFor, settleAdaptive, stepFromPath, type Phase } from "@/lib/flow";
import { STORAGE_KEY, asFailure, checkedInterview, checkedMatch, postJson, readSavedSession, type RequestFailure } from "./client";

const EMPTY = { final: "", interim: "" };
const MATCHING = pathFor({ phase: "matching", index: 0 });
const EVALUATION = pathFor({ phase: "evaluation", index: 0 });
const RESULTS = pathFor({ phase: "results", index: 0 });
const speaking = (p: Phase) => p === "dialogue" || p === "follow-up";

export interface SessionApi {
  phase: Phase;
  index: number;
  prompt: { text: string; hint: string };
  heard: { final: string; interim: string };
  text: string;
  signals: Signal[];
  draft: string;
  setDraft: (s: string) => void;
  isTyping: boolean;
  auto: boolean;
  demo: boolean;
  busy: boolean;
  error: RequestFailure | null;
  retry: () => void;
  startDemo: () => void;
  restart: () => void;
  voiceStatus: VoiceStatus;
  committing: string | null;
  countdown: number | null;
  claims: Claim[];
  followUps: number;
  lastChange: { from: CategoryId; to: CategoryId } | null;
  result: { profile: Profile; match: MatchResult } | null;
  assessment: InterviewResponse["assessment"] | null;
  topK: number;
  setTopK: (n: number) => void;
  hover: string | null;
  onSpace: () => void;
  onGates: () => void;
  onMatched: () => void;
  onEvaluated: () => void;
  onTalk: () => void;
  failing: Phase | null;
}

const SessionContext = createContext<SessionApi | null>(null);
export function useSession(): SessionApi {
  const api = useContext(SessionContext);
  if (!api) throw new Error("useSession must be used inside the /session layout");
  return api;
}

/** The persistent Meno chrome; questions and completion belong to the interview server. */
/** What the teacher has said so far in this interview. */
const answersIn = (r: InterviewResponse) => r.messages.filter((m) => m.role === "user").map((m) => m.content);

export function SessionShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const stage = useStage();
  const want = useMemo(() => stepFromPath(pathname), [pathname]);
  const phase: Phase = want?.phase ?? "dialogue";
  const index = want?.index ?? 0;
  const [ready, setReady] = useState(false);
  const [response, setResponse] = useState<InterviewResponse | null>(null);
  const responseRef = useRef<InterviewResponse | null>(null);
  const [result, setResult] = useState<SessionApi["result"]>(null);
  const [refining, setRefining] = useState(false);
  const refiningRef = useRef(false);
  const beforeCategory = useRef<CategoryId | null>(null);
  const [lastChange, setLastChange] = useState<SessionApi["lastChange"]>(null);
  const [pending, setPending] = useState<InterviewRequest["action"] | null>(null);
  const inFlight = useRef(false);
  const requestController = useRef<AbortController | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<RequestFailure | null>(null);
  const errorScope = useRef<"interview" | "search">("interview");
  const lastRequest = useRef<{ action: InterviewRequest["action"]; fixture?: boolean }>({ action: "start" });
  const [topK, setTopK] = useState(5);
  const [searchAttempt, setSearchAttempt] = useState(0);
  const [heard, setHeard] = useState(EMPTY);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const [demo, setDemo] = useState(false);
  const demoRef = useRef(false);
  const [auto, setAuto] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [failing, setFailing] = useState<Phase | null>(null);
  const typingRef = useRef(false);
  const busy = pending !== null || searching;
  // One recogniser for the whole dialogue (D-061). Restarting Chrome's speech recognition between
  // questions could leave the next question deaf, so it keeps running while Meno thinks: words heard
  // in flight are ignored below, and clearVoice drops them when the next question arrives.
  const voice = useVoice({
    enabled: ready && speaking(phase) && !auto && !typing,
    onWords: (final, interim) => {
      if (!inFlight.current && !typingRef.current) setHeard({ final, interim });
    },
  });
  const clearVoice = voice.clear;
  const forcedTyping = voice.status === "denied" || voice.status === "unsupported";
  const isTyping = typing || (forcedTyping && !auto);
  const text = isTyping ? draft : `${heard.final} ${heard.interim}`.trim();
  const textRef = useRef(text);
  useEffect(() => { textRef.current = text; typingRef.current = isTyping; });

  const navigate = useCallback((path: string) => {
    // Keep explicit demo mode visible and resumable even when storage is unavailable.
    router.replace(demoRef.current ? `${path}?demo` : path, { scroll: false });
  }, [router]);

  const runInterview = useCallback(async (action: InterviewRequest["action"], answer?: string, fixture = false) => {
    if (inFlight.current) return;
    if (action !== "start" && !responseRef.current) return;
    inFlight.current = true;
    const controller = new AbortController();
    requestController.current = controller;
    setPending(action);
    setError(null);
    setCountdown(null);
    lastRequest.current = { action, fixture };
    errorScope.current = "interview";
    if (answer) { setDraft(answer); setHeard({ final: answer, interim: "" }); }
    if (action === "start") {
      responseRef.current = null;
      setResponse(null);
      setResult(null);
      setSearching(false);
      refiningRef.current = false;
      setRefining(false);
      setLastChange(null);
    }
    try {
      const body: InterviewRequest = action === "start" ? { action, demo: demoRef.current } : {
        action, sessionToken: responseRef.current!.sessionToken, ...(answer ? { answer } : {}),
      };
      let next = checkedInterview(await postJson("/api/interview", body, controller.signal));
      // Deep-link fixtures run the very same demo endpoint, and never call a live provider.
      if (fixture && next.provider === "demo") {
        for (let n = 0; !next.complete && n < next.maxTurns; n++) {
          next = checkedInterview(await postJson("/api/interview", {
            action: "answer", sessionToken: next.sessionToken,
            answer: INTERVIEW_DEMO_ANSWERS[Math.min(demoStep(answersIn(next)), INTERVIEW_DEMO_ANSWERS.length - 1)],
          }, controller.signal));
        }
      }
      if (controller.signal.aborted) return;
      if (action === "refine") { refiningRef.current = true; setRefining(true); }
      responseRef.current = next;
      setResponse(next);
      demoRef.current = next.provider === "demo";
      setDemo(demoRef.current);
      clearVoice();
      setHeard(EMPTY);
      setDraft("");
      orb.pulse();
      if (next.complete) {
        setAuto(false);
        if (next.outcome === "unsupported") setResult(null);
        if (beforeCategory.current && next.profile?.category) {
          setLastChange({ from: beforeCategory.current, to: next.profile.category });
        }
        const requested = stepFromPath(window.location.pathname);
        navigate(next.outcome === "unsupported" ? EVALUATION : fixture && requested && ["results", "evaluation"].includes(requested.phase)
          ? pathFor(requested) : refiningRef.current ? EVALUATION : MATCHING);
      } else {
        navigate(pathFor(settleAdaptive({ phase: "dialogue", index: 0 }, {
          complete: false, turn: next.turn, refining: refiningRef.current,
        })));
      }
    } catch (e) {
      if (controller.signal.aborted) return;
      setError(asFailure(e));
      setAuto(false);
      // A failed spoken answer remains editable, with no auto-submit retry loop.
      if (answer) setTyping(true);
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  }, [clearVoice, navigate]);

  useEffect(() => () => requestController.current?.abort(), []);

  // SessionStorage is tab-scoped, versioned and validated before any value enters the UI.
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const q = new URLSearchParams(window.location.search);
      const fixtures = new Set(q.getAll("fixture").flatMap((f) => f.split(",")));
      const explicitDemo = q.has("demo") || fixtures.has("demo");
      if (fixtures.has("error") && process.env.NODE_ENV !== "production") setFailing(stepFromPath(window.location.pathname)?.phase ?? "dialogue");
      let saved = null;
      try { saved = readSavedSession(sessionStorage.getItem(STORAGE_KEY)); } catch { /* storage is optional */ }
      setReady(true);
      if (saved && !fixtures.has("demo") && (!explicitDemo || saved.response.provider === "demo")) {
        responseRef.current = saved.response;
        setResponse(saved.response);
        refiningRef.current = saved.refining;
        setRefining(saved.refining);
        demoRef.current = saved.response.provider === "demo";
        setDemo(demoRef.current);
        setDraft(saved.draft);
        setTyping(Boolean(saved.draft));
        setTopK(saved.topK);
      } else {
        demoRef.current = explicitDemo;
        setDemo(explicitDemo);
        setAuto(q.has("demo") && !fixtures.has("demo"));
        void runInterview("start", undefined, fixtures.has("demo"));
      }
    });
    return () => { cancelled = true; };
  }, [runInterview]);

  useEffect(() => {
    if (!response) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, savedAt: Date.now(), response, refining, draft: text, topK }));
    } catch { /* In-memory conversation still works if browser storage is unavailable. */ }
  }, [response, refining, text, topK]);

  useEffect(() => {
    if (!response?.complete || !response.profile) return;
    const controller = new AbortController();
    const profile = response.profile;
    queueMicrotask(async () => {
      if (controller.signal.aborted) return;
      setSearching(true);
      setError(null);
      try {
        const matched = checkedMatch(await postJson("/api/search", { profile, topK, demo: response.provider === "demo" }, controller.signal));
        if (!controller.signal.aborted && responseRef.current === response) setResult({ profile, match: matched });
      } catch (e) {
        if (!controller.signal.aborted) { errorScope.current = "search"; setError(asFailure(e)); }
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    });
    return () => controller.abort();
  }, [response, topK, searchAttempt]);

  const target = ready && response && want ? settleAdaptive(want, { complete: response.complete, turn: response.turn, refining }) : null;
  const targetPath = target ? pathFor(target) : null;
  const settled = Boolean(target && want && target.phase === want.phase && target.index === want.index);
  useEffect(() => {
    if (targetPath && !settled && !pending) navigate(targetPath);
  }, [targetPath, settled, pending, navigate]);

  const commit = useCallback(() => {
    const current = responseRef.current;
    if (inFlight.current || !current?.question) return;
    // The scripted demo only understands its own answers, so Next always sends the next scripted one.
    if (demoRef.current) { void runInterview("answer", demoAnswerFor(answersIn(current))); return; }
    const answer = textRef.current.trim();
    // Nothing heard: open the text box instead of leaving Next doing nothing (D-061).
    if (!answer) { setDraft(""); setTyping(true); setCountdown(null); return; }
    void runInterview("answer", answer);
  }, [runInterview]);
  const retry = useCallback(() => {
    if (errorScope.current === "search") { setSearchAttempt((n) => n + 1); return; }
    const { action, fixture } = lastRequest.current;
    void runInterview(action, action === "answer" ? textRef.current.trim() : undefined, fixture);
  }, [runInterview]);
  const start = useCallback((asDemo: boolean) => {
    if (inFlight.current) return;
    try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* storage is optional */ }
    demoRef.current = asDemo;
    setDemo(asDemo);
    setAuto(asDemo);
    setDraft("");
    setHeard(EMPTY);
    setFailing(null);
    clearVoice();
    // Apply an explicit mode change before the request, including when starting live fails.
    navigate(SESSION_START);
    void runInterview("start");
  }, [clearVoice, navigate, runInterview]);
  const startDemo = useCallback(() => start(true), [start]);
  const startLive = useCallback(() => start(false), [start]);
  const restart = useCallback(() => stage.restart(() => start(demoRef.current)), [stage, start]);
  const toggleTyping = useCallback(() => {
    if (!isTyping) { setDraft(textRef.current); setAuto(false); }
    else { setHeard({ final: draft, interim: "" }); clearVoice(); }
    setTyping(!isTyping);
    setCountdown(null);
  }, [isTyping, draft, clearVoice]);
  const onAuto = useCallback(() => {
    if (!demoRef.current) startDemo();
    else setAuto((a) => !a);
  }, [startDemo]);
  const home = useCallback(() => { requestController.current?.abort(); stage.goTo("home"); }, [stage]);
  const onMatched = useCallback(() => navigate(EVALUATION), [navigate]);
  const onEvaluated = useCallback(() => { if (!busy && !error && result && response?.outcome === "ready") navigate(RESULTS); }, [busy, error, result, response, navigate]);
  const onTalk = useCallback(() => {
    if (busy || !responseRef.current?.complete) return;
    beforeCategory.current = result?.match.category.id ?? null;
    setLastChange(null);
    // The scripted demo cannot read a free-form correction, so its autopilot answers the follow-up too.
    setAuto(demoRef.current);
    void runInterview("refine");
  }, [busy, result, runInterview]);

  // The existing pause-to-continue voice interaction stops on errors and while requests run.
  useEffect(() => {
    if (!settled || !speaking(phase) || auto || isTyping || busy || error) return;
    let started: number | null = null;
    const timer = window.setInterval(() => {
      const now = performance.now();
      const quiet = voice.heardAt.current > 0 && now - voice.heardAt.current > 1900 && voice.level.current < 0.4;
      if (quiet && textRef.current.length > 8) {
        if (started === null) { started = now; setCountdown(now); }
        else if (now - started > 1500) { window.clearInterval(timer); commit(); }
      } else if (started !== null) { started = null; setCountdown(null); }
    }, 100);
    return () => window.clearInterval(timer);
  }, [settled, phase, auto, isTyping, busy, error, commit, voice.heardAt, voice.level]);

  useEffect(() => {
    if (!demo || !auto || !settled || !response?.question || busy || error) return;
    const script = demoAnswerFor(answersIn(response));
    const words = script.split(" ");
    const timers = words.map((_, n) => window.setTimeout(() => {
      const next = words.slice(0, n + 1).join(" ");
      setHeard({ final: "", interim: next });
      setDraft(next);
      orb.setAmplitude(0.35);
    }, 1100 + n * 180));
    timers.push(window.setTimeout(() => { orb.setAmplitude(0); void runInterview("answer", script); }, 2000 + words.length * 180));
    return () => { timers.forEach(window.clearTimeout); orb.setAmplitude(0); };
  }, [demo, auto, settled, response, busy, error, refining, runInterview]);

  useEffect(() => {
    orb.setSpace(null);
    orb.setMode("listen");
    return () => { orb.setMode("idle"); orb.setSpace(null); orb.setAmplitude(0); orb.focusId = null; orb.hoverId = null; };
  }, []);
  useEffect(() => {
    if (speaking(phase)) { orb.setSpace(null); orb.setMode(busy ? "think" : "listen"); }
  }, [phase, busy]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      const el = e.target as HTMLElement | null;
      const inField = el?.matches("input, textarea, select, button, [contenteditable=true]");
      if (e.key === "Escape") home();
      if (!settled || busy) return;
      if (phase === "evaluation" && e.key === "Enter" && !inField) onEvaluated();
      if (!speaking(phase)) return;
      if (e.key === "Enter" && !e.shiftKey && !el?.matches("button, select")) { e.preventDefault(); commit(); }
      if (!inField && !e.metaKey && !e.ctrlKey) {
        if (e.key.toLowerCase() === "d") onAuto();
        if (e.key.toLowerCase() === "t") { e.preventDefault(); toggleTyping(); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [settled, phase, busy, home, onEvaluated, commit, onAuto, toggleTyping]);

  const onSpace = useCallback(() => {
    if (result) { orb.setSpace(result.match.space); orb.setMode("space"); }
  }, [result]);
  const onGates = useCallback(() => orb.showGates(), []);
  const claims = useMemo(() => result ? claimsFor(result.profile, response?.messages.filter((m) => m.role === "user").map((m) => m.content) ?? []) : [], [result, response]);
  const signals: Signal[] = useMemo(() => response?.assessment.dimensions.filter((d) => d.value !== null && d.value !== 0 && d.evidence.length > 0).map((d) => ({
    key: d.id, kind: "dim", label: DIMENSIONS[d.id].name, dim: d.id, weight: d.value!, sentence: d.evidence[0], question: response.turn, at: 0,
  })) ?? [], [response]);
  const prompt = response?.question ?? { text: "Getting to know your classroom…", hint: "Meno is preparing your first question." };
  const committing = pending === "answer" ? `${phase}:${index}` : null;
  const label = { dialogue: "Dialogue", "follow-up": "Follow-up", matching: "Matching", evaluation: "Evaluation", results: "Results" }[phase];
  const counter = speaking(phase) ? `turn ${String((response?.turn ?? 0) + 1).padStart(2, "0")}`
    : phase === "evaluation" ? `${result ? criteriaFor(result.match.category.id).applied.length : 0} of ${CRITERIA.length} criteria`
      : phase === "results" ? `${result?.match.ranked.length ?? 0} shortlisted` : "Your classroom";
  const api: SessionApi = {
    phase, index, prompt, heard, text, signals, draft, setDraft, isTyping, auto, demo, busy, error, retry, startDemo, restart,
    voiceStatus: voice.status, committing, countdown, claims, followUps: response?.profile?.followUps ?? 0,
    lastChange, result, assessment: response?.assessment ?? null, topK, setTopK, hover, onSpace, onGates,
    onMatched, onEvaluated, onTalk, failing,
  };
  const unsupported = response?.outcome === "unsupported";
  const blocking = !response || (response.outcome === "ready" && (!result || result.profile !== response.profile));
  const showStatus = blocking || (error && !speaking(phase));
  return (
    <SessionContext.Provider value={api}>
      <section className="view session" data-phase={phase} aria-busy={busy}>
        <Hud label={label} counter={counter} />
        <div className="orb-slot"><Orb className="orb-canvas" interactive={phase === "results"} onHover={setHover} /></div>
        {showStatus ? <div className="dialogue step-fault">
          {error ? <SessionFailure /> : <><h1 className="question">{response?.complete ? "Finding your shortlist…" : "Getting to know your classroom…"}</h1>
            <p className="hint" role="status"><Spinner /> {response?.complete ? "Comparing your needs with eligible tools." : demo ? "Starting an illustrative demo." : "Preparing an adaptive question."}</p></>}
        </div> : unsupported ? <div className="dialogue step-fault">
          <h1 className="question">This need is outside our current catalogue.</h1>
          <p className="hint">{response.assessment.summary}</p>
          <div className="check-actions">
            <button className="btn btn-primary" disabled={busy} onClick={onTalk}>Talk it through</button>
            <button className="btn btn-ghost" disabled={busy} onClick={restart}>Start a new dialogue</button>
          </div>
        </div> : settled ? children : null}
        {demo && <div className="session-demo-switch" role="group" aria-label="Demo controls">
          <span className="mono">Demo</span>
          <button type="button" className="pill-btn" disabled={busy} onClick={startLive}>Start live dialogue</button>
        </div>}
        {stage.pillSlot && createPortal(<SessionPill key={phase} phase={phase} status={voice.status} auto={auto} demo={demo}
          busy={busy || blocking} hasResults={Boolean(result) && !unsupported} canSubmit={Boolean(response?.question) && (demo || !isTyping || Boolean(text.trim()))} error={Boolean(error)}
          typing={isTyping} forcedTyping={forcedTyping} level={voice.level} onType={toggleTyping} onNext={commit}
          onAuto={onAuto} onHome={home} onRestart={restart} onTalk={onTalk} onToResults={onEvaluated} />, stage.pillSlot)}
      </section>
    </SessionContext.Provider>
  );
}

export function SessionFailure() {
  const s = useSession();
  if (!s.error) return null;
  const expired = ["SESSION_EXPIRED", "SESSION_COMPLETE", "INVALID_SESSION"].includes(s.error.code);
  return <div className="session-error" role="alert">
    <p>{s.error.message}</p>
    <div className="check-actions">
      {s.error.retryable && <button className="btn btn-primary" disabled={s.busy} onClick={s.retry}>Try again</button>}
      {(expired || !s.error.retryable) && <button className="btn btn-ghost" disabled={s.busy} onClick={s.restart}>Start a new dialogue</button>}
      {!s.demo && <button className="btn btn-ghost" disabled={s.busy} onClick={s.startDemo}>Try explicit demo</button>}
    </div>
  </div>;
}
