import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizedDotContributions, projectSpace } from "../src/lib/space-projection";
import { CATALOG } from "../src/lib/catalog";
import { cosine } from "../src/lib/dimensions";

test("PCA is deterministic and independent of corpus input order or extra quality data", () => {
  const user = [0.2, 0.6, 1, 0, 0.3, 0.1, 0.4, 0.2, 0.7, 0.1];
  const original = projectSpace(CATALOG, user);
  assert.deepEqual(projectSpace(CATALOG, user), original);
  assert.deepEqual(projectSpace([...CATALOG].reverse().map((tool) => ({ ...tool, competitiveness: 99 })), user), original);
  assert.equal(original.points.length, CATALOG.length);
  assert.ok(original.explainedVariance[0] >= original.explainedVariance[1]);
  assert.ok(original.explainedVariance.reduce((a, b) => a + b, 0) <= 1 + 1e-12);
  for (const point of [...original.points, original.user!]) {
    assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y));
    assert.ok(point.x >= 0.079 && point.x <= 0.921 && point.y >= 0.079 && point.y <= 0.921);
  }
  for (const point of original.points) {
    assert.ok(Math.abs(point.compatibility! - cosine(user, CATALOG.find((tool) => tool.id === point.id)!.vector)) < 1e-12);
  }
});

test("components are orthonormal and capture the largest covariance directions", () => {
  const projection = projectSpace(CATALOG, CATALOG[0].vector);
  const [a, b] = projection.components;
  assert.ok(Math.abs(Math.hypot(...a) - 1) < 1e-10);
  assert.ok(Math.abs(Math.hypot(...b) - 1) < 1e-10);
  assert.ok(Math.abs(a.reduce((sum, value, i) => sum + value * b[i], 0)) < 1e-10);
  const points = projectSpace([{ id: "a", vector: [1, 0] }, { id: "b", vector: [0, 1] }], [1, 1]);
  assert.ok(Math.abs(points.explainedVariance[0] - 1) < 1e-10);
  assert.ok(Math.abs(points.points[0].coordinates[1] - points.points[1].coordinates[1]) < 1e-10);
});

test("empty, single-point and coincident corpora remain finite without invented jitter", () => {
  assert.deepEqual(projectSpace([], []), { points: [], user: null, components: [[], []], mean: [], explainedVariance: [0, 0], omittedIds: [] });
  assert.ok(Number.isFinite(projectSpace([], [1, 0]).user!.x));
  const same = projectSpace([{ id: "a", vector: [1, 0] }, { id: "b", vector: [2, 0] }], [1, 0]);
  assert.deepEqual(same.explainedVariance, [0, 0]);
  assert.deepEqual(same.points.map(({ x, y }) => [x, y]), [[0.5, 0.5], [0.5, 0.5]]);
  assert.equal(same.user!.x, 0.5);
  assert.equal(projectSpace([{ id: "one", vector: [1] }], [1]).points[0].x, 0.5);
});

test("nonfinite, zero and mismatched vectors are omitted, not assigned fabricated positions", () => {
  const projection = projectSpace([
    { id: "nan", vector: [NaN, 1] }, { id: "zero", vector: [0, 0] },
    { id: "short", vector: [1] }, { id: "good", vector: [1, 0] },
  ], [0, 0]);
  assert.equal(projection.user, null);
  assert.deepEqual(projection.omittedIds, ["nan", "short", "zero"]);
  assert.equal(projection.points[0].compatibility, null);
  assert.equal(normalizedDotContributions([1, 0], [1]), null);
});

test("exact contributions retain negative and observed zero terms and withstand extreme scales", () => {
  const terms = normalizedDotContributions([-1, 0, 1], [1, 1, 1])!;
  assert.ok(terms.contributions[0] < 0);
  assert.equal(terms.contributions[1], 0);
  assert.equal(terms.total, 0);
  const huge = projectSpace([{ id: "huge", vector: [1e308, 1e308] }], [1e-308, 1e-308]);
  assert.ok(Number.isFinite(huge.points[0].x));
  assert.ok(Math.abs(huge.points[0].compatibility! - 1) < 1e-12);
  assert.equal(normalizedDotContributions([0, 0], [1, 1]), null);
});
