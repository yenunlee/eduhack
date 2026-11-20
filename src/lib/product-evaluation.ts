import { CATEGORIES, type CategoryId, type Tool } from "./catalog";
import {
  CRITERIA, WEIGHTS, EVALUATION_CONFIG_VERSION, WEIGHT_PROVENANCE,
  criterionApplies, type CriterionId,
} from "./criteria";

import { SOURCE_PROTOCOLS, sourceMappingFor, type CategoryMapping, type SourceProtocol } from "./search-taxonomy";

export interface EvidenceProvenance {
  kind: "review" | "illustrative";
  source: string;
  note?: string;
  reviewedAt?: string;
}
export interface CriterionEvidence {
  /** Already assessed on a documented 0–100 scale. null means unknown, not zero. */
  score: number | null;
  rationale: string;
  provenance: EvidenceProvenance[];
}
export interface ProductReview {
  category: CategoryId;
  criteria: Partial<Record<CriterionId, CriterionEvidence>>;
}
export interface CriterionScore {
  id: CriterionId;
  name: string;
  check: string;
  applicable: boolean;
  status: "scored" | "unknown" | "not-applicable";
  score: number | null;
  weight: number;
  normalizedWeight: number;
  /** Contribution to the observed weighted mean, not an imputation for unknowns. */
  contribution: number | null;
  rationale: string;
  provenance: EvidenceProvenance[];
}
export interface ProductEvaluation {
  sourceMapping: CategoryMapping;
  sourceProtocol: SourceProtocol;
  score: number | null;
  evidenceCoverage: number;
  evidenceStatus: "unknown" | "partial" | "complete" | "illustrative";
  provenance: EvidenceProvenance[];
  criteria: CriterionScore[];
  configVersion: string;
}
export interface EvaluationConfig {
  version: string;
  provenance: string;
  weights: Record<CategoryId, Record<CriterionId, number>>;
  /** Proposed reporting threshold; missing evidence is never scored zero. */
  minimumCoverage: number;
}
export const DEFAULT_EVALUATION_CONFIG: EvaluationConfig = {
  version: EVALUATION_CONFIG_VERSION,
  provenance: WEIGHT_PROVENANCE,
  weights: WEIGHTS,
  minimumCoverage: 0.5,
};

export function validateEvaluationConfig(config: EvaluationConfig): void {
  if (!config.version?.trim() || !config.provenance?.trim() ||
      !Number.isFinite(config.minimumCoverage) || config.minimumCoverage < 0 || config.minimumCoverage > 1) {
    throw new RangeError("Evaluation config needs a version, provenance and coverage threshold in [0,1].");
  }
  for (const category of Object.keys(CATEGORIES) as CategoryId[]) {
    const weights = config.weights?.[category];
    if (!weights || CRITERIA.some((c) => !Number.isFinite(weights[c.id]) || weights[c.id] < 0) ||
        (!Number.isFinite(CRITERIA.reduce((s, c) => s + weights[c.id], 0)) || CRITERIA.reduce((s, c) => s + weights[c.id], 0) <= 0)) {
      throw new RangeError(`Invalid evaluation weights for ${category}.`);
    }
  }
}

const illustrativeProvenance: EvidenceProvenance = {
  kind: "illustrative",
  source: "docs/research/phet-illustrative-example.md",
  note: "Invented arithmetic example only. No product review, testing or impact finding is claimed.",
};
/** Deliberately explicit opt-in example; no other catalogue product gets fabricated grades. */
export const PHET_ILLUSTRATIVE_REVIEW: ProductReview = {
  category: "sim",
  criteria: Object.fromEntries(
    Object.entries({ S1: 80, S2: 85, U1: 75, U2: 80, U3: 90, L1: 90, L2: 70, L3: 65 })
      .map(([id, score]) => [id, {
        score, rationale: `Illustrative ${id} score for demonstrating the formula; not an assessment of PhET.`,
        provenance: [illustrativeProvenance],
      }]),
  ),
};

/** Evaluates product quality only. No classroom profile or compatibility enters this function. */
export function evaluateProduct(
  tool: Tool,
  options: { demo?: boolean; config?: EvaluationConfig } = {},
): ProductEvaluation {
  const config = options.config ?? DEFAULT_EVALUATION_CONFIG;
  validateEvaluationConfig(config);
  const review = tool.evaluation ?? (options.demo === true && tool.id === "phet" && tool.category === "sim"
    ? PHET_ILLUSTRATIVE_REVIEW : undefined);
  const weights = config.weights[tool.category];
  const sourceMapping = sourceMappingFor(tool);
  const sourceProtocol = SOURCE_PROTOCOLS[sourceMapping.sourceCategory];
  const applicableWeight = CRITERIA.reduce((s, c) => s + (criterionApplies(c, tool) ? weights[c.id] : 0), 0);
  if (applicableWeight <= 0) throw new RangeError("Applicable product criteria must have a positive total weight.");
  const criteria: CriterionScore[] = CRITERIA.map((criterion) => {
    const applicable = criterionApplies(criterion, tool);
    const evidence = review?.category === tool.category ? review.criteria[criterion.id] : undefined;
    const provenance = evidence?.provenance ?? [];
    const validProvenance = provenance.length > 0 && provenance.every((p) =>
      (p.kind === "review" || (p.kind === "illustrative" && options.demo === true)) && p.source.trim().length > 0,
    );
    const validScore = typeof evidence?.score === "number" && Number.isFinite(evidence.score) &&
      evidence.score >= 0 && evidence.score <= 100 && validProvenance;
    const score = applicable && validScore ? evidence!.score : null;
    return {
      id: criterion.id, name: criterion.name, applicable,
      check: `${criterion.asks} Category protocol: ${criterion.group === "Safety" ? sourceProtocol.safety : criterion.group === "Usability" ? sourceProtocol.usability : sourceProtocol.outcome}`,
      status: !applicable ? "not-applicable" : score === null ? "unknown" : "scored",
      score, weight: weights[criterion.id],
      normalizedWeight: applicable && applicableWeight > 0 ? weights[criterion.id] / applicableWeight : 0,
      contribution: null,
      rationale: !applicable ? "Not applicable to this product's declared AI capabilities."
        : score !== null ? evidence!.rationale
        : review && review.category !== tool.category ? "Review category does not match the product category."
        : evidence ? "No usable, sourced score in this mode; retained as unknown."
        : "No criterion-level product assessment has been supplied.",
      provenance: applicable ? provenance : [],
    };
  });
  const coverage = Math.min(1, criteria.reduce((s, c) => s + (c.score === null ? 0 : c.normalizedWeight), 0));
  const canScore = coverage > 0 && coverage + 1e-12 >= config.minimumCoverage;
  for (const c of criteria) {
    if (canScore && c.score !== null) c.contribution = c.score * c.normalizedWeight / coverage;
  }
  const provenance = [...new Map(criteria.flatMap((c) => c.provenance).map((p) => [JSON.stringify(p), p])).values()];
  const illustrative = criteria.some((c) => c.score !== null && c.provenance.some((p) => p.kind === "illustrative"));
  return {
    sourceMapping, sourceProtocol,
    score: canScore ? Math.min(100, criteria.reduce((s, c) => s + (c.contribution ?? 0), 0)) : null,
    evidenceCoverage: coverage,
    evidenceStatus: illustrative ? "illustrative" : coverage === 0 ? "unknown" : coverage >= 1 - 1e-12 ? "complete" : "partial",
    provenance, criteria, configVersion: config.version,
  };
}
