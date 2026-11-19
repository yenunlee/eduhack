import { CATALOG, CATEGORIES, type Category, type CategoryId, type Evidence, type Tool } from "./catalog";
import { DIMS, DIMENSIONS, cosine, dot, norm, type Dim, type Vec } from "./dimensions";
import type { Profile } from "./interpret";

/**
 * Fit metric v0 (deterministic):
 *   fit = cos θ(classroom, tool) × w(evidence) × context × gates
 * cos θ is measured in the ten-dimension fit space. Gates exclude a tool
 * outright; context factors are soft penalties.
 */
export const EVIDENCE_WEIGHT: Record<Evidence, number> = { high: 1, moderate: 0.92, low: 0.84 };

export type GateReason = "age" | "generativeAI";

export interface Ranked {
  tool: Tool;
  cos: number;
  theta: number; // degrees
  fit: number;
  factors: { label: string; value: number }[];
  /** Dimensions that contribute most to cos θ. */
  drivers: Dim[];
}

export interface Gated {
  tool: Tool;
  reason: GateReason;
}

export type V3 = [number, number, number];

export interface MatchResult {
  category: Category;
  categories: { category: Category; cos: number }[];
  ranked: Ranked[];
  gated: Gated[];
  space: { tools: { id: string; label: string; pos: V3; rank: number; fit: number; theta: number; gated: boolean }[]; user: V3 };
}

function overlaps(a: [number, number], b: [number, number]): boolean {
  return a[0] <= b[1] && b[0] <= a[1];
}

function drivers(c: Vec, t: Vec): Dim[] {
  return DIMS.map((d, i) => ({ d, v: c[i] * t[i] }))
    .filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v)
    .slice(0, 3)
    .map((x) => x.d);
}

export function rank(profile: Profile, catalog: Tool[] = CATALOG): Omit<MatchResult, "space" | "category" | "categories"> {
  const ranked: Ranked[] = [];
  const gated: Gated[] = [];
  const c = profile.vector;
  const has = (id: Profile["constraints"][number]) => profile.constraints.includes(id);

  for (const tool of catalog) {
    if (profile.ages && !overlaps(profile.ages, tool.ages)) {
      gated.push({ tool, reason: "age" });
      continue;
    }
    if (has("avoidAI") && tool.generativeAI) {
      gated.push({ tool, reason: "generativeAI" });
      continue;
    }
    const cos = cosine(c, tool.vector);
    const factors: Ranked["factors"] = [{ label: `Evidence · ${tool.evidence}`, value: EVIDENCE_WEIGHT[tool.evidence] }];
    if (profile.subject && !tool.subjects.includes("any") && !tool.subjects.includes(profile.subject.group))
      factors.push({ label: "Subject outside scope", value: 0.8 });
    if (has("fewLogins") && tool.studentAccounts === "required") factors.push({ label: "Student logins", value: 0.9 });
    if (has("quickSetup") && tool.setup === "heavy") factors.push({ label: "Heavy set-up", value: 0.9 });
    if (has("lowCost") && tool.cost === "paid") factors.push({ label: "Paid", value: 0.92 });
    if (has("privacy") && tool.studentAccounts === "required") factors.push({ label: "Collects student accounts", value: 0.94 });
    if (has("welcomeAI") && tool.generativeAI) factors.push({ label: "AI welcome", value: 1.05 });
    const fit = factors.reduce((acc, f) => acc * f.value, Math.max(0, cos));
    ranked.push({
      tool,
      cos,
      theta: (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI,
      fit: Math.round(fit * 1000) / 1000,
      factors,
      drivers: drivers(c, tool.vector),
    });
  }

  ranked.sort((a, b) => b.fit - a.fit || a.tool.name.localeCompare(b.tool.name));
  return { ranked, gated };
}

export function rankCategories(profile: Profile, ranked: Ranked[]): { category: Category; cos: number }[] {
  const byCat = new Map<CategoryId, Ranked[]>();
  for (const r of ranked) {
    const list = byCat.get(r.tool.category) ?? [];
    list.push(r);
    byCat.set(r.tool.category, list);
  }
  // A category's score is the mean fit of its best two eligible tools.
  return [...byCat.entries()]
    .map(([id, list]) => {
      const top = list.slice(0, 2);
      return { category: CATEGORIES[id], cos: top.reduce((s, r) => s + r.fit, 0) / top.length };
    })
    .sort((a, b) => b.cos - a.cos);
}

/** Deterministic PCA (power iteration) for the 3-D view of the fit space. */
function pca3(vectors: Vec[]): { mean: Vec; comps: Vec[] } {
  const n = vectors.length;
  const d = vectors[0].length;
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

function unit(v: Vec): Vec {
  const n = norm(v) || 1;
  return v.map((x) => x / n);
}

function toSphere(v: Vec, mean: Vec, comps: Vec[]): V3 {
  const centred = v.map((x, j) => x - mean[j]);
  const p = comps.map((c) => dot(centred, c)) as V3;
  const len = Math.hypot(p[0], p[1], p[2]);
  return len < 1e-6 ? [0, 0, 1] : [p[0] / len, p[1] / len, p[2] / len];
}

/**
 * Places every tool on a sphere around the classroom. The direction comes from
 * PCA of the catalogue (similar tools sit together); the angular distance from
 * the classroom is the true ten-dimension angle θ, so what you see is what was
 * measured.
 */
export function match(profile: Profile, catalog: Tool[] = CATALOG): MatchResult {
  const { ranked, gated } = rank(profile, catalog);
  const categories = rankCategories(profile, ranked);
  const units = catalog.map((t) => unit(t.vector));
  const { mean, comps } = pca3(units);
  const rankOf = new Map(ranked.map((r, i) => [r.tool.id, i + 1]));
  const fitOf = new Map(ranked.map((r) => [r.tool.id, r.fit]));
  const gatedIds = new Set(gated.map((g) => g.tool.id));
  const user = toSphere(unit(profile.vector), mean, comps);
  const fallback = norm3(cross3(user, Math.abs(user[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));

  return {
    category: categories[0]?.category ?? CATEGORIES.sim,
    categories,
    ranked,
    gated,
    space: {
      tools: catalog.map((t, i) => {
        const cos = Math.min(1, Math.max(-1, cosine(profile.vector, t.vector)));
        const theta = Math.acos(cos);
        const p = toSphere(units[i], mean, comps);
        const along = p[0] * user[0] + p[1] * user[1] + p[2] * user[2];
        const tangent: V3 = [p[0] - along * user[0], p[1] - along * user[1], p[2] - along * user[2]];
        const dir = Math.hypot(...tangent) < 1e-4 ? fallback : norm3(tangent);
        const pos: V3 = [
          Math.cos(theta) * user[0] + Math.sin(theta) * dir[0],
          Math.cos(theta) * user[1] + Math.sin(theta) * dir[1],
          Math.cos(theta) * user[2] + Math.sin(theta) * dir[2],
        ];
        return {
          id: t.id,
          label: t.name,
          pos,
          rank: rankOf.get(t.id) ?? 0,
          fit: fitOf.get(t.id) ?? 0,
          theta: (theta * 180) / Math.PI,
          gated: gatedIds.has(t.id),
        };
      }),
      user,
    },
  };
}

function norm3(v: V3): V3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function cross3(a: V3, b: V3): V3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

/** One-sentence rationale built from the strongest classroom dimensions. */
export function rationale(profile: Profile, result: MatchResult): string {
  const top = DIMS.map((d, i) => ({ d, v: profile.vector[i] }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 2)
    .map((x) => DIMENSIONS[x.d].heard);
  const extras: string[] = [];
  if (profile.constraints.includes("fewLogins")) extras.push("without a wall of student logins");
  if (profile.constraints.includes("avoidAI")) extras.push("without AI that hands out answers");
  const tail = extras.length ? `, ${extras.join(" and ")}` : "";
  return `You described ${top[0]} and ${top[1]}. In fit space, ${result.category.phrase} sit closest to that${tail}.`;
}
