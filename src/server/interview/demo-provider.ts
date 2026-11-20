import { emptyTurn, type ModelTurn } from "./schema";
import type { InterviewProvider, ProviderInput } from "./provider";
import { INTERVIEW_DEMO_ANSWERS as SCRIPT, INTERVIEW_DEMO_FOLLOW_UP, demoStep } from "../../lib/questions";

/** Each question follows on from the answer before it, as the live interview's would (D-056). */
const QUESTIONS = [
  "What do you teach, and who are your students?",
  "What do you want your science students to be doing in lessons?",
  "Interactive simulations could let them test ideas safely. What should happen when a student gets stuck?",
  "Last one. What are you working with in terms of devices and budget?",
] as const;

/**
 * An explicit scripted fixture, never an interpreter or fallback for live failures. It only
 * advances on the scripted answers, and every quote it returns is taken from them word for word.
 */
export class DemoInterviewProvider implements InterviewProvider {
  readonly id = "demo" as const;
  async generate(input: ProviderInput): Promise<ModelTurn> {
    const turn = emptyTurn();
    const step = demoStep(input.transcript.filter(m => m.role === "user").map(m => m.content));
    const [who, , , means] = SCRIPT;
    const testing = "predict what will happen, then test their ideas", hint = "a hint that nudges them along";
    const context = turn.context, needs: string[] = [];
    if (step >= 1) Object.assign(context, { ages: [12, 14], ageLabel: "Ages 12–14", subject: { label: "Science", group: "science" }, contextLabel: "Demo science class", evidence: [who] });
    if (step >= 2) {
      turn.assessment.category = "sim"; turn.assessment.categoryConfidence = 0.9; turn.categoryEvidence = [testing];
      turn.assessment.dimensions = turn.assessment.dimensions.map(d => d.id === "inquiry" ? { ...d, value: 0.95, confidence: 0.9, evidence: [testing] } : d);
      needs.push("Predicting and testing ideas");
    }
    if (step >= 3) {
      turn.assessment.dimensions = turn.assessment.dimensions.map(d => d.id === "scaffold" ? { ...d, value: 0.7, confidence: 0.8, evidence: [hint] } : d);
      needs.push("Hints when stuck");
    }
    if (step >= 4) Object.assign(context, { constraints: ["sharedDevices", "lowCost"], constraintsChecked: true, evidence: [who, means] });
    context.needs = needs;
    turn.assessment.missing = step < SCRIPT.length ? ["The rest of the scripted sample"] : ["Other needs are unknown in this scripted sample."];
    turn.assessment.summary = step < SCRIPT.length
      ? "This is a scripted sample, not an AI assessment of your classroom."
      : "In this scripted sample, a science class needs simulations for predicting and testing ideas, with hints, shared devices and free access. These illustrative needs came from the sample text.";
    if (step < SCRIPT.length) {
      turn.question = { text: QUESTIONS[step], hint: `Scripted demo. Sample answer: ${SCRIPT[step]}` };
    } else if (input.action === "refine") {
      turn.question = { text: "What would you like to change about your class?", hint: `Scripted demo: any answer keeps the same sample class. Sample answer: ${INTERVIEW_DEMO_FOLLOW_UP}` };
    } else {
      turn.outcome = "ready"; turn.question = null;
    }
    return turn;
  }
}
