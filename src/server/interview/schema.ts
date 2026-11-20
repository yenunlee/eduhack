import { CATEGORIES, type CategoryId, type Subject } from "../../lib/catalog";
import { DIMS } from "../../lib/dimensions";
import type { ConstraintId, Profile } from "../../lib/interpret";
import type { InterviewAssessment, InterviewMessage } from "../../lib/interview-contract";
import { invalidOutput } from "./errors";

export const CONSTRAINTS: ConstraintId[] = ["fewLogins", "sharedDevices", "avoidAI", "welcomeAI", "privacy", "quickSetup", "lowCost"];
const SUBJECTS: Subject[] = ["any", "science", "maths", "english", "languages", "computing", "humanities", "arts"];
export interface InterviewContext {
  ages: Profile["ages"]; ageLabel: string | null; subject: Profile["subject"]; size: number | null;
  constraints: ConstraintId[]; needs: string[]; contextLabel: string;
  /** Verbatim supporting user words. No classroom facts may be invented. */
  evidence: string[];
  constraintsChecked: boolean;
}
export interface ModelTurn {
  outcome: "interviewing" | "ready" | "unsupported";
  question: { text: string; hint: string } | null;
  assessment: InterviewAssessment;
  categoryEvidence: string[];
  context: InterviewContext;
}
// Pattern is in the documented Structured Outputs subset, including bounded string lengths.
const text = (max: number, min = 1) => ({ type: "string", pattern: `^[\\s\\S]{${min},${max}}$` });
const str = text(800);
const num = { type: "number", minimum: 0, maximum: 1 };
const nullable = (schema: object) => ({ anyOf: [schema, { type: "null" }] });
const array = (items: object, maxItems: number, minItems = 0) => ({ type: "array", items, maxItems, minItems });
const obj = (properties: Record<string, object>) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
const QUESTION_SCHEMA = obj({ text: text(600), hint: text(600, 0) });
export const TURN_SCHEMA = obj({
  outcome: { type: "string", enum: ["interviewing", "ready", "unsupported"] },
  question: nullable(QUESTION_SCHEMA),
  assessment: obj({
    category: nullable({ type: "string", enum: Object.keys(CATEGORIES) }), categoryConfidence: num,
    dimensions: array(obj({ id: { type: "string", enum: DIMS }, value: nullable(num), confidence: num, evidence: array(str, 3) }), 10, 10),
    missing: array(str, 12), summary: text(2000),
  }),
  categoryEvidence: array(str, 3),
  context: obj({
    ages: nullable(array({ type: "integer", minimum: 0, maximum: 100 }, 2, 2)),
    ageLabel: nullable(text(100)), subject: nullable(obj({ label: text(100), group: { type: "string", enum: SUBJECTS } })),
    size: nullable({ type: "integer", minimum: 1, maximum: 10000 }),
    constraints: array({ type: "string", enum: CONSTRAINTS }, 7), needs: array(str, 10), contextLabel: text(160),
    evidence: array(str, 10), constraintsChecked: { type: "boolean" },
  }),
});
/** Reopening without new evidence must ask a generated question, even when the prior turn was ready. */
export const REOPEN_TURN_SCHEMA = {
  ...TURN_SCHEMA,
  properties: {
    ...TURN_SCHEMA.properties,
    outcome: { type: "string", enum: ["interviewing"] },
    question: QUESTION_SCHEMA,
  },
};

function assert(condition: unknown, path = "response", rule = "schema"): asserts condition { if (!condition) throw invalidOutput(path, rule); }
function record(value: unknown, keys: string[], path: string): Record<string, unknown> {
  assert(value !== null && typeof value === "object" && !Array.isArray(value), path, "object");
  const r = value as Record<string, unknown>;
  assert(Object.keys(r).length === keys.length && keys.every(k => Object.hasOwn(r, k)), path, "exact_keys");
  return r;
}
function string(value: unknown, path: string, max = 800, empty = false): asserts value is string { assert(typeof value === "string" && value.length <= max && (empty || value.trim().length > 0), path, "bounded_string"); }
function score(value: unknown, path: string): asserts value is number { assert(typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1, path, "score_0_to_1"); }
function strings(value: unknown, max: number, path: string): asserts value is string[] { assert(Array.isArray(value) && value.length <= max, path, "bounded_array"); value.forEach((v, i) => string(v, `${path}[${i}]`)); }
function evidence(value: unknown, transcript: InterviewMessage[], max: number, path: string): asserts value is string[] {
  strings(value, max, path);
  const isUserSubstring = (quote: string) => quote.trim().length > 0 && transcript.some(m => m.role === "user" && m.content.includes(quote));
  const quotePairs = [["\"", "\""], ["'", "'"], ["“", "”"], ["‘", "’"]];
  const normalized = value.map(quote => {
    // Genuine quoted user words take precedence over removing model-added punctuation.
    if (isUserSubstring(quote)) return quote;
    const inner = quote.slice(1, -1);
    const wrapped = quotePairs.some(([open, close]) => quote.startsWith(open) && quote.endsWith(close));
    return wrapped && isUserSubstring(inner) ? inner : quote;
  });
  assert(normalized.every(isUserSubstring), path, "verbatim_user_quote");
  // Normalize only after every item verifies, and never unwrap recursively or alter interior text.
  value.splice(0, value.length, ...normalized);
}
/**
 * When a live interview may finish: the gates (ages, subject, every practical restriction) are covered and enough
 * dimensions are known to make the fit meaningful. After `relaxAfterAnswers` answers the metric floor is waived so a
 * teacher who cannot answer more is never trapped; the gates still have to be covered.
 */
export const READINESS = Object.freeze({ minKnownNeeds: 6, minPositiveNeeds: 2, minConfidence: 0.5, relaxAfterAnswers: 14 });
export function readinessGap(t: ModelTurn, answers: number): string | null {
  const c = t.context;
  if (c.ages === null) return "ages_known";
  if (c.subject === null) return "subject_known";
  if (!c.constraintsChecked) return "constraints_covered";
  const known = t.assessment.dimensions.filter(d => d.value !== null && d.confidence >= READINESS.minConfidence);
  const positive = known.filter(d => (d.value ?? 0) > 0);
  if (answers < READINESS.relaxAfterAnswers && (known.length < READINESS.minKnownNeeds || positive.length < READINESS.minPositiveNeeds)) return "needs_covered";
  return null;
}
/** Schema + semantic validation is also applied to fixture/demo providers, never just trusted. `live` adds the stricter finish rule. */
export function validateTurn(value: unknown, transcript: InterviewMessage[], options: { live?: boolean } = {}): ModelTurn {
  const t = record(value, ["outcome", "question", "assessment", "categoryEvidence", "context"], "response");
  assert(["interviewing", "ready", "unsupported"].includes(t.outcome as string), "outcome", "enum");
  if (t.question !== null) {
    const q = record(t.question, ["text", "hint"], "question"); string(q.text, "question.text", 600); string(q.hint, "question.hint", 600, true);
    assert((q.text.match(/\?/g) ?? []).length <= 1, "question.text", "one_question");
  }
  assert((t.outcome === "interviewing") === (t.question !== null), "question", "outcome_consistency");
  const a = record(t.assessment, ["category", "categoryConfidence", "dimensions", "missing", "summary"], "assessment");
  assert(a.category === null || Object.hasOwn(CATEGORIES, a.category as string), "assessment.category", "supported_category"); score(a.categoryConfidence, "assessment.categoryConfidence");
  evidence(t.categoryEvidence, transcript, 3, "categoryEvidence");
  assert(a.category === null ? a.categoryConfidence === 0 && t.categoryEvidence.length === 0 : a.categoryConfidence > 0 && t.categoryEvidence.length > 0, "assessment.category", "confidence_and_evidence");
  assert(Array.isArray(a.dimensions) && a.dimensions.length === DIMS.length, "assessment.dimensions", "ten_dimensions");
  const seen = new Set<string>();
  for (const [i, raw] of a.dimensions.entries()) {
    const path = `assessment.dimensions[${i}]`;
    const d = record(raw, ["id", "value", "confidence", "evidence"], path);
    assert(DIMS.includes(d.id as typeof DIMS[number]) && !seen.has(d.id as string), `${path}.id`, "unique_dimension"); seen.add(d.id as string);
    score(d.confidence, `${path}.confidence`); evidence(d.evidence, transcript, 3, `${path}.evidence`);
    if (d.value === null) assert(d.confidence === 0 && d.evidence.length === 0, path, "unknown_has_zero_confidence_no_evidence");
    else { score(d.value, `${path}.value`); assert(d.confidence > 0 && d.evidence.length > 0, path, "known_has_positive_confidence_and_evidence"); }
  }
  strings(a.missing, 12, "assessment.missing"); string(a.summary, "assessment.summary", 2000);
  const c = record(t.context, ["ages", "ageLabel", "subject", "size", "constraints", "needs", "contextLabel", "evidence", "constraintsChecked"], "context");
  if (c.ages !== null) assert(Array.isArray(c.ages) && c.ages.length === 2 && c.ages.every(n => Number.isInteger(n) && n >= 0 && n <= 100) && c.ages[0] <= c.ages[1], "context.ages", "ordered_age_pair");
  if (c.ageLabel !== null) string(c.ageLabel, "context.ageLabel", 100);
  assert(c.ages !== null || c.ageLabel === null, "context.ageLabel", "age_label_requires_ages");
  if (c.subject !== null) { const s = record(c.subject, ["label", "group"], "context.subject"); string(s.label, "context.subject.label", 100); assert(SUBJECTS.includes(s.group as Subject), "context.subject.group", "enum"); }
  assert(c.size === null || (typeof c.size === "number" && Number.isInteger(c.size) && c.size > 0 && c.size <= 10000), "context.size", "class_size");
  strings(c.constraints, 7, "context.constraints"); assert(c.constraints.every(x => CONSTRAINTS.includes(x as ConstraintId)) && new Set(c.constraints).size === c.constraints.length, "context.constraints", "unique_supported_constraints");
  assert(!(c.constraints.includes("avoidAI") && c.constraints.includes("welcomeAI")), "context.constraints", "no_conflicting_ai_constraints");
  // A display label contains no inferred fact; normalize a blank label rather than rejecting a valid unknown context.
  if (typeof c.contextLabel === "string" && !c.contextLabel.trim()) c.contextLabel = "Your classroom";
  strings(c.needs, 10, "context.needs"); string(c.contextLabel, "context.contextLabel", 160); evidence(c.evidence, transcript, 10, "context.evidence"); assert(typeof c.constraintsChecked === "boolean", "context.constraintsChecked", "boolean");
  if (c.ages !== null || c.subject !== null || c.size !== null || c.constraints.length || c.needs.length || c.constraintsChecked) assert(c.evidence.length > 0, "context.evidence", "context_requires_evidence");
  const result = t as unknown as ModelTurn;
  result.assessment.dimensions.sort((x, y) => DIMS.indexOf(x.id) - DIMS.indexOf(y.id));
  if (result.outcome === "ready") assert(canMakeProfile(result) && c.constraintsChecked && (c.ages !== null || c.subject !== null), "outcome", "ready_requires_category_needs_context_constraints");
  if (result.outcome === "ready" && options.live) {
    const gap = readinessGap(result, transcript.filter(m => m.role === "user").length);
    assert(gap === null, "outcome", `live_ready_requires_${gap}`);
  }
  if (result.outcome === "unsupported") assert(a.category === null && a.missing.length > 0 && transcript.some(m => m.role === "user"), "outcome", "unsupported_requires_null_category_and_reason");
  return result;
}
export function canMakeProfile(t: ModelTurn): boolean {
  return t.assessment.category !== null && t.assessment.categoryConfidence >= 0.6 && t.assessment.dimensions.some(d => d.value !== null && d.value > 0 && d.confidence >= 0.5);
}
export function toProfile(t: ModelTurn, followUps: number, transcript: InterviewMessage[]): Profile | null {
  if (!canMakeProfile(t) || t.outcome === "unsupported") return null;
  const c = t.context;
  return {
    category: t.assessment.category as CategoryId,
    // Zero here masks an unknown contribution; assessment is the source for unknown/known display.
    vector: t.assessment.dimensions.map(d => d.value ?? 0),
    knownDimensions: t.assessment.dimensions.filter(d => d.value !== null).map(d => d.id),
    ages: c.ages, ageLabel: c.ageLabel, subject: c.subject, size: c.size,
    constraints: c.constraints, needs: c.needs, contextLabel: c.contextLabel, followUps,
    signals: t.assessment.dimensions.flatMap(d => d.value === null ? [] : [{
      key: `interview:${d.id}`, kind: "dim" as const, dim: d.id, label: d.id, weight: d.value,
      sentence: d.evidence[0], question: Math.max(0, transcript.filter(m => m.role === "user").findIndex(m => m.content.includes(d.evidence[0]))), at: 0,
    }]),
    quotes: [...new Set(t.assessment.dimensions.filter(d => d.value !== null && d.value > 0).flatMap(d => d.evidence))].slice(0, 2),
  };
}
export function emptyTurn(): ModelTurn {
  return { outcome: "interviewing", question: { text: "What kind of classroom tool are you looking for?", hint: "Describe the task you want it to help with; you do not need to know the category name." },
    assessment: { category: null, categoryConfidence: 0, dimensions: DIMS.map(id => ({ id, value: null, confidence: 0, evidence: [] })), missing: ["Tool category and intended task"], summary: "Let’s start with the kind of tool you need." },
    categoryEvidence: [], context: { ages: null, ageLabel: null, subject: null, size: null, constraints: [], needs: [], contextLabel: "Your classroom", evidence: [], constraintsChecked: false } };
}
