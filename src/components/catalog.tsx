"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef } from "react";
import { ArrowRight, ChevronDown, Search, Sparkles, X } from "lucide-react";
import { ages, emptyFindings, summarise } from "@/lib/rubric";
import { type Tool } from "@/lib/catalogue";
import { useWorkspace } from "./workspace";
import { TileArt } from "./art";
import { CornerArrow } from "./motion";
import { ReportSample } from "./report-sample";
import { BadgeList } from "./badges";

export function ToolCard({ tool }: { tool: Tool }) {
  return (
    <article className="tool-card">
      <div className="card-media">
        <TileArt kind={tool.art} />
        {tool.baseline && !tool.baseline.live && (
          <span className="media-label">Example</span>
        )}
        <CornerArrow />
      </div>
      <div className="card-inside">
        <div className="card-meta">
          <span>{tool.category}</span>
          <i />{" "}
          <span>
            {tool.ages.length
              ? "Ages " +
                tool.ages[0].split("–")[0] +
                "–" +
                tool.ages.at(-1)!.split("–").at(-1)
              : "Age range pending"}
          </span>
          {(tool.ai === "Generative" || tool.ai === "Non-generative") && (
            <span className="ai-chip">
              <Sparkles size={11} /> AI
            </span>
          )}
        </div>
        <div className="card-title">
          <h3>
            <Link
              className="card-link"
              href={"/tools/" + tool.slug}
              aria-label={"Open " + tool.name + " tool profile"}
            >
              {tool.name}
            </Link>
          </h3>
        </div>
        <p>{tool.description}</p>
        <BadgeList
          badges={
            summarise(
              tool.baseline?.findings ?? emptyFindings(tool.ai),
              tool.ai,
            ).badges
          }
        />
      </div>
    </article>
  );
}
export function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <label className={"filter " + (value ? "chosen" : "")}>
      <span>{value || label}</span>
      <ChevronDown size={14} />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">
          {"All " +
            (label === "Category"
              ? "categories"
              : label === "Age group"
                ? "age groups"
                : "AI types")}
        </option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}
type Filters = { q: string; category: string; age: string; ai: string };
const defaults: Filters = { q: "", category: "", age: "", ai: "" };
export function Catalog() {
  const { tools } = useWorkspace();
  const searchParams = useSearchParams();
  const filters: Filters = {
    q: searchParams.get("q") ?? "",
    category: searchParams.get("category") ?? "",
    age: searchParams.get("age") ?? "",
    ai: searchParams.get("ai") ?? "",
  };
  const searchInput = useRef<HTMLInputElement>(null);
  const sample = tools.find((t) => t.slug === "angle-lab" && t.baseline);
  const list = useRef<HTMLElement>(null);
  function update(next: Filters) {
    const params = new URLSearchParams(
      Object.entries(next).filter(([, v]) => v),
    );
    window.history.replaceState(
      null,
      "",
      "/tools" + (params.size ? "?" + params.toString() : ""),
    );
  }
  function reset() {
    if (searchInput.current) searchInput.current.value = "";
    update(defaults);
  }
  const results = tools.filter(
    (t) =>
      (!filters.category || t.category === filters.category) &&
      (!filters.age || t.ages.includes(filters.age)) &&
      (!filters.ai ||
        (filters.ai === "Uses AI"
          ? ["Generative", "Non-generative"].includes(t.ai)
          : filters.ai === "No AI"
            ? t.ai === "No"
            : t.ai === "Unknown")) &&
      (t.name + " " + t.description)
        .toLowerCase()
        .includes(filters.q.toLowerCase()),
  );
  const active = Object.values(filters).some(Boolean);
  return (
    <>
      <section className="discovery-hero site-width">
        <div className="hero-copy">
          <h1>
            <span>Find a tool for</span>
            <br />
            <span>your classroom.</span>
          </h1>
          <p>
            Compare classroom tools on safety, accessibility and learning
            impact.
          </p>
          <form
            className="hero-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              update({
                ...filters,
                q: searchInput.current?.value.trim() ?? "",
              });
              list.current?.scrollIntoView({ block: "start" });
              list.current?.focus({ preventScroll: true });
            }}
          >
            <Search size={19} />
            <input
              type="search"
              aria-label="Search tools by name or description"
              placeholder="Search classroom tools"
              key={filters.q}
              defaultValue={filters.q}
              ref={searchInput}
              maxLength={150}
            />
            <button className="search-go" type="submit" aria-label="Search">
              <ArrowRight size={20} />
            </button>
          </form>
        </div>

        {sample && <ReportSample tool={sample} />}
      </section>
      <section
        id="catalogue"
        ref={list}
        tabIndex={-1}
        className="site-width catalogue"
      >
        <div className="catalogue-toolbar">
          <div className="catalogue-heading">
            <div>
              <h2>Tool catalogue</h2>{" "}
              <span aria-live="polite" className="result-count">
                {results.length} {results.length === 1 ? "tool" : "tools"}
              </span>
            </div>
          </div>
          <div className="filter-row">
            <div className="filters">
              <FilterSelect
                label="Category"
                value={filters.category}
                options={[...new Set(tools.map((t) => t.category))]}
                onChange={(category) => update({ ...filters, category })}
              />
              <FilterSelect
                label="Age group"
                value={filters.age}
                options={[...ages]}
                onChange={(age) => update({ ...filters, age })}
              />
              <FilterSelect
                label="AI use"
                value={filters.ai}
                options={["Uses AI", "No AI", "Unknown"]}
                onChange={(ai) => update({ ...filters, ai })}
              />
              {active && (
                <button className="clear" onClick={reset}>
                  <X size={13} />
                  Clear filters
                </button>
              )}
            </div>
          </div>
        </div>
        {filters.q && (
          <p className="search-summary">Results for “{filters.q}”</p>
        )}
        {results.length ? (
          <div className="card-grid">
            {results.map((t) => (
              <ToolCard key={t.slug} tool={t} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <Search />
            <h3>No matching tools</h3>
            <p>Try another keyword or submit a tool for evaluation.</p>
            <button className="btn light" onClick={reset}>
              Reset search
            </button>
            <Link className="btn dark" href="/submit">
              Submit a tool <ArrowRight size={15} />
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
