// Generates the literature list shown on the About page from the two research documents:
//   docs/research/EduX-Classroom-Voice-Review-APA-Reading-Guide.md  (evaluation criteria: 71 works,
//     each linked to the category and criterion it informs)
//   docs/research/compatibility-bibliography.md  (fit dimensions and matching: the 25 runtime
//     references, preserved by ID, and 15 added sources)
// Works cited by both are merged. Usage: node scripts/literature.mjs src/lib/literature-data.ts
import { readFileSync, writeFileSync } from "node:fs";

const out = process.argv[2] ?? "src/lib/literature-data.ts";
const guide = readFileSync("docs/research/EduX-Classroom-Voice-Review-APA-Reading-Guide.md", "utf8");
const bib = readFileSync("docs/research/compatibility-bibliography.md", "utf8");

const clean = (s) => s.replace(/\*/g, "").replace(/\s+/g, " ").trim().replace(/^[.,;\s]+/, "").replace(/[.,;]$/, "").trim();
/** Authors as APA writes them, final full stop included: "Altman, D. G., & Bland, J. M.". */
const apaAuthors = (s) => `${s.replace(/\*/g, "").replace(/\s+/g, " ").trim().replace(/\.$/, "")}.`;
/** A chapter's venue without its editors: "In A. Editor (Eds.), Book" → "Book". */
const venueOf = (s) => clean(s).replace(/^In [^(]*\(Eds?\.\), /, "");
const doiOf = (url) => url?.match(/doi\.org\/(.+)$/)?.[1]?.toLowerCase() ?? null;
const key = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 48);

/** "Altman, D. G., & Bland, J. M." → "Altman & Bland"; organisations stay whole. */
function short(authors) {
  if (/et al\./.test(authors)) return `${authors.split(",")[0]} et al.`;
  const surnames = [...authors.matchAll(/([A-Z][\p{L}’'-]+(?: [A-Z][\p{L}’'-]+)*), (?:[A-Z]\.(?:[\s-]?[A-Z]\.)*)/gu)].map((m) => m[1]);
  if (!surnames.length) return clean(authors);
  if (surnames.length === 1) return surnames[0];
  if (surnames.length === 2) return `${surnames[0]} & ${surnames[1]}`;
  return `${surnames[0]} et al.`;
}

const sources = [];
const byKey = new Map();
function add(s) {
  const k = s.doi ?? key(s.title);
  const prior = byKey.get(k) ?? byKey.get(key(s.title));
  if (prior) {
    prior.uses.push(...s.uses);
    prior.refIds.push(...s.refIds);
    return prior;
  }
  sources.push(s);
  byKey.set(k, s);
  byKey.set(key(s.title), s);
  return s;
}

// ── 1. The reading guide: APA references, then which category and criterion each one informs.
const defs = Object.fromEntries([...guide.matchAll(/^\[read-(\d+)\]: <(.+)>$/gm)].map((m) => [m[1], m[2]]));
const apa = guide.slice(guide.indexOf("## APA references"), guide.indexOf("\n[read-0]:"));
const paras = apa.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).slice(2);
const byRead = new Map();
let last = null;
for (const p of paras) {
  if (p.startsWith("[Read")) {
    const url = p.match(/\]\(<(.+?)>\)/)?.[1];
    if (last && url) byRead.set(url, last);
    continue;
  }
  const links = [...p.matchAll(/\[[^\]]*\]\(<(.+?)>\)/g)];
  const href = links.at(-1)?.[1] ?? "";
  const text = p.replace(/\s*\[[^\]]*\]\(<.+?>\)\s*$/, "");
  const m = text.match(/^(.+?) \(((?:\d{4}|n\.d\.))[a-z]?(?:, [^)]*)?\)\. (.+)$/s);
  if (!m) throw new Error(`Unparsed reference: ${p.slice(0, 80)}`);
  const [, authors, year, rest] = m;
  let title, venue;
  if (rest.startsWith("*")) {
    const end = rest.indexOf("*", 1);
    title = rest.slice(1, end);
    venue = rest.slice(end + 1);
  } else {
    const cut = [rest.indexOf(". In "), rest.indexOf(". *")].filter((i) => i > 0);
    const i = Math.min(...cut);
    title = rest.slice(0, i);
    venue = rest.slice(i + 2);
  }
  venue = venueOf(venue.replace(/^\s*\(([^)]*)\)\.?/, "$1 ·"));
  last = { authors: apaAuthors(authors), short: short(`${authors.trim().replace(/\.$/, "")}.`), year, title: clean(title), venue, href, doi: doiOf(href), kind: doiOf(href) ? "research" : "guidance", uses: [], refIds: [] };
}

const AREA = { A: "safety", B: "usability", C: "learning" };
const guideWorks = new Set();
const notes = guide.slice(guide.indexOf("## Annotated reading guide"), guide.indexOf("## APA references"));
let category = null;
for (const line of notes.split("\n")) {
  const head = line.match(/^### \d+\. (.+)$/);
  if (head) { category = head[1].replace(/\s*\([A-Z]+\)$/, ""); continue; }
  if (line.startsWith("## Cross-category")) { category = null; continue; }
  const reads = [...line.matchAll(/\]\[read-(\d+)\]/g)].map((m) => m[1]);
  if (!reads.length) continue;
  const crit = line.match(/^- \*\*([ABC]) · [^—]+ — (.+?)\.\*\*/);
  const method = line.match(/^- \*\*(.+?)\.\*\*/);
  const use = crit && category
    ? { area: AREA[crit[1]], label: `${category} · ${crit[2]}` }
    : category
      ? { area: "scope", label: category }
      : method
        ? { area: "method", label: method[1] }
        : null;
  if (!use) continue;
  for (const n of reads) {
    const work = byRead.get(defs[n]);
    if (!work) throw new Error(`read-${n} has no reference`);
    if (!work.uses.some((u) => u.area === use.area && u.label === use.label)) work.uses.push(use);
    guideWorks.add(work);
  }
}
for (const w of byRead.values()) if (!guideWorks.has(w)) w.uses.push({ area: "method", label: "Supplementary reading" });
for (const w of new Set(byRead.values())) add(w);

// ── 2. The compatibility bibliography: the runtime references (their fit-dimension uses are
// attached at runtime from src/lib/dimensions.ts) and the sources added for the matching research.
const added = bib.indexOf("## Added original studies");
for (const m of bib.matchAll(/^### `([^`]+)` — (.+)\n\n(.+)$/gm)) {
  const [, id, header, cite] = m;
  const c = cite.match(/^(.+?) \(((?:\d{4}|n\.d\.))[a-z]?(?:[,;] [^)]*)?\)\. \*\*(.+?)\*\*\s*(.*)$/);
  if (!c) continue;
  const [, authors, year, title, after] = c;
  const href = after.match(/\]\((https?:[^)]+)\)/)?.[1] ?? "";
  const venue = venueOf(after.replace(/\[[^\]]*\]\([^)]*\).*$/, ""));
  const isAdded = m.index > added;
  const topic = header.includes(":") ? header.split(":").slice(1).join(":").trim() : header;
  add({
    authors: apaAuthors(authors), short: short(`${authors.trim().replace(/\.$/, "")}.`), year, title: clean(title), venue, href, doi: doiOf(href),
    kind: doiOf(href) || /DOI 10\./.test(after) ? "research" : "guidance",
    uses: isAdded ? [{ area: "matching", label: `Compatibility research · ${topic}` }] : [],
    refIds: isAdded ? [] : [id],
  });
}

sources.sort((a, b) => a.authors.localeCompare(b.authors) || a.year.localeCompare(b.year));
const rows = sources.map(({ doi, ...s }) => s);
writeFileSync(out, `// Generated by scripts/literature.mjs from docs/research. Do not edit by hand.
import type { GeneratedSource } from "./literature";

export const GENERATED_SOURCES: GeneratedSource[] = ${JSON.stringify(rows, null, 1)};
`);
console.log(`${rows.length} sources (${byRead.size} from the reading guide) → ${out}`);
