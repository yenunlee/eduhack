export const PROMPT_VERSION = "meno-needs-v1.0.6";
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

export type LiveProviderId = "openai" | "anthropic";
export interface AnthropicConfig { apiKey: string; model: string; timeoutMs: number }
/** Which live provider serves non-demo interviews. Defaults to openai; never chosen by a client. */
export function readLiveProvider(env: Record<string, string | undefined> = process.env): LiveProviderId {
  return env.INTERVIEW_PROVIDER?.trim().toLowerCase() === "anthropic" ? "anthropic" : "openai";
}
export function readAnthropicConfig(env: Record<string, string | undefined> = process.env): AnthropicConfig {
  const timeout = Number(env.ANTHROPIC_INTERVIEW_TIMEOUT_MS ?? 45000);
  const requestedModel = env.ANTHROPIC_INTERVIEW_MODEL?.trim();
  return {
    apiKey: env.ANTHROPIC_API_KEY?.trim() ?? "",
    model: requestedModel && /^[a-zA-Z0-9._:-]{1,100}$/.test(requestedModel) ? requestedModel : "claude-opus-5-5",
    timeoutMs: Number.isFinite(timeout) ? Math.min(60000, Math.max(1000, timeout)) : 45000,
  };
}
