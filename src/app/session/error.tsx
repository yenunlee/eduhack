"use client";

import { useEffect } from "react";
import { useSession } from "@/components/session/shell";

/**
 * A step that fails stays inside its own boundary: the header, the orb and the pill keep
 * working, and the teacher can try the step again or start over.
 */
export default function SessionError({ error, retry }: { error: unknown; retry: () => void }) {
  const { restart } = useSession();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="dialogue step-fault" role="alert">
      <p className="check-kicker mono">Something went wrong</p>
      <h1 className="question">That step didn’t load.</h1>
      <p className="hint">Your answers so far are kept. Try the step again, or start a new dialogue.</p>
      <div className="check-actions">
        <button className="btn btn-primary" onClick={() => retry()}>
          Try again
        </button>
        <button className="btn btn-ghost" onClick={() => { restart(); retry(); }}>
          Start over
        </button>
      </div>
    </div>
  );
}
