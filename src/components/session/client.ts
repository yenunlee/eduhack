import { CATEGORIES } from "../../lib/catalog";
import { DIMS } from "../../lib/dimensions";
import type { InterviewError, InterviewResponse } from "../../lib/interview-contract";
import type { Profile } from "../../lib/interpret";
import type { MatchResult } from "../../lib/match";

export const STORAGE_KEY = "meno.interview.v1";
const TTL_MS = 24 * 60 * 60 * 1000;
const object = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((s) => typeof s === "string");
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const category = (v: unknown) => typeof v === "string" && Object.hasOwn(CATEGORIES, v);
const unit = (v: unknown) => finite(v) && v >= 0 && v <= 1;
const integer = (v: unknown) => Number.isSafeInteger(v) && (v as number) >= 0;
const dimensions = (v: unknown) => strings(v) && v.every((d) => DIMS.includes(d as typeof DIMS[number])) && new Set(v).size === v.length;

function validProfile(v: unknown): v is Profile {
  if (!object(v)) return false;
  return (v.category === undefined || category(v.category)) &&
    Array.isArray(v.vector) && v.vector.length === DIMS.length && v.vector.every((n) => finite(n) && n >= -1 && n <= 1) &&
    (v.knownDimensions === undefined || dimensions(v.knownDimensions)) &&
    (v.ages === null || (Array.isArray(v.ages) && v.ages.length === 2 && v.ages.every(finite))) &&
    (v.ageLabel === null || typeof v.ageLabel === "string") &&
    (v.subject === null || (object(v.subject) && typeof v.subject.label === "string" && typeof v.subject.group === "string")) &&
    (v.size === null || finite(v.size)) && strings(v.constraints) &&
    v.constraints.every((c) => ["fewLogins", "sharedDevices", "avoidAI", "welcomeAI", "privacy", "quickSetup", "lowCost"].includes(c)) &&
    strings(v.needs) && strings(v.quotes) && typeof v.contextLabel === "string" && integer(v.followUps) &&
    Array.isArray(v.signals) && v.signals.every((s) => object(s) && typeof s.key === "string" &&
      ["context", "dim", "constraint"].includes(String(s.kind)) && typeof s.label === "string" &&
      finite(s.weight) && typeof s.sentence === "string" && integer(s.question) && finite(s.at) &&
      (s.dim === undefined || DIMS.includes(s.dim as typeof DIMS[number])));
}

export function isInterviewResponse(v: unknown): v is InterviewResponse {
  if (!object(v) || !object(v.assessment)) return false;
  const a = v.assessment;
  return typeof v.sessionToken === "string" && v.sessionToken.length > 0 && v.sessionToken.length <= 100000 &&
    (v.provider === "openai" || v.provider === "anthropic" || v.provider === "demo") && typeof v.complete === "boolean" &&
    ["interviewing", "ready", "unsupported"].includes(String(v.outcome)) &&
    (v.complete ? v.outcome !== "interviewing" : v.outcome === "interviewing") &&
    integer(v.turn) && integer(v.maxTurns) && (v.maxTurns as number) > 0 &&
    Array.isArray(v.messages) && v.messages.every((m) => object(m) && (m.role === "user" || m.role === "assistant") && typeof m.content === "string") &&
    (v.complete ? v.question === null && (v.outcome === "unsupported" ? v.profile === null && a.category === null : validProfile(v.profile)) : object(v.question) && typeof v.question.text === "string" &&
      v.question.text.trim().length > 0 && typeof v.question.hint === "string" && (v.profile === null || validProfile(v.profile))) &&
    (a.category === null || category(a.category)) && unit(a.categoryConfidence) && typeof a.summary === "string" && strings(a.missing) &&
    Array.isArray(a.dimensions) && a.dimensions.length === DIMS.length &&
    new Set(a.dimensions.map((d) => object(d) ? d.id : null)).size === DIMS.length &&
    a.dimensions.every((d) => object(d) && DIMS.includes(d.id as typeof DIMS[number]) &&
      (d.value === null || (finite(d.value) && d.value >= -1 && d.value <= 1)) && unit(d.confidence) && strings(d.evidence));
}

export interface SavedSession {
  version: 1;
  savedAt: number;
  response: InterviewResponse;
  refining: boolean;
  draft: string;
  topK: number;
}

export function readSavedSession(raw: string | null, now = Date.now()): SavedSession | null {
  if (!raw || raw.length > 1000000) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (!object(v) || v.version !== 1 || !finite(v.savedAt) || v.savedAt > now || now - v.savedAt > TTL_MS ||
      !isInterviewResponse(v.response) || typeof v.refining !== "boolean" || typeof v.draft !== "string" ||
      !integer(v.topK) || (v.topK as number) < 1 || (v.topK as number) > 20) return null;
    return v as unknown as SavedSession;
  } catch { return null; }
}

export class RequestFailure extends Error {
  constructor(public code: string, message: string, public retryable: boolean) { super(message); }
}

export function asFailure(e: unknown): RequestFailure {
  return e instanceof RequestFailure ? e : new RequestFailure("NETWORK_ERROR", "Meno couldn’t reach the server. Your answer is kept; please try again.", true);
}

/** All network calls have a deadline and structured errors; no provider fallback. */
export async function postJson(path: string, body: unknown, signal?: AbortSignal): Promise<unknown> {
  const timeout = AbortSignal.timeout(65000);
  try {
    const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body), signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      if (object(data) && object(data.error) && typeof data.error.message === "string" && typeof data.error.code === "string" && typeof data.error.retryable === "boolean") {
        const { code, message, retryable } = (data as unknown as InterviewError).error;
        throw new RequestFailure(code, message, retryable);
      }
      throw new RequestFailure("ENDPOINT_UNAVAILABLE", "The Meno endpoint is unavailable. Your answer is kept; please try again.", true);
    }
    return data;
  } catch (e) {
    if (timeout.aborted) throw new RequestFailure("REQUEST_TIMEOUT", "That took too long. Your answer is kept; please try again.", true);
    throw e;
  }
}

export function checkedInterview(v: unknown): InterviewResponse {
  if (!isInterviewResponse(v)) throw new RequestFailure("INVALID_RESPONSE", "Meno returned an incomplete interview. Your answer is kept; please try again.", true);
  return v;
}

const validCategory = (v: unknown) => object(v) && category(v.id) &&
  typeof v.name === "string" && typeof v.phrase === "string" && typeof v.blurb === "string";
const vector3 = (v: unknown) => Array.isArray(v) && v.length === 3 && v.every(finite);

export function checkedMatch(v: unknown): MatchResult {
  if (!object(v) || !validCategory(v.category) || !Array.isArray(v.categories) ||
    !v.categories.every((c) => object(c) && validCategory(c.category) && finite(c.cos)) ||
    !Array.isArray(v.ranked) || !Array.isArray(v.gated) || !object(v.space) || !Array.isArray(v.space.tools) ||
    !vector3(v.space.user) || !v.space.tools.every((t) => object(t) && typeof t.id === "string" &&
      typeof t.label === "string" && vector3(t.pos) && finite(t.fit) && finite(t.theta) && integer(t.rank) && typeof t.gated === "boolean") ||
    !object(v.shortlist) || !integer(v.shortlist.eligibleCount) || !integer(v.shortlist.topK) || !integer(v.shortlist.selectedCount) ||
    typeof v.configVersion !== "string" || typeof v.demo !== "boolean" ||
    !object(v.compatibilityModel) || !["known-positive-cosine", "legacy-full-cosine"].includes(String(v.compatibilityModel.method)) ||
    !dimensions(v.compatibilityModel.activeDimensions) || typeof v.compatibilityModel.limitation !== "string" ||
    !v.ranked.every((r) => object(r) && object(r.tool) && typeof r.tool.id === "string" && typeof r.tool.name === "string" &&
      Array.isArray(r.tool.vector) && r.tool.vector.length === DIMS.length && r.tool.vector.every(finite) &&
      finite(r.compatibility) && r.compatibility >= -1 && r.compatibility <= 1 && integer(r.compatibilityRank) && finite(r.theta) &&
      (r.competitiveness === null || finite(r.competitiveness)) &&
      Array.isArray(r.drivers) && r.drivers.every((d) => DIMS.includes(d)) &&
      object(r.eligibility) && strings(r.eligibility.unknowns) &&
      object(r.evaluation) && unit(r.evaluation.evidenceCoverage) && typeof r.evaluation.evidenceStatus === "string" &&
      Array.isArray(r.evaluation.criteria) && r.evaluation.criteria.every((c) => object(c) &&
        typeof c.id === "string" && typeof c.name === "string" && typeof c.applicable === "boolean" &&
        (c.score === null || finite(c.score)) && unit(c.normalizedWeight)))) {
    throw new RequestFailure("INVALID_SEARCH_RESPONSE", "The shortlist couldn’t be read. Please try again.", true);
  }
  return v as unknown as MatchResult;
}
