# User-needs and circumstances compatibility: independent research framework

Research date: 19 November 2026. Proposal: `needs-compatibility-v2`. Status: **research-informed engineering proposal, not a validated recommender, psychometric instrument or efficacy estimate**. Implementation audit below describes the code inspected at the start of this research task; owners may subsequently implement the recommendations.

## Scope and provenance

This framework independently grounds the description of a user's intended activity, learning objective, teaching workflow and practical circumstances. It does **not** derive compatibility dimensions, category weights or product embeddings from `EduX-Classroom-Voice-Review-Specification.md`. That source remains exclusively in the separate product-competitiveness workstream. Neither its source copy nor existing bibliography was edited.

The audit read `dimensions.ts`, `references.ts`, `match.ts`, `interpret.ts`'s `Profile`, search input validation, interview conversion/schema, the actual `agent.md`, search/interview documentation and available coordination briefs/reports. The existing 25 references were preserved in the [companion bibliography](compatibility-bibliography.md), with verified additions and explicit verification limits. No earlier independent compatibility research report was recovered from the available task artifacts, and no conversation-history search connector was available. This is a bounded provenance finding, not a claim that no earlier conversation exists.

Three bounded source checks examined original learning studies, participation/access sources and the legacy bibliography. Sources were opened on publishers', authors', institutions' or standards bodies' sites. Some full texts were available; others support only statements in their verified abstracts. No search-snippet-only empirical claim is used as the foundation here. Secondary reviews are retained and identified as such. This was a focused critical review, not an exhaustive systematic review or preregistered meta-analysis.

**Learning-science evidence can justify asking about a need. It does not establish that any catalogued product supplies that capability, improves learning, deserves a particular coordinate, or should receive a particular rank.** All current catalogue embeddings remain illustrative pending scoped product observations. A capability observation, an interview confidence judgment and a product quality assessment are different records.

## What the evidence supports

The strongest defensible unit is **a task in a context**, not a permanent kind of learner. Retrieval and spacing studies concern activities and retention horizons; expertise research concerns prior knowledge and instructional presentation; discussion research concerns substantive reasoning; accessibility standards concern concrete interaction requirements. These distinctions support interpretable interview fields, not a claim that ten independent latent traits exist.

For example, retrieval can aid delayed retention in studied tasks, and useful spacing depends on the intended retention interval. This supports asking what must be remembered and for how long, rather than assigning all practice tools an efficacy grade. [Roediger & Karpicke (2006)](https://doi.org/10.1111/j.1467-9280.2006.01693.x), [Cepeda et al. (2008)](https://doi.org/10.1111/j.1467-9280.2008.02209.x).

Informative feedback is distinct from speed: delayed feedback outperformed immediate feedback in one studied multiple-choice retention task. Similarly, control-of-variables instruction and expertise-dependent presentation show why inquiry and guidance can coexist and why the appropriate guidance can change with prior knowledge. These findings warrant separate needs, not a universal instructional recipe. [Butler et al. (2007)](https://doi.org/10.1037/1076-898X.13.4.273), [Klahr & Nigam (2004)](https://doi.org/10.1111/j.0956-7976.2004.00737.x), [Kalyuga et al. (1998)](https://doi.org/10.1518/001872098779480587).

Teacher visibility is meaningful when it supports a subsequent teaching decision. In an original curriculum-based measurement study, the achievement advantage occurred with instructional consultation, not simply measurement alone. This does not prove dashboards effective. [Fuchs et al. (1991)](https://doi.org/10.3102/00028312028003617).

Official guidance independently supports establishing the purpose, implementation resources and essential versus optional requirements before selecting technology. DfE explicitly distinguishes essentials from desirable features; EEF's implementation guidance covers equipment, time, staff preparation and ongoing costs. Neither gives numeric weights for this matcher. [DfE, Writing a specification](https://www.gov.uk/guidance/buying-procedures-and-procurement-law-for-schools/writing-a-specification), [EEF (2019), p. 10](https://d2tic4wvo1iusb.cloudfront.net/production/eef-guidance-reports/digital/EEF_Digital_Technology_Guidance_Report.pdf).

## Data layers: keep six things separate

| Layer | Representation | Meaning |
|---|---|---|
| Objective/category | Intended user/actor, activity, subject/topic, output, success criterion, category evidence | What the user is trying to accomplish; a learning category is not evidence for adjacent needs |
| Need intensity | `u[i]` in `[0,1]`, or null; exact supporting quote | Priority of the activity/support in this task, not measured ability or product quality |
| Evidence state | Known/unknown/contradicted, provenance, confidence, timestamp | How defensible the extraction/observation is; confidence is not intensity |
| Circumstances/requirements | Typed values, units, scope, hard/soft designation, evidence | What must be feasible, permitted or convenient in the actual setting |
| Product capability | `p[i]` in `[0,1]` or null, task checklist, version/platform/tier, source and observation date | Functional support for the requested workflow; not learning impact, safety certification or usability quality |
| Product competitiveness | Independently observed category-specific review | Quality/effectiveness evidence assessed after compatibility shortlisting; never inferred from needs or capability coordinates |

Do not put age, class size, pounds, privacy, diagnosis or device count into the same Euclidean vector as instructional activities. These have different semantics and units. Record the actual age range, topic/curriculum, class/concurrency count, device-to-learner ratio, platform/browser, connectivity, lesson/preparation time and budget units. Apply requirements to the relevant workflow, including teacher-only versus pupil use.

## Retained dimensions and operational anchors

Keep the current order and IDs for compatibility:

`practice, feedback, inquiry, adaptivity, collaboration, play, insight, access, scaffold, creation`.

These are **ten editable task descriptors**, not established independent factors. Some overlap; for example, feedback can inform adaptation and collaboration can support inquiry. Do not infer one from another or count the same broad utterance repeatedly without explicit support.

### User intensity scale: one explicit rubric across all ten dimensions

| Value | Proposed coding anchor |
|---|---|
| null | Not discussed, ambiguous or unresolved contradiction. Never silently replace with .5 or an observed zero. |
| 0 | User explicitly says this activity/support is unnecessary for this task. This is not a prohibition on products that also offer it. |
| .25 | Optional extra; user would readily accept its absence. |
| .50 | Useful supporting part of the requested task. |
| .75 | Strong priority; a substantial part of the intended workflow. |
| 1 | Central/essential to the stated task. Record any non-negotiable functional requirement separately so a similarity score cannot compensate for its absence. |

These anchors and equal intervals are design conventions, not estimates from the papers. Begin with these five values to avoid spurious decimal precision; allow reviewed finer values only with a documented reason. A phrase can identify an axis without fixing its intensity. Ask a short priority clarification when that distinction could change the decision; otherwise label the assignment tentative. “Essential” is a task statement, not a demand that every product coordinate equal 1.

### Dimension definitions, evidence examples and product observations

All quoted interview sentences below are synthetic examples. A source supports the construct, not the example's assigned number.

| ID / retained label | Measure and exclusions | Example of user evidence; anchor | What a capability checklist must actually observe | Main independent support |
|---|---|---|---|---|
| `practice` / Retrieval and revisiting | Priority of effortful recall and/or revisiting material for an explicit retention goal. Record recall, scheduling and practice type separately; general repetition is not necessarily retrieval. | “Repeated recall of these words so they last until next term is the main purpose.” → 1, with retention horizon recorded. “An optional weekly recall round would be nice.” → .25. | Can the intended content be recalled before seeing answers, revisited on the required schedule, and used in the needed lesson/homework arrangement? A scheduling feature is not proof of retention. | [Roediger & Karpicke 2006](https://doi.org/10.1111/j.1467-9280.2006.01693.x); [Cepeda et al. 2008](https://doi.org/10.1111/j.1467-9280.2008.02209.x) |
| `feedback` / Informative feedback | Priority of information enabling learners to correct, explain or revise work. Record who provides it and when. Do not define it as “fastest correction.” | “Feedback to revise their explanations is a strong priority.” → .75. | Does the workflow provide the requested response information, explanation/revision opportunity and timing? Correctness and usefulness require a separate quality review. | [Butler et al. 2007](https://doi.org/10.1037/1076-898X.13.4.273) |
| `inquiry` / Prediction and investigation | Priority of predicting, varying conditions, collecting/comparing evidence and explaining. Neither generic interactivity nor unassisted discovery is sufficient. | “The whole lesson is predicting and testing what changes the balance.” → 1. | Can learners make the requested prediction, control the relevant variables, inspect consequences and record/compare explanations? Presence of a simulation alone is insufficient. | [Klahr & Nigam 2004](https://doi.org/10.1111/j.0956-7976.2004.00737.x) |
| `adaptivity` / Adjustment of level, pace or support | Priority of varying tasks, pace or assistance in response to stated readiness/performance. Record which adjustment is required, and teacher-controlled versus automatic. Do not infer all adjustments from one. | “A useful feature would be separate task levels for these two groups.” → .50. | Can the teacher/learner/system make the specified adjustment; using what inputs, with what override? “AI” or “personalized” marketing is not an observation. | [Kalyuga et al. 1998](https://doi.org/10.1518/001872098779480587); supports expertise-sensitive support, not generic adaptive-pacing efficacy |
| `collaboration` / Peer reasoning | Priority of discussion, joint explanation, critique or co-construction. Shared hardware alone does not establish it. | “Discussing and defending explanations in pairs is a major part.” → .75. | Does the intended activity permit the required participation, shared artifact and turn-taking? Face-to-face discussion may need no built-in chat. | [Smith et al. 2009](https://doi.org/10.1126/science.1165919) |
| `play` / Requested play or game format | Priority of specified playful/game mechanics. Reject generic “motivation,” “bored” or “engaging” as sufficient evidence. | “A team challenge would be a nice optional extra.” → .25. “No games are needed.” → 0. | Are the particular mechanics available/optional—for example cooperative challenge, narrative or scoring—and can unwanted competitive features be disabled? | [Sailer et al. 2017](https://doi.org/10.1016/j.chb.2016.12.033); motivation-related effects differ by element bundle; not attainment evidence |
| `insight` / Evidence for teacher decisions | Priority of teacher-visible evidence of understanding/progress that informs an identified next action. Student understanding alone does not imply this need. | “I must see who needs another explanation before tomorrow.” → 1, decision and timing recorded. | Can the teacher obtain the specified evidence at the needed granularity/time and use/export it in the stated workflow? Dashboard existence does not prove actionability. | [Fuchs et al. 1991](https://doi.org/10.3102/00028312028003617) |
| `access` / Participation supports | Priority of specified alternative interaction, perception, expression or language routes. Do not infer a route from identity/diagnosis; universal baseline obligations do not disappear when this coordinate is zero. | “Read-aloud is a useful supporting part of the task.” → .50. “Keyboard-only completion is essential.” → 1 **and a hard functional requirement**. | Observe the actual route with the specified device/assistive technology/task. Captions, keyboard and screen-reader support are separate properties, never interchangeable points toward a generic passing grade. | [CAST 2024](https://udlguidelines.cast.org/); [W3C WCAG 2.2, 2024 edition](https://www.w3.org/TR/2024/REC-WCAG22-20241212/) |
| `scaffold` / Guidance and structure | Priority of prompts, examples, steps, task decomposition and fading/optional support for the present task. Not a stable low-ability label, and not synonymous with teacher control. | “Hints when stuck would be useful, but the pupils should choose when to open them.” → .50. | Are the specified examples/prompts/steps available at the needed point, and can support be selected, reduced or removed? Guidance quantity is not effectiveness. | [Sweller 1988](https://doi.org/10.1207/s15516709cog1202_4); [Kalyuga et al. 1998](https://doi.org/10.1518/001872098779480587) |
| `creation` / Learner-authored artifacts | Priority of producing/designing/revising an artifact: explanation, program, model, media or project. Do not classify pupils as “learn-by-making” types. Manipulating a supplied model is not automatically creation. | “Producing and sharing their own model is the main task.” → 1. | Can learners author the specified artifact, revise it and share/export it as required? Output polish or learning benefit belongs to quality evaluation. | [Papert & Harel 1991](https://web.eecs.umich.edu/~mjguz/csl/home.cc.gatech.edu/allison/uploads/4/papert91.html), primary theory; [CAST 2024](https://udlguidelines.cast.org/), official design guidance |

All ten IDs are retained **conditionally on these narrower meanings**. Reject these former interpretations: `play` as a general motivation score; `access` from a diagnosis alone; `creation` as a learner type; `feedback` as automatic benefit from speed; `inquiry` as any click interaction; and `adaptivity` as universal benefit from algorithmic personalization. Retain the associated historical references even where their old use is rejected.

### Product coordinate anchors: capability coverage, never a grade

For a specified task, define a short list of observable functional subrequirements for each active dimension **before inspecting candidate products**. Use the same checklist and scope for all candidates. Then `p[i] = supported checks / applicable checks`, only when every check in that dimension has a resolved observation. Equal check weights are a disclosed coding convention, not a scientific finding. If a dimension has four applicable checks, 0, .25, .5, .75 and 1 mean respectively none, one, two, three or all are supported. With another checklist size use the actual fraction; do not fabricate four checks to force quarters.

“Supported” means the specified function can be completed in the observed mode, device and plan, possibly through an expressly acceptable workflow. It does not mean fast, pleasant, correct in all cases, accessible in every setting or educationally effective. Record `present`, `absent`, `unknown` and `not-applicable` separately, with source/date/version and scope. Vendor documentation can establish a claim; a scoped task test can establish an observation. They are not equivalent evidence. If any relevant check is unknown, report partial coverage and a lower/upper bound for that coordinate, or leave the coordinate null; do not silently make it zero or average only easy known checks. N/A needs a task-based reason agreed before comparison.

Indispensable subrequirements are also gates. An average of keyboard, captions, contrast and screen-reader features cannot compensate for failure of the one route a pupil needs. A global catalog vector can be a provisional index, but a task-specific capability view is preferable. Existing hand-assigned vectors have neither these checklists nor verified observations; **do not relabel them as measured under this rubric**.

## Evidence, confidence, unknowns and corrections

Preserve exact transcript spans and an extraction status. The existing prompt's approximate confidence anchors—about .9 for a clear explicit statement, about .6 for a reasoned contextual inference, below .5 for ambiguity—can remain **uncalibrated annotation conventions**. They are not probabilities of truth or validated reliability coefficients. Never use the model's confidence as a product efficacy weight.

Recommended ranking input uses confirmed, explicitly supported needs. Retain tentative inferences for the interviewer to confirm when consequential. A launch policy may accept existing evidence-supported values above a documented threshold for compatibility, but the threshold is an engineering decision and must be sensitivity-tested. The default proposal below uses confidence for evidence review/status, **not continuous multiplication of vector values**. Multiplying both intensity and confidence collapses “important but uncertain” into “unimportant but certain,” and model confidence is not calibrated.

Distinguish:

- Unknown: no claim; `value=null`, confidence 0 under the present contract, no fabricated quote.
- Known zero: explicit absence of need, with positive confidence and the negative quote; no penalty for an otherwise useful optional capability.
- Prohibition: “students must not encounter a leaderboard” becomes a scoped requirement. Optional disabled leaderboards may satisfy it; `play=0` alone cannot express it.
- Contradiction: retain both source statements in an audit record, mark the affected value unresolved, and ask one clarification if material. Under the current schema, use null plus an explanation in `missing`; it has no dedicated contradiction state.
- Correction: a clear later correction supersedes the affected earlier statement; do not average contradictory ages or preferences. Keep unaffected evidence.

Do not infer `collaboration` from shared laptops, `insight` from students understanding, `play` from interactivity, or `creation` from moving a slider. Do not collect identifying pupil details to establish functional access requirements.

## Circumstances: requirements and preferences

The purpose and circumstances determine which questions are worth asking. Do not run an exhaustive compliance questionnaire for every low-risk task. Clarify unknown facts that could change category, feasibility or a non-negotiable condition. [DfE's specification guidance](https://www.gov.uk/guidance/buying-procedures-and-procurement-law-for-schools/writing-a-specification) supports the essential/desirable distinction; [DfE's ICT guidance](https://www.gov.uk/guidance/buying-for-schools-things-to-consider-before-you-start/ict-and-computer-hardware) supports infrastructure compatibility. The table is our proposed implementation of those distinctions.

| Circumstance | Hard when stated/established as non-negotiable | Soft preference or additional observation |
|---|---|---|
| Objective, actor, category | Cannot perform requested activity; teacher preparation is not student tutoring; unsupported inventory returns unsupported | Alternative formats can be offered for user choice, without silently replacing the objective |
| Age and subject/topic | Applicable product terms/policy or required curriculum/task coverage fails; use full learner range | “Designed for” age bands are not automatically legal limits; broader subject tags do not establish exact topic coverage |
| Class size and devices | Session/seat/concurrency cap below required number; required platform, shared-device mode or offline route absent | Better teacher overview, convenience of device allocation; record class size and number of simultaneous users separately |
| Access | Necessary interaction route or assistive-technology/task combination fails | Optional presentation/support preference; baseline school obligations remain outside a discretionary score |
| Budget | Explicit maximum total cost for the relevant period, people and plan exceeded | “Prefer low cost” is not “paid tools forbidden”; record ongoing/setup cost and free-tier task limits |
| Setup and teacher workflow | Cannot meet explicit time deadline, provisioning, integration, export or teacher-only use requirement | Preferred preparation/marking time, familiarity and training effort; express concrete bounds where available |
| Accounts/privacy | Required data flow or policy approval fails; no-pupil-account requirement fails in the selected route | Fewer logins is a convenience preference unless user says otherwise; no accounts does not establish privacy suitability |
| AI | Prohibited form/use of AI is unavoidable in the intended route; policy/age/oversight requirements fail | Permission to use AI is not a compatibility bonus; optional AI disabled may satisfy a prohibition depending on its scope |

The ICO's children's code supports scoped consideration of age, data minimisation and privacy defaults. Its applicability depends on the service and legal context; this framework does not certify legal compliance. UNESCO's GenAI guidance supports human agency, privacy and age/context checks, not a blanket numeric AI penalty. [ICO code](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/), [Miao & Holmes/UNESCO (2023)](https://unesdoc.unesco.org/ark:/48223/pf0000386693).

For each **hard** requirement use `pass`, `fail`, or `unresolved` on scoped evidence. Fail excludes. Unresolved means **pending verification**, not a confirmed eligible recommendation; a separate provisional list can show the reason. Illustrative product facts are not verified passes. Requirements can be waived only where the user/school has authority and explicitly revises them. Soft unknowns can remain visible without a pass/fail claim. Avoid hidden score multipliers for budget, safety, confidence or convenience.

The present flags `fewLogins`, `quickSetup` and `lowCost` do not encode hardness or thresholds. Maintain them for legacy callers, but stop silently interpreting every preference as a prohibition in the new contract. `avoidAI` needs scope: generative outputs, automated decisions, pupil interaction, teacher preparation, or any AI use. Do not simultaneously emit `avoidAI` and `welcomeAI`.

## Category first, then masked weighted normalized dot product

### Order of operations

1. Establish the requested task, actor and supported category from user evidence. If ambiguous, ask; if unsupported, say so. Do not use the best two products' cosine scores to decide the user's intention.
2. Restrict to the selected category and task scope; check hard requirements. Separate failed, pending and verified/explicitly illustrative candidates.
3. Form the active user-need mask, inspect capability evidence coverage, and compute compatibility only on comparable observations.
4. Select configurable `topK` by compatibility, using deterministic ties. Show ties as ties rather than implying meaningful distinctions from product-id order.
5. Reorder only that shortlist by independent, category-specific competitiveness. Do not multiply, average or blend competitiveness into compatibility. Preserve both ranks and the original shortlist membership.

No paper establishes the category taxonomy, `topK`, category weights, unknown-data policy or shortlist/quality sequence as optimal. They are transparent workflow choices. Multi-purpose products may eventually need several task/category capability views; do not score a teacher-planning mode using the student-tutoring task view.

### Formula and mask

Let `u[i]` be a confirmed need intensity and `p[j,i]` a candidate's observed capability under the task rubric. Define a **user-specific but candidate-independent** active mask:

```text
m[i] = 1 when need i is known, accepted for use, positive and relevant to this task;
       0 otherwise (including unknown and explicit no-need zero).
w[i] > 0 for active dimensions; default w[i] = 1.

x[i]   = sqrt(m[i] * w[i]) * u[i]
y[j,i] = sqrt(m[i] * w[i]) * p[j,i]

C[j] = dot(x, y[j]) / (norm2(x) * norm2(y[j]))
     = sum(m[i]*w[i]*u[i]*p[j,i])
       / sqrt(sum(m[i]*w[i]*u[i]^2) * sum(m[i]*w[i]*p[j,i]^2))
```

Use the **same mask and weights in both norms and the numerator**. Applying the full weight to both transformed vectors accidentally squares it; the square-root transform avoids that error. Equal default weights are an explicit neutral engineering starting point, not scientific equality of axes. Need intensity already expresses priority: additional priority weights can double-count it. Do not invent category-specific weights from the papers or from the competitiveness rubric. Any later weights require provenance, versioning and sensitivity evaluation; never learn them from illustrative catalog grades.

Confidence and product evidence coverage are separately displayed. The default formula does not multiply them into `u`, `p` or `C`. Product quality never appears in this formula. With finite nonnegative inputs and nonzero masked norms, `C` is in `[0,1]`. It is an angular alignment index, **not a probability, percentage of requirements met, expected learning gain, or cross-user comparable suitability scale**.

### Missing capability observations

Define `k[j,i]=1` only for a resolved capability observation on active dimension `i`. Report priority-weighted observation coverage:

```text
coverage[j] = sum(m[i]*w[i]*u[i]*k[j,i]) / sum(m[i]*w[i]*u[i])
```

This is a disclosure measure, not a hidden multiplier or a calibrated certainty score. A verified numeric zero counts as observed coverage. A marketing claim/illustrative coordinate has a different evidence status from a verified observation.

For a conservative v2 decision score, require all active dimensions observed, with hard requirements resolved; otherwise return `compatibility=null`, `status=insufficient-observation`, and list what is missing. This full-coverage policy is a proposed safeguard, not a finding from a paper. A conditional score using `m*k` may be shown in an explicitly provisional diagnostic view alongside its mask/coverage, but **do not mix such different-dimensional scores into one ranked shortlist**. A product with one observed favorable axis can otherwise appear perfect while missing the difficult axes. Do not remove a dimension from every candidate merely because one poorly documented candidate lacks it.

The current illustrative catalog can still power a labelled demonstration. Report its status as illustrative; do not pretend that reading this framework verifies its coordinates. If owners retain a more permissive pilot policy, they must identify the deviation and uncertainty in the result.

### Why cosine, and its mathematical limits

Normalized dot product is deterministic, inexpensive, explainable by coordinate contributions, and compatible with the requested current design. Unit normalization removes vector length; it has a historical foundation in information retrieval, **not validation for educational suitability**. [Salton, Wong & Yang (1975)](https://doi.org/10.1145/361219.361220).

- **Unnormalized dot:** `sum(w*u*p)` grows with user scale and capability extent. Across fixed user dimensions it rewards additional relevant capability, but raw values depend on scale and number of axes. It is not bounded to 1 and must not be called cosine.
- **Broader-capability denominator bias:** full-vector cosine for `u=(1,0)` gives `(1,0)` a score of 1 and `(1,1)` .7071. The second product has identical requested capability; its unrelated feature is penalised. Masking irrelevant/unknown/no-need coordinates in **both** norms fixes this case. Known zero must not be treated as an aversion.
- **Scale loss:** on the active dimensions, `p=.1*u` and `p=u` both have cosine 1. Low overall capability is not detected. With one active dimension, every positive product value ties at 1. Display evidence and explicit task sufficiency gates; do not create an arbitrary “good enough” threshold from these papers.
- **Non-monotonic satisfaction:** even within the active mask, increasing an already strong product coordinate can reduce cosine by changing proportions. Thus cosine measures shape agreement, not monotonic fulfillment. The user and product scales also have asymmetric meanings—priority versus capability coverage—which makes this a modeling assumption, not a natural distance law.
- **Weighted normalization:** rescaling every user value, every product value, or all weights by one positive common factor leaves cosine unchanged. Individual-axis rescaling changes the answer; anchored coding is necessary. Axes are correlated and their count is a design choice, so adding/splitting axes can change ranks.
- **No direction:** if no active positive user need exists, ask a relevant question or return insufficient information. If a product has known zero capability on all active axes, its cosine is mathematically undefined; mark no matching capability, not a perfect match or a fabricated angle. If a UI requires numeric legacy placeholders, label them explicitly and exclude them from claims.
- **Negative values:** new needs/capability contracts accept `[0,1]` or null. Aversive/forbidden behavior is a separate scoped constraint. Preserve any signed legacy demo behavior only under an explicit legacy version; negative vectors are not this model.
- **Projection:** a 2-D/3-D drawing is illustrative. It must not determine rank or present all product distances as exact. If ranking switches to task-masked cosine, update displayed user-product scores/angles consistently and label the active mask; do not leave full-vector distances attached to new scores.

A useful comparator for future evaluation is the **bounded weighted fulfillment mean** `F=sum(m*w*u*p)/sum(m*w*u)`. It is monotonic in observed relevant capabilities and retains their magnitude. It has different semantics from cosine and still depends on the coding rubric. Record it separately during offline evaluation if useful; do not silently replace the user's required normalized-dot-product design or blend the two. If the desired product promise is “meets my needs” rather than “has a similar capability profile,” a future explicit design decision should compare these alternatives.

## Worked synthetic example

User says: “Predicting and testing is the main task. Pair explanations are a strong priority. Optional hints would be nice. No games or feedback features are needed for this task.” Category has separately been established as simulations. All examples and product numbers here are synthetic arithmetic, **not evaluations of named products**.

| Coordinate | User value | Product A | Product B |
|---|---:|---:|---:|
| practice | unknown | .20 | .80 |
| feedback | 0, known | .60 | .80 |
| inquiry | 1 | 1 | .80 |
| adaptivity | unknown | .40 | .80 |
| collaboration | .75 | .75 | .60 |
| play | 0, known | .40 | .80 |
| insight | unknown | .50 | .80 |
| access | unknown | .80 | .80 |
| scaffold | .25 | .50 | .20 |
| creation | unknown | .20 | .80 |

Assume for this arithmetic that the active product values are resolved and the products pass the separately stated requirements. Mask indices are inquiry, collaboration, scaffold. Default weights are 1. Hence `u_active=(1,.75,.25)`, `A_active=(1,.75,.5)`, `B_active=(.8,.6,.2)`.

```text
||u|| = sqrt(1.625) = 1.274754878
u·A  = 1.6875;  ||A|| = sqrt(1.8125) = 1.346291202
C(A) = 0.983282005

u·B  = 1.3000;  ||B|| = sqrt(1.0400) = 1.019803903
C(B) = 1.000000000
```

Full-vector cosine would instead give A .711413673 and B .434057366, largely penalising B's unrelated capabilities. The mask removes that artifact. But B has a perfect direction because it is `.8*u`; it does **not** supply more absolute capability than A. A synthetic `.1*u` also scores 1. This is an intentional demonstration of cosine's limitation, not a recommendation that B is better. A required variable-manipulation or participation feature must be checked independently. If A's scaffolding were unknown, its decision score would be null and weighted observation coverage would be `(1+.75)/(1+.75+.25)=.875`; a conditional two-axis perfect score must not outrank B's fully observed score.

With `topK=2`, both passing products enter the shortlist. Their separately observed competitiveness, if available, may reorder them. No hypothetical product quality numbers or category weights are needed to demonstrate that boundary. With `topK=1`, the angular rule selects B; that makes the scale-loss limitation consequential and is a reason to evaluate the policy before claiming recommendation validity.

## Current implementation audit and owner plan

| Status at inspection | Finding / action |
|---|---|
| Already satisfied | Separate capability and quality data; L2-normalized dot product; stable normalization for extreme finite magnitudes; exact vector length checks; zero-user rejection; deterministic ties; configurable topK; shortlist membership independent of quality; normal unknown competitiveness remains null. |
| Already substantially satisfied | Adaptive interview keeps null versus known zero, intensity versus confidence, exact user evidence, sparse needs, corrections, supported category and unsupported outcome. Prompt warns that catalog scores are illustrative and category does not imply adjacent needs. |
| Partially satisfied | Explicit category is respected, but a missing category triggers best-two-product category inference/fallback. Production v2 should require a confirmed category and return needs-category/unsupported instead; retain legacy fallback only for labelled demos/legacy callers. |
| P0 change | `toProfile` maps null to 0 and `Profile` carries no known mask. `match.ts` normalizes every product coordinate. Add metadata and apply the active mask in numerator, both norms, contribution explanations and displayed distances. |
| P0 change | Distinguish nonnegative bounded v2 needs from signed legacy demo vectors. Search input currently permits finite values beyond `[0,1]`; product validation permits values above 1. Version and validate semantics rather than silently clamping. |
| P0 change | Unknown hard gates currently remain ranked with `eligibility.status=unknown`; separate pending from confirmed recommendations. Preserve legacy fields but expose explicit unresolved reasons. Illustrative facts cannot establish verified eligibility. |
| P0 prompt/documentation | Replace “quickly when wrong,” generic “play & motivation,” and “students who learn by making things” with the retained meanings above; link the independent bibliography. Add must-have versus optional, AI scope, task actor, and required access route. |
| P1 capability work | Add nullable capability observations, checklists, evidence scope/date/platform/tier and coverage. Current catalogue has illustrative vectors and no sufficient observation matrix; do not backfill purported evidence. |
| P1 circumstances | Add typed hard/soft requirements, amounts/units, class/concurrency limits, OS/browser/connectivity, topic, task output, teacher preparation time and functional access requirements. Current `size` is collected but not used as a capacity gate. |
| P1 legacy cleanup | Deterministic `interpret.ts` still has diagnosis/identity-to-access and generic motivation-to-play rules. Keep explicitly demo-only or remove those inferences; do not treat them as a substitute for the live evidence contract. |

Backward-compatible migration: retain the ten IDs/order and existing `vector` for renderers; add a versioned sidecar such as `compatibilityInput={version, knownMask, acceptedMask, evidenceStatus}` plus separately typed requirements. These field names are illustrative interface recommendations, not implemented code. The interview owner produces it; search owner updates the strict request allowlist and matcher; frontend/visualization owners preserve null display and use the same version/mask. Old payloads must keep explicitly labelled v1 behavior or require reassessment—**do not guess known zeros from a legacy numeric vector**. Default dimension weights remain 1; never reuse category competitiveness weights. Keep `cos`/`fit` aliases only where their versioned meaning is clear and expose `scoreStatus`, `activeDimensions`, coverage, unmet requirements and original compatibility rank.

For the lowest-risk initial patch, owners can introduce the positive-need mask and disclosure while retaining the existing fully illustrative catalog mode; they must explicitly defer verified observation coverage and hard-gate proof instead of claiming those are solved. Any changed masking semantics require a version bump, coordinated schema/prompt changes and updated visualization/calculation examples. Research has made no product source edits.

### Coordination decision recorded at final research handoff

At 23:04 UTC on 19 November 2026, the coordination notes showed the orchestrator accepting a bounded migration: optional `Profile.knownDimensions?: Dim[]` containing all nonnull assessed dimensions, including known zeros; a shared `compareNeeds` helper; masking of known positive needs; explicit category and `[0,1]` validation for v2; exclusion of products with zero capability across active needs; and consistent UI calculations/disclosures. The server derives the mask from the validated assessment. This pilot can treat all server-validated nonnull needs as accepted inputs while retaining confidence separately; it does not claim calibrated inference reliability. These were accepted owner tasks, not code changes or implementation verification performed by this research session.

The orchestrator explicitly deferred verified capability checklists/coverage, richer typed hard/soft requirements and proof of unresolved hard gates. Those remain material limitations: existing product facts are illustrative and unknown eligibility remains provisional. The documents describe the fuller recommended policy without claiming those deferred features exist. Later implementation reports should record what actually landed and its tests separately.

## What would validate the engineering choices

Use consented, task-specific teacher cases and independently observed products. Have multiple assessors code needs and capabilities without seeing system ranks; measure agreement, inspect disagreements and revise overlapping anchors. Compare recommendations against teacher judgments of feasibility and task fit, stratified by category, age, access requirements and resource constraints. Evaluate unknown handling, false passes on hard constraints, one-axis profiles, missing product evidence, broad-versus-narrow products and sensitivity to weights/topK. Compare full cosine, masked cosine and monotonic fulfillment without using fabricated catalog values as ground truth. Assess whether small wording changes cause unjustified rank changes.

This establishes recommendation usefulness and coding reliability only if measured successfully. Educational efficacy requires separate outcome evaluation with appropriate comparators and context; no cosine score or construct bibliography can supply it. Until then, present the system as an explainable, provisional way to organize task requirements and candidate evidence.
