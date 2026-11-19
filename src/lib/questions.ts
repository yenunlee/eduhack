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
