# EduHack implementation and verification

This work extends the existing Meno checkout and preserves its landing scenes, orb, sketch, mark and route transitions. The initial dirty state was recorded as `baseline.diff` and `baseline-status.txt` outside the repository. No commit, reset, stash, push or deployment is part of this task.

## Local team

The `EduHack` tmux session contains attachable `orchestrator`, `search`, `interview`, `frontend`, `visualization`, `browser-qa` and `compatibility-research` windows. `runner.py` in the task control directory processes numbered `inbox/*.md` jobs and retains each Codex thread ID for resuming work. Development agents use ChatGPT subscription authentication; their environment removes provider API keys. At most roughly three implementation workers run alongside orchestration. Briefs, steering notes, reports and JSONL logs live outside the checkout.

Ownership:

- Search: normalized-dot compatibility, known eligibility gates, category-specific topK, separate product evaluation, taxonomy/provenance and search tests.
- Interview: shared contract, server-owned sessions, OpenAI Responses provider, schema validation, explicit demo, `agent.md` and interview tests.
- Frontend: API-backed session shell, loading/errors/retry, editable drafts, refresh, evaluation/results and topK controls.
- Visualization: workflow map/CSS, deterministic 2D projection and projection tests; frontend mounts it.
- Orchestrator: integration, real HTTP/provider checks, required repository checks, runtime, documentation and final acceptance.
- Compatibility research: independent primary-source review of needs/circumstances, complete retained bibliography, construct definitions and engineering limitations; separate from the product-review specification.
- Browser QA: independent visible browser journeys using supported browser controls, viewed screenshots, findings and rechecks; no product edits. After native computer control was disabled by the user, the CLI browser-tab capability probe failed and verification moved to the authorized app's isolated in-app browser. Native controls and their service remain disabled.

The latest briefs and final evidence are in `/Users/yejun/Documents/Codex/2026-11-19/can-d/work/eduhack`. The `final-report.md` and `final.json` there are authoritative for observed acceptance results; a launched worker is not an acceptance result.

The user's two-hour pause was checkpointed without marking unfinished QA complete. The scheduled resume reused existing controllers and Codex session IDs, with fresh native browser bindings. Profile, review and saved-tool additions made by another session during the pause were preserved. Coordination notes did not expand the original implementation assignment. Integration restored the required visible workflow map and explicit demo controls around those additions; seeded audience scores are labelled separately from measured evidence.

## Runtime

The local server is bound to `127.0.0.1:3000` in the owned orchestrator server pane. Final acceptance runs the built production app (`next start`); the launcher’s optional `production` argument selects it, while its default remains development mode. The control-directory `serve.mjs` reads only `OPENAI_API_KEY` from the previously approved local environment file and launches Next with that key in process memory. No key was copied into the repository or passed as a command argument. `.env.example` documents ordinary setup. The live provider is OpenAI, with a configurable model; development agents do not use the runtime provider credential.

For the resumed acceptance build, orchestration copied the source and existing dependencies to an isolated local build directory, recorded source hashes and ran the normal build there. After success and a source-hash comparison, only the owned production server was restarted with the new output in the original checkout. The previous production output was retained for recovery. The separate `.next/dev` directory and another session's development server were left untouched.

`GET /api/interview` reports safe configuration, model, prompt version and limits. `POST /api/interview` accepts start, answer and refine. The server keeps transcripts under opaque random bearer tokens and validates evidence and readiness before committing state. Failed turns preserve the previous state. A semantically invalid model assessment can receive one same-provider correction attempt before surfacing an error; network, authentication, rate-limit and timeout errors are not automatically retried. Interview sessions are process-local, expire after 30 minutes and are lost on a server restart. This local architecture would require a shared session store or sticky routing for multiple instances. `agent.md` must remain available at the server's working-directory root.

The browser stores the latest validated response and draft in tab-scoped session storage. Reload can restore a completed profile and recompute search, but an expired/restarted server cannot refine an old token; the UI offers a new dialogue. Voice uses the browser's speech-recognition service. Typing remains available; raw audio is not stored by the interview endpoint. The live provider receives text and uses `store:false`.

## Provenance and interpretation

`docs/research/EduX-Classroom-Voice-Review-Specification.md` is the byte-for-byte supplied source (SHA-256 `7b161ffbefab6c5e6e917e7c30f40b6394636415166a92b8b5e6d0200e246e5c`). It specifies category-specific safety, usability and outcome checks. It does not establish numeric competitiveness weights or measured product grades. The app's S1–L4 weights, minimum coverage threshold and needs intensity anchors are labelled implementation proposals.

New profiles carry `knownDimensions`, including observed zero values. Compatibility uses only known positive needs and applies the same mask to both normalized vectors through the shared `compareNeeds` helper. Absent metadata retains explicitly labelled legacy full-vector behavior. With a single active need, all positive product support ties; proportional low-capability vectors can also score 1. The score measures direction, not adequacy or efficacy. Known hard constraints exclude tools before topK. Quality orders only that shortlist. Unknown product evidence stays nullable, unknown eligibility remains unresolved, and AI criterion applicability is product-specific. Unsupported operational categories never acquire invented learning-tool recommendations. The 2D diagram projects the full capability space and can distort distances; the exact active-needs cosine is separate.

The PhET example is explicitly illustrative. Fictional teacher testimony and optional episode scores remain separate from hypothetical product-team arithmetic. The catalogue's capabilities and metadata need verification before real procurement decisions.

## Independent compatibility research

The [compatibility framework](research/compatibility-framework.md) and [bibliography](research/compatibility-bibliography.md) retain the original reference list and add checked primary sources. The audit found no prior independent research report in the available task artifacts; this is not proof that none existed historically. The literature supports asking about task constructs, not the numerical embedding or a product ranking.

Accepted changes include a known-needs sidecar, the same positive mask in both cosine norms, strict category/bounded values for new profiles, exclusion of products with no declared active support, shared UI calculation, narrower task-based definitions and visible direction-only limitations. Masking, equal dimension weights and intensity anchors remain engineering policies.

Verified capability observation matrices, typed hard/soft requirements and verified proof of unknown hard gates remain future work. This local app keeps an explicitly illustrative catalogue and displays unresolved eligibility; it does not establish procurement suitability, safety approval or learning efficacy. Class size is collected as context but is not a verified product-capacity check.

## Verification protocol

Run `npm test`, `npm run typecheck`, `npm run lint` and `npm run build`. Orchestration also exercises HTTP routes and a bounded real-provider interview with synthetic classroom text, including adaptive branching, completion, correction and unsupported categories. Fixture tests verify failure/retry preservation, validation, gating and ordering; they are not evidence of a live model call.

Final acceptance additionally requires supported headed browser QA at `http://localhost:3000`, including visible screenshots and desktop/narrow layouts. Any inability to inspect a specific condition is recorded in the QA report, never claimed as a pass. The local server stays running after handoff as requested.
