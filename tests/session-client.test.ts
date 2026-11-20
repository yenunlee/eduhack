import { test } from "node:test";
import assert from "node:assert/strict";
import { checkedInterview, checkedMatch, isInterviewResponse, postJson, readSavedSession, RequestFailure } from "../src/components/session/client";
import type { InterviewResponse } from "../src/lib/interview-contract";
import { DIMS } from "../src/lib/dimensions";
import { buildProfile } from "../src/lib/interpret";
import { DEMO_ANSWERS } from "../src/lib/questions";
import { match } from "../src/lib/match";

const response = (): InterviewResponse => ({
  outcome: "interviewing", sessionToken: "test-session-token", provider: "openai", complete: false,
  question: { text: "What would help your classroom?", hint: "Describe your needs." }, profile: null,
  messages: [{ role: "assistant", content: "What would help your classroom?" }], turn: 0, maxTurns: 12,
  assessment: { category: null, categoryConfidence: 0, dimensions: DIMS.map((id) => ({ id, value: null, confidence: 0, evidence: [] })), missing: ["Classroom context"], summary: "Tell me about your classroom." },
});
const ready = (): InterviewResponse => ({ ...response(), complete: true, outcome: "ready", question: null, profile: buildProfile(DEMO_ANSWERS), turn: 3 });

test("interview validation accepts unknown needs, ready profiles and unsupported outcomes", () => {
  assert.equal(isInterviewResponse(response()), true);
  assert.equal(isInterviewResponse(ready()), true);
  assert.equal(isInterviewResponse({ ...response(), provider: "anthropic" }), true, "Claude-served interviews are valid");
  assert.equal(isInterviewResponse({ ...response(), outcome: "unsupported", complete: true, question: null }), true);
  assert.equal(isInterviewResponse({ ...response(), outcome: "ready", complete: true, question: null }), false, "ready requires a usable profile");
  assert.equal(isInterviewResponse({ ...ready(), outcome: "unsupported" }), false, "unsupported must not fabricate a profile");
  assert.equal(isInterviewResponse({ ...response(), provider: "claude" }), false);
  assert.equal(isInterviewResponse({ ...response(), complete: true }), false);
  assert.equal(isInterviewResponse({ ...response(), question: null }), false);
  const duplicate = response();
  duplicate.assessment.dimensions[1] = duplicate.assessment.dimensions[0];
  assert.equal(isInterviewResponse(duplicate), false);
  const invalid = ready();
  invalid.profile!.vector[0] = Number.NaN;
  assert.equal(isInterviewResponse(invalid), false);
  assert.throws(() => checkedInterview({}), RequestFailure);
});

test("resume preserves token, partial draft and shortlist setting but rejects stale or corrupt storage", () => {
  const now = 1_000_000_000;
  const saved = { version: 1, savedAt: now - 1000, response: response(), refining: true, draft: "An unfinished answer", topK: 7 };
  assert.deepEqual(readSavedSession(JSON.stringify(saved), now), saved);
  for (const raw of [null, "bad json", "{}", JSON.stringify({ ...saved, version: 0 }),
    JSON.stringify({ ...saved, topK: 21 }), JSON.stringify({ ...saved, topK: 0 }),
    JSON.stringify({ ...saved, savedAt: now + 1 }), JSON.stringify({ ...saved, savedAt: now - 25 * 60 * 60 * 1000 }),
    JSON.stringify({ ...saved, response: { ...response(), sessionToken: "" } }),
    JSON.stringify({ ...saved, response: { ...ready(), profile: { ...ready().profile, constraints: ["invented"] } } })]) {
    assert.equal(readSavedSession(raw, now), null);
  }
});

test("structured provider errors remain failures with no demo fallback", async (t) => {
  const requests: unknown[] = [];
  t.mock.method(globalThis, "fetch", async (_url: string, options: RequestInit) => {
    requests.push(JSON.parse(String(options.body)));
    assert.ok(options.signal instanceof AbortSignal);
    return Response.json({ error: { code: "PROVIDER_NOT_CONFIGURED", message: "OpenAI is not configured.", retryable: false } }, { status: 503 });
  });
  await assert.rejects(postJson("/api/interview", { action: "answer", sessionToken: "test-token", answer: "Keep this answer" }),
    (e: unknown) => e instanceof RequestFailure && e.code === "PROVIDER_NOT_CONFIGURED" && !e.retryable);
  assert.deepEqual(requests, [{ action: "answer", sessionToken: "test-token", answer: "Keep this answer" }]);
});

test("successful requests send only explicit demo intent and validate the response", async (t) => {
  t.mock.method(globalThis, "fetch", async (_url: string, options: RequestInit) => {
    assert.deepEqual(JSON.parse(String(options.body)), { action: "start", demo: true });
    return Response.json({ ...response(), provider: "demo" });
  });
  const data = checkedInterview(await postJson("/api/interview", { action: "start", demo: true }));
  assert.equal(data.provider, "demo");
});

test("missing API routes surface a retryable failure instead of a stuck loading state", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response("Not found", { status: 404 }));
  await assert.rejects(postJson("/api/interview", { action: "start" }),
    (e: unknown) => e instanceof RequestFailure && e.code === "ENDPOINT_UNAVAILABLE" && e.retryable);
});

test("search boundary retains separate scores and rejects legacy blended responses", () => {
  const result = match(buildProfile(DEMO_ANSWERS), undefined, { topK: 5 });
  assert.equal(checkedMatch(result), result);
  assert.throws(() => checkedMatch({ ...result, shortlist: undefined }), RequestFailure);
  assert.throws(() => checkedMatch({ ...result, ranked: [{ ...result.ranked[0], compatibility: undefined }] }), RequestFailure);
});

test("frontend explicit demo script completes and reopens the actual demo service without a model", async () => {
  const [{ InterviewService }, { DemoInterviewProvider }, { INTERVIEW_DEMO_ANSWERS, INTERVIEW_DEMO_FOLLOW_UP }, { LIMITS }, { MAX_DIALOGUE_TURNS, MAX_FOLLOW_UPS }] = await Promise.all([
    import("../src/server/interview/service"), import("../src/server/interview/demo-provider"), import("../src/lib/questions"),
    import("../src/server/interview/config"), import("../src/lib/flow"),
  ]);
  assert.ok(MAX_DIALOGUE_TURNS >= LIMITS.maxTurns);
  assert.ok(MAX_FOLLOW_UPS >= LIMITS.maxTurns);
  const service = new InterviewService({ providers: { demo: new DemoInterviewProvider() }, instructions: async () => "Fixture instructions" });
  let state = checkedInterview(await service.handle({ action: "start", demo: true }));
  assert.equal(state.provider, "demo");
  assert.match(state.assessment.summary, /scripted sample/);
  const questions = new Set<string>();
  for (const [n, answer] of INTERVIEW_DEMO_ANSWERS.entries()) {
    assert.ok(state.question!.hint.includes(answer), "manual demo supplies the exact supported answer");
    questions.add(state.question!.text);
    state = checkedInterview(await service.handle({ action: "answer", sessionToken: state.sessionToken, answer }));
    assert.equal(state.complete, n === INTERVIEW_DEMO_ANSWERS.length - 1);
  }
  assert.equal(questions.size, 4, "four different questions, one per scripted answer");
  assert.equal(state.outcome, "ready");
  assert.equal(state.profile?.category, "sim");
  const reopened = checkedInterview(await service.handle({ action: "refine", sessionToken: state.sessionToken }));
  assert.equal(reopened.outcome, "interviewing");
  assert.equal(reopened.turn, state.turn);
  assert.ok(reopened.question!.hint.includes(INTERVIEW_DEMO_FOLLOW_UP));
  const completed = checkedInterview(await service.handle({ action: "answer", sessionToken: reopened.sessionToken, answer: INTERVIEW_DEMO_FOLLOW_UP }));
  assert.equal(completed.outcome, "ready");
  assert.equal(completed.profile?.followUps, 1);
});

test("Next in the scripted demo always advances, even after a half-typed or off-script answer", async () => {
  const [{ InterviewService }, { DemoInterviewProvider }, { INTERVIEW_DEMO_ANSWERS, INTERVIEW_DEMO_FOLLOW_UP, demoAnswerFor }] = await Promise.all([
    import("../src/server/interview/service"), import("../src/server/interview/demo-provider"), import("../src/lib/questions"),
  ]);
  const said = (r: InterviewResponse) => r.messages.filter((m) => m.role === "user").map((m) => m.content);
  const service = new InterviewService({ providers: { demo: new DemoInterviewProvider() }, instructions: async () => "Fixture instructions" });
  let state = checkedInterview(await service.handle({ action: "start", demo: true }));
  const first = state.question!.text;
  // The old Next sent whatever was in the box: a draft cut off mid-word repeats the same question.
  state = checkedInterview(await service.handle({ action: "answer", sessionToken: state.sessionToken, answer: "I teach sci" }));
  assert.equal(state.question!.text, first, "an off-script answer does not move the demo on");
  assert.equal(demoAnswerFor(said(state)), INTERVIEW_DEMO_ANSWERS[0], "Next recovers with the first scripted answer");
  const seen = new Set([first]);
  while (!state.complete) {
    state = checkedInterview(await service.handle({ action: "answer", sessionToken: state.sessionToken, answer: demoAnswerFor(said(state)) }));
    if (state.question) seen.add(state.question.text);
  }
  assert.equal(seen.size, INTERVIEW_DEMO_ANSWERS.length, "every scripted question appears once");
  assert.equal(state.outcome, "ready");
  const reopened = checkedInterview(await service.handle({ action: "refine", sessionToken: state.sessionToken }));
  assert.equal(demoAnswerFor(said(reopened)), INTERVIEW_DEMO_FOLLOW_UP);
});

test("refresh keeps demo mode until an explicit live start replaces it", async (t) => {
  const savedAt = Date.now();
  const demoSession = { version: 1, savedAt, response: { ...response(), provider: "demo" }, refining: true, draft: "Sample draft", topK: 5 };
  const resumedDemo = readSavedSession(JSON.stringify(demoSession), savedAt);
  assert.equal(resumedDemo?.response.provider, "demo", "refresh must not silently change providers");
  assert.equal(resumedDemo?.draft, "Sample draft");
  t.mock.method(globalThis, "fetch", async (_url: string, options: RequestInit) => {
    assert.deepEqual(JSON.parse(String(options.body)), { action: "start", demo: false }, "live start must not reuse the demo token");
    return Response.json({ ...response(), sessionToken: "new-live-session" });
  });
  const live = checkedInterview(await postJson("/api/interview", { action: "start", demo: false }));
  const resumedLive = readSavedSession(JSON.stringify({ version: 1, savedAt, response: live, refining: false, draft: "", topK: 5 }), savedAt);
  assert.equal(resumedLive?.response.provider, "openai");
  assert.equal(resumedLive?.response.sessionToken, "new-live-session");
  assert.equal(resumedLive?.refining, false);
  assert.equal(resumedLive?.draft, "");
});

test("known-dimension metadata survives response and storage validation without rewriting legacy profiles", () => {
  const now = Date.now();
  const base = ready();
  const profile = { ...base.profile!, vector: DIMS.map((d) => d === "inquiry" ? 0.8 : 0), knownDimensions: ["inquiry", "feedback"] };
  const observed = { ...base, profile };
  assert.equal(isInterviewResponse(observed), true, "known zero is valid observed metadata");
  const saved = { version: 1, savedAt: now, response: observed, refining: false, draft: "", topK: 5 };
  assert.deepEqual(readSavedSession(JSON.stringify(saved), now)?.response.profile, profile);
  assert.equal(isInterviewResponse({ ...base, profile: { ...profile, knownDimensions: [] } }), true);
  for (const knownDimensions of [["inquiry", "inquiry"], ["invented"], ["inquiry", 3], null, "inquiry", {}]) {
    const invalid = { ...base, profile: { ...profile, knownDimensions } };
    assert.equal(isInterviewResponse(invalid), false);
    assert.equal(readSavedSession(JSON.stringify({ ...saved, response: invalid }), now), null);
  }
  const legacy = checkedInterview(base);
  assert.equal(Object.hasOwn(legacy.profile!, "knownDimensions"), false, "do not infer metadata for old fixtures");
  assert.deepEqual(readSavedSession(JSON.stringify({ ...saved, response: legacy }), now)?.response.profile, base.profile);
});

test("search response validates compatibility method metadata", () => {
  const result = match(buildProfile(DEMO_ANSWERS), undefined, { topK: 5 });
  assert.equal(checkedMatch(result).compatibilityModel.method, "legacy-full-cosine");
  for (const compatibilityModel of [undefined, { ...result.compatibilityModel, method: "guessed" },
    { ...result.compatibilityModel, activeDimensions: ["inquiry", "inquiry"] },
    { ...result.compatibilityModel, activeDimensions: ["invented"] }]) {
    assert.throws(() => checkedMatch({ ...result, compatibilityModel }), RequestFailure);
  }
});
