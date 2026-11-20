import { test } from "node:test";
import assert from "node:assert/strict";
import { CATEGORIES, CATALOG } from "../src/lib/catalog";
import { CRITERIA, WEIGHTS, criteriaFor, groupShares } from "../src/lib/criteria";

const ids = Object.keys(CATEGORIES) as (keyof typeof CATEGORIES)[];

test("there are eleven fundamental criteria, and every category weighs each one", () => {
  assert.equal(CRITERIA.length, 11);
  for (const id of ids) for (const c of CRITERIA) assert.ok(WEIGHTS[id][c.id] >= 0, `${id} ${c.id}`);
});

test("within a category the applied criteria share 100", () => {
  for (const id of ids) {
    const total = criteriaFor(id).applied.reduce((s, x) => s + x.share, 0);
    assert.ok(Math.abs(total - 100) < 1e-9, `${id}: ${total}`);
    const g = groupShares(id);
    assert.ok(Math.abs(g.Safety + g.Usability + g.Learning - 100) < 1e-9);
  }
});

test("AI-only checks use the individual product, including AI creation studios", () => {
  for (const tool of CATALOG) {
    const { applied, skipped } = criteriaFor(tool.category, tool);
    if (tool.generativeAI) {
      assert.equal(skipped.length, 0, `${tool.id} needs every AI check`);
      assert.ok(applied.some((a) => a.criterion.id === "S3"));
    } else {
      assert.ok(skipped.some((c) => c.id === "S3"), `${tool.id} skips generative output checks`);
    }
    assert.ok(Math.abs(applied.reduce((s, c) => s + c.share, 0) - 100) < 1e-9);
  }
});

test("categories weigh the criteria differently", () => {
  const top = (id: keyof typeof CATEGORIES) => criteriaFor(id).applied[0].criterion.id;
  assert.notEqual(top("access"), top("sim"));
  assert.ok(groupShares("tutor").Safety > groupShares("sim").Safety);
});
