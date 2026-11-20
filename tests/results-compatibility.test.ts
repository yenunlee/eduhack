import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DIMS } from "../src/lib/dimensions";
import { buildProfile } from "../src/lib/interpret";
import { DEMO_ANSWERS } from "../src/lib/questions";
import { CATALOG } from "../src/lib/catalog";
import { match } from "../src/lib/match";

// SSR checks only the rendered copy and numbers; the mounted map owns its stylesheet.
const requireForTest = createRequire(import.meta.url);
const previousCssLoader = requireForTest.extensions[".css"];
requireForTest.extensions[".css"] = () => {};
const { Results } = requireForTest("../src/components/results") as typeof import("../src/components/results");
if (previousCssLoader) requireForTest.extensions[".css"] = previousCssLoader;
else delete requireForTest.extensions[".css"];

const base = buildProfile(DEMO_ANSWERS);
const product = CATALOG.find((t) => t.id === "phet")!;
const fullSupport = { ...product, vector: DIMS.map(() => 1) };

function render(profile: typeof base, vector = fullSupport.vector, demo = false) {
  const result = match(profile, [{ ...fullSupport, vector }], { demo });
  const html = renderToStaticMarkup(createElement(Results, { profile, result, assessment: null, hover: null, topK: 5, onTopK: () => {}, busy: false }));
  const section = html.slice(html.indexOf("How compatibility was measured"), html.indexOf("<span>Product competitiveness</span>"));
  assert.ok(section.length > 0);
  return { html, section, result };
}

test("results use active coordinate units for broad products and disclose one-axis ties", () => {
  const profile = { ...base, category: product.category, constraints: [], vector: DIMS.map((d) => d === "inquiry" ? 0.8 : 0), knownDimensions: ["inquiry", "feedback"] as typeof DIMS[number][] };
  const { section, result } = render(profile);
  assert.equal(result.ranked[0].compatibility, 1);
  assert.match(section, /active-needs cosine/);
  assert.match(section, /Normalized need 1\.00, tool capability 1\.00/);
  assert.match(section, /Informative feedback · not requested · excluded/);
  assert.match(section, /Retrieval practice · unknown · excluded/);
  assert.match(section, /every product with positive support ties at 1/);
  assert.match(section, /not proof of suitability or learning benefit/);
  assert.doesNotMatch(section, /legacy full-vector cosine/);
  const noSupport = render(profile, DIMS.map((d) => d === "feedback" ? 1 : 0));
  assert.equal(noSupport.result.ranked.length, 0);
  assert.equal(noSupport.result.gated[0].reason, "noActiveSupport");
  assert.match(noSupport.html, /No eligible tools in this category/);
  assert.doesNotMatch(noSupport.section, /PhET Interactive Simulations: cos/);
});

test("results retain explicitly labelled full-vector arithmetic for legacy saved profiles", () => {
  const profile = { ...base, category: product.category, constraints: [], vector: DIMS.map((d) => d === "inquiry" ? 0.8 : 0) };
  const { section } = render(profile);
  assert.match(section, /legacy full-vector cosine/);
  assert.match(section, /no known-dimension metadata/);
  assert.match(section, /Normalized need 1\.00, tool capability 0\.32/);
  assert.doesNotMatch(section, /unknown · excluded/);
});

test("live results show the workflow and retain labelled audience stats, cards and bookmarks", () => {
  const profile = { ...base, category: product.category, constraints: [] };
  const { html } = render(profile);
  assert.match(html, /class="workflow-map"/);
  assert.match(html, /Follow the recommendation/);
  assert.match(html, /aria-label="Recommendation workflow stages"/);
  assert.match(html, /class="sl-card"/);
  assert.match(html, /class="sl-stats"/);
  assert.match(html, /class="aud-scores[ "]/);
  assert.match(html, /data-audience="classroom"/);
  assert.match(html, /data-audience="educator"/);
  assert.match(html, /class="save-tool"/);
  assert.match(html, /Save PhET Interactive Simulations to your tools/);
  assert.match(html, /Unscored/);
  assert.match(html, /Unknown/);
  assert.match(html, /configurable implementation proposals/);
  assert.match(html, /Teacher \/ educator scores include demo data; separate from competitiveness/);
  assert.doesNotMatch(html, /Demo · illustrative classroom and ratings/);
});

test("explicit demo and fixture results retain the workflow, compact marker and labelled audience scores", () => {
  const profile = { ...base, category: product.category, constraints: [] };
  const { html, result } = render(profile, fullSupport.vector, true);
  assert.equal(result.demo, true);
  assert.match(html, /Demo · illustrative classroom and ratings/);
  assert.match(html, /class="workflow-map"/);
  assert.match(html, /Teacher \/ educator scores include demo data/);
  assert.match(html, /class="sl-card"/);
  assert.match(html, /class="sl-stats"/);
  assert.match(html, /class="aud-scores[ "]/);
  assert.match(html, /class="save-tool"/);
});
