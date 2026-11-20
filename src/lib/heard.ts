import { DIMS, DIMENSIONS, type Dim } from "./dimensions";
import type { ConstraintId, Profile } from "./interpret";

/**
 * What Meno heard, said back as short claims built deterministically from the profile: who the
 * class is, what it needs most, what to push back on, what to avoid. The evaluation shows their
 * labels; the follow-up round shows them as its hint, so the teacher has something to correct.
 */

export type ClaimTarget =
  | { kind: "context" }
  | { kind: "dim"; dim: Dim; sign: 1 | -1 }
  | { kind: "constraint"; id: ConstraintId };

export interface Claim {
  id: string;
  /** What Meno says back, in the second person. */
  text: string;
  /** Short name for the ledger and the results. */
  label: string;
  /** The teacher's own words the claim rests on. */
  said: string | null;
  target: ClaimTarget;
}

export const CONSTRAINT_LABEL: Record<ConstraintId, string> = {
  fewLogins: "Few logins",
  sharedDevices: "Shared devices",
  avoidAI: "No answer-giving AI",
  welcomeAI: "AI welcome",
  privacy: "Privacy first",
  quickSetup: "Quick to start",
  lowCost: "Low cost",
};

const DIM_FOR: Record<Dim, string> = {
  practice: "What they learn needs to stick. Right now it fades.",
  feedback: "They need to know quickly when they’re wrong.",
  inquiry: "Lessons come alive when they predict and test.",
  adaptivity: "Your room moves at many different speeds.",
  collaboration: "They learn best by talking it through with each other.",
  play: "Energy and motivation need a lift.",
  insight: "You need to see who actually understands.",
  access: "Some learners get lost in reading-heavy tools.",
  scaffold: "They need clear, step-by-step structure.",
  creation: "They learn by making things.",
};

const DIM_AGAINST: Record<Dim, string> = {
  practice: "Drill and repetition aren’t what this class needs.",
  feedback: "Instant right-or-wrong feedback isn’t the point here.",
  inquiry: "Open-ended exploration isn’t what you’re after.",
  adaptivity: "The class mostly moves together.",
  collaboration: "You’d rather they work on their own.",
  play: "You’d rather keep games and points out of it.",
  insight: "You don’t need more data on the class.",
  access: "Accessibility isn’t a pressing need in this room.",
  scaffold: "You don’t want to over-structure it.",
  creation: "Making things isn’t the goal right now.",
};

const CONSTRAINT_FOR: Record<ConstraintId, string> = {
  avoidAI: "No AI that hands them the answers.",
  welcomeAI: "AI tools are welcome in your room.",
  fewLogins: "Student logins would put you off.",
  sharedDevices: "They share devices, or work from one screen.",
  privacy: "Student data and privacy come first.",
  quickSetup: "It has to work without a long set-up.",
  lowCost: "It has to be free, or close to it.",
};

// Needs the access claim already describes in its own words.
const NEEDS_ALREADY_SAID = new Set(["Reading load", "At risk"]);

const CONSTRAINT_ORDER: ConstraintId[] = ["avoidAI", "welcomeAI", "fewLogins", "sharedDevices", "privacy", "quickSetup", "lowCost"];

/** At most this many claims: enough to catch a misreading, short enough to stay a conversation. */
export const MAX_CLAIMS = 6;
const STRONG = 0.4; // a dimension reads as heard at 40% of the strongest
const AGAINST = -0.25; // and as pushed back on below this

function clip(s: string, max = 150): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf(", "));
  return `${(stop > 60 ? cut.slice(0, stop) : cut.slice(0, cut.lastIndexOf(" "))).trim()}…`;
}

function contextClaim(profile: Profile, room: string | undefined): Claim | null {
  const stage = profile.ageLabel?.split(" · ")[0] ?? null;
  const subj = profile.subject ? (profile.subject.label === "English" ? "English" : profile.subject.label.toLowerCase()) : null;
  if (!stage && !subj && !profile.size) return null;
  const lower = new Set(["Primary", "Secondary", "University", "Sixth form"]);
  const isAge = stage?.startsWith("Age") ?? false;
  const level = stage && !isAge ? (lower.has(stage) ? stage.toLowerCase() : stage) : null;
  let who = [level, subj].filter(Boolean).join(" ");
  if (isAge && stage) who = who ? `${who}, ${stage.toLowerCase()}` : `children ${stage.toLowerCase().replace(/^ages?/, "aged")}`;
  const size = profile.size ? `about ${profile.size} students` : null;
  const text = who ? `You teach ${who}${size ? `, ${size}` : ""}.` : `You teach a class of ${size}.`;
  const label = [profile.ageLabel?.split(" · ")[0], profile.subject?.label].filter(Boolean).join(" ") || `${profile.size} students`;
  return { id: "context", text, label, said: room ? clip(room.trim()) : null, target: { kind: "context" } };
}

function strongest(profile: Profile, dim: Dim, sign: 1 | -1): string | null {
  const s = profile.signals
    .filter((x) => x.kind === "dim" && x.dim === dim && Math.sign(x.weight) === sign && x.sentence)
    .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))[0];
  return s ? clip(s.sentence) : null;
}

/** What Meno heard, most consequential first: who, what the class needs, what to avoid. */
export function claimsFor(profile: Profile, answers: string[]): Claim[] {
  const out: Claim[] = [];
  const ctx = contextClaim(profile, answers[0]);
  if (ctx) out.push(ctx);

  const ranked = DIMS.map((dim, i) => ({ dim, v: profile.vector[i] }));
  const pos = ranked.filter((x) => x.v >= STRONG).sort((a, b) => b.v - a.v).slice(0, 3);
  for (const { dim } of pos) {
    const named = profile.needs.filter((n) => !NEEDS_ALREADY_SAID.has(n)).map((n) => (/^[A-Z]{2,}$/.test(n) ? n : n.toLowerCase()));
    const needs = dim === "access" && named.length ? ` ${named.join(", ")}.` : "";
    out.push({
      id: `dim:${dim}`,
      text: needs ? `${DIM_FOR.access.replace(/\.$/, ":")}${needs}` : DIM_FOR[dim],
      label: DIMENSIONS[dim].name,
      said: strongest(profile, dim, 1),
      target: { kind: "dim", dim, sign: 1 },
    });
  }
  const neg = ranked.filter((x) => x.v <= AGAINST).sort((a, b) => a.v - b.v)[0];
  if (neg) {
    out.push({
      id: `dim:-${neg.dim}`,
      text: DIM_AGAINST[neg.dim],
      label: `Less ${DIMENSIONS[neg.dim].name.toLowerCase()}`,
      said: strongest(profile, neg.dim, -1),
      target: { kind: "dim", dim: neg.dim, sign: -1 },
    });
  }

  const cons = CONSTRAINT_ORDER.filter((c) => profile.constraints.includes(c)).slice(0, 2);
  for (const id of cons) {
    const s = profile.signals.find((x) => x.kind === "constraint" && x.constraint === id);
    out.push({
      id: `c:${id}`,
      text: CONSTRAINT_FOR[id],
      label: CONSTRAINT_LABEL[id],
      said: s?.sentence ? clip(s.sentence) : null,
      target: { kind: "constraint", id },
    });
  }
  return out.slice(0, MAX_CLAIMS);
}
