/** Only these deliberate, public messages cross the HTTP boundary. */
export class InterviewFailure extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly retryable = false,
    /** Fixed validator paths/rules only; never raw model values or user text. Server diagnostics only. */
    public readonly diagnostic?: { path: string; rule: string },
  ) { super(message); this.name = "InterviewFailure"; }
}
export const invalidOutput = (path = "response", rule = "structured_output") => new InterviewFailure("INVALID_PROVIDER_RESPONSE", "The interview returned an incomplete or unsupported assessment. Please retry your answer.", 502, true, { path, rule });
export const invalidRequest = () => new InterviewFailure("INVALID_REQUEST", "Please send a valid interview action and answer.", 400);
export function publicFailure(error: unknown): InterviewFailure {
  return error instanceof InterviewFailure ? error : new InterviewFailure("INTERNAL_ERROR", "The interview could not continue. Please try again.", 500, true);
}
