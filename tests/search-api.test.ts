import { test } from "node:test";
import assert from "node:assert/strict";
import { GET, POST } from "../src/app/api/search/route";
import { buildProfile } from "../src/lib/interpret";
import { DEMO_ANSWERS } from "../src/lib/questions";
import { parseSearchRequest } from "../src/lib/search-input";

function request(body: unknown): Request {
  return new Request("http://localhost/api/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}
const profile = buildProfile(DEMO_ANSWERS);

test("GET documents bounded topK, proposal provenance, source protocols and unsupported inventory", async () => {
  const response = GET(), body = await response.json();
  assert.equal(response.status, 200);
  assert.deepEqual(body.topK, { default: 5, min: 1, max: 20 });
  assert.equal(body.research.numericWeights, false);
  assert.match(body.evaluation.provenance, /Implementation proposal/);
  assert.equal(body.sourceCategoriesWithoutInventory.length, 5);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
});

test("POST returns deterministic MatchResult, preserving category and requested topK", async () => {
  const input = { profile: { ...profile, category: "sim" }, topK: 1 };
  const response = await POST(request(input)), body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.shortlist.topK, 1);
  assert.equal(body.shortlist.selectedCount, 1);
  assert.equal(body.category.id, "sim");
  assert.equal(body.categorySelection, "explicit");
  assert.equal(body.demo, false);
  assert.equal(body.ranked[0].competitiveness, null);
  assert.equal(body.ranked[0].fit, body.ranked[0].compatibility);
  assert.deepEqual(body, await (await POST(request(input))).json());
});

test("API demo scoring is opt-in, labelled, and does not change fit shortlist membership", async () => {
  const real = await (await POST(request({ profile }))).json();
  const demo = await (await POST(request({ profile, demo: true }))).json();
  assert.deepEqual(real.shortlist.productIds, demo.shortlist.productIds);
  assert.equal(real.ranked[0].competitiveness, null);
  assert.equal(demo.demo, true);
  assert.equal(demo.ranked[0].evaluation.evidenceStatus, "illustrative");
});

test("strict API rejects unknown fields and malformed profile, vector, category, options, or signals", async () => {
  const invalid: unknown[] = [
    null, [], {}, { profile, unrelated: true }, { profile, demo: "true" }, { profile, topK: null },
    ...[0, 21, 1.5, "5"].map((topK) => ({ profile, topK })),
    ...[
      { vector: [1] }, { vector: Array(10).fill(0) }, { vector: [null, ...Array(9).fill(1)] },
      { category: "management-information" }, { category: "__proto__" }, { category: null },
      { ages: [14, 10] }, { ages: [-1, 14] }, { ages: [10, 14, 18] },
      { subject: { group: "science", label: "Science", extra: true } }, { size: 1.5 },
      { constraints: ["mystery"] }, { constraints: ["avoidAI", "avoidAI"] },
      { followUps: -1 }, { signals: [{ key: "x", kind: "dim", label: "x", sentence: "", weight: 1, question: 0, at: 0 }] },
      { extra: "ignored?" },
    ].map((patch) => ({ profile: { ...profile, ...patch } })),
  ];
  for (const input of invalid) {
    const response = await POST(request(input)), body = await response.json();
    assert.equal(response.status, 400, JSON.stringify(input));
    assert.equal(body.error.code, "INVALID_INPUT");
    assert.equal(body.error.retryable, false);
    assert.equal(typeof body.error.message, "string");
  }
  assert.throws(() => parseSearchRequest({ profile: { ...profile, vector: [Infinity, ...Array(9).fill(1)] } }));
});

test("API rejects non-JSON and malformed JSON with the shared error envelope", async () => {
  const text = await POST(new Request("http://localhost/api/search", { method: "POST", body: "hello" }));
  assert.equal(text.status, 415);
  assert.equal((await text.json()).error.code, "UNSUPPORTED_MEDIA_TYPE");
  const invalid = await POST(new Request("http://localhost/api/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{" }));
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).error.code, "INVALID_JSON");
});

test("body byte limit is enforced even without content-length", async () => {
  const response = await POST(request({ profile, padding: "x".repeat(65537) }));
  assert.equal(response.status, 413);
  assert.equal((await response.json()).error.code, "PAYLOAD_TOO_LARGE");
});
