import type { Vec } from "./dimensions";
import type { ProductReview } from "./product-evaluation";

/**
 * Illustrative catalogue. Tool names are real products; their fit vectors,
 * evidence levels and attributes are v0 placeholders for the demo and are
 * labelled as illustrative wherever they are shown.
 */
export type CategoryId =
  | "sim"
  | "adaptive"
  | "retrieval"
  | "response"
  | "formative"
  | "collab"
  | "create"
  | "access"
  | "coding"
  | "tutor"
  | "language";

export interface Category {
  id: CategoryId;
  name: string;
  /** Plural noun phrase used in sentences. */
  phrase: string;
  blurb: string;
}

export const CATEGORIES: Record<CategoryId, Category> = {
  sim: { id: "sim", name: "Interactive simulations", phrase: "interactive simulations", blurb: "Manipulable models where learners predict, test and see an idea behave." },
  adaptive: { id: "adaptive", name: "Adaptive practice", phrase: "adaptive practice platforms", blurb: "Practice that adjusts difficulty and pacing to each learner." },
  retrieval: { id: "retrieval", name: "Retrieval & spaced practice", phrase: "retrieval practice tools", blurb: "Low-stakes recall, spaced over time, so knowledge sticks." },
  response: { id: "response", name: "Live quizzing & response", phrase: "live response tools", blurb: "Whole-class questions that turn a lesson into a quick, shared game." },
  formative: { id: "formative", name: "Formative assessment", phrase: "formative assessment tools", blurb: "Checks for understanding that show the teacher who needs what, now." },
  collab: { id: "collab", name: "Collaborative canvases", phrase: "collaborative canvases", blurb: "Shared spaces where ideas are posted, sorted and argued over." },
  create: { id: "create", name: "Creation studios", phrase: "creation studios", blurb: "Tools for making books, posters, films and media." },
  access: { id: "access", name: "Reading & access support", phrase: "reading and access supports", blurb: "Text-to-speech, focus and language support that widen who can take part." },
  coding: { id: "coding", name: "Coding & physical computing", phrase: "coding environments", blurb: "Programming and hardware that make abstract ideas tangible." },
  tutor: { id: "tutor", name: "AI tutors & assistants", phrase: "AI tutors and assistants", blurb: "Generative AI that tutors students or drafts materials for teachers." },
  language: { id: "language", name: "Language learning", phrase: "language learning apps", blurb: "Vocabulary and grammar practice for modern foreign languages." },
};

export type Evidence = "high" | "moderate" | "low";
export type Subject =
  | "any"
  | "science"
  | "maths"
  | "english"
  | "languages"
  | "computing"
  | "humanities"
  | "arts";

export interface Tool {
  id: string;
  name: string;
  category: CategoryId;
  ages: [number, number];
  subjects: Subject[];
  /** [practice, feedback, inquiry, adaptivity, collaboration, play, insight, access, scaffold, creation] */
  vector: Vec;
  evidence: Evidence;
  generativeAI: boolean;
  studentAccounts: "none" | "optional" | "required";
  setup: "light" | "heavy";
  cost: "free" | "freemium" | "paid";
  line: string;
  /** Explicitly unknown facts override legacy display fields; never infer a pass. */
  unknownAttributes?: ("ages" | "subjects" | "generativeAI" | "studentAccounts" | "setup" | "cost")[];
  supportsSharedDevices?: boolean;
  privacyApproved?: boolean;
  /** Includes non-generative AI/adaptive decisions; independent of UI category. */
  aiDecisionMaking?: boolean;
  evaluation?: ProductReview;
  dataStatus?: "illustrative" | "reviewed";
}

type Row = [
  id: string,
  name: string,
  category: CategoryId,
  ages: [number, number],
  subjects: Subject[],
  vector: Vec,
  evidence: Evidence,
  generativeAI: boolean,
  studentAccounts: Tool["studentAccounts"],
  setup: Tool["setup"],
  cost: Tool["cost"],
  line: string,
];

// prettier-ignore
const rows: Row[] = [
  // vector: prac feed inq  adap coll play ins  acc  scaf make
  ["phet", "PhET Interactive Simulations", "sim", [8, 18], ["science", "maths"], [0.2, 0.6, 1.0, 0.2, 0.5, 0.4, 0.3, 0.7, 0.5, 0.2], "high", false, "none", "light", "free", "Research-designed science and maths simulations from CU Boulder."],
  ["geogebra", "GeoGebra", "sim", [11, 18], ["maths"], [0.4, 0.5, 0.85, 0.3, 0.3, 0.2, 0.4, 0.4, 0.5, 0.5], "moderate", false, "optional", "light", "free", "Dynamic geometry, graphing and algebra."],
  ["desmos", "Desmos Classroom", "sim", [11, 18], ["maths"], [0.4, 0.7, 0.8, 0.3, 0.6, 0.4, 0.8, 0.6, 0.6, 0.4], "moderate", false, "optional", "light", "free", "Teacher-paced maths activities built on the Desmos graphing engine."],
  ["algodoo", "Algodoo", "sim", [8, 16], ["science"], [0.1, 0.4, 0.9, 0.1, 0.4, 0.7, 0.1, 0.3, 0.3, 0.7], "low", false, "none", "light", "free", "A 2D physics sandbox for building and testing contraptions."],
  ["labster", "Labster", "sim", [14, 19], ["science"], [0.3, 0.7, 0.85, 0.4, 0.2, 0.5, 0.6, 0.4, 0.7, 0.2], "moderate", false, "required", "heavy", "paid", "Virtual science labs with guided scenarios."],
  ["khan", "Khan Academy", "adaptive", [6, 18], ["any"], [0.8, 0.8, 0.3, 0.8, 0.1, 0.3, 0.7, 0.6, 0.7, 0.1], "moderate", false, "required", "light", "free", "Mastery-based practice and video lessons."],
  ["ixl", "IXL", "adaptive", [5, 18], ["maths", "english", "science"], [0.9, 0.8, 0.1, 0.9, 0.0, 0.4, 0.8, 0.4, 0.6, 0.0], "moderate", false, "required", "heavy", "paid", "Adaptive skill practice with diagnostics."],
  ["sparx", "Sparx Maths", "adaptive", [11, 16], ["maths"], [0.9, 0.8, 0.1, 0.8, 0.0, 0.3, 0.9, 0.5, 0.7, 0.0], "moderate", false, "required", "heavy", "paid", "Personalised maths homework with bookwork checks."],
  ["dreambox", "DreamBox Math", "adaptive", [5, 14], ["maths"], [0.7, 0.8, 0.4, 0.9, 0.0, 0.6, 0.7, 0.5, 0.7, 0.1], "moderate", false, "required", "heavy", "paid", "Adaptive maths lessons for younger learners."],
  ["drfrost", "Dr Frost Maths", "adaptive", [11, 18], ["maths"], [0.8, 0.7, 0.1, 0.7, 0.0, 0.2, 0.7, 0.3, 0.6, 0.0], "low", false, "required", "light", "free", "Free maths practice, slides and past papers."],
  ["quizlet", "Quizlet", "retrieval", [11, 18], ["any"], [1.0, 0.6, 0.0, 0.5, 0.2, 0.5, 0.4, 0.5, 0.4, 0.2], "moderate", false, "optional", "light", "freemium", "Flashcards and study modes for recall."],
  ["anki", "Anki", "retrieval", [16, 99], ["any"], [1.0, 0.4, 0.0, 0.6, 0.0, 0.1, 0.1, 0.3, 0.3, 0.3], "moderate", false, "optional", "heavy", "free", "Spaced-repetition flashcards for independent learners."],
  ["seneca", "Seneca Learning", "retrieval", [11, 18], ["any"], [0.9, 0.7, 0.1, 0.6, 0.0, 0.3, 0.6, 0.5, 0.6, 0.0], "moderate", false, "required", "light", "freemium", "Exam-board aligned revision with spaced recall."],
  ["carousel", "Carousel Learning", "retrieval", [7, 18], ["any"], [0.9, 0.6, 0.0, 0.3, 0.1, 0.2, 0.7, 0.4, 0.5, 0.0], "low", false, "optional", "light", "freemium", "Retrieval quizzes built from teacher question banks."],
  ["kahoot", "Kahoot!", "response", [7, 18], ["any"], [0.6, 0.6, 0.1, 0.1, 0.4, 1.0, 0.5, 0.3, 0.3, 0.2], "moderate", false, "none", "light", "freemium", "Game-show quizzes played live on a shared screen."],
  ["blooket", "Blooket", "response", [7, 16], ["any"], [0.6, 0.5, 0.0, 0.2, 0.3, 1.0, 0.5, 0.3, 0.3, 0.1], "low", false, "optional", "light", "freemium", "Quiz games with arcade-style modes."],
  ["gimkit", "Gimkit", "response", [9, 18], ["any"], [0.6, 0.5, 0.0, 0.3, 0.4, 1.0, 0.5, 0.3, 0.3, 0.2], "low", false, "optional", "light", "paid", "Strategy quiz games where answers earn in-game currency."],
  ["plickers", "Plickers", "response", [5, 18], ["any"], [0.5, 0.7, 0.1, 0.1, 0.3, 0.4, 0.8, 0.6, 0.4, 0.0], "low", false, "none", "light", "free", "Paper cards scanned by the teacher’s phone. No student devices."],
  ["menti", "Mentimeter", "response", [11, 18], ["any"], [0.3, 0.6, 0.2, 0.1, 0.7, 0.5, 0.7, 0.5, 0.3, 0.2], "low", false, "none", "light", "freemium", "Live polls, word clouds and anonymous questions."],
  ["socrative", "Socrative", "formative", [8, 18], ["any"], [0.5, 0.8, 0.1, 0.2, 0.2, 0.4, 0.9, 0.4, 0.4, 0.0], "low", false, "none", "light", "freemium", "Quick quizzes and exit tickets with live results."],
  ["formative", "Formative", "formative", [8, 18], ["any"], [0.5, 0.9, 0.3, 0.3, 0.2, 0.2, 1.0, 0.5, 0.5, 0.3], "low", false, "required", "heavy", "freemium", "Live-graded assignments with a real-time class view."],
  ["edpuzzle", "Edpuzzle", "formative", [9, 18], ["any"], [0.5, 0.7, 0.3, 0.3, 0.1, 0.3, 0.9, 0.6, 0.6, 0.2], "low", false, "required", "light", "freemium", "Interactive video with embedded questions."],
  ["nearpod", "Nearpod", "formative", [7, 18], ["any"], [0.4, 0.7, 0.5, 0.3, 0.6, 0.6, 0.9, 0.5, 0.6, 0.3], "moderate", false, "none", "heavy", "paid", "Interactive lessons with polls, drawings and simulations."],
  ["padlet", "Padlet", "collab", [7, 18], ["any"], [0.1, 0.3, 0.4, 0.1, 1.0, 0.4, 0.4, 0.4, 0.2, 0.7], "low", false, "optional", "light", "freemium", "Shared walls for posting and sorting ideas."],
  ["miro", "Miro", "collab", [13, 18], ["any"], [0.0, 0.3, 0.5, 0.1, 1.0, 0.3, 0.3, 0.3, 0.2, 0.8], "low", false, "required", "heavy", "freemium", "An infinite whiteboard for group work."],
  ["figjam", "FigJam", "collab", [13, 18], ["any"], [0.0, 0.2, 0.5, 0.0, 1.0, 0.4, 0.2, 0.3, 0.2, 0.8], "low", false, "required", "light", "free", "A playful whiteboard for brainstorming and diagrams."],
  ["canva", "Canva for Education", "create", [7, 18], ["any"], [0.1, 0.2, 0.3, 0.1, 0.6, 0.4, 0.2, 0.5, 0.4, 1.0], "low", true, "required", "light", "free", "Design tools for posters, slides and video, with AI features."],
  ["bookcreator", "Book Creator", "create", [5, 14], ["any"], [0.1, 0.3, 0.3, 0.2, 0.5, 0.5, 0.4, 0.7, 0.5, 1.0], "low", false, "optional", "light", "freemium", "Students make multimedia books."],
  ["adobeexpress", "Adobe Express", "create", [13, 18], ["arts", "any"], [0.0, 0.2, 0.2, 0.1, 0.4, 0.4, 0.1, 0.4, 0.3, 1.0], "low", true, "required", "light", "free", "Quick graphics and video, with generative AI."],
  ["immersive", "Immersive Reader", "access", [5, 18], ["any"], [0.3, 0.4, 0.1, 0.6, 0.0, 0.1, 0.2, 1.0, 0.8, 0.1], "moderate", false, "none", "light", "free", "Read-aloud, line focus, translation and picture dictionary."],
  ["readwrite", "Read&Write", "access", [7, 19], ["any"], [0.3, 0.4, 0.1, 0.6, 0.1, 0.1, 0.3, 1.0, 0.8, 0.4], "moderate", false, "optional", "light", "paid", "Literacy toolbar: text-to-speech, prediction, highlighters."],
  ["lexia", "Lexia Core5 Reading", "access", [5, 12], ["english"], [0.8, 0.8, 0.1, 0.9, 0.0, 0.4, 0.8, 0.8, 0.8, 0.0], "moderate", false, "required", "heavy", "paid", "Adaptive reading programme for primary learners."],
  ["scratch", "Scratch", "coding", [8, 16], ["computing", "any"], [0.2, 0.4, 0.8, 0.2, 0.5, 0.7, 0.1, 0.4, 0.4, 1.0], "moderate", false, "optional", "light", "free", "Block-based coding for stories, games and animations."],
  ["codeorg", "Code.org", "coding", [5, 18], ["computing"], [0.5, 0.7, 0.6, 0.4, 0.4, 0.6, 0.6, 0.5, 0.8, 0.7], "moderate", false, "optional", "light", "free", "Structured computer science courses."],
  ["microbit", "micro:bit MakeCode", "coding", [8, 16], ["computing", "science"], [0.2, 0.6, 0.9, 0.2, 0.6, 0.6, 0.2, 0.4, 0.6, 0.9], "moderate", false, "none", "heavy", "freemium", "Program a pocket-sized board with sensors and LEDs."],
  ["khanmigo", "Khanmigo", "tutor", [11, 18], ["any"], [0.6, 0.9, 0.5, 0.9, 0.1, 0.3, 0.7, 0.6, 0.8, 0.3], "low", true, "required", "light", "paid", "An AI tutor that guides rather than answers."],
  ["magicschool", "MagicSchool", "tutor", [5, 18], ["any"], [0.4, 0.6, 0.3, 0.6, 0.2, 0.2, 0.5, 0.6, 0.6, 0.5], "low", true, "required", "light", "freemium", "AI assistants for planning, differentiation and feedback."],
  ["aila", "Aila by Oak", "tutor", [5, 16], ["any"], [0.5, 0.4, 0.4, 0.4, 0.3, 0.2, 0.4, 0.5, 0.8, 0.3], "low", true, "required", "light", "free", "Oak National Academy’s AI lesson-planning assistant."],
  ["duolingo", "Duolingo for Schools", "language", [13, 18], ["languages"], [0.9, 0.8, 0.0, 0.7, 0.0, 0.9, 0.6, 0.4, 0.6, 0.0], "moderate", false, "required", "light", "free", "Gamified language practice with a teacher dashboard."],
  ["languagenut", "Language Nut", "language", [7, 14], ["languages"], [0.8, 0.7, 0.0, 0.4, 0.1, 0.6, 0.6, 0.5, 0.6, 0.1], "low", false, "required", "light", "paid", "Language games and listening practice for schools."],
];

export const CATALOG: Tool[] = rows.map(
  ([id, name, category, ages, subjects, vector, evidence, generativeAI, studentAccounts, setup, cost, line]) => ({
    id,
    name,
    category,
    ages,
    subjects,
    vector,
    evidence,
    generativeAI,
    studentAccounts,
    setup,
    cost,
    line,
    dataStatus: "illustrative",
    aiDecisionMaking: generativeAI || category === "adaptive" || id === "lexia",
  }),
);
