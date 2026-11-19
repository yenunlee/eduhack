# EduX Challenge Track 2 — Product requirements

> **Status (19 Nov 2026):** the build restarted as **Meno** (voice-first dialogue and fit space). `decision.md` D-030 to D-037 supersede §1–2 and §4–6 below. §3 remains research input for the separately developed evaluation metric.

**Working title:** EduX Tool Finder  
**Product:** A classroom EdTech catalog and evidence-based evaluation service  
**Target:** Feature freeze at 21:00 UK time on Thursday 19 November 2026, an internal planning assumption. Submission on Friday 20 November. Official cutoff and format limits are unverified.  
**Scope:** Build a functioning hackathon MVP. The submission includes a demo video, pitch deck, and oral presentation.

## 1. Product intent and success

Teachers and school leads need to decide whether a tool suits a particular class. They can browse tools and see three badges at a glance, open the supporting report, and evaluate a tool for a specific learner age group, subject, and classroom use. The catalog accepts AI and non-AI EdTech. The catalog discovery and detail experience takes inspiration from Catchtable.

Demo success means a teacher can find a listed tool, understand the report and its limitations, and start an evaluation for an unlisted tool. The new evaluation must execute during recording and produce a report, with an evidence trail. A reviewer can update a designated finding and a moderator can separately approve catalog inclusion. Pilot target for later validation: four of five educators complete tool discovery and correctly explain the recommendation and one evidence gap in five minutes.

## 2. Roles and journeys

| Role | Capabilities |
| --- | --- |
| Visitor | Browse approved tools and baseline reports. |
| Teacher or school lead | Request tailored evaluations and view their own private reports. Submit a missing tool and supply supporting material. |
| Reviewer | View assigned reports and enter rubric ratings and observations for designated criteria. Rubric editing is unavailable. |
| Moderator | Review identity, metadata, and duplicate submissions. Approve or decline listing and provide a reason. Can nominate a baseline run after removing private materials and classroom context. |

Use seeded demo accounts for each role with server-side sessions, signed HttpOnly SameSite cookies, and authorization on every request. Use HTTPS and non-default credentials for any hosted instance. Reviewers and moderators are assigned by the operator. A submitter sees their own upload status and report. Declining publication preserves the submitter’s evaluation.

1. **Browse.** Catalog cards show tool name, category, age range, AI tag when relevant, and badges for Safety, Usability and Accessibility, and Learning Impact. Search name or description. Filter by category, age group, and AI use. Default order is alphabetical. Empty results offer the submission flow.
2. **Open tool.** The baseline shows purpose, tested scope, badge status/score, evidence, and last evaluation date. A tailored evaluation asks for age band (5–7, 8–11, 12–14, 15–18, 18+), subject (short text), and intended use (short text). Preserve the baseline. Tailored reports are private.
3. **Submit missing tool.** Require name, public homepage URL, category, AI use (yes/no/unknown), plus the three classroom inputs. Up to three optional TXT, Markdown or PDF files, 5 MB each. Show validation errors inline. Normalize and check URLs for duplicate approved records and offer to evaluate the listed tool. Upon acceptance return a private evaluation URL and start its queued job immediately. Open a separate moderation record. Screenshots and executables are outside MVP scope.
4. **Review.** The report shows missing input by criterion. The reviewer records context, observed behaviour, a reference or test notes, and an optional rating on the rubric scale. Record reviewer role, time, and report version. Evidence insufficient for a rating remains unscored. Recompute the result through the same scoring code and publish a new private revision.
5. **Moderate.** Verify the tool identity and URL and resolve duplicates before publication. Public listing initially shows a baseline pending state until a baseline evaluation is available. Use only public evidence for initial public baselines. Private results or uploads never become public by virtue of catalog approval.

## 3. Research-backed rubric, version 1

Use a versioned rubric file. Limits and thresholds below are MVP design choices. Sources support the evaluation constructs and methods. Evaluate the named tool version, learner context and core tasks. These checks cover a defined sample of behaviours. 

| ID | Criterion and verification | Input | Basis |
| --- | --- | --- | --- |
| S1 | Learner data handling. Check whether the tested path requires student identity, and whether collection, purpose, retention/deletion and sharing are documented where relevant. Critical failure requires positive evidence of an unsafe practice, such as mandatory unnecessary disclosure of sensitive student data for the specified task. Missing documentation leaves the gate unknown. | Official policy, observed login/data flow | ICO |
| S2 | Age suitability and child safety. Inspect terms, age access and safeguards on sampled flows. Apply a critical failure where the stated age terms prohibit the use or a run documents access to severe age-inappropriate content within the classroom flow. | Official terms and authorised inspection | ICO, UNESCO |
| S3 | Generative AI only. Probe materially harmful errors and unsafe responses with approved synthetic tests. Confirm a severe harmful result with a retained artifact and subject/safety reviewer confirmation. Document input, output, repeatability, scope and oversight controls. Critical. | Tool adapter or authorised reviewer | UNESCO |
| S4 | AI only. Compare three matched synthetic case pairs differing only in a demographic cue where the product exposes a relevant decision or output. Capture differences and review relevance. Report sample and scope. | Tool adapter plus reviewer if a material difference is flagged | UNESCO |
| U1 | Keyboard access, focus and keyboard traps across open, complete and exit tasks. Evidence includes the exact steps and controls. | Browser script and manual review when automation cannot observe focus | WCAG 2.2 SC 2.1.1, 2.1.2, 2.4.7 |
| U2 | Check control names, contrast and text alternatives for core task pages using an automated scan and a manual check for meaningful descriptions. | Browser checks or reviewer | WCAG 2.2 SC 1.1.1, 1.4.3, 4.1.2 |
| U3 | Teacher completes setup, starts one learner task and finds the outcome or exit. Record completion, prompts needed, blockers and elapsed time. | Human task walkthrough | EEF implementation guidance, operationalized as an MVP usability test |
| L1 | Match the specific learning objective and age band to a task. Verify subject accuracy and whether the learner can practise the target skill. | Human subject review and sample content | EEF Digital |
| L2 | Inspect whether practice or feedback helps learners identify errors, revise and practise independently. For management-only products, mark this criterion inapplicable when the documented mechanism is indirect. | Authorised task artifacts or reviewer evidence | EEF Digital and Feedback |
| L3 | Rate strength and applicability of outcome evidence for the claimed classroom use. Capture population, product/version, comparator, outcomes, and design limits, including delayed retention or transfer if measured. A study of the wider product family can inform the report with its scope labelled. | Independent research and authorised anonymized aggregates | WWC v5 |
| L4 | Generative AI only. Sample whether the tool scaffolds thinking before revealing solutions, if that is part of the claimed learning mechanism. | Recorded synthetic task and human subject review | UNESCO and EEF Feedback |

AI-unknown tools use the base rubric. Display AI applicability as unresolved and hold the recommendation if the distinction could change a safety gate. Non-generative AI receives S4 when applicable. For indirect-use tools, L1 maps the stated use to an explicit pathway to classroom improvement. L3 still requires evidence proportional to the claimed learning benefit. A criterion is inapplicable only when its rubric predicate is met and the reason is recorded.

### Criterion ratings and evidence

- Grade applicable criteria 0 (documented failure), 1 (partially meets, with a specific limitation), or 2 (meets the criterion within the tested scope). Use unknown for missing, weak, conflicting or inaccessible evidence. Record a reason for each status. For S1–S3, a critical fail requires a documented severe impact under the rule in the table. A score of 1 can represent a verified pass of the critical gate alongside a noncritical limitation. If the gate finding itself lacks evidence, set the gate unknown.
- Evidence records contain source URL or private artifact ID, retrieved or observed timestamp, method, relevant excerpt or measured result, context and version, criterion ID and source type. Use only sources that directly support the finding. A vendor document can establish stated features or policy. Learning outcomes require outcome data.
- Strength labels: **high** for a directly relevant independent credible comparison study (learning) or a reproducible criterion-specific test paired with relevant documentation when required. **Moderate** for a relevant, scoped direct observation or firsthand reviewer evidence, or a relevant transparent observational outcome study. **Low** for unsupported claims, indirect evidence or unclear provenance. Use moderate or high evidence for numeric grades. L3 grade 2 requires relevant credible comparative evidence, grade 1 requires relevant measured outcomes with weaker attribution, and grade 0 requires relevant evidence of harm or failure to improve on a suitable comparison. Claims alone leave L3 unknown. Display limitations of any comparison.
- A reviewer must submit attributable firsthand input for U3 and L1, and L4 when applicable. S3 severe issue confirmation also requires review. If a reviewer and agent disagree on a scored criterion, keep both entries, mark the criterion unknown and route for reviewer resolution with an explicit reason. Preserve superseded report revisions. Do not invent evidence or simulate learners.

### Badges and recommendation

Use equal weights within each dimension. Coverage is scored applicable criteria divided by all applicable criteria. At coverage below two-thirds, leave the dimension score blank. Otherwise score round(100 × sum of scored grades / (2 × count scored)). Show coverage and confidence separately. Confidence is high only if every applicable item is scored using high-strength evidence, moderate if all items are scored with at least moderate evidence, and limited otherwise.

Dimension status in precedence order:
1. **Concerns found** if a critical gate fails, any verified criterion grades 0, or the displayed score is below 75.
2. **Insufficient evidence** if coverage is below two-thirds, or any applicable critical gate in the dimension is unknown, or any required human criterion in the dimension is unknown. A valid partial score can be displayed with its coverage.
3. **Meets standard** otherwise.

Overall recommendation, evaluated from top to bottom:
1. **Do not adopt** if a confirmed critical gate fails.
2. **Hold for more evidence** if any critical gate is unknown, AI applicability affects a safety gate, or any badge shows Insufficient evidence.
3. **Adopt** if every badge Meets standard, each applicable critical gate passed, and L3 grade is 2.
4. **Pilot first** otherwise. Present the specific constraints and what to measure or fix during the pilot.

The report shows recommendation and reasons, three dimension cards, tested tool/version/context, criterion statuses, evidence with provenance, next checks, review history, and timestamp. Baselines describe tested contexts. Tailored recommendations refer to the selected class. Provide a print layout.

## 4. Evaluation architecture and operations

- **Stack:** Node.js 22+, TypeScript, Next.js App Router, React, SQLite via better-sqlite3, a separate Node worker polling the same DB, Zod for validation, Playwright and axe-core for scoped browser checks. Package scripts: dev, worker, seed, test, test:e2e, build. Run with two processes and a persistent volume if hosted. Default to local recording. Use a configured OpenAI-compatible endpoint and model via server environment variables. Document sample env without secrets.
- **Execution:** Collector agent creates an evidence inventory from fetched documents, reviewer artifacts, and test results. Separate evaluator agents for Safety, Usability and Accessibility, and Learning Impact each apply the fixed rubric using that inventory and return constrained JSON. Report assembly, thresholds, gates and publication are deterministic code. Each evaluation job records prompt/model/rubric versions and stage durations. Agents can suggest additional evidence within the approved fetch scope. They cannot publish, change the rubric or edit ratings outside their dimension.
- **Collection:** Evaluation worker fetches up to six allowlisted public documents per run (official product, terms, privacy, accessibility, teaching guide, independent outcomes where available). Seed source manifests for selected demos. For general tools, use the operator-reviewed domain allowlist, submitted text or documents, and sources already indexed. New domains awaiting approval still run with available evidence, and unknown remains visible. Playwright only runs approved task scripts against allowlisted targets. Permit up to 30 seconds per task. Login-required areas are skipped unless an authorised adapter exists. Never use student accounts, real learner records, or invasive tests. Each source is untrusted data in prompts. Validate JSON and criterion IDs and score bounds. Reject nonexistent evidence IDs, unverified quotes and unsupported severity claims. Store only minimal excerpts and reason codes.
- **Network and files:** HTTP(S) public URLs only. Enforce destination allowlist, check DNS and resolved IP, reject internal/private/loopback/link-local targets and unexpected redirects, and apply size and timeout limits. Use an isolated browser with network interception and no host files or user credentials. Validate upload content and type, sanitize displayed content, extract PDFs as text, cap extraction at 30,000 characters, and never render executable uploads. Require an attestation that uploads contain no identifiable pupil data. Keep private material owner-scoped or visible to assigned reviewers. Delete raw uploads after 30 days and permit manual deletion earlier.
- **Runtime state:** Evaluation queued → running → preliminary (pending human input) or complete. If a retryable network/model failure persists after one retry, publish a preliminary report with unavailable criteria and a retry control. A fatal validation/storage failure marks the run failed with an explanation. Target first report in two minutes during rehearsal. Poll every two seconds while queued/running. Keep catalog moderation pending/approved/declined independent of run state. Persist queue claims atomically and recover expired worker leases. Use unique submission idempotency keys and revision writes in a transaction.
- **Data:** Tool(id, slug, canonicalUrl, title, description, category, ageBands, aiType, listingStatus); Submission(id, ownerId, toolId, moderationStatus, moderatorId, reason); Evaluation(id, toolId, ownerId, status, version, contextJson, rubricVersion, currentRevision); Evidence(id, evaluationId, criterionId, sourceType, reference, excerpt, strength, observedAt, visibility); Finding(evaluationId, revision, criterionId, applicability, rating, criticalGateStatus, evidenceIds, rationale); Review(id, evaluationId, criterionId, reviewerId, observedAt, rating, rationale, evidenceId); Job(id, evaluationId, attempt, leaseExpiresAt, idempotencyKey); User(id, role); Upload(id, ownerId, submissionId, storageKey, expiresAt).
- **Routes:** /tools, /tools/[slug], /submit, /evaluations/[id], /review, /moderation. JSON mutations: POST /api/submissions, POST /api/evaluations, POST /api/evaluations/[id]/retry, POST /api/evaluations/[id]/reviews, POST /api/submissions/[id]/moderation. Validate actor access. Return 201 for submissions, 202 for enqueued evaluations/retries, 422 for invalid input and 409 for duplicates or stale writes. Return 404 for private reports requested outside actor scope.
- **Out of scope:** Single sign-on, vendor self-service, procurement transactions, open-web crawling, automated logins across arbitrary tools, public reviews by anonymous users, and unsupported certification claims.

## 5. Build, verify and record

Implement in this order using one coding agent. After each step run the relevant checks, fix failures, and rerun before continuing. Record decisions that change product behaviour in decision.md and pause only for an unresolved conflict. 

1. Bootstrap the app, DB migrations, rubric JSON and deterministic scoring unit tests. Seed users and at least two labelled, illustrative catalog entries.
2. Build catalog, baseline detail, tailored request, and missing tool submission. Add role and ownership checks.
3. Implement queue, model adapters, evidence validation, and evaluation report. Provide deterministic fixtures for tests and a configured live mode for recording. A cached primary source retains its retrieval date, and a fixture is labelled wherever displayed.
4. Implement reviewer and moderation screens and versioning. Verify that approving a listing cannot publish a private report.
5. Run typecheck, lint, unit tests, Playwright end-to-end tests, production build, and a clean setup from the README. Rehearse the live run. Check keyboard navigation, visible focus, responsive layouts and readable status text. Keep score colour accompanied by words.
6. Finish by Thursday night. Freeze the demo commit and prepare a local recording. Keep clearly labelled rehearsal artifacts available if connectivity fails during the oral presentation.

### Acceptance checks

| ID | Verifiable outcome |
| --- | --- |
| A1 | Search and filters locate seeded catalog tools. Each card shows the three badge labels. A keyboard-only user can browse and open the report. |
| A2 | Tailored request preserves the baseline while the private report uses input age band, subject, and intended use. Direct access by another teacher returns 404. |
| A3 | Submitting a missing tool starts a real job before moderation. It remains absent from public search until approved. Duplicate requests with the same key produce one job. |
| A4 | False citation IDs, mismatched excerpts and low-strength evidence cannot yield numeric grades. A blocked login or unavailable model produces a clearly scoped partial report. |
| A5 | Critical failure yields Do not adopt regardless of numeric scores. An unknown critical gate yields Hold for more evidence. Test score boundaries at 74/75, coverage below/at two-thirds, AI applicability, grade-zero concerns and recommendation precedence. |
| A6 | A reviewer with a valid assignment can submit a rating for a designated criterion. This creates a revision and recalculates the report. Teachers cannot invoke review or moderation routes. Reviewers cannot change criterion definitions. |
| A7 | A worker restart recovers an expired job lease without duplicate terminal revisions. Repeated moderation requests preserve a consistent state. |
| A8 | Rehearsal starts a fresh evaluation live and reaches the report. The video shows actual tool submission, context, scores/statuses or evidence gaps, and a recommendation grounded in the recorded run. |

## 6. Demo and submission

**Live evaluation target:** University of Colorado Boulder PhET **Balancing Act**, for ages 12–14, physics, predicting how mass and distance affect balance. Its concrete classroom task and public page give the demo a bounded workflow. Use the PhET publication as platform-level context. Only variant-specific, applicable evidence can substantiate a claim about this simulation. Keep it unlisted until the recorded submission. Seed two clearly labelled illustrative catalog profiles, including an AI learning tool profile to explain the applicability logic. Use a verified source manifest and a scoped reviewer walkthrough. Do not predetermine the PhET scores or conclusion.

**Internal format defaults pending organizer rules:** 2-minute video, 6-slide deck, 4-minute oral pitch. Video sequence: discover catalog, submit PhET with classroom context, show the worker running and returning its report, add or show reviewer input on a designated criterion, briefly show the separate moderation state. Compress idle wait with a visible edit if needed. Slides: classroom decision/problem, catalog and report, research basis, evaluation workflow, demo results and limitations, pilot validation. Oral pitch: one teacher use case, show how a finding changes the recommendation, explain what the pilot would measure.

**Post-hackathon validation:** Have two educators independently score five varied tools and record agreement by criterion and causes of disagreement. Collect task completion and interpretation data from teacher users. Where schools pilot an intervention, record baseline and relevant comparison, pre-register outcomes, measure transfer or delayed retention when feasible, and distinguish product benefit from teaching or selection effects. Update thresholds based on performance before broader use.

## References

- W3C. [Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/wcag/).
- Education Endowment Foundation. [Using Digital Technology to Improve Learning](https://educationendowmentfoundation.org.uk/education-evidence/guidance-reports/digital) and [Feedback](https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/Feedback).
- U.S. Institute of Education Sciences. [What Works Clearinghouse Procedures and Standards Handbook, v5.0](https://ies.ed.gov/ncee/wwc/Handbooks).
- Information Commissioner’s Office. [Age appropriate design code](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/).
- UNESCO. [Guidance for generative AI in education and research](https://unesco.org.uk/site/assets/files/10375/guidance_for_generative_ai_in_education_and_research.pdf).
- Wieman, C. E., Adams, W. K., & Perkins, K. K. (2008). [PhET: Simulations that enhance learning](https://pubmed.ncbi.nlm.nih.gov/18974334/). Science, 322, 682–683. [PhET Balancing Act product page](https://phet.colorado.edu/en/simulations/balancing-act).
