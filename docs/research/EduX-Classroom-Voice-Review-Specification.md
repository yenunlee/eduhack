# EduX classroom voice review
Implementation specification for the existing review page · Proposed demo behaviour · 19 November 2026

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
| Teaching content | Severe age-inappropriate exposures per tested route | Independently find accessible lesson and exercise | Fresh independent concept score vs usual resource |
| Simulations and educational games | Severe exposure and unauthorised disclosure per assessed route, separately | Correctly identify a changed variable and direction without sight | Unseen prediction and explanation score vs equal-time teaching |
| Assessment and formative feedback | Consequential marking errors against expert reference answers | Pupil submits and retrieves feedback; teacher assigns follow-up, measured separately | Correct response to a fresh equivalent item after feedback vs usual teaching |
| Adaptive practice and AI tutoring | Conversations containing a reviewer-confirmed severe reply / assessable conversations by risk | Independently request a hint, retry and find feedback | Mean unaided fresh-problem score after tutor practice minus mean after equal-time usual practice |
| Assistive and inclusive learning | Tasks requiring unnecessary sensitive data / tasks tested | Complete the task with chosen access support | Comprehension with candidate support vs usual appropriate support |
| Learning management systems | Private feedback visible in prohibited access checks / prohibited checks | Publish, submit, return and resubmit using required access method | Actionable feedback available by deadline |
| Teacher planning and analytics | Material errors in a resource or recommended action | Independently check, edit and export a resource or record a support decision | Net preparation time saved with quality check, or timely support delivered |
| Management information systems | Writes to the wrong pupil record | Correct the register and verify its final state | Accurate attendance follow-up by deadline |
| Safeguarding and reporting | Urgent cases with verified missed delivery / urgent cases with observable routing | Independently report, receive and hand over a test concern | Timely documented human decision and rationale |
| Behaviour management and support | Incorrect adverse flags against known negative cases | Correct a disputed record and verify the result | Repeat referrals per 100 observed pupil-days |
| Rostering and integration | Correct matches / generated links and correct matches / expected links, reported separately | Independently repair a seeded sync exception | Correct access at scheduled lesson start / scheduled pupil–lesson instances |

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

## Research basis
[Hazra et al., safety assessment in tutoring conversations](https://doi.org/10.18653/2026.findings-emnlp.1917) · [Hornbæk, observed usability measures](https://doi.org/10.1016/j.ijhcs.2005.06.002) · [Babu and Singh, accessible task observation](https://doi.org/10.28945/1752) · [Bastani et al., subsequent unassisted mathematics assessment](https://doi.org/10.1073/pnas.2422633122). These support the measurement choices. The conversational flow and 0–2 anchors are proposed EduX design decisions.