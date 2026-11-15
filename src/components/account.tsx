"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, UserRound } from "lucide-react";
import { mutate, useWorkspace } from "./workspace";
import { Back, PageIntro } from "./shared";

export function SignIn({ teacherOnly = false }: { teacherOnly?: boolean }) {
  const { ready, user, local, refresh } = useWorkspace(),
    router = useRouter();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function change(action: string, data?: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      await mutate("session/" + action, data);
      await refresh();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }
  function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    void change(
      "login",
      local
        ? { account: teacherOnly ? "teacher" : form.get("account"), demo: true }
        : { account: form.get("account"), password: form.get("password") },
    );
  }
  if (!ready) return <p>Connecting…</p>;
  return (
    <section className="account-form">
      {user ? (
        <>
          <div className="account-identity">
            <span>
              <UserRound size={24} />
            </span>
            <div>
              <h2>{user.name}</h2>
              <p>{user.role}</p>
            </div>
          </div>
          <button
            className="btn light"
            disabled={busy}
            onClick={() => void change("logout")}
          >
            Sign out
          </button>
        </>
      ) : (
        <form onSubmit={login} className="request-form">
          {teacherOnly && (
            <p>Sign in to keep your classroom evaluation private.</p>
          )}
          {local && !teacherOnly && (
            <label>
              Demo account
              <select name="account" defaultValue="teacher">
                <option value="teacher">Teacher</option>
                <option value="teacher2">Second teacher</option>
                <option value="reviewer">Reviewer</option>
                <option value="moderator">Moderator</option>
              </select>
            </label>
          )}
          {!local && (
            <>
              <label>
                Account
                <input name="account" required autoComplete="username" />
              </label>
              <label>
                Password
                <input
                  name="password"
                  required
                  type="password"
                  autoComplete="current-password"
                />
              </label>
            </>
          )}
          <button disabled={busy} className="btn dark">
            {busy
              ? "Signing in…"
              : teacherOnly && local
                ? "Continue as demo teacher"
                : local
                  ? "Continue with demo account"
                  : "Sign in"}
            <ArrowRight size={16} />
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </section>
  );
}
export function Account() {
  const { user } = useWorkspace();
  return (
    <div className="narrow page">
      <Back />
      <PageIntro title="Account" />
      <SignIn />
      {user && (
        <div className="actions account-links">
          <Link
            className="text-link"
            href={
              user.role === "moderator"
                ? "/moderation"
                : user.role === "reviewer"
                  ? "/review"
                  : "/reports"
            }
          >
            Open{" "}
            {user.role === "moderator"
              ? "moderation"
              : user.role === "reviewer"
                ? "assigned reviews"
                : "my reports"}{" "}
            <ArrowRight size={15} />
          </Link>
        </div>
      )}
    </div>
  );
}
