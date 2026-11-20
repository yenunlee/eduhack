import { DIMS, type Dim, type Vec } from "./dimensions";
import type { Subject, CategoryId } from "./catalog";
import { PROMPTS } from "./questions";

/**
 * Deterministic reading of spoken answers. Phrases map onto the ten fit
 * dimensions, classroom context and constraints. No model output is used for
 * scoring: the same words always produce the same vector.
 */

export type ConstraintId =
  | "fewLogins"
  | "sharedDevices"
  | "avoidAI"
  | "welcomeAI"
  | "privacy"
  | "quickSetup"
  | "lowCost";

export interface Signal {
  key: string;
  kind: "context" | "dim" | "constraint";
  label: string;
  dim?: Dim;
  constraint?: ConstraintId;
  /** Signed weight after the question's lens. Context signals carry 0. */
  weight: number;
  sentence: string;
  question: number;
  /** Where in the answer the phrase was heard; keeps chips in speaking order. */
  at: number;
}

export interface Profile {
  /** Category inferred from the adaptive interview, when sufficiently supported. */
  category?: CategoryId;
  vector: Vec;
  /** Observed dimensions, including known zero; omitted means legacy full-vector compatibility. */
  knownDimensions?: Dim[];
  ages: [number, number] | null;
  ageLabel: string | null;
  subject: { label: string; group: Subject } | null;
  size: number | null;
  constraints: ConstraintId[];
  needs: string[];
  signals: Signal[];
  quotes: string[];
  contextLabel: string;
  /** How many follow-up rounds refined this reading. */
  followUps: number;
}

interface DimRule {
  re: RegExp;
  dim: Dim;
  w: number;
  label: string;
  /** False when the pattern already contains its own negation. */
  negatable?: boolean;
  need?: boolean;
}

const r = (s: string) => new RegExp(s, "g");

// prettier-ignore
const DIM_RULES: DimRule[] = [
  { re: r(String.raw`\bexperiment\w*`), dim: "inquiry", w: 1, label: "Experiments" },
  { re: r(String.raw`\bpredict\w*`), dim: "inquiry", w: 1, label: "Prediction" },
  { re: r(String.raw`\bexplor\w*`), dim: "inquiry", w: 0.9, label: "Exploration" },
  { re: r(String.raw`\bhands[- ]on\b`), dim: "inquiry", w: 0.9, label: "Hands-on" },
  { re: r(String.raw`\binvestigat\w*`), dim: "inquiry", w: 0.9, label: "Investigation" },
  { re: r(String.raw`\bsimulat\w*`), dim: "inquiry", w: 0.9, label: "Simulation" },
  { re: r(String.raw`\btest(?:ing)? (?:it|them|ideas?|that|this|out)\b`), dim: "inquiry", w: 0.8, label: "Testing ideas" },
  { re: r(String.raw`\bmisconceptions?\b`), dim: "inquiry", w: 0.8, label: "Misconceptions" },
  { re: r(String.raw`\b(?:don't|do not|doesn't|does not) (?:really |quite |fully )?(?:get|understand|grasp)\b`), dim: "inquiry", w: 0.7, label: "Conceptual gap", negatable: false },
  { re: r(String.raw`\b(?:recite|rote|parrot|memori[sz]e)\w*\b.{0,40}?\bbut\b`), dim: "inquiry", w: 0.6, label: "Beyond rote", negatable: false },
  { re: r(String.raw`\b(?:abstract|invisible|visuali[sz]\w*|see (?:it|what) happen\w*)`), dim: "inquiry", w: 0.7, label: "Make it visible" },

  { re: r(String.raw`\bfeedback\b`), dim: "feedback", w: 1, label: "Feedback" },
  { re: r(String.raw`\b(?:mistakes?|errors?)\b`), dim: "feedback", w: 0.6, label: "Mistakes" },
  { re: r(String.raw`\bmisconceptions?\b`), dim: "feedback", w: 0.5, label: "Misconceptions" },
  { re: r(String.raw`\b(?:right away|straight away|instantly|immediate\w*|in the moment)\b`), dim: "feedback", w: 0.7, label: "Immediacy" },
  { re: r(String.raw`\bhints?\b`), dim: "feedback", w: 0.6, label: "Hints" },

  { re: r(String.raw`\bpracti[cs]\w*`), dim: "practice", w: 0.8, label: "Practice" },
  { re: r(String.raw`\brevis\w*`), dim: "practice", w: 0.9, label: "Revision" },
  { re: r(String.raw`\b(?:remember\w*|forget\w*|forgot\w*|recall)\b`), dim: "practice", w: 0.9, label: "Recall" },
  { re: r(String.raw`\bflash ?cards?\b`), dim: "practice", w: 1, label: "Flashcards" },
  { re: r(String.raw`\b(?:vocab\w*|times tables?|key words?|facts)\b`), dim: "practice", w: 0.8, label: "Core knowledge" },
  { re: r(String.raw`\b(?:exams?|tests)\b`), dim: "practice", w: 0.6, label: "Exams" },
  { re: r(String.raw`\bhomework\b`), dim: "practice", w: 0.5, label: "Homework" },
  { re: r(String.raw`\bquiz\w*`), dim: "practice", w: 0.6, label: "Quizzing" },

  { re: r(String.raw`\bmixed[- ]abilit\w*`), dim: "adaptivity", w: 1, label: "Mixed ability" },
  { re: r(String.raw`\bdifferent (?:levels|paces?|speeds?|abilities)\b`), dim: "adaptivity", w: 0.9, label: "Many paces" },
  { re: r(String.raw`\b(?:some|others|a few) (?:are )?(?:way )?(?:ahead|faster|slower)\b`), dim: "adaptivity", w: 0.8, label: "Many paces" },
  { re: r(String.raw`\bdifferentiat\w*`), dim: "adaptivity", w: 0.9, label: "Differentiation" },
  { re: r(String.raw`\b(?:personali[sz]\w*|adaptive|own pace)\b`), dim: "adaptivity", w: 0.9, label: "Personal pace" },
  { re: r(String.raw`\b(?:stretch\w*|gifted|fast finishers?|high attainers?)\b`), dim: "adaptivity", w: 0.6, label: "Stretch" },
  { re: r(String.raw`\b(?:catch(?:ing)? up|fall(?:ing)? behind|left behind)\b`), dim: "adaptivity", w: 0.6, label: "Catching up" },

  { re: r(String.raw`\bdiscuss\w*`), dim: "collaboration", w: 1, label: "Discussion" },
  { re: r(String.raw`\bdebat\w*`), dim: "collaboration", w: 1, label: "Debate" },
  { re: r(String.raw`\bargu(?:e|ing|ment)\w*`), dim: "collaboration", w: 0.8, label: "Argument" },
  { re: r(String.raw`\b(?:in pairs|pair work|partners?)\b`), dim: "collaboration", w: 0.8, label: "Pairs" },
  { re: r(String.raw`\b(?:groups?|together|teams?)\b`), dim: "collaboration", w: 0.6, label: "Group work" },
  { re: r(String.raw`\b(?:collaborat\w*|peers?)\b`), dim: "collaboration", w: 0.9, label: "Collaboration" },

  { re: r(String.raw`\bgam(?:e|es|ing|ified|ification)\b`), dim: "play", w: 1, label: "Games" },
  { re: r(String.raw`\bfun\b`), dim: "play", w: 0.6, label: "Fun" },
  { re: r(String.raw`\bcompet\w*`), dim: "play", w: 0.8, label: "Competition" },
  { re: r(String.raw`\b(?:motivat\w*|engag\w*)`), dim: "play", w: 0.7, label: "Motivation" },
  { re: r(String.raw`\b(?:bored\w*|disengaged|switched off)\b`), dim: "play", w: 0.7, label: "Low energy" },
  { re: r(String.raw`\b(?:rewards?|points|leaderboards?)\b`), dim: "play", w: 0.6, label: "Rewards" },

  { re: r(String.raw`\b(?:see|know|tell|check) (?:who|which (?:students|kids|ones|pupils))\b`), dim: "insight", w: 1, label: "Who understands" },
  { re: r(String.raw`\b(?:step in|intervene\w*|jump in)\b`), dim: "insight", w: 0.8, label: "Step in" },
  { re: r(String.raw`\b(?:data|dashboards?|insights?)\b`), dim: "insight", w: 0.7, label: "Class data" },
  { re: r(String.raw`\b(?:track\w*|progress|monitor\w*)\b`), dim: "insight", w: 0.6, label: "Tracking" },
  { re: r(String.raw`\b(?:check(?:ing)? (?:for )?understanding|exit tickets?|formative|assess\w*)\b`), dim: "insight", w: 0.9, label: "Checks for understanding" },

  { re: r(String.raw`\bdyslexi\w*`), dim: "access", w: 1, label: "Dyslexia", need: true },
  { re: r(String.raw`\badhd\b`), dim: "access", w: 0.8, label: "ADHD", need: true },
  { re: r(String.raw`\bautis\w*`), dim: "access", w: 0.8, label: "Autism", need: true },
  { re: r(String.raw`\b(?:eal|english as an additional language|(?:still )?learning english|new to english)\b`), dim: "access", w: 1, label: "EAL", need: true },
  { re: r(String.raw`\b(?:send|sen|special (?:educational )?needs)\b`), dim: "access", w: 1, label: "SEND", need: true },
  { re: r(String.raw`\b(?:visual(?:ly)? impair\w*|blind)\b`), dim: "access", w: 1, label: "Visual impairment", need: true },
  { re: r(String.raw`\b(?:deaf|hearing (?:impair\w*|loss))\b`), dim: "access", w: 1, label: "Hearing", need: true },
  { re: r(String.raw`\b(?:read(?:ing)?[- ](?:heavy|levels?|ages?)|struggl\w* (?:to|with) read\w*|weak readers?)\b`), dim: "access", w: 0.9, label: "Reading load", need: true },
  { re: r(String.raw`\b(?:accessib\w*|inclusi\w*|text[- ]to[- ]speech|read aloud|subtitles|captions)\b`), dim: "access", w: 0.8, label: "Accessibility" },
  { re: r(String.raw`\b(?:left behind|fall(?:ing)? behind)\b`), dim: "access", w: 0.3, label: "At risk" },

  { re: r(String.raw`\b(?:step[- ]by[- ]step|structur\w*|scaffold\w*|worked examples?)\b`), dim: "scaffold", w: 0.9, label: "Structure" },
  { re: r(String.raw`\bguid(?:e|ed|ance|ing)\b`), dim: "scaffold", w: 0.6, label: "Guidance" },
  { re: r(String.raw`\b(?:overwhelm\w*|cognitive load|confus\w*)\b`), dim: "scaffold", w: 0.6, label: "Overload" },
  { re: r(String.raw`\b(?:i (?:need|want|have) to (?:steer|lead|control)|teacher[- ]led|in control|on track)\b`), dim: "scaffold", w: 0.8, label: "Teacher-led" },
  { re: r(String.raw`\b(?:focus\w*|on task|distract\w*)\b`), dim: "scaffold", w: 0.5, label: "Focus" },

  { re: r(String.raw`\b(?:creat\w*|mak(?:e|ing) (?:things|stuff|their own|something)|build\w*)\b`), dim: "creation", w: 0.9, label: "Making" },
  { re: r(String.raw`\bdesign\w*`), dim: "creation", w: 0.7, label: "Design" },
  { re: r(String.raw`\b(?:cod(?:e|ing)|programm\w*)\b`), dim: "creation", w: 0.9, label: "Coding" },
  { re: r(String.raw`\b(?:videos?|podcasts?|animation\w*)\b`), dim: "creation", w: 0.6, label: "Media" },
  { re: r(String.raw`\b(?:projects?|portfolios?)\b`), dim: "creation", w: 0.6, label: "Projects" },
];

interface ConstraintRule {
  re: RegExp;
  id: ConstraintId;
  label: string;
}

// prettier-ignore
const CONSTRAINT_RULES: ConstraintRule[] = [
  { re: r(String.raw`\b(?:log ?-?ins?|logging in|passwords?|accounts?|sign[- ]?ups?|usernames?)\b`), id: "fewLogins", label: "Few logins" },
  { re: r(String.raw`\b(?:(?:one|a single|only one|1) (?:computer|laptop|screen|projector|ipad|device)|no (?:devices|laptops|ipads|chromebooks)|shared (?:ipads?|laptops?|devices?|chromebooks?)|phones? (?:are )?(?:banned|not allowed))\b`), id: "sharedDevices", label: "Shared devices" },
  { re: r(String.raw`\b(?:privacy|data protection|gdpr|safeguarding|adverts?|ads|personal data)\b`), id: "privacy", label: "Privacy first" },
  { re: r(String.raw`\b(?:set[- ]?up|setting up|onboarding|learning curve|complicated|fiddly|takes (?:too )?long)\b`), id: "quickSetup", label: "Quick to start" },
  { re: r(String.raw`\b(?:cost|costs|price|expensive|budget|subscriptions?)\b`), id: "lowCost", label: "Low cost" },
];

const AI_RE = r(String.raw`\b(?:ai|a\.i\.|chat ?gpt|chatbots?|artificial intelligence|generative)\b`);
const ANSWER_GIVING_RE = /\b(?:gives?|giving|hands?|handing|tells?|telling) (?:them |the kids |students )?(?:the |all the )?answers?\b|\bcheat\w*|\bdo(?:es|ing)? (?:the|their) (?:work|homework|thinking) for them\b/;
const NEGATOR_RE = /\b(?:not|no|never|without|avoid|hate|less|don't|doesn't|didn't|won't|isn't|aren't|can't|instead of|rather than|stop)\b/;

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
};

function toNumber(word: string): number | null {
  if (/^\d+$/.test(word)) return Number(word);
  const parts = word.split(/[- ]/);
  let total = 0;
  for (const p of parts) {
    const n = NUMBER_WORDS[p];
    if (n === undefined) return null;
    total += n;
  }
  return total;
}

const NUM = String.raw`(\d{1,3}|(?:twenty|thirty|forty|fifty)(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen)`;

// prettier-ignore
const SUBJECTS: { re: RegExp; label: string; group: Subject }[] = [
  { re: /\bphysics\b/, label: "Physics", group: "science" },
  { re: /\bchemistry\b/, label: "Chemistry", group: "science" },
  { re: /\bbiology\b/, label: "Biology", group: "science" },
  { re: /\bscience\b/, label: "Science", group: "science" },
  { re: /\b(?:maths?|mathematics|algebra|geometry|statistics)\b/, label: "Maths", group: "maths" },
  { re: /\b(?:teach(?:ing)?|in|for) (?:year \w+ )?english\b|\benglish (?:lit\w*|language|lessons?|class(?:es)?|department)\b|\bliteracy\b/, label: "English", group: "english" },
  { re: /\b(?:history|geography|religious education|citizenship)\b/, label: "Humanities", group: "humanities" },
  { re: /\b(?:french|spanish|german|mandarin|mfl|modern (?:foreign )?languages)\b/, label: "Languages", group: "languages" },
  { re: /\b(?:computing|computer science|ict)\b/, label: "Computing", group: "computing" },
  { re: /\b(?:art|music|drama|design and technology)\b/, label: "Arts", group: "arts" },
];

// prettier-ignore
const SETTINGS: { re: RegExp; label: string }[] = [
  { re: /\bstate school\b/, label: "State school" },
  { re: /\b(?:independent|private) school\b/, label: "Independent school" },
  { re: /\bacademy\b/, label: "Academy" },
  { re: /\bspecial school\b/, label: "Special school" },
  { re: /\b(?:pru|alternative provision)\b/, label: "Alternative provision" },
];

function normalise(text: string): string {
  return text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
}

function sentenceAt(original: string, index: number): string {
  const start = Math.max(
    original.lastIndexOf(".", index - 1),
    original.lastIndexOf("?", index - 1),
    original.lastIndexOf("!", index - 1),
  );
  const ends = [".", "?", "!"].map((c) => original.indexOf(c, index)).filter((i) => i >= 0);
  const end = ends.length ? Math.min(...ends) + 1 : original.length;
  return original.slice(start + 1, end).trim();
}

function isNegated(text: string, index: number): boolean {
  const before = text.slice(Math.max(0, index - 48), index);
  const clause = before.split(/[.,;!?]/).pop() ?? "";
  const words = clause.trim().split(/\s+/).slice(-5).join(" ");
  return NEGATOR_RE.test(words);
}

function readAges(t: string): { ages: [number, number]; label: string; at: number } | null {
  const found = readAgesInner(t);
  if (!found) return null;
  return { ...found, at: Math.max(0, t.indexOf(found.hit)) };
}

function readAgesInner(t: string): { ages: [number, number]; label: string; hit: string } | null {
  let m = new RegExp(String.raw`\byear ${NUM}s?\b`).exec(t);
  if (m) {
    const n = toNumber(m[1]);
    if (n !== null && n >= 1 && n <= 13) return { ages: [n + 4, n + 5], label: `Year ${n} · ${n + 4}–${n + 5}`, hit: m[0] };
  }
  m = new RegExp(String.raw`\b(?:grade ${NUM}|${NUM}(?:st|nd|rd|th)? grade)\b`).exec(t);
  if (m) {
    const n = toNumber(m[1] ?? m[2]);
    if (n !== null && n <= 12) return { ages: [n + 5, n + 6], label: `Grade ${n} · ${n + 5}–${n + 6}`, hit: m[0] };
  }
  m = new RegExp(String.raw`\b(?:ages? )?${NUM}(?: ?(?:-|to|–) ?${NUM})?[- ]years?[- ]olds?\b`).exec(t);
  if (m) {
    const a = toNumber(m[1]);
    const b = m[2] ? toNumber(m[2]) : a;
    if (a !== null && b !== null) return { ages: [a, b], label: a === b ? `Age ${a}` : `Ages ${a}–${b}`, hit: m[0] };
  }
  m = /\b(?:key stage|ks) ?([1-4]|one|two|three|four)\b/.exec(t);
  if (m) {
    const k = toNumber(m[1]) ?? 3;
    const map: Record<number, [number, number]> = { 1: [5, 7], 2: [7, 11], 3: [11, 14], 4: [14, 16] };
    return { ages: map[k], label: `KS${k} · ${map[k][0]}–${map[k][1]}`, hit: m[0] };
  }
  { const h = /\breception\b/.exec(t); if (h) return { ages: [4, 5], label: "Reception · 4–5", hit: h[0] }; }
  { const h = /\bgcses?\b/.exec(t); if (h) return { ages: [14, 16], label: "GCSE · 14–16", hit: h[0] }; }
  { const h = /\b(?:a[- ]levels?|sixth form)\b/.exec(t); if (h) return { ages: [16, 18], label: "Sixth form · 16–18", hit: h[0] }; }
  { const h = /\bprimary\b/.exec(t); if (h) return { ages: [5, 11], label: "Primary · 5–11", hit: h[0] }; }
  { const h = /\bsecondary\b/.exec(t); if (h) return { ages: [11, 16], label: "Secondary · 11–16", hit: h[0] }; }
  { const h = /\b(?:university|undergrad\w*)\b/.exec(t); if (h) return { ages: [18, 22], label: "University · 18+", hit: h[0] }; }
  return null;
}

function lensFor(question: number, dim: Dim): number {
  const lens = PROMPTS[question]?.lens ?? { all: 1 };
  return (lens.all ?? 1) * (lens[dim] ?? 1);
}

/** Signals heard in one answer. Used live (chips) and for the profile. */
export function readAnswer(answer: string, question: number): Signal[] {
  const t = normalise(answer);
  const out = new Map<string, Signal>();
  const abandon = PROMPTS[question]?.id === "abandon";

  const ctx = (key: string, label: string, at: number) =>
    out.set(key, { key, kind: "context", label, weight: 0, sentence: "", question, at });
  const ages = readAges(t);
  if (ages) ctx("ctx:age", ages.label, ages.at);
  for (const s of SUBJECTS) {
    const m = s.re.exec(t);
    if (m) {
      ctx("ctx:subject", s.label, m.index);
      break;
    }
  }
  const size = new RegExp(String.raw`\b${NUM} (?:students|pupils|kids|children|learners)\b`).exec(t);
  if (size) {
    const n = toNumber(size[1]);
    if (n !== null) ctx("ctx:size", `${n} students`, size.index);
  }
  for (const s of SETTINGS) {
    const m = s.re.exec(t);
    if (m) {
      ctx("ctx:setting", s.label, m.index);
      break;
    }
  }

  for (const rule of DIM_RULES) {
    rule.re.lastIndex = 0;
    for (const m of t.matchAll(rule.re)) {
      const neg = rule.negatable !== false && isNegated(t, m.index);
      const w = rule.w * (neg ? -0.6 : 1) * lensFor(question, rule.dim);
      const key = `${rule.dim}:${rule.label}`;
      const prev = out.get(key);
      if (prev && Math.abs(prev.weight) >= Math.abs(w)) continue;
      out.set(key, {
        key,
        kind: "dim",
        dim: rule.dim,
        label: rule.label,
        weight: w,
        sentence: sentenceAt(answer, m.index),
        question,
        at: m.index,
      });
    }
  }

  for (const rule of CONSTRAINT_RULES) {
    rule.re.lastIndex = 0;
    const m = rule.re.exec(t);
    if (m) out.set(`c:${rule.id}`, { key: `c:${rule.id}`, kind: "constraint", constraint: rule.id, label: rule.label, weight: 0, sentence: sentenceAt(answer, m.index), question, at: m.index });
  }

  AI_RE.lastIndex = 0;
  const ai = AI_RE.exec(t);
  if (ai || ANSWER_GIVING_RE.test(t)) {
    const against = abandon || ANSWER_GIVING_RE.test(t) || (ai !== null && isNegated(t, ai.index));
    const id: ConstraintId = against ? "avoidAI" : "welcomeAI";
    out.set(`c:${id}`, {
      key: `c:${id}`,
      kind: "constraint",
      constraint: id,
      label: against ? "No answer-giving AI" : "AI welcome",
      weight: 0,
      sentence: sentenceAt(answer, ai?.index ?? 0),
      question,
      at: ai?.index ?? t.search(ANSWER_GIVING_RE),
    });
  }

  return [...out.values()];
}

/**
 * Follow-ups are corrections, said after the teacher has seen Meno's reading. They count for
 * more than a first answer; what they say about the class, its subject, its size or AI replaces
 * what was said before; and what they push back on is damped, not just nudged.
 */
export const FOLLOW_UP_WEIGHT = 1.6;
const FOLLOW_UP_DAMP = 0.35;

/** Combine six answers, and any follow-ups, into one classroom vector plus context and constraints. */
export function buildProfile(answers: string[], followUps: string[] = []): Profile {
  const raw = DIMS.map(() => 0.1);
  const signals: Signal[] = [];
  let ages: Profile["ages"] = null;
  let ageLabel: string | null = null;
  let subject: Profile["subject"] = null;
  let size: number | null = null;
  const constraints = new Set<ConstraintId>();
  const needs: string[] = [];
  const sentenceWeight = new Map<string, number>();

  answers.forEach((answer, q) => {
    const t = normalise(answer);
    for (const s of readAnswer(answer, q)) {
      signals.push(s);
      if (s.kind === "dim" && s.dim) {
        raw[DIMS.indexOf(s.dim)] += s.weight;
        if (q > 0 && s.sentence) sentenceWeight.set(s.sentence, (sentenceWeight.get(s.sentence) ?? 0) + Math.abs(s.weight));
        const rule = DIM_RULES.find((x) => x.dim === s.dim && x.label === s.label);
        if (rule?.need && !needs.includes(s.label)) needs.push(s.label);
      }
      if (s.kind === "constraint" && s.constraint) constraints.add(s.constraint);
    }
    if (!ages) {
      const a = readAges(t);
      if (a) {
        ages = a.ages;
        ageLabel = a.label;
      }
    }
    if (!subject) {
      const s = SUBJECTS.find((x) => x.re.test(t));
      if (s) subject = { label: s.label, group: s.group };
    }
    if (size === null) {
      const m = new RegExp(String.raw`\b${NUM} (?:students|pupils|kids|children|learners)\b`).exec(t);
      if (m) size = toNumber(m[1]);
    }
  });

  if (constraints.has("avoidAI")) constraints.delete("welcomeAI");

  followUps.forEach((answer, r) => {
    const q = PROMPTS.length + r; // past the six prompts: no lens, read as said
    const t = normalise(answer);
    const damped = new Set<Dim>();
    for (const s of readAnswer(answer, q)) {
      signals.push(s);
      if (s.kind === "dim" && s.dim) {
        const i = DIMS.indexOf(s.dim);
        if (s.weight < 0 && !damped.has(s.dim)) {
          damped.add(s.dim);
          raw[i] = raw[i] * FOLLOW_UP_DAMP + s.weight;
        } else if (s.weight > 0) {
          raw[i] += s.weight * FOLLOW_UP_WEIGHT;
          if (s.sentence) sentenceWeight.set(s.sentence, (sentenceWeight.get(s.sentence) ?? 0) + s.weight * FOLLOW_UP_WEIGHT);
        }
        const rule = DIM_RULES.find((x) => x.dim === s.dim && x.label === s.label);
        if (rule?.need && s.weight > 0 && !needs.includes(s.label)) needs.push(s.label);
      }
      if (s.kind === "constraint" && s.constraint) {
        // a change of mind on AI replaces the old stance; "I don't mind logins" lifts that one
        if (s.constraint === "avoidAI") constraints.delete("welcomeAI");
        if (s.constraint === "welcomeAI") constraints.delete("avoidAI");
        const isAI = s.constraint === "avoidAI" || s.constraint === "welcomeAI";
        if (!isAI && isNegated(t, s.at)) constraints.delete(s.constraint);
        else constraints.add(s.constraint);
      }
    }
    const a = readAges(t);
    if (a) {
      ages = a.ages;
      ageLabel = a.label;
    }
    const sub = SUBJECTS.find((x) => x.re.test(t));
    if (sub) subject = { label: sub.label, group: sub.group };
    const m = new RegExp(String.raw`\b${NUM} (?:students|pupils|kids|children|learners)\b`).exec(t);
    if (m) size = toNumber(m[1]);
  });

  const max = Math.max(...raw.map(Math.abs), 1e-9);
  const vector = raw.map((x) => Math.round((x / max) * 1000) / 1000);

  const quotes = [...sentenceWeight.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([s]) => s);

  const year = (ageLabel as string | null)?.split(" · ")[0];
  const subj = (subject as Profile["subject"])?.label;
  const contextLabel =
    year && subj ? `${year} ${subj.toLowerCase()}` : year ?? subj ?? "Your classroom";

  return {
    vector,
    ages,
    ageLabel,
    subject,
    size,
    constraints: [...constraints],
    needs,
    signals,
    quotes,
    contextLabel,
    followUps: followUps.length,
  };
}
