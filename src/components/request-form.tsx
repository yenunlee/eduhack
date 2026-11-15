"use client";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Paperclip } from "lucide-react";
import { ages } from "@/lib/rubric";
import { categories, type Tool } from "@/lib/catalogue";
import { ApiError, mutate, useWorkspace } from "./workspace";
import { SignIn } from "./account";
import { Back, PageIntro } from "./shared";

function Options({ items }: { items: readonly string[] }) {
  return (
    <>
      {items.map((v) => (
        <option key={v}>{v}</option>
      ))}
    </>
  );
}
export function RequestForm({ tool }: { tool?: Tool }) {
  const { ready, user, refresh } = useWorkspace();
  const requestKey = useRef("");
  const router = useRouter();
  const [error, setError] = useState("");
  const [duplicate, setDuplicate] = useState<{
    href: string;
    label: string;
  } | null>(null);
  const [fileNames, setFileNames] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const submitted = useRef(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitted.current || !ready) return;
    submitted.current = true;
    setBusy(true);
    setError("");
    setDuplicate(null);
    const data = new FormData(e.currentTarget);
    if (!requestKey.current) requestKey.current = crypto.randomUUID();
    try {
      const result = tool
        ? await mutate(
            "evaluations",
            {
              slug: tool.slug,
              age: data.get("age"),
              subject: data.get("subject"),
              use: data.get("use"),
            },
            requestKey.current,
          )
        : await mutate("submissions", data, requestKey.current);
      await refresh();
      router.push(result.url!);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
      if (err instanceof ApiError && err.href)
        setDuplicate({ href: err.href, label: "Open existing tool" });
      submitted.current = false;
      setBusy(false);
    }
  }
  if (!ready || !user) return <SignIn teacherOnly />;
  if (user.role !== "teacher")
    return (
      <p>
        Sign in with a teacher account to request an evaluation.{" "}
        <Link className="text-link" href="/account">
          Account →
        </Link>
      </p>
    );
  return (
    <form
      className="request-form"
      onSubmit={submit}
      onChange={() => {
        requestKey.current = "";
      }}
    >
      {!tool && (
        <fieldset>
          <legend>Tool details</legend>
          <label>
            Tool name
            <input
              required
              name="name"
              maxLength={100}
              placeholder="e.g. PhET Balancing Act"
            />
          </label>
          <label>
            Public homepage URL
            <input
              required
              name="url"
              type="url"
              maxLength={2048}
              placeholder="https://"
            />
          </label>
          <div className="field-pair">
            <label>
              Category
              <select name="category" required defaultValue="">
                <option value="" disabled>
                  Select category
                </option>
                <Options items={categories} />
              </select>
            </label>
            <label>
              AI use
              <select name="ai" required defaultValue="">
                <option value="" disabled>
                  Select AI use
                </option>
                <Options
                  items={["No", "Non-generative", "Generative", "Unknown"]}
                />
              </select>
            </label>
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend>Your classroom</legend>
        <div className="field-pair">
          <label>
            Age group
            <select required name="age" defaultValue="">
              <option value="" disabled>
                Select age group
              </option>
              <Options items={ages} />
            </select>
          </label>
          <label>
            Subject
            <input
              name="subject"
              required
              maxLength={100}
              placeholder="e.g. Physics"
            />
          </label>
        </div>
        <label>
          Intended classroom use
          <textarea
            name="use"
            required
            maxLength={600}
            rows={3}
            placeholder="What will learners do with this tool?"
          />
        </label>
      </fieldset>
      {!tool && (
        <fieldset>
          <legend>
            <Paperclip size={18} />
            Supporting files <small>Optional</small>
          </legend>
          <label>
            Choose files
            <input
              type="file"
              name="files"
              multiple
              accept=".txt,.md,.pdf"
              onChange={(e) =>
                setFileNames(
                  Array.from(e.target.files ?? []).map((f) => f.name),
                )
              }
            />
          </label>
          <p className="hint">
            Up to three TXT, Markdown or PDF files, 5 MB each. Originals expire
            after 30 days.
          </p>
          {fileNames.length > 0 && (
            <label className="check">
              <input type="checkbox" name="attest" required />
              These files contain no identifiable pupil data.
            </label>
          )}
        </fieldset>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}{" "}
          {duplicate && <Link href={duplicate.href}>{duplicate.label} →</Link>}
        </p>
      )}
      <button type="submit" className="btn dark" disabled={!ready || busy}>
        {busy ? "Opening report…" : "Start evaluation"}
        <ArrowRight size={16} />
      </button>
    </form>
  );
}
export function SubmitPage() {
  return (
    <div className="narrow page">
      <Back />
      <PageIntro
        title="Submit a tool"
        intro="Add a missing tool and describe the class you want to evaluate it for."
      />
      <RequestForm />
    </div>
  );
}
