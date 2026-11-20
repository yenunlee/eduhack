import { CATEGORIES } from "./catalog";
import { DIMS, type Dim } from "./dimensions";
import { compareNeeds } from "./compatibility";
import type { Profile } from "./interpret";
import { validateTopK } from "./match";

export interface SearchRequest { profile: Profile; topK?: number; demo?: boolean }
const CONSTRAINTS = ["fewLogins", "sharedDevices", "avoidAI", "welcomeAI", "privacy", "quickSetup", "lowCost"];
const SUBJECTS = ["any", "science", "maths", "english", "languages", "computing", "humanities", "arts"];
function invalid(message: string): never { throw new RangeError(message); }
function object(value: unknown, allowed: string[], required: string[], label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) invalid(`${label} must be an object.`);
  const out = value as Record<string, unknown>;
  if (Object.keys(out).some((key) => !allowed.includes(key)) || required.some((key) => !Object.hasOwn(out, key))) {
    invalid(`${label} has missing or unsupported fields.`);
  }
  return out;
}
function text(value: unknown, label: string, max = 8000): void {
  if (typeof value !== "string" || value.length > max) invalid(`${label} must be a string of at most ${max} characters.`);
}
function strings(value: unknown, label: string): void {
  if (!Array.isArray(value) || value.length > 128) invalid(`${label} must be an array with at most 128 items.`);
  for (const item of value) text(item, label);
}
function number(value: unknown, label: string, min: number, max: number, integer = false): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
    invalid(`${label} must be ${integer ? "an integer" : "a finite number"} from ${min} to ${max}.`);
  }
}
export function parseSearchRequest(value: unknown): SearchRequest {
  const body = object(value, ["profile", "topK", "demo"], ["profile"], "Request");
  if (Object.hasOwn(body, "topK")) validateTopK(body.topK);
  if (Object.hasOwn(body, "demo") && typeof body.demo !== "boolean") invalid("demo must be a boolean.");
  const required = ["vector", "ages", "ageLabel", "subject", "size", "constraints", "needs", "signals", "quotes", "contextLabel", "followUps"];
  const p = object(body.profile, [...required, "category", "knownDimensions"], required, "Profile");
  compareNeeds({ vector: p.vector as number[], knownDimensions: p.knownDimensions as Dim[] | undefined }, DIMS.map(() => 0));
  if (p.knownDimensions !== undefined && p.category === undefined) invalid("Known-needs search requires an explicit supported category.");
  if (Object.hasOwn(p, "category") && (typeof p.category !== "string" || !Object.hasOwn(CATEGORIES, p.category))) invalid("Profile.category is unsupported.");
  if (p.ages !== null) {
    if (!Array.isArray(p.ages) || p.ages.length !== 2) invalid("Profile.ages must be null or a two-number range.");
    number(p.ages[0], "Minimum age", 0, 120);
    number(p.ages[1], "Maximum age", 0, 120);
    if (p.ages[0] > p.ages[1]) invalid("Minimum age must not exceed maximum age.");
  }
  if (p.ageLabel !== null) text(p.ageLabel, "Profile.ageLabel", 300);
  if (p.subject !== null) {
    const subject = object(p.subject, ["label", "group"], ["label", "group"], "Profile.subject");
    text(subject.label, "Subject label", 300);
    if (typeof subject.group !== "string" || !SUBJECTS.includes(subject.group)) invalid("Unsupported subject group.");
  }
  if (p.size !== null) number(p.size, "Profile.size", 1, 10000, true);
  strings(p.constraints, "Profile.constraints");
  if ((p.constraints as string[]).some((c) => !CONSTRAINTS.includes(c)) || new Set(p.constraints as string[]).size !== (p.constraints as string[]).length) invalid("Constraints must be known and unique.");
  strings(p.needs, "Profile.needs"); strings(p.quotes, "Profile.quotes");
  text(p.contextLabel, "Profile.contextLabel", 500);
  number(p.followUps, "Profile.followUps", 0, 10000, true);
  if (!Array.isArray(p.signals) || p.signals.length > 256) invalid("Profile.signals must contain at most 256 items.");
  for (const item of p.signals) {
    const signal = object(item, ["key", "kind", "label", "dim", "constraint", "weight", "sentence", "question", "at"], ["key", "kind", "label", "weight", "sentence", "question", "at"], "Signal");
    text(signal.key, "Signal.key", 300); text(signal.label, "Signal.label", 500); text(signal.sentence, "Signal.sentence");
    if (!["context", "dim", "constraint"].includes(signal.kind as string)) invalid("Unsupported signal kind.");
    if (signal.dim !== undefined && !DIMS.includes(signal.dim as typeof DIMS[number])) invalid("Unsupported signal dimension.");
    if (signal.constraint !== undefined && !CONSTRAINTS.includes(signal.constraint as string)) invalid("Unsupported signal constraint.");
    if (signal.kind === "dim" && signal.dim === undefined) invalid("Dimension signals require a dimension.");
    if (signal.kind === "constraint" && signal.constraint === undefined) invalid("Constraint signals require a constraint.");
    number(signal.weight, "Signal.weight", -100, 100);
    number(signal.question, "Signal.question", 0, 10000, true);
    number(signal.at, "Signal.at", 0, 1000000, true);
  }
  return { profile: p as unknown as Profile, ...(body.topK !== undefined ? { topK: body.topK as number } : {}), ...(body.demo !== undefined ? { demo: body.demo as boolean } : {}) };
}
