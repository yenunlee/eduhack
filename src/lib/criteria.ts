import type { CategoryId, Tool } from "./catalog";
import { squarify, type Rect } from "./treemap";

/**
 * Product evaluation is separate from user-need compatibility. The eleven S/U/L
 * checks and all numeric weights are implementation proposals, mapped explicitly
 * to source protocols in docs/research. They are not measured product grades.
 * AI applicability is determined per PRODUCT, never from its UI category alone.
 */

export type CriterionGroup = "Safety" | "Usability" | "Learning";

export type CriterionId = "S1" | "S2" | "S3" | "S4" | "U1" | "U2" | "U3" | "L1" | "L2" | "L3" | "L4";

export interface Criterion {
  id: CriterionId;
  group: CriterionGroup;
  name: string;
  /** What is checked, in one line. */
  asks: string;
  /** Applies only to tools with generative AI (or, for S4, any AI decisions). */
  aiOnly?: boolean;
}

export const CRITERIA: Criterion[] = [
  { id: "S1", group: "Safety", name: "Learner data", asks: "Collects only what the task needs, and says what it keeps and why." },
  { id: "S2", group: "Safety", name: "Age & child safety", asks: "Allowed and safe for this age group in the classroom flow." },
  { id: "S3", group: "Safety", name: "Harmful AI output", asks: "Generative output tested for harmful or wrong answers.", aiOnly: true },
  { id: "S4", group: "Safety", name: "Fair to every learner", asks: "Matched learners get matched outputs, whoever they are.", aiOnly: true },
  { id: "U1", group: "Usability", name: "Keyboard access", asks: "Every task can be opened, done and left without a mouse." },
  { id: "U2", group: "Usability", name: "Readable & labelled", asks: "Contrast, control names and text alternatives on core pages." },
  { id: "U3", group: "Usability", name: "Teacher set-up", asks: "A teacher sets it up and starts a task without help." },
  { id: "L1", group: "Learning", name: "Fits the objective", asks: "Accurate, age-right practice of the skill being taught." },
  { id: "L2", group: "Learning", name: "Feedback that helps", asks: "Learners can find their errors, revise and practise alone." },
  { id: "L3", group: "Learning", name: "Evidence of impact", asks: "Independent outcome evidence for this kind of classroom use." },
  { id: "L4", group: "Learning", name: "Thinking before answers", asks: "Scaffolds the learner's thinking before revealing solutions.", aiOnly: true },
];

// prettier-ignore
/** Proposed relative weights (versioned below), NOT source-research weights. */
export const WEIGHTS: Record<CategoryId, Record<CriterionId, number>> = {
  //          S1 S2 S3 S4  U1 U2 U3  L1 L2 L3 L4
  sim:       { S1: 2, S2: 2, S3: 4, S4: 3, U1: 3, U2: 3, U3: 3, L1: 5, L2: 3, L3: 4, L4: 3 },
  adaptive:  { S1: 4, S2: 2, S3: 4, S4: 2, U1: 2, U2: 3, U3: 2, L1: 4, L2: 4, L3: 5, L4: 3 },
  retrieval: { S1: 2, S2: 2, S3: 4, S4: 3, U1: 2, U2: 3, U3: 3, L1: 4, L2: 5, L3: 5, L4: 3 },
  response:  { S1: 3, S2: 3, S3: 4, S4: 3, U1: 2, U2: 3, U3: 5, L1: 3, L2: 3, L3: 2, L4: 3 },
  formative: { S1: 4, S2: 2, S3: 4, S4: 3, U1: 2, U2: 3, U3: 4, L1: 4, L2: 5, L3: 3, L4: 3 },
  collab:    { S1: 3, S2: 4, S3: 4, S4: 3, U1: 3, U2: 3, U3: 4, L1: 3, L2: 2, L3: 2, L4: 3 },
  create:    { S1: 3, S2: 4, S3: 4, S4: 3, U1: 3, U2: 3, U3: 3, L1: 3, L2: 2, L3: 2, L4: 3 },
  access:    { S1: 3, S2: 2, S3: 4, S4: 3, U1: 5, U2: 5, U3: 3, L1: 3, L2: 2, L3: 3, L4: 3 },
  coding:    { S1: 2, S2: 2, S3: 4, S4: 3, U1: 3, U2: 3, U3: 4, L1: 4, L2: 4, L3: 3, L4: 3 },
  tutor:     { S1: 4, S2: 4, S3: 5, S4: 4, U1: 2, U2: 2, U3: 2, L1: 3, L2: 3, L3: 4, L4: 5 },
  language:  { S1: 3, S2: 3, S3: 4, S4: 3, U1: 2, U2: 3, U3: 2, L1: 4, L2: 4, L3: 4, L4: 3 },
};

export interface WeightedCriterion {
  criterion: Criterion;
  /** Share of the category's evaluation, 0–100, summing to 100 across applicable criteria. */
  share: number;
}

export const EVALUATION_CONFIG_VERSION = "proposed-2026-11-19-v1";
export const WEIGHT_PROVENANCE = "Implementation proposal; the confirmed EduX specification contains no numeric weights.";
export type CriterionProduct = Pick<Tool, "generativeAI" | "aiDecisionMaking" | "unknownAttributes">;

export function criterionApplies(criterion: Criterion, product: CriterionProduct): boolean {
  if (!criterion.aiOnly) return true;
  // An unknown AI capability is unresolved, not evidence that risk checks are N/A.
  if (product.unknownAttributes?.includes("generativeAI")) return true;
  return criterion.id === "S4"
    ? product.generativeAI || product.aiDecisionMaking !== false
    : product.generativeAI;
}

/** Category-only callers get a preview; pass a product for actual applicability. */
export function criteriaFor(
  category: CategoryId,
  product?: CriterionProduct,
  weights: Record<CategoryId, Record<CriterionId, number>> = WEIGHTS,
): { applied: WeightedCriterion[]; skipped: Criterion[] } {
  const context = product ?? { generativeAI: category === "tutor", aiDecisionMaking: category === "adaptive" };
  const appliedCriteria = CRITERIA.filter((c) => criterionApplies(c, context));
  const w = weights[category];
  const total = appliedCriteria.reduce((s, c) => s + w[c.id], 0);
  const applied = appliedCriteria.map((criterion) => ({ criterion, share: total > 0 ? (w[criterion.id] / total) * 100 : 0 }))
    .sort((a, b) => b.share - a.share || a.criterion.id.localeCompare(b.criterion.id));
  return { applied, skipped: CRITERIA.filter((c) => !criterionApplies(c, context)) };
}

/** Each group's share of a category's evaluation. */
export function groupShares(category: CategoryId): Record<CriterionGroup, number> {
  const out: Record<CriterionGroup, number> = { Safety: 0, Usability: 0, Learning: 0 };
  for (const { criterion, share } of criteriaFor(category).applied) out[criterion.group] += share;
  return out;
}

export const GROUPS: CriterionGroup[] = ["Learning", "Usability", "Safety"];

/** The group that carries the most weight in a category. */
export function leadingGroup(category: CategoryId): CriterionGroup {
  const g = groupShares(category);
  return GROUPS.reduce((best, x) => (g[x] > g[best] ? x : best), GROUPS[0]);
}

export interface CriterionTile extends Rect {
  share: number;
}

/**
 * The criteria map for a category: groups first (so each group reads as one region), then the
 * criteria inside each group, all as fractions (0–1) of a box with this width-to-height ratio.
 * Every criterion gets a rect; one that does not apply collapses to a point at its group's
 * corner, so switching category can animate it away and back.
 */
export function criteriaMap(category: CategoryId, aspect: number): Record<CriterionId, CriterionTile> {
  const shares = groupShares(category);
  const { applied } = criteriaFor(category);
  const share = new Map(applied.map((a) => [a.criterion.id, a.share]));
  const regions = squarify(
    GROUPS.map((g) => ({ key: g, value: shares[g] })),
    { x: 0, y: 0, w: aspect, h: 1 },
  );
  const out = {} as Record<CriterionId, CriterionTile>;
  for (const region of regions) {
    const members = CRITERIA.filter((c) => c.group === region.key);
    const tiles = squarify(
      members.map((c) => ({ key: c.id, value: share.get(c.id) ?? 0 })),
      region,
    );
    for (const c of members) {
      const t = tiles.find((x) => x.key === c.id);
      const r = t ?? { x: region.x + region.w, y: region.y + region.h, w: 0, h: 0 };
      out[c.id] = { x: r.x / aspect, y: r.y, w: r.w / aspect, h: r.h, share: share.get(c.id) ?? 0 };
    }
  }
  return out;
}
