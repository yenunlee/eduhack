import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOG } from "../src/lib/catalog";
import {
  audienceScore,
  classroomPrompts,
  demoReview,
  educatorPrompts,
  quantifyReview,
  readReview,
  reviewQueue,
  seededScore,
  usageWeight,
  type SavedReview,
} from "../src/lib/reviews";

const tool = (id: string) => CATALOG.find((t) => t.id === id)!;

test("a review is read onto the criteria, with direction and intensity", () => {
  const up = readReview("It's really easy to set up.");
  const hedged = readReview("It's a bit wordy.");
  const flipped = readReview("Results didn't improve.");
  assert.equal(up[0].criterion, "U3");
  assert.ok(up[0].weight > 1, "really strengthens");
  assert.ok(hedged[0].weight < 0 && hedged[0].weight > -1, "a bit softens a fault");
  assert.equal(flipped[0].criterion, "L3");
  assert.ok(flipped[0].weight < 0);
});

test("the platform scores a review; the reviewer never picks a number", () => {
  const good = quantifyReview(tool("phet"), demoReview(tool("phet"), "classroom"), "classroom");
  const poor = quantifyReview(tool("quizlet"), ["Results didn't improve much, and it just says right or wrong.", "Logins were a nightmare and there are adverts."], "classroom");
  assert.ok(good.score !== null && good.score >= 70, `good ${good.score}`);
  assert.ok(poor.score !== null && poor.score <= 35, `poor ${poor.score}`);
  assert.ok(good.criteria.every((c) => c.quote.length > 0), "every score rests on the reviewer's words");
});

test("a review that says too little is not scored", () => {
  const q = quantifyReview(tool("phet"), ["We used it."], "classroom");
  assert.equal(q.score, null);
  assert.equal(q.criteria.length, 0);
});

test("criteria that do not apply are never scored", () => {
  const q = quantifyReview(tool("phet"), ["It gives them the answers."], "classroom");
  assert.ok(!q.criteria.some((c) => c.id === "L4"), "L4 is for generative AI only");
});

test("longer use earns a review more weight, and own reviews move the audience score", () => {
  assert.ok(usageWeight(14) > usageWeight(2));
  const before = audienceScore("phet", "classroom", []);
  const mine: SavedReview[] = [{ toolId: "phet", audience: "classroom", score: 100, weeks: 14, at: 0 }];
  const after = audienceScore("phet", "classroom", mine);
  assert.equal(after.count, before.count + 1);
  assert.ok((after.score ?? 0) > (before.score ?? 0));
});

test("seeded scores are stable, and some tools have no educator review yet", () => {
  assert.deepEqual(seededScore("phet", "educator"), seededScore("phet", "educator"));
  assert.ok(CATALOG.some((t) => seededScore(t.id, "educator").count === 0));
});

test("the educator queue puts the biggest gap between the audiences first", () => {
  const q = reviewQueue([]);
  const gap = (x: (typeof q)[number]) => x.classroom.count / (x.educator.count + 1);
  for (let i = 1; i < q.length; i++) assert.ok(gap(q[i - 1]) >= gap(q[i]));
  const reviewed: SavedReview[] = [{ toolId: q[0].tool.id, audience: "educator", score: 80, weeks: null, at: 0 }];
  assert.notEqual(reviewQueue(reviewed)[0].tool.id, q[0].tool.id, "a reviewed product makes way");
});

test("prompts: open questions for teachers, criterion-led for educators", () => {
  assert.equal(classroomPrompts(tool("phet")).length, 3);
  const e = educatorPrompts(tool("quizlet"));
  assert.equal(e.length, 3);
  assert.match(e[0].text, /feedback/i, "the heaviest criterion for retrieval tools leads");
});
