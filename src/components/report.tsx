"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  ClipboardList,
  ExternalLink,
  Printer,
} from "lucide-react";
import {
  dimensions,
  rubric,
  rubricVersion,
  summarise,
  type Ai,
  type Context,
  type Finding,
} from "@/lib/rubric";
import { mutate, useWorkspace } from "./workspace";
import { dimensionIcons, tone } from "./badges";
import { Back, dateLabel, Empty, PageIntro } from "./shared";
import { TileArt } from "./art";
import { SignIn } from "./account";
import { RequestForm } from "./request-form";

function ReportBody({
  findings,
  context,
  ai,
  updated,
}: {
  findings: Finding[];
  context: Context;
  ai: Ai;
  updated: string;
}) {
  useEffect(() => {
    let collapsed: HTMLDetailsElement[] = [];
    const expand = () => {
      collapsed = Array.from(
        document.querySelectorAll<HTMLDetailsElement>(
          "details.finding:not([open])",
        ),
      );
      collapsed.forEach((item) => {
        item.open = true;
      });
    };
    const restore = () => {
      collapsed.forEach((item) => {
        item.open = false;
      });
    };
    window.addEventListener("beforeprint", expand);
    window.addEventListener("afterprint", restore);
    return () => {
      window.removeEventListener("beforeprint", expand);
      window.removeEventListener("afterprint", restore);
    };
  }, []);
  const result = summarise(findings, ai);
  const open = findings.filter(
    (f) => f.applicable && (f.grade === null || f.grade < 2),
  );
  return (
    <>
      <section className="rec-panel">
        <span className="section-marker">
          <ClipboardList size={17} />
          Classroom recommendation
        </span>
        <h2>{result.recommendation}</h2>
        <p>{result.reason}</p>
      </section>
      <dl className="context-strip">
        <div>
          <dt>Age group</dt>
          <dd>{context.age}</dd>
        </div>
        <div>
          <dt>Subject</dt>
          <dd>{context.subject}</dd>
        </div>
        <div>
          <dt>Intended use</dt>
          <dd>{context.use}</dd>
        </div>
      </dl>
      <section className="dimension-grid" aria-label="Dimension scores">
        {result.badges.map((b, i) => {
          const Icon = dimensionIcons[i];
          return (
            <div className="dimension" key={b.dimension}>
              <Icon size={22} />
              <h3>{b.dimension}</h3>
              <div className="score">
                {b.score ?? "—"}
                {b.score !== null && <small>/100</small>}
              </div>
              <span className={"small-status " + tone(b.status)}>
                <i />
                {b.status}
              </span>
              <p>
                {b.scored} of {b.total} criteria scored
                <br />
                {b.confidence} confidence
              </p>
            </div>
          );
        })}
      </section>
      <section className="report-section">
        <h2>Findings and evidence</h2>
        <p className="section-desc">
          Rubric v{rubricVersion} · Updated {dateLabel(updated)}. Open a finding
          to inspect its evidence.
        </p>
        {dimensions.map((d) => (
          <div className="findings-group" key={d}>
            <h3>{d}</h3>
            {rubric
              .filter((c) => c.dimension === d)
              .map((c) => {
                const f = findings.find((item) => item.id === c.id)!;
                return (
                  <details className="finding" key={c.id}>
                    <summary>
                      <span className="criterion-id">{c.id}</span>
                      <span>{c.title}</span>
                      <small>
                        {!f.applicable
                          ? "Not applicable"
                          : f.grade === null
                            ? "Unknown"
                            : f.grade + " / 2"}
                      </small>
                      <ChevronDown size={15} />
                    </summary>
                    <div className="finding-body">
                      <p>{c.check}</p>
                      <p>
                        <strong>Finding</strong> {f.reason}
                      </p>
                      {f.gate && (
                        <p>
                          <strong>Critical safety gate</strong> {f.gate}
                        </p>
                      )}
                      {f.evidence && (
                        <div className="evidence">
                          <strong>
                            {/^https?:\/\//.test(f.evidence.reference) ? (
                              <a
                                href={f.evidence.reference}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {f.evidence.reference}
                              </a>
                            ) : (
                              f.evidence.reference
                            )}
                          </strong>
                          <p>{f.evidence.observation}</p>
                          <small>
                            {f.evidence.method} · {f.evidence.strength} strength
                            · {dateLabel(f.evidence.observedAt)}
                          </small>
                        </div>
                      )}
                    </div>
                  </details>
                );
              })}
          </div>
        ))}
      </section>
      {open.length > 0 && (
        <section className="report-section">
          <details>
            <summary>Next checks ({open.length})</summary>
            <ul className="next-checks">
              {open.map((f) => (
                <li key={f.id}>
                  <strong>{f.id}</strong>{" "}
                  {rubric.find((c) => c.id === f.id)!.check}
                </li>
              ))}
            </ul>
          </details>
        </section>
      )}
    </>
  );
}
export function ToolProfile({ slug }: { slug: string }) {
  const { tools, ready } = useWorkspace();
  const tool = tools.find((t) => t.slug === slug);
  if (!tool)
    return (
      <div className="narrow page">
        {ready ? (
          <Empty
            pageTitle
            title="Tool unavailable"
            text="This tool is unavailable in the current catalogue."
          />
        ) : (
          <p>Loading tool…</p>
        )}
      </div>
    );
  return (
    <div className="site-width page">
      <Back />
      <div className="detail-heading">
        <div>
          <div className="kicker">
            {tool.baseline && !tool.baseline.live
              ? "Example baseline report"
              : "Catalogue profile"}{" "}
            · {tool.category}
          </div>
          <PageIntro title={tool.name} intro={tool.description} />
          <div className="actions">
            <a href="#tailored" className="btn dark">
              Evaluate for my class <ArrowRight size={15} />
            </a>
            {tool.baseline && (
              <button className="btn light" onClick={() => window.print()}>
                <Printer size={15} />
                Print report
              </button>
            )}
            {tool.url && (
              <a
                className="text-link"
                href={tool.url}
                target="_blank"
                rel="noreferrer"
              >
                Homepage
                <ExternalLink size={14} />
              </a>
            )}
          </div>
        </div>
        <TileArt kind={tool.art} />
      </div>
      {tool.baseline ? (
        <>
          <ReportBody
            findings={tool.baseline.findings}
            context={tool.baseline.context}
            ai={tool.ai}
            updated={tool.baseline.date}
          />
          {tool.baseline.live && (
            <details className="run-details">
              <summary>Public sources · {tool.baseline.version}</summary>
              {tool.baseline.sources?.map((s, i) => (
                <p key={i}>
                  <a href={s.reference} target="_blank" rel="noreferrer">
                    {s.kind}
                  </a>{" "}
                  · {s.scope} · {dateLabel(s.at)}
                </p>
              ))}
            </details>
          )}
        </>
      ) : (
        <div className="preview-note">
          The moderator can request a public evaluation for this listing.
        </div>
      )}
      <section id="tailored" className="tailored">
        <div>
          <h2>Evaluate for my class</h2>
          <p>
            Set the age group, subject and classroom task for a separate
            tailored report.
          </p>
        </div>
        <RequestForm tool={tool} />
      </section>
    </div>
  );
}
export function PrivateReport({ id }: { id: string }) {
  const { reports, submissions, ready, user, refresh } = useWorkspace();
  const [version, setVersion] = useState<number | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const r = reports.find((item) => item.id === id);
  async function act(path: string, method = "POST") {
    setBusy(true);
    setError("");
    try {
      await mutate(path, undefined, undefined, method);
      await refresh();
      setVersion(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  }
  if (!r)
    return (
      <div className="narrow page">
        {ready ? (
          <Empty
            pageTitle
            title="Report unavailable"
            text="Check your signed-in account."
            href="/reports"
            label="My reports"
          />
        ) : (
          <p>Loading report…</p>
        )}
      </div>
    );
  const selected = version ?? r.revisions.length - 1,
    rev = r.revisions[selected],
    listing = submissions.find((s) => s.reportId === id);
  const active = r.status === "queued" || r.status === "running";
  return (
    <div className="site-width page">
      <Back href="/reports">My reports</Back>
      <PageIntro
        title={r.tool.name}
        intro={
          r.context.subject + " · Ages " + r.context.age + " · " + r.status
        }
      >
        {rev && (
          <button className="btn light" onClick={() => window.print()}>
            <Printer size={15} />
            Print
          </button>
        )}
      </PageIntro>
      {active && (
        <p className="run-progress" role="status">
          <span />
          {r.status === "queued"
            ? "Queued for evaluation…"
            : "Collecting and checking evidence…"}
        </p>
      )}
      {r.status === "failed" && <p role="alert">{r.error}</p>}
      {rev && (
        <>
          <ReportBody
            findings={rev.findings}
            context={r.context}
            ai={r.tool.ai}
            updated={rev.at}
          />
          <details
            className="run-details"
            open={rev.sources.length === 0 || undefined}
          >
            <summary>Source inventory ({rev.sources.length})</summary>
            {!rev.sources.length && (
              <p>No verified source was available for this run.</p>
            )}
            {rev.sources.map((source, i) => (
              <article key={i}>
                <strong>{source.kind}</strong> · {source.scope}
                <p>{source.excerpt}</p>
                {/^https?:\/\//.test(source.reference) ? (
                  <a href={source.reference} rel="noreferrer" target="_blank">
                    Open source ↗
                  </a>
                ) : (
                  <small>{source.reference}</small>
                )}{" "}
                <small>· {dateLabel(source.at)}</small>
              </article>
            ))}
          </details>
          <details className="run-details">
            <summary>Run details and limitations</summary>
            <p>
              {rev.engine} · Tool version {rev.version}
            </p>
            <p>
              {Object.entries(rev.stages)
                .map(([s, ms]) => s + " " + (ms / 1000).toFixed(2) + "s")
                .join(" · ")}
            </p>
            {rev.limits.map((l) => (
              <p key={l}>{l}</p>
            ))}
          </details>
          <details className="run-details">
            <summary>Review history · revision {selected + 1}</summary>
            <div className="history">
              {r.revisions.map((entry, i) => (
                <button
                  key={i}
                  className={selected === i ? "selected" : ""}
                  aria-pressed={selected === i}
                  onClick={() => setVersion(i)}
                >
                  <strong>Revision {i + 1}</strong>
                  <span>{entry.note}</span>
                  <small>{dateLabel(entry.at)}</small>
                </button>
              ))}
            </div>
          </details>
        </>
      )}
      {listing && (
        <p className="listing-status">
          Catalogue submission: {listing.status}. {listing.reason}
        </p>
      )}
      {r.files.length > 0 && (
        <details className="run-details">
          <summary>Supporting files ({r.files.length})</summary>
          {r.files.map((f) => (
            <p key={f.id}>
              {f.name}{" "}
              {user?.role === "teacher" && (
                <button
                  className="btn light compact"
                  disabled={busy}
                  onClick={() => void act("uploads/" + f.id, "DELETE")}
                >
                  Delete original
                </button>
              )}
            </p>
          ))}
        </details>
      )}
      {!active && user?.role === "teacher" && r.status !== "complete" && (
        <button
          className="btn light"
          disabled={busy}
          onClick={() => void act("evaluations/" + id + "/retry")}
        >
          Retry evaluation
        </button>
      )}
      {user?.role === "reviewer" && rev && (
        <Link className="text-link" href={"/review?report=" + id}>
          Review this report →
        </Link>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
export function ReportsPage() {
  const { reports, ready, user } = useWorkspace();
  return (
    <div className="site-width page">
      <Back />
      <PageIntro
        title="My reports"
        intro="Private evaluations for your classroom."
      />
      {!ready ? (
        <p>Loading reports…</p>
      ) : !user ? (
        <SignIn teacherOnly />
      ) : !reports.length ? (
        <Empty
          title="No tailored reports yet"
          text="Open a tool and choose “Evaluate for my class”, or submit a missing tool to start a report."
        />
      ) : (
        <div className="report-list">
          {reports.map((r) => (
            <Link href={"/evaluations/" + r.id} key={r.id}>
              <div>
                <div className="kicker">
                  {r.context.subject} · Ages {r.context.age}
                </div>
                <h2>{r.tool.name}</h2>
                <p>{r.context.use}</p>
                <small>
                  {r.status} · {dateLabel(r.revisions.at(-1)?.at ?? r.created)}
                </small>
              </div>
              <ArrowRight size={18} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
