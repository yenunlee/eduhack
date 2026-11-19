/**
 * The fit space. Every classroom and every tool is a point in these ten
 * dimensions. Weights are a v0 placeholder until the evaluation metric
 * (developed separately) replaces them.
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
  feedback: { id: "feedback", name: "Feedback", heard: "students who need to know quickly when they are wrong", refs: ["hattie2007", "blackwiliam1998"] },
  inquiry: { id: "inquiry", name: "Inquiry", heard: "lessons that come alive when students predict and test", refs: ["wieman2008", "freeman2014"] },
  adaptivity: { id: "adaptivity", name: "Adaptive pacing", heard: "a room moving at many different speeds", refs: ["vanlehn2011", "kulik2016"] },
  collaboration: { id: "collaboration", name: "Collaboration", heard: "learning that happens in conversation", refs: ["chi2014"] },
  play: { id: "play", name: "Play & motivation", heard: "energy and motivation that need a lift", refs: ["plass2015", "sailer2020"] },
  insight: { id: "insight", name: "Teacher insight", heard: "needing to see who actually understands", refs: ["blackwiliam1998", "wiliam2011"] },
  access: { id: "access", name: "Access & inclusion", heard: "learners who get lost in reading-heavy tools", refs: ["cast2018", "wcag22"] },
  scaffold: { id: "scaffold", name: "Guided structure", heard: "a need for clear, step-by-step structure", refs: ["sweller1988", "kirschner2006"] },
  creation: { id: "creation", name: "Making", heard: "students who learn by making things", refs: ["papert1980"] },
};

export function vec(values: Partial<Record<Dim, number>>): Vec {
  return DIMS.map((d) => values[d] ?? 0);
}

export function dot(a: Vec, b: Vec): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

export function norm(a: Vec): number {
  return Math.sqrt(dot(a, a));
}

export function cosine(a: Vec, b: Vec): number {
  const n = norm(a) * norm(b);
  return n === 0 ? 0 : dot(a, b) / n;
}
