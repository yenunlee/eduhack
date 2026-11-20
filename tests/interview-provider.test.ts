import assert from "node:assert/strict";
import { test } from "node:test";
import { GET, POST } from "../src/app/api/interview/route";
import { PROMPT_VERSION, readConfig } from "../src/server/interview/config";
import { InterviewFailure, publicFailure } from "../src/server/interview/errors";
import { loadInterviewInstructions } from "../src/server/interview/prompt";
import { OpenAIInterviewProvider, readBoundedText, type ProviderInput } from "../src/server/interview/provider";
import { emptyTurn, TURN_SCHEMA } from "../src/server/interview/schema";

const config = { apiKey: "fixture-key-never-real", model: "gpt-5.4-mini-2026-03-17", timeoutMs: 20, demoAvailable: true };
const input: ProviderInput = { action: "start", hasAnswer: false, transcript: [], previous: null, instructions: "Fixture instruction", turn: 0 };
const code = (name: string) => (e: unknown) => e instanceof InterviewFailure && e.code === name;
function fakeFetch(fn: (url: string, init: RequestInit) => Promise<Response>): typeof fetch { return ((url, init) => fn(String(url), init ?? {})) as typeof fetch; }

test("Responses request uses actual instructions, strict schema, no storage, fixed endpoint and server key", async () => {
  let calls = 0;
  const provider = new OpenAIInterviewProvider(config, fakeFetch(async (url, init) => {
    calls++;
    assert.equal(url, "https://api.openai.com/v1/responses");
    const request = JSON.parse(init.body as string);
    assert.equal(request.instructions, input.instructions); assert.equal(request.store, false); assert.equal(request.text.format.strict, true);
    assert.equal(request.text.format.type, "json_schema"); assert.equal(request.model, config.model);
    assert.equal((init.headers as Record<string, string>).Authorization, `Bearer ${config.apiKey}`);
    assert.ok(init.signal); assert.equal(request.previous_response_id, undefined);
    return Response.json({ status: "completed", output: [{ type: "reasoning", summary: [] }, { type: "message", content: [{ type: "output_text", text: JSON.stringify(emptyTurn()) }] }] });
  }));
  assert.deepEqual(await provider.generate(input), emptyTurn()); assert.equal(calls, 1);
});

test("unconfigured real provider errors without network or demo fallback", async () => {
  const p = new OpenAIInterviewProvider({ ...config, apiKey: "" }, fakeFetch(async () => { assert.fail("must not fetch"); }));
  await assert.rejects(p.generate(input), code("PROVIDER_NOT_CONFIGURED"));
});

test("upstream errors are sanitized, typed and never retried automatically", async () => {
  for (const [status, expected] of [[401, "PROVIDER_AUTH_ERROR"], [403, "PROVIDER_AUTH_ERROR"], [429, "PROVIDER_RATE_LIMITED"], [500, "PROVIDER_ERROR"], [400, "PROVIDER_ERROR"]] as const) {
    let calls = 0;
    const p = new OpenAIInterviewProvider(config, fakeFetch(async () => { calls++; return new Response("secret-key and private classroom text", { status }); }));
    await assert.rejects(p.generate(input), e => {
      assert.ok(code(expected)(e)); assert.ok(e instanceof Error);
      assert.doesNotMatch(e.message, /secret-key|private classroom/); return true;
    });
    assert.equal(calls, 1);
  }
});

test("incomplete, refused and malformed structured responses fail visibly", async () => {
  for (const [body, expected] of [
    [{ status: "incomplete", output: [] }, "INVALID_PROVIDER_RESPONSE"],
    [{ status: "completed", output: [{ type: "message", content: [{ type: "refusal", refusal: "untrusted detail" }] }] }, "PROVIDER_REFUSAL"],
    [{ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: "not json" }] }] }, "INVALID_PROVIDER_RESPONSE"],
    [{ status: "completed", output: [] }, "INVALID_PROVIDER_RESPONSE"],
  ] as const) {
    const p = new OpenAIInterviewProvider(config, fakeFetch(async () => Response.json(body)));
    await assert.rejects(p.generate(input), code(expected));
  }
});

test("timeout and user cancellation abort upstream requests", async () => {
  // A real fetch keeps a network handle alive; this timer does so for an injected abort-only fixture.
  const keepAlive = setTimeout(() => {}, 1000);
  const fetcher = fakeFetch(async (_url, init) => new Promise((_resolve, reject) => {
    if (init.signal?.aborted) { reject(init.signal.reason); return; }
    init.signal?.addEventListener("abort", () => reject(init.signal!.reason), { once: true });
  }));
  try {
    const p = new OpenAIInterviewProvider(config, fetcher);
    await assert.rejects(p.generate(input), code("PROVIDER_TIMEOUT"));
    const controller = new AbortController(); controller.abort();
    await assert.rejects(p.generate(input, controller.signal), code("REQUEST_CANCELLED"));
  } finally { clearTimeout(keepAlive); }
});

test("streamed byte limit is enforced without trusting content-length", async () => {
  await assert.rejects(readBoundedText(new Response("🙂🙂"), 7), code("INPUT_TOO_LARGE"));
  assert.equal(await readBoundedText(new Response("🙂🙂"), 8), "🙂🙂");
});

test("versioned root agent.md is actually loaded and contains separation and unknown rules", async () => {
  const text = await loadInterviewInstructions();
  assert.ok(text.startsWith(`# Meno interview agent\nVersion: ${PROMPT_VERSION}\n`));
  assert.match(text, /USER'S NEEDS AND CLASSROOM CONTEXT/); assert.match(text, /PhET/); assert.match(text, /Unknown is NEVER/);
});

test("config defaults are server-only and bounded", () => {
  const c = readConfig({}); assert.equal(c.model, config.model); assert.equal(c.apiKey, "");
  assert.equal(readConfig({ OPENAI_INTERVIEW_TIMEOUT_MS: "999999" }).timeoutMs, 60000);
  assert.equal(readConfig({ OPENAI_INTERVIEW_TIMEOUT_MS: "NaN" }).timeoutMs, 30000);
  assert.equal(readConfig({ INTERVIEW_DEMO_ENABLED: "false" }).demoAvailable, false);
  assert.doesNotMatch(publicFailure(new Error("secret-key")).message, /secret-key/);
});

test("GET is safe health/config; malformed POST and foreign origins never reach provider", async () => {
  const status = await GET(); const data = await status.json();
  assert.equal(data.provider, "openai"); assert.equal(typeof data.configured, "boolean"); assert.equal(data.apiKey, undefined);
  assert.equal(status.headers.get("cache-control"), "no-store, private");
  for (const [body, headers, expected] of [
    ["{", { "content-type": "application/json" }, 400],
    ["{}", { "content-type": "text/plain" }, 400],
    ['{"action":"start"}', { "content-type": "application/json", origin: "https://other.invalid" }, 403],
    ['{"action":"start","profile":{}}', { "content-type": "application/json" }, 400],
  ] as const) {
    const response = await POST(new Request("http://localhost/api/interview", { method: "POST", headers, body }));
    const error = await response.json(); assert.equal(response.status, expected);
    assert.deepEqual(Object.keys(error.error).sort(), ["code", "message", "retryable"]);
  }
});

test("refine without a new answer constrains outcome and question after the historical transcript", async () => {
  const generated = emptyTurn();
  generated.question = { text: "Which part of your physics setup would you like to adjust?", hint: "Tell me what has changed." };
  const transcript: ProviderInput["transcript"] = [
    { role: "user", content: "I need a physics simulation." },
    { role: "assistant", content: "Your assessment is ready." },
  ];
  const provider = new OpenAIInterviewProvider(config, fakeFetch(async (_url, init) => {
    const request = JSON.parse(init.body as string);
    const schema = request.text.format.schema;
    assert.equal(request.text.format.strict, true);
    assert.deepEqual(schema.properties.outcome, { type: "string", enum: ["interviewing"] });
    assert.equal(schema.properties.question.type, "object");
    assert.equal(schema.properties.question.anyOf, undefined);
    assert.deepEqual(schema.properties.question.required, ["text", "hint"]);
    assert.equal(schema.properties.question.additionalProperties, false);
    const last = request.input.at(-1);
    assert.equal(last.role, "developer");
    const directive = JSON.parse(last.content);
    assert.equal(directive.action, "refine"); assert.equal(directive.hasAnswer, false);
    assert.match(directive.directive, /NO new answer/); assert.match(directive.directive, /Generate exactly one natural adaptive question/);
    assert.deepEqual(request.input.slice(1, -1), transcript);
    return Response.json({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(generated) }] }] });
  }));
  assert.deepEqual(await provider.generate({ ...input, action: "refine", hasAnswer: false, transcript, turn: 2 }), generated);
});

test("refine with an answer retains the normal schema and allows completion", async () => {
  const provider = new OpenAIInterviewProvider(config, fakeFetch(async (_url, init) => {
    const request = JSON.parse(init.body as string);
    assert.deepEqual(request.text.format.schema, TURN_SCHEMA);
    assert.deepEqual(request.text.format.schema.properties.outcome.enum, ["interviewing", "ready", "unsupported"]);
    assert.ok(request.text.format.schema.properties.question.anyOf.some((schema: { type: string }) => schema.type === "null"));
    const directive = JSON.parse(request.input.at(-1).content);
    assert.equal(directive.hasAnswer, true);
    assert.match(directive.directive, /Return ready with question null/);
    return Response.json({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(emptyTurn()) }] }] });
  }));
  await provider.generate({ ...input, action: "refine", hasAnswer: true,
    transcript: [{ role: "user", content: "Correction: paid tools are fine." }], turn: 3 });
});

test("answer repair appends a final developer directive with only the fixed diagnostic", async () => {
  const repair = { path: "outcome", rule: "ready_requires_category_needs_context_constraints" };
  const transcript: ProviderInput["transcript"] = [{ role: "user", content: "I need an interactive physics simulation." }];
  const provider = new OpenAIInterviewProvider(config, fakeFetch(async (_url, init) => {
    const request = JSON.parse(init.body as string);
    const last = request.input.at(-1);
    assert.equal(last.role, "developer");
    const directive = JSON.parse(last.content);
    assert.deepEqual(directive.repair, repair);
    assert.equal(directive.action, "answer"); assert.equal(directive.hasAnswer, true);
    assert.match(directive.directive, /previous draft was invalid/);
    assert.match(directive.directive, /one question about the most useful missing detail/);
    assert.match(directive.directive, /Never invent facts, preferences or evidence/);
    assert.deepEqual(request.input.slice(1, -1), transcript);
    assert.deepEqual(request.text.format.schema, TURN_SCHEMA);
    return Response.json({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(emptyTurn()) }] }] });
  }));
  await provider.generate({ ...input, action: "answer", hasAnswer: true, transcript, repair, turn: 1 });
});
