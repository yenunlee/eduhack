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
