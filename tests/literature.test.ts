import { test } from "node:test";
import assert from "node:assert/strict";
import { AREAS, SOURCES, areaCount, matches } from "../src/lib/literature";
import { REFERENCES } from "../src/lib/references";

test("every source is complete, linked and used for something", () => {
  assert.ok(SOURCES.length >= 100);
  for (const s of SOURCES) {
    assert.ok(s.title && s.short, s.title);
    assert.match(s.year, /^(\d{4}|n\.d\.)$/, s.title);
    assert.match(s.href, /^https:\/\//, s.title);
    assert.ok(s.uses.length > 0 && s.areas.length > 0, s.title);
  }
  assert.equal(new Set(SOURCES.map((s) => s.title.toLowerCase())).size, SOURCES.length, "no duplicates");
});

test("the reading guide's criteria sources and every runtime reference are listed", () => {
  for (const id of Object.keys(REFERENCES)) assert.ok(SOURCES.some((s) => s.refIds.includes(id)), id);
  const criteria = SOURCES.filter((s) => s.areas.some((a) => a === "safety" || a === "usability" || a === "learning"));
  assert.ok(criteria.length >= 40);
  for (const a of AREAS) assert.ok(areaCount(a.id) > 0, a.id);
});

test("search finds authors, topics and uses, ignoring case and accents", () => {
  const find = (q: string) => SOURCES.filter((s) => matches(s, q)).map((s) => s.short);
  assert.ok(find("hornbaek").some((n) => n.startsWith("Hornb")));
  assert.ok(find("Black Wiliam").includes("Black & Wiliam"));
  assert.ok(find("fit dimension retrieval").length >= 3);
  assert.equal(find("").length, SOURCES.length);
});
