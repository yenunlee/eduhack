import { DIMS, assertVector, normalize, type Dim, type Vec } from "./dimensions";
import type { Profile } from "./interpret";

export interface NeedsComparison {
  score: number;
  /** Full DIMS-length arrays; excluded dimensions have zero units and terms. */
  userUnit: Vec;
  productUnit: Vec;
  contributions: Vec;
  activeDimensions: Dim[];
  method: "known-positive-cosine" | "legacy-full-cosine";
}
export const COMPATIBILITY_LIMITATION = "Direction-only alignment, not capability adequacy or learning efficacy. With one active need, all products with positive support tie.";
export type CompatibilityModel = Pick<NeedsComparison, "method" | "activeDimensions"> & { limitation: string };

/**
 * Shared fit arithmetic. A present knownDimensions list preserves observed zeros
 * as metadata, but only listed positive user needs enter BOTH vectors' norms.
 * This mask is an engineering policy, not a research-validated scoring threshold.
 * Absent metadata retains legacy full-vector cosine, including signed needs.
 */
export function compareNeeds(
  profile: Pick<Profile, "vector" | "knownDimensions">,
  productVector: Vec,
): NeedsComparison {
  assertVector(profile.vector, DIMS.length, true);
  assertVector(productVector, DIMS.length);
  const known = profile.knownDimensions;
  if (known !== undefined && (!Array.isArray(known) ||
      !Array.from(known).every((d) => DIMS.includes(d)) || new Set(known).size !== known.length)) {
    throw new RangeError("knownDimensions must contain unique supported dimension ids.");
  }
  if (known !== undefined && (profile.vector.some((value) => value < 0 || value > 1) || productVector.some((value) => value < 0 || value > 1))) {
    throw new RangeError("Known-needs compatibility requires user and product coordinates in [0,1].");
  }
  const method = known === undefined ? "legacy-full-cosine" : "known-positive-cosine";
  const activeDimensions = DIMS.filter((d, i) => known === undefined || (known.includes(d) && profile.vector[i] > 0));
  if (activeDimensions.length === 0) throw new RangeError("knownDimensions must include at least one positive user need.");
  const active = new Set(activeDimensions);
  const userMasked = profile.vector.map((value, i) => active.has(DIMS[i]) ? value : 0);
  const productMasked = productVector.map((value, i) => active.has(DIMS[i]) ? value : 0);
  const userUnit = normalize(userMasked);
  // Zero support uses numeric display terms; search excludes it because cosine has no direction.
  const productUnit = productMasked.some((value) => value !== 0) ? normalize(productMasked) : productMasked;
  const contributions = userUnit.map((value, i) => value * productUnit[i]);
  const score = Math.max(-1, Math.min(1, contributions.reduce((sum, value) => sum + value, 0)));
  return { score, userUnit, productUnit, contributions, activeDimensions, method };
}
