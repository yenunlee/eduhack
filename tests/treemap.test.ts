import { test } from "node:test";
import assert from "node:assert/strict";
import { squarify } from "../src/lib/treemap";
import { CATEGORIES } from "../src/lib/catalog";
import { CRITERIA, criteriaMap, leadingGroup } from "../src/lib/criteria";

const close = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) < eps;
const overlap = (a: { x: number; y: number; w: number; h: number }, b: typeof a) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

test("a squarified treemap fills its box, in proportion, without overlaps", () => {
  const items = [6, 6, 4, 3, 2, 2, 1].map((value, i) => ({ key: i, value }));
  const box = { x: 0, y: 0, w: 6, h: 4 };
  const tiles = squarify(items, box);
  assert.equal(tiles.length, items.length);
  assert.ok(close(tiles.reduce((s, t) => s + t.w * t.h, 0), 24));
  for (const t of tiles) {
    assert.ok(close(t.w * t.h, (t.value / 24) * 24), "area follows value");
    assert.ok(t.x >= -1e-9 && t.y >= -1e-9 && t.x + t.w <= 6 + 1e-9 && t.y + t.h <= 4 + 1e-9);
  }
  for (let i = 0; i < tiles.length; i++) for (let j = i + 1; j < tiles.length; j++) assert.ok(overlap(tiles[i], tiles[j]) < 1e-9);
});

test("zero values get no tile", () => {
  assert.equal(squarify([{ key: "a", value: 0 }, { key: "b", value: 2 }], { x: 0, y: 0, w: 1, h: 1 }).length, 1);
});

test("every category's criteria map covers the box, and skipped criteria collapse", () => {
  for (const id of Object.keys(CATEGORIES) as (keyof typeof CATEGORIES)[]) {
    const map = criteriaMap(id, 2.4);
    assert.equal(Object.keys(map).length, CRITERIA.length);
    const area = Object.values(map).reduce((s, t) => s + t.w * t.h, 0);
    assert.ok(close(area, 1, 1e-6), `${id}: ${area}`);
    for (const t of Object.values(map)) if (!t.share) assert.equal(t.w * t.h, 0);
  }
  assert.equal(leadingGroup("sim"), "Learning");
});
