import type { Dim } from "./dimensions";

export interface Prompt {
  id: string;
  text: string;
  hint: string;
  /** How the question frames the answer: multipliers on detected signals. */
  lens: Partial<Record<Dim, number>> & { all?: number };
}

/** The six Maieutic prompts. Open questions; the mapping happens afterwards. */
export const PROMPTS: Prompt[] = [
  {
    id: "room",
    text: "Tell me about your classroom. Who’s in the room?",
    hint: "Age, subject, how many. Whatever comes to mind first.",
    lens: { all: 0.6 },
  },
  {
    id: "stuck",
    text: "Where does learning get stuck?",
    hint: "The moment in a lesson you wish went differently.",
    lens: { all: 1.2 },
  },
  {
    id: "good",
    text: "When a lesson goes well, what does it look like?",
    hint: "Quiet practice, loud debate, hands on, heads down.",
    lens: { all: 1 },
  },
  {
    id: "drive",
    text: "Who should be driving: you, or them?",
    hint: "How much you steer, and how much they explore.",
    lens: { all: 1, inquiry: 1.2, adaptivity: 1.2, insight: 1.25, scaffold: 1.2 },
  },
  {
    id: "behind",
    text: "Is anyone at risk of being left behind?",
    hint: "Reading levels, language, attention, access.",
    lens: { all: 1, access: 1.35, adaptivity: 1.2 },
  },
  {
    id: "abandon",
    text: "What would make you abandon a tool after a week?",
    hint: "Logins, devices, set-up time, data, AI. Be honest.",
    lens: { all: 0.5 },
  },
];

/** Scripted answers for the demo autopilot (press D in the dialogue, or open with ?demo). */
export const DEMO_ANSWERS = [
  "I teach year nine physics. About thirty students, mixed ability, at a state school in London.",
  "Forces and motion. They can recite the formulas, but they don’t really get why a heavier object doesn’t fall faster. The misconception just sticks.",
  "When it goes well they’re experimenting. Predicting what will happen, arguing about it in pairs, and then testing it.",
  "I want them exploring, but I need to see who actually understands it so I can step in.",
  "A few have dyslexia, and two are still learning English, so reading-heavy tools lose them fast.",
  "Endless logins. And I don’t want an AI that just gives them the answers.",
];

/**
 * The follow-up round, opened from the evaluation when something is off. The hint shows what
 * Meno heard, so the teacher has something to correct.
 */
export const FOLLOW_UP_PROMPTS = ["What did I get wrong?", "What else should I know?"];

/** What the autopilot says if asked to talk it through (moves the demo class to retrieval practice). */
export const DEMO_FOLLOW_UPS = [
  "Close, but they're year eight. And it's less about experiments; I mostly need them to remember the key facts for the exam.",
];

/**
 * Explicit scripted demo (D-056): four answers about a fictional class, each answering a question
 * that follows on from the one before. The scripted provider quotes them as evidence, so they must
 * stay word for word what the autopilot says.
 */
export const INTERVIEW_DEMO_ANSWERS = [
  "I teach science to 12 to 14 year olds.",
  "I want them to predict what will happen, then test their ideas themselves.",
  "They should get a hint that nudges them along, not the answer.",
  "We share a set of laptops, and it has to be free.",
] as const;

/** What the autopilot says when the teacher reopens the scripted demo with Talk it through. */
export const INTERVIEW_DEMO_FOLLOW_UP = "Nothing big. Mostly I want them testing ideas for themselves.";

/** How far through the script some answers are: scripted answers count in order, anything else is ignored. */
export function demoStep(answers: readonly string[]): number {
  let step = 0;
  for (const a of answers) if (step < INTERVIEW_DEMO_ANSWERS.length && a.trim() === INTERVIEW_DEMO_ANSWERS[step]) step++;
  return step;
}

/**
 * The answer the scripted demo needs next: the next of the four, then the follow-up. The demo only
 * advances on its own words, so Next and the autopilot always send this, never a half-typed draft (D-061).
 */
export function demoAnswerFor(answers: readonly string[]): string {
  const step = demoStep(answers);
  return step < INTERVIEW_DEMO_ANSWERS.length ? INTERVIEW_DEMO_ANSWERS[step] : INTERVIEW_DEMO_FOLLOW_UP;
}
