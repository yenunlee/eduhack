export const PROMPT_VERSION = "meno-needs-v1.0.5";
export const LIMITS = Object.freeze({
  maxTurns: 20,
  maxAnswerChars: 4000,
  maxTranscriptChars: 32000,
  maxRequestBytes: 20000,
  maxProviderBytes: 100000,
  sessionTtlSeconds: 1800,
  maxSessions: 500,
  maxRequestsPerSession: 32,
  maxConcurrentRequests: 8,
});
export interface InterviewConfig { apiKey: string; model: string; timeoutMs: number; demoAvailable: boolean }
export function readConfig(env: Record<string, string | undefined> = process.env): InterviewConfig {
  const timeout = Number(env.OPENAI_INTERVIEW_TIMEOUT_MS ?? 30000);
  const requestedModel = env.OPENAI_INTERVIEW_MODEL?.trim();
  return {
    apiKey: env.OPENAI_API_KEY?.trim() ?? "",
    model: requestedModel && /^[a-zA-Z0-9._:-]{1,100}$/.test(requestedModel) ? requestedModel : "gpt-5.4-mini-2026-03-17",
    timeoutMs: Number.isFinite(timeout) ? Math.min(60000, Math.max(1000, timeout)) : 30000,
    demoAvailable: env.INTERVIEW_DEMO_ENABLED !== "false",
  };
}
