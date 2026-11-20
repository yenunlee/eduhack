import assert from "node:assert/strict";
import { test } from "node:test";
import { readAnthropicConfig, readLiveProvider } from "../src/server/interview/config";
import { InterviewFailure } from "../src/server/interview/errors";
import { AnthropicInterviewProvider, type ProviderInput } from "../src/server/interview/provider";
import { emptyTurn } from "../src/server/interview/schema";

const config = { apiKey: "fixture-key-never-real", model: "claude-opus-5-5", timeoutMs: 1000 };
const input: ProviderInput = { action: "start", hasAnswer: false, transcript: [], previous: null, instructions: "Fixture instruction", turn: 0 };
const code = (name: string) => (e: unknown) => e instanceof InterviewFailure && e.code === name;
const fakeFetch = (fn: (url: string, init: RequestInit) => Promise<Response>): typeof fetch => ((url, init) => fn(String(url), init ?? {})) as typeof fetch;
const toolUse = (value: unknown) => Response.json({ stop_reason: "tool_use", content: [{ type: "tool_use", name: "submit_interview_turn", input: value }] });

test("Messages request: fixed endpoint, key header, system instructions, auto tool choice, alternating user-first messages", async () => {
  let calls = 0;
  const p = new AnthropicInterviewProvider(config, fakeFetch(async (url, init) => {
    calls++;
    assert.equal(url, "https://api.anthropic.com/v1/messages");
    const h = init.headers as Record<string, string>;
    assert.equal(h["x-api-key"], config.apiKey); assert.ok(h["anthropic-version"]);
    const body = JSON.parse(init.body as string);
    assert.equal(body.model, "claude-opus-5-5"); assert.ok(body.system.startsWith(input.instructions)); assert.match(body.system, /submit_interview_turn/);
    assert.deepEqual(body.tool_choice, { type: "auto" });
    assert.equal(body.messages[0].role, "user");
    body.messages.forEach((m: { role: string }, i: number) => i && assert.notEqual(m.role, body.messages[i - 1].role));
    assert.match(JSON.stringify(body.messages), /Server directive, not user speech/);
    return toolUse(emptyTurn());
  }));
  assert.deepEqual(await p.generate(input), emptyTurn()); assert.equal(calls, 1);
});

test("a transcript that starts with an assistant turn still begins with a user message", async () => {
  const p = new AnthropicInterviewProvider(config, fakeFetch(async (_u, init) => {
    const body = JSON.parse(init.body as string);
    assert.equal(body.messages[0].role, "user"); assert.equal(body.messages.at(-1).role, "user");
    return toolUse(emptyTurn());
  }));
  await p.generate({ ...input, action: "answer", hasAnswer: true, turn: 1, transcript: [{ role: "assistant", content: "What do you teach?" }, { role: "user", content: "science" }] });
});

test("unconfigured provider errors without network", async () => {
  const p = new AnthropicInterviewProvider({ ...config, apiKey: "" }, fakeFetch(async () => { assert.fail("must not fetch"); }));
  await assert.rejects(p.generate(input), code("PROVIDER_NOT_CONFIGURED"));
});

test("upstream errors are sanitized and never retried", async () => {
  for (const [status, expected] of [[401, "PROVIDER_AUTH_ERROR"], [403, "PROVIDER_AUTH_ERROR"], [429, "PROVIDER_RATE_LIMITED"], [529, "PROVIDER_RATE_LIMITED"], [500, "PROVIDER_ERROR"], [400, "PROVIDER_ERROR"]] as const) {
    let calls = 0;
    const p = new AnthropicInterviewProvider(config, fakeFetch(async () => { calls++; return new Response("secret-key and private classroom text", { status }); }));
    await assert.rejects(p.generate(input), (e) => { assert.ok(code(expected)(e)); assert.doesNotMatch((e as Error).message, /secret-key|private classroom/); return true; });
    assert.equal(calls, 1);
  }
});

test("refusal, missing tool call, duplicate tool calls and truncation fail visibly", async () => {
  for (const [body, expected] of [
    [{ stop_reason: "refusal", content: [] }, "PROVIDER_REFUSAL"],
    [{ stop_reason: "end_turn", content: [{ type: "text", text: "{}" }] }, "INVALID_PROVIDER_RESPONSE"],
    [{ stop_reason: "max_tokens", content: [] }, "INVALID_PROVIDER_RESPONSE"],
    [{ stop_reason: "tool_use", content: [{ type: "tool_use", name: "submit_interview_turn", input: {} }, { type: "tool_use", name: "submit_interview_turn", input: {} }] }, "INVALID_PROVIDER_RESPONSE"],
    [{ stop_reason: "tool_use", content: [{ type: "tool_use", name: "other", input: {} }] }, "INVALID_PROVIDER_RESPONSE"],
  ] as const) {
    const p = new AnthropicInterviewProvider(config, fakeFetch(async () => Response.json(body)));
    await assert.rejects(p.generate(input), code(expected));
  }
});

test("timeout is typed and retryable", async () => {
  const p = new AnthropicInterviewProvider({ ...config, timeoutMs: 1000 }, fakeFetch((_u, init) => new Promise((_r, rej) => init.signal!.addEventListener("abort", () => rej(new DOMException("x", "AbortError"))))));
  await assert.rejects(p.generate(input), code("PROVIDER_TIMEOUT"));
});

test("config: provider selection defaults to openai; anthropic reads its own key and Opus default", () => {
  assert.equal(readLiveProvider({}), "openai");
  assert.equal(readLiveProvider({ INTERVIEW_PROVIDER: "Anthropic" }), "anthropic");
  assert.equal(readLiveProvider({ INTERVIEW_PROVIDER: "nonsense" }), "openai");
  const c = readAnthropicConfig({ ANTHROPIC_API_KEY: " k " });
  assert.equal(c.apiKey, "k"); assert.equal(c.model, "claude-opus-5-5"); assert.equal(c.timeoutMs, 45000);
  assert.equal(readAnthropicConfig({ ANTHROPIC_INTERVIEW_MODEL: "bad model!" }).model, "claude-opus-5-5");
  assert.equal(readAnthropicConfig({}).apiKey, "");
});
