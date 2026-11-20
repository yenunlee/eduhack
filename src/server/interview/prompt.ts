import { constants } from "node:fs";
import { open } from "node:fs/promises";
import path from "node:path";
import { PROMPT_VERSION } from "./config";
import { InterviewFailure } from "./errors";

/** Fixed local path: never a request parameter, URL, arbitrary file, or user upload. */
export async function loadInterviewInstructions(): Promise<string> {
  let handle;
  try {
    handle = await open(path.join(process.cwd(), "agent.md"), constants.O_RDONLY | constants.O_NOFOLLOW);
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size < 100 || stat.size > 40000) throw new Error("Invalid prompt file");
    const content = await handle.readFile("utf8");
    if (!content.startsWith(`# Meno interview agent\nVersion: ${PROMPT_VERSION}\n`)) throw new Error("Invalid prompt version");
    return content;
  } catch {
    throw new InterviewFailure("PROMPT_UNAVAILABLE", "The interview instructions are unavailable. Please try again later.", 503);
  } finally { await handle?.close(); }
}
