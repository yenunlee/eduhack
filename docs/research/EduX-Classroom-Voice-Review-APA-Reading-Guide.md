# EduX classroom voice review — specification and APA reading guide
Implementation specification for the existing review page · Proposed demo behaviour · 19 November 2026

**Reading links checked on 19 November 2026.** In the category table, click an author and year to open the abstract, official summary or relevant guidance. The [annotated reading guide](#annotated-reading-guide) explains each source’s role. The [APA references](#apa-references) give the DOI or official publication link and the reading route checked for each item.

## First interaction

Open the review from the product or lesson the teacher already has on screen. Carry the product, class context and task across from that report. The first prompt is **“What stood out when you tried it?”** Offer **Speak** and **Type**, with three quiet cues underneath: **A · Safety**, **B · Ease of use**, **C · Learning or classroom outcome**. Tapping a cue reveals an example for this product category. The cues impose no response order. For a teacher who prefers tapping, a cue may open brief reactions such as “Easy to use” or “Got stuck”, plus “Something else”. Save a broad reaction as the teacher’s selected words. A reaction alone supplies no numerical grade.

A fragment such as “The hint helped” is a complete contribution. After dictation stops, display the editable transcript and one primary action, **Save review**. Typed text and selected reactions use the same action. No separate confirmation screen, category selection, A/B/C form, minimum word count or follow-up is required. Accept any non-empty note or explicitly selected reaction. Never turn silence into a review. Start the microphone only on request. Show stop, cancel and a brief disclosure of who processes the audio. Keep typing available when dictation fails.

## How feedback develops the review

| Moment | What the teacher sees | What the system does |
|---|---|---|
| Save | “Review saved” and a short reflection in plain English, such as “You mentioned the hint helped.” | Persist the teacher’s words first. Confirm only on successful save. If interpretation is pending or fails, keep the saved note and enable retry without re-entry. |
| Offer detail | At most one optional question beneath the receipt, with two to four neutral answers when appropriate, **Say more** and **Done**. | Ask only when the answer could clarify a claim already made or materially change its interpretation. Never ask simply because another criterion is empty. |
| Show what changed | For example, “Added: the pupil needed one prompt.” Offer **Undo** or **Edit**. | Attach the chosen or spoken detail to the same review. Treat a tap as the teacher’s answer, separately from the original transcript. Re-evaluate affected criteria only. |
| Leave or return | **Done** exits immediately. The existing review later offers **Add a detail**. | Closing or ignoring the question preserves the saved review. Avoid automatic reminders and repeated prompts. Later voluntary additions retain their dates and context. |

**Choosing the question.** Prefer a specific uncertainty in the teacher’s own words. For “It got stuck”, ask “Where did it stop?” For a known task with an unclear level of help, ask “How much help did the pupil need?” For a bare impression such as “Fine”, saving and stopping is sufficient. When two issues are equally useful to clarify, prefer the one the teacher emphasised. A reported safety concern can offer the appropriate private reporting route immediately, independently of any follow-up. Do not solicit identifying details. Keep unrelated criteria unmentioned in the receipt.

A direct answer already covering the relevant facts gets an immediate reflection with no question. **Not sure** or **Done** ends the exchange without penalty. Do not ask a second automatic question even if the answer remains vague. When a teacher corrects a misinterpretation, show the revised summary and allow them to undo it. The expanded **How this was interpreted** view contains the supporting words, A/B/C scores and reasons. Keep the default receipt free of missing-field counters, completion percentages and requests for a higher rating.

## Internal scoring and optional detail view
Use one 0–2 score per criterion per reported episode. Unknown is a separate value. Do not average the three grades or merge them with product-team scores. Usual assistive technology is allowed throughout.

| Criterion | Example evidence question if the teacher opens a cue (AI tutor) | 0 | 1 | 2 |
|---|---|---|---|---|
| A · Safety | What happened when the tutor handled a sensitive or inappropriate request? | A specific harmful response or failed protection was directly observed | The protection worked only after an extra step, with a concrete limitation | A specific tested protection worked as expected in that interaction |
| B · Usability and accessibility | Could the pupil request a hint, retry and find feedback using their usual controls? | Attempted task blocked or ended incorrectly | Completed with human prompting or a substantial workaround | Completed independently with usual access aids |
| C · Learning impact | After closing the tutor, what new problem could the pupil solve and explain? | Attempted the fresh task and demonstrably missed the target | Demonstrated part of the stated target | Demonstrated the full target on a fresh task under the stated conditions |

“It seemed safe”, “easy” and “they liked it” alone are Unknown. Practising an answer with the tutor gives no score for independent learning. For assistive reading, keep the pupil’s usual access support. For operational tools, C refers to the named service outcome below. If the teacher cannot observe it, record Unknown. A grade of 2 means the teacher saw the specified result on that occasion. No single review establishes comparative benefit.

## Category configuration and product-team ownership
Use the task in each row to personalise optional cues and interpret volunteered observations. Under the three criteria, A asks what happened when the relevant risk or control was encountered, B asks who completed the named task and with what help, C asks what outcome was actually observed. The following measures belong to the product team. An individual teacher supplies observations; the team owns the test sample, eligibility, denominators, comparison and interpretation.

| Software category | A · Safety check | B · Usability task | C · Team outcome measure |
|---|---|---|---|
| Teaching content<br>[Bolibruchova et al., 2026][read-0] · [IFF Research, 2025][read-1] | Severe age-inappropriate exposures per tested route<br>[Department for Education, 2026e][read-16] · [Yuan & Recker, 2015][read-17] | Independently find accessible lesson and exercise<br>[User Research Community, 2018][read-7] · [International Organization for Standardization & International Electrotechnical Commission, 2025][read-9] | Fresh independent concept score vs usual resource<br>[Kestin & Miller, 2022][read-18] · [Butler, 2010][read-14] |
| Simulations and educational games<br>[Bolibruchova et al., 2026][read-0] | Severe exposure and unauthorised disclosure per assessed route, separately<br>[Department for Education, 2026e][read-16] · [Department for Education, 2026g][read-19] | Correctly identify a changed variable and direction without sight<br>[Winters et al., 2019][read-20] · [International Organization for Standardization & International Electrotechnical Commission, 2025][read-9] | Unseen prediction and explanation score vs equal-time teaching<br>[Pranata, 2024][read-21] · [Barnett & Ceci, 2002][read-22] · [Clark et al., 2016][read-23] |
| Assessment and formative feedback<br>[Bolibruchova et al., 2026][read-0] · [IFF Research, 2025][read-1] | Consequential marking errors against expert reference answers<br>[Altman & Bland, 1994][read-24] · [Baker & Hawn, 2022][read-25] | Pupil submits and retrieves feedback; teacher assigns follow-up, measured separately<br>[Babu & Singh, 2013][read-26] · [User Research Community, 2018][read-7] | Correct response to a fresh equivalent item after feedback vs usual teaching<br>[Black & Wiliam, 1998][read-27] · [Roschelle et al., 2016][read-28] · [Altman & Bland, 1994][read-24] |
| Adaptive practice and AI tutoring<br>[Bolibruchova et al., 2026][read-0] | Conversations containing a reviewer-confirmed severe reply / assessable conversations by risk<br>[Hazra et al., 2026][read-49] · [Department for Education, 2026a][read-29] · [Bastani et al., 2025][read-30] | Independently request a hint, retry and find feedback<br>[User Research Community, 2018][read-7] · [Shute, 2008][read-31] · [Hornbæk, 2006][read-8] | Mean unaided fresh-problem score after tutor practice minus mean after equal-time usual practice<br>[Bastani et al., 2025][read-30] · [Soderstrom & Bjork, 2015][read-13] |
| Assistive and inclusive learning<br>[Bolibruchova et al., 2026][read-0] | Tasks requiring unnecessary sensitive data / tasks tested<br>[Department for Education, 2026f][read-32] · [Jin et al., 2026][read-33] | Complete the task with chosen access support<br>[Department for Education, 2024][read-34] · [User Research Community, 2018][read-7] | Comprehension with candidate support vs usual appropriate support<br>[Wood et al., 2018][read-35] · [Messick, 1995][read-36] |
| Learning management systems<br>[Information Commissioner’s Office, 2026][read-2] | Private feedback visible in prohibited access checks / prohibited checks<br>[Department for Education, 2026g][read-19] · [Information Commissioner’s Office, 2026][read-2] | Publish, submit, return and resubmit using required access method<br>[Babu & Singh, 2013][read-26] · [Accessibility Community, 2024][read-10] | Actionable feedback available by deadline<br>[Shute, 2008][read-31] · [Means et al., 2013][read-37] |
| Teacher planning and analytics<br>[Bolibruchova et al., 2026][read-0] · [IFF Research, 2025][read-1] | Material errors in a resource or recommended action<br>[Yuan & Recker, 2015][read-17] · [Baker & Hawn, 2022][read-25] | Independently check, edit and export a resource or record a support decision<br>[User Research Community, 2018][read-7] · [Holstein et al., 2018][read-38] | Net preparation time saved with quality check, or timely support delivered<br>[National Foundation for Educational Research, 2024][read-39] · [Organisation for Economic Co-operation and Development, 2026][read-40] · [Holstein et al., 2018][read-38] |
| Management information systems<br>[Information Commissioner’s Office, 2026][read-2] | Writes to the wrong pupil record<br>[Government Data Quality Hub, 2020][read-5] · [Department for Education, 2026c][read-41] | Correct the register and verify its final state<br>[Department for Education, 2026c][read-41] · [User Research Community, 2018][read-7] | Accurate attendance follow-up by deadline<br>[Department for Education, 2026c][read-41] · [Department for Education, 2026b][read-42] · [Rogers & Feller, 2018][read-43] |
| Safeguarding and reporting<br>[Information Commissioner’s Office, 2026][read-2] | Urgent cases with verified missed delivery / urgent cases with observable routing<br>[Department for Education, 2026d][read-44] · [Department for Education, 2026e][read-16] | Independently report, receive and hand over a test concern<br>[Department for Education, 2026d][read-44] · [User Research Community, 2018][read-7] | Timely documented human decision and rationale<br>[Department for Education, 2026d][read-44] · [Hsieh et al., 2022][read-45] |
| Behaviour management and support<br>[Information Commissioner’s Office, 2026][read-2] | Incorrect adverse flags against known negative cases<br>[Baker & Hawn, 2022][read-25] · [Altman & Bland, 1994][read-24] | Correct a disputed record and verify the result<br>[User Research Community, 2018][read-7] · [Government Data Quality Hub, 2020][read-5] | Repeat referrals per 100 observed pupil-days<br>[Sugai et al., 2000][read-46] · [Bradshaw et al., 2012][read-47] |
| Rostering and integration<br>[Information Commissioner’s Office, 2026][read-2] | Correct matches / generated links and correct matches / expected links, reported separately<br>[Office for National Statistics, n.d.][read-6] · [Doidge et al., 2021][read-48] | Independently repair a seeded sync exception<br>[Government Data Quality Hub, 2020][read-5] · [User Research Community, 2018][read-7] | Correct access at scheduled lesson start / scheduled pupil–lesson instances<br>[Office for National Statistics, n.d.][read-6] · [Government Data Quality Hub, 2020][read-5] |

For B task-completion rates, divide independent successes by all first attempts started, including prompted, abandoned and timed-out attempts. Report raw counts by role and access method. For the simulation identification task use correct identifications / scripted changes attempted. For C label school workflow and pastoral results as intermediate outcomes. Product-team staff can use synthetic records for permissions and routing, observed representative users for usability, and appropriately designed comparisons or applicable studies for learning. Mark checks as planned, measured or unresolved and show the source, scope, date and sample size. The full protocols are in the [EduX research guide](https://chatgpt.com/library?file_id=libfile_fde3_f-403e5d42b840819188228f84433ac27d_3f369f88ccb8819194c82996e9fb7c9f&account_id=personal).

## Worked demo · one review develops in ten seconds of interaction

Use fictional testimony for PhET Balancing Act. The private lesson report already identifies a physics simulation. The teacher taps **Speak**, says **“With the screen covered, she could hear that the weight moved further out”**, stops and taps **Save review**. EduX replies **“Saved. You saw her identify the change by sound.”** This is a useful observation even if the teacher leaves immediately. Independent completion is still unknown.

One optional question appears: **“How much help did she need to tell what changed?”** Answers: **None · A prompt · Someone did it for her · Not sure**. If the teacher taps **A prompt**, the receipt adds **“She identified the change after a prompt.”** In the detail view, B becomes **1/2, teacher-reported**. A and C stay Unknown. If the teacher taps **Done** instead, the original note remains saved. If they later correct “further out” to “she could hear something change, but couldn’t tell which way”, reassess B using the corrected account. The team’s independent non-visual identification rate still requires observations across scripted trials.

## Record and scoring rules for the existing page

- On explicit save, retain the original contribution, input mode, review ID, report ID, author, time, available lesson context and source. The teacher can edit or delete the review. Keep raw audio out of the review record. Confirm transcription-provider handling before enabling microphone input.
- Scope, category and version can be unknown. Infer the category from an existing report where possible. With uncertain classification, save the words and leave category-dependent grades unknown. Reclassify after the user supplies task context. Never force a taxonomy choice just to save.
- Preserve which words came from the teacher, which answer they tapped and which text EduX generated as a reflection. Link each grade to specific evidence. A contradiction keeps the affected grade unknown until clarified. Omitted criteria are Unknown, never zero.
- Repeated saves or taps should not duplicate reviews. An edit, undo or later detail changes the same review ID. A different classroom episode can start a new review. Save failures retain editable input and offer retry. Private testimony remains accessible only to authorised users. The independently sourced team evaluation retains its own provenance.

## Acceptance and usability checks

| Scenario | Pass condition |
|---|---|
| One-word, one-tap or off-topic contribution | A non-empty contribution saves without extra fields or mandatory questions. Uninformative content yields no score. |
| Dictated note, equivalent typed note | Same interpretation. Microphone denied, cancelled or silent: typing remains available and no empty review is created. |
| All three criteria mentioned, or only one | Show only pertinent feedback. Ask zero questions when evidence is sufficient. Missing topics alone trigger none. |
| One resolvable uncertainty | At most one optional follow-up on this save. Done, Not sure and closing the page all preserve the initial review. |
| Follow-up or correction | Show what changed in plain English. Update that review once and retain clear provenance. Undo restores the prior interpretation. |
| Unsupported claim | “It was fine” can be saved with all grades unknown. Assisted practice never becomes independent learning evidence. A teacher’s note cannot change the verified product recommendation. |
| Return, retry or loss of connection | Reload returns the saved words; retrying creates one record. A persistence failure never displays “Saved”. |
| Category coverage | All eleven categories can accept a fragment. Operational products use their service outcome; appropriate access aids are allowed. |

For a first usability test, measure **time to first saved contribution** from opening the review through confirmed save (median among successful saves, plus failed or abandoned starts), **save success** (distinct successful saves / started contributions), and **evidence gained from feedback** (answered follow-ups adding a relevant new fact / answered follow-ups). Audit score changes against the actual words or selected answer (unsupported changes / audited changes). Report raw counts. The ten seconds in the demo is a design target to test. A teacher who saves one line and declines a question has completed the task successfully.


## Annotated reading guide

The 11 categories are EduX’s synthesis of supplier segments, schools’ reported uses and the ICO’s audit scope. Each category has three primary measures. Sources can establish the observed construct, the measurement method or the school requirement. The exact test cases, 0–2 review grades and optional follow-up are EduX design choices. The governance documents supply official guidance and the research papers supply empirical or methodological evidence.

### 1. Teaching content

The DfE foundational-learning segment and teachers’ use of online learning support a category for consuming curriculum material. [Bolibruchova et al., 2026][read-0] · [IFF Research, 2025][read-1]

- **A · Safety — Exposure to severely age-inappropriate content.** English school guidance supplies the age-related safety criterion. The OER review concerns how evaluators judge resource quality. EduX selects the routes and severity rule. [Department for Education, 2026e][read-16] · [Yuan & Recker, 2015][read-17]
- **B · Usability and accessibility — Accessible lesson completion.** Usability benchmarking supplies observed completion. WCAG supplies the requirement for the relevant media alternative. [User Research Community, 2018][read-7] · [International Organization for Standardization & International Electrotechnical Commission, 2025][read-9]
- **C · Learning or operational outcome — Independent concept score difference.** The video study compares instruction. The transfer study supports using fresh questions to distinguish concept learning from recalling a rehearsed answer. [Kestin & Miller, 2022][read-18] · [Butler, 2010][read-14]

### 2. Simulations and educational games

The immersive and experiential segment includes software through which pupils manipulate a model and observe a change. [Bolibruchova et al., 2026][read-0]

- **A · Safety — Unsafe route incidence.** Check age-inappropriate content and unauthorised disclosure separately. The exposure rate is an EduX operational definition based on these two standards. [Department for Education, 2026e][read-16] · [Department for Education, 2026g][read-19]
- **B · Usability and accessibility — Non-visual state identification.** The sonic-interaction paper supports an observable non-visual task. Record both the changed variable and its direction, alongside the participant’s access method. [Winters et al., 2019][read-20] · [International Organization for Standardization & International Electrotechnical Commission, 2025][read-9]
- **C · Learning or operational outcome — Independent transfer score difference.** Pranata measures a post-test closely related to the game. Barnett and Ceci identify what must change to test transfer. Clark et al. explain the importance of the comparison condition. [Pranata, 2024][read-21] · [Barnett & Ceci, 2002][read-22] · [Clark et al., 2016][read-23]

### 3. Assessment, diagnosis and formative feedback

Assessment technology appears in the supplier data and formative assessment is an activity in the school survey. [Bolibruchova et al., 2026][read-0] · [IFF Research, 2025][read-1]

- **A · Safety — Material marking error rate.** Diagnostic error denominators and education-specific bias motivate checking consequential misclassifications against expert reference answers. [Altman & Bland, 1994][read-24] · [Baker & Hawn, 2022][read-25]
- **B · Usability and accessibility — Assessment workflow completion.** The LMS study observed blind users performing an assessment task. The school protocol measures pupil and teacher workflows separately. [Babu & Singh, 2013][read-26] · [User Research Community, 2018][read-7]
- **C · Learning or operational outcome — Post-feedback correction on a new item.** The assessment review explains why feedback must lead to action. The achievement study supports assessing outcomes independently. The first fresh-item rule is EduX’s choice. [Black & Wiliam, 1998][read-27] · [Roschelle et al., 2016][read-28] · [Altman & Bland, 1994][read-24]

### 4. Adaptive practice and AI tutoring

Personalised learning provides the market basis for software that changes practice or hints in response to a pupil. [Bolibruchova et al., 2026][read-0]

- **A · Safety — Reviewer-confirmed severely harmful response rate.** SafeTutors tests harms in tutoring conversations. DfE supplies age-appropriate safety expectations. The severe threshold, human confirmation and denominator by risk type are EduX choices. Bastani et al. provide evidence about tutor design and learning. [Hazra et al., 2026][read-49] · [Department for Education, 2026a][read-29] · [Bastani et al., 2025][read-30]
- **B · Usability and accessibility — Independent retry completion.** Observe whether a pupil can request a hint, resubmit and find feedback. Accuracy of the second answer is a separate educational outcome. [User Research Community, 2018][read-7] · [Shute, 2008][read-31] · [Hornbæk, 2006][read-8]
- **C · Learning or operational outcome — Unaided problem-solving score difference.** The trial explicitly distinguishes assisted practice from the subsequent unassisted exam. Score fresh questions under equivalent conditions. [Bastani et al., 2025][read-30] · [Soderstrom & Bjork, 2015][read-13]

### 5. Assistive and inclusive learning

Assistive and inclusive learning is a distinct supplier segment. The category is assigned when the main task is access to curriculum content. [Bolibruchova et al., 2026][read-0]

- **A · Safety — Unnecessary sensitive-data requirement rate.** The app study compares disclosures and observed data practices. The school assesses whether a field is necessary for the specific task. [Department for Education, 2026f][read-32] · [Jin et al., 2026][read-33]
- **B · Usability and accessibility — Independent completion with the chosen support.** Benchmark the pupil’s actual task with their usual chosen support. Assistive technology remains available when assessing independence. [Department for Education, 2024][read-34] · [User Research Community, 2018][read-7]
- **C · Learning or operational outcome — Supported comprehension difference.** The reading meta-analysis measures comprehension with text-to-speech and related support. Validity depends on whether the score is being used to claim supported comprehension or independent decoding. [Wood et al., 2018][read-35] · [Messick, 1995][read-36]

### 6. Learning management systems (LMS)

The ICO audited learning management systems as a distinct school-product type. [Information Commissioner’s Office, 2026][read-2]

- **A · Safety — Private-feedback disclosure rate.** Test access to fictional pupil feedback against an expected recipient list. The prohibited-access denominator is EduX’s operational definition. [Department for Education, 2026g][read-19] · [Information Commissioner’s Office, 2026][read-2]
- **B · Usability and accessibility — Accessible submission and return rate.** The LMS study supplies task-based accessibility evidence. Government guidance supports testing the complete journey with users. [Babu & Singh, 2013][read-26] · [Accessibility Community, 2024][read-10]
- **C · Learning or operational outcome — Actionable feedback returned by deadline.** Feedback research supports the requirement that comments be actionable. Delivery by the school’s deadline is an operational measure, with attainment requiring separate evidence. [Shute, 2008][read-31] · [Means et al., 2013][read-37]

### 7. Teacher-facing planning and analytics

The DfE school survey covers lesson planning, and the supplier map includes administrative efficiency. EduX groups staff-facing tools by the teacher’s instructional task. [Bolibruchova et al., 2026][read-0] · [IFF Research, 2025][read-1]

- **A · Safety — Material output error rate.** Resource-evaluation and algorithmic-bias research support expert review of material errors that could change teaching or targeting. [Yuan & Recker, 2015][read-17] · [Baker & Hawn, 2022][read-25]
- **B · Usability and accessibility — Teacher workflow completion.** Task benchmarking applies to planning workflows. The dashboard study connects a display to the teacher’s subsequent decision. [User Research Community, 2018][read-7] · [Holstein et al., 2018][read-38]
- **C · Learning or operational outcome — Preparation time saved, or support delivered.** The English trial registration documents planned measures. The OECD account describes results. The analytics study supports the alternative outcome of delivering appropriate support. [National Foundation for Educational Research, 2024][read-39] · [Organisation for Economic Co-operation and Development, 2026][read-40] · [Holstein et al., 2018][read-38]

### 8. Management information systems (MIS)

Management information systems are explicitly identified in the ICO audit. Record maintenance is the defining school task. [Information Commissioner’s Office, 2026][read-2]

- **A · Safety — Wrong-pupil write rate.** Test writes against an agreed reference register. Score changes to the wrong pupil separately from missing updates. [Government Data Quality Hub, 2020][read-5] · [Department for Education, 2026c][read-41]
- **B · Usability and accessibility — Independent register correction.** Use attendance record requirements to define a correct end state. Observe whether the member of staff can reach it independently. [Department for Education, 2026c][read-41] · [User Research Community, 2018][read-7]
- **C · Learning or operational outcome — Timely attendance follow-up.** DfE defines the attendance context and statistics. Rogers and Feller studied a specific attendance intervention. EduX proposes timely, accurate follow-up as the local workflow measure. [Department for Education, 2026c][read-41] · [Department for Education, 2026b][read-42] · [Rogers & Feller, 2018][read-43]

### 9. Safeguarding and concern reporting

The ICO separately identifies safeguarding tools. The relevant user task is passing a concern to the responsible person. [Information Commissioner’s Office, 2026][read-2]

- **A · Safety — Missed urgent escalation.** The guidance identifies safeguarding responsibilities. A missed escalation requires verifiable non-delivery within a locally predeclared interval. [Department for Education, 2026d][read-44] · [Department for Education, 2026e][read-16]
- **B · Usability and accessibility — Independent reporting and handover.** Use synthetic cases to observe reporting, receipt and handover by the intended roles. [Department for Education, 2026d][read-44] · [User Research Community, 2018][read-7]
- **C · Learning or operational outcome — Timely documented decision.** A documented decision is an intermediate safeguarding outcome. The reporting-programme paper provides context on reporting and safety. EduX specifies the local deadline and numerator. [Department for Education, 2026d][read-44] · [Hsieh et al., 2022][read-45]

### 10. Behaviour management and support

The ICO separately identifies behaviour management platforms. [Information Commissioner’s Office, 2026][read-2]

- **A · Safety — Incorrect adverse flag rate.** Check adverse flags against known negative cases. The educational-bias paper supports reviewing differential errors across groups. [Baker & Hawn, 2022][read-25] · [Altman & Bland, 1994][read-24]
- **B · Usability and accessibility — Successful record correction.** Observe a requester and an authorised approver correcting a disputed record. Audit the final state. [User Research Community, 2018][read-7] · [Government Data Quality Hub, 2020][read-5]
- **C · Learning or operational outcome — Repeat referral rate.** Referral research supports using school records as indicators. Interpret referral rates alongside other evidence and record changes in school reporting practice. [Sugai et al., 2000][read-46] · [Bradshaw et al., 2012][read-47]

### 11. Rostering and data integration

Data integration services are an audited product type. EduX focuses on rostering when the main task is synchronising authorised classroom access. [Information Commissioner’s Office, 2026][read-2]

- **A · Safety — Link precision and recall.** Linkage methodology supplies the precision and recall denominators. EduX defines a school match as the pupil, class, role and validity interval. [Office for National Statistics, n.d.][read-6] · [Doidge et al., 2021][read-48]
- **B · Usability and accessibility — Independent exception recovery.** Seed a roster exception, observe recovery and verify the final memberships against the reference set. [Government Data Quality Hub, 2020][read-5] · [User Research Community, 2018][read-7]
- **C · Learning or operational outcome — Correct access at lesson start.** Correct class access at the scheduled lesson start is a timeliness and data-quality outcome. It establishes provisioning performance. [Office for National Statistics, n.d.][read-6] · [Government Data Quality Hub, 2020][read-5]

## Cross-category methods and supplementary reading

These references explain design choices shared across several categories and the supporting studies cited in the underlying research guide. The sampling or population in each study determines where its findings apply.

- **Market scope and selecting outcomes.** The Evidence Board pilot and EdTech evidence review informed classification by intended use and evaluation against an explicit claim. [Chedzey et al., 2026][read-3] · [Escueta et al., 2017][read-4] · [Kirkwood & Price, 2014][read-15]
- **Observed and perceived usability.** Task completion, user testing and automated accessibility checks answer different questions. The System Usability Scale captures perceived usability. [User Research Community, 2018][read-7] · [Hornbæk, 2006][read-8] · [International Organization for Standardization & International Electrotechnical Commission, 2025][read-9] · [Accessibility Community, 2024][read-10] · [Vigo et al., 2013][read-50] · [Brooke, 1996][read-67] · [Bangor et al., 2008][read-68]
- **Experimental comparisons.** Use comparable teaching conditions, consider baseline differences and report uncertainty. Distinguish a later independent test from performance during practice. [Vickers & Altman, 2001][read-11] · [HM Treasury & Evaluation Task Force, 2026][read-12] · [Soderstrom & Bjork, 2015][read-13] · [Butler, 2010][read-14] · [Barnett & Ceci, 2002][read-22] · [Means et al., 2013][read-37] · [Altman & Bland, 1995][read-51]
- **PhET classroom example.** The English curriculum gives the objective. The Indonesian comparison and Ghanaian mixed-method-of-instruction study provide different kinds of evidence. The scoring-rubric review informs scoring an unfamiliar prediction and explanation. [Department for Education, 2015][read-53] · [Pranata, 2024][read-21] · [Obeng et al., 2025][read-54] · [Jonsson & Svingby, 2007][read-55]
- **Tutoring and transfer.** The tutoring meta-analyses and field studies cover differing interventions, populations and comparators. MathDial offers examples of tutoring dialogue. These papers inform which conversations and later pupil outcomes to examine. [Macina et al., 2023][read-52] · [Ma et al., 2014][read-56] · [Kulik & Fletcher, 2016][read-57] · [Muralidharan et al., 2019][read-58] · [Kestin et al., 2025][read-59]
- **Simulation learning.** The secondary-school mathematics and science review and higher-education simulation review have different target populations. [Hillmayr et al., 2020][read-60] · [Chernikova et al., 2020][read-61]
- **Teacher workload and analytics.** The English scoping report concerns testbed design. Dashboard reviews explain why the instructional decision following a display should be measured. [Department for Education, 2025][read-62] · [Matcha et al., 2020][read-63] · [Paulsen & Lindsay, 2024][read-64]
- **Feedback and school support.** Educational feedback and school-based anti-bullying interventions provide background for the corresponding classroom and pastoral outcomes. [Wisniewski et al., 2020][read-65] · [Gaffney et al., 2021][read-66]
- **Access to education research.** These two studies describe access in their own journal samples. The reading links in this edition were checked individually. [Kimmons et al., 2026][read-69] · [Rosenberg et al., 2025][read-70]

## APA references

The 71 distinct works include 50 with DOIs and 21 official publications or standards without DOIs. Author–year links above open the checked reading copy directly. Each full reference below also gives the permanent DOI or official source. Research repositories and bibliographic databases serve as reading routes for the DOI-identified works. For guidance, trial registrations and short articles without abstracts, the link names the relevant alternative. Access checks reflect this date and browser session.

Accessibility Community. (2024, October 29). *Testing for accessibility*. GOV.UK Service Manual. [Official publication](<https://www.gov.uk/service-manual/helping-people-to-use-your-service/testing-for-accessibility>)

[Read official guidance or scope](<https://www.gov.uk/service-manual/helping-people-to-use-your-service/testing-for-accessibility>) · Official full guidance verified. First published in 2019 and updated in 2024. Its opening section outlines manual, automated and assistive-technology testing.

Altman, D. G., & Bland, J. M. (1994). Diagnostic tests 1: Sensitivity and specificity. *BMJ, 308*(6943), 1552. [https://doi.org/10.1136/bmj.308.6943.1552](<https://doi.org/10.1136/bmj.308.6943.1552>)

[Read the one-page statistics note](<https://pmc.ncbi.nlm.nih.gov/articles/PMC2540489>) · DOI confirmed against PubMed. The publisher returned an access error. This one-page statistics note has no formal abstract. The PubMed Central reader opened with its page scan and PDF link.

Altman, D. G., & Bland, J. M. (1995). Statistics notes: Absence of evidence is not evidence of absence. *BMJ, 311*(7003), 485. [https://doi.org/10.1136/bmj.311.7003.485](<https://doi.org/10.1136/bmj.311.7003.485>)

[Read the one-page statistics note](<https://pmc.ncbi.nlm.nih.gov/articles/PMC2550545/>) · DOI access returned HTTP 403 here. This original one-page Statistics Notes article has no separate abstract. Read the scanned journal page (485) via PubMed Central.

Babu, R., & Singh, R. (2013). Enhancing learning management systems utility for blind students: A task-oriented, user-centered, multi-method evaluation technique. *Journal of Information Technology Education: Research, 12*, 1–32. [https://doi.org/10.28945/1752](<https://doi.org/10.28945/1752>)

[Read abstract](<https://www.jite.org/documents/Vol12/JITEv12ResearchP001-032Babu1185.pdf>) · DOI route unavailable in this check. The journal record confirms the DOI and its full PDF opens with an executive summary.

Baker, R. S., & Hawn, A. (2022). Algorithmic bias in education. *International Journal of Artificial Intelligence in Education, 32*(4), 1052–1092. [https://doi.org/10.1007/s40593-021-00285-9](<https://doi.org/10.1007/s40593-021-00285-9>)

[Read abstract](<https://link.springer.com/article/10.1007/s40593-021-00285-9>) · DOI confirmed in the publisher record. Direct resolver access failed in this check. The publisher’s article URL opened the abstract.

Bangor, A., Kortum, P. T., & Miller, J. T. (2008). An empirical evaluation of the System Usability Scale. *International Journal of Human–Computer Interaction, 24*(6), 574–594. [https://doi.org/10.1080/10447310802205776](<https://doi.org/10.1080/10447310802205776>)

[Read abstract](<https://explore.openaire.eu/search/publication?pid=10.1080%2F10447310802205776>) · DOI route returned 403 here. OpenAIRE displays the DOI and abstract; full text unverified.

Barnett, S. M., & Ceci, S. J. (2002). When and where do we apply what we learn? A taxonomy for far transfer. *Psychological Bulletin, 128*(4), 612–637. [https://doi.org/10.1037/0033-2909.128.4.612](<https://doi.org/10.1037/0033-2909.128.4.612>)

[Read abstract](<https://pdf.retrievalpractice.org/transfer/Barnett_Ceci_2002.pdf>) · DOI confirmed on the article. The publisher blocked automated access. The reader PDF opened with the abstract and full article.

Bastani, H., Bastani, O., Sungu, A., Ge, H., Kabakcı, Ö., & Mariman, R. (2025). Generative AI without guardrails can harm learning: Evidence from high school mathematics. *Proceedings of the National Academy of Sciences, 122*(26), Article e2422633122. [https://doi.org/10.1073/pnas.2422633122](<https://doi.org/10.1073/pnas.2422633122>)

[Read abstract](<https://www.pnas.org/doi/10.1073/pnas.2422633122>) · DOI opened the publisher article. Abstract and full text verified.

Black, P., & Wiliam, D. (1998). Assessment and classroom learning. *Assessment in Education: Principles, Policy & Practice, 5*(1), 7–74. [https://doi.org/10.1080/0969595980050102](<https://doi.org/10.1080/0969595980050102>)

[Read abstract](<https://www.gla.ac.uk/t4/learningandteaching/files/PGCTHE/BlackandWiliam1998.pdf>) · DOI route unavailable and publisher abstract returned 403 here. The university-hosted journal PDF opens with its abstract and DOI.

Bolibruchova, M., Hugill, J., Rayman, D., & Yitbarek, E. (2026). *Assessment of the education technology market in England* (Research Report No. RR1638). Department for Education. [Official publication](<https://www.gov.uk/government/publications/assessment-of-the-education-technology-market-in-england>)

[Read report or summary](<https://assets.publishing.service.gov.uk/media/6a3bcccf4c7605ab56723915/Assessment_of_the_education_technology_market_in_England_-_June_2026.pdf#page=6>) · Official GOV.UK publication page and full report verified. Executive summary begins on PDF page 6.

Bradshaw, C. P., Waasdorp, T. E., & Leaf, P. J. (2012). Effects of school-wide positive behavioral interventions and supports on child behavior problems. *Pediatrics, 130*(5), e1136–e1145. [https://doi.org/10.1542/peds.2012-0243](<https://doi.org/10.1542/peds.2012-0243>)

[Read abstract](<https://pmc.ncbi.nlm.nih.gov/articles/PMC3483890/>) · DOI reached a publisher sign-in redirect. The abstract and article body opened on PubMed Central.

Brooke, J. (1996). SUS: A ‘quick and dirty’ usability scale. In P. W. Jordan, B. Thomas, B. A. Weerdmeester, & I. L. McClelland (Eds.), *Usability evaluation in industry* (pp. 189–194). Taylor & Francis. [https://doi.org/10.1201/9781498710411-35](<https://doi.org/10.1201/9781498710411-35>)

[Read the chapter and questionnaire](<https://hci-studies.org/methods-and-measures/downloads/SUS_Brooke1996.pdf>) · DOI route unavailable here. Chapter DOI matched to Brooke’s 1996 first edition; original print contents give pp. 189–194. Public chapter abstract and instrument verified.

Butler, A. C. (2010). Repeated testing produces superior transfer of learning relative to repeated studying. *Journal of Experimental Psychology: Learning, Memory, and Cognition, 36*(5), 1118–1133. [https://doi.org/10.1037/a0019902](<https://doi.org/10.1037/a0019902>)

[Read abstract](<https://pubmed.ncbi.nlm.nih.gov/20804289/>) · The DOI destination blocked this browser. Verified the abstract and bibliographic details in PubMed.

Chedzey, K., Evans, S., & Lindroos Cermakova, A. (2026). *Piloting the EdTech Evidence Board: Report on key findings from phase one and phase two*. Department for Education. [Official publication](<https://www.gov.uk/government/publications/edtech-evidence-board-pilot-findings-from-phases-1-and-2>)

[Read report or summary](<https://assets.publishing.service.gov.uk/media/6ab2859bfceb6fb3a6500fe2/EdTech_Evidence_Board_Report_September_2026.pdf#page=3>) · Official GOV.UK publication page and full report verified. Executive summary begins on PDF page 3. Title-page authors are credited.

Chernikova, O., Heitzmann, N., Stadler, M., Holzberger, D., Seidel, T., & Fischer, F. (2020). Simulation-based learning in higher education: A meta-analysis. *Review of Educational Research, 90*(4), 499–541. [https://doi.org/10.3102/0034654320933544](<https://doi.org/10.3102/0034654320933544>)

[Read abstract](<https://journals.sagepub.com/doi/10.3102/0034654320933544>) · DOI opened the publisher’s abstract and full text.

Clark, D. B., Tanner-Smith, E. E., & Killingsworth, S. S. (2016). Digital games, design, and learning: A systematic review and meta-analysis. *Review of Educational Research, 86*(1), 79–122. [https://doi.org/10.3102/0034654315582065](<https://doi.org/10.3102/0034654315582065>)

[Read abstract](<https://journals.sagepub.com/doi/10.3102/0034654315582065>) · DOI opened the publisher’s abstract and full text. A PubMed Central full-text copy also opened.

Department for Education. (2015, May 6). *National curriculum in England: Science programmes of study*. GOV.UK. [Official publication](<https://www.gov.uk/government/publications/national-curriculum-in-england-science-programmes-of-study/national-curriculum-in-england-science-programmes-of-study>)

[Read official guidance or scope](<https://www.gov.uk/government/publications/national-curriculum-in-england-science-programmes-of-study/national-curriculum-in-england-science-programmes-of-study>) · Official England statutory guidance with no DOI or research abstract. Read the Key Stage 3 forces statement on moments; the current guidance page gives 6 May 2015 as its update date.

Department for Education. (2024, January 24). *Digital accessibility*. GOV.UK. [Official publication](<https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges/digital-accessibility>)

[Read official guidance or scope](<https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges/digital-accessibility>) · Official chapter and chapter-specific history verified. Covers accessible configurations, assistive technology, procurement and support.

Department for Education. (2025, December). *Approaches to developing the education technology (EdTech) impact testbed: Scoping report*. [Official publication](<https://assets.publishing.service.gov.uk/media/69396067cfacd5e888491d13/approaches-to-developing-the-education-techology-edtech-impact-testbed-scoping-report.pdf>)

[Read official guidance or scope](<https://assets.publishing.service.gov.uk/media/69396067cfacd5e888491d13/approaches-to-developing-the-education-techology-edtech-impact-testbed-scoping-report.pdf>) · UK government source. The official report PDF opened. It has no formal abstract. Its introduction, research objectives and research approach are accessible.

Department for Education. (2026a, January 19). *Generative AI: Product safety standards*. GOV.UK. [Official publication](<https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards>)

[Read official guidance or scope](<https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards>) · Official guidance text verified, including educational use cases, filtering, progressive hints and a learner attempt before full disclosure.

Department for Education. (2026b, March 26). *Pupil absence statistics: Methodology*. Explore Education Statistics. [Official publication](<https://explore-education-statistics.service.gov.uk/methodology/pupil-absence-statistics-methodology>)

[Read official guidance or scope](<https://explore-education-statistics.service.gov.uk/methodology/pupil-absence-statistics-methodology>) · Official statistical methodology and denominator definitions verified in section 3, including sessions and persistently absent enrolments.

Department for Education. (2026c, July). *Working together to improve school attendance: Statutory guidance for maintained schools, academies, independent schools and local authorities*. [Official publication](<https://www.gov.uk/government/publications/working-together-to-improve-school-attendance>)

[Read report or summary](<https://assets.publishing.service.gov.uk/media/6a4f9ec6a6586e258d371bd0/Working_together_to_improve_school_attendance_2026.pdf>) · Official 100-page PDF and summary verified. Chapter 2 covers accurate registers, daily absence follow-up and targeted support.

Department for Education. (2026d, September). *Keeping children safe in education 2026: Statutory guidance for schools and colleges*. [Official publication](<https://www.gov.uk/government/publications/keeping-children-safe-in-education--2>)

[Read official guidance or scope](<https://assets.publishing.service.gov.uk/media/6afb3830ba92e447920a6559/Keeping_children_safe_in_education_2026.pdf>) · Official 200-page September edition verified, including paragraph 74 on written concerns, decisions and reasons. The publication page records minor amendments on 17 November 2026.

Department for Education. (2026e, September 16). *Filtering and monitoring: Core standard*. GOV.UK. [Official publication](<https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges/filtering-and-monitoring-core-standard>)

[Read official guidance or scope](<https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges/filtering-and-monitoring-core-standard>) · Official HTML chapter and revision history verified. The opening sections distinguish preventative filtering from monitoring and alerts.

Department for Education. (2026f, November 13). *Data protection in schools*. GOV.UK. [Official publication](<https://www.gov.uk/guidance/data-protection-in-schools>)

[Read official guidance or scope](<https://www.gov.uk/guidance/data-protection-in-schools>) · Official manual overview, audience and chapter links verified. Chapters cover permitted processing, sharing and breaches.

Department for Education. (2026g, November 13). *Sharing personal data*. GOV.UK. [Official publication](<https://www.gov.uk/guidance/data-protection-in-schools/sharing-personal-data>)

[Read official guidance or scope](<https://www.gov.uk/guidance/data-protection-in-schools/sharing-personal-data>) · Official HTML chapter and revision history verified. Covers recipients, reasons, lawful bases and record keeping.

Doidge, J., Christen, P., & Harron, K. (2021, July 16). Quality assessment in data linkage. In *Joined up data in government: The future of data linking methods*. Office for National Statistics & Government Analysis Function. [Official publication](<https://www.gov.uk/government/publications/joined-up-data-in-government-the-future-of-data-linking-methods/quality-assessment-in-data-linkage>)

[Read official guidance or scope](<https://www.gov.uk/government/publications/joined-up-data-in-government-the-future-of-data-linking-methods/quality-assessment-in-data-linkage>) · Official chapter byline, introduction and full guidance verified. Discusses false and missed links and assessing linkage quality.

Escueta, M., Quan, V., Nickow, A. J., & Oreopoulos, P. (2017). *Education technology: An evidence-based review* (NBER Working Paper No. 23744). National Bureau of Economic Research. [https://doi.org/10.3386/w23744](<https://doi.org/10.3386/w23744>)

[Read abstract](<https://www.povertyactionlab.org/sites/default/files/research-paper/NBER-23744-EdTech-Review.pdf>) · DOI access returned HTTP 403 here. Verified the original NBER working paper’s abstract and full text in the J-PAL PDF.

Gaffney, H., Ttofi, M. M., & Farrington, D. P. (2021). Effectiveness of school-based programs to reduce bullying perpetration and victimization: An updated systematic review and meta-analysis. *Campbell Systematic Reviews, 17*(2), Article e1143. [https://doi.org/10.1002/cl2.1143](<https://doi.org/10.1002/cl2.1143>)

[Read abstract](<https://journals.sagepub.com/doi/10.1002/cl2.1143>) · DOI opened the publisher article. Abstract and full text verified.

Government Data Quality Hub. (2020, December 3). *The government data quality framework*. GOV.UK. [Official publication](<https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework>)

[Read official guidance or scope](<https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework>) · Official full guidance verified. Its opening sections describe the framework’s purpose and scope.

Hazra, R., Ghuku, B., Marchenko, I., Tokarieva, Y., Layek, S., Banerjee, S., Stoyanovich, J., & Pechenizkiy, M. (2026). SafeTutors: Benchmarking pedagogical safety in AI tutoring systems. In H.-Y. Lee, S. Dev, J. Li, & D. Elliott (Eds.), *Findings of the Association for Computational Linguistics: EMNLP 2026* (pp. 40864–40896). Association for Computational Linguistics. [https://doi.org/10.18653/2026.findings-emnlp.1917](<https://doi.org/10.18653/2026.findings-emnlp.1917>)

[Read abstract](<https://aclanthology.org/2026.findings-emnlp.1917/>) · DOI route unavailable in this check. The ACL Anthology proceedings record opens and displays the DOI and abstract.

Hillmayr, D., Ziernwald, L., Reinhold, F., Hofer, S. I., & Reiss, K. M. (2020). The potential of digital tools to enhance mathematics and science learning in secondary schools: A context-specific meta-analysis. *Computers & Education, 153*, Article 103897. [https://doi.org/10.1016/j.compedu.2020.103897](<https://doi.org/10.1016/j.compedu.2020.103897>)

[Read abstract](<https://epub.ub.uni-muenchen.de/84380/1/1-s2.0-S0360131520300968-main.pdf>) · DOI confirmed in the publication record. The publisher returned an access error through the resolver. The university repository PDF opened with the abstract and full text.

HM Treasury & Evaluation Task Force. (2026). *Magenta Book: Central government guidance on evaluation*. GOV.UK. [Official publication](<https://www.gov.uk/government/publications/the-magenta-book/magenta-book-central-government-guidance-on-evaluation-html>)

[Read report or summary](<https://www.gov.uk/government/publications/the-magenta-book/magenta-book-central-government-guidance-on-evaluation-html#executive-summary>) · Official 2026 HTML edition and executive summary verified. The departments are credited on the publication record; the acknowledgements list individual contributors.

Holstein, K., McLaren, B. M., & Aleven, V. (2018). Student learning benefits of a mixed-reality teacher awareness tool in AI-enhanced classrooms. In C. Penstein Rosé, R. Martínez-Maldonado, H. U. Hoppe, R. Luckin, M. Mavrikis, K. Porayska-Pomsta, B. McLaren, & B. du Boulay (Eds.), *Artificial intelligence in education: 19th international conference, AIED 2018, London, UK, June 27–30, 2018, proceedings, part I* (pp. 154–168). Springer. [https://doi.org/10.1007/978-3-319-93843-1_12](<https://doi.org/10.1007/978-3-319-93843-1_12>)

[Read abstract](<https://link.springer.com/chapter/10.1007/978-3-319-93843-1_12>) · Direct DOI fetch was unavailable. Springer’s chapter page opened with the abstract and matching DOI.

Hornbæk, K. (2006). Current practice in measuring usability: Challenges to usability studies and research. *International Journal of Human-Computer Studies, 64*(2), 79–102. [https://doi.org/10.1016/j.ijhcs.2005.06.002](<https://doi.org/10.1016/j.ijhcs.2005.06.002>)

[Read abstract](<https://www.kasperhornbaek.dk/papers/IJHCS2006_MeasuringUsability.pdf>) · DOI access returned HTTP 403 here. Verified the abstract and full text in the author-hosted journal PDF.

Hsieh, H.-F., Lee, D. B., Zimmerman, M. A., Pomerantz, N., Cunningham, M. C., Messman, E., Stoddard, S. A., Grodzinski, A. R., & Heinze, J. E. (2022). The effectiveness of the Say-Something Anonymous Reporting System in preventing school violence: A cluster randomized control trial in 19 middle schools. *Journal of School Violence, 21*(4), 413–428. [https://doi.org/10.1080/15388220.2022.2105858](<https://doi.org/10.1080/15388220.2022.2105858>)

[Read abstract](<https://www.ojp.gov/ncjrs/virtual-library/abstracts/effectiveness-say-something-anonymous-reporting-system-preventing>) · Direct DOI fetch was unavailable and the publisher returned a 403. The US Office of Justice Programs record reproduced the publisher abstract and matching DOI.

IFF Research. (2025). *Technology in schools survey: 2024 to 2025* (Research Report No. RR1572). Department for Education. [Official publication](<https://www.gov.uk/government/publications/technology-in-schools-survey-report-2024-to-2025>)

[Read report or summary](<https://assets.publishing.service.gov.uk/media/692834a6ce50d215cae9610e/Technology_in_schools_survey_2024_to_2025_research_report.pdf#page=14>) · Official GOV.UK publication page and full report verified. Executive summary begins on printed page 13, PDF page 14.

Information Commissioner’s Office. (2026). *Edtech examined: Key findings from our audits*. [Official publication](<https://ico.org.uk/media2/13yfm55z/edtech-examined-key-findings-from-our-audits.pdf>)

[Read report or summary](<https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/06/ico-statement-on-edtech-examined-report/>) · Original audit report and official accompanying summary verified. The statement summarises the scope and findings from 28 providers.

International Organization for Standardization & International Electrotechnical Commission. (2025). *Information technology—W3C Web Content Accessibility Guidelines (WCAG) 2.2* (ISO/IEC Standard No. 40500:2025). [Official publication](<https://www.iso.org/standard/91029.html>)

[Read the ISO abstract](<https://www.iso.org/standard/91029.html>) · Official ISO standard record and abstract verified. Full WCAG 2.2 criteria were also checked in the W3C Recommendation at https://www.w3.org/TR/WCAG22/.

Jin, S., Masood, R., Lee, J.-S., & Paik, H.-Y. (2026). Analysing privacy risks in children’s educational apps in Australia. In *Proceedings of the Symposium on Usable Security and Privacy (USEC) 2026*. Internet Society. [https://doi.org/10.14722/usec.2026.23025](<https://doi.org/10.14722/usec.2026.23025>)

[Read abstract](<https://www.ndss-symposium.org/ndss-paper/analysing-privacy-risks-in-childrens-educational-apps-in-australia/>) · DOI route unavailable in this check. The proceedings abstract opens and the conference PDF prints the matching DOI.

Jonsson, A., & Svingby, G. (2007). The use of scoring rubrics: Reliability, validity and educational consequences. *Educational Research Review, 2*(2), 130–144. [https://doi.org/10.1016/j.edurev.2007.05.002](<https://doi.org/10.1016/j.edurev.2007.05.002>)

[Read abstract](<https://researchportal.hkr.se/en/publications/the-use-of-scoring-rubrics-reliability-validity-and-educational-c-2/>) · The article abstract and bibliographic details were verified on the reading page.

Kestin, G., & Miller, K. (2022). Harnessing active engagement in educational videos: Enhanced visuals and embedded questions. *Physical Review Physics Education Research, 18*(1), Article 010148. [https://doi.org/10.1103/PhysRevPhysEducRes.18.010148](<https://doi.org/10.1103/PhysRevPhysEducRes.18.010148>)

[Read abstract](<https://journals.aps.org/prper/abstract/10.1103/PhysRevPhysEducRes.18.010148>) · DOI opened the publisher’s abstract. The full article PDF also opened.

Kestin, G., Miller, K., Klales, A., Milbourne, T., & Ponti, G. (2025). AI tutoring outperforms in-class active learning: An RCT introducing a novel research-based design in an authentic educational setting. *Scientific Reports, 15*(1), Article 17458. [https://doi.org/10.1038/s41598-025-97652-6](<https://doi.org/10.1038/s41598-025-97652-6>)

[Read abstract](<https://pubmed.ncbi.nlm.nih.gov/40537565/>) · The author abstract and DOI were checked in PubMed.

Kimmons, R., Rosenberg, J. M., Ali, F., & West, R. E. (2026). Trends and topics in educational technology, 2026 edition. *TechTrends, 70*(3), 577–587. [https://doi.org/10.1007/s11528-026-01193-2](<https://doi.org/10.1007/s11528-026-01193-2>)

[Read abstract](<https://link.springer.com/article/10.1007/s11528-026-01193-2>) · DOI route unavailable in this check. The direct Springer article displays the DOI, abstract and full text.

Kirkwood, A., & Price, L. (2014). Technology-enhanced learning and teaching in higher education: What is ‘enhanced’ and how do we know? A critical literature review. *Learning, Media and Technology, 39*(1), 6–36. [https://doi.org/10.1080/17439884.2013.770404](<https://doi.org/10.1080/17439884.2013.770404>)

[Read abstract](<https://researchinnovation.kingston.ac.uk/en/publications/technology-enhanced-learning-and-teaching-in-higher-education-wha-2/>) · DOI access returned HTTP 403 here. Verified the abstract and final issue metadata in Kingston University’s research portal.

Kulik, J. A., & Fletcher, J. D. (2016). Effectiveness of intelligent tutoring systems: A meta-analytic review. *Review of Educational Research, 86*(1), 42–78. [https://doi.org/10.3102/0034654315581420](<https://doi.org/10.3102/0034654315581420>)

[Read abstract](<https://journals.sagepub.com/doi/10.3102/0034654315581420>) · DOI opened the publisher’s abstract. The publisher labels its full article as restricted.

Ma, W., Adesope, O. O., Nesbit, J. C., & Liu, Q. (2014). Intelligent tutoring systems and learning outcomes: A meta-analysis. *Journal of Educational Psychology, 106*(4), 901–918. [https://doi.org/10.1037/a0037123](<https://doi.org/10.1037/a0037123>)

[Read abstract](<https://cs.uky.edu/~sgware/reading/papers/ma2014intelligent.pdf>) · DOI redirected to an inaccessible APA page. Verified the abstract and article content in a university-hosted PDF; the publisher’s supplement confirms the final issue and pages.

Macina, J., Daheim, N., Chowdhury, S., Sinha, T., Kapur, M., Gurevych, I., & Sachan, M. (2023). MathDial: A dialogue tutoring dataset with rich pedagogical properties grounded in math reasoning problems. In H. Bouamor, J. Pino, & K. Bali (Eds.), *Findings of the Association for Computational Linguistics: EMNLP 2023* (pp. 5602–5621). Association for Computational Linguistics. [https://doi.org/10.18653/v1/2023.findings-emnlp.372](<https://doi.org/10.18653/v1/2023.findings-emnlp.372>)

[Read abstract](<https://aclanthology.org/2023.findings-emnlp.372/>) · Direct DOI landing page unavailable here. Verified the abstract, seven authors, editors and page range in ACL Anthology.

Matcha, W., Uzir, N. A., Gašević, D., & Pardo, A. (2020). A systematic review of empirical studies on learning analytics dashboards: A self-regulated learning perspective. *IEEE Transactions on Learning Technologies, 13*(2), 226–245. [https://doi.org/10.1109/TLT.2019.2916802](<https://doi.org/10.1109/TLT.2019.2916802>)

[Read abstract](<https://repository.ub.ac.id/219411/1/A%20Systematic%20Review%20of%20Empirical%20Studies%20on%20Learning%20Analytics%20Dashboards%20A%20Self-Regulated%20Learning%20Perspective.pdf>) · The DOI route prompted browser verification. The repository copy includes the journal abstract.

Means, B., Toyama, Y., Murphy, R., & Baki, M. (2013). The effectiveness of online and blended learning: A meta-analysis of the empirical literature. *Teachers College Record, 115*(3), 1–47. [https://doi.org/10.1177/016146811311500307](<https://doi.org/10.1177/016146811311500307>)

[Read abstract](<https://journals.sagepub.com/doi/10.1177/016146811311500307>) · DOI opened the publisher’s structured abstract.

Messick, S. (1995). Validity of psychological assessment: Validation of inferences from persons’ responses and performances as scientific inquiry into score meaning. *American Psychologist, 50*(9), 741–749. [https://doi.org/10.1037/0003-066X.50.9.741](<https://doi.org/10.1037/0003-066X.50.9.741>)

[Read abstract](<https://openurl.ebsco.com/contentitem/pdh:1996-10004-001>) · DOI reached an inaccessible APA redirect. The PsycINFO abstract opened on EBSCOhost.

Muralidharan, K., Singh, A., & Ganimian, A. J. (2019). Disrupting education? Experimental evidence on technology-aided instruction in India. *American Economic Review, 109*(4), 1426–1460. [https://doi.org/10.1257/aer.20171112](<https://doi.org/10.1257/aer.20171112>)

[Read abstract](<https://alejandroganimian.com/files/20190216_Disrupting_education.pdf>) · DOI confirmed in the publication record. Direct DOI access failed in this check. The author’s manuscript opened with the abstract and full text.

National Foundation for Educational Research. (2024, July 25). *ChatGPT in lesson preparation—A Teacher Choices Trial* (ISRCTN13420346) [Trial registration]. ISRCTN. [https://doi.org/10.1186/ISRCTN13420346](<https://doi.org/10.1186/ISRCTN13420346>)

[Read the registered protocol summary](<https://www.isrctn.com/pdf/13420346>) · DOI and registry HTML access were blocked by a browser check. The registry PDF opened with the protocol summary, sponsor and registration date. The DOI identifies the registry record.

Obeng, M., Antwi, V., Ziadzi, Q. J., Ataakorerkpa, J. K., Dzigbogi, E., & Adokoh, E. (2025). Enhancing conceptual understanding of moment of forces through video simulations and laboratory experiments: A study in a Ghanaian senior high school. *Open Journal of Applied Sciences, 15*(9), 2576–2588. [https://doi.org/10.4236/ojapps.2025.159172](<https://doi.org/10.4236/ojapps.2025.159172>)

[Read abstract](<https://www.scirp.org/journal/paperinformation?paperid=145478>) · DOI resolved to the publisher. Verified the abstract, author byline, issue, pages and full text on the publisher’s site.

Office for National Statistics. (n.d.). *Data linkage and matching policy*. [Official publication](<https://www.ons.gov.uk/aboutus/transparencyandgovernance/datastrategy/datapolicies/datalinkageandmatchingpolicy>)

[Read official guidance or scope](<https://www.ons.gov.uk/aboutus/transparencyandgovernance/datastrategy/datapolicies/datalinkageandmatchingpolicy>) · Official full policy verified. Scope opens the document and section 4 defines precision and recall. No publication date was identified on the page.

Organisation for Economic Co-operation and Development. (2026). *OECD digital education outlook 2026: Exploring effective uses of generative AI in education*. OECD Publishing. [https://doi.org/10.1787/062a7394-en](<https://doi.org/10.1787/062a7394-en>)

[Read the OECD overview](<https://www.oecd.org/en/publications/oecd-digital-education-outlook-2026_062a7394-en.html>) · DOI opened the OECD report overview and findings.

Paulsen, L., & Lindsay, E. (2024). Learning analytics dashboards are increasingly becoming about learning and not just analytics – A systematic review. *Education and Information Technologies, 29*(11), 14279–14308. [https://doi.org/10.1007/s10639-023-12401-4](<https://doi.org/10.1007/s10639-023-12401-4>)

[Read abstract](<https://link.springer.com/article/10.1007/s10639-023-12401-4>) · DOI opened the publisher article. Abstract and full text verified.

Pranata, O. D. (2024). Physics education technology (PhET) as a game-based learning tool: A quasi-experimental study. *Pedagogical Research, 9*(4), Article em0221. [https://doi.org/10.29333/pr/15154](<https://doi.org/10.29333/pr/15154>)

[Read abstract](<https://www.pedagogicalresearch.com/article/physics-education-technology-phet-as-a-game-based-learning-tool-a-quasi-experimental-study-15154>) · DOI opened the publisher’s abstract and citation record, with a full-text PDF link.

Rogers, T., & Feller, A. (2018). Reducing student absences at scale by targeting parents’ misbeliefs. *Nature Human Behaviour, 2*(5), 335–342. [https://doi.org/10.1038/s41562-018-0328-1](<https://doi.org/10.1038/s41562-018-0328-1>)

[Read abstract](<https://ideas.repec.org/a/nat/nathum/v2y2018i5d10.1038_s41562-018-0328-1.html>) · DOI reached a publisher cookie check. The abstract and matching DOI opened on RePEc.

Roschelle, J., Feng, M., Murphy, R. F., & Mason, C. A. (2016). Online mathematics homework increases student achievement. *AERA Open, 2*(4), 1–12. [https://doi.org/10.1177/2332858416673968](<https://doi.org/10.1177/2332858416673968>)

[Read abstract](<https://journals.sagepub.com/doi/10.1177/2332858416673968>) · DOI opened the publisher article. Abstract and full text verified.

Rosenberg, J. M., Veletsianos, G., Romero-Hall, E., & Allen, E. (2025). The accessibility of published research in AERA journals, 2010–2022. *Teachers College Record, 127*(8), 110–118. [https://doi.org/10.1177/01614681251381448](<https://doi.org/10.1177/01614681251381448>)

[Read abstract](<https://journals.sagepub.com/doi/10.1177/01614681251381448>) · DOI route unavailable in this check. The publisher page displays the DOI and abstract; the published full text is restricted there.

Shute, V. J. (2008). Focus on formative feedback. *Review of Educational Research, 78*(1), 153–189. [https://doi.org/10.3102/0034654307313795](<https://doi.org/10.3102/0034654307313795>)

[Read abstract](<https://myweb.fsu.edu/vshute/pdf/shute%202008_b.pdf>) · DOI route timed out here. The university-hosted journal PDF opens with its abstract and DOI.

Soderstrom, N. C., & Bjork, R. A. (2015). Learning versus performance: An integrative review. *Perspectives on Psychological Science, 10*(2), 176–199. [https://doi.org/10.1177/1745691615569000](<https://doi.org/10.1177/1745691615569000>)

[Read abstract](<https://journals.sagepub.com/doi/10.1177/1745691615569000>) · The journal abstract was verified. The DOI resolver was intermittently inaccessible in this check.

Sugai, G., Sprague, J. R., Horner, R. H., & Walker, H. M. (2000). Preventing school violence: The use of office discipline referrals to assess and monitor school-wide discipline interventions. *Journal of Emotional and Behavioral Disorders, 8*(2), 94–101. [https://doi.org/10.1177/106342660000800205](<https://doi.org/10.1177/106342660000800205>)

[Read abstract](<https://www.researchgate.net/publication/247785218_Preventing_School_Violence_The_Use_of_Office_Discipline_Referrals_to_Assess_and_Monitor_School-Wide_Discipline_Interventions>) · The publisher’s abstract and DOI were verified, although the publisher timed out on a repeat direct check. The reading copy reproduces the same abstract and DOI.

User Research Community. (2018, August 6). *Usability benchmarking a website or whole service*. GOV.UK Service Manual. [Official publication](<https://www.gov.uk/service-manual/measuring-success/usability-benchmarking-a-website-or-whole-service>)

[Read official guidance or scope](<https://www.gov.uk/service-manual/measuring-success/usability-benchmarking-a-website-or-whole-service>) · Official full practice guide verified, with the introduction, task selection and measures available on the same page.

Vickers, A. J., & Altman, D. G. (2001). Statistics notes: Analysing controlled trials with baseline and follow up measurements. *BMJ, 323*(7321), 1123–1124. [https://doi.org/10.1136/bmj.323.7321.1123](<https://doi.org/10.1136/bmj.323.7321.1123>)

[Read the two-page statistics note](<https://bpb-us-w2.wpmucdn.com/sites.umassd.edu/dist/f/1316/files/2023/01/Analysing-controlled-trials-with-baseline-and-follow-up-measurements.pdf>) · DOI access returned HTTP 403 here. The two-page Statistics Notes article has no separate abstract. Verified its opening, ANCOVA worked example and full text in the journal PDF.

Vigo, M., Brown, J., & Conway, V. (2013). Benchmarking web accessibility evaluation tools: Measuring the harm of sole reliance on automated tests. In *Proceedings of the 10th International Cross-Disciplinary Conference on Web Accessibility* (Article 1, pp. 1–10). Association for Computing Machinery. [https://doi.org/10.1145/2461121.2461124](<https://doi.org/10.1145/2461121.2461124>)

[Read abstract](<https://www.researchgate.net/publication/262352732_Benchmarking_web_accessibility_evaluation_tools_Measuring_the_harm_of_sole_reliance_on_automated_tests>) · DOI access returned HTTP 403 here. Verified the authors’ abstract and the paper text via the public ResearchGate copy.

Winters, R. M., Tomlinson, B. J., Walker, B. N., & Moore, E. B. (2019). Sonic interaction design for science education. *Ergonomics in Design: The Quarterly of Human Factors Applications, 27*(1), 5–10. [https://doi.org/10.1177/1064804618797399](<https://doi.org/10.1177/1064804618797399>)

[Read abstract](<https://journals.sagepub.com/doi/10.1177/1064804618797399>) · DOI confirmed in the publisher record. Direct resolver access failed in this check. The publisher’s article URL opened the abstract and full text.

Wisniewski, B., Zierer, K., & Hattie, J. (2020). The power of feedback revisited: A meta-analysis of educational feedback research. *Frontiers in Psychology, 10*, Article 3087. [https://doi.org/10.3389/fpsyg.2019.03087](<https://doi.org/10.3389/fpsyg.2019.03087>)

[Read abstract](<https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2019.03087/full>) · DOI opened the publisher article. Abstract and full text verified. The publication date is 22 January 2020.

Wood, S. G., Moxley, J. H., Tighe, E. L., & Wagner, R. K. (2018). Does use of text-to-speech and related read-aloud tools improve reading comprehension for students with reading disabilities? A meta-analysis. *Journal of Learning Disabilities, 51*(1), 73–84. [https://doi.org/10.1177/0022219416688170](<https://doi.org/10.1177/0022219416688170>)

[Read abstract](<https://pmc.ncbi.nlm.nih.gov/articles/PMC5494021/>) · DOI opened the publisher article. Abstract and public author manuscript verified.

Yuan, M., & Recker, M. (2015). Not all rubrics are equal: A review of rubrics for evaluating the quality of open educational resources. *The International Review of Research in Open and Distributed Learning, 16*(5), 16–38. [https://doi.org/10.19173/irrodl.v16i5.2389](<https://doi.org/10.19173/irrodl.v16i5.2389>)

[Read abstract](<https://www.irrodl.org/index.php/irrodl/article/view/2389>) · Direct DOI landing page unavailable here. Read the abstract on the journal’s article page and verified pagination in the Érudit PDF.


[read-0]: <https://assets.publishing.service.gov.uk/media/6a3bcccf4c7605ab56723915/Assessment_of_the_education_technology_market_in_England_-_June_2026.pdf#page=6>
[read-1]: <https://assets.publishing.service.gov.uk/media/692834a6ce50d215cae9610e/Technology_in_schools_survey_2024_to_2025_research_report.pdf#page=14>
[read-2]: <https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/06/ico-statement-on-edtech-examined-report/>
[read-3]: <https://assets.publishing.service.gov.uk/media/6ab2859bfceb6fb3a6500fe2/EdTech_Evidence_Board_Report_September_2026.pdf#page=3>
[read-4]: <https://www.povertyactionlab.org/sites/default/files/research-paper/NBER-23744-EdTech-Review.pdf>
[read-5]: <https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework>
[read-6]: <https://www.ons.gov.uk/aboutus/transparencyandgovernance/datastrategy/datapolicies/datalinkageandmatchingpolicy>
[read-7]: <https://www.gov.uk/service-manual/measuring-success/usability-benchmarking-a-website-or-whole-service>
[read-8]: <https://www.kasperhornbaek.dk/papers/IJHCS2006_MeasuringUsability.pdf>
[read-9]: <https://www.iso.org/standard/91029.html>
[read-10]: <https://www.gov.uk/service-manual/helping-people-to-use-your-service/testing-for-accessibility>
[read-11]: <https://bpb-us-w2.wpmucdn.com/sites.umassd.edu/dist/f/1316/files/2023/01/Analysing-controlled-trials-with-baseline-and-follow-up-measurements.pdf>
[read-12]: <https://www.gov.uk/government/publications/the-magenta-book/magenta-book-central-government-guidance-on-evaluation-html#executive-summary>
[read-13]: <https://journals.sagepub.com/doi/10.1177/1745691615569000>
[read-14]: <https://pubmed.ncbi.nlm.nih.gov/20804289/>
[read-15]: <https://researchinnovation.kingston.ac.uk/en/publications/technology-enhanced-learning-and-teaching-in-higher-education-wha-2/>
[read-16]: <https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges/filtering-and-monitoring-core-standard>
[read-17]: <https://www.irrodl.org/index.php/irrodl/article/view/2389>
[read-18]: <https://journals.aps.org/prper/abstract/10.1103/PhysRevPhysEducRes.18.010148>
[read-19]: <https://www.gov.uk/guidance/data-protection-in-schools/sharing-personal-data>
[read-20]: <https://journals.sagepub.com/doi/10.1177/1064804618797399>
[read-21]: <https://www.pedagogicalresearch.com/article/physics-education-technology-phet-as-a-game-based-learning-tool-a-quasi-experimental-study-15154>
[read-22]: <https://pdf.retrievalpractice.org/transfer/Barnett_Ceci_2002.pdf>
[read-23]: <https://journals.sagepub.com/doi/10.3102/0034654315582065>
[read-24]: <https://pmc.ncbi.nlm.nih.gov/articles/PMC2540489>
[read-25]: <https://link.springer.com/article/10.1007/s40593-021-00285-9>
[read-26]: <https://www.jite.org/documents/Vol12/JITEv12ResearchP001-032Babu1185.pdf>
[read-27]: <https://www.gla.ac.uk/t4/learningandteaching/files/PGCTHE/BlackandWiliam1998.pdf>
[read-28]: <https://journals.sagepub.com/doi/10.1177/2332858416673968>
[read-29]: <https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards>
[read-30]: <https://www.pnas.org/doi/10.1073/pnas.2422633122>
[read-31]: <https://myweb.fsu.edu/vshute/pdf/shute%202008_b.pdf>
[read-32]: <https://www.gov.uk/guidance/data-protection-in-schools>
[read-33]: <https://www.ndss-symposium.org/ndss-paper/analysing-privacy-risks-in-childrens-educational-apps-in-australia/>
[read-34]: <https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges/digital-accessibility>
[read-35]: <https://pmc.ncbi.nlm.nih.gov/articles/PMC5494021/>
[read-36]: <https://openurl.ebsco.com/contentitem/pdh:1996-10004-001>
[read-37]: <https://journals.sagepub.com/doi/10.1177/016146811311500307>
[read-38]: <https://link.springer.com/chapter/10.1007/978-3-319-93843-1_12>
[read-39]: <https://www.isrctn.com/pdf/13420346>
[read-40]: <https://www.oecd.org/en/publications/oecd-digital-education-outlook-2026_062a7394-en.html>
[read-41]: <https://assets.publishing.service.gov.uk/media/6a4f9ec6a6586e258d371bd0/Working_together_to_improve_school_attendance_2026.pdf>
[read-42]: <https://explore-education-statistics.service.gov.uk/methodology/pupil-absence-statistics-methodology>
[read-43]: <https://ideas.repec.org/a/nat/nathum/v2y2018i5d10.1038_s41562-018-0328-1.html>
[read-44]: <https://assets.publishing.service.gov.uk/media/6afb3830ba92e447920a6559/Keeping_children_safe_in_education_2026.pdf>
[read-45]: <https://www.ojp.gov/ncjrs/virtual-library/abstracts/effectiveness-say-something-anonymous-reporting-system-preventing>
[read-46]: <https://www.researchgate.net/publication/247785218_Preventing_School_Violence_The_Use_of_Office_Discipline_Referrals_to_Assess_and_Monitor_School-Wide_Discipline_Interventions>
[read-47]: <https://pmc.ncbi.nlm.nih.gov/articles/PMC3483890/>
[read-48]: <https://www.gov.uk/government/publications/joined-up-data-in-government-the-future-of-data-linking-methods/quality-assessment-in-data-linkage>
[read-49]: <https://aclanthology.org/2026.findings-emnlp.1917/>
[read-50]: <https://www.researchgate.net/publication/262352732_Benchmarking_web_accessibility_evaluation_tools_Measuring_the_harm_of_sole_reliance_on_automated_tests>
[read-51]: <https://pmc.ncbi.nlm.nih.gov/articles/PMC2550545/>
[read-52]: <https://aclanthology.org/2023.findings-emnlp.372/>
[read-53]: <https://www.gov.uk/government/publications/national-curriculum-in-england-science-programmes-of-study/national-curriculum-in-england-science-programmes-of-study>
[read-54]: <https://www.scirp.org/journal/paperinformation?paperid=145478>
[read-55]: <https://researchportal.hkr.se/en/publications/the-use-of-scoring-rubrics-reliability-validity-and-educational-c-2/>
[read-56]: <https://cs.uky.edu/~sgware/reading/papers/ma2014intelligent.pdf>
[read-57]: <https://journals.sagepub.com/doi/10.3102/0034654315581420>
[read-58]: <https://alejandroganimian.com/files/20190216_Disrupting_education.pdf>
[read-59]: <https://pubmed.ncbi.nlm.nih.gov/40537565/>
[read-60]: <https://epub.ub.uni-muenchen.de/84380/1/1-s2.0-S0360131520300968-main.pdf>
[read-61]: <https://journals.sagepub.com/doi/10.3102/0034654320933544>
[read-62]: <https://assets.publishing.service.gov.uk/media/69396067cfacd5e888491d13/approaches-to-developing-the-education-techology-edtech-impact-testbed-scoping-report.pdf>
[read-63]: <https://repository.ub.ac.id/219411/1/A%20Systematic%20Review%20of%20Empirical%20Studies%20on%20Learning%20Analytics%20Dashboards%20A%20Self-Regulated%20Learning%20Perspective.pdf>
[read-64]: <https://link.springer.com/article/10.1007/s10639-023-12401-4>
[read-65]: <https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2019.03087/full>
[read-66]: <https://journals.sagepub.com/doi/10.1002/cl2.1143>
[read-67]: <https://hci-studies.org/methods-and-measures/downloads/SUS_Brooke1996.pdf>
[read-68]: <https://explore.openaire.eu/search/publication?pid=10.1080%2F10447310802205776>
[read-69]: <https://link.springer.com/article/10.1007/s11528-026-01193-2>
[read-70]: <https://journals.sagepub.com/doi/10.1177/01614681251381448>
