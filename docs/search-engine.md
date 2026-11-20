# Deterministic two-stage search

`match(profile, catalog = CATALOG, options?)` preserves the legacy `category`, `categories`, `ranked`, `gated`, and `space` fields. `ranked` now contains only the selected category's compatibility shortlist, ordered by the separate product evaluation. `fit` and `cos` are aliases of compatibility. `factors` remains an empty array for old consumers; there are no multipliers. The full catalogue remains in the orb.

## Needs, context and the n-space

The adaptive interview quantifies **the user's needs and classroom context**, never product quality. Its profile supplies a ten-dimensional need vector in this order:

```text
practice, feedback, inquiry, adaptivity, collaboration,
play, insight, access, scaffold, creation
```

Each product has a capability vector in the same order. `Profile.knownDimensions?: Dim[]` lists all observed dimensions, including known zeros. The interview assessment retains uncertainty/confidence separately. This metadata is observation coverage, not a product grade or a confidence multiplier. V2 user and product coordinates must be finite values in [0,1]; search rejects other ranges rather than clamping. Legacy products remain finite and nonnegative without the upper bound.

The shared browser/server arithmetic is exported from `src/lib/compatibility.ts`:

```ts
compareNeeds(profile: Pick<Profile, "vector" | "knownDimensions">, productVector: Vec)
// → { score, userUnit, productUnit, contributions, activeDimensions, method }
```

Arrays in the result always use full DIMS order. `activeDimensions` uses canonical DIMS order, independently of the order in the supplied list. The helper never changes the supplied profile or product.

### v2: known-positive-cosine

When `knownDimensions` is supplied, define the active set A as listed dimensions whose user need value is strictly positive. Apply this **same mask to both vectors before computing either norm**:

```text
mᵢ = 1 if dimension i is known AND user need uᵢ > 0, otherwise 0
u′ᵢ = mᵢ × uᵢ; p′ᵢ = mᵢ × pᵢ
û = u′ / ||u′||₂
p̂ = p′ / ||p′||₂                       when ||p′||₂ > 0
contributionᵢ = ûᵢ × p̂ᵢ
compatibility = Σ contributionᵢ
θ = acos(compatibility) × 180 / π
```

Unknown and known-zero axes do not enter the numerator or either denominator. Known zero means no positively requested need, not an aversion. An unlisted coordinate is ignored even if stale numeric data is positive. Explicit prohibitions belong in separate constraints. Negative or above-one values anywhere in either v2 vector are invalid; signed/scaled needs are supported only in legacy mode. Invalid ids, duplicates (including sparse arrays), an empty list, or a list without any positive user need are rejected at the search boundary, including when the catalogue is empty.

A product with zero support on every active axis returns score 0, a zero `productUnit`, and zero contributions. It receives a score-derived angle of 90° as a display convention, since a zero vector has no actual direction. Search excludes any such zero-support product before topK with gate `noActiveSupport` and reason “No declared capability on the active needs.” This includes an all-zero product vector. Its helper values remain usable for diagnostics and gated orb display, not a valid cosine recommendation. Malformed/nonfinite/out-of-range vectors remain invalid. No invented positive minimum capability threshold is imposed.

For example, u=(1,0), pA=(1,0), pB=(1,1) with only the first need requested gives both products compatibility 1. With exactly one active need, **every positive product capability ties**, however small. With multiple needs, scalar multiples also tie. This is directional alignment, not capability adequacy, safety, efficacy or probability of learning benefit. Category and fit ties retain deterministic id order; only quality within the selected topK can reorder it.

### Legacy: legacy-full-cosine

If `knownDimensions` is absent, all ten axes remain active and the original full-vector cosine is preserved. Existing deterministic demo profiles can contain signed aversions; these remain signed in legacy mode. A broad product can therefore still receive a lower score than a narrow product for sparse legacy needs: the example above yields 1 versus 1/√2. This intentional compatibility path preserves existing fixtures and is disclosed by `compatibilityModel.method`; new interview profiles should supply observation metadata. Legacy all-zero product vectors remain gated, as before.

Both modes normalize with scale-first arithmetic to avoid overflow/underflow, check exactly ten finite coordinates and clamp only floating-point roundoff to [-1,1]. A zero user vector is rejected. `fit`, `cos`, drivers, category inference and orb fit/theta all use `compareNeeds`; no consumer should independently recompute full cosine for a v2 profile. No quality, evidence label, confidence, setup, price or AI preference multiplies compatibility.

`MatchResult.compatibilityModel` exposes `{ method, activeDimensions, limitation }`. Search config version is `two-stage-2026-11-19-v2`; it covers both explicitly named methods. Masking, equal dimension weights and the strictly-positive inclusion rule are **engineering policies, not empirically validated weights or adequacy thresholds**. The separate [compatibility framework](research/compatibility-framework.md) and [bibliography](research/compatibility-bibliography.md) supply construct definitions and critique; neither masking nor the ten-axis embedding is derived from the EduX product competitiveness specification. Default axis weights remain 1 as an engineering choice. Narrowed dimension wording describes informative feedback/revision, explicit game structures, required participation supports and making/design tasks; it does not imply that faster feedback is universally better or infer learning style/diagnosis.

The feature space and catalogue coordinates remain illustrative. The orb's deterministic PCA uses the method's normalized vectors to choose display directions, then preserves each valid product's score-derived angular distance from the user. The three-dimensional projection does not preserve every pairwise product distance or determine ranking. All products remain visible; nonshortlisted products have rank 0. Invalid products get a gated placeholder with fit 0 and angle 90°, explained in exclusions. One-axis or coincident vectors can overlap; the layout must not imply extra discriminating evidence.

## Eligibility and category selection

V2 requires an explicit valid `profile.category`; missing or unsupported categories fail at the search/API boundary. The selected category is honored even when it has no eligible products; search never substitutes another category in that case. For legacy profiles only, if category is absent, the engine scores each category by the mean compatibility of its best two eligible products (or its sole eligible product), ties by category id. This category inference is itself an implementation proposal. Evaluation scores do not affect it. With no eligible category, the legacy `category` field uses simulations as a display fallback, `categorySelection` is `fallback`, and `ranked` is empty: this is not a recommendation.

The following known violations exclude before any topK selection:

| User context or constraint | Known exclusion |
|---|---|
| Learner ages | Product must contain the **whole** inclusive age range; mere overlap fails |
| Requested subject | Subject absent from product scope unless product supports `any` |
| `avoidAI` | Generative AI enabled; takes precedence over `welcomeAI` |
| `fewLogins` | Required student accounts |
| `quickSetup` | Heavy setup |
| `lowCost` | Paid-only access |
| `sharedDevices` | Explicit `supportsSharedDevices: false` |
| `privacy` | Explicit `privacyApproved: false` |
| Capability vector | Invalid dimension, nonfinite/negative coordinate, or v2 coordinate above 1; legacy mode also excludes zero direction |
| V2 active needs | No declared capability on any active need (`noActiveSupport`), before topK |

Treating `fewLogins`, `quickSetup` and `lowCost` as hard constraints is an explicit implementation interpretation of those profile flags. Freemium does not establish that the intended task is free; this is reported as unknown. Required accounts alone do not prove a privacy failure. `welcomeAI` is permission, not a ranking bonus. All known reasons are preserved in `gated[].reasons` and `details`; legacy `reason` is the first reason.

Missing facts, explicit `unknownAttributes`, shared-device support not assessed, or privacy not reviewed remain unresolved. Such a product can be considered provisionally, with `eligibility.status: "unknown"` and explanatory `unknowns`. This open-world policy is explicit; eligibility must not be displayed as verified suitability. Verified capability checklists/coverage, typed hard-versus-soft thresholds, actor/device/AI-scope detail and pending-hard-requirement verification remain deferred. The independent framework recommends stricter future evidence treatment; this bounded pilot does not claim those records exist. Gates on the demo catalogue use illustrative claims, not independently verified product facts.

## Stage 1: compatibility shortlist

Within the selected category, sort eligible products by compatibility descending, then product id. Assign a one-based `compatibilityRank` in that category. Retain the first `topK` entries. Default is 5; supported integers are 1 through 20. Invalid values are rejected, not coerced or clamped. If fewer eligible products exist, return fewer.

`shortlist.productIds` preserves compatibility order for auditing even after final reorder. `eligibleCount` counts eligible products in the selected category; `selectedCount` counts shortlist members. `excluded` covers every nonshortlisted product with gate, category, or cutoff reasons. Category mismatch does not hide the product from the orb.

## Stage 2: separate product competitiveness

The eleven S1–S4 safety, U1–U3 usability and L1–L4 learning checks are retained as an **implementation-proposed product-team rubric**. `criteria.ts` contains category-tailored proposed relative weights under `proposed-2026-11-19-v1`. The [confirmed source](research/README.md) supplies category protocols, not these weights or this numerical rubric. Each evaluation includes its source mapping, protocol, criterion-level check and rationale.

Applicability is product-specific. Generative output safety S3 and thinking-before-answers L4 apply to generative AI products in **any** category, including creation studios. S4 additionally applies to non-generative AI decisions. Unknown AI capability remains potentially applicable; it is not silently N/A. Explicit non-AI tools skip these checks. Category-only `criteriaFor(category)` is a UI preview; actual evaluation calls with the product. Zero weight is a configuration choice, not N/A.

A `ProductReview` must match its product's category and supply each assessed criterion's normalized 0–100 score, rationale and provenance. The application does not derive grades from product vectors, names, high/moderate/low labels, teacher remarks or missing facts. Out-of-range/nonfinite scores, missing provenance, and category-mismatched reviews are unusable and remain unknown. Review provenance is supplied by the assessment owner; the engine does not independently authenticate external evidence.

For the product-specific applicable set A, proposed weights w, observed scored set O and supplied criterion scores q:

```text
normalizedWeightᵢ = wᵢ / Σⱼ∈A wⱼ
coverage = Σᵢ∈O normalizedWeightᵢ
competitiveness = Σᵢ∈O normalizedWeightᵢ × qᵢ / coverage
```

The proposed minimum weighted coverage is 0.5. Below it, or with no usable observations, competitiveness is `null`. At or above it, the score is a conditional weighted mean over observed evidence. Unknown scores are never filled with zero. N/A criteria are excluded from the applicable denominator. A real score of 0 is preserved and ranks ahead of unknown quality. Partial observed means can favor products with narrower evidence, so coverage and status must remain visible alongside any comparison. No confidence or coverage penalty is hidden in compatibility or in a blended score.

Returned `ProductEvaluation` contains `score`, `evidenceCoverage` (0–1), `evidenceStatus` (`unknown`, `partial`, `complete`, `illustrative`), provenance, criterion breakdown and evaluation config version. Each criterion includes raw/normalized weights, applicability/status, nullable score, nullable contribution, rationale and provenance. When score is available its contributions sum to that score.

Order only the retained shortlist by competitiveness descending, with null scores last. Break equal scores or all-null cases by `compatibilityRank`, then id. Quality changes may reorder the shortlist but cannot alter membership or category. There is **no blended score**. `rank(profile, catalog?, options?)` remains a compatibility-ordered all-eligible helper; `match` owns category isolation and final shortlist ordering.

Default catalogue reviews are unknown. Only explicit `{ demo: true }` enables the [labelled PhET worked example](research/phet-illustrative-example.md). It never overwrites an existing review. Normal mode also refuses illustrative review inputs. It does not silently switch to demo under any error condition.

## Configuration and API

```ts
match(profile, catalog, {
  topK: 5,
  demo: false,
  evaluationConfig: {
    version: "your-reviewed-version",
    provenance: "Who proposed or validated these values",
    weights: /* complete category → criterion → nonnegative finite weights */,
    minimumCoverage: 0.5,
  },
});
```

Config validation rejects missing versions/provenance, invalid thresholds, negative/nonfinite weights, overflowing totals and zero applicable total weights. `MatchResult.configVersion` combines the search algorithm version and evaluation config version. A changed config should receive its own version.

- `GET /api/search` returns topK bounds, dimensions, categories, evaluation config and its proposal provenance, source protocols/mappings, catalogue status and unsupported inventory categories.
- `POST /api/search` accepts exactly `{ profile: Profile, topK?: number, demo?: boolean }` and returns raw `MatchResult`.
- Full Profile fields are validated, including nested signals, subject, age range, bounded text/arrays, known constraints, optional category and optional `knownDimensions`. Mask validation uses the same shared helper as scoring. Unsupported keys are rejected. Callers must supply the profile produced by the interview rather than arbitrary partial objects.
- Content type must be JSON. Body size is bounded to 64 KiB while streaming, including requests without a content-length header. No provider calls occur in search.
- Errors use `{ error: { code, message, retryable } }`: malformed JSON/input 400, oversized body 413, wrong media type 415, unexpected search failure 500. Responses use `Cache-Control: no-store`.

The source includes operational categories absent from the catalogue. The interview's unsupported outcome must not be sent into search. No operational taxonomy id is coerced into a learning category. See the [explicit mapping and inventory gaps](research/README.md).

## Scoped verification

`tests/search-compatibility.test.ts`, `search-engine.test.ts`, `search-api.test.ts`, `match.test.ts` and `criteria.test.ts` cover masking invariance for unrequested/known-zero extras, one-axis ties, zero-support exclusion, invalid masks, explicit v2 category and [0,1] validation, proportional-vector ties, legacy behavior, exact rank/orb score agreement, pure normalization, shortlist membership independent of quality, reordering, category isolation/inference, every gate, unknown evidence vs zero/N/A, partial coverage, demo opt-in, AI applicability, deterministic ties, empty/invalid vectors, weight config errors, topK bounds and strict HTTP validation. Existing follow-up and treemap tests also pass against the updated interfaces. Integration build/runtime remain the orchestrator's responsibility.
