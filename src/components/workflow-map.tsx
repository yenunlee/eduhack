"use client";

import { useId, useMemo, useState } from "react";
import { CATEGORIES, type CategoryId, type Tool } from "@/lib/catalog";
import { DIMS, DIMENSIONS } from "@/lib/dimensions";
import { compareNeeds, COMPATIBILITY_LIMITATION } from "@/lib/compatibility";
import type { Profile } from "@/lib/interpret";
import type { InterviewAssessment } from "@/lib/interview-contract";
import type { MatchResult, Ranked } from "@/lib/match";
import { CATEGORY_SOURCE_MAP, SOURCE_PROTOCOLS } from "@/lib/search-taxonomy";
import { projectSpace } from "@/lib/space-projection";
import "./workflow-map.css";

export interface WorkflowMapProps {
  profile: Profile;
  result: MatchResult;
  assessment?: InterviewAssessment | null;
  onFocus?: (id: string | null) => void;
}

const STAGES = [
  { name: "Your signals", label: "Interview → needs" },
  { name: "Category tree", label: "Task → eligibility" },
  { name: "Vector space", label: "10 dimensions → 2D" },
  { name: "Compatibility", label: "Normalized dot → topK" },
  { name: "Competitiveness", label: "Category weights → order" },
] as const;
const number = (value: number) => value.toFixed(3);
const percent = (value: number) => `${Math.round(value * 100)}%`;
const quality = (ranked?: Ranked) => ranked?.competitiveness == null ? "Unscored" : `${ranked.competitiveness.toFixed(1)} / 100`;

/** Read-only explanation of the supplied search result; never reruns or mutates search. */
export function WorkflowMap({ profile, result, assessment, onFocus }: WorkflowMapProps) {
  const id = useId();
  const [stage, setStage] = useState(2);
  const [pointerMotion, setPointerMotion] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null | undefined>(undefined);
  const [dimension, setDimension] = useState<(typeof DIMS)[number]>("inquiry");
  const [inspectedCategory, setInspectedCategory] = useState<CategoryId | null>(null);
  // Every result product comes with its original vector in ranked/excluded/gated.
  // Never use the orb's already transformed 3D display coordinates as source data.
  const corpus = useMemo(() => {
    const tools = new Map<string, Tool>();
    for (const row of [...result.excluded, ...result.gated, ...result.ranked]) tools.set(row.tool.id, row.tool);
    return result.space.tools.flatMap((point) => tools.has(point.id) ? [tools.get(point.id)!] : []);
  }, [result]);
  const projection = useMemo(() => projectSpace(corpus, profile.vector), [corpus, profile.vector]);
  const shortlist = new Set(result.shortlist.productIds);
  const gated = new Map(result.gated.map((item) => [item.tool.id, item]));
  const chosenId = selectedId === null ? null : corpus.some((tool) => tool.id === selectedId)
    ? selectedId : result.shortlist.productIds[0] ?? corpus[0]?.id ?? null;
  const chosen = corpus.find((tool) => tool.id === chosenId);
  const chosenRank = result.ranked.find((row) => row.tool.id === chosenId);
  const comparisons = useMemo(() => new Map(corpus.map((tool) => {
    try { return [tool.id, compareNeeds(profile, tool.vector)] as const; }
    catch { return [tool.id, null] as const; }
  })), [corpus, profile]);
  const terms = chosen ? comparisons.get(chosen.id) : null;
  const compatibilityFor = (productId: string) => gated.get(productId)?.reasons.includes("invalidVector") || projection.omittedIds.includes(productId)
    || !comparisons.get(productId)?.productUnit.some((value) => value !== 0)
    ? null : result.ranked.find((row) => row.tool.id === productId)?.compatibility ?? result.space.tools.find((point) => point.id === productId)?.fit ?? null;
  const chosenCompatibility = chosenId ? compatibilityFor(chosenId) : null;
  const termsMatchSearch = terms && chosenCompatibility !== null && Math.abs(terms.score - chosenCompatibility) < 1e-9;
  const ownComparison = compareNeeds(profile, profile.vector);
  const userUnit = ownComparison.userUnit;
  const dimIndex = DIMS.indexOf(dimension);
  const signal = assessment?.dimensions.find((item) => item.id === dimension);
  const signalEvidence = signal?.evidence ?? profile.signals.filter((item) => item.dim === dimension).map((item) => item.sentence);
  const category = inspectedCategory ?? result.category.id;
  const mapping = CATEGORY_SOURCE_MAP[category];
  const categoryTools = corpus.filter((tool) => tool.category === category);
  const categoryGated = categoryTools.filter((tool) => gated.has(tool.id));
  const rows = stage === 4 ? result.ranked : result.shortlist.productIds.flatMap((productId) => {
    const row = result.ranked.find((item) => item.tool.id === productId);
    return row ? [row] : [];
  });
  const unknownNeed = (index: number) => {
    const value = assessment?.dimensions.find((item) => item.id === DIMS[index])?.value;
    return assessment ? value == null : profile.vector[index] === 0 && !profile.signals.some((item) => item.dim === DIMS[index]);
  };
  function selectProduct(productId: string | null) { setSelectedId(productId); onFocus?.(productId); }

  return (
    <section className="workflow-map" aria-labelledby={`${id}-title`} data-pointer-motion={pointerMotion}
      onPointerDown={() => setPointerMotion(true)} onKeyDownCapture={() => setPointerMotion(false)}>
      <header className="wm-heading">
        <div><p className="wm-kicker">Follow the recommendation</p><h2 id={`${id}-title`}>From your classroom to a shortlist.</h2></div>
        <span className="wm-count">{corpus.length} products · {DIMS.length} dimensions</span>
      </header>
      <p className="wm-intro">Explore each step. Your needs find compatible tools; product evidence orders the shortlist separately.</p>
      <p className="wm-note">{ownComparison.method === "known-positive-cosine"
        ? `Comparison uses ${ownComparison.activeDimensions.length} known, positive needs in both vectors. Unknown and unrequested capabilities are omitted.`
        : "This saved profile uses the legacy full-vector comparison."} {COMPATIBILITY_LIMITATION}</p>
      <ol className="wm-stages" aria-label="Recommendation workflow stages">
        {STAGES.map((item, index) => <li key={item.name}>
          <button type="button" aria-pressed={stage === index} aria-controls={`${id}-stage`} onClick={() => setStage(index)}>
            <span className="wm-step-number" aria-hidden="true">{index + 1}</span>
            <span><strong>{item.name}</strong><span>{item.label}</span></span>
          </button>
        </li>)}
      </ol>

      <div className="wm-stage" id={`${id}-stage`}>
        <div className="wm-stage-heading"><h3>{stage + 1}. {STAGES[stage].name}</h3><span>{stage + 1} of 5</span></div>
        {stage === 0 && <>
          <p>{assessment?.summary || "Your interview supplies needs, classroom context and constraints. It does not assign product quality scores."}</p>
          <div className="wm-signals" aria-label="Needs vector coordinates">
            {DIMS.map((dim, index) => <button key={dim} type="button" aria-pressed={dimension === dim} onClick={() => setDimension(dim)}>
              <span>{DIMENSIONS[dim].name}</span><strong>{unknownNeed(index) ? "Unknown" : number(profile.vector[index])}</strong>
              <span className="wm-signal-track" aria-hidden="true"><i style={{ transform: `scaleX(${unknownNeed(index) ? 0 : Math.abs(userUnit[index])})` }} /></span>
            </button>)}
          </div>
          <div className="wm-evidence">
            <strong>{DIMENSIONS[dimension].name}</strong>
            <p>{unknownNeed(dimIndex) ? "Unknown need: omitted from the comparison, not assessed as zero." : `Recorded coordinate ${number(profile.vector[dimIndex])}; normalized coordinate ${number(userUnit[dimIndex])}.`}
              {signal && ` Interview confidence: ${percent(signal.confidence)}.`}</p>
            {signalEvidence.length > 0 ? <blockquote>“{signalEvidence[0]}”</blockquote> : <p>No verbatim evidence supplied for this coordinate.</p>}
          </div>
          <p className="wm-note">Select a need to inspect its evidence. Bars show normalized magnitude; signs remain in the displayed values. An observed zero is shown as 0.000.</p>
        </>}
        {stage === 1 && <>
          <p>{result.categorySelection === "explicit" ? "The interview supplied the selected category." : result.categorySelection === "inferred" ? "Search inferred the category from the mean compatibility of its two best eligible products (or its sole product)." : "No eligible category was available; search returned its documented fallback category."}
            {assessment?.category && ` Interview category confidence: ${percent(assessment.categoryConfidence)}.`}</p>
          <div className="wm-tree">
            <div className="wm-tree-root">Your task <span>→ {result.category.name}</span></div>
            <ul className="wm-branches">
              {[result.category, ...Object.values(CATEGORIES).filter((item) => item.id !== result.category.id)].map((item) => <li key={item.id}>
                <button type="button" aria-pressed={category === item.id} onClick={() => setInspectedCategory(item.id)}>
                  <span>{item.name}{item.id === result.category.id && <strong> · selected</strong>}</span>
                  <span>{corpus.filter((tool) => tool.category === item.id).length} tools</span>
                </button>
              </li>)}
            </ul>
          </div>
          <div className="wm-evidence">
            <strong>{CATEGORIES[category].name}</strong>
            <p>{categoryTools.length - categoryGated.length} without known eligibility failures · {categoryGated.length} excluded.
              {category === result.category.id && ` ${result.shortlist.selectedCount} in the actual shortlist.`} Inspecting a branch does not change your result.</p>
            <p>Review protocol → {SOURCE_PROTOCOLS[mapping.sourceCategory].name} ({mapping.status === "direct" ? "direct category mapping" : "proposed mapping"}). {mapping.rationale}</p>
            {categoryGated.length > 0 && <ul className="wm-reasons">{categoryGated.map((tool) => <li key={tool.id}><strong>{tool.name}:</strong> {gated.get(tool.id)!.details.join(" ")}</li>)}</ul>}
          </div>
          <p className="wm-note">Eligibility checks use the returned age, subject and practical constraints. Unknown facts are unresolved, not verified passes. The review protocol informs product evaluation; it does not define the needs vector.</p>
        </>}
        {stage === 2 && <>
          <p>The orange diamond is your needs vector. Each circle is a product capability vector. This overview projects all {DIMS.length} dimensions; the exact ranking separately applies the active needs shown above.</p>
          <p>Two principal components project the actual vectors into this view, retaining {percent(projection.explainedVariance[0] + projection.explainedVariance[1])} of the catalog’s directional variance. Select a dot or a product below to inspect the exact calculation.</p>
        </>}
        {stage === 3 && <>
          <p><strong>{result.shortlist.selectedCount} of {result.shortlist.eligibleCount}</strong> eligible {result.category.phrase} enter the shortlist (topK = {result.shortlist.topK}). Orange connections show membership; the full corpus stays visible.</p>
          <p className="wm-formula">compatibility = û · p̂ = Σ (normalized need × normalized capability)</p>
          <p>Exact normalized dot products determine the order below. Eligibility exclusions happen first; other categories and products below the cutoff remain outside the shortlist.</p>
        </>}
        {stage === 4 && <>
          <p>The same {result.shortlist.selectedCount} tools are now in the returned competitiveness order. Product positions and compatibility scores stay fixed.</p>
          <p className="wm-formula">competitiveness = Σ (observed score × weight) / observed weight</p>
          <p>{result.ranked.every((row) => row.competitiveness === null) ? "All shortlisted products are unscored, so the actual order stays in compatibility order. No quality scores have been invented." : "Scored products come first; unknown quality follows. Equal scores keep compatibility order."} Unknown is different from a measured zero.</p>
        </>}
      </div>

      <figure className="wm-space" aria-labelledby={`${id}-space-title`}>
        <div className="wm-space-heading"><h3 id={`${id}-space-title`}>Your needs in the product space</h3><span>2D PCA projection</span></div>
        <p className="wm-axis-y">Projected component 2 ↑</p>
        <div className="wm-plot" role="group" aria-label="Projected product vectors. Select dots or use the product selector below.">
          <svg className="wm-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path className="wm-axis" d="M 0 50 H 100 M 50 0 V 100" />
            {projection.user && projection.points.map((point) => <line key={point.id}
              className="wm-connection" data-visible={(stage >= 3 && shortlist.has(point.id)) || (stage === 2 && point.id === chosenId)} data-selected={point.id === chosenId}
              x1={projection.user!.x * 100} y1={projection.user!.y * 100} x2={point.x * 100} y2={point.y * 100} />)}
          </svg>
          {projection.points.map((point) => {
            const tool = corpus.find((item) => item.id === point.id)!;
            const state = gated.has(point.id) ? "excluded" : shortlist.has(point.id) && stage >= 3 ? "shortlist" : "corpus";
            const compatibility = compatibilityFor(point.id);
            return <button type="button" key={point.id} className="wm-dot" data-state={state}
              data-selected={chosenId === point.id} data-branch={stage === 1 && tool.category === category}
              style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}
              aria-pressed={chosenId === point.id} aria-label={`${tool.name}; ${state}; compatibility ${compatibility === null ? "unknown" : number(compatibility)}`}
              title={tool.name} onClick={() => selectProduct(point.id)}><span aria-hidden="true" /></button>;
          })}
          {projection.user && <button type="button" className="wm-user-dot" style={{ left: `${projection.user.x * 100}%`, top: `${projection.user.y * 100}%` }}
            onClick={() => selectProduct(null)} aria-pressed={chosenId === null} aria-label="Your needs vector"><span aria-hidden="true" /><strong style={projection.user.y > 0.75 ? { top: "auto", bottom: "calc(100% - 3px)" } : undefined}>You</strong></button>}
        </div>
        <p className="wm-axis-x">Projected component 1 →</p>
        <ul className="wm-legend" aria-label="Plot legend"><li><i data-kind="user" /> Your needs</li><li><i data-kind="corpus" /> Catalog</li><li><i data-kind="shortlist" /> Shortlist (steps 4–5)</li><li><i data-kind="excluded" /> Excluded</li></ul>
        <figcaption>Projection can distort distances. Screen proximity is not the exact {DIMS.length}D compatibility. Positions never change when quality reorders the shortlist. Overlapping points are not jittered; use the selector to reach every product.</figcaption>
        <details className="wm-calculation"><summary>What the projected axes mean</summary>
          <p>PCA is fitted to the full catalog’s unit vectors, then the same catalog mean and linear axes are applied to your vector. The two axes share one display scale.</p>
          {projection.components.map((axis, index) => <p key={index}>Component {index + 1} · largest signed loadings: {axis.map((weight, dim) => ({ weight, dim })).sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)).slice(0, 3).map(({ weight, dim }) => `${DIMENSIONS[DIMS[dim]].name} ${weight >= 0 ? "+" : ""}${number(weight)}`).join("; ")}. {percent(projection.explainedVariance[index])} of catalog variance.</p>)}
        </details>
        {projection.omittedIds.length > 0 && <p className="wm-note">{projection.omittedIds.length} invalid or directionless vectors cannot be projected and have no invented position.</p>}
      </figure>

      <div className="wm-selector"><label htmlFor={`${id}-product`}>Inspect a point</label><select id={`${id}-product`} value={chosenId ?? ""} onChange={(event) => selectProduct(event.target.value || null)}>
        <option value="">Your needs vector</option>{corpus.map((tool) => <option key={tool.id} value={tool.id}>{tool.name}{shortlist.has(tool.id) ? " · shortlisted" : gated.has(tool.id) ? " · excluded" : ""}</option>)}
      </select></div>

      {stage >= 3 && <div className="wm-ranking">
        <h3>{stage === 4 ? "Competitiveness order" : "Compatibility shortlist"}</h3>
        <p>{stage === 4 ? "Only the rows change order. Geometry and shortlist membership stay fixed." : `Up to ${result.shortlist.topK} tools, ordered by exact normalized dot product.`}</p>
        <ol>{rows.map((row, index) => <li key={row.tool.id}><button type="button" aria-pressed={chosenId === row.tool.id} onClick={() => selectProduct(row.tool.id)}>
          <span className="wm-rank-number">{index + 1}</span><span><strong>{row.tool.name}</strong><span>Compatibility #{row.compatibilityRank} · {number(row.compatibility)}</span></span>
          <span className="wm-row-quality">{quality(row)}<span>{row.evaluation.evidenceStatus} evidence</span></span>
        </button></li>)}</ol>
        {!rows.length && <p>No eligible products were shortlisted in this category.</p>}
      </div>}

      {chosen ? <div className="wm-detail" aria-label={`Details for ${chosen.name}`}>
        <div className="wm-detail-heading"><div><h3>{chosen.name}</h3><p>{CATEGORIES[chosen.category].name} · {shortlist.has(chosen.id) ? `Shortlisted, compatibility #${chosenRank?.compatibilityRank}` : "Outside shortlist"}</p></div>
          <div className="wm-metrics"><span><strong>{chosenCompatibility === null ? "Unknown" : number(chosenCompatibility)}</strong>Normalized dot / cos θ</span><span><strong>{quality(chosenRank)}</strong>Competitiveness</span></div></div>
        {chosenRank ? <p>{chosenRank.eligibility.status === "unknown" ? `Eligibility unresolved: ${chosenRank.eligibility.unknowns.join(" ")}` : "No known eligibility failures in the supplied catalog."}</p> : <p>{result.excluded.find((item) => item.tool.id === chosen.id)?.reasons.join(" ") || "Not part of the returned shortlist."} Product quality is not evaluated in this returned shortlist.</p>}
        {terms && chosenCompatibility !== null && <details className="wm-calculation" open={stage === 2 || stage === 3}>
          <summary>How the {DIMS.length} needs contribute to compatibility</summary>
          <p>Each term is ûᵢ × p̂ᵢ using the same active dimensions in both norms. {termsMatchSearch ? `Their sum is the returned compatibility ${number(terms.score)}; no quality score enters this calculation.` : "The saved result uses another metric version; refresh the shortlist before comparing terms."} Values are displayed to three decimals.</p>
          <div className="wm-term-list">{DIMS.map((dim, index) => <button key={dim} type="button" aria-pressed={dimension === dim} onClick={() => setDimension(dim)}>
            <span>{DIMENSIONS[dim].name}</span><span>{unknownNeed(index) ? "Unknown need · omitted" : !terms.activeDimensions.includes(dim) ? "Not requested · omitted" : `${number(terms.userUnit[index])} × ${number(terms.productUnit[index])}`}</span>
            <strong>{unknownNeed(index) ? "—" : `${terms.contributions[index] > 0 ? "+" : ""}${number(terms.contributions[index])}`}</strong>
          </button>)}</div>
          <p className="wm-note">Highlighted: {DIMENSIONS[dimension].name}. {signalEvidence[0] ? `Interview evidence: “${signalEvidence[0]}”` : "No verbatim interview evidence supplied."}</p>
        </details>}
        {chosenRank && <details className="wm-calculation" open={stage === 4}>
          <summary>Category-weighted product evidence</summary>
          <p>{percent(chosenRank.evaluation.evidenceCoverage)} weighted evidence coverage · {chosenRank.evaluation.evidenceStatus} evidence.</p>
          {chosenRank.evaluation.evidenceStatus === "illustrative" && <p className="wm-illustrative">Illustrative arithmetic only. These scores are invented demo inputs, not a product review or finding.</p>}
          <p>Review protocol: {chosenRank.evaluation.sourceProtocol.name} · {chosenRank.evaluation.sourceMapping.status === "direct" ? "direct mapping" : "proposed mapping"}. {chosenRank.evaluation.sourceMapping.rationale}</p>
          <ul className="wm-criteria">{chosenRank.evaluation.criteria.map((criterion) => <li key={criterion.id}>
            <details><summary><span>{criterion.id} · {criterion.name}</span><span>{!criterion.applicable ? "Not applicable" : `${percent(criterion.normalizedWeight)} weight · ${criterion.score === null ? "Unknown score" : `${criterion.score.toFixed(1)} / 100`}`}</span>
              {criterion.contribution !== null && <span>+{criterion.contribution.toFixed(2)} weighted points</span>}</summary>
              <p>{!criterion.applicable ? "Not applicable: excluded from the weighting denominator." : criterion.contribution === null ? "Contribution unavailable; unknown evidence is not zero." : `Weighted contribution: +${criterion.contribution.toFixed(2)} points to the observed mean.`}</p>
              <p>{criterion.check}</p><p>{criterion.rationale}</p>
              {criterion.provenance.map((source, index) => <p key={index}>Source ({source.kind}): {source.source}{source.note ? ` · ${source.note}` : ""}</p>)}
            </details>
          </li>)}</ul>
          <p className="wm-note">Weights are proposed implementation choices, not numeric weights supplied by the research specification. Evaluation version: {chosenRank.evaluation.configVersion}.</p>
        </details>}
      </div> : <div className="wm-detail"><h3>Your needs vector</h3><p>{profile.contextLabel || "The needs and circumstances recorded in your interview."} The diamond uses the same projection as the products. Inspect step 1 for the underlying coordinates and evidence.</p></div>}

      <div className="wm-navigation"><button type="button" disabled={stage === 0} onClick={() => setStage((value) => value - 1)}>← Previous</button><button type="button" disabled={stage === STAGES.length - 1} onClick={() => setStage((value) => value + 1)}>Next step →</button></div>
      <p className="wm-provenance">Uses the current interview and search result. Catalog vectors and attributes are illustrative; the compatibility embedding is an engineering model, not a validated measurement scale. Product competitiveness uses separate evidence.{result.demo && " Explicit demo mode is on."}</p>
    </section>
  );
}
