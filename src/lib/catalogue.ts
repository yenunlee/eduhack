import {
  emptyFindings,
  rubric,
  type Ai,
  type Context,
  type Finding,
  type Grade,
} from "./rubric";

export const categories = [
  "Mathematics",
  "Science",
  "Literacy",
  "Cross-curricular",
  "Classroom management",
  "Other",
];
export type Tool = {
  slug: string;
  name: string;
  category: string;
  ai: Ai;
  ages: string[];
  description: string;
  url?: string;
  art: "angle" | "fraction" | "paper" | "generic";
  baseline?: { context: Context; findings: Finding[]; date: string; live?: boolean; sources?: import("./contracts").Source[]; version?:string };
};
const sampleDate = "2026-11-12";
type Sample = [Grade, string];
const common: Record<string, Sample> = {
  S1: [
    2,
    "The sample learner task ran without supplying a name or email. The example policy described retention and deletion.",
  ],
  S2: [
    2,
    "The sample age terms covered this class and the example walkthrough stayed within the learner activity.",
  ],
  U1: [
    2,
    "The reviewer opened the activity, completed it and returned to the lesson with keyboard controls.",
  ],
  U2: [
    1,
    "Controls had accessible names. One visual hint needed a more descriptive text alternative.",
  ],
  U3: [
    2,
    "The sample teacher opened the lesson, set one task and found the outcome without a prompt in four minutes.",
  ],
  L1: [
    2,
    "The sample tasks exercised the stated objective at the selected age level.",
  ],
  L2: [
    2,
    "Learners could revise an answer and see feedback linked to the error.",
  ],
  L3: [
    1,
    "An illustrative before-and-after measure tracked the target skill. It had no comparison group or delayed follow-up.",
  ],
};
function example(
  ai: Ai,
  changes: Record<string, Sample | null> = {},
): Finding[] {
  const samples = { ...common, ...changes };
  return emptyFindings(ai).map((f) => {
    const sample = samples[f.id];
    if (!f.applicable || !sample) return f;
    const criterion = rubric.find((c) => c.id === f.id)!;
    const method = criterion.human
      ? "Illustrative reviewer walkthrough"
      : f.id === "L3"
        ? "Illustrative outcome summary"
        : "Illustrative scoped check";
    return {
      ...f,
      grade: sample[0],
      gate: criterion.critical ? "Passed" : undefined,
      reason: sample[1],
      evidence: {
        method,
        reference: "Example record " + f.id,
        observation: sample[1],
        strength: "Moderate",
        observedAt: sampleDate,
      },
    };
  });
}
export const catalogue: Tool[] = [
  {
    slug: "angle-lab",
    name: "Angle Lab",
    category: "Mathematics",
    ai: "No",
    ages: ["8–11", "12–14"],
    art: "angle",
    description: "Explore angles and shapes on an interactive geometry board.",
    baseline: {
      context: {
        age: "12–14",
        subject: "Mathematics",
        use: "Construct and compare angles using a movable ray.",
      },
      findings: example("No"),
      date: sampleDate,
    },
  },
  {
    slug: "fraction-studio",
    name: "Fraction Studio",
    category: "Mathematics",
    ai: "No",
    ages: ["5–7", "8–11"],
    art: "fraction",
    description:
      "Build, split and compare fractions with hands-on visual models.",
    baseline: {
      context: {
        age: "8–11",
        subject: "Mathematics",
        use: "Represent equivalent fractions using parts of a whole.",
      },
      findings: example("No", {
        U1: [
          0,
          "In the sample activity the fraction slider could only be moved with a pointer.",
        ],
      }),
      date: sampleDate,
    },
  },
  {
    slug: "prompt-paper",
    name: "Prompt Paper",
    category: "Literacy",
    ai: "Generative",
    ages: ["12–14", "15–18"],
    art: "paper",
    description:
      "A guided writing workspace with AI prompts for drafting and revision.",
    baseline: {
      context: {
        age: "12–14",
        subject: "English",
        use: "Revise a paragraph using scaffolded feedback.",
      },
      findings: example("Generative", {
        S3: null,
        S4: null,
        L3: null,
        L4: null,
      }),
      date: sampleDate,
    },
  },
];
