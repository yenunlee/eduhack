import { CATALOG, CATEGORIES, type Category, type CategoryId, type Tool } from "./catalog";
import { DIMS, DIMENSIONS, assertVector, dot, norm, type Dim, type Vec } from "./dimensions";
import type { Profile } from "./interpret";
import { compareNeeds, COMPATIBILITY_LIMITATION, type CompatibilityModel } from "./compatibility";
import { evaluateProduct, DEFAULT_EVALUATION_CONFIG, validateEvaluationConfig, type EvaluationConfig, type ProductEvaluation } from "./product-evaluation";

export const SEARCH_CONFIG_VERSION = "two-stage-2026-11-19-v2";
export const DEFAULT_TOP_K = 5;
export const MAX_TOP_K = 20;
export interface MatchOptions { topK?: number; demo?: boolean; evaluationConfig?: EvaluationConfig }
export type GateReason = "age" | "generativeAI" | "subject" | "accounts" | "setup" | "cost" | "devices" | "privacy" | "invalidVector" | "noActiveSupport";
export interface Ranked {
  tool: Tool;
  cos: number;
  theta: number;
  /** Legacy alias of compatibility; never multiplied by quality or evidence. */
  fit: number;
  factors: { label: string; value: number }[];
  drivers: Dim[];
  compatibility: number;
  compatibilityRank: number;
  competitiveness: number | null;
  evaluation: ProductEvaluation;
  eligibility: { status: "eligible" | "unknown"; unknowns: string[] };
}
export interface Gated { tool: Tool; reason: GateReason; reasons: GateReason[]; details: string[] }
export type V3 = [number, number, number];
export interface MatchResult {
  category: Category;
  categories: { category: Category; cos: number }[];
  ranked: Ranked[];
  gated: Gated[];
  space: { tools: { id: string; label: string; pos: V3; rank: number; fit: number; theta: number; gated: boolean }[]; user: V3 };
  categorySelection: "explicit" | "inferred" | "fallback";
  shortlist: { topK: number; eligibleCount: number; selectedCount: number; productIds: string[]; order: "compatibility-then-competitiveness" };
  excluded: { tool: Tool; reasons: string[] }[];
  configVersion: string;
  compatibilityModel: CompatibilityModel;
  demo: boolean;
}

export function validateTopK(value: unknown): asserts value is number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > MAX_TOP_K) {
    throw new RangeError(`topK must be an integer from 1 to ${MAX_TOP_K}.`);
  }
}

function drivers(contributions: Vec): Dim[] {
  return DIMS.map((d, i) => ({ d, v: contributions[i] }))
    .filter((x) => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 3).map((x) => x.d);
}
function validProductVector(tool: Tool, knownMode = false): boolean {
  try { assertVector(tool.vector, DIMS.length, !knownMode); return tool.vector.every((x) => x >= 0 && (!knownMode || x <= 1)); }
  catch { return false; }
}

/** Hard gates use known catalogue facts; unknown is neither a failure nor a verified pass. */
export function checkEligibility(profile: Profile, tool: Tool): { reasons: GateReason[]; details: string[]; unknowns: string[] } {
  const reasons: GateReason[] = [], details: string[] = [], unknowns: string[] = [];
  const exclude = (reason: GateReason, detail: string) => { reasons.push(reason); details.push(detail); };
  const unknown = (attribute: NonNullable<Tool["unknownAttributes"]>[number]) => tool.unknownAttributes?.includes(attribute);
  const has = (id: Profile["constraints"][number]) => profile.constraints.includes(id);
  const knownMode = profile.knownDimensions !== undefined;
  if (!validProductVector(tool, knownMode)) exclude("invalidVector", "Product capability vector must have ten finite, nonnegative coordinates; v2 requires [0,1], legacy mode also requires a nonzero direction.");
  else if (knownMode && compareNeeds(profile, tool.vector).productUnit.every((value) => value === 0)) {
    exclude("noActiveSupport", "No declared capability on the active needs.");
  }
  if (profile.ages) {
    if (unknown("ages") || !Array.isArray(tool.ages) || tool.ages.length !== 2 ||
        !tool.ages.every(Number.isFinite) || tool.ages[0] > tool.ages[1]) unknowns.push("Supported age range is unknown.");
    else if (tool.ages[0] > profile.ages[0] || tool.ages[1] < profile.ages[1]) exclude("age", "Product age range does not cover the full learner age range.");
  }
  if (has("avoidAI")) {
    if (unknown("generativeAI") || typeof tool.generativeAI !== "boolean") unknowns.push("Generative AI availability is unknown.");
    else if (tool.generativeAI) exclude("generativeAI", "Generative AI conflicts with the no-AI restriction.");
  }
  if (profile.subject && profile.subject.group !== "any") {
    if (unknown("subjects") || !tool.subjects?.length) unknowns.push("Subject coverage is unknown.");
    else if (!tool.subjects.includes("any") && !tool.subjects.includes(profile.subject.group)) exclude("subject", "Product does not cover the requested subject.");
  }
  if (has("fewLogins")) {
    if (unknown("studentAccounts") || !tool.studentAccounts) unknowns.push("Student account requirements are unknown.");
    else if (tool.studentAccounts === "required") exclude("accounts", "Required student accounts conflict with the few-logins constraint.");
  }
  if (has("quickSetup")) {
    if (unknown("setup") || !tool.setup) unknowns.push("Setup effort is unknown.");
    else if (tool.setup === "heavy") exclude("setup", "Heavy setup conflicts with the quick-setup constraint.");
  }
  if (has("lowCost")) {
    if (unknown("cost") || !tool.cost) unknowns.push("Cost is unknown.");
    else if (tool.cost === "paid") exclude("cost", "Paid-only access conflicts with the low-cost constraint.");
    else if (tool.cost === "freemium") unknowns.push("Whether the free tier covers the intended task is unknown.");
  }
  if (has("sharedDevices")) {
    if (tool.supportsSharedDevices === false) exclude("devices", "Product requires individual devices.");
    else if (tool.supportsSharedDevices !== true) unknowns.push("Shared-device support is unknown.");
  }
  if (has("privacy")) {
    if (tool.privacyApproved === false) exclude("privacy", "Product has a known conflict with the privacy requirement.");
    else if (tool.privacyApproved !== true) unknowns.push("Privacy suitability has not been reviewed; account requirements alone do not establish it.");
  }
  return { reasons, details, unknowns };
}

/** All eligible catalogue products in compatibility order. Evaluation never affects this stage. */
export function rank(profile: Profile, catalog: Tool[] = CATALOG, options: MatchOptions = {}): { ranked: Ranked[]; gated: Gated[] } {
  compareNeeds(profile, DIMS.map(() => 0)); // Validate the mask even for an empty or fully gated catalogue.
  if (profile.knownDimensions !== undefined && profile.category === undefined) throw new RangeError("Known-needs search requires an explicit supported category.");
  if (profile.category !== undefined && !Object.hasOwn(CATEGORIES, profile.category)) throw new RangeError("Unknown product category.");
  if (profile.ages && (profile.ages.length !== 2 || !profile.ages.every(Number.isFinite) || profile.ages[0] < 0 || profile.ages[0] > profile.ages[1])) throw new RangeError("Invalid learner age range.");
  const config = options.evaluationConfig ?? DEFAULT_EVALUATION_CONFIG;
  validateEvaluationConfig(config);
  const ranked: Ranked[] = [], gated: Gated[] = [];
  const seen = new Set<string>();
  for (const tool of catalog) {
    if (!tool.id || seen.has(tool.id)) throw new RangeError("Catalogue product ids must be nonempty and unique.");
    seen.add(tool.id);
    if (!Object.hasOwn(CATEGORIES, tool.category)) throw new RangeError("Unknown catalogue product category.");
    const eligibility = checkEligibility(profile, tool);
    if (eligibility.reasons.length) {
      gated.push({ tool, reason: eligibility.reasons[0], reasons: eligibility.reasons, details: eligibility.details });
      continue;
    }
    const comparison = compareNeeds(profile, tool.vector);
    const cos = comparison.score;
    const evaluation = evaluateProduct(tool, { demo: options.demo, config });
    ranked.push({ tool, cos, theta: Math.acos(cos) * 180 / Math.PI, fit: cos, compatibility: cos,
      factors: [], drivers: drivers(comparison.contributions), compatibilityRank: 0,
      competitiveness: evaluation.score, evaluation,
      eligibility: { status: eligibility.unknowns.length ? "unknown" : "eligible", unknowns: eligibility.unknowns },
    });
  }
  ranked.sort((a, b) => b.compatibility - a.compatibility || a.tool.id.localeCompare(b.tool.id));
  const categoryCounts = new Map<CategoryId, number>();
  for (const product of ranked) {
    const next = (categoryCounts.get(product.tool.category) ?? 0) + 1;
    categoryCounts.set(product.tool.category, next);
    product.compatibilityRank = next;
  }
  return { ranked, gated };
}

/** Category inference uses the best two eligible compatibility values, never quality. */
export function rankCategories(_profile: Profile, ranked: Ranked[]): { category: Category; cos: number }[] {
  const byCat = new Map<CategoryId, number[]>();
  for (const product of ranked) {
    const list = byCat.get(product.tool.category) ?? [];
    list.push(product.compatibility);
    byCat.set(product.tool.category, list);
  }
  return [...byCat].map(([id, scores]) => {
    const top = scores.sort((a, b) => b - a).slice(0, 2);
    return { category: CATEGORIES[id], cos: top.reduce((a, b) => a + b, 0) / top.length };
  }).sort((a, b) => b.cos - a.cos || a.category.id.localeCompare(b.category.id));
}

/** Deterministic PCA (power iteration) for the 3-D view of the fit space. */
function pca3(vectors: Vec[]): { mean: Vec; comps: Vec[] } {
  const n = vectors.length;
  const d = DIMS.length;
  if (n === 0) return { mean: DIMS.map(() => 0), comps: [0, 1, 2].map((axis) => DIMS.map((_, i) => i === axis ? 1 : 0)) };
  const mean = Array.from({ length: d }, (_, j) => vectors.reduce((s, v) => s + v[j], 0) / n);
  const X = vectors.map((v) => v.map((x, j) => x - mean[j]));
  const C = Array.from({ length: d }, (_, i) =>
    Array.from({ length: d }, (_, j) => X.reduce((s, row) => s + row[i] * row[j], 0) / n),
  );
  const comps: Vec[] = [];
  for (let k = 0; k < 3; k++) {
    let v = Array.from({ length: d }, (_, j) => 1 + ((j * 7 + k * 3) % 5) * 0.1);
    for (let it = 0; it < 200; it++) {
      const w = C.map((row) => dot(row, v));
      for (const prev of comps) {
        const p = dot(w, prev);
        for (let j = 0; j < d; j++) w[j] -= p * prev[j];
      }
      const len = norm(w) || 1;
      v = w.map((x) => x / len);
    }
    comps.push(v);
  }
  return { mean, comps };
}

function toSphere(v: Vec, mean: Vec, comps: Vec[]): V3 {
  const centred = v.map((x, j) => x - mean[j]);
  const p = comps.map((c) => dot(centred, c)) as V3;
  const len = Math.hypot(p[0], p[1], p[2]);
  return len < 1e-6 ? [0, 0, 1] : [p[0] / len, p[1] / len, p[2] / len];
}

/** Select a category, retain its best eligible fits, then reorder ONLY that shortlist by quality. */
export function match(profile: Profile, catalog: Tool[] = CATALOG, options: MatchOptions = {}): MatchResult {
  const topK = options.topK === undefined ? DEFAULT_TOP_K : options.topK;
  validateTopK(topK);
  const { ranked: eligible, gated } = rank(profile, catalog, options);
  const categories = rankCategories(profile, eligible);
  const category = profile.category !== undefined ? CATEGORIES[profile.category] : categories[0]?.category ?? CATEGORIES.sim;
  const categorySelection = profile.category !== undefined ? "explicit" : categories.length ? "inferred" : "fallback";
  const categoryEligible = eligible.filter((r) => r.tool.category === category.id);
  const shortlist = categoryEligible.slice(0, topK);
  const productIds = shortlist.map((r) => r.tool.id); // compatibility order, retained for audit
  const ranked = [...shortlist].sort((a, b) => {
    if (a.competitiveness === null && b.competitiveness !== null) return 1;
    if (b.competitiveness === null && a.competitiveness !== null) return -1;
    return (b.competitiveness ?? 0) - (a.competitiveness ?? 0) || a.compatibilityRank - b.compatibilityRank || a.tool.id.localeCompare(b.tool.id);
  });
  const userComparison = compareNeeds(profile, DIMS.map(() => 0));
  const valid = catalog.filter((tool) => validProductVector(tool, profile.knownDimensions !== undefined));
  const comparisons = new Map(valid.map((tool) => [tool.id, compareNeeds(profile, tool.vector)]));
  const units = valid.map((tool) => comparisons.get(tool.id)!.productUnit);
  const { mean, comps } = pca3(units);
  const rankOf = new Map(ranked.map((r, i) => [r.tool.id, i + 1]));
  const gatedById = new Map(gated.map((g) => [g.tool.id, g]));
  const selected = new Set(productIds);
  const user = toSphere(userComparison.userUnit, mean, comps);
  const fallback = norm3(cross3(user, Math.abs(user[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  return {
    category, categories, ranked, gated, categorySelection,
    shortlist: { topK, eligibleCount: categoryEligible.length, selectedCount: ranked.length, productIds, order: "compatibility-then-competitiveness" },
    excluded: catalog.filter((tool) => !selected.has(tool.id)).map((tool) => ({ tool,
      reasons: gatedById.get(tool.id)?.details ?? [tool.category !== category.id ? "Outside the selected product category." : "Below the compatibility shortlist cutoff."],
    })),
    configVersion: `${SEARCH_CONFIG_VERSION}/${(options.evaluationConfig ?? DEFAULT_EVALUATION_CONFIG).version}`,
    compatibilityModel: { method: userComparison.method, activeDimensions: userComparison.activeDimensions, limitation: COMPATIBILITY_LIMITATION },
    demo: options.demo === true,
    space: { user, tools: catalog.map((tool) => {
      const comparison = comparisons.get(tool.id);
      const unitVector = comparison?.productUnit;
      // Invalid products remain visible but are gated; no fabricated direction/fit is ranked.
      const cos = comparison?.score ?? 0;
      const theta = Math.acos(cos);
      const p = unitVector ? toSphere(unitVector, mean, comps) : fallback;
      const along = p[0] * user[0] + p[1] * user[1] + p[2] * user[2];
      const tangent: V3 = [p[0] - along * user[0], p[1] - along * user[1], p[2] - along * user[2]];
      const dir = Math.hypot(...tangent) < 1e-4 ? fallback : norm3(tangent);
      const pos: V3 = [0, 1, 2].map((i) => Math.cos(theta) * user[i] + Math.sin(theta) * dir[i]) as V3;
      return { id: tool.id, label: tool.name, pos, rank: rankOf.get(tool.id) ?? 0, fit: cos, theta: theta * 180 / Math.PI, gated: gatedById.has(tool.id) };
    }) },
  };
}

function norm3(v: V3): V3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function cross3(a: V3, b: V3): V3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

/** Rationale describes needs and the two stages; it makes no product-evidence claim. */
export function rationale(profile: Profile, result: MatchResult): string {
  const top = DIMS.map((d, i) => ({ d, v: profile.vector[i] })).filter((x) => result.compatibilityModel.activeDimensions.includes(x.d) && x.v > 0)
    .sort((a, b) => b.v - a.v).slice(0, 2).map((x) => DIMENSIONS[x.d].heard);
  const need = top.length ? `You described ${top.join(" and ")}. ` : "";
  if (!result.ranked.length) return `${need}No eligible products were found in ${result.category.phrase}.`;
  return `${need}The closest ${result.shortlist.selectedCount} eligible ${result.category.phrase} form the shortlist. Available product evaluations order that shortlist separately.`;
}
