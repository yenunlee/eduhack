"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { orb } from "./orb/engine";
import { DocIcon, Words } from "./ui";
import { WorkflowMap } from "./workflow-map";

import { AudienceScores } from "./reviews/scores";
import { SaveTool } from "./reviews/save";
import "./shortlist.css";

import type { Profile } from "@/lib/interpret";
import type { InterviewAssessment } from "@/lib/interview-contract";
import { CONSTRAINT_LABEL } from "@/lib/heard";
import { rationale, type MatchResult } from "@/lib/match";
import { DIMS, DIMENSIONS } from "@/lib/dimensions";
import { compareNeeds } from "@/lib/compatibility";
import { GATE_REFS, METHOD_REFS, REFERENCES, REFERENCE_COUNT, shortCite } from "@/lib/references";

const i = (n: number) => ({ "--i": n }) as CSSProperties;


export function Results({ profile, result, hover, assessment, topK, onTopK, busy }: {
  profile: Profile; result: MatchResult; hover: string | null; assessment: InterviewAssessment | null;
  topK: number; onTopK: (n: number) => void; busy: boolean;
}) {
  const top = result.ranked;
  const [picked, setPicked] = useState<string | null>(null);
  const focusId = hover ?? picked ?? top[0]?.tool.id ?? null;
  const focus = result.ranked.find((r) => r.tool.id === focusId) ?? top[0];
  const comparison = compareNeeds(profile, focus?.tool.vector ?? DIMS.map(() => 0));
  const masked = comparison.method === "known-positive-cosine";

  useEffect(() => {
    orb.focusId = picked;
  }, [picked]);

  const context = [
    profile.ageLabel,
    profile.subject?.label,
    profile.size ? `${profile.size} students` : null,
    ...profile.needs,
    ...profile.constraints.map((c) => CONSTRAINT_LABEL[c]),
  ].filter(Boolean) as string[];

  const gateLine = result.gated.length ? `${result.gated.length} tools excluded by eligibility checks.` : "";

  return (
    <div className="results">
      <div className="results-inner">
        <p className="eyebrow enter" style={i(0)}>
          Your classroom is asking for
        </p>
        <h1 className="results-title">
          <Words text={result.category.name} delay={200} />
        </h1>
        <p className="results-blurb enter" style={i(2)}>
          {result.category.blurb}
        </p>
        {result.demo && <p className="illustrative mono enter" style={i(2)} role="note">Demo · illustrative classroom and ratings</p>}

        <ul className="context-row enter" style={i(3)}>
          {context.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        {profile.followUps > 0 && (
          <p className="checked-line mono enter" style={i(3)}>
            Refined with you · {profile.followUps} follow-up{profile.followUps > 1 ? "s" : ""}
          </p>
        )}

        {profile.quotes[0] && (
          <figure className="heard enter" style={i(4)}>
            <figcaption className="mono">You said</figcaption>
            <blockquote>“{profile.quotes[0]}”</blockquote>
          </figure>
        )}
        <p className="rationale enter" style={i(5)}>
          {rationale(profile, result)}
        </p>

        <WorkflowMap profile={profile} result={result} assessment={assessment} onFocus={setPicked} />

        <section className="block enter" style={i(6)}>
          <header className="block-head">
            <span>Your shortlist</span>
            <label className="shortlist-control mono">
              Up to
              <select aria-label="Maximum shortlist size" value={topK} disabled={busy} onChange={(e) => onTopK(Number(e.target.value))}>
                {Array.from({ length: 20 }, (_, n) => n + 1).map((n) => <option value={n} key={n}>{n}</option>)}
              </select>
              tools
            </label>
          </header>
          <p className="shortlist-explainer">
            The {result.shortlist.selectedCount} most compatible tools, ordered by competitiveness. Unscored tools come last; ties keep
            compatibility order. Hover a tool to see it on the map and in the details below.
          </p>
          {busy && <p className="session-status mono" role="status">Updating the shortlist…</p>}
          {!top.length && <p className="shortlist-explainer">No eligible tools in this category meet the stated constraints. Talk it through with Meno to revise your needs.</p>}
          {/* One card per tool (D-058): name and line, four labelled stats, Save in the corner. Hover
              (card or Save) focuses the tool on the orb and in the detail below without changing any
              card's height, so nothing moves under the pointer; leaving the list returns to the top tool. */}
          <ol className="shortlist" onMouseLeave={() => setPicked(null)}>
            {top.map((r, n) => {
              const active = r.tool.id === focus?.tool.id;
              const detail = [
                `θ ${Math.round(r.theta)}°`,
                `compatibility rank ${r.compatibilityRank}`,
                `${r.evaluation.evidenceStatus} evidence`,
                ...(r.eligibility.unknowns.length ? [`${r.eligibility.unknowns.length} eligibility details unknown`] : []),
                ...(r.drivers.length ? [r.drivers.map((d) => DIMENSIONS[d].name).join(", ")] : []),
              ].join(" · ");
              return (
                <li key={r.tool.id} className="sl-item" onMouseEnter={() => setPicked(r.tool.id)} onFocus={() => setPicked(r.tool.id)}>
                  <button type="button" className="sl-card" data-active={active} title={detail}>
                    <span className="sl-head">
                      <span className="sl-rank mono">{String(n + 1).padStart(2, "0")}</span>
                      <span className="sl-name">{r.tool.name}</span>
                    </span>
                    <span className="sl-line">{r.tool.line}</span>
                    <span className="sl-stats">
                      <span className="sl-stat">
                        <span className="sl-label mono">Compatibility</span>
                        <span className="sl-value mono">{r.compatibility.toFixed(2)}</span>
                        <span className="sl-bar" aria-hidden><i style={{ transform: `scaleX(${Math.max(0, r.compatibility)})` }} /></span>
                      </span>
                      <span className="sl-stat">
                        <span className="sl-label mono">Competitiveness</span>
                        <span className="sl-value mono" data-empty={r.competitiveness === null || undefined}>
                          {r.competitiveness === null ? "–" : r.competitiveness.toFixed(1)}
                        </span>
                        <span className="sl-sub mono">{r.competitiveness === null ? "Unscored" : "out of 100"}</span>
                      </span>
                      <AudienceScores toolId={r.tool.id} variant="stats" />
                    </span>
                    <span className="sl-sub mono">Teacher / educator scores include demo data; separate from competitiveness.</span>
                  </button>
                  <SaveTool toolId={r.tool.id} name={r.tool.name} />
                </li>
              );
            })}
          </ol>
          {gateLine && <p className="gate-line mono">{gateLine}</p>}
        </section>

        <section className="block enter" style={i(7)}>
          <header className="block-head">
            <span>How compatibility was measured</span>
            <Citations />
          </header>
          <p className="formula mono">
            {masked
              ? "active-needs cosine = normalized active needs · normalized matching capabilities"
              : "legacy full-vector cosine = normalized full needs · normalized full capabilities"}
          </p>
          <p className="shortlist-explainer">
            {masked
              ? `Active needs: ${comparison.activeDimensions.map((d) => DIMENSIONS[d].name).join(", ") || "none yet"}. Both vectors are compared only on these observed, positive needs. Unknown and unrequested needs are excluded from both vectors, so unrelated capabilities do not lower compatibility.`
              : "This saved profile has no known-dimension metadata. It uses the legacy full-vector comparison, including capabilities outside your stated needs."}
          </p>
          {focus && (
            <p className="formula-values mono">
              {focus.tool.name}: cos {focus.theta.toFixed(1)}° = <b>{focus.compatibility.toFixed(2)}</b>
            </p>
          )}
          <div className="dims" role="table" aria-label="Classroom vector compared with the focused tool">
            {DIMS.map((d, k) => {
              const unknown = masked ? !profile.knownDimensions?.includes(d) : assessment?.dimensions.find((item) => item.id === d)?.value === null;
              const active = comparison.activeDimensions.includes(d);
              const excluded = masked && !active;
              const you = comparison.userUnit[k];
              const tool = comparison.productUnit[k];
              const status = excluded ? unknown ? "unknown · excluded" : "not requested · excluded" : unknown ? "unknown" : "";
              return (
                <div className="dim-row" role="row" key={d}>
                  <span className="dim-name" role="cell">
                    {DIMENSIONS[d].name}{status ? ` · ${status}` : ""}
                  </span>
                  <span className="dim-bars" role="cell" aria-label={excluded ? `${DIMENSIONS[d].name}: ${status}; excluded from both vectors` : `Normalized need ${you.toFixed(2)}, ${focus ? `tool capability ${tool.toFixed(2)}` : "no selected tool"}`}>
                    <i className="bar-you" style={{ transform: `scaleX(${Math.max(0, you)})` }} />
                    <i className="bar-tool" style={{ transform: `scaleX(${Math.max(0, tool)})` }} />
                  </span>
                  <span className="dim-refs mono" role="cell">
                    {DIMENSIONS[d].refs.map(shortCite).join(" · ")}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="legend mono">
            <span>
              <i className="key-you" /> {masked ? "Active needs (normalized)" : "Full needs (legacy)"}
            </span>
            {focus && <span>
              <i className="key-tool" /> {focus.tool.name}{masked ? " · active coordinates" : " · full vector"}
            </span>}
          </p>
          <p className="shortlist-explainer">
            Cosine compares direction, not how much support a product provides. With one active need, every product with positive support ties at 1; this is not proof of suitability or learning benefit.
            {masked && " Products with no declared support on the active needs are excluded before shortlisting."}
            {" "}The orb’s angle reflects compatibility only; product competitiveness is evaluated separately.
          </p>
        </section>

        <section className="block enter" style={i(8)}>
          <header className="block-head"><span>Product competitiveness</span><span className="mono">Separate evaluation</span></header>
          <p className="formula mono">competitiveness = Σ (weight × observed score) / observed weight</p>
          <p className="shortlist-explainer">Product quality is evaluated against the category rubric. Your answers describe your needs and context; they do not grade products. Unknown criteria stay unscored; a total requires sufficient evidence coverage.</p>
          {focus && <>
            <p className="formula-values mono">{focus.tool.name}: {focus.competitiveness === null ? "Unscored — insufficient evidence" : `${focus.competitiveness.toFixed(1)} / 100`}
              {" · "}{Math.round(focus.evaluation.evidenceCoverage * 100)}% weighted evidence coverage
              {" · "}{focus.evaluation.evidenceStatus}</p>
            <ul className="criterion-scores">
              {focus.evaluation.criteria.filter((c) => c.applicable).map((c) => <li key={c.id}>
                <span>{c.id} · {c.name}</span><span className="mono">{c.score === null ? "Unknown" : c.score.toFixed(1)} · {Math.round(c.normalizedWeight * 100)}% weight</span>
              </li>)}
            </ul>
            {focus.eligibility.unknowns.length > 0 && <p className="shortlist-explainer">Eligibility details to confirm: {focus.eligibility.unknowns.join("; ")}.</p>}
          </>}
        </section>

        <p className="illustrative mono enter" style={i(8)}>
          Illustrative catalogue coordinates; product ratings are unverified unless sourced.
          {" "}Category weights are configurable implementation proposals ({result.configVersion}), not numeric weights from the research specification.
        </p>
      </div>
    </div>
  );
}

/** A quiet document icon that unfolds into the reading list. */
function Citations() {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const closeTimer = useRef(0);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const groups: { title: string; ids: string[] }[] = [
    { title: "Fit metric", ids: METHOD_REFS },
    ...DIMS.map((d) => ({ title: DIMENSIONS[d].name, ids: DIMENSIONS[d].refs })),
    { title: "Gates", ids: GATE_REFS },
  ];

  return (
    <div
      className="cite"
      ref={wrap}
      data-open={open}
      onMouseEnter={() => {
        window.clearTimeout(closeTimer.current);
        setOpen(true);
      }}
      onMouseLeave={() => {
        closeTimer.current = window.setTimeout(() => setOpen(false), 260);
      }}
    >
      <button className="cite-btn" aria-expanded={open} aria-label={`${REFERENCE_COUNT} references`} onClick={() => setOpen((o) => !o)}>
        <DocIcon />
        <span className="mono">{REFERENCE_COUNT}</span>
      </button>
      <div className="cite-panel" role="dialog" aria-label="References" hidden={!open}>
        <p className="cite-title mono">References · {REFERENCE_COUNT}</p>
        <div className="cite-scroll">
          {groups.map((g) => (
            <section key={g.title}>
              <h4 className="mono">{g.title}</h4>
              <ul>
                {g.ids.map((id) => {
                  const r = REFERENCES[id];
                  return (
                    <li key={id}>
                      <span className="cite-authors">
                        {r.authors} ({r.year}).
                      </span>{" "}
                      <span className="cite-work">{r.title}.</span> <span className="cite-venue">{r.venue}.</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
