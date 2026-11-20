import type { Profile } from "./interpret";
import type { CategoryId } from "./catalog";
import type { Dim } from "./dimensions";

export interface InterviewMessage { role: "user" | "assistant"; content: string }
export interface InterviewAssessment {
  category: CategoryId | null;
  categoryConfidence: number;
  dimensions: { id: Dim; value: number | null; confidence: number; evidence: string[] }[];
  missing: string[];
  summary: string;
}
export interface InterviewRequest {
  action: "start" | "answer" | "refine";
  sessionToken?: string;
  answer?: string;
  demo?: boolean;
}
export interface InterviewResponse {
  outcome: "interviewing" | "ready" | "unsupported";
  sessionToken: string;
  messages: InterviewMessage[];
  question: { text: string; hint: string } | null;
  complete: boolean;
  profile: Profile | null;
  assessment: InterviewAssessment;
  provider: "openai" | "anthropic" | "demo";
  turn: number;
  maxTurns: number;
}
export interface InterviewStatus {
  provider: "openai" | "anthropic";
  configured: boolean;
  model: string;
  demoAvailable: boolean;
  promptVersion: string;
  limits: { maxTurns: number; maxAnswerChars: number; sessionTtlSeconds: number };
}
export interface InterviewError { error: { code: string; message: string; retryable: boolean } }
