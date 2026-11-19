"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { orb } from "./orb/engine";
import { DocIcon, Words } from "./ui";
import type { Profile } from "@/lib/interpret";
import { rationale, type MatchResult } from "@/lib/match";
import { DIMS, DIMENSIONS } from "@/lib/dimensions";
import { GATE_REFS, METHOD_REFS, REFERENCES, REFERENCE_COUNT, shortCite } from "@/lib/references";

const i = (n: number) => ({ "--i": n }) as CSSProperties;

const CONSTRAINT_LABEL: Record<string, string> = {
  fewLogins: "Few logins",
  sharedDevices: "Shared devices",
  avoidAI: "No answer-giving AI",
  welcomeAI: "AI welcome",
  privacy: "Privacy first",
  quickSetup: "Quick to start",
  lowCost: "Low cost",
};

export function Results({ profile, result, hover }: { profile: Profile; result: MatchResult; hover: string | null }) {
  const top = result.ranked.slice(0, 3);
  const [picked, setPicked] = useState<string | null>(null);
  const focusId = hover ?? picked ?? top[0]?.tool.id ?? null;
  const focus = result.ranked.find((r) => r.tool.id === focusId) ?? top[0];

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

  const ageGated = result.gated.filter((g) => g.reason === "age").length;
  const aiGated = result.gated.filter((g) => g.reason === "generativeAI").length;
  const gateLine = [aiGated ? `${aiGated} generative AI` : null, ageGated ? `${ageGated} outside the age range` : null]
    .filter(Boolean)
    .join(" · ");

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

        <ul className="context-row enter" style={i(3)}>
          {context.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>

        {profile.quotes[0] && (
          <figure className="heard enter" style={i(4)}>
            <figcaption className="mono">You said</figcaption>
            <blockquote>“{profile.quotes[0]}”</blockquote>
          </figure>
        )}
        <p className="rationale enter" style={i(5)}>
          {rationale(profile, result)}
        </p>

        <section className="block enter" style={i(6)}>
          <header className="block-head">
            <span>Closest tools</span>
            <span className="mono">fit</span>
          </header>
          <ol className="matches">
            {top.map((r, n) => (
              <li key={r.tool.id}>
                <button
                  className="match"
                  data-active={r.tool.id === focus?.tool.id}
                  onMouseEnter={() => setPicked(r.tool.id)}
                  onFocus={() => setPicked(r.tool.id)}
                  onMouseLeave={() => setPicked(null)}
                >
                  <span className="match-rank mono">{String(n + 1).padStart(2, "0")}</span>
                  <span className="match-main">
                    <span className="match-name">{r.tool.name}</span>
                    <span className="match-line">{r.tool.line}</span>
                    <span className="match-tags mono">
                      θ {Math.round(r.theta)}° · {r.tool.evidence} evidence · {r.drivers.map((d) => DIMENSIONS[d].name).join(", ")}
                    </span>
                  </span>
                  <span className="match-score">
                    <span className="match-fit mono">{r.fit.toFixed(2)}</span>
                    <span className="match-bar">
                      <i style={{ transform: `scaleX(${r.fit})` }} />
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          {gateLine && <p className="gate-line mono">Held back at the gates: {gateLine}</p>}
        </section>

        <section className="block enter" style={i(7)}>
          <header className="block-head">
            <span>How fit was measured</span>
            <Citations />
          </header>
          <p className="formula mono">
            fit = cos θ(classroom, tool) × w<sub>evidence</sub> × context
          </p>
          {focus && (
            <p className="formula-values mono">
              {focus.tool.name}: {focus.cos.toFixed(2)}
              {focus.factors.map((f) => ` × ${f.value.toFixed(2)}`).join("")} = <b>{focus.fit.toFixed(2)}</b>
            </p>
          )}
          <div className="dims" role="table" aria-label="Classroom vector compared with the focused tool">
            {DIMS.map((d, k) => {
              const you = Math.max(0, profile.vector[k]);
              const tool = focus?.tool.vector[k] ?? 0;
              return (
                <div className="dim-row" role="row" key={d}>
                  <span className="dim-name" role="cell">
                    {DIMENSIONS[d].name}
                  </span>
                  <span className="dim-bars" role="cell" aria-label={`You ${you.toFixed(2)}, tool ${tool.toFixed(2)}`}>
                    <i className="bar-you" style={{ transform: `scaleX(${you})` }} />
                    <i className="bar-tool" style={{ transform: `scaleX(${tool})` }} />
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
              <i className="key-you" /> Your classroom
            </span>
            <span>
              <i className="key-tool" /> {focus?.tool.name}
            </span>
          </p>
        </section>

        <p className="illustrative mono enter" style={i(8)}>
          Illustrative catalogue and scores · fit metric v0 · deterministic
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
