"use client";

import Link from "next/link";
import { Hud } from "../ui";
import { AudienceScores } from "./scores";
import { findReview, useSavedReviews, useSavedTools } from "./store";
import { CATEGORIES, type Tool } from "@/lib/catalog";
import { DEMO_TEACHER, MY_TOOLS, durationLabel, judgedOn, reviewQueue, savedLabel, toolById, type Audience } from "@/lib/reviews";
import "./reviews.css";

/** Who is reviewing, and as what: a teacher who used the tools, or an educator reviewing them. */
function Persona({ as }: { as: Audience }) {
  return (
    <header className="me-head">
      <span className="avatar avatar-lg" aria-hidden>
        {DEMO_TEACHER.initials}
      </span>
      <div className="me-who">
        <p className="me-person">{DEMO_TEACHER.name}</p>
        <p className="me-role">{DEMO_TEACHER.role} · demo account</p>
      </div>
      <nav className="me-switch" aria-label="Review as">
        <Link href="/me" aria-current={as === "classroom" ? "page" : undefined}>
          Teacher
        </Link>
        <Link href="/me/educator" aria-current={as === "educator" ? "page" : undefined}>
          Educator
        </Link>
      </nav>
    </header>
  );
}

function Frame({ as, title, sub, children }: { as: Audience; title: string; sub: string; children: React.ReactNode }) {
  return (
    <section className="view me">
      <Hud label="Profile" counter="" />
      <div className="me-scroll">
        <div className="me-inner">
          <Persona as={as} />
          <h1 className="me-title">{title}</h1>
          <p className="me-sub">{sub}</p>
          {children}
          <p className="me-foot mono">Demo · scores combine illustrative data with reviews made in this browser</p>
        </div>
      </div>
    </section>
  );
}

/** /me: the tools this teacher has used, longest first, each with one action: review it. */
export function MyTools() {
  const mine = useSavedReviews();
  const saved = useSavedTools();
  // Tools saved from the results come first (newest first), then what has been used, longest first.
  const used = new Set(MY_TOOLS.map((u) => u.toolId));
  const entries = [
    ...saved
      .filter((s) => !used.has(s.toolId))
      .sort((a, b) => b.at - a.at)
      .map((s) => ({ id: s.toolId, weeks: Infinity, label: savedLabel(s.at) })),
    ...MY_TOOLS.map((u) => ({ id: u.toolId, weeks: u.weeks, label: durationLabel(u) })),
  ];
  const rows = entries
    .map((e) => ({ ...e, tool: toolById(e.id), review: findReview(mine, e.id, "classroom") }))
    .filter((r): r is typeof r & { tool: Tool } => r.tool !== null)
    .sort((a, b) => Number(Boolean(a.review)) - Number(Boolean(b.review)) || b.weeks - a.weeks);

  return (
    <Frame as="classroom" title="Your tools" sub="Say how they went in your own words. Meno does the scoring, so your review means the same as everyone else's.">
      <ol className="me-list">
        {rows.map(({ label, tool, review }) => (
          <li key={tool.id} className="me-row">
            <div className="me-tool">
              <span className="me-name">{tool.name}</span>
              <span className="me-meta">
                {CATEGORIES[tool.category].name} · {label}
              </span>
              <AudienceScores toolId={tool.id} />
            </div>
            {review ? (
              <div className="me-done">
                <span className="me-yours">
                  <b>{review.score}</b>your review
                </span>
                <Link href={`/me/review/${tool.id}`} className="me-again">
                  Review again
                </Link>
              </div>
            ) : (
              <Link href={`/me/review/${tool.id}`} className="btn btn-primary">
                Review
              </Link>
            )}
          </li>
        ))}
      </ol>
    </Frame>
  );
}

function spec(tool: Tool): [string, string][] {
  const unknown = new Set(tool.unknownAttributes ?? []);
  const or = (k: NonNullable<Tool["unknownAttributes"]>[number], v: string) => (unknown.has(k) ? "Unknown" : v);
  return [
    ["Ages", or("ages", `${tool.ages[0]}–${tool.ages[1]}`)],
    ["Subjects", or("subjects", tool.subjects.map((s) => (s === "any" ? "Any" : s[0].toUpperCase() + s.slice(1))).join(", "))],
    ["AI", or("generativeAI", tool.generativeAI ? "Generative" : tool.aiDecisionMaking ? "Adaptive, not generative" : "None")],
    ["Student accounts", or("studentAccounts", tool.studentAccounts[0].toUpperCase() + tool.studentAccounts.slice(1))],
    ["Set-up", or("setup", tool.setup === "light" ? "Light" : "Heavy")],
    ["Cost", or("cost", tool.cost[0].toUpperCase() + tool.cost.slice(1))],
    ["Evidence", tool.evidence[0].toUpperCase() + tool.evidence.slice(1)],
  ];
}

/** /me/educator: what to review next. Products teachers review most and educators least first. */
export function EducatorQueue() {
  const mine = useSavedReviews();
  const [next, ...rest] = reviewQueue(mine, 4);
  if (!next) return null;
  return (
    <Frame as="educator" title="Review next" sub="Products teachers are reviewing most, and educators least, come first.">
      <article className="eq-card">
        <div className="eq-top">
          <div className="me-tool">
            <span className="me-name eq-name">{next.tool.name}</span>
            <span className="me-meta">
              {CATEGORIES[next.tool.category].name} · {next.reason}
            </span>
          </div>
          <AudienceScores toolId={next.tool.id} />
        </div>
        <dl className="eq-spec">
          {spec(next.tool).map(([k, v]) => (
            <div key={k}>
              <dt className="mono">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="eq-judge">
          <span className="mono">Judged on</span>
          {judgedOn(next.tool)
            .map((c) => c.name)
            .join(" · ")}
        </p>
        <Link href={`/me/educator/review/${next.tool.id}`} className="btn btn-primary">
          Start review
        </Link>
      </article>
      <p className="eq-then mono">Then</p>
      <ol className="me-list">
        {rest.map(({ tool, reason }) => (
          <li key={tool.id} className="me-row">
            <div className="me-tool">
              <span className="me-name">{tool.name}</span>
              <span className="me-meta">
                {CATEGORIES[tool.category].name} · {reason}
              </span>
            </div>
            <Link href={`/me/educator/review/${tool.id}`} className="btn btn-ghost">
              Review
            </Link>
          </li>
        ))}
      </ol>
    </Frame>
  );
}
