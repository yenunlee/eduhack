# Meno

**Every classroom is a different question.** Meno is a voice-first way for teachers to find classroom technology that fits their class. An adaptive spoken or typed dialogue (*Maieutic*) draws out the task, classroom needs and constraints. OpenAI supplies the live follow-up questions. Needs and product capabilities occupy a ten-dimension space. Meno selects a category, applies known eligibility constraints, shortlists by normalized dot-product compatibility on stated positive needs, then orders that shortlist by a separate category-specific competitiveness rubric.

Built for the EduX Challenge, Track 2. The catalogue and capability coordinates are illustrative. Real product competitiveness remains unknown until sourced criterion assessments exist. Numeric category weights and the evidence-coverage threshold are versioned implementation proposals; the supplied research specifies checks and outcomes, not numeric weights.

## Run

Use Node.js 22 or newer and Chrome or Edge, which provide speech recognition.

```sh
npm install
npm run dev
```

Configure `OPENAI_API_KEY` in the server environment for live interviews, then open http://localhost:3000. `.env.example` documents the optional model, timeout and demo settings; never use `NEXT_PUBLIC_` for a key. The authorized local tmux server loads the existing approved key into process memory through the control-directory launcher, without copying it into this repository. Development workers use Codex subscription authentication.

Use **Type** for keyboard input. Chrome/Edge speech recognition can be used with microphone permission; denied or unsupported recognition falls back to typing. Questions and typed/dictated answers are sent to OpenAI for the live assessment. Explicit demo mode is scripted and makes no OpenAI calls. Provider failures remain visible and preserve the answer for retry.

**Begin a dialogue** starts a new live interview and clears the previous tab session; reloading within a dialogue still resumes it. Open `/?demo` to start the four-answer scripted presentation instead. Demo sessions expose **Start live dialogue** to switch explicitly, and demo ratings and seeded audience scores are marked as illustrative data.

## Demo controls

| Where | Control | Action |
| --- | --- | --- |
| Landing | ← / → or the pill | Move between Meno, How to and About |
| Landing | `?demo` in the URL | Begin the dialogue with the scripted autopilot |
| Landing | Sun or moon icon, top right | Switches between light (default) and dark |
| Landing | Speaker icon, top right | Mutes or unmutes the dial clicks |
| About | Scroll | Tells the story, then leans into the painting, where the sun becomes Socrates’ doubled square |
| Anywhere | `M` | Mutes or unmutes the dial clicks |
| Dialogue | Pause speaking | Moves on after a short countdown |
| Dialogue | `Enter` or **Next** | Moves on now |
| Dialogue | `D` or **Demo** | Starts or pauses the explicitly labelled scripted science demo |
| Dialogue | `T` or **Type** | Switches between speaking and typing |
| Demo session | **Start live dialogue** above the pill | Explicitly exits the demo and starts an OpenAI interview; pausing demo only pauses autoplay |
| Evaluation | **Talk it through** | Reopens the same server interview to correct needs or context; the shortlist is recomputed after completion |
| Evaluation | The category switch | Compares how the runner-up categories are judged |
| Evaluation | `Enter` or **See the tools** | Moves from how the category is judged to the closest tools |
| Anywhere in the session | `Esc` | Returns to the landing page |
| Results | Hover or focus a tool | Links the shortlist, the sphere and dimension bars |
| Results | Maximum shortlist size | Changes topK (1–20) before competitiveness sorting |
| Results | Workflow stages and product dots | Explores needs, category tree, projection, eligibility/topK and separate quality ordering |
| Results | Document icon | Opens the references |

## How it works

- `src/components/stage.tsx` is the stage, in the root layout so it survives route changes. It runs the page transitions: the page shrinks into a card, wipes up to a placeholder, the next page wipes in from below, and the card grows back. The marketing pages (Meno, How to, About) are scenes of the single `/` route, switched in place; crossing into or out of the product swaps the route while the card is hidden.
- `src/components/orb/engine.ts` draws the orb, a latitude-ring dot sphere shared by every view. While thinking it works like a dial. Two parallel rings stay lit and tick through one full turn, with a click per step from `src/lib/sound.ts`. Then the sphere snaps to a new orientation. Voice loudness makes it ripple while listening. In results it becomes the fit space, where each tool sits at its true angle θ from the classroom.
- `src/server/interview/` validates and owns the live conversation, uses the server-loaded `agent.md` instructions and calls the OpenAI Responses API with a strict schema. Every need carries a value or unknown, confidence and verbatim supporting words. `src/lib/interpret.ts` remains for legacy fixtures and tests, not the normal live interview.
- Completion depends on sufficient supported context, not a fixed number of questions. **Talk it through** reopens the same transcript. Unsupported operational categories show an honest unavailable-catalogue state, with refinement/restart controls.
- `src/lib/compatibility.ts` computes compatibility = dot(normalize(active needs), normalize(active capabilities)), using the same known-positive-need mask in both vectors. Known zero and unknown stay distinct in metadata; neither penalizes unrelated product features. Profiles without this metadata explicitly retain legacy full-vector cosine. `src/lib/match.ts` applies known hard gates before category-specific topK selection. `src/lib/product-evaluation.ts` independently computes competitiveness from sourced, applicable criterion scores; it never changes compatibility or shortlist membership. Unknown evidence is not scored zero. Explicit demo mode adds only the labelled PhET arithmetic example.
- `src/components/workflow-map.tsx` and `src/lib/space-projection.ts` explain the pipeline using actual catalogue/profile data. The 2D projection uses the full catalogue space and can distort distances; exact active-needs cosine is displayed separately. Cosine measures direction, not capability adequacy or benefit: one active axis ties every product with positive support. The orb retains its compatibility angle representation.
- `src/lib/references.ts` lists the papers behind each dimension, the metric and the gates.
- `src/components/about.tsx` is the About page, a pinned scroll story driven by one scroll handler. `src/components/sketch.tsx` draws the hand sketch from traced vector layers in `sketch-paths.ts`, themed by the `--sk-*` tokens. `sketch-sun.ts` draws the painted sun and its morph into the diagonal square; `scripts/sketch-figure.mjs` regenerates the pencil square and cross in `sketch-figure.ts`.
- `src/components/logo.tsx` is the mark, Socrates’ doubled square as hand-traced brush strokes. `scripts/mark.mjs` regenerates `logo-paths.ts`; `src/app/icon.svg` is the favicon.
- The figures on the How to page are from [Hairline](https://github.com/lucasmarkes/hairline) (MIT).

## Routes

The marketing pages stay one route (`/`) so their card transition swaps content on an exact frame. The product is a tree of routes under `/session`, sharing one layout (`src/components/session/shell.tsx`) that keeps the conversation, the microphone, the orb and the pill alive between steps:

| Path | Step |
| --- | --- |
| `/session` | Redirects to the first question |
| `/session/dialogue/[step]` | Adaptive questions, bounded by the interview budget |
| `/session/matching` | The matching card |
| `/session/evaluation` | What Meno heard, the category it points to, and how that kind of tool is judged |
| `/session/follow-up/[step]` | Reopening and refining the same conversation |
| `/session/results` | The closest tools |

Reviews live outside the session, under `/me` (a demo account; no backend):

| Path | View |
| --- | --- |
| `/me` | The teacher's tools, how long each was used, and a Review button |
| `/me/review/[tool]` | A voice review as a teacher |
| `/me/educator` | The educator queue: what to review next, its spec sheet and criteria |
| `/me/educator/review/[tool]` | A voice review as an educator |

`src/lib/reviews.ts` uses deterministic phrase rules to turn a review into illustrative criterion scores and a 0–100 score through the category weights (`tests/reviews.test.ts`). This demo scoring is separate from the live OpenAI needs interview and does not establish review validity or product efficacy. Audience scores combine seeded examples with reviews saved in this browser's local storage (`meno.reviews.v1`); saved tools use `meno.saved.v1`. Add `?demo` to a review to run its scripted answers. These audience scores do not affect compatibility, shortlist membership or product competitiveness ordering.

`src/lib/flow.ts` settles routes against the latest server response; changing the URL cannot rewind the transcript. Versioned, validated tab session storage preserves the response, draft and topK across reloads. Server sessions last 30 minutes in one Node process; restarting that process loses them and refinement will offer a fresh start. Each step renders inside `src/app/session/error.tsx`, so a failure stays in that step while the header, orb and pill keep working. Unknown steps are a 404 (`src/app/not-found.tsx`).

For testing, open any step with these query hooks:

- `?demo`: explicitly selects the scripted autopilot. Begin a dialogue opens it. Demo refinement reuses its labelled sample; adaptive corrections require the live provider.
- `?fixture=demo`: completes the demo through the demo API and opens a requested evaluation/results step (for example `/session/results?fixture=demo`).
- `?fixture=demo,error` (not in production): the step throws, to exercise its error boundary.

## Evaluation criteria

The About page lists every source behind the criteria and matching (`src/components/literature.tsx`). Its data, `src/lib/literature-data.ts`, is generated from `docs/research/EduX-Classroom-Voice-Review-APA-Reading-Guide.md` and `docs/research/compatibility-bibliography.md`: run `node scripts/literature.mjs src/lib/literature-data.ts` after editing either.

`src/lib/criteria.ts` holds the eleven S1–L4 criteria and proposed per-category weights. The evaluation page retains the treemap and compares category rubrics. Product-specific AI applicability controls which criteria enter each product's normalized weights. The results show separate compatibility and competitiveness, unknown evidence, coverage and provenance. A score requires at least 50% weighted evidence coverage under the current proposed configuration.

The exact supplied [research specification](docs/research/EduX-Classroom-Voice-Review-Specification.md) defines eleven source categories. [Search taxonomy](src/lib/search-taxonomy.ts) exposes the mappings, implementation choices, product overrides and source categories without inventory. The fictional teacher observation in the PhET example is separate from hypothetical product-team arithmetic; neither is verified efficacy evidence. The separate [compatibility framework](docs/research/compatibility-framework.md) and [full bibliography](docs/research/compatibility-bibliography.md) audit the learning/task constructs and the engineering assumptions; the product-review specification does not supply the needs embedding. See [teamwork and runtime notes](docs/TEAMWORK.md) for local worker ownership and operational limits.

## Verify

```sh
npm run typecheck
npm run lint
npm test
npm run build
```
