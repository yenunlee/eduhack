import { test } from "node:test";
import assert from "node:assert/strict";
import { buildProfile, readAnswer } from "../src/lib/interpret";
import { match } from "../src/lib/match";
import { DEMO_ANSWERS } from "../src/lib/questions";

test("demo classroom reads context, needs and constraints", () => {
  const p = buildProfile(DEMO_ANSWERS);
  assert.deepEqual(p.ages, [13, 14]);
  assert.equal(p.subject?.label, "Physics");
  assert.equal(p.size, 30);
  assert.ok(p.needs.includes("Dyslexia"));
  assert.ok(p.needs.includes("EAL"));
  assert.ok(p.constraints.includes("fewLogins"));
  assert.ok(p.constraints.includes("avoidAI"));
  assert.equal(p.contextLabel, "Year 9 physics");
});

test("demo classroom is asking for interactive simulations, PhET first", () => {
  const r = match(buildProfile(DEMO_ANSWERS));
  assert.equal(r.category.id, "sim");
  assert.equal(r.ranked[0].tool.id, "phet");
  assert.ok(r.gated.some((g) => g.reason === "generativeAI"));
});

test("matching is deterministic", () => {
  const a = match(buildProfile(DEMO_ANSWERS));
  const b = match(buildProfile(DEMO_ANSWERS));
  assert.deepEqual(a.ranked.map((x) => [x.tool.id, x.fit]), b.ranked.map((x) => [x.tool.id, x.fit]));
  assert.deepEqual(a.space.user, b.space.user);
});

test("negation flips a dimension", () => {
  const pos = readAnswer("They love games and competition.", 2).find((s) => s.label === "Games");
  const neg = readAnswer("I don't want games in my lesson.", 2).find((s) => s.label === "Games");
  assert.ok(pos && pos.weight > 0);
  assert.ok(neg && neg.weight < 0);
});

test("age gate excludes tools outside the learners' range", () => {
  const r = match(buildProfile(["I teach reception, four and five year olds."]));
  assert.ok(r.gated.some((g) => g.tool.id === "anki" && g.reason === "age"));
});

test("a revision-heavy classroom points to retrieval practice", () => {
  const r = match(buildProfile([
    "Year 11 history, GCSE class.",
    "They forget everything by the exam. Revision is the problem.",
    "Quiet practice, flashcards, recall of key facts.",
    "I set the work and track progress.",
    "Not really.",
    "Too many logins.",
  ]));
  assert.ok(["retrieval", "adaptive", "formative"].includes(r.category.id), r.category.id);
});
