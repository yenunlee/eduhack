/** Route helpers for Meno’s adaptive interview, evaluation and results. */

export type Phase = "dialogue" | "matching" | "evaluation" | "follow-up" | "results";

export interface Step {
  phase: Phase;
  /** Zero-based question or follow-up round; 0 for the other steps. */
  index: number;
}

export interface Progress {
  /** How many questions there are, and how many have been answered. */
  questions: number;
  answers: number;
  /** How many follow-up rounds have been said. */
  followUps: number;
}

export const SESSION_ROOT = "/session";
export const SESSION_START = "/session/dialogue/1";
/** Follow-up rounds have routes up to this; it is a limit on URLs, not on patience. */
export const MAX_FOLLOW_UPS = 20;
export const MAX_DIALOGUE_TURNS = 20;

export function pathFor({ phase, index }: Step): string {
  if (phase === "dialogue" || phase === "follow-up") return `${SESSION_ROOT}/${phase}/${index + 1}`;
  return `${SESSION_ROOT}/${phase}`;
}

/** The step a pathname names, or null when it is not a session step. */
export function stepFromPath(pathname: string): Step | null {
  const m = /^\/session\/(dialogue|follow-up)\/(\d+)\/?$/.exec(pathname);
  if (m) {
    const n = Number(m[2]);
    return Number.isSafeInteger(n) && n >= 1 && n <= (m[1] === "dialogue" ? MAX_DIALOGUE_TURNS : MAX_FOLLOW_UPS) ? { phase: m[1] as Phase, index: n - 1 } : null;
  }
  const s = /^\/session\/(matching|evaluation|results)\/?$/.exec(pathname);
  return s ? { phase: s[1] as Phase, index: 0 } : null;
}

const same = (a: Step, b: Step) => a.phase === b.phase && a.index === b.index;

/**
 * Where the session can be when `want` is asked for. Earlier steps are always allowed (going
 * back to say something again); later ones fall back to the first step not yet done.
 */
export function settle(want: Step, p: Progress): Step {
  if (want.phase === "dialogue") return { phase: "dialogue", index: Math.min(want.index, p.answers, p.questions - 1) };
  if (p.answers < p.questions) return { phase: "dialogue", index: Math.min(p.answers, p.questions - 1) };
  if (want.phase === "follow-up") return { phase: "follow-up", index: Math.min(want.index, p.followUps, MAX_FOLLOW_UPS - 1) };
  return want;
}

/** True when the URL already names a step the session can show. */
export function isSettled(want: Step, p: Progress): boolean {
  return same(want, settle(want, p));
}

/** Server-owned conversations cannot rewind by visiting an earlier URL. */
export function settleAdaptive(want: Step, state: { complete: boolean; turn: number; refining: boolean }): Step {
  if (!state.complete) return {
    phase: state.refining ? "follow-up" : "dialogue",
    index: Math.min(Math.max(0, state.turn), (state.refining ? MAX_FOLLOW_UPS : MAX_DIALOGUE_TURNS) - 1),
  };
  if (want.phase === "dialogue" || want.phase === "follow-up") return { phase: "evaluation", index: 0 };
  return want;
}
