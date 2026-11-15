import { Back, PageIntro } from "@/components/shared";
import { dimensions, rubric } from "@/lib/rubric";
import { dimensionIcons } from "@/components/badges";
import { ArrowUpRight } from "lucide-react";
export const metadata = { title: "Evaluation guide" };
const sources = [
  [
    "ICO · Age appropriate design",
    "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/",
  ],
  [
    "UNESCO · Generative AI in education",
    "https://unesco.org.uk/site/assets/files/10375/guidance_for_generative_ai_in_education_and_research.pdf",
  ],
  ["W3C · WCAG 2.2", "https://www.w3.org/TR/WCAG22/"],
  [
    "EEF · Using digital technology",
    "https://educationendowmentfoundation.org.uk/education-evidence/guidance-reports/digital",
  ],
  [
    "EEF · Feedback",
    "https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/Feedback",
  ],
  ["WWC · Procedures and standards", "https://ies.ed.gov/ncee/wwc/Handbooks"],
];
export default function Guide() {
  return (
    <div className="site-width page">
      <Back />
      <div className="kicker">Rubric v1.0</div>
      <PageIntro
        title="Evaluation guide"
        intro="Read each recommendation alongside its tested classroom context, evidence and limitations."
      />
      <div className="dimension-grid guide-grid">
        {dimensions.map((d, i) => {
          const Icon = dimensionIcons[i];
          return (
            <section className="dimension" key={d}>
              <Icon size={24} />
              <h2>{d}</h2>
              <ul>
                {rubric
                  .filter((c) => c.dimension === d)
                  .map((c) => (
                    <li key={c.id}>
                      <strong>{c.id}</strong> {c.title}
                      {c.applies && (
                        <small>
                          {" "}
                          · {c.applies === "AI" ? "AI tools" : "Generative AI"}
                        </small>
                      )}
                    </li>
                  ))}
              </ul>
            </section>
          );
        })}
      </div>
      <div className="guide-body">
        <section>
          <h2>How scores work</h2>
          <p>
            Each applicable check receives 0, 1 or 2 when the evidence is strong
            enough. Missing, conflicting or weak evidence leaves a check
            unknown. Required human checks need firsthand observations.
          </p>
          <p>
            A dimension gets a score out of 100 once at least two-thirds of its
            applicable checks are scored. The report shows coverage and
            confidence separately. A verified zero, a failed safety gate or a
            score below 75 flags a concern.
          </p>
        </section>
        <section>
          <h2>Reading a recommendation</h2>
          <dl className="rule-list">
            {[
              ["Do not adopt", "A critical safety failure is confirmed."],
              [
                "Hold for more evidence",
                "A critical gate is unresolved, AI applicability affects safety, or a dimension has insufficient evidence.",
              ],
              [
                "Adopt",
                "Every dimension meets the standard, safety gates pass and relevant comparative evidence supports the learning outcome.",
              ],
              [
                "Pilot first",
                "The remaining findings support a scoped trial. Identify the constraints and measure the intended outcome.",
              ],
            ].map(([a, b]) => (
              <div key={a}>
                <dt>{a}</dt>
                <dd>{b}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <h2>Research behind the rubric</h2>
          <p>
            These sources inform what the rubric checks. The scores and badge
            thresholds are EduX design decisions.
          </p>
          <div className="source-links">
            {sources.map(([label, href]) => (
              <a href={href} key={href} rel="noreferrer" target="_blank">
                {label}
                <ArrowUpRight size={15} />
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
