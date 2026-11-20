# EduX Challenge decision log

## Confirmed decisions

| ID | Decision | Source |
| --- | --- | --- |
| D-001 | Conduct a round-by-round interview for the EduX Challenge before finalizing a build-ready Markdown PRD. | Initial request |
| D-002 | The PRD must cover the product and provide enough detail for a single agent to build and verify it. | Initial request |
| D-003 | Finish the interview when weighted unresolved build decisions account for less than 5% and all build blockers are settled. Weight decisions by impact on the user journey, evaluation logic, and architecture. | Initial request and interview method |
| D-004 | Log every decision with a stable ID and its source. Check each answer, including answers within the same round, against all active decisions before recording it. If a conflict exists, log the proposed change as pending, show the affected decisions, and ask whether to replace them. Preserve the active decisions until the user explicitly approves. Keep superseded wording and the reason for the change in the history. | Decision log request |
| D-005 | The primary users are schools and teachers. The evaluation helps them decide whether to adopt an EdTech tool for classroom use. | Round 1, Q1 |
| D-006 | The evaluation is open to any EdTech tool, including AI and non-AI tools. The demo's specific example tools remain open. | Round 1, Q2 |
| D-007 | The product uses multiple AI agents to carry out the evaluation. The division of responsibility remains open. | Round 1, Q3 |
| D-008 | Human reviewers may provide input on selected existing rubric criteria. See D-012 for rubric permissions and D-014 for the workflow. | Round 2, approved replacement |
| D-009 | Users can start an evaluation by selecting a tool already listed in the platform. | Round 2, Q1 |
| D-010 | Provide an upload section for submitting a tool missing from the catalog. | Round 2, clarified |
| D-011 | Automate evaluation using AI models or agents and code. Selected rubric criteria incorporate human input. | Round 2 follow-up |
| D-012 | Human reviewers cannot add evaluation criteria to the rubric. | Round 2 follow-up |
| D-013 | Start evaluating a submitted tool immediately for the submitter. Review it for catalog inclusion independently. Make the catalog entry available to other users only after approval. | Round 2, confirmed |
| D-014 | For criteria designated for human input, a reviewer records the test or classroom context, what they observed, and a rubric-defined rating if they have enough firsthand information. The report attributes that input to human review. Pending reviews leave those ratings provisional or marked insufficient evidence, with a clear indication of what is missing. Update the report when the review arrives. | Round 2, design delegated to assistant |
| D-015 | Use safety, usability and accessibility, and learning impact as base rubric dimensions. Add AI-specific criteria when applicable. Draft research-backed criteria and specify where human input is needed. | Round 3, Q1 |
| D-016 | Use Catchtable as a discovery reference. Present badges that summarize the tool and a detailed evaluation report that explains its profile. Badge rules, report fields, and whether to include an explicit adoption recommendation remain open. | Round 3, Q2 |
| D-017 | The hackathon submission includes a demo video, a pitch deck, and an oral presentation. | Round 3, Q3 |
| D-018 | Catalog badges correspond to the three rubric dimensions: Safety, Usability and Accessibility, and Learning Impact. Individual criterion findings belong in the detailed report. Badge states and award thresholds remain open. | Round 4, Q1 |
| D-019 | The demo includes a baseline catalog profile and a tailored report that takes learner age group, subject, and intended classroom use as inputs. | Round 4, Q2 |
| D-020 | Target Thursday night for internal completion ahead of Friday submission. Interpreted as 19 and 20 November 2026, UK time. Exact cutoff and format limits remain open. | Round 4, Q3 |
| D-021 | Include an overall classroom adoption recommendation in the detailed report. The recommendation labels and decision rules remain open. | Round 5, Q1 |
| D-022 | Show each dimension with a score when evidence supports scoring and a status of Meets standard, Concerns found, or Insufficient evidence. Use Insufficient evidence when a defensible numeric score cannot be calculated. Score scale, formula, and thresholds remain open. | Round 5, Q2 |
| D-023 | The demo video shows an evaluation running from a new tool submission through to its report. | Round 5, Q3 clarification |
| D-024 | Confirmed critical safety failures produce Do not adopt. An unverified critical gate produces Hold for more evidence unless a critical failure is already confirmed. | Round 6, Q1 |
| D-025 | Use real sources and research to design criteria. The assistant owns the detailed rubric, scoring, evaluation workflow, and selection of human-reviewed criteria. | Round 6, Q2 |
| D-026 | The assistant selects the live demo tool. Use PhET Balancing Act, ages 12–14, physics, and an activity on balance, mass and distance. | Round 6, Q3 and delegated selection |
| D-027 | Use a versioned rubric with three 0–100 dimension scores, coverage and confidence, critical safety gates and four recommendation states. Use documented public evidence, scoped tests and reviewer observations. Full rules and sources are in PRD.md. | Delegated design |
| D-028 | Use a collector agent and three dimension evaluators, with deterministic code for scoring and recommendations. Use a local Next.js and SQLite app with a durable evaluation worker, defined roles and a private review flow. | Delegated design |
| D-029 | Use internal rehearsal defaults of a two-minute demo video, six slides, a four-minute pitch and Thursday at 21:00 UK time for feature freeze. Official limits and the Friday cutoff remain unverified. | Planning assumptions |
| D-030 | Restart the build from scratch. The catalogue, worker and review/moderation MVP from the first build is discarded. The demo experience is the priority. | User, 19 Nov (v2 brief) |
| D-031 | Product name **Meno**, after Plato’s dialogue and Meno’s paradox (how do you search for something you can’t name?). Fictional company persona: Meno Labs, London, a team of former teachers and learning scientists. The voice intake is named **Maieutic**, after Socrates’ method. | User asked for names and a persona; assistant proposed |
| D-032 | Intake is a voice-first dialogue of six open questions, not a form or filter. The microphone is always on, an orb reacts to the voice, a pause moves to the next question. Typing and a scripted demo autopilot are fallbacks. | User, v2 brief |
| D-033 | Answers map deterministically (phrase lexicon, negation, per-question lens) to a ten-dimension fit space plus context (age, subject, class size, needs) and constraints (logins, devices, AI, privacy, set-up, cost). No model output is used for scoring. | Assistant, within CLAUDE.md rule |
| D-034 | Fit metric v0: fit = cos θ(classroom, tool) × evidence weight × context factors. Gates exclude tools outside the learners’ age range and generative AI tools when the teacher rejects answer-giving AI. The metric is a placeholder until the separately developed evaluation metric replaces it. | User: metric developed separately; assistant v0 |
| D-035 | Results show the recommended category, the three closest tools, the fit space as a sphere whose angular distances are the true ten-dimension angles, and the per-dimension comparison. Citations sit behind a small document icon that unfolds on hover or click. The catalogue and scores are labelled illustrative. | User, v2 brief |
| D-036 | Visual direction: Linear-style dark tokens and type with OpenAI-style restraint. Page transitions copy the user’s concept recording (shrink to card, wipe up, placeholder, wipe in, grow). The orb copies the second reference (latitude-ring dot sphere, sweeping highlighted ring, tumbling axes). Hairline figures (MIT) illustrate the method. | User, v2 brief |
| D-037 | For the hackathon build, PRD.md sections 1–2 and 4–6 are superseded by D-030 onward. Section 3 (research-backed rubric) remains input for the separately developed metric. | Follows D-030 |
| D-038 | The orb thinks like a dial. It holds still on a diagonal axis. Two parallel rings with a gap between them keep their colour while the other dots fade and blur slightly. The two rings tick through one full turn with a synthesised click per step, then the sphere snaps to a new random orientation and picks two new rings. Listening holds the sphere still and lets the voice ripple through it. The landing orb runs a slower, silent version of the cycle. | User feedback on v2, reference video re-read |
| D-039 | Light mode is the default theme. Dark (Linear-style) stays available from the toggle in the landing pill and is remembered per browser. Dial clicks can be muted from the pill or with M. | User feedback on v2 (“white mode … basic”, read as the default) |
| D-040 | The theme and sound toggles move from the landing pill to the top-right corner of the landing pages, left of the page counter; the pill holds only page navigation. The landing buttons use squircle corners (CSS corner-shape, with a plain radius where unsupported). The “New · Maieutic” announcement above the hero title is removed. Supersedes the pill placement in D-039. | User feedback on v2 landing |
| D-041 | The Method page is labelled **How to** in the navigation and its header. | User feedback on v2 landing |
| D-042 | About is a scroll story. The user’s sketch (Meno and Socrates, from behind, before a framed sun) is the core visual, redrawn as hard-coded vector layers rather than the image. The sun rises on arrival and leans toward the pointer. Scrolling tells the staffroom story a line at a time, then the screen closes into a centred squircle card and lifts away (after the Malo artifact) to reveal Meno’s question (80d). Socrates’ doubled-square figure (82b–85b) then draws itself step by step: four, sixteen, nine, eight. The numbers and the call to action follow. The Hairline terrain figure is removed from About. | User feedback on v2 About |
| D-043 | Meno has a mark: the doubled square (outer square, the cross that makes four squares, the square on the diagonals) as hand-traced brush strokes, ink with the diagonals in the accent. It draws itself in beside each page label and closes the About page, and it is the favicon. | User request with brush references |
| D-044 | The orb’s glow fades out inside the canvas’s inscribed circle, so its square edge never shows, and is about half as strong. Landing calls to action lean toward the pointer, spring when pressed and ripple from the press; the primary passes a light across, the secondary reveals an arrow. | User feedback on v2 |
| D-045 | About no longer walks through the diagram or uses the Malo card. The hero sketch is the bridge: after the staffroom story the view leans in over the two figures' shoulders into the painting, the sun becomes the square on the diagonals, and pencil lines draw the outer square and the cross, so the painting ends as Socrates' figure (and the Meno mark), unlabelled. Meno's question (80d) is read on the way in; “That is maieutic” closes it. The sun is drawn in the sketch's hand (rough paint, paper flecks, a loose pencil ring). The EduX caption is removed from About. Supersedes the diagram steps and card transition in D-042. | User feedback on About v1 |
| D-046 | The dialogue is two-way. Between the six answers and matching, Meno checks back: it says what it understood as up to six short claims (the class, the strongest needs, what to push back on, the main constraints), one at a time, each with the teacher’s own words. The teacher answers yes or no by voice, button or Y/N; Back and All correct are in the pill. A no removes that reading deterministically (a dimension goes to zero, the context stops gating, a constraint is dropped) and nothing is guessed in its place. Matching and the results say what was confirmed and what was left out. | User: the concept is 쌍방향 소통; check the AI’s reading before the results |
| D-047 | The product is a tree of routes under /session (dialogue/1–6, check/1–n, matching, evaluation, results) sharing one layout that keeps the conversation, voice, orb and pill. The marketing pages stay one route with in-place scenes, because their card transition swaps content on an exact frame and route changes are asynchronous; the stage moved into the root layout so crossing between the two keeps the same choreography (measured on a production build: 449 ms against 420 ms before). Any URL settles on the furthest step reached; each step has an error boundary; ?fixture=demo opens any step for testing. | User: scalability and error testing without changing usability |
| D-048 | A new evaluation step sits between matching and the tools: the product category the answers point to (with the closest alternatives), and how that category is judged. EdTech covers very different products, so the eleven fundamental criteria (PRD §3) carry a different weight in each category, and AI-only criteria apply only where tools use generative AI. Weights are placeholders until the team supplies its table. The check-back is simplified: progress dots instead of the ledger, no key hints or helper line, no Demo button in its pill. | User: the track is about the evaluation metric, so make the decision explainable; reduce clutter |
| D-049 | The evaluation step gets its own layout and concept, distinct from the results: the orb steps away and a criteria map fills the stage, a treemap of the criteria sized by their weight for the category and grouped by learning, usability and safety. One sentence names what weighs most; a switch compares the matched category with the two runners-up and the map re-weighs itself; hovering a tile explains it. The session views sit lower: the check-back centres between the header and the pill, and the dialogue and landing move down on tall screens. Supersedes the evaluation layout in D-048. | User feedback: the evaluation looked like a copy of the results; content skewed high |
| D-050 | The order changes: after the six questions the teacher sees the evaluation first (with what Meno heard), then the tools. If the algorithm is good, a correction is rare, so the yes/no check-back is removed. When something is off the teacher chooses Talk it through: a follow-up round in the same voice interface, opened by Meno asking what it got wrong with its reading as the hint. Follow-ups are corrections (they outweigh first answers, replace class, subject, size and AI stance, and damp what they push back on); the evaluation is redrawn and says what changed, as many times as the teacher wants. Supersedes the check-back in D-046 and D-048. | User feedback on the flow |
| D-051 | Teachers and educators review the tools. A circular avatar at the right end of every page's header opens a profile (`/me`, a demo account) that lists the tools the teacher has used and for how long, each with one Review button. A review is the same voice interface as the dialogue, with no 1–5 rating, because people anchor numbers differently: Meno reads what was said against the criteria that apply to the tool's category (direction, negation and intensity) and turns it into a 0–100 score through the category weights, showing each criterion with the words it came from. Two audiences are scored apart, teachers and educators, as two numbers side by side, on the profile and on each tool in the results; a teacher review counts more the longer the tool was used. Educators review products one at a time from a queue that puts first the products teachers review most and educators least, with a spec sheet and the criteria they will be judged on. Demo only: audience scores combine illustrative data with reviews saved in this browser. The evaluation page drops what Meno heard and its weights footer, and the results hide the workflow walkthrough. | User: reviews quantified by the platform, Rotten-Tomatoes style; simplify the evaluation and results |
| D-052 | For filming, the interface drops demo notices and extra controls. The landing keeps one button, Begin a dialogue (How to stays in the bottom navigation). In demo mode the dialogue hides the scripted provider's hints and summary ("Demo: …", "Demo sample: …"), the evaluation hides the sample's "still unknown" note, the results drop the explicit-demo line, the Demo · Start live dialogue switch is removed, the header no longer adds "· Demo", and the scripted questions drop "this demo" and "sample" from their wording; Play demo remains. The demo API still labels its output as scripted. | User: unnecessary for the demo video |
| D-053 | A teacher can save a recommended tool from the results (Save on each shortlist row); saved tools head the profile as "saved today", ready to review once used. Tools already in use show as saved. The demo account's used tools no longer include PhET (Padlet instead), so saving the demo's top pick visibly adds it. In demo mode, Talk it through keeps the autopilot on, so the scripted follow-up answers itself instead of waiting. Saved tools live in this browser (`meno.saved.v1`), like reviews. | User: demo flow for the video; the demo stalled on the follow-up question |
| D-054 | Begin a dialogue always starts a new dialogue: it clears the tab's saved interview first, so it never reopens an old session mid-follow-up. Reloading a page mid-dialogue still resumes. | User: Begin reopened the demo's follow-up question |
| D-055 | Begin a dialogue opens the scripted demo directly, ready for Play demo (`?demo=ready`), instead of the live interview; the live interview remains at `/session`. Re-applies D-052 after a worker restored its removals: no Demo · Start live dialogue control, no "· Demo" in the header, no demo hints, summaries, "still unknown" note, scripted-demo notice or "Demo audience scores" label, and the workflow walkthrough stays hidden. The demo API still labels its output as scripted. Tests updated to match. | User: for the demo video, remove these on :3000 and :3100 |
| D-056 | Begin a dialogue plays the scripted demo straight away (autopilot on). The scripted demo asks four questions, each following on from the last answer (what you teach and to whom; what students should be doing; a simulations-led question about getting stuck; devices and budget), and ends at the same profile as before. Client and server share the script (`INTERVIEW_DEMO_ANSWERS`, `demoStep`); the server still advances only on the scripted answers and quotes them word for word, and still labels its output as scripted. Supersedes the two-step "sim" demo and the Play-demo wait in D-055. | User: autoplay, and four questions instead of one |
| D-057 | Results rows show the essentials at rest (rank, name, one-line description, compatibility and competitiveness values); audience scores, the technical line, the metric labels, the bar and Save open for the tool in focus (hovered, keyboard-focused or picked on the orb; the top tool by default). Saved tools keep their Saved mark. The About page replaces the "What Meno draws on" numbers with the research behind the criteria: 107 sources generated by `scripts/literature.mjs` from the EduX reading guide (71 works, by category and criterion) and the compatibility bibliography (the 25 runtime references with their fit-dimension, method and gate uses, plus 15 added sources), merged where cited twice, most-used first, filterable by Safety, Usability, Learning, Categories, Matching and Methods, searchable, each opening to its APA reference, where it was used and a link. | User: clean up the shortlist; show the literature behind the criteria on About |
| D-058 | The shortlist rows become cards: rank and name, the one-line description, then one row of four labelled stats (compatibility with its bar, competitiveness out of 100 or Unscored, teachers and educators with review counts), and Save as a quiet bookmark in the card's top-right corner that fills in the accent once saved. Hover (card or Save) only highlights and focuses the tool on the orb and in the details below; no card changes height, so nothing moves under the pointer, and leaving the list returns to the top tool. The technical line (θ, rank, evidence, unknowns, drivers) moves to the card's tooltip. Supersedes the row layout in D-057. | User: the cards were cluttered and Save jumped when pressed on the second card |
| D-059 | The live interview can run on Claude as well as OpenAI. `INTERVIEW_PROVIDER=anthropic` selects it; OpenAI stays the default. Claude uses the Messages API with `claude-opus-5-5` (override with `ANTHROPIC_INTERVIEW_MODEL`), the same `agent.md` instructions and the same strict server-side validation and repair, so scoring, gates and the recommendation stay deterministic code. The key is `ANTHROPIC_API_KEY` in the server environment only, never `NEXT_PUBLIC_`. Current Opus models reject a forced tool choice, so the provider uses automatic tool choice with a one-tool instruction. The demo is still explicit and never a failure fallback. |
| D-060 | The live interview runs longer and stops on coverage, not on a short checklist. It finishes only when the gates are covered (confirmed category, ages, subject, and devices, accounts, cost, setup, generative AI and privacy each asked or waived) and the metric is covered (at least six of the ten dimensions known, two of them positive, each with confidence of at least 0.5). After 14 answered turns the six-dimension floor is waived; the gates never are. `agent.md` is version `meno-needs-v1.0.6` and the server enforces the rule for live interviews, so an early "ready" is rejected and repaired. The scripted demo keeps its short script. |
| D-061 | Next always moves the dialogue on. In a live voice dialogue one speech recogniser runs for the whole dialogue, instead of being stopped and restarted around every answer: Chrome could fail to restart it, leaving the next question deaf and Next disabled. Words heard while Meno is thinking are ignored and dropped when the next question arrives. If nothing was heard, Next opens the text box rather than doing nothing. In the scripted demo, Next and the autopilot always send the next scripted answer, because the demo only advances on its own words and a half-typed draft used to repeat the same question. |

## Prior direction to validate

- Track 2 EdTech evaluation dashboard with a transparent evidence report covering safety, usability and accessibility, and learning impact.
- Research-backed evaluation methods, with safety gates and separate quality and evidence-confidence ratings proposed.
- The shared chat did not load directly. These proposals came from the recovered discussion summary.

## Round 1 — Resolved

| Question | Decision | Status |
| --- | --- | --- |
| R1-Q1 | Primary user and adoption decision | D-005 |
| R1-Q2 | Eligible EdTech tool categories | D-006 |
| R1-Q3 | Multiple evaluation agents and human review | D-007, D-008 |

## Round 2 — Open

| Question | Decision needed | Status |
| --- | --- | --- |
| R2-Q1 | Tool selection, uploads, and minimum classroom context | D-009, D-010, D-013. Submission fields and classroom context remain open. |
| R2-Q2 | Reviewer role, timing, and permissions | D-008, D-012, D-014. Reviewer eligibility and specific human-reviewed criteria remain open. |
| R2-Q3 | Sources and collected observations used to substantiate ratings, and handling of gaps | D-011 and D-014. Automated inputs and handling of gaps in automated evaluation remain open. |

## Round 3 — Open

| ID | Decision needed |
| --- | --- |
| R3-Q1 | D-015. Base dimensions and AI-specific extension confirmed. Detailed rules remain open. |
| R3-Q2 | D-016. Badges and report confirmed. Recommendation and display rules remain open. |
| R3-Q3 | D-017. Submission formats confirmed. Deadline, format limits, and demo examples remain open. |

## Ambiguity snapshot after Round 3

Estimated build ambiguity is 45% (18 unresolved points out of 40). This is a planning estimate. Each area has five points. Within each area, unresolved points reflect how much implementation still depends on design decisions. Completion requires fewer than two unresolved points and zero build blockers.

| Area | Open points | Main open decisions |
| --- | ---: | --- |
| User and classroom context | 1 | Required classroom context |
| Catalog, submission and moderation | 2 | Submission fields, catalog approval role and workflow |
| Rubric, scoring and badge rules | 4 | Detailed criteria, safety gates, scores, badge thresholds and missing evidence |
| Evaluation agents and evidence | 3 | Agent responsibilities, test and evidence sources, failure handling |
| Human review and permissions | 2 | Reviewer eligibility and criteria requiring review |
| Report and discovery | 2 | Badge placement, recommendation, report fields and catalog browsing |
| Technical build and demo | 3 | Architecture, demo scope, example tools and acceptance checks |
| Submission requirements | 1 | Deadline plus video, deck and presentation limits |

## Round 4 and current ambiguity

- R4-Q1 resolved badge topics in D-018. The overall recommendation and badge presentation remain open.
- R4-Q2 resolved classroom context and tailored-report demo scope in D-019.
- R4-Q3 established the target dates in D-020. Exact cutoff and format limits remain open.
- Estimated ambiguity is 37.5% (15 of 40). Compared with Round 3, classroom context drops from 1 to 0, rubric/scoring/badges from 4 to 3, and technical build/demo from 3 to 2. Submission requirements keep one point until cutoff and format limits are captured or the PRD sets explicit demo defaults within known requirements.

## Round 5 — Resolved

- R5-Q1 and R5-Q2 align with D-015, D-016, and D-018. D-021 and D-022 resolve the open decisions about whether to show an adoption recommendation and what to display per dimension.
- R5-Q3 resolved by D-023. This aligns with immediate evaluation in D-013 and the tailored demo in D-019.
- Estimated ambiguity is 32.5% (13 of 40). Relative to the previous 35% estimate, technical build and demo drops from two to one open point.

## Round 6 — Resolved

- R6-Q1. D-024 and D-027 settle safety gates, scoring and recommendation logic.
- R6-Q2. D-025, D-027 and D-028 settle the research-backed rubric and build approach. PRD.md also defines report fields, roles, catalog submission, moderation, evidence sources and exceptions, and the single-builder verification loop.
- R6-Q3. D-026 and D-029 settle the demo tool and internal defaults.
- Final estimated ambiguity is **2.5% (1 of 40)**. The remaining point is official submission cutoff and presentation limits. These affect packaging and timing without blocking the product build. All product build areas have implementation decisions in PRD.md.

## Pending conflicts and decision history

- P-001 (Round 2, Q2, rejected). The user clarified that reviewers cannot add rubric criteria. See D-012.
- P-002 (Round 2 follow-up, approved). The user explicitly approved replacing D-008. Previous wording: “The product includes a human review workflow that lets people add evaluation questions. Their roles, permissions, and point of intervention remain open.” D-008 now records input on selected existing criteria.
- D-009 and D-010 were clarified in Round 2. The catalog is one entry point. The upload path evaluates missing tools immediately while catalog inclusion is reviewed separately (D-013).

- Round 1 resolved the open note in D-002 about whether the product itself uses agents. D-007 and D-008 record the resulting product decisions.
