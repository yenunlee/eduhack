"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { catalogue } from "@/lib/catalogue";
import type { Snapshot } from "@/lib/contracts";
const initial: Snapshot = {
  user: null,
  tools: catalogue,
  reports: [],
  submissions: [],
  local: false,
};
export class ApiError extends Error {
  constructor(
    message: string,
    public href?: string,
  ) {
    super(message);
  }
}
export async function mutate(
  path: string,
  data?: FormData | Record<string, unknown>,
  key?: string,
  method = "POST",
) {
  const headers = new Headers();
  let body: BodyInit | undefined;
  if (data instanceof FormData) body = data;
  else if (data) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(data);
  }
  if (key) headers.set("Idempotency-Key", key);
  const res = await fetch("/api/" + path, { method, headers, body });
  const result = await res.json();
  if (!res.ok)
    throw new ApiError(result.error || "Request failed.", result.href);
  return result as { id?: string; url?: string };
}
type Workspace = Snapshot & {
  ready: boolean;
  notice: string;
  refresh: () => Promise<void>;
};
const State = createContext<Workspace | null>(null);
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(initial),
    [ready, setReady] = useState(false),
    [notice, setNotice] = useState("");
  const seq = useRef(0);
  const refresh = useCallback(async () => {
    const version = ++seq.current;
    try {
      const r = await fetch("/api/workspace", { cache: "no-store" });
      if (!r.ok) throw Error("Could not load the workspace.");
      const next: Snapshot = await r.json();
      if (version === seq.current) {
        setData(next);
        setReady(true);
        setNotice("");
      }
    } catch {
      if (version === seq.current)
        setNotice("Connection interrupted. Reconnecting…");
    }
  }, []);
  useEffect(() => {
    const initialLoad = setTimeout(() => void refresh(), 0);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      clearTimeout(initialLoad);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);
  const pending = data.reports.some(
    (r) => r.status === "queued" || r.status === "running",
  );
  useEffect(() => {
    if (!pending && !notice) return;
    const t = setInterval(() => void refresh(), 2000);
    return () => clearInterval(t);
  }, [pending, notice, refresh]);
  return (
    <State.Provider value={{ ...data, ready, notice, refresh }}>
      {children}
    </State.Provider>
  );
}
export function useWorkspace() {
  const s = useContext(State);
  if (!s) throw Error("Workspace required");
  return s;
}
