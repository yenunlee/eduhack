import { test } from "node:test";
import assert from "node:assert/strict";
import { buildProfile } from "../src/lib/interpret";
import { match } from "../src/lib/match";
import { DEMO_ANSWERS, DEMO_FOLLOW_UPS } from "../src/lib/questions";

test("without follow-ups nothing changes", () => {
  const a = buildProfile(DEMO_ANSWERS);
  const b = buildProfile(DEMO_ANSWERS, []);
  assert.deepEqual(a.vector, b.vector);
  assert.equal(b.followUps, 0);
});

test("a follow-up replaces the class it corrects", () => {
  const p = buildProfile(DEMO_ANSWERS, ["Close, but they're year eight."]);
  assert.deepEqual(p.ages, [12, 13]);
  assert.equal(p.contextLabel, "Year 8 physics");
  assert.equal(p.followUps, 1);
});

test("a change of mind on AI flips the gate", () => {
  const before = match(buildProfile(DEMO_ANSWERS));
  const p = buildProfile(DEMO_ANSWERS, ["Actually AI is fine."]);
  assert.ok(p.constraints.includes("welcomeAI") && !p.constraints.includes("avoidAI"));
  assert.ok(before.gated.some((g) => g.reason === "generativeAI"));
  assert.ok(!match(p).gated.some((g) => g.reason === "generativeAI"));
});

test("pushing back damps a reading instead of nudging it", () => {
  const before = buildProfile(DEMO_ANSWERS);
  const after = buildProfile(DEMO_ANSWERS, ["Not really experiments."]);
  assert.ok(after.vector[2] < before.vector[2] * 0.6, `${before.vector[2]} → ${after.vector[2]}`);
});

test("the demo correction moves the class from simulations to retrieval practice", () => {
  assert.equal(match(buildProfile(DEMO_ANSWERS)).category.id, "sim");
  assert.equal(match(buildProfile(DEMO_ANSWERS, DEMO_FOLLOW_UPS.slice(0, 1))).category.id, "retrieval");
});

test("saying you don't mind a constraint lifts it", () => {
  const p = buildProfile(DEMO_ANSWERS, ["I don't mind logins."]);
  assert.ok(!p.constraints.includes("fewLogins"));
});
