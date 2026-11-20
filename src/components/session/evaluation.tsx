"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Words } from "../ui";
import { useSession } from "./shell";
import { CATEGORIES, type CategoryId } from "@/lib/catalog";
import { CRITERIA, criteriaMap, leadingGroup, type CriterionId } from "@/lib/criteria";

/**
 * The evaluation step: before any tool is named, how this kind of tool is judged. The orb steps
 * away and a criteria map takes the stage: the eleven fundamental criteria as a treemap, each
 * tile sized by its weight for the category, grouped into learning, usability and safety.
 * The category the answers point to can be compared with the two runners-up; the map re-weighs
 * itself, which is the point: EdTech products are not all judged the same way.
 */
export function EvaluationStep() {
  const { result, onSpace, failing, lastChange, assessment, demo } = useSession();
  const matched = result?.match.category.id ?? null;
  const [picked, setPicked] = useState<CategoryId | null>(null);
  const [focus, setFocus] = useState<CriterionId | null>(null);
  const [aspect, setAspect] = useState<number | null>(null);
  const [glide, setGlide] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const view = picked ?? matched;

  // The tools come next: keep the fit space ready (a deep link here skips matching).
  useEffect(() => {
    onSpace();
  }, [onSpace]);

  // The map is laid out for the shape it actually has, so tiles stay close to square.
  const mounted = Boolean(result);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    let armed = 0;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.height <= 0) return;
      setAspect(Math.round((r.width / r.height) * 20) / 20);
      // tiles glide between categories, but settle into their first measured place at once
      if (!armed) armed = window.setTimeout(() => setGlide(true), 120);
    };
    queueMicrotask(measure); // at once, even before the first frame
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      ro.disconnect();
      window.clearTimeout(armed);
    };
  }, [mounted]);

  if (failing === "evaluation") throw new Error("Fixture: the evaluation step failed on purpose.");
  if (!result || !view || !matched) return null;

  // Until the map has measured itself, lay it out at a typical shape with no glide.
  const map = criteriaMap(view, aspect ?? 2.4);
  const lead = leadingGroup(view);
  const selected = result.match.categories.find(({ category }) => category.id === matched);
  const near = [
    { category: CATEGORIES[matched], cos: selected?.cos ?? null },
    ...result.match.categories.filter(({ category }) => category.id !== matched).slice(0, 2),
  ];
  const focused = focus ? CRITERIA.find((c) => c.id === focus) : null;
  const changed = lastChange && lastChange.from !== lastChange.to ? lastChange.from : null;
  const caption = focused
    ? `${focused.id} · ${focused.name}. ${focused.asks}`
    : view !== matched
      ? `Your answers point to ${CATEGORIES[matched].phrase}. This is how ${CATEGORIES[view].phrase} would be judged instead.`
      : changed
        ? `After what you said, your answers point to ${CATEGORIES[matched].phrase} now, not ${CATEGORIES[changed].phrase}.`
        : lastChange
          ? `Still ${CATEGORIES[matched].phrase} after what you said, with a sharper picture of your class.`
          : `Your answers point to ${CATEGORIES[matched].phrase}. Something off? Talk it through with Meno.`;

  return (
    <div className="eval">
      <header className="eval-head">
        <h1 className="eval-title" key={view}>
          <Words text={`For ${CATEGORIES[view].phrase}, ${lead.toLowerCase()} weighs most.`} delay={120} />
        </h1>
        <div className="eval-switch" role="radiogroup" aria-label="Compare category evaluation weights">
          {near.map(({ category: c, cos }) => (
            <button
              key={c.id}
              role="radio"
              aria-checked={view === c.id}
              data-match={c.id === matched || undefined}
              title={c.id === matched ? "Where your answers point" : "Compare"}
              onClick={() => setPicked(c.id === matched ? null : c.id)}
            >
              {c.name}
              <span className="mono">{cos?.toFixed(2) ?? "—"}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="eval-map" ref={box} data-measured={glide ? "" : undefined} onPointerLeave={() => setFocus(null)}>
        {CRITERIA.map((c, k) => {
          const t = map[c.id];
          return (
            <button
              key={c.id}
              type="button"
              className="eval-tile"
              data-group={c.group}
              data-off={t.share ? undefined : ""}
              data-dim={focus && focus !== c.id && t.share ? "" : undefined}
              tabIndex={t.share ? 0 : -1}
              aria-label={`${c.id}, ${c.name}: ${Math.round(t.share)} percent. ${c.asks}`}
              style={{ left: `${t.x * 100}%`, top: `${t.y * 100}%`, width: `${t.w * 100}%`, height: `${t.h * 100}%`, "--k": k } as CSSProperties}
              onPointerEnter={() => setFocus(c.id)}
              onFocus={() => setFocus(c.id)}
              onBlur={() => setFocus(null)}
            >
              <span className="eval-face" aria-hidden>
                <span className="eval-id mono">{c.id}</span>
                <span className="eval-name">{c.name}</span>
                <span className="eval-pct">
                  {Math.round(t.share)}
                  <small>%</small>
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <p className="eval-caption" aria-live="polite">
        {caption}
        {!demo && assessment?.missing.length ? ` Still unknown: ${assessment.missing.join(", ")}.` : ""}
      </p>
      {!demo && <p className="eval-foot mono">
        <span className="eval-off">Proposed category weights · {result.match.configVersion}</span>
        <span className="eval-off">Applicability is product-specific; S4 also covers non-generative AI decisions.</span>
      </p>}
    </div>
  );
}
