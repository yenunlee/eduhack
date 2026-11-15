import assert from "node:assert/strict";
import test from "node:test";
import { catalogue } from "../src/lib/catalogue";
import { emptyFindings, summarise } from "../src/lib/rubric";
test("sample reports expose scoped scores, missing inputs and different recommendations", () => {
  const sample = catalogue.map((t) => summarise(t.baseline!.findings, t.ai));
  assert.deepEqual(
    sample[0].badges.map((b) => b.score),
    [100, 83, 83],
  );
  assert.equal(sample[0].recommendation, "Pilot first");
  assert.equal(sample[1].badges[1].status, "Concerns found");
  assert.equal(sample[2].recommendation, "Hold for more evidence");
});
test("unknown evidence stays unscored and critical failures take precedence", () => {
  const findings = emptyFindings("Unknown");
  assert(summarise(findings, "Unknown").badges.every((b) => b.score === null));
  assert.equal(
    summarise(findings, "Unknown").recommendation,
    "Hold for more evidence",
  );
  findings[0].gate = "Failed";
  assert.equal(summarise(findings, "Unknown").recommendation, "Do not adopt");
});
test("low-strength evidence cannot count towards coverage", () => {
  const findings = structuredClone(catalogue[0].baseline!.findings);
  findings
    .filter((f) => f.id === "U1" || f.id === "U2")
    .forEach((f) => {
      f.evidence!.strength = "Low";
    });
  assert.equal(summarise(findings, "No").badges[1].score, null);
});
