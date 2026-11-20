import { test } from "node:test";
import assert from "node:assert/strict";
import { buildProfile } from "../src/lib/interpret";
import { claimsFor, MAX_CLAIMS } from "../src/lib/heard";
import { DEMO_ANSWERS } from "../src/lib/questions";

test("what Meno heard from the demo classroom: who, what it needs, what to avoid", () => {
  const claims = claimsFor(buildProfile(DEMO_ANSWERS), DEMO_ANSWERS);
  assert.ok(claims.length > 2 && claims.length <= MAX_CLAIMS);
  assert.equal(claims[0].text, "You teach Year 9 physics, about 30 students.");
  assert.ok(claims.some((c) => c.id === "dim:inquiry"));
  assert.ok(claims.some((c) => c.text === "Some learners get lost in reading-heavy tools: dyslexia, EAL."));
  assert.ok(claims.some((c) => c.id === "c:avoidAI"));
  assert.ok(claims.every((c) => c.said), "every claim rests on the teacher's words");
});
