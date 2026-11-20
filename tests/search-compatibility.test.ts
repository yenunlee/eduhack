import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOG, type Tool } from "../src/lib/catalog";
import { compareNeeds } from "../src/lib/compatibility";
import { CRITERIA } from "../src/lib/criteria";
import { DIMS, cosine, vec, type Dim } from "../src/lib/dimensions";
import { buildProfile, type Profile } from "../src/lib/interpret";
import { match, rank } from "../src/lib/match";
import { GET, POST } from "../src/app/api/search/route";

function profile(overrides: Partial<Profile> = {}): Profile {
  return { ...buildProfile([]), category: "sim", vector: vec({ inquiry: 1, feedback: 0.5 }), knownDimensions: ["inquiry", "feedback"], ...overrides };
}
function product(id: string, vector: number[], extras: Partial<Tool> = {}): Tool {
  return { ...CATALOG[0], id, name: id, vector, ...extras };
}
function scoreProduct(tool: Tool, score: number): Tool {
  return { ...tool, evaluation: { category: tool.category, criteria: Object.fromEntries(CRITERIA.map((c) => [c.id, {
    score, rationale: "Synthetic test score", provenance: [{ kind: "review", source: "test:compatibility-separation" }],
  }])) } };
}
function close(actual: number, expected: number): void { assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`); }

test("v2 ignores unrequested product capabilities in numerator, both norms, contributions and shortlist", () => {
  const p = profile();
  const narrow = product("a", vec({ inquiry: 0.8, feedback: 0.4 }));
  const broad = product("b", vec({ inquiry: 0.8, feedback: 0.4, creation: 1, collaboration: 0.9 }));
  const a = compareNeeds(p, narrow.vector), b = compareNeeds(p, broad.vector);
  assert.deepEqual(a, b);
  assert.equal(a.method, "known-positive-cosine");
  assert.deepEqual(a.activeDimensions, ["feedback", "inquiry"]);
  close(a.score, 1);
  const result = match(p, [broad, narrow], { topK: 1 });
  assert.equal(result.ranked[0].tool.id, "a", "equal support ties by id, not product breadth");
  assert.deepEqual(result.compatibilityModel.activeDimensions, ["feedback", "inquiry"]);
});

test("one known positive axis ties every positive capability regardless of magnitude", () => {
  const p = profile({ knownDimensions: ["inquiry"], vector: vec({ inquiry: 0.4 }) });
  for (const support of [Number.MIN_VALUE, 0.001, 0.5, 1]) {
    const comparison = compareNeeds(p, vec({ inquiry: support, feedback: 1 }));
    assert.equal(comparison.score, 1);
    assert.equal(comparison.contributions[DIMS.indexOf("inquiry")], 1);
  }
  const result = match(p, [product("a-small", vec({ inquiry: 0.01 })), product("b-large", vec({ inquiry: 1 }))]);
  assert.deepEqual(result.ranked.map((r) => r.compatibilityRank), [1, 2]);
  assert.match(result.compatibilityModel.limitation, /Direction-only/);
  assert.match(result.compatibilityModel.limitation, /one active need/);
});

test("known zero is preserved as observation metadata but excluded from the active mask", () => {
  const p = profile({ vector: vec({ inquiry: 1, feedback: 0, creation: 0.9 }), knownDimensions: ["feedback", "inquiry"] });
  const comparison = compareNeeds(p, vec({ inquiry: 0.6, feedback: 1, creation: 1 }));
  assert.deepEqual(comparison.activeDimensions, ["inquiry"]);
  assert.equal(comparison.userUnit[DIMS.indexOf("feedback")], 0);
  assert.equal(comparison.productUnit[DIMS.indexOf("feedback")], 0);
  assert.equal(comparison.userUnit[DIMS.indexOf("creation")], 0, "unlisted positive data is still not a known need");
  assert.equal(comparison.productUnit[DIMS.indexOf("creation")], 0);
  assert.deepEqual(p.knownDimensions, ["feedback", "inquiry"], "helper does not mutate observation metadata");
  assert.equal(comparison.score, 1);
  assert.deepEqual(match(p, [product("broad", vec({ inquiry: 0.6, feedback: 1 }))]).ranked[0].drivers, ["inquiry"]);
});

test("masked zero-support products have zero display terms and are excluded from the shortlist", () => {
  const p = profile({ knownDimensions: ["inquiry"] });
  for (const vector of [vec({ creation: 1 }), vec({})]) {
    const comparison = compareNeeds(p, vector);
    assert.equal(comparison.score, 0);
    assert.deepEqual(comparison.productUnit, Array(10).fill(0));
    assert.deepEqual(comparison.contributions, Array(10).fill(0));
    const result = match(p, [product("unsupported", vector)]);
    assert.equal(result.ranked.length, 0);
    assert.equal(result.gated[0].reason, "noActiveSupport");
    assert.match(result.excluded[0].reasons[0], /No declared capability on the active needs/);
    assert.equal(result.space.tools[0].fit, 0);
    assert.equal(result.space.tools[0].theta, 90);
    assert.equal(result.space.tools[0].gated, true);
    assert.ok(result.space.tools[0].pos.every(Number.isFinite));
  }
});

test("invalid, duplicate, sparse, empty and no-positive masks fail even with an empty catalogue", () => {
  const invalid: unknown[] = [null, "inquiry", [], ["inquiry", "inquiry"], ["bogus"], [null], ["access"], ["creation"], [, "inquiry"]];
  for (const knownDimensions of invalid) {
    const p = profile({ vector: vec({ inquiry: 1, access: 0, creation: 0 }), knownDimensions: knownDimensions as Dim[] });
    assert.throws(() => compareNeeds(p, vec({ inquiry: 1 })), RangeError);
    assert.throws(() => match(p, []), RangeError);
    assert.throws(() => rank(p, []), RangeError);
  }
  for (const vector of [[1], [NaN, ...Array(9).fill(1)]]) assert.throws(() => compareNeeds(profile(), vector));
});

test("legacy absent metadata retains full-vector cosine including breadth penalty and negative needs", () => {
  const p = profile({ vector: vec({ inquiry: 1 }), knownDimensions: undefined });
  const narrow = vec({ inquiry: 1 }), broad = vec({ inquiry: 1, creation: 1 });
  assert.equal(compareNeeds(p, narrow).score, 1);
  close(compareNeeds(p, broad).score, Math.SQRT1_2);
  assert.deepEqual(compareNeeds(p, broad).activeDimensions, DIMS);
  assert.equal(compareNeeds(p, broad).method, "legacy-full-cosine");
  const signed = { vector: vec({ inquiry: 1, practice: -0.5 }) };
  close(compareNeeds(signed, vec({ practice: 1, inquiry: 0.2 })).score, cosine(signed.vector, vec({ practice: 1, inquiry: 0.2 })));
  const result = match(p, [product("broad", broad), product("narrow", narrow)]);
  assert.equal(result.compatibilityModel.method, "legacy-full-cosine");
  assert.equal(result.ranked[0].tool.id, "narrow");
  assert.equal(match(p, [product("legacy-invalid-zero", vec({}))]).gated[0].reason, "invalidVector");
});

test("v2 category scores, drivers, rank, exact space fit/theta and helper contributions agree", () => {
  const p = profile();
  const products = [product("sim", vec({ inquiry: 0.8, feedback: 0.4, creation: 1 })), product("create", vec({ inquiry: 0.2, feedback: 0.8 }), { category: "create" })];
  const result = match(p, products);
  assert.equal(result.category.id, "sim");
  assert.equal(result.categorySelection, "explicit");
  for (const tool of products) {
    const comparison = compareNeeds(p, tool.vector);
    const point = result.space.tools.find((t) => t.id === tool.id)!;
    assert.equal(point.fit, comparison.score);
    assert.equal(point.theta, Math.acos(comparison.score) * 180 / Math.PI);
    close(comparison.contributions.reduce((a, b) => a + b, 0), comparison.score);
    close(point.pos.reduce((sum, x, i) => sum + x * result.space.user[i], 0), comparison.score);
    assert.equal(result.categories.find((c) => c.category.id === tool.category)!.cos, comparison.score);
  }
  const selected = result.ranked[0];
  assert.equal(selected.compatibility, compareNeeds(p, selected.tool.vector).score);
  assert.equal(selected.theta, result.space.tools.find((t) => t.id === selected.tool.id)!.theta);
  assert.deepEqual(selected.drivers, ["inquiry", "feedback"]);
});

test("v2 topK membership remains fit-only while quality reorders only the retained shortlist", () => {
  const p = profile();
  const a = scoreProduct(product("closest", vec({ inquiry: 1, feedback: 0.5 })), 10);
  const b = scoreProduct(product("second", vec({ inquiry: 1, feedback: 0.3 })), 80);
  const c = scoreProduct(product("outside", vec({ inquiry: 0.1, feedback: 1 })), 100);
  const result = match(p, [c, b, a], { topK: 2 });
  assert.deepEqual(result.shortlist.productIds, ["closest", "second"]);
  assert.deepEqual(result.ranked.map((r) => r.tool.id), ["second", "closest"]);
  const changed = match(p, [scoreProduct(a, 99), scoreProduct(b, 0), scoreProduct(c, 100)], { topK: 2 });
  assert.deepEqual(changed.shortlist.productIds, result.shortlist.productIds);
  assert.deepEqual(changed.ranked.map((r) => r.tool.id), ["closest", "second"]);
});

test("strict search POST accepts knownDimensions and discloses the versioned compatibility policy", async () => {
  const p = profile({ vector: vec({ inquiry: 1 }), knownDimensions: ["inquiry", "feedback"] });
  const response = await POST(new Request("http://localhost/api/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ profile: p }) }));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.compatibilityModel.method, "known-positive-cosine");
  assert.deepEqual(body.compatibilityModel.activeDimensions, ["inquiry"]);
  assert.match(body.configVersion, /^two-stage-2026-11-19-v2\//);
  const config = await GET().json();
  assert.equal(typeof config.compatibilityMethods["known-positive-cosine"], "string");
  assert.equal(typeof config.compatibilityMethods["legacy-full-cosine"], "string");
  assert.match(config.compatibilityPolicyProvenance, /not research-validated/);
  for (const knownDimensions of [null, [], ["inquiry", "inquiry"], ["bogus"], ["feedback"]]) {
    const bad = await POST(new Request("http://localhost/api/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ profile: { ...p, knownDimensions } }) }));
    assert.equal(bad.status, 400);
    assert.equal((await bad.json()).error.code, "INVALID_INPUT");
  }
});

test("v2 requires an explicit category and bounded user/product values; legacy signed scales remain valid", async () => {
  assert.throws(() => match(profile({ category: undefined }), []), /explicit supported category/);
  for (const value of [-0.01, 1.01]) {
    assert.throws(() => compareNeeds(profile({ vector: vec({ inquiry: value }) }), vec({ inquiry: 1 })), /\[0,1\]/);
    assert.throws(() => compareNeeds(profile(), vec({ inquiry: value })), /\[0,1\]/);
    const result = match(profile(), [product("out-of-range", vec({ inquiry: value }))]);
    assert.equal(result.gated[0].reason, "invalidVector");
  }
  for (const invalidProfile of [profile({ category: undefined }), profile({ vector: vec({ inquiry: -0.1 }) }), profile({ vector: vec({ inquiry: 1.01 }) })]) {
    const response = await POST(new Request("http://localhost/api/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ profile: invalidProfile }) }));
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, "INVALID_INPUT");
  }
  const legacy = profile({ category: undefined, knownDimensions: undefined, vector: vec({ inquiry: 100, practice: -25 }) });
  assert.equal(match(legacy, [product("legacy", vec({ inquiry: 100 }))]).categorySelection, "inferred");
});

test("v2 proportional capability vectors tie without implying equal absolute support", () => {
  const p = profile();
  const high = compareNeeds(p, vec({ inquiry: 1, feedback: 0.5 }));
  const low = compareNeeds(p, vec({ inquiry: 0.1, feedback: 0.05 }));
  close(high.score, low.score);
  close(high.score, 1);
});
