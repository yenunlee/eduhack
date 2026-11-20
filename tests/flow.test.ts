import { test } from "node:test";
import assert from "node:assert/strict";
import { pathFor, settle, stepFromPath, MAX_FOLLOW_UPS, SESSION_START, type Progress, type Step } from "../src/lib/flow";

const fresh: Progress = { questions: 6, answers: 0, followUps: 0 };
const answered: Progress = { ...fresh, answers: 6 };
const at = (phase: Step["phase"], index = 0): Step => ({ phase, index });

test("paths and steps round-trip", () => {
  for (const s of [at("dialogue", 0), at("dialogue", 5), at("matching"), at("evaluation"), at("follow-up", 0), at("follow-up", 3), at("results")]) {
    assert.deepEqual(stepFromPath(pathFor(s)), s);
  }
  assert.equal(pathFor(at("dialogue", 0)), SESSION_START);
  assert.equal(pathFor(at("follow-up", 0)), "/session/follow-up/1");
  assert.equal(stepFromPath("/session/dialogue/0"), null);
  assert.equal(stepFromPath("/session/check/1"), null, "the yes/no check-back is gone");
  assert.equal(stepFromPath("/session"), null);
  assert.deepEqual(stepFromPath("/session/results/"), at("results"));
});

test("nothing after the questions opens until they are answered", () => {
  assert.deepEqual(settle(at("dialogue", 3), fresh), at("dialogue", 0));
  assert.deepEqual(settle(at("evaluation"), fresh), at("dialogue", 0));
  assert.deepEqual(settle(at("results"), { ...fresh, answers: 3 }), at("dialogue", 3));
  assert.deepEqual(settle(at("dialogue", 1), { ...fresh, answers: 3 }), at("dialogue", 1), "earlier questions stay reachable");
});

test("after the questions, the evaluation and the tools are both open", () => {
  assert.deepEqual(settle(at("matching"), answered), at("matching"));
  assert.deepEqual(settle(at("evaluation"), answered), at("evaluation"));
  assert.deepEqual(settle(at("results"), answered), at("results"));
});

test("follow-ups open one round at a time", () => {
  assert.deepEqual(settle(at("follow-up", 0), answered), at("follow-up", 0));
  assert.deepEqual(settle(at("follow-up", 4), answered), at("follow-up", 0));
  assert.deepEqual(settle(at("follow-up", 2), { ...answered, followUps: 2 }), at("follow-up", 2));
  assert.deepEqual(settle(at("follow-up", 1), { ...answered, followUps: 3 }), at("follow-up", 1), "an earlier round can be said again");
  assert.deepEqual(settle(at("follow-up", 40), { ...answered, followUps: 40 }), at("follow-up", MAX_FOLLOW_UPS - 1));
});

test("adaptive routing follows server completion, not a fixed number of answers", async () => {
  const { settleAdaptive } = await import("../src/lib/flow");
  assert.deepEqual(settleAdaptive(at("results"), { complete: false, turn: 7, refining: false }), at("dialogue", 7));
  assert.deepEqual(settleAdaptive(at("dialogue", 0), { complete: false, turn: 3, refining: false }), at("dialogue", 3), "stale URLs cannot rewind a server session");
  assert.deepEqual(settleAdaptive(at("matching"), { complete: true, turn: 2, refining: false }), at("matching"), "the server can complete early");
  assert.deepEqual(settleAdaptive(at("dialogue", 2), { complete: true, turn: 2, refining: false }), at("evaluation"));
  assert.deepEqual(settleAdaptive(at("results"), { complete: false, turn: 5, refining: true }), at("follow-up", 5));
  assert.deepEqual(settleAdaptive(at("follow-up", 0), { complete: true, turn: 6, refining: true }), at("evaluation"));
  assert.deepEqual(settleAdaptive(at("results"), { complete: false, turn: 30, refining: true }), at("follow-up", 19));
});

test("session URLs accept twenty turns and reject impossible route indices", () => {
  assert.deepEqual(stepFromPath("/session/dialogue/20"), at("dialogue", 19));
  assert.equal(stepFromPath("/session/dialogue/21"), null);
  assert.equal(stepFromPath("/session/follow-up/21"), null);
  assert.equal(stepFromPath("/session/dialogue/99999999999999999999"), null);
});
