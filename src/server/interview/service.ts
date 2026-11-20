import { createHash, randomBytes } from "node:crypto";
import type { InterviewMessage, InterviewRequest, InterviewResponse } from "../../lib/interview-contract";
import { LIMITS } from "./config";
import { InterviewFailure, invalidOutput, invalidRequest } from "./errors";
import { loadInterviewInstructions } from "./prompt";
import type { InterviewProvider, ProviderInput } from "./provider";
import { toProfile, validateTurn, type ModelTurn } from "./schema";

interface Session {
  provider: InterviewProvider["id"]; messages: InterviewMessage[]; current: ModelTurn | null;
  turn: number; followUps: number; expiresAt: number; busy: boolean; requests: number;
  expiryTimer?: ReturnType<typeof setTimeout>;
}
export interface ServiceOptions {
  providers: Partial<Record<InterviewProvider["id"], InterviewProvider>>;
  /** Which provider serves non-demo interviews; evaluated per start. Defaults to openai. */
  liveProvider?: () => "openai" | "anthropic";
  instructions?: () => Promise<string>;
  now?: () => number;
  maxSessions?: number;
  ttlMs?: number;
}
/** No client-supplied profile/transcript/state is accepted. Tokens are opaque random bearer secrets. */
export class InterviewService {
  private sessions = new Map<string, Session>();
  private activeRequests = 0;
  private readonly now: () => number;
  constructor(private options: ServiceOptions) { this.now = options.now ?? Date.now; }
  dispose(): void { for (const id of this.sessions.keys()) this.remove(id); }
  private remove(id: string) { clearTimeout(this.sessions.get(id)?.expiryTimer); this.sessions.delete(id); }
  private prune() { for (const [id, s] of this.sessions) if (s.expiresAt <= this.now() && !s.busy) this.remove(id); }
  async handle(value: unknown, signal?: AbortSignal): Promise<InterviewResponse> {
    const request = parseRequest(value);
    this.prune();
    const starting = request.action === "start";
    if (this.activeRequests >= LIMITS.maxConcurrentRequests) throw new InterviewFailure("SESSION_CAPACITY", "The interview service is busy. Please try again shortly.", 503, true);
    const token = starting ? randomBytes(32).toString("base64url") : request.sessionToken!;
    const id = createHash("sha256").update(token).digest("hex");
    let session = this.sessions.get(id);
    if (starting) {
      if (this.sessions.size >= (this.options.maxSessions ?? LIMITS.maxSessions)) throw new InterviewFailure("SESSION_CAPACITY", "The interview service is busy. Please try again later.", 503, true);
      session = { provider: request.demo ? "demo" : (this.options.liveProvider?.() ?? "openai"), messages: [], current: null, turn: 0, followUps: 0, requests: 0,
        expiresAt: this.now() + (this.options.ttlMs ?? LIMITS.sessionTtlSeconds * 1000), busy: false };
      this.sessions.set(id, session);
      // Delete private transcript state even when no subsequent HTTP request triggers pruning.
      session.expiryTimer = setTimeout(() => this.remove(id), this.options.ttlMs ?? LIMITS.sessionTtlSeconds * 1000);
      session.expiryTimer.unref();
    }
    if (!session || session.expiresAt <= this.now()) throw new InterviewFailure("SESSION_EXPIRED", "This interview has expired or is unavailable. Please start a new interview.", 410);
    if (session.busy) throw new InterviewFailure("SESSION_BUSY", "Your previous answer is still being processed. Please wait before trying again.", 409, true);
    if (request.demo !== undefined && request.demo !== (session.provider === "demo")) throw invalidRequest();
    if (request.action === "answer" && session.current?.outcome !== "interviewing") throw new InterviewFailure("SESSION_COMPLETE", "This interview is complete. Choose refine to update your assessment.", 409);
    if (session.turn >= LIMITS.maxTurns) throw new InterviewFailure("INTERVIEW_LIMIT", "This interview has reached its limit. Please start a new interview with your current needs.", 422);
    if (session.requests >= LIMITS.maxRequestsPerSession) throw new InterviewFailure("INTERVIEW_LIMIT", "This interview has reached its request limit. Please start a new interview.", 422);
    const provider = this.options.providers[session.provider];
    if (!provider) { if (starting) this.remove(id); throw new InterviewFailure("PROVIDER_NOT_CONFIGURED", "The requested interview provider is unavailable.", 503); }
    const transcript: InterviewMessage[] = [...session.messages, ...(request.answer ? [{ role: "user" as const, content: request.answer }] : [])];
    if (transcript.reduce((total, m) => total + m.content.length, 0) > LIMITS.maxTranscriptChars) throw new InterviewFailure("INPUT_TOO_LARGE", "This interview has reached its text limit. Please start a new interview.", 413);
    session.busy = true;
    session.requests++;
    this.activeRequests++;
    try {
      const instructions = await (this.options.instructions ?? loadInterviewInstructions)();
      const turn = session.turn + (request.answer ? 1 : 0);
      let current: ModelTurn | undefined;
      let repair: ProviderInput["repair"];
      const activeSession = session;
      const assertActive = () => {
        if (activeSession.expiresAt <= this.now() || this.sessions.get(id) !== activeSession) throw new InterviewFailure("SESSION_EXPIRED", "This interview has expired or is unavailable. Please start a new interview.", 410);
        if (signal?.aborted) throw new InterviewFailure("REQUEST_CANCELLED", "The interview request was cancelled. You can retry your answer.", 408, true);
      };
      for (let attempt = 0; attempt < 2; attempt++) {
        assertActive();
        if (attempt > 0) {
          if (session.requests >= LIMITS.maxRequestsPerSession) throw new InterviewFailure("INTERVIEW_LIMIT", "This interview has reached its request limit. Please start a new interview.", 422);
          session.requests++;
        }
        // Provider errors (including HTTP, auth, rate limits, timeout and malformed envelopes) are never repaired.
        const raw = await provider.generate({ action: request.action, hasAnswer: request.answer !== undefined, transcript, previous: session.current, instructions, turn, ...(repair ? { repair } : {}) }, signal);
        try {
          const validated = validateTurn(raw, transcript, { live: session.provider !== "demo" });
          if (request.action === "refine" && !request.answer && validated.outcome !== "interviewing") throw invalidOutput("outcome", "reopen_requires_interviewing");
          if (starting && (validated.outcome !== "interviewing" || validated.assessment.category !== null || validated.assessment.dimensions.some(d => d.value !== null))) throw invalidOutput("outcome", "start_requires_unknown_category_and_needs");
          current = validated;
          break;
        } catch (error) {
          if (attempt !== 0 || !(error instanceof InterviewFailure) || error.code !== "INVALID_PROVIDER_RESPONSE") throw error;
          repair = error.diagnostic ?? { path: "response", rule: "semantic_validation" };
        }
      }
      assertActive();
      if (!current) throw invalidOutput();
      const followUps = session.followUps + (request.action === "refine" ? 1 : 0);
      const assistantText = current.question ? `${current.assessment.summary}\n\n${current.question.text}` : current.assessment.summary;
      const messages: InterviewMessage[] = [...transcript, { role: "assistant", content: assistantText }];
      // Commit only validated successful turns; retrying a provider failure keeps prior state intact.
      Object.assign(session, { current, messages, turn, followUps });
      return structuredClone({ outcome: current.outcome, sessionToken: token, messages, question: current.question,
        complete: current.outcome !== "interviewing", profile: toProfile(current, followUps, messages), assessment: current.assessment,
        provider: session.provider, turn, maxTurns: LIMITS.maxTurns });
    } catch (error) {
      if (starting) this.remove(id);
      throw error;
    } finally { session.busy = false; this.activeRequests--; }
  }
}

export function parseRequest(value: unknown): InterviewRequest {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw invalidRequest();
  const r = value as Record<string, unknown>;
  if (Object.keys(r).some(k => !["action", "sessionToken", "answer", "demo"].includes(k))) throw invalidRequest();
  if (!["start", "answer", "refine"].includes(r.action as string)) throw invalidRequest();
  if (r.demo !== undefined && typeof r.demo !== "boolean") throw invalidRequest();
  if (r.answer !== undefined && (typeof r.answer !== "string" || r.answer.trim().length === 0)) throw invalidRequest();
  if (typeof r.answer === "string" && r.answer.length > LIMITS.maxAnswerChars) throw new InterviewFailure("INPUT_TOO_LARGE", `Please keep each answer to ${LIMITS.maxAnswerChars} characters or fewer.`, 413);
  if (r.action === "start") { if (r.sessionToken !== undefined || r.answer !== undefined) throw invalidRequest(); }
  else {
    if (typeof r.sessionToken !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(r.sessionToken)) throw invalidRequest();
    if (r.action === "answer" && typeof r.answer !== "string") throw invalidRequest();
  }
  return { action: r.action as InterviewRequest["action"], ...(typeof r.sessionToken === "string" ? { sessionToken: r.sessionToken } : {}),
    ...(typeof r.answer === "string" ? { answer: r.answer.trim() } : {}), ...(typeof r.demo === "boolean" ? { demo: r.demo } : {}) };
}
