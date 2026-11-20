# Adaptive needs interview

The live interview uses OpenAI's Responses API or Claude's Messages API (`INTERVIEW_PROVIDER`). It quantifies the educator's **needs and classroom context**, not product quality. It asks for the category/task first, then generates one follow-up from the most informative remaining uncertainty. It finishes only when the gates and the metric are sufficiently covered: category confirmed, ages, subject and every practical restriction (devices, accounts, cost, setup, generative AI, privacy) asked about or waived, and at least six of the ten dimensions known (two positive) with confidence of at least .5. After 14 answered turns the six-dimension floor is waived; the gates still apply. The server enforces this for live interviews (`readinessGap`); the scripted demo keeps its own short script. `refine` updates the same interview with the current assessment as context.

The actual server instruction is [`agent.md`](../agent.md), version `meno-needs-v1.0.6`. `loadInterviewInstructions()` reads that fixed local file on every turn, rejects symlinks/non-files, bounds its size and checks the version header. The full text becomes Responses `instructions`; the prior server assessment is a developer message, and original user/assistant messages retain their roles. No browser input may supply a profile, transcript, prompt, model or upstream URL.

## Run configuration

Supply `OPENAI_API_KEY` to the Node server only. Do not use a `NEXT_PUBLIC_` key, print it, or put it in a committed file. `.env.example` has no secret. `OPENAI_INTERVIEW_MODEL` defaults to `gpt-5.4-mini-2026-03-17`, the documented current snapshot of an efficient model supporting Responses and Structured Outputs. `OPENAI_INTERVIEW_TIMEOUT_MS` defaults to 30000 and is clamped to 1000–60000. `INTERVIEW_DEMO_ENABLED=false` disables demo requests. There are no dependency changes.

Official references used during implementation:

- [GPT-5.4 mini model and snapshot](https://developers.openai.com/api/docs/models/gpt-5.4-mini)
- [Structured Outputs, strict schemas, refusals and incomplete responses](https://developers.openai.com/api/docs/guides/structured-outputs)

The provider uses native fetch, `store:false`, a strict `text.format` JSON schema, 4500 maximum output tokens, low reasoning effort and an abort deadline. Each provider invocation makes one upstream call. The service permits one same-provider regeneration only when a returned draft fails strict assessment validation or the service start/reopen checks with `INVALID_PROVIDER_RESPONSE`; an action therefore uses at most two provider generations. HTTP, network, authentication, rate-limit, timeout, refusal and malformed upstream-envelope failures are not retried. There is no demo fallback. It extracts `output_text` from Responses output items, checks the completion/refusal status, then runs independent structural and semantic validation.

## HTTP contract

`GET /api/interview` returns safe configuration without contacting OpenAI:

```json
{
  "provider": "openai",
  "configured": false,
  "model": "gpt-5.4-mini-2026-03-17",
  "demoAvailable": true,
  "promptVersion": "meno-needs-v1.0.6",
  "limits": { "maxTurns": 20, "maxAnswerChars": 4000, "sessionTtlSeconds": 1800 }
}
```

`configured` means a key is present; it does not assert that the credential, quota or model has passed an upstream health check.

`POST /api/interview` requires `Content-Type: application/json`. Requests with a browser Origin must match the request's origin. The public types live in [`src/lib/interview-contract.ts`](../src/lib/interview-contract.ts).

| Action | Request | Meaning |
| --- | --- | --- |
| Start live | `{ "action": "start" }` | New server-owned interview; no answer/token/profile |
| Start demo | `{ "action": "start", "demo": true }` | Explicit scripted demonstration |
| Answer | `{ "action": "answer", "sessionToken": "…", "answer": "…" }` | Answer the current question |
| Reopen | `{ "action": "refine", "sessionToken": "…" }` | Ask what the user wants to adjust |
| Correct directly | `{ "action": "refine", "sessionToken": "…", "answer": "Actually, paid tools are fine." }` | Reassess with the correction |

When semantic repair is needed, internal `ProviderInput.repair` contains only the fixed validator `path` and `rule`. A final developer directive after the transcript tells the model to correct the draft using the server transcript and previous valid assessment, ask one missing-detail question when readiness is unmet, and never invent facts or evidence to force completion. The failed draft is neither replayed nor logged. Strict validation is unchanged and runs again on the second generation. State commits only once after validated success; two invalid generations preserve the prior transcript and assessment. Repair holds the same session/concurrency lock, rechecks cancellation and expiry before another generation and before commit, and consumes the existing session attempt budget. Each generation retains its timeout/output limits, so a repaired action may incur two calls and up to twice the configured per-generation timeout.

For `refine` without an answer, the server explicitly passes `hasAnswer:false` internally; the provider uses a strict schema restricted to `outcome:"interviewing"` and a nonnull question object. A final developer directive after the historical transcript requests one generated adaptive question. Historical user messages never stand in for a newly supplied answer. Refinement with an answer keeps the normal schema and can complete immediately. The independent service reopen/readiness checks remain in force.

Subsequent calls may omit `demo`; the session retains its provider. Supplying the opposite provider selection is rejected. The same opaque token identifies the interview until it expires. Keep it in memory and out of URLs, logs and analytics.

Every successful response includes `sessionToken`, the full server-owned `messages`, `question: {text,hint}|null`, `complete`, `outcome`, `profile`, `assessment`, `provider`, `turn` and `maxTurns`. `turn` counts user answers, not a fixed questionnaire position.

| Outcome | Complete | Question | Profile |
| --- | --- | --- | --- |
| `interviewing` | false | One generated question | null or provisional |
| `ready` | true | null | Valid needs profile for matching |
| `unsupported` | true | null | null; explain catalogue coverage in assessment summary |

**Do not call the matcher for unsupported outcomes.** MIS/attendance, safeguarding, rostering, LMS administration and other unsupported operational requests are not silently converted to learning tools. Refinement can change to a supported task.

Assessment always contains all ten DIMS in canonical order. Each has `value:number|null`, `confidence:number`, and exact user-word `evidence:string[]`. Evidence already matching a contiguous user substring is preserved verbatim. If it does not match, validation may remove exactly one balanced enclosing straight or curly quote pair only when the nonempty interior matches an exact contiguous user substring. It never trims, fuzzy-matches, paraphrases or recursively unwraps evidence. This applies equally to category, dimension and context evidence. Unknown means null, zero confidence and no evidence. Known zero needs require explicit evidence. Model output cannot change the product catalogue or competitiveness ratings. The server derives `Profile` instead of trusting a model/client-supplied vector. Numeric vector coordinates for unknowns are zero only to omit their contribution to similarity; **display unknowns from assessment**, not as observed zero grades. The server also derives `Profile.knownDimensions` from all nonnull dimensions, including explicit known zeros; this metadata is never model-produced. The matcher uses the same known-positive-need mask for both vectors and both norms, excluding unknown and zero-need axes, then shortlists by compatibility before sorting by category competitiveness. Known zero is no requested need, not a ban on an optional capability. Masked cosine measures direction only: a single positive active dimension makes all positive candidate values tie at 1, and proportional vectors tie regardless of magnitude. It is not a percentage of requirements met or verified adequacy.

All HTTP responses use `Cache-Control: no-store, private`. Errors consistently return:

```json
{ "error": { "code": "PROVIDER_TIMEOUT", "message": "The interview took too long to respond. Please retry your answer.", "retryable": true } }
```

| HTTP | Codes | Client behavior |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | Correct request shape/empty input |
| 403 | `ORIGIN_NOT_ALLOWED` | Use same-origin API |
| 408 | `REQUEST_CANCELLED` | Preserve answer and retry if wanted |
| 409 | `SESSION_BUSY`, `SESSION_COMPLETE` | Wait for active request, or use refine |
| 410 | `SESSION_EXPIRED` | Explain expiry/restart; do not send the old profile as trusted state |
| 413 | `INPUT_TOO_LARGE` | Shorten answer or restart if transcript limit was reached |
| 422 | `INTERVIEW_LIMIT`, `PROVIDER_REFUSAL` | Restart at limit; rephrase refused answer |
| 429 | `PROVIDER_RATE_LIMITED` | Preserve answer; offer retry |
| 502 | `PROVIDER_ERROR`, `INVALID_PROVIDER_RESPONSE` | Preserve answer and prior assessment; follow retryable flag |
| 503 | `PROVIDER_NOT_CONFIGURED`, `PROVIDER_AUTH_ERROR`, `PROMPT_UNAVAILABLE`, `DEMO_DISABLED`, `SESSION_CAPACITY` | Explain availability; demo is a separate explicit choice |
| 504 | `PROVIDER_TIMEOUT` | Preserve answer; offer retry |
| 500 | `INTERNAL_ERROR` | Generic safe failure; no raw exception content |

Raw upstream error bodies, keys, request objects and transcript contents are never logged or returned in errors. Validation failures log only fixed validator path/rule labels under `[interview.validation]`; these diagnostics contain no model values or user text and are not added to HTTP bodies. On a failed provider/validation turn, the last validated transcript and assessment remain unchanged. Retrying that failed answer does not append it twice. This is not an idempotency guarantee for a successful response lost in transit; the current contract has no client request ID.

## Privacy and operational bounds

Sessions use random 256-bit bearer tokens; the in-memory store indexes their SHA-256 digests. Tokens contain no transcript/profile data. Session state expires absolutely after 30 minutes and has a deletion timer, with pruning on access as a backup. State is not persisted to disk. Restarting the process loses interviews. The global service cache is keyed by prompt/service version and checked against implementation class identities; changed server implementations during development hot reload dispose the old sessions rather than silently retaining stale validation or provider code. Do not solicit pupil-identifying details; upstream OpenAI processing still occurs even with `store:false` (that option is not a claim of zero provider retention).

Per process: at most 500 sessions and 8 concurrent provider requests. Per session: 20 answered turns, 32 attempt slots (including initial requests, user retries/reopens and automatic semantic repairs), 32,000 transcript characters, 4,000 characters per answer. Requests are capped at 20,000 streamed bytes and provider responses at 100,000 bytes. Concurrent turns on the same token are rejected. These bounds are not account authentication or a deployment-wide rate limiter; add deployment controls before broad public exposure.

The current store is appropriate for a single Node process. Multiple replicas/serverless instances require shared storage or sticky routing; no persistent cross-replica store is claimed. Package root `agent.md` with the server and verify its inclusion when building a standalone deployment. The orchestrator owns build/deployment configuration and live API validation.

## Explicit demo and offline tests

The deterministic demo is intentionally scripted, not a free-form needs classifier. Start with `demo:true`, answer `sim`, then send the exact sample sentence from `question.hint`:

> I teach science to ages 12–14. I want pupils to predict and test ideas, with hints when stuck. We share devices and need free tools.

Responses label provider `demo` and describe the assessment as a scripted sample. Arbitrary demo answers do not produce invented user preferences. Live errors never enable this mode automatically.

Run scoped checks without loading `.env` or calling the model:

```sh
./node_modules/.bin/tsx --test tests/interview*.test.ts
./node_modules/.bin/eslint src/server/interview src/app/api/interview/route.ts src/lib/interview-contract.ts tests/interview*.test.ts
./node_modules/.bin/tsc --noEmit --strict --skipLibCheck --target ES2022 --lib esnext,dom --module esnext --moduleResolution bundler --esModuleInterop src/server/interview/*.ts src/app/api/interview/route.ts src/lib/interview-contract.ts tests/interview*.test.ts
```

Tests inject providers/fetch fixtures to verify adaptive branching, early completion, same-session corrections, unsupported outcomes, evidence validation, isolation, expiry, concurrency and sanitized failures. They validate orchestration rather than claiming to measure real model quality. Live smoke testing remains the orchestrator's responsibility.

## Research provenance and the PhET example

The exact supplied source is [`docs/research/EduX-Classroom-Voice-Review-Specification.md`](research/EduX-Classroom-Voice-Review-Specification.md). It supplies category protocols and proposed observation anchors, **no numeric competitiveness weights**. Its PhET Balancing Act teacher account is fictional: after the fictional follow-up, usability B is 1/2 for prompted identification, while safety A and learning C remain unknown. It does not establish a verified product score.

`agent.md` contains the full ten-coordinate illustrative user/PhET matrix, both norms, normalized vectors and dot product (.979613). It separately illustrates weighted product-score arithmetic with clearly hypothetical ratings and proposed weights; those are not live rubric configuration or evidence from the source. Unknown A/C observations are never substituted with those hypothetical numbers. Product-side rubric configuration remains in the search worker's owned modules.

The independent [compatibility framework](research/compatibility-framework.md) and [preserved bibliography](research/compatibility-bibliography.md) inform the narrower task definitions and known-positive mask. These remain engineering proposals; the product-quality source does not establish the needs embedding. Ambiguous consequential restrictions should be clarified as essential versus optional using the existing interview fields; richer typed requirements and verified product observation coverage are explicitly deferred.
