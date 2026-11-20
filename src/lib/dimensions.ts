/**
 * The fit space. Every classroom and every tool is a point in these ten
 * dimensions. User coordinates describe needs; product coordinates describe
 * capabilities. These axes NEVER contain product quality or evidence grades.
 * Catalogue coordinates remain illustrative. Evaluation uses a separate rubric.
 * Task definitions and source mappings: docs/research/compatibility-framework.md
 * and compatibility-bibliography.md. These are not validated numeric embeddings.
 */
export const DIMS = [
  "practice",
  "feedback",
  "inquiry",
  "adaptivity",
  "collaboration",
  "play",
  "insight",
  "access",
  "scaffold",
  "creation",
] as const;

export type Dim = (typeof DIMS)[number];
export type Vec = number[]; // indexed by DIMS order

export interface DimensionInfo {
  id: Dim;
  name: string;
  /** What a classroom high on this dimension sounds like, used in the rationale. */
  heard: string;
  refs: string[];
}

export const DIMENSIONS: Record<Dim, DimensionInfo> = {
  practice: { id: "practice", name: "Retrieval practice", heard: "knowledge that needs to stick", refs: ["roediger2006", "cepeda2006", "dunlosky2013"] },
  feedback: { id: "feedback", name: "Informative feedback", heard: "feedback that helps learners understand errors and revise their work", refs: ["hattie2007", "blackwiliam1998"] },
  inquiry: { id: "inquiry", name: "Inquiry", heard: "lessons that come alive when students predict and test", refs: ["wieman2008", "freeman2014"] },
  adaptivity: { id: "adaptivity", name: "Adaptive pacing", heard: "a room moving at many different speeds", refs: ["vanlehn2011", "kulik2016"] },
  collaboration: { id: "collaboration", name: "Collaboration", heard: "learning that happens in conversation", refs: ["chi2014"] },
  play: { id: "play", name: "Game structures", heard: "a task that calls for game rules, challenges or progression", refs: ["plass2015", "sailer2020"] },
  insight: { id: "insight", name: "Teacher insight", heard: "needing to see who actually understands", refs: ["blackwiliam1998", "wiliam2011"] },
  access: { id: "access", name: "Participation supports", heard: "specific access supports learners need to participate in this task", refs: ["cast2018", "wcag22"] },
  scaffold: { id: "scaffold", name: "Guided structure", heard: "a need for clear, step-by-step structure", refs: ["sweller1988", "kirschner2006"] },
  creation: { id: "creation", name: "Making & design", heard: "a task that involves making, designing or producing an artefact", refs: ["papert1980"] },
};

export function vec(values: Partial<Record<Dim, number>>): Vec {
  return DIMS.map((d) => values[d] ?? 0);
}

/** Validate a vector before mathematical operations; no silent truncation/NaN. */
export function assertVector(a: unknown, length?: number, nonzero = false): asserts a is Vec {
  if (!Array.isArray(a) || a.length === 0 || (length !== undefined && a.length !== length) ||
      !Array.from(a).every((x) => typeof x === "number" && Number.isFinite(x))) {
    throw new RangeError(`Expected ${length ?? "one or more"} finite vector coordinates.`);
  }
  if (nonzero && a.every((x) => x === 0)) throw new RangeError("A zero vector has no direction.");
}

export function dot(a: Vec, b: Vec): number {
  assertVector(a);
  assertVector(b, a.length);
  const result = a.reduce((sum, x, i) => sum + x * b[i], 0);
  if (!Number.isFinite(result)) throw new RangeError("Dot product exceeds finite range.");
  return result;
}

export function norm(a: Vec): number {
  assertVector(a);
  return Math.hypot(...a);
}

/** Scale first to avoid overflow/underflow for finite but extreme magnitudes. */
export function normalize(a: Vec): Vec {
  assertVector(a, undefined, true);
  const scale = Math.max(...a.map(Math.abs));
  const scaled = a.map((x) => x / scale);
  const length = Math.hypot(...scaled);
  return scaled.map((x) => x / length);
}

/** Unit-vector dot product, clamped only for floating-point roundoff. */
export function cosine(a: Vec, b: Vec): number {
  assertVector(a);
  assertVector(b, a.length);
  // Preserve the generic helper's zero convention; search rejects directionless inputs.
  if (a.every((x) => x === 0) || b.every((x) => x === 0)) return 0;
  return Math.min(1, Math.max(-1, dot(normalize(a), normalize(b))));
}
