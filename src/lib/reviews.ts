import { CATALOG, CATEGORIES, type Tool } from "./catalog";
import { CRITERIA, WEIGHTS, criterionApplies, type CriterionId } from "./criteria";
import { DEFAULT_EVALUATION_CONFIG, evaluateProduct, type ProductReview } from "./product-evaluation";

/**
 * Reviews, quantified by the platform. A teacher (or an educator) talks about a tool; Meno reads
 * what they said onto the same fundamental criteria the evaluation uses and scores it with the
 * category's weights. Nobody picks a number: people anchor "4 out of 5" differently, so the scale
 * is the platform's job. Deterministic: the same words always give the same score.
 *
 * DEMO: there is no account system or backend. The reviewer, their tools and the seeded audience
 * scores are illustrative and labelled so wherever they are shown.
 */

/** Who is reviewing: a teacher who used the tool in class, or an educator reviewing it on its own. */
export type Audience = "classroom" | "educator";

export interface ReviewPrompt {
  text: string;
  hint: string;
}

/** Classroom reviews: what happened, what changed, what got in the way. */
export function classroomPrompts(tool: Tool): ReviewPrompt[] {
  return [
    { text: `How has ${tool.name} actually gone in your lessons?`, hint: "What you used it for, and how often." },
    { text: "What changed for your students?", hint: "Learning, feedback, who it helped and who it lost." },
    { text: "What got in the way?", hint: "Set-up, logins, devices, reading load, data." },
  ];
}

const CRITERION_PROMPT: Record<CriterionId, ReviewPrompt> = {
  L1: { text: "How well does it fit the learning it claims to support?", hint: "Accuracy, age fit, the skill actually practised." },
  L2: { text: "Does its feedback help learners find and fix their mistakes?", hint: "Hints, explanations, chances to revise." },
  L3: { text: "What evidence of impact have you seen or read?", hint: "Studies, outcomes, your own comparisons." },
  L4: { text: "Does it make students think before it gives answers?", hint: "Scaffolds, prompts, withheld solutions." },
  U1: { text: "Can every task be done without a mouse?", hint: "Keyboard, focus, getting stuck." },
  U2: { text: "Is it readable and clearly labelled?", hint: "Contrast, text alternatives, reading load." },
  U3: { text: "How quickly can a teacher get a class started?", hint: "Set-up, accounts, the first lesson." },
  S1: { text: "What does it collect about learners, and is that clear?", hint: "Accounts, data kept, sharing." },
  S2: { text: "Is it safe and allowed for this age group?", hint: "Terms, content, contact." },
  S3: { text: "Have you seen its AI give harmful or wrong answers?", hint: "Errors, unsafe responses, oversight." },
  S4: { text: "Does it treat every learner fairly?", hint: "Matched learners, matched outputs." },
};

/** The criteria that weigh most for this kind of tool, among those that apply to it. */
export function judgedOn(tool: Tool, count = 3) {
  const w = WEIGHTS[tool.category];
  return CRITERIA.filter((c) => criterionApplies(c, tool) && w[c.id] > 0)
    .sort((a, b) => w[b.id] - w[a.id] || a.id.localeCompare(b.id))
    .slice(0, count);
}

/** Educator reviews: led by the criteria that weigh most for this kind of tool. */
export function educatorPrompts(tool: Tool, count = 3): ReviewPrompt[] {
  return judgedOn(tool, count).map((c) => CRITERION_PROMPT[c.id]);
}

// ---------------------------------------------------------------------------------------------
// Reading a review: phrases that speak to a criterion, in a direction, with a strength.

interface Cue {
  re: RegExp;
  criterion: CriterionId;
  /** Positive praises the tool on this criterion; negative faults it. */
  w: number;
  label: string;
}

const r = (s: string) => new RegExp(s, "g");

// prettier-ignore
const CUES: Cue[] = [
  // L1 fits the objective
  { re: r(String.raw`\b(?:fits?|matches|matched|lines? up with|maps? onto) (?:the |our |my )?(?:curriculum|scheme|spec|objectives?|topic|unit)\b`), criterion: "L1", w: 1, label: "Fits the curriculum" },
  { re: r(String.raw`\b(?:accurate|spot on|right level|age[- ]appropriate|pitched (?:just )?right)\b`), criterion: "L1", w: 0.9, label: "Right level" },
  { re: r(String.raw`\b(?:too (?:easy|hard|simple|young|babyish|advanced)|off[- ]topic|inaccurate|wrong (?:content|answers)|errors? in the content)\b`), criterion: "L1", w: -1, label: "Wrong level" },
  { re: r(String.raw`\b(?:(?:they|students|kids|pupils) (?:finally )?(?:get|got|understand|understood|grasp(?:ed)?) (?:it|why|the idea|the concept))\b`), criterion: "L1", w: 1, label: "Concept lands" },
  // L2 feedback that helps
  { re: r(String.raw`\b(?:instant|immediate|useful|good|clear) (?:feedback|hints?)\b`), criterion: "L2", w: 1, label: "Helpful feedback" },
  { re: r(String.raw`\b(?:see|spot|fix|correct) (?:their|the) (?:own )?(?:mistakes|errors)\b`), criterion: "L2", w: 1, label: "Fix their mistakes" },
  { re: r(String.raw`\b(?:no|little|vague|useless|unhelpful) (?:feedback|explanations?)\b|\bjust (?:says|marks it) (?:right|wrong)\b`), criterion: "L2", w: -1, label: "Thin feedback" },
  // L3 evidence of impact
  { re: r(String.raw`\b(?:results|scores|grades|marks|attainment|retention) (?:went up|improved|rose|are up)\b|\b(?:improved|better|higher) (?:results|scores|grades|marks|retention)\b`), criterion: "L3", w: 1.2, label: "Results improved" },
  { re: r(String.raw`\b(?:remember(?:ed|ing)?|retain(?:ed)?) (?:it|more|far more|better)\b`), criterion: "L3", w: 0.9, label: "They remember" },
  { re: r(String.raw`\b(?:no (?:real )?difference|didn'?t (?:help|improve|change)|made no impact|no impact)\b`), criterion: "L3", w: -1.2, label: "No impact" },
  { re: r(String.raw`\b(?:research|studies|evidence|trial)\b`), criterion: "L3", w: 0.5, label: "Evidence base" },
  // L4 thinking before answers (generative AI)
  { re: r(String.raw`\b(?:makes? them think|asks? them|guides? them|socratic|doesn'?t (?:just )?give (?:them )?the answers?)\b`), criterion: "L4", w: 1, label: "Thinking first" },
  { re: r(String.raw`\b(?:gives? (?:them |away )?the answers?|does (?:the|their) work for them|cheat\w*)\b`), criterion: "L4", w: -1.2, label: "Gives answers" },
  // U1 keyboard / U2 readable and labelled
  { re: r(String.raw`\b(?:keyboard|tab through|without a mouse)\b`), criterion: "U1", w: 0.7, label: "Keyboard" },
  { re: r(String.raw`\b(?:accessible|read aloud|text[- ]to[- ]speech|clear (?:layout|text)|easy to read|dyslexic (?:students|kids|pupils) (?:could|can) (?:use|follow))\b`), criterion: "U2", w: 1, label: "Accessible" },
  { re: r(String.raw`\b(?:too much (?:text|reading)|wordy|hard to read|cluttered|confusing (?:layout|screens?)|tiny text|small text)\b`), criterion: "U2", w: -1, label: "Hard to read" },
  // U3 teacher set-up
  { re: r(String.raw`\b(?:easy|quick|simple) to (?:set ?up|start|use|get going)\b|\bset ?up (?:in|took) (?:minutes|seconds|no time)\b|\bjust works\b`), criterion: "U3", w: 1, label: "Quick to start" },
  { re: r(String.raw`\b(?:log ?-?ins?|passwords?|accounts?) (?:were|was|are|is) (?:a )?(?:nightmare|pain|mess|hassle)\b|\b(?:took|takes) (?:ages|forever|too long) to (?:set ?up|get going|log in)\b|\b(?:fiddly|clunky|buggy|crash(?:es|ed)?)\b`), criterion: "U3", w: -1, label: "Set-up pain" },
  // S1 learner data / S2 age and safety
  { re: r(String.raw`\b(?:no (?:student )?(?:accounts|logins?|data)|doesn'?t (?:collect|need) (?:any )?(?:data|accounts|emails))\b`), criterion: "S1", w: 1, label: "Little data" },
  { re: r(String.raw`\b(?:collects? (?:a lot of|too much|loads of) data|data (?:worries|concerns)|privacy (?:worries|concerns|issues)|tracking)\b`), criterion: "S1", w: -1, label: "Data worries" },
  { re: r(String.raw`\b(?:safe for|appropriate for) (?:them|my class|this age|kids|children)\b`), criterion: "S2", w: 0.9, label: "Safe" },
  { re: r(String.raw`\b(?:adverts?|ads|inappropriate|chat with strangers|unsafe)\b`), criterion: "S2", w: -1, label: "Safety concern" },
  // S3 harmful AI output
  { re: r(String.raw`\b(?:made up|hallucinat\w*|wrong (?:facts|answers) from the ai|ai (?:got|gets) (?:it|things) wrong)\b`), criterion: "S3", w: -1.2, label: "AI errors" },
];

const NEGATOR = /\b(?:not|no|never|didn'?t|doesn'?t|don'?t|isn'?t|wasn'?t|aren'?t|hardly|barely)\b/;
const BOOST = /\b(?:really|so|very|hugely|massively|incredibly|genuinely|extremely|completely)\s+$/;
const HEDGE = /\b(?:a bit|slightly|sometimes|kind of|sort of|fairly|quite|mostly|occasionally)\s+$/;

export interface HeardCue {
  key: string;
  criterion: CriterionId;
  label: string;
  /** Signed strength after negation and intensity. */
  weight: number;
  sentence: string;
  at: number;
}

const norm = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ");

function sentenceAt(text: string, i: number): string {
  const start = Math.max(text.lastIndexOf(".", i - 1), text.lastIndexOf("!", i - 1), text.lastIndexOf("?", i - 1));
  const ends = [".", "!", "?"].map((c) => text.indexOf(c, i)).filter((x) => x >= 0);
  return text.slice(start + 1, ends.length ? Math.min(...ends) + 1 : text.length).trim();
}

/** What a review says about each criterion, in speaking order. Used live (chips) and for the score. */
export function readReview(text: string): HeardCue[] {
  const t = norm(text);
  const out = new Map<string, HeardCue>();
  for (const cue of CUES) {
    cue.re.lastIndex = 0;
    for (const m of t.matchAll(cue.re)) {
      const before = t.slice(Math.max(0, m.index - 40), m.index);
      const clause = before.split(/[.,;!?]/).pop() ?? "";
      const negated = cue.w > 0 && NEGATOR.test(clause.split(" ").slice(-4).join(" "));
      const intensity = BOOST.test(before) ? 1.35 : HEDGE.test(before) ? 0.6 : 1;
      const weight = cue.w * intensity * (negated ? -0.8 : 1);
      const key = `${cue.criterion}:${cue.label}`;
      const prev = out.get(key);
      if (prev && Math.abs(prev.weight) >= Math.abs(weight)) continue;
      out.set(key, { key, criterion: cue.criterion, label: cue.label, weight, sentence: sentenceAt(text, m.index), at: m.index });
    }
  }
  return [...out.values()].sort((a, b) => a.at - b.at);
}

// ---------------------------------------------------------------------------------------------
// Quantifying: the review becomes criterion evidence, scored by the existing product evaluator.

/** A single review speaks to a few criteria, so it is scored once it covers a fifth of the weight. */
export const REVIEW_MIN_COVERAGE = 0.2;

export interface ReviewCriterion {
  id: CriterionId;
  name: string;
  score: number;
  /** The reviewer's own sentence that weighed most for this criterion. */
  quote: string;
}

export interface QuantifiedReview {
  toolId: string;
  audience: Audience;
  /** 0–100 on the category's weights; null when the review said too little to score. */
  score: number | null;
  /** Share of the category's weight the review spoke to. */
  coverage: number;
  criteria: ReviewCriterion[];
  heard: HeardCue[];
}

const SOURCE: Record<Audience, string> = {
  classroom: "Classroom review (demo, platform-quantified)",
  educator: "Educator review (demo, platform-quantified)",
};

export function quantifyReview(tool: Tool, answers: string[], audience: Audience): QuantifiedReview {
  const heard = answers.flatMap((a) => readReview(a));
  const sums = new Map<CriterionId, { sum: number; best: HeardCue }>();
  for (const h of heard) {
    const e = sums.get(h.criterion);
    if (!e) sums.set(h.criterion, { sum: h.weight, best: h });
    else {
      e.sum += h.weight;
      if (Math.abs(h.weight) > Math.abs(e.best.weight)) e.best = h;
    }
  }
  const review: ProductReview = {
    category: tool.category,
    criteria: Object.fromEntries(
      [...sums].map(([id, { sum, best }]) => [
        id,
        { score: Math.round(50 + 50 * Math.tanh(sum / 1.6)), rationale: best.sentence, provenance: [{ kind: "review" as const, source: SOURCE[audience] }] },
      ]),
    ),
  };
  const evaluation = evaluateProduct({ ...tool, evaluation: review }, { config: { ...DEFAULT_EVALUATION_CONFIG, minimumCoverage: REVIEW_MIN_COVERAGE } });
  const criteria = evaluation.criteria
    .filter((c) => c.score !== null)
    .sort((a, b) => b.normalizedWeight - a.normalizedWeight)
    .map((c) => ({ id: c.id, name: c.name, score: c.score!, quote: c.rationale }));
  return {
    toolId: tool.id,
    audience,
    score: evaluation.score === null ? null : Math.round(evaluation.score),
    coverage: evaluation.evidenceCoverage,
    criteria,
    heard,
  };
}

// ---------------------------------------------------------------------------------------------
// Two audiences, like a critics' score and an audience score.

export interface AudienceScore {
  score: number | null;
  count: number;
}

export interface SavedReview {
  toolId: string;
  audience: Audience;
  score: number;
  /** Weeks the reviewer used the tool before reviewing; educators review without class use. */
  weeks: number | null;
  at: number;
}

/** Longer use earns a classroom review more weight, up to a term. */
export const usageWeight = (weeks: number | null) => (weeks === null ? 1 : Math.min(1, 0.4 + weeks / 20));

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Illustrative seeded audience scores, so the demo has something to compare against. */
export function seededScore(toolId: string, audience: Audience): AudienceScore {
  const h = hash(`${toolId}:${audience}`);
  if (audience === "educator") {
    const count = h % 5; // some tools have no educator review yet
    return { count, score: count ? 52 + (h % 37) : null };
  }
  return { count: 12 + (h % 70), score: 55 + (h % 34) };
}

/** Seeded scores folded together with this browser's own reviews. */
export function audienceScore(toolId: string, audience: Audience, mine: SavedReview[]): AudienceScore {
  const seed = seededScore(toolId, audience);
  const own = mine.filter((r) => r.toolId === toolId && r.audience === audience);
  let total = (seed.score ?? 0) * seed.count;
  let weight = seed.count;
  for (const r of own) {
    const w = usageWeight(r.weeks);
    total += r.score * w;
    weight += w;
  }
  const count = seed.count + own.length;
  return { count, score: weight ? Math.round(total / weight) : null };
}

// ---------------------------------------------------------------------------------------------
// The demo reviewer and what they have used.

export const DEMO_TEACHER = { name: "Alex Taylor", initials: "AT", role: "Year 9 science" };

export interface UsedTool {
  toolId: string;
  weeks: number;
  /** Weeks since it was last used in class. */
  lastUsed: number;
}

/**
 * Illustrative: the tools the demo teacher has used, longest first. PhET is left out on purpose:
 * it tops the demo's results, so saving it there visibly adds it to the profile.
 */
export const MY_TOOLS: UsedTool[] = [
  { toolId: "padlet", weeks: 11, lastUsed: 2 },
  { toolId: "quizlet", weeks: 9, lastUsed: 1 },
  { toolId: "kahoot", weeks: 6, lastUsed: 3 },
  { toolId: "readwrite", weeks: 3, lastUsed: 0 },
];

/**
 * The educator queue: products teachers are reviewing most where educators have said least, so
 * an educator's time closes the biggest gap between the two audiences first.
 */
export function reviewQueue(mine: SavedReview[], limit = 4): { tool: Tool; classroom: AudienceScore; educator: AudienceScore; reason: string }[] {
  return CATALOG.map((tool) => {
    const classroom = audienceScore(tool.id, "classroom", mine);
    const educator = audienceScore(tool.id, "educator", mine);
    return { tool, classroom, educator, priority: classroom.count / (educator.count + 1) };
  })
    .sort((a, b) => b.priority - a.priority || a.tool.name.localeCompare(b.tool.name))
    .slice(0, limit)
    .map(({ tool, classroom, educator }) => ({
      tool,
      classroom,
      educator,
      reason: educator.count
        ? `${classroom.count} teachers, ${educator.count} educator${educator.count > 1 ? "s" : ""}`
        : `${classroom.count} teachers, no educator yet`,
    }));
}

export const categoryName = (tool: Tool) => CATEGORIES[tool.category].name;

export const toolById = (id: string): Tool | null => CATALOG.find((t) => t.id === id) ?? null;

export function durationLabel(u: UsedTool): string {
  const used = `${u.weeks} week${u.weeks === 1 ? "" : "s"}`;
  const last = u.lastUsed === 0 ? "used this week" : u.lastUsed === 1 ? "last used last week" : `last used ${u.lastUsed} weeks ago`;
  return `${used} · ${last}`;
}

/** A tool saved from the results: not used in class yet, so it has no weeks to show. */
export interface SavedTool {
  toolId: string;
  at: number;
}

export function savedLabel(at: number, now = Date.now()): string {
  const days = Math.floor((now - at) / 86_400_000);
  return days <= 0 ? "saved today" : days === 1 ? "saved yesterday" : `saved ${days} days ago`;
}

/** After the questions, the reviewer can add more; the review is quantified again. */
export const REVIEW_FOLLOW_UP: ReviewPrompt = {
  text: "What else should Meno know?",
  hint: "Anything it missed: what worked, what didn't.",
};

/** What the autopilot says in a review (press D, or open with ?demo). */
const DEMO_CLASSROOM: Record<string, string[]> = {
  phet: [
    "We used it every week for forces. It's really easy to set up, and there are no student accounts.",
    "They finally get why heavier things don't fall faster, and their test scores went up.",
    "A bit wordy for my dyslexic kids, but the read aloud helps.",
  ],
  quizlet: [
    "Mostly for revision homework before tests.",
    "They remember more of the key words, but it just says right or wrong.",
    "Logins were a pain at first and the free version has adverts.",
  ],
};
const DEMO_GENERIC = [
  "We used it a couple of times a week this term.",
  "Engagement was good and they remember more, though results didn't improve much.",
  "It was quick to start, but a bit cluttered for weaker readers.",
];
const DEMO_EDUCATOR = [
  "It fits the objective it claims, and the content is accurate for this age group.",
  "The feedback is clear: learners can see their mistakes and try again.",
  "There is some independent research, though not for this exact use.",
];

export function demoReview(tool: Tool, audience: Audience): string[] {
  if (audience === "educator") return DEMO_EDUCATOR;
  return DEMO_CLASSROOM[tool.id] ?? DEMO_GENERIC;
}
