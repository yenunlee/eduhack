import assert from "node:assert/strict";
import { test } from "node:test";
import { DIMS } from "../src/lib/dimensions";
import { LIMITS } from "../src/server/interview/config";
import { DemoInterviewProvider } from "../src/server/interview/demo-provider";
import { INTERVIEW_DEMO_ANSWERS } from "../src/lib/questions";
import { InterviewFailure } from "../src/server/interview/errors";
import type { InterviewProvider, ProviderInput } from "../src/server/interview/provider";
import { emptyTurn, toProfile, validateTurn, type ModelTurn } from "../src/server/interview/schema";
import { InterviewService, parseRequest } from "../src/server/interview/service";

const CATEGORY = "I need interactive simulations.";
const CONTEXT = "I teach physics to ages 12–14, and need free tools with no logins.";
function categorized(): ModelTurn {
  const t = emptyTurn();
  t.assessment.category = "sim"; t.assessment.categoryConfidence = .9; t.categoryEvidence = [CATEGORY];
  t.assessment.dimensions.find(d => d.id === "inquiry")!.value = .9;
  Object.assign(t.assessment.dimensions.find(d => d.id === "inquiry")!, { confidence: .8, evidence: ["interactive simulations"] });
  t.question = { text: "What would the class use the simulations to investigate?", hint: "A task or concept is enough." };
  return t;
}
function ready(sufficient = true): ModelTurn {
  const t = categorized(); t.outcome = "ready"; t.question = null;
  t.context = { ages: [12, 14], ageLabel: "Ages 12–14", subject: { label: "Physics", group: "science" }, size: null,
    constraints: ["lowCost", "fewLogins"], needs: ["Investigating with simulations"], contextLabel: "Physics class",
    evidence: [CONTEXT], constraintsChecked: true };
  // Live interviews finish only with six known dimensions (two positive); the extras quote the CONTEXT answer.
  if (sufficient) for (const [id, value] of [["feedback", .5], ["scaffold", .5], ["collaboration", 0], ["play", 0], ["access", 0]] as const) {
    Object.assign(t.assessment.dimensions.find(d => d.id === id)!, { value, confidence: .8, evidence: ["no logins"] });
  }
  t.assessment.summary = "Your physics class needs simulations, free access and no pupil accounts.";
  return t;
}
function fixture(generate: InterviewProvider["generate"]) { return new InterviewService({ providers: { openai: { id: "openai", generate } }, instructions: async () => "test instruction" }); }
const hasCode = (code: string) => (e: unknown) => e instanceof InterviewFailure && e.code === code;

// These fixtures exercise orchestration and validation, not real model quality.
test("start is category-first and unknowns never become observed zeros", async () => {
  const service = fixture(async () => emptyTurn());
  const response = await service.handle({ action: "start" });
  assert.equal(response.provider, "openai"); assert.equal(response.profile, null); assert.equal(response.complete, false);
  assert.equal(response.turn, 0); assert.match(response.sessionToken, /^[\w-]{43}$/);
  assert.deepEqual(response.assessment.dimensions.map(d => d.value), DIMS.map(() => null));
  assert.equal(response.messages.length, 1);
});

test("provider-generated follow-up branches are preserved instead of replaced by a fixed script", async () => {
  const inputs: ProviderInput[] = [];
  const service = fixture(async input => {
    inputs.push(structuredClone(input));
    if (input.action === "start") return emptyTurn();
    const t = categorized();
    const latest = input.transcript.at(-1)?.content;
    t.question = latest === "We share one device."
      ? { text: "How will pupils take turns using the shared device?", hint: "Describe the activity." }
      : { text: "Which access support do your pupils use?", hint: "Describe what helps them participate." };
    return t;
  });
  const a = await service.handle({ action: "start" });
  await service.handle({ action: "answer", sessionToken: a.sessionToken, answer: CATEGORY });
  const device = await service.handle({ action: "answer", sessionToken: a.sessionToken, answer: "We share one device." });
  assert.match(device.question!.text, /take turns/);
  const access = await service.handle({ action: "answer", sessionToken: a.sessionToken, answer: "They need reading support." });
  assert.match(access.question!.text, /access support/);
  assert.equal(inputs.at(-1)!.previous!.question!.text, device.question!.text);
  assert.equal(access.turn, 3);
});

test("sufficient context completes early, normal profile shape is derived, refinement preserves same interview", async () => {
  const inputs: ProviderInput[] = [];
  const service = fixture(async input => {
    inputs.push(structuredClone(input));
    if (input.action === "start") return emptyTurn();
    if (input.turn === 1) return categorized();
    const t = ready();
    if (input.action === "refine") { t.outcome = "interviewing"; t.question = { text: "What should I adjust about your physics class?", hint: "Tell me the correction." }; }
    if (input.transcript.at(-1)?.content === "Correction: paid tools are fine.") {
      t.context.constraints = ["fewLogins"]; t.context.evidence.push("paid tools are fine");
    }
    return t;
  });
  const start = await service.handle({ action: "start" });
  await service.handle({ action: "answer", sessionToken: start.sessionToken, answer: CATEGORY });
  const done = await service.handle({ action: "answer", sessionToken: start.sessionToken, answer: CONTEXT });
  assert.equal(done.complete, true); assert.equal(done.outcome, "ready"); assert.equal(done.turn, 2);
  assert.equal(done.profile!.category, "sim"); assert.equal(done.profile!.vector[DIMS.indexOf("inquiry")], .9);
  assert.equal(done.profile!.vector[DIMS.indexOf("practice")], 0); assert.equal(done.assessment.dimensions[0].value, null);
  assert.equal(done.question, null);
  await assert.rejects(service.handle({ action: "answer", sessionToken: done.sessionToken, answer: "More" }), hasCode("SESSION_COMPLETE"));
  const reopened = await service.handle({ action: "refine", sessionToken: done.sessionToken });
  assert.equal(reopened.complete, false); assert.equal(reopened.sessionToken, done.sessionToken);
  assert.deepEqual(inputs.at(-1)!.previous!.context.constraints, ["lowCost", "fewLogins"]);
  const corrected = await service.handle({ action: "answer", sessionToken: reopened.sessionToken, answer: "Correction: paid tools are fine." });
  assert.equal(corrected.complete, true); assert.equal(corrected.profile!.followUps, 1);
  assert.deepEqual(corrected.profile!.constraints, ["fewLogins"]);
  assert.ok(corrected.messages.some(m => m.content === CONTEXT));
});

test("unsupported requests finish honestly without a recommendation profile", async () => {
  const service = fixture(async input => {
    const t = emptyTurn();
    if (input.action !== "start") {
      t.outcome = "unsupported"; t.question = null;
      t.assessment.summary = "The catalogue does not cover attendance management systems.";
      t.assessment.missing = ["MIS catalogue coverage"];
    }
    return t;
  });
  const s = await service.handle({ action: "start" });
  const r = await service.handle({ action: "answer", sessionToken: s.sessionToken, answer: "I need a school attendance system." });
  assert.equal(r.outcome, "unsupported"); assert.equal(r.complete, true); assert.equal(r.profile, null); assert.equal(r.assessment.category, null);
});

test("provider errors do not mutate state and retry does not duplicate the failed answer", async () => {
  let fails = true;
  const service = fixture(async input => {
    if (input.action === "start") return emptyTurn();
    if (fails) { fails = false; throw new InterviewFailure("PROVIDER_TIMEOUT", "Timed out", 504, true); }
    assert.equal(input.turn, 1);
    assert.equal(input.transcript.filter(m => m.role === "user").length, 1);
    assert.equal(input.previous!.assessment.category, null);
    return categorized();
  });
  const s = await service.handle({ action: "start" });
  await assert.rejects(service.handle({ action: "answer", sessionToken: s.sessionToken, answer: CATEGORY }), hasCode("PROVIDER_TIMEOUT"));
  const r = await service.handle({ action: "answer", sessionToken: s.sessionToken, answer: CATEGORY });
  assert.equal(r.turn, 1); assert.equal(r.provider, "openai");
});

test("opaque tokens reject tampering, expire and isolate transcripts", async () => {
  let time = 0;
  const service = new InterviewService({ providers: { openai: { id: "openai", generate: async () => emptyTurn() } }, instructions: async () => "test", now: () => time, ttlMs: 100 });
  const a = await service.handle({ action: "start" }); const b = await service.handle({ action: "start" });
  assert.notEqual(a.sessionToken, b.sessionToken);
  await assert.rejects(service.handle({ action: "answer", sessionToken: "x".repeat(43), answer: "hello" }), hasCode("SESSION_EXPIRED"));
  time = 100;
  await assert.rejects(service.handle({ action: "answer", sessionToken: a.sessionToken, answer: "hello" }), hasCode("SESSION_EXPIRED"));
});

test("concurrent answers are rejected while the current turn is pending", async () => {
  let release!: (t: ModelTurn) => void;
  let started!: () => void;
  const pending = new Promise<void>(resolve => { started = resolve; });
  const service = fixture(async input => input.action === "start" ? emptyTurn() : new Promise<ModelTurn>(resolve => { release = resolve; started(); }));
  const s = await service.handle({ action: "start" });
  const first = service.handle({ action: "answer", sessionToken: s.sessionToken, answer: CATEGORY });
  await pending;
  await assert.rejects(service.handle({ action: "answer", sessionToken: s.sessionToken, answer: CATEGORY }), hasCode("SESSION_BUSY"));
  release(categorized()); assert.equal((await first).turn, 1);
});

test("bounded store rejects excess starts and frees failed starts", async () => {
  let fail = true;
  const service = new InterviewService({ maxSessions: 1, instructions: async () => "test", providers: { openai: { id: "openai", generate: async () => {
    if (fail) { fail = false; throw new Error("fixture failure"); } return emptyTurn();
  } } } });
  await assert.rejects(service.handle({ action: "start" }));
  await service.handle({ action: "start" });
  await assert.rejects(service.handle({ action: "start" }), hasCode("SESSION_CAPACITY"));
});

test("strict request validation rejects trusted-looking client state and oversize inputs", () => {
  for (const r of [{ action: "start", profile: {} }, { action: "start", messages: [] }, { action: "start", demo: "yes" }, { action: "answer", sessionToken: "bad", answer: "hi" }, { action: "start", answer: "hi" }, { action: "other" }, []]) {
    assert.throws(() => parseRequest(r), hasCode("INVALID_REQUEST"));
  }
  assert.throws(() => parseRequest({ action: "answer", sessionToken: "a".repeat(43), answer: "x".repeat(LIMITS.maxAnswerChars + 1) }), hasCode("INPUT_TOO_LARGE"));
});

test("schema rejects hallucinated evidence, duplicate dimensions, nonfinite values and false readiness", () => {
  const transcript = [{ role: "user" as const, content: CATEGORY }, { role: "user" as const, content: CONTEXT }];
  const variants: ModelTurn[] = [];
  let t = ready(); t.assessment.dimensions[0] = t.assessment.dimensions[2]; variants.push(t);
  t = ready(); t.assessment.dimensions[2].value = 1.1; variants.push(t);
  t = ready(); t.assessment.dimensions[2].confidence = NaN; variants.push(t);
  t = ready(); t.assessment.dimensions[2].evidence = ["The teacher said this but actually did not."]; variants.push(t);
  t = ready(); t.assessment.dimensions[0].value = 0; variants.push(t);
  t = ready(); t.context.constraints = ["avoidAI", "welcomeAI"]; variants.push(t);
  t = ready(); t.context.constraintsChecked = false; variants.push(t);
  t = ready(); t.assessment.category = null; variants.push(t);
  t = ready(); t.question = { text: "First question? Second question?", hint: "" }; variants.push(t);
  for (const variant of variants) assert.throws(() => validateTurn(variant, transcript), hasCode("INVALID_PROVIDER_RESPONSE"));
  assert.throws(() => validateTurn({ ...ready(), extra: "not in schema" }, transcript), hasCode("INVALID_PROVIDER_RESPONSE"));
  assert.equal(validateTurn(ready(), transcript).outcome, "ready");
});

test("explicit demo remains labelled and requires sample text rather than inventing an assessment", async () => {
  const service = new InterviewService({ providers: { demo: new DemoInterviewProvider() }, instructions: async () => "test" });
  const s = await service.handle({ action: "start", demo: true });
  assert.equal(s.provider, "demo"); assert.match(s.assessment.summary, /scripted/);
  const unrecognized = await service.handle({ action: "answer", sessionToken: s.sessionToken, answer: "Make up my preferences" });
  assert.equal(unrecognized.profile, null);
  assert.equal(unrecognized.question!.text, s.question!.text, "an unscripted answer does not advance the script");
  let done = unrecognized;
  for (const answer of INTERVIEW_DEMO_ANSWERS) done = await service.handle({ action: "answer", sessionToken: s.sessionToken, answer });
  assert.equal(done.complete, true); assert.equal(done.provider, "demo"); assert.equal(done.profile!.category, "sim");
  await assert.rejects(service.handle({ action: "refine", sessionToken: s.sessionToken, demo: false }), hasCode("INVALID_REQUEST"));
});

test("reopening without answers cannot bypass the bounded request budget", async () => {
  const service = fixture(async () => emptyTurn());
  const s = await service.handle({ action: "start" });
  for (let i = 1; i < LIMITS.maxRequestsPerSession; i++) await service.handle({ action: "refine", sessionToken: s.sessionToken });
  await assert.rejects(service.handle({ action: "refine", sessionToken: s.sessionToken }), hasCode("INTERVIEW_LIMIT"));
});

test("expiry timer deletes private state without depending on the next request's clock", async () => {
  const service = new InterviewService({ providers: { openai: { id: "openai", generate: async () => emptyTurn() } },
    instructions: async () => "test", now: () => 0, ttlMs: 10, maxSessions: 1 });
  const s = await service.handle({ action: "start" });
  await new Promise(resolve => setTimeout(resolve, 20));
  await assert.rejects(service.handle({ action: "refine", sessionToken: s.sessionToken }), hasCode("SESSION_EXPIRED"));
  await service.handle({ action: "start" });
});

test("validation diagnostics contain static path/rule only, never offending evidence", () => {
  const t = ready(); t.assessment.dimensions[2].evidence = ["private fabricated phrase"];
  assert.throws(() => validateTurn(t, [{ role: "user", content: CATEGORY }, { role: "user", content: CONTEXT }]), error => {
    assert.ok(error instanceof InterviewFailure);
    assert.deepEqual(error.diagnostic, { path: "assessment.dimensions[2].evidence", rule: "verbatim_user_quote" });
    assert.doesNotMatch(JSON.stringify(error), /private fabricated phrase/);
    return true;
  });
});

test("unknown context uses a neutral display label without inventing classroom facts", () => {
  const t = emptyTurn(); t.context.contextLabel = "";
  const result = validateTurn(t, []);
  assert.equal(result.context.contextLabel, "Your classroom");
  assert.equal(result.context.ages, null); assert.equal(result.context.subject, null);
  assert.deepEqual(result.context.evidence, []);
});

test("evidence strips one balanced quote wrapper only when the interior is exact user text", () => {
  const transcript = [{ role: "user" as const, content: CATEGORY }, { role: "user" as const, content: CONTEXT }];
  for (const [open, close] of [['"', '"'], ["'", "'"], ["“", "”"], ["‘", "’"]]) {
    const t = ready();
    t.categoryEvidence = [open + CATEGORY + close];
    t.assessment.dimensions[2].evidence = [open + "interactive simulations" + close];
    t.context.evidence = [open + CONTEXT + close];
    const result = validateTurn(t, transcript);
    assert.deepEqual(result.categoryEvidence, [CATEGORY]);
    assert.deepEqual(result.assessment.dimensions[2].evidence, ["interactive simulations"]);
    assert.deepEqual(result.context.evidence, [CONTEXT]);
  }
});

test("already exact quoted user words are preserved in every evidence array", () => {
  for (const [open, close] of [['"', '"'], ["'", "'"], ["“", "”"], ["‘", "’"]]) {
    const t = ready();
    t.categoryEvidence = [open + CATEGORY + close];
    t.assessment.dimensions[2].evidence = [open + "interactive simulations" + close];
    t.context.evidence = [open + CONTEXT + close];
    const original = structuredClone(t);
    const transcript = [{ role: "user" as const, content: [t.categoryEvidence[0], t.assessment.dimensions[2].evidence[0], t.context.evidence[0]].join("\n") }];
    const result = validateTurn(t, transcript);
    assert.deepEqual(result.categoryEvidence, original.categoryEvidence);
    assert.deepEqual(result.assessment.dimensions[2].evidence, original.assessment.dimensions[2].evidence);
    assert.deepEqual(result.context.evidence, original.context.evidence);
  }
});

test("evidence wrappers do not permit paraphrase, changed text, extra layers or assistant-only quotes", () => {
  const transcript = [
    { role: "user" as const, content: CATEGORY }, { role: "user" as const, content: CONTEXT },
    { role: "assistant" as const, content: "virtual physics labs" },
  ];
  const unverifiable = [
    '"virtual physics labs"', '"Interactive simulations"', '"interactive  simulations"',
    '"interactive … simulations"', '"interactive simulations!"', '" interactive simulations "',
    '""interactive simulations""', '“interactive simulations"', '"interactive simulations',
    '""', "‘’",
  ];
  for (const quote of unverifiable) {
    for (const field of ["category", "dimension", "context"]) {
      const t = ready();
      if (field === "category") t.categoryEvidence = [quote];
      if (field === "dimension") t.assessment.dimensions[2].evidence = [quote];
      if (field === "context") t.context.evidence = [quote];
      assert.throws(() => validateTurn(t, transcript), hasCode("INVALID_PROVIDER_RESPONSE"), `${field} accepted unverifiable evidence`);
    }
  }
});

test("service derives hasAnswer from the current request and still rejects a completed reopen", async () => {
  const inputs: ProviderInput[] = [];
  const service = fixture(async input => {
    inputs.push(structuredClone(input));
    if (input.action === "start") return emptyTurn();
    if (input.turn === 1) return categorized();
    // Deliberately violate the reopen contract to verify the independent service guard.
    return ready();
  });
  const s = await service.handle({ action: "start" });
  assert.equal(inputs.at(-1)!.hasAnswer, false);
  await service.handle({ action: "answer", sessionToken: s.sessionToken, answer: CATEGORY });
  assert.equal(inputs.at(-1)!.hasAnswer, true);
  await service.handle({ action: "answer", sessionToken: s.sessionToken, answer: CONTEXT });
  await assert.rejects(service.handle({ action: "refine", sessionToken: s.sessionToken }), hasCode("INVALID_PROVIDER_RESPONSE"));
  assert.equal(inputs.at(-1)!.hasAnswer, false);
  assert.equal(inputs.at(-1)!.previous!.outcome, "ready");
  const corrected = await service.handle({ action: "refine", sessionToken: s.sessionToken, answer: "The same constraints still apply." });
  assert.equal(inputs.at(-1)!.hasAnswer, true);
  assert.equal(corrected.outcome, "ready"); assert.equal(corrected.question, null);
  assert.equal(corrected.profile!.category, "sim");
});

test("profile derives knownDimensions including explicit zero while preserving unknowns", () => {
  const t = ready(false);
  Object.assign(t.assessment.dimensions[0], { value: 0, confidence: .9, evidence: ["No drill practice is needed."] });
  const transcript = [{ role: "user" as const, content: CATEGORY }, { role: "user" as const, content: CONTEXT },
    { role: "user" as const, content: "No drill practice is needed." }];
  const validated = validateTurn(t, transcript);
  const profile = toProfile(validated, 0, transcript)!;
  assert.deepEqual(profile.knownDimensions, ["practice", "inquiry"]);
  assert.equal(profile.vector[0], 0); assert.equal(profile.vector[1], 0);
  assert.equal(validated.assessment.dimensions[0].value, 0);
  assert.equal(validated.assessment.dimensions[1].value, null);
  assert.ok(!profile.knownDimensions!.includes("feedback"));
  assert.ok(profile.quotes.length > 0);
  assert.ok(!profile.quotes.includes("No drill practice is needed."));
});

test("invalid ready receives one diagnostic-only adaptive repair and commits the answer once", async () => {
  const calls: ProviderInput[] = [];
  const service = fixture(async input => {
    if (input.action === "start") return emptyTurn();
    calls.push(structuredClone(input));
    const t = categorized();
    if (!input.repair) {
      t.outcome = "ready"; t.question = null; t.assessment.summary = "INVALID_DRAFT_MUST_NOT_BE_REPLAYED";
    } else {
      assert.deepEqual(input.repair, { path: "outcome", rule: "ready_requires_category_needs_context_constraints" });
      t.question = { text: "Which age group will use these simulations?", hint: "An age range is enough." };
    }
    return t;
  });
  const s = await service.handle({ action: "start" });
  const result = await service.handle({ action: "answer", sessionToken: s.sessionToken, answer: CATEGORY });
  assert.equal(calls.length, 2); assert.equal(calls[0].repair, undefined);
  assert.deepEqual(calls[1].transcript, calls[0].transcript);
  assert.deepEqual(calls[1].previous, calls[0].previous);
  assert.doesNotMatch(JSON.stringify(calls[1]), /INVALID_DRAFT_MUST_NOT_BE_REPLAYED/);
  assert.equal(result.turn, 1); assert.equal(result.messages.length, 3);
  assert.equal(result.messages.filter(m => m.role === "user").length, 1);
  assert.equal(result.outcome, "interviewing"); assert.match(result.question!.text, /age group/);
});

test("two invalid generations stop and retain the previous state for a later user retry", async () => {
  let valid = false;
  const calls: ProviderInput[] = [];
  const service = fixture(async input => {
    if (input.action === "start") return emptyTurn();
    calls.push(structuredClone(input));
    const t = categorized();
    if (!valid) { t.outcome = "ready"; t.question = null; }
    return t;
  });
  const s = await service.handle({ action: "start" });
  await assert.rejects(service.handle({ action: "answer", sessionToken: s.sessionToken, answer: CATEGORY }), hasCode("INVALID_PROVIDER_RESPONSE"));
  assert.equal(calls.length, 2);
  valid = true;
  const result = await service.handle({ action: "answer", sessionToken: s.sessionToken, answer: CATEGORY });
  assert.equal(calls.length, 3); assert.equal(calls[2].repair, undefined);
  assert.equal(calls[2].previous!.assessment.category, null);
  assert.equal(calls[2].transcript.filter(m => m.role === "user").length, 1);
  assert.equal(result.turn, 1); assert.equal(result.messages.length, 3);
});

test("provider HTTP, network, auth, rate, timeout and envelope failures are never auto-retried", async () => {
  const failures = [
    new InterviewFailure("PROVIDER_ERROR", "Network or HTTP failure", 502, true),
    new InterviewFailure("PROVIDER_AUTH_ERROR", "Auth failure", 503),
    new InterviewFailure("PROVIDER_RATE_LIMITED", "Rate limit", 429, true),
    new InterviewFailure("PROVIDER_TIMEOUT", "Timeout", 504, true),
    new InterviewFailure("INVALID_PROVIDER_RESPONSE", "Malformed upstream envelope", 502, true),
    new TypeError("Network failure"),
  ];
  for (const failure of failures) {
    let calls = 0;
    const service = fixture(async () => { calls++; throw failure; });
    await assert.rejects(service.handle({ action: "start" }), error => error === failure);
    assert.equal(calls, 1);
  }
});

test("service start and reopen contract failures are eligible for exactly one repair", async () => {
  const calls: ProviderInput[] = [];
  const service = fixture(async input => {
    calls.push(structuredClone(input));
    if (input.action === "start") {
      const t = emptyTurn();
      // Structurally valid but not a valid initial interview outcome.
      if (!input.repair) {
        t.outcome = "ready"; t.question = null;
        return t;
      }
      return emptyTurn();
    }
    if (input.turn === 1) return categorized();
    const t = ready();
    if (input.action === "refine" && input.repair) {
      assert.deepEqual(input.repair, { path: "outcome", rule: "reopen_requires_interviewing" });
      t.outcome = "interviewing";
      t.question = { text: "What should change about your physics setup?", hint: "" };
    }
    return t;
  });
  const s = await service.handle({ action: "start" });
  assert.equal(calls.filter(c => c.action === "start").length, 2);
  await service.handle({ action: "answer", sessionToken: s.sessionToken, answer: CATEGORY });
  await service.handle({ action: "answer", sessionToken: s.sessionToken, answer: CONTEXT });
  const reopened = await service.handle({ action: "refine", sessionToken: s.sessionToken });
  assert.equal(calls.filter(c => c.action === "refine").length, 2);
  assert.equal(reopened.outcome, "interviewing"); assert.equal(reopened.profile!.followUps, 1);
});

test("semantic repairs consume the existing request budget and cannot run after expiry", async () => {
  let calls = 0;
  const service = fixture(async input => {
    calls++;
    if (input.action === "start") return emptyTurn();
    const t = categorized(); t.outcome = "ready"; t.question = null; return t;
  });
  const s = await service.handle({ action: "start" });
  for (let i = 0; i < 15; i++) await assert.rejects(service.handle({ action: "answer", sessionToken: s.sessionToken, answer: CATEGORY }), hasCode("INVALID_PROVIDER_RESPONSE"));
  assert.equal(calls, 31);
  await assert.rejects(service.handle({ action: "answer", sessionToken: s.sessionToken, answer: CATEGORY }), hasCode("INTERVIEW_LIMIT"));
  assert.equal(calls, 32);
  await assert.rejects(service.handle({ action: "answer", sessionToken: s.sessionToken, answer: CATEGORY }), hasCode("INTERVIEW_LIMIT"));
  assert.equal(calls, 32);

  let time = 0; let expiredCalls = 0;
  const expiring = new InterviewService({ now: () => time, ttlMs: 100, instructions: async () => "test", providers: { openai: { id: "openai", generate: async input => {
    expiredCalls++;
    if (input.action === "start") return emptyTurn();
    time = 100;
    const t = categorized(); t.outcome = "ready"; t.question = null; return t;
  } } } });
  const e = await expiring.handle({ action: "start" });
  await assert.rejects(expiring.handle({ action: "answer", sessionToken: e.sessionToken, answer: CATEGORY }), hasCode("SESSION_EXPIRED"));
  assert.equal(expiredCalls, 2);
});

test("live interviews finish only when gates and metric are covered; the demo path keeps its short script", () => {
  const live = (t: ModelTurn, answers = 3) => validateTurn(t, Array.from({ length: answers }, (_, i) => ({ role: "user" as const, content: [CATEGORY, CONTEXT, CONTEXT][i % 3] })), { live: true });
  const rule = (rule: string) => (e: unknown) => e instanceof InterviewFailure && e.diagnostic?.rule === rule;
  assert.equal(live(ready()).outcome, "ready");
  assert.throws(() => live(ready(false)), rule("live_ready_requires_needs_covered"));
  let t = ready(); t.context.ages = null; t.context.ageLabel = null; assert.throws(() => live(t), rule("live_ready_requires_ages_known"));
  t = ready(); t.context.subject = null; assert.throws(() => live(t), rule("live_ready_requires_subject_known"));
  t = ready(); t.context.constraintsChecked = false; assert.throws(() => live(t), () => true);
  t = ready(); t.assessment.dimensions.find(d => d.id === "feedback")!.confidence = .4;
  assert.throws(() => live(t), rule("live_ready_requires_needs_covered"), "known dimensions need confidence of at least .5");
  t = ready(); for (const id of ["collaboration", "play", "access"]) t.assessment.dimensions.find(d => d.id === id)!.value = 0;
  t.assessment.dimensions.find(d => d.id === "feedback")!.value = 0; t.assessment.dimensions.find(d => d.id === "scaffold")!.value = 0;
  assert.throws(() => live(t), rule("live_ready_requires_needs_covered"), "two positive needs are required");
  assert.equal(live(ready(false), 14).outcome, "ready", "the metric floor is waived after 14 answers");
  t = ready(false); t.context.constraintsChecked = false;
  assert.throws(() => live(t, 14), () => true, "the gates are never waived");
  assert.equal(validateTurn(ready(false), [{ role: "user", content: CATEGORY }, { role: "user", content: CONTEXT }]).outcome, "ready", "non-live validation is unchanged");
});
