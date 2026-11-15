import Link from "next/link";
import { Compass, FileText } from "lucide-react";
import { summarise } from "@/lib/rubric";
import type { Tool } from "@/lib/catalogue";
import { CornerArrow } from "./motion";

export function ReportSample({ tool }: { tool: Tool }) {
  if (!tool.baseline) return null;
  const report = summarise(tool.baseline.findings, tool.ai);
  return (
    <div className="report-sample">
      <div className="stage-grid" aria-hidden="true" />
      <span className="stage-caption">
        <FileText size={13} /> Example evaluation
      </span>
      <div className="sample-stack">
        <div className="sample-sheet">
          <div className="sample-identity">
            <span className="sample-glyph">
              <Compass size={18} />
            </span>
            <strong>{tool.name}</strong>
          </div>
          <h2>{report.recommendation}</h2>
          <div className="sample-scores">
            {report.badges.map((b) => (
              <div key={b.dimension}>
                <span>{b.dimension}</span>
                <span className="sample-track">
                  <i style={{ width: (b.score ?? 0) + "%" }} />
                </span>
                <b>{b.score ?? "—"}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
      <Link
        className="stage-open"
        href={"/tools/" + tool.slug}
        aria-label={"View report for " + tool.name}
      >
        View report <CornerArrow />
      </Link>
    </div>
  );
}
