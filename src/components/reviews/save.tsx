"use client";

import { toggleSavedTool, useSavedTools } from "./store";
import { MY_TOOLS } from "@/lib/reviews";
import "./save.css";

/**
 * Save a recommended tool to the teacher's profile, to use in class and review later. A tool the
 * teacher already uses is on the profile anyway, so it shows as saved and cannot be removed here.
 */
export function SaveTool({ toolId, name }: { toolId: string; name: string }) {
  const saved = useSavedTools().some((s) => s.toolId === toolId);
  const using = MY_TOOLS.some((u) => u.toolId === toolId);
  const on = saved || using;
  return (
    <button
      type="button"
      className="save-tool"
      aria-pressed={on}
      disabled={using}
      title={using ? "Already in your tools" : on ? "Saved to your profile" : "Save to your profile"}
      aria-label={using ? `${name} is already in your tools` : on ? `Remove ${name} from your tools` : `Save ${name} to your tools`}
      onClick={() => toggleSavedTool(toolId)}
    >
      <svg viewBox="0 0 12 12" aria-hidden>
        <path d="M3 1.75h6v8.75L6 8.4 3 10.5z" />
      </svg>
      {on ? "Saved" : "Save"}
    </button>
  );
}
