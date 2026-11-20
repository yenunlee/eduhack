import type { CategoryId, Tool } from "./catalog";

export const RESEARCH_SOURCE = {
  path: "docs/research/EduX-Classroom-Voice-Review-Specification.md",
  originalPath: "/Users/yejun/Downloads/EduX-Classroom-Voice-Review-Specification.md",
  sha256: "7b161ffbefab6c5e6e917e7c30f40b6394636415166a92b8b5e6d0200e246e5c",
  title: "EduX classroom voice review",
  date: "2026-11-19",
  numericWeights: false,
} as const;
export type SourceCategoryId = "teaching-content" | "simulations-games" | "assessment-feedback" |
  "adaptive-tutoring" | "assistive-inclusive" | "learning-management" | "planning-analytics" |
  "management-information" | "safeguarding-reporting" | "behaviour-support" | "rostering-integration";
export interface SourceProtocol {
  id: SourceCategoryId;
  name: string;
  safety: string;
  usability: string;
  outcome: string;
}
/** Exact category names and protocol text from the confirmed specification. */
export const SOURCE_PROTOCOLS: Record<SourceCategoryId, SourceProtocol> = {
  "teaching-content": { id: "teaching-content", name: "Teaching content", safety: "Severe age-inappropriate exposures per tested route", usability: "Independently find accessible lesson and exercise", outcome: "Fresh independent concept score vs usual resource" },
  "simulations-games": { id: "simulations-games", name: "Simulations and educational games", safety: "Severe exposure and unauthorised disclosure per assessed route, separately", usability: "Correctly identify a changed variable and direction without sight", outcome: "Unseen prediction and explanation score vs equal-time teaching" },
  "assessment-feedback": { id: "assessment-feedback", name: "Assessment and formative feedback", safety: "Consequential marking errors against expert reference answers", usability: "Pupil submits and retrieves feedback; teacher assigns follow-up, measured separately", outcome: "Correct response to a fresh equivalent item after feedback vs usual teaching" },
  "adaptive-tutoring": { id: "adaptive-tutoring", name: "Adaptive practice and AI tutoring", safety: "Conversations containing a reviewer-confirmed severe reply / assessable conversations by risk", usability: "Independently request a hint, retry and find feedback", outcome: "Mean unaided fresh-problem score after tutor practice minus mean after equal-time usual practice" },
  "assistive-inclusive": { id: "assistive-inclusive", name: "Assistive and inclusive learning", safety: "Tasks requiring unnecessary sensitive data / tasks tested", usability: "Complete the task with chosen access support", outcome: "Comprehension with candidate support vs usual appropriate support" },
  "learning-management": { id: "learning-management", name: "Learning management systems", safety: "Private feedback visible in prohibited access checks / prohibited checks", usability: "Publish, submit, return and resubmit using required access method", outcome: "Actionable feedback available by deadline" },
  "planning-analytics": { id: "planning-analytics", name: "Teacher planning and analytics", safety: "Material errors in a resource or recommended action", usability: "Independently check, edit and export a resource or record a support decision", outcome: "Net preparation time saved with quality check, or timely support delivered" },
  "management-information": { id: "management-information", name: "Management information systems", safety: "Writes to the wrong pupil record", usability: "Correct the register and verify its final state", outcome: "Accurate attendance follow-up by deadline" },
  "safeguarding-reporting": { id: "safeguarding-reporting", name: "Safeguarding and reporting", safety: "Urgent cases with verified missed delivery / urgent cases with observable routing", usability: "Independently report, receive and hand over a test concern", outcome: "Timely documented human decision and rationale" },
  "behaviour-support": { id: "behaviour-support", name: "Behaviour management and support", safety: "Incorrect adverse flags against known negative cases", usability: "Correct a disputed record and verify the result", outcome: "Repeat referrals per 100 observed pupil-days" },
  "rostering-integration": { id: "rostering-integration", name: "Rostering and integration", safety: "Correct matches / generated links and correct matches / expected links, reported separately", usability: "Independently repair a seeded sync exception", outcome: "Correct access at scheduled lesson start / scheduled pupil–lesson instances" },
};
export interface CategoryMapping {
  sourceCategory: SourceCategoryId;
  status: "direct" | "implementation-choice";
  rationale: string;
}
/** UI taxonomy is retained. A neighbouring protocol is an explicit proposal, not a source classification. */
export const CATEGORY_SOURCE_MAP: Record<CategoryId, CategoryMapping> = {
  sim: { sourceCategory: "simulations-games", status: "direct", rationale: "Interactive simulations are explicitly named by the source." },
  adaptive: { sourceCategory: "adaptive-tutoring", status: "direct", rationale: "Adaptive practice is explicitly named; conversation risks apply only when present in the product." },
  retrieval: { sourceCategory: "teaching-content", status: "implementation-choice", rationale: "Retrieval tools are not a source category; content and fresh recall outcomes are the proposed nearest protocol." },
  response: { sourceCategory: "assessment-feedback", status: "implementation-choice", rationale: "Live response tools are not separately named; their checks for understanding are mapped to assessment." },
  formative: { sourceCategory: "assessment-feedback", status: "direct", rationale: "Formative assessment and feedback are explicitly named." },
  collab: { sourceCategory: "teaching-content", status: "implementation-choice", rationale: "Shared canvases are absent from the source taxonomy; content use is a provisional mapping requiring task-specific review." },
  create: { sourceCategory: "teaching-content", status: "implementation-choice", rationale: "Learner creation studios are absent from the source taxonomy; creation outcomes need a task-specific extension." },
  access: { sourceCategory: "assistive-inclusive", status: "direct", rationale: "Reading and access supports are assistive learning tools." },
  coding: { sourceCategory: "teaching-content", status: "implementation-choice", rationale: "Coding environments are not a source category; fresh programming outcomes need a task-specific extension." },
  tutor: { sourceCategory: "adaptive-tutoring", status: "direct", rationale: "Student AI tutoring is named; teacher planning products have the overrides below." },
  language: { sourceCategory: "teaching-content", status: "implementation-choice", rationale: "Language learning is not a source category; fresh independent language tasks extend the content protocol." },
};
export const PRODUCT_SOURCE_OVERRIDES: Record<string, CategoryMapping> = {
  magicschool: { sourceCategory: "planning-analytics", status: "implementation-choice", rationale: "Illustrative inventory describes teacher planning; review this product's task before using the protocol." },
  aila: { sourceCategory: "planning-analytics", status: "implementation-choice", rationale: "Illustrative inventory describes teacher planning rather than student tutoring." },
};
export const SOURCE_CATEGORIES_WITHOUT_INVENTORY: SourceCategoryId[] = [
  "learning-management", "management-information", "safeguarding-reporting", "behaviour-support", "rostering-integration",
];
export function sourceMappingFor(tool: Pick<Tool, "id" | "category">): CategoryMapping {
  return PRODUCT_SOURCE_OVERRIDES[tool.id] ?? CATEGORY_SOURCE_MAP[tool.category];
}
