"use client";

import { audienceScore, type Audience } from "@/lib/reviews";
import { useSavedReviews } from "./store";
import "./scores.css";

const LABEL: Record<Audience, string> = { classroom: "Teachers", educator: "Educators" };

/**
 * Two audiences, side by side: teachers who used the tool in class, and educators who reviewed
 * it on its own. Both are platform-quantified; they are kept apart, never averaged together.
 */
export function AudienceScores({ toolId, className, variant = "inline" }: { toolId: string; className?: string; variant?: "inline" | "stats" }) {
  const mine = useSavedReviews();
  if (variant === "stats") {
    // As two cells of a stats row (the results cards): label, score, how many reviews.
    return (
      <span className={`aud-scores aud-stats${className ? ` ${className}` : ""}`}>
        {(["classroom", "educator"] as const).map((a) => {
          const s = audienceScore(toolId, a, mine);
          return (
            <span key={a} className="aud sl-stat" data-audience={a} title={`${LABEL[a]}: ${s.count} review${s.count === 1 ? "" : "s"}`}>
              <span className="sl-label mono">{LABEL[a]}</span>
              <span className="sl-value mono" data-empty={s.score === null || undefined}>{s.score ?? "–"}</span>
              <span className="sl-sub mono">{s.count ? `${s.count} review${s.count === 1 ? "" : "s"}` : "none yet"}</span>
            </span>
          );
        })}
      </span>
    );
  }
  return (
    <span className={`aud-scores${className ? ` ${className}` : ""}`}>
      {(["classroom", "educator"] as const).map((a) => {
        const s = audienceScore(toolId, a, mine);
        return (
          <span key={a} className="aud" data-audience={a} title={`${LABEL[a]}: ${s.count} review${s.count === 1 ? "" : "s"}`}>
            <b>{s.score ?? "–"}</b>
            {LABEL[a]}
            <span className="aud-count">{s.count ? `· ${s.count}` : "· none yet"}</span>
          </span>
        );
      })}
    </span>
  );
}
