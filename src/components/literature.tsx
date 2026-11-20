"use client";

import { useState } from "react";
import { AREAS, SOURCES, areaCount, matches, type Area } from "@/lib/literature";
import "./literature.css";

const FIRST = 8;
const NAME: Record<Area, string> = Object.fromEntries(AREAS.map((a) => [a.id, a.name])) as Record<Area, string>;

/**
 * The research behind Meno (D-057): every source, filterable by what it shaped and searchable;
 * a row opens to its full reference, where it was used and a link to read it.
 */
export function Literature() {
  const [area, setArea] = useState<Area | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);

  const list = SOURCES.filter((s) => (!area || s.areas.includes(area)) && matches(s, query));
  const shown = all || query ? list : list.slice(0, FIRST);
  const hint = area ? AREAS.find((a) => a.id === area)!.hint : "Every criterion and fit dimension cites at least one of these. Most-used first.";
  const pick = (next: Area | null) => {
    setArea(next);
    setAll(false);
    setOpen(null);
  };

  return (
    <section className="lit" data-reveal aria-labelledby="lit-title">
      <p className="eyebrow">What Meno stands on</p>
      <h2 className="lit-title" id="lit-title">
        The research behind our criteria
      </h2>
      <p className="lit-sub">
        {SOURCES.length} sources, from peer-reviewed studies to official guidance. Filter by what they shaped, or open one to see where we
        used it.
      </p>

      <div className="lit-bar">
        <div className="lit-filters" role="group" aria-label="Filter sources by what they informed">
          <button type="button" aria-pressed={!area} onClick={() => pick(null)}>
            All <span className="mono">{SOURCES.length}</span>
          </button>
          {AREAS.map((a) => (
            <button key={a.id} type="button" aria-pressed={area === a.id} onClick={() => pick(area === a.id ? null : a.id)} title={a.hint}>
              {a.name} <span className="mono">{areaCount(a.id)}</span>
            </button>
          ))}
        </div>
        <label className="lit-search">
          <svg viewBox="0 0 16 16" aria-hidden>
            <circle cx="7" cy="7" r="4.5" />
            <path d="m10.5 10.5 3 3" />
          </svg>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search authors, titles, uses" aria-label="Search the sources" />
        </label>
      </div>

      <p className="lit-hint" aria-live="polite">
        {query || area ? `${list.length} of ${SOURCES.length}. ` : ""}
        {hint}
      </p>

      <ol className="lit-list">
        {shown.map((s) => {
          const isOpen = open === s.id;
          return (
            <li key={s.id} data-open={isOpen || undefined}>
              <button type="button" className="lit-row" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : s.id)}>
                <span className="lit-year mono">{s.year === "n.d." ? "n.d." : s.year}</span>
                <span className="lit-main">
                  <span className="lit-who">{s.short}</span>
                  <span className="lit-name">{s.title}</span>
                </span>
                <span className="lit-kind mono">{s.kind === "research" ? "Research" : "Guidance"}</span>
                <svg className="lit-chev" viewBox="0 0 12 12" aria-hidden>
                  <path d="M3 4.5 6 7.5l3-3" />
                </svg>
              </button>
              <div className="lit-more">
                <div>
                  <p className="lit-cite">
                    {s.authors} ({s.year}). <i>{s.title}</i>.{s.venue && ` ${s.venue}.`}
                  </p>
                  <p className="lit-used mono">Used for</p>
                  <ul className="lit-uses">
                    {s.uses.map((u) => (
                      <li key={`${u.area}:${u.label}`}>
                        <span className="mono">{NAME[u.area]}</span>
                        {u.label}
                      </li>
                    ))}
                  </ul>
                  {s.href && (
                    <a className="lit-link" href={s.href} target="_blank" rel="noreferrer" tabIndex={isOpen ? 0 : -1}>
                      Read the source <span aria-hidden>↗</span>
                    </a>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {!list.length && <p className="lit-empty">Nothing matches that. Try an author&rsquo;s surname or a topic like &ldquo;feedback&rdquo;.</p>}
      {!all && !query && list.length > FIRST && (
        <button type="button" className="btn btn-ghost lit-all" onClick={() => setAll(true)}>
          Show all {list.length}
        </button>
      )}
    </section>
  );
}
