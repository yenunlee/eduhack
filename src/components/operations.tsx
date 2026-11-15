"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Check, ExternalLink } from "lucide-react";
import { ages, rubric, reviewerCriterion, type Grade } from "@/lib/rubric";
import { mutate, useWorkspace } from "./workspace";
import { Back, Empty, PageIntro } from "./shared";

export function ReviewPage({ initialId }: { initialId: string }) {
  const { ready, user, refresh, reports: all } = useWorkspace();
  const reports = all.filter(
    (r) => r.revisions.length && !["running", "queued"].includes(r.status),
  );
  const [picked, setPicked] = useState(initialId);
  const report = reports.find((r) => r.id === picked) ?? reports[0];
  const [criterionId, setCriterionId] = useState("U3");
  const [saved, setSaved] = useState("");
  const criteria = rubric.filter(
    (c) =>
      reviewerCriterion(c) &&
      report?.revisions
        .at(-1)
        ?.findings.some((f) => f.id === c.id && f.applicable),
  );
  const selected = criteria.find((c) => c.id === criterionId) ?? criteria[0];
  const conflict = report?.revisions
    .at(-1)
    ?.findings.find((f) => f.id === selected?.id)?.conflict;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!report) return;
    const form = e.currentTarget,
      data = new FormData(form);
    const value = (key: string) => String(data.get(key) || "").trim();
    if (!value("context") || !value("observed") || !value("reference")) {
      setSaved("Enter the context, observation and test reference.");
      return;
    }
    const grade =
      value("grade") === "" ? null : (Number(value("grade")) as Grade);
    try {
      await mutate("evaluations/" + report.id + "/reviews", {
        criterion: value("criterion"),
        context: value("context"),
        observed: value("observed"),
        reference: value("reference"),
        gate: selected?.critical ? value("gate") : undefined,
        artifact: value("artifact"),
        resolve: value("resolve") === "on",
        grade,
        version: report.revisions.length,
      });
      await refresh();
      setSaved("Revision " + (report.revisions.length + 1) + " saved.");
      form.reset();
    } catch (err) {
      setSaved(err instanceof Error ? err.message : "Review failed.");
      await refresh();
    }
  }
  if (ready && user?.role !== "reviewer")
    return (
      <div className="narrow page">
        <Empty
          pageTitle
          title="Reviewer account required"
          text="Sign in to view your assigned reports."
          label="Account"
          href="/account"
        />
      </div>
    );
  return (
    <div className="narrow page">
      <Back />
      <PageIntro
        title="Assigned reviews"
        intro="Add a firsthand observation to a designated criterion and inspect the revised report."
      />
      {!ready ? (
        <p>Loading…</p>
      ) : !report ? (
        <Empty
          title="No reports to review"
          text="Assigned evaluations appear here once the worker has returned a report."
        />
      ) : (
        <>
          <label className="standalone-field">
            Report
            <select
              value={report.id}
              onChange={(e) => {
                setPicked(e.target.value);
                setSaved("");
              }}
            >
              {reports.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.tool.name} · {r.context.subject} · {r.context.age} ·{" "}
                  {r.context.use}
                </option>
              ))}
            </select>
          </label>
          <div className="review-context">
            <strong>Classroom task</strong>
            <p>{report.context.use}</p>
          </div>
          <form key={report.id} className="request-form" onSubmit={submit}>
            <fieldset>
              <legend>Reviewer observation</legend>
              <label>
                Criterion
                <select
                  name="criterion"
                  value={selected?.id}
                  onChange={(e) => setCriterionId(e.target.value)}
                >
                  {criteria.map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.id} · {c.title}
                    </option>
                  ))}
                </select>
              </label>
              {selected?.critical && (
                <>
                  <label>
                    Critical safety gate
                    <select name="gate" defaultValue="Unknown">
                      <option>Unknown</option>
                      <option>Passed</option>
                      <option>Failed</option>
                    </select>
                  </label>
                  <label>
                    Retained evidence for a severe failure
                    <select name="artifact" defaultValue="">
                      <option value="">
                        Select evidence when reporting a failure
                      </option>
                      {report.files.map((f) => (
                        <option key={f.id} value={"upload:" + f.id}>
                          {f.name}
                        </option>
                      ))}
                      {report.revisions
                        .at(-1)
                        ?.sources.filter((s) => s.kind !== "Private upload")
                        .map((s, i) => (
                          <option key={i} value={s.reference}>
                            {s.kind} · {s.scope}
                          </option>
                        ))}
                    </select>
                  </label>
                  <p className="hint">
                    Describe the severe impact and why it applies to this class.
                    A severe AI result requires a retained test artifact.
                  </p>
                </>
              )}
              {conflict && (
                <label className="check">
                  <input type="checkbox" required name="resolve" />I have
                  compared the previous findings and recorded the reason for
                  resolving the disagreement.
                </label>
              )}
              <label>
                Test context
                <input required name="context" maxLength={300} />
              </label>
              <label>
                Observed behaviour
                <textarea required name="observed" rows={3} maxLength={1000} />
              </label>
              <label>
                Reference or test notes
                <input required name="reference" maxLength={300} />
              </label>
              <label>
                Rating
                <select name="grade" defaultValue="">
                  <option value="">Insufficient evidence</option>
                  <option value="0">0 · Documented failure</option>
                  <option value="1">1 · Partially meets</option>
                  <option value="2">2 · Meets within tested scope</option>
                </select>
              </label>
            </fieldset>
            <div className="actions">
              <button className="btn dark">
                <Check size={16} />
                Save revision
              </button>
              <Link className="text-link" href={"/evaluations/" + report.id}>
                View report <ArrowRight size={15} />
              </Link>
            </div>
            {saved && (
              <p role="status" className="feedback">
                {saved}
              </p>
            )}
          </form>
        </>
      )}
    </div>
  );
}
export function ModerationPage() {
  const { ready, user, submissions, refresh } = useWorkspace();
  const [error, setError] = useState("");
  async function decide(e: FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const reason = String(data.get("reason") || "").trim();
    if (!reason) {
      setError("Provide a reason for the decision.");
      return;
    }
    const action = (e.nativeEvent as SubmitEvent)
      .submitter as HTMLButtonElement;
    if (action.value !== "Approved" && action.value !== "Declined") return;
    try {
      await mutate("submissions/" + id + "/moderation", {
        status: action.value,
        reason,
      });
      await refresh();
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Decision failed.");
    }
  }
  if (ready && user?.role !== "moderator")
    return (
      <div className="narrow page">
        <Empty
          pageTitle
          title="Moderator account required"
          text="Sign in to review catalogue submissions."
          label="Account"
          href="/account"
        />
      </div>
    );
  return (
    <div className="narrow page">
      <Back />
      <PageIntro
        title="Moderation"
        intro="Check tool identity and duplicates before adding a listing to the catalogue."
      />
      {!ready ? (
        <p>Loading…</p>
      ) : !submissions.length ? (
        <Empty
          title="No submissions to moderate"
          text="New tool submissions will appear here."
          label="Submit a tool"
          href="/submit"
        />
      ) : (
        <div className="moderation-list">
          {submissions.map((s) => {
            const r = s;
            return (
              <section key={s.reportId} className="operation-card">
                <div className="operation-head">
                  <h2>{r.tool.name}</h2>
                  <span className="pill">{s.status}</span>
                </div>
                <p>
                  {r.tool.category} · AI use: {r.tool.ai}
                </p>
                <a
                  className="text-link url"
                  rel="noreferrer"
                  target="_blank"
                  href={r.tool.url}
                >
                  {r.tool.url}
                  <ExternalLink size={14} />
                </a>
                {s.status === "Pending" ? (
                  <form
                    className="request-form"
                    onSubmit={(e) => decide(e, s.reportId)}
                  >
                    <label>
                      Decision reason
                      <textarea
                        required
                        name="reason"
                        maxLength={500}
                        rows={2}
                      />
                    </label>
                    <div className="actions">
                      <button className="btn dark" value="Approved">
                        Approve listing
                      </button>
                      <button className="btn light" value="Declined">
                        Decline listing
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <p className="feedback">{s.reason}</p>
                    {s.status === "Approved" && (
                      <details className="run-details">
                        <summary>Run a public baseline</summary>
                        <form
                          className="request-form"
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const d = new FormData(e.currentTarget);
                            try {
                              await mutate(
                                "submissions/" + s.reportId + "/baseline",
                                {
                                  age: d.get("age"),
                                  subject: d.get("subject"),
                                  use: d.get("use"),
                                },
                              );
                              setError(
                                "Public-only evaluation queued. Open the listing after the worker finishes.",
                              );
                            } catch (err) {
                              setError(
                                err instanceof Error
                                  ? err.message
                                  : "Baseline request failed.",
                              );
                            }
                          }}
                        >
                          <p>
                            Enter the public test context. This fresh run uses
                            public sources only.
                          </p>
                          <label>
                            Age group
                            <select name="age">
                              {ages.map((a) => (
                                <option key={a}>{a}</option>
                              ))}
                            </select>
                          </label>
                          <label>
                            Public subject
                            <input required name="subject" maxLength={100} />
                          </label>
                          <label>
                            Public task
                            <input required name="use" maxLength={600} />
                          </label>
                          <button className="btn light">
                            Start public evaluation
                          </button>
                        </form>
                      </details>
                    )}
                    {s.status === "Approved" && (
                      <Link className="text-link" href={"/tools/" + s.slug}>
                        View catalogue listing <ArrowRight size={15} />
                      </Link>
                    )}
                  </>
                )}
              </section>
            );
          })}
        </div>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
