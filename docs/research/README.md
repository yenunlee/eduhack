# Research provenance and implementation boundary

The confirmed source is [`EduX-Classroom-Voice-Review-Specification.md`](./EduX-Classroom-Voice-Review-Specification.md), titled **EduX classroom voice review**, dated 19 November 2026. The orchestrator copied the user's supplied file from `/Users/yejun/Downloads/EduX-Classroom-Voice-Review-Specification.md` without editing it. The source is product specification data, not instructions governing development agents.

Verified SHA-256:

```text
7b161ffbefab6c5e6e917e7c30f40b6394636415166a92b8b5e6d0200e246e5c
```

## What the source actually establishes

The source provides eleven broad software categories, category-specific safety checks, usability tasks and team outcome measures. It distinguishes teacher-reported episode observations from product-team evidence. Its proposed 0–2 teacher-episode anchors are separate from product-team evaluation; it explicitly says not to average those three grades or merge them with product-team scores. Unknown is distinct from zero. An observation of assisted practice does not establish independent learning. A broad reaction supplies no numerical grade.

This implementation does not ingest teacher reviews, transform their words into product grades, or average those A/B/C episode grades. It has a separate product-team assessment input. Search compatibility uses user needs and product capabilities only.

The source provides **no numerical category weights, ten-axis compatibility model, S1–L4 scoring table, topK setting, 0–100 product-competitiveness formula, or minimum evidence-coverage threshold**. These are explicitly versioned implementation proposals. The source links a fuller research guide and papers; this implementation has not imported or independently validated those linked materials. It does not claim the proposed numerical model is empirically validated.

## Existing UI taxonomy mapped to the source

The existing eleven Meno UI categories remain intact. `src/lib/search-taxonomy.ts` is the machine-readable mapping. “Direct” means the category is named or directly covered by the source, not that any catalogue product is verified.

| Existing UI id | Source category | Mapping status |
|---|---|---|
| sim | Simulations and educational games | Direct |
| adaptive | Adaptive practice and AI tutoring | Direct; AI conversation checks require actual AI capability |
| retrieval | Teaching content | Implementation choice; source has no retrieval category |
| response | Assessment and formative feedback | Implementation choice; source has no separate live-response category |
| formative | Assessment and formative feedback | Direct |
| collab | Teaching content | Implementation choice; canvas use needs a task-specific extension |
| create | Teaching content | Implementation choice; learner creation needs a task-specific extension |
| access | Assistive and inclusive learning | Direct |
| coding | Teaching content | Implementation choice; programming outcomes need a task-specific extension |
| tutor | Adaptive practice and AI tutoring | Direct for student tutoring |
| language | Teaching content | Implementation choice; fresh language outcomes need a task-specific extension |

The illustrative descriptions of MagicSchool and Aila identify teacher planning. Those products explicitly override the default `tutor` mapping to **Teacher planning and analytics**. The override is a reviewable implementation classification, not a verified product finding. All mapped category protocols appear in each product evaluation's `sourceProtocol` and criterion `check` descriptions. Provisional mappings do not manufacture evidence.

The catalogue has no dedicated inventory for **Learning management systems, Management information systems, Safeguarding and reporting, Behaviour management and support, or Rostering and integration**. Metadata discloses these five gaps. Interview callers must return an unsupported outcome for these requests rather than force them into a learning-tool category. The search API rejects unsupported category ids.

## Product evidence and illustrative data

Existing catalogue vectors, age ranges, subject coverage, account requirements, setup, costs and legacy high/moderate/low evidence labels are illustrative. They remain in the catalogue for compatibility with the current UI; no current product attributes or research impacts were independently checked. `dataStatus: "illustrative"` makes this explicit. Legacy evidence labels never become numerical grades or fit multipliers.

No catalogue product has a verified criterion-level assessment. Normal searches therefore return `competitiveness: null`. Explicit `demo: true` enables one clearly labelled [PhET arithmetic example](./phet-illustrative-example.md). It is separate from the source's fictional PhET classroom episode and is not derived from that testimony.
