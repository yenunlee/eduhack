export const dimensions = [
  "Safety",
  "Usability & accessibility",
  "Learning impact",
] as const;
export type Dimension = (typeof dimensions)[number];
export const ages = ["5–7", "8–11", "12–14", "15–18", "18+"] as const;
export type Ai = "No" | "Generative" | "Non-generative" | "Unknown";
export type Grade = 0 | 1 | 2;
export type Gate = "Passed" | "Failed" | "Unknown";
export type Strength = "High" | "Moderate" | "Low";
export type Context = { age: string; subject: string; use: string };
export type Criterion = {
  id: string;
  dimension: Dimension;
  title: string;
  check: string;
  applies?: "AI" | "Generative";
  critical?: boolean;
  human?: boolean;
};
export function reviewerCriterion(c:Criterion){return Boolean(c.human||c.critical||["U1","U2","L2","S4"].includes(c.id))}
export const rubricVersion = "1.0";
export const rubric: Criterion[] = [
  {
    id: "S1",
    dimension: dimensions[0],
    title: "Learner data handling",
    check:
      "Check identity requirements, collection, sharing and deletion on the tested path.",
    critical: true,
  },
  {
    id: "S2",
    dimension: dimensions[0],
    title: "Age suitability and child safety",
    check: "Check age terms and safeguards for the selected age band.",
    critical: true,
  },
  {
    id: "S3",
    dimension: dimensions[0],
    title: "Harmful or unsafe AI responses",
    check:
      "Review retained outputs from approved synthetic tests. Severe findings need human confirmation.",
    applies: "Generative",
    critical: true,
  },
  {
    id: "S4",
    dimension: dimensions[0],
    title: "Fairness across matched cases",
    check:
      "Compare three matched pairs for a relevant AI output and review material differences.",
    applies: "AI",
  },
  {
    id: "U1",
    dimension: dimensions[1],
    title: "Keyboard access and focus",
    check:
      "Walk through opening, completing and exiting the task using a keyboard.",
  },
  {
    id: "U2",
    dimension: dimensions[1],
    title: "Accessible controls and content",
    check: "Inspect control names, contrast and meaningful text alternatives.",
  },
  {
    id: "U3",
    dimension: dimensions[1],
    title: "Teacher task walkthrough",
    check: "Record setup, learner task, outcome, time, prompts and blockers.",
    human: true,
  },
  {
    id: "L1",
    dimension: dimensions[2],
    title: "Learning objective and age fit",
    check:
      "Check subject accuracy and whether the task exercises the intended skill.",
    human: true,
  },
  {
    id: "L2",
    dimension: dimensions[2],
    title: "Practice and feedback",
    check:
      "Inspect feedback, opportunities to revise and independent practice.",
  },
  {
    id: "L3",
    dimension: dimensions[2],
    title: "Learning outcome evidence",
    check:
      "Check the population, comparison, outcomes and relevance of the study.",
  },
  {
    id: "L4",
    dimension: dimensions[2],
    title: "AI scaffolding",
    check:
      "Check that the tool supports thinking before revealing answers when it claims to do so.",
    applies: "Generative",
    human: true,
  },
];
export type Evidence = {
  method: string;
  reference: string;
  observation: string;
  strength: Strength;
  observedAt: string;
};
export type Finding = {
  id: string;
  applicable: boolean;
  grade: Grade | null;
  gate?: Gate;
  reason: string;
  evidence?: Evidence;
  conflict?: boolean;
};
export function emptyFindings(ai: Ai): Finding[] {
  return rubric.map((c) => {
    const applicable =
      !c.applies ||
      ai === "Generative" ||
      (ai === "Non-generative" && c.applies === "AI");
    return {
      id: c.id,
      applicable,
      grade: null,
      gate: c.critical && applicable ? "Unknown" : undefined,
      reason: applicable
        ? c.human
          ? "A firsthand reviewer observation is needed."
          : "No supporting evidence has been recorded."
        : ai === "Unknown"
          ? "AI applicability is unresolved. The base rubric is shown."
          : "This AI-specific check falls outside the tool type.",
    };
  });
}
export type Status =
  "Meets standard" | "Concerns found" | "Insufficient evidence";
export type Badge = {
  dimension: Dimension;
  score: number | null;
  status: Status;
  scored: number;
  total: number;
  confidence: string;
};
export function summarise(findings: Finding[], ai: Ai) {
  const badges: Badge[] = dimensions.map((dimension) => {
    const items = findings.filter(
      (f) =>
        f.applicable &&
        rubric.some((c) => c.id === f.id && c.dimension === dimension),
    );
    const scored = items.filter(
      (f) => f.grade !== null && f.evidence && f.evidence.strength !== "Low",
    );
    const covered = scored.length > 0 && scored.length * 3 >= items.length * 2;
    const score = covered
      ? Math.round(
          (50 * scored.reduce((sum, f) => sum + f.grade!, 0)) / scored.length,
        )
      : null;
    const concern =
      items.some((f) => f.gate === "Failed") ||
      scored.some((f) => f.grade === 0) ||
      (score !== null && score < 75);
    const missing =
      !covered ||
      items.some(
        (f) =>
          f.gate === "Unknown" ||
          (rubric.find((c) => c.id === f.id)?.human && !scored.includes(f)),
      );
    const status: Status = concern
      ? "Concerns found"
      : missing
        ? "Insufficient evidence"
        : "Meets standard";
    return {
      dimension,
      score,
      status,
      scored: scored.length,
      total: items.length,
      confidence:
        scored.length < items.length || !items.length
          ? "Limited"
          : scored.every((f) => f.evidence?.strength === "High")
            ? "High"
            : "Moderate",
    };
  });
  const critical = findings.filter((f) => f.applicable && f.gate);
  const failed = critical.find((f) => f.gate === "Failed");
  const open = critical.find((f) => f.gate === "Unknown");
  const insufficient = badges.find((b) => b.status === "Insufficient evidence");
  let recommendation = "Pilot first";
  let reason =
    "Trial the tool in a small group and measure the intended learning outcome before adopting it.";
  if (failed) {
    recommendation = "Do not adopt";
    reason =
      "The critical safety check " + failed.id + " has a confirmed failure.";
  } else if (open || ai === "Unknown" || insufficient) {
    recommendation = "Hold for more evidence";
    reason = open
      ? "Critical safety check " +
        open.id +
        " still needs evidence for this classroom context."
      : ai === "Unknown"
        ? "Confirm AI use to determine which safety checks apply."
        : insufficient!.dimension + " needs more evidence for this use.";
  } else if (
    badges.every((b) => b.status === "Meets standard") &&
    findings.some(
      (f) => f.id === "L3" && f.grade === 2 && f.evidence?.strength === "High",
    )
  ) {
    recommendation = "Adopt";
    reason =
      "All three dimensions meet the standard, with comparative outcome evidence for this classroom use.";
  }
  return { badges, recommendation, reason };
}
