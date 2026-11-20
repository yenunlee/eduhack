import type { InterviewStatus } from "../../../lib/interview-contract";
import { LIMITS, PROMPT_VERSION, readAnthropicConfig, readConfig, readLiveProvider } from "../../../server/interview/config";
import { DemoInterviewProvider } from "../../../server/interview/demo-provider";
import { InterviewFailure, invalidRequest, publicFailure } from "../../../server/interview/errors";
import { AnthropicInterviewProvider, OpenAIInterviewProvider, readBoundedText } from "../../../server/interview/provider";
import { InterviewService } from "../../../server/interview/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff" };
const serviceVersion = `${PROMPT_VERSION}:sessions-v3`;
const globals = globalThis as typeof globalThis & {
  menoInterviewCache?: {
    version: string; service: InterviewService;
    serviceClass: typeof InterviewService; providerClass: typeof OpenAIInterviewProvider; errorClass: typeof InterviewFailure;
  };
  menoInterviewServiceV1?: unknown;
};
// Retire the unversioned development cache from the initial implementation.
delete globals.menoInterviewServiceV1;
function service(): InterviewService {
  const cached = globals.menoInterviewCache;
  if (cached?.version === serviceVersion && cached.serviceClass === InterviewService && cached.providerClass === OpenAIInterviewProvider && cached.errorClass === InterviewFailure) return cached.service;
  cached?.service.dispose();
  const interviewService = new InterviewService({ liveProvider: () => readLiveProvider(), providers: {
    anthropic: { id: "anthropic", generate: (input, signal) => new AnthropicInterviewProvider(readAnthropicConfig()).generate(input, signal) },
    openai: { id: "openai", generate: (input, signal) => new OpenAIInterviewProvider(readConfig()).generate(input, signal) },
    demo: { id: "demo", generate: (input, signal) => {
      if (!readConfig().demoAvailable) throw new InterviewFailure("DEMO_DISABLED", "The demo is unavailable. Please use the live interview.", 503);
      if (signal?.aborted) throw new InterviewFailure("REQUEST_CANCELLED", "The interview request was cancelled.", 408, true);
      return new DemoInterviewProvider().generate(input);
    } },
  } });
  globals.menoInterviewCache = { version: serviceVersion, service: interviewService, serviceClass: InterviewService, providerClass: OpenAIInterviewProvider, errorClass: InterviewFailure };
  return interviewService;
}
export async function GET(): Promise<Response> {
  const config = readConfig();
  const provider = readLiveProvider();
  const live = provider === "anthropic" ? readAnthropicConfig() : config;
  const status: InterviewStatus = {
    provider, configured: Boolean(live.apiKey), model: live.model, demoAvailable: config.demoAvailable,
    promptVersion: PROMPT_VERSION,
    limits: { maxTurns: LIMITS.maxTurns, maxAnswerChars: LIMITS.maxAnswerChars, sessionTtlSeconds: LIMITS.sessionTtlSeconds },
  };
  return Response.json(status, { headers });
}
export async function POST(request: Request): Promise<Response> {
  try {
    if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) throw invalidRequest();
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin) throw new InterviewFailure("ORIGIN_NOT_ALLOWED", "Please open the interview on this site.", 403);
    const length = Number(request.headers.get("content-length"));
    if (Number.isFinite(length) && length > LIMITS.maxRequestBytes) throw new InterviewFailure("INPUT_TOO_LARGE", "The submitted content is too long. Please shorten it and try again.", 413);
    let value: unknown;
    try { value = JSON.parse(await readBoundedText(request, LIMITS.maxRequestBytes)); }
    catch (error) { if (error instanceof InterviewFailure) throw error; throw invalidRequest(); }
    const response = await service().handle(value, request.signal);
    return Response.json(response, { headers });
  } catch (error) {
    const failure = publicFailure(error);
    if (failure.diagnostic) console.warn("[interview.validation]", failure.diagnostic);
    return Response.json({ error: { code: failure.code, message: failure.message, retryable: failure.retryable } }, { status: failure.status, headers });
  }
}
