import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOG, type Tool } from "../src/lib/catalog";
import { CRITERIA } from "../src/lib/criteria";
import { DIMS, assertVector, cosine, dot, normalize, vec } from "../src/lib/dimensions";
import { buildProfile, type Profile } from "../src/lib/interpret";
import { match, checkEligibility, MAX_TOP_K } from "../src/lib/match";
import { evaluateProduct, DEFAULT_EVALUATION_CONFIG, type ProductReview } from "../src/lib/product-evaluation";
import { CATEGORY_SOURCE_MAP, SOURCE_PROTOCOLS, SOURCE_CATEGORIES_WITHOUT_INVENTORY, sourceMappingFor } from "../src/lib/search-taxonomy";

function profile(overrides: Partial<Profile> = {}): Profile {
  return { ...buildProfile([]), category: "sim", vector: vec({ inquiry: 1 }), ...overrides };
}
function review(score: number, category: Tool["category"] = "sim"): ProductReview {
  return { category, criteria: Object.fromEntries(CRITERIA.map((c) => [c.id, {
    score, rationale: "Synthetic test assessment", provenance: [{ kind: "review", source: "test:synthetic-review" }],
  }])) };
}
function product(id: string, vector = vec({ inquiry: 1 }), extras: Partial<Tool> = {}): Tool {
  return { ...CATALOG[0], id, name: id, vector, subjects: ["any"], ...extras };
}
function close(a: number, b: number, epsilon = 1e-10): void { assert.ok(Math.abs(a - b) < epsilon, `${a} != ${b}`); }

test("quality reorders only the compatibility shortlist; improving excluded quality cannot buy entry", () => {
  const a = product("closest", vec({ inquiry: 1 }), { evaluation: review(20) });
  const b = product("second", vec({ inquiry: 1, feedback: 0.2 }), { evaluation: review(80) });
  const c = product("outside", vec({ inquiry: 1, feedback: 0.8 }), { evaluation: review(100) });
  const result = match(profile(), [c, b, a], { topK: 2 });
  assert.deepEqual(result.shortlist.productIds, ["closest", "second"]);
  assert.deepEqual(result.ranked.map((r) => r.tool.id), ["second", "closest"]);
  assert.deepEqual(result.ranked.map((r) => r.compatibilityRank), [2, 1]);
  assert.ok(result.excluded.find((r) => r.tool.id === "outside")?.reasons[0].includes("cutoff"));
  const changed = match(profile(), [{ ...a, evaluation: review(99) }, { ...b, evaluation: review(1) }, c], { topK: 2 });
  assert.deepEqual(changed.shortlist.productIds, result.shortlist.productIds);
  assert.deepEqual(changed.ranked.map((r) => r.tool.id), ["closest", "second"]);
  close(changed.ranked[0].fit, result.ranked[1].fit);
});

test("fit is exactly normalized dot product with no evidence, quality or welcome-AI multiplier", () => {
  const p = profile({ vector: vec({ inquiry: 0.3, practice: 0.8 }), constraints: ["welcomeAI"] });
  const t = product("ai", vec({ inquiry: 0.9, practice: 0.1 }), { generativeAI: true, evaluation: review(99), evidence: "low" });
  const a = match(p, [t]).ranked[0];
  const b = match({ ...p, vector: p.vector.map((x) => x * 1e300) }, [{ ...t, vector: t.vector.map((x) => x * 1e-300), evidence: "high" }]).ranked[0];
  close(a.compatibility, dot(normalize(p.vector), normalize(t.vector)));
  close(a.compatibility, b.compatibility); close(a.fit, a.cos);
  assert.deepEqual(a.factors, []);
});

test("explicit category isolates products before topK regardless of fit or quality elsewhere", () => {
  const chosen = product("chosen", vec({ inquiry: 0.2, feedback: 1 }));
  const other = product("other", vec({ inquiry: 1 }), { category: "tutor", evaluation: review(100, "tutor") });
  const result = match(profile(), [other, chosen], { topK: 1 });
  assert.equal(result.categorySelection, "explicit");
  assert.equal(result.ranked[0].tool.id, "chosen");
  assert.equal(result.shortlist.eligibleCount, 1);
  assert.equal(result.space.tools.length, 2);
  assert.equal(result.space.tools.find((t) => t.id === "other")?.rank, 0);
});

test("category inference uses top-two compatibility means independent of product quality", () => {
  const products = [product("a"), product("b", vec({ feedback: 1 }), { category: "create", evaluation: review(100, "create") })];
  const p = profile({ category: undefined });
  assert.equal(match(p, products).category.id, "sim");
  assert.equal(match(p, products.map((t) => ({ ...t, evaluation: review(0, t.category) }))).category.id, "sim");
});

test("full age range, subject and known hard constraints gate before the shortlist", () => {
  const p = profile({ ages: [10, 14], subject: { label: "Physics", group: "science" }, constraints: ["avoidAI", "fewLogins", "quickSetup", "lowCost", "sharedDevices", "privacy"] });
  const bad = product("perfect-but-ineligible", undefined, { ages: [11, 18], subjects: ["maths"], generativeAI: true, studentAccounts: "required", setup: "heavy", cost: "paid", supportsSharedDevices: false, privacyApproved: false });
  const good = product("eligible", vec({ inquiry: 1, feedback: 0.2 }), { ages: [10, 14], supportsSharedDevices: true, privacyApproved: true });
  const result = match(p, [bad, good], { topK: 1 });
  assert.equal(result.ranked[0].tool.id, "eligible");
  assert.deepEqual(result.gated[0].reasons, ["age", "generativeAI", "subject", "accounts", "setup", "cost", "devices", "privacy"]);
  assert.ok(checkEligibility(p, { ...good, ages: [8, 13] }).reasons.includes("age"));
  assert.ok(!checkEligibility(p, good).reasons.includes("age"));
});

test("unknown constraints remain unresolved without inventing a pass or privacy failure", () => {
  const p = profile({ ages: [10, 14], constraints: ["privacy", "sharedDevices", "lowCost", "avoidAI"] });
  const t = product("unknown", undefined, { unknownAttributes: ["ages", "generativeAI"], cost: "freemium", studentAccounts: "required" });
  const result = match(p, [t]);
  assert.equal(result.ranked.length, 1);
  assert.equal(result.ranked[0].eligibility.status, "unknown");
  assert.equal(result.ranked[0].eligibility.unknowns.length, 5);
  assert.equal(result.gated.length, 0);
});

test("unknown quality is nullable; 0 is a valid measured score and N/A does not reduce coverage", () => {
  const missing = evaluateProduct(product("missing"));
  assert.equal(missing.score, null); assert.equal(missing.evidenceCoverage, 0); assert.equal(missing.evidenceStatus, "unknown");
  assert.equal(missing.criteria.find((c) => c.id === "S3")?.status, "not-applicable");
  assert.equal(missing.criteria.find((c) => c.id === "L1")?.status, "unknown");
  const zero = evaluateProduct(product("zero", undefined, { evaluation: review(0) }));
  assert.equal(zero.score, 0); close(zero.evidenceCoverage, 1);
  const result = match(profile(), [product("a-unknown"), product("b-zero", undefined, { evaluation: review(0) })]);
  assert.deepEqual(result.ranked.map((r) => r.tool.id), ["b-zero", "a-unknown"]);
});

test("partial evidence uses only observed scores; threshold and coverage remain explicit", () => {
  const partial = review(70); delete partial.criteria.L3;
  const t = product("partial", undefined, { evaluation: partial });
  const result = evaluateProduct(t);
  close(result.score!, 70);
  close(result.evidenceCoverage, 1 - DEFAULT_EVALUATION_CONFIG.weights.sim.L3 / 25);
  assert.equal(result.evidenceStatus, "partial");
  assert.equal(result.criteria.find((c) => c.id === "L3")?.score, null);
  assert.equal(evaluateProduct(t, { config: { ...DEFAULT_EVALUATION_CONFIG, minimumCoverage: 1 } }).score, null);
  assert.equal(evaluateProduct(product("sparse", undefined, { evaluation: { category: "sim", criteria: { S1: review(70).criteria.S1 } } })).score, null);
});

test("unprovenanced, invalid, or mismatched-category assessments are unknown, never grades", () => {
  for (const score of [NaN, Infinity, -1, 101]) {
    const assessment = review(score);
    assert.equal(evaluateProduct(product("bad", undefined, { evaluation: assessment })).score, null);
  }
  const unprovenanced = review(90);
  for (const c of Object.values(unprovenanced.criteria)) c!.provenance = [];
  assert.equal(evaluateProduct(product("bad", undefined, { evaluation: unprovenanced })).score, null);
  assert.equal(evaluateProduct(product("wrong-category", undefined, { evaluation: review(90, "tutor") })).score, null);
});

test("PhET worked example needs explicit demo mode and is always labelled illustrative", () => {
  const phet = CATALOG.find((t) => t.id === "phet")!;
  assert.equal(evaluateProduct(phet).score, null);
  const example = evaluateProduct(phet, { demo: true });
  assert.equal(example.evidenceStatus, "illustrative");
  assert.ok(example.provenance.every((p) => p.kind === "illustrative"));
  assert.ok(example.score! > 0);
  const reviewed = { ...phet, evaluation: review(12) };
  close(evaluateProduct(reviewed, { demo: true }).score!, 12);
  assert.ok(CATALOG.filter((t) => t.id !== "phet").every((t) => evaluateProduct(t, { demo: true }).score === null));
});

test("AI checks follow the product, including creation tools and non-generative AI decisions", () => {
  const ai = evaluateProduct(product("creative-ai", undefined, { category: "create", generativeAI: true }));
  for (const id of ["S3", "S4", "L4"]) assert.equal(ai.criteria.find((c) => c.id === id)?.applicable, true);
  const nonAI = evaluateProduct(product("creative", undefined, { category: "create", generativeAI: false, aiDecisionMaking: false }));
  for (const id of ["S3", "S4", "L4"]) assert.equal(nonAI.criteria.find((c) => c.id === id)?.applicable, false);
  const decisions = evaluateProduct(product("adaptive", undefined, { generativeAI: false, aiDecisionMaking: true }));
  assert.equal(decisions.criteria.find((c) => c.id === "S4")?.applicable, true);
  assert.equal(decisions.criteria.find((c) => c.id === "S3")?.applicable, false);
  close(ai.criteria.reduce((s, c) => s + c.normalizedWeight, 0), 1);
  close(nonAI.criteria.reduce((s, c) => s + c.normalizedWeight, 0), 1);
});

test("ties are deterministic and use compatibility order then product id", () => {
  const products = [product("b", undefined, { evaluation: review(70) }), product("a", undefined, { evaluation: review(70) })];
  const a = match(profile(), products), b = match(profile(), [...products].reverse());
  assert.deepEqual(a.ranked.map((r) => r.tool.id), ["a", "b"]);
  assert.deepEqual(a.shortlist.productIds, b.shortlist.productIds);
});

test("empty and fully gated catalogues return no recommendation and finite orb coordinates", () => {
  for (const catalog of [[], [product("old", undefined, { ages: [90, 99] })]]) {
    const result = match(profile({ ages: [8, 14] }), catalog);
    assert.deepEqual(result.ranked, []); assert.equal(result.shortlist.selectedCount, 0);
    assert.ok(result.space.user.every(Number.isFinite));
    assert.ok(result.space.tools.every((t) => t.pos.every(Number.isFinite)));
  }
  const empty = match(profile({ category: undefined }), []);
  assert.equal(empty.categorySelection, "fallback");
  assert.equal(empty.categories.length, 0);
});

test("invalid user vectors fail explicitly; invalid product vectors are gated without NaN positions", () => {
  for (const vector of [[], [1], Array(10).fill(0), [NaN, ...Array(9).fill(1)], [Infinity, ...Array(9).fill(1)], Array(10)]) {
    assert.throws(() => match(profile({ vector }), []));
    const result = match(profile(), [product("bad", vector)]);
    assert.ok(result.gated[0].reasons.includes("invalidVector"));
    assert.equal(result.ranked.length, 0);
    assert.ok(result.space.tools[0].pos.every(Number.isFinite));
  }
  assert.throws(() => dot([1, 2], [1]));
  assert.throws(() => assertVector(Array(10)));
  assert.throws(() => cosine([1, Infinity], [1, 1]));
  assert.equal(normalize(vec({ inquiry: Number.MIN_VALUE }))[DIMS.indexOf("inquiry")], 1);
});

test("topK validates boundaries and categories with fewer entries remain short", () => {
  for (const topK of [0, -1, 1.5, MAX_TOP_K + 1, NaN, Infinity, null, "5"]) {
    assert.throws(() => match(profile(), [], { topK: topK as number }));
  }
  const products = Array.from({ length: 8 }, (_, i) => product(`product-${i}`));
  assert.equal(match(profile(), products).ranked.length, 5);
  assert.equal(match(profile(), products, { topK: 1 }).ranked.length, 1);
  assert.equal(match(profile(), products, { topK: MAX_TOP_K }).ranked.length, 8);
});

test("source taxonomy mapping is explicit and operational categories are not falsely inventoried", () => {
  assert.equal(Object.keys(SOURCE_PROTOCOLS).length, 11);
  assert.equal(Object.keys(CATEGORY_SOURCE_MAP).length, 11);
  assert.equal(CATEGORY_SOURCE_MAP.create.status, "implementation-choice");
  assert.equal(sourceMappingFor({ id: "aila", category: "tutor" }).sourceCategory, "planning-analytics");
  for (const missing of ["management-information", "safeguarding-reporting", "rostering-integration"] as const) assert.ok(SOURCE_CATEGORIES_WITHOUT_INVENTORY.includes(missing));
  const sim = evaluateProduct(product("sim"));
  assert.match(sim.criteria.find((c) => c.id === "L3")!.check, /Unseen prediction/);
});

test("unknown non-generative AI decisions do not become N/A", () => {
  const t = product("incomplete", undefined, { aiDecisionMaking: undefined });
  const result = evaluateProduct(t);
  assert.equal(result.criteria.find((c) => c.id === "S4")?.status, "unknown");
});

test("invalid weight configs fail instead of manufacturing coverage or product scores", () => {
  const huge = structuredClone(DEFAULT_EVALUATION_CONFIG);
  for (const c of CRITERIA) huge.weights.sim[c.id] = Number.MAX_VALUE;
  assert.throws(() => evaluateProduct(product("huge", undefined, { evaluation: review(80) }), { config: huge }));
  const zero = structuredClone(DEFAULT_EVALUATION_CONFIG);
  for (const c of CRITERIA) zero.weights.sim[c.id] = c.aiOnly ? 1 : 0;
  assert.throws(() => evaluateProduct(product("zero"), { config: zero }));
  for (const minimumCoverage of [NaN, -0.1, 1.1]) {
    assert.throws(() => evaluateProduct(product("bad"), { config: { ...DEFAULT_EVALUATION_CONFIG, minimumCoverage } }));
  }
});
