/**
 * Research behind each fit dimension, the fit metric and the gates.
 * Citations are construct-level: they ground what a dimension measures,
 * not a claim that a listed product was tested in that study.
 */
export interface Reference {
  id: string;
  authors: string;
  year: number;
  title: string;
  venue: string;
}

const list: Reference[] = [
  { id: "roediger2006", authors: "Roediger, H. L., & Karpicke, J. D.", year: 2006, title: "Test-enhanced learning: Taking memory tests improves long-term retention", venue: "Psychological Science, 17(3), 249–255" },
  { id: "cepeda2006", authors: "Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D.", year: 2006, title: "Distributed practice in verbal recall tasks: A review and quantitative synthesis", venue: "Psychological Bulletin, 132(3), 354–380" },
  { id: "dunlosky2013", authors: "Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T.", year: 2013, title: "Improving students’ learning with effective learning techniques", venue: "Psychological Science in the Public Interest, 14(1), 4–58" },
  { id: "hattie2007", authors: "Hattie, J., & Timperley, H.", year: 2007, title: "The power of feedback", venue: "Review of Educational Research, 77(1), 81–112" },
  { id: "blackwiliam1998", authors: "Black, P., & Wiliam, D.", year: 1998, title: "Assessment and classroom learning", venue: "Assessment in Education: Principles, Policy & Practice, 5(1), 7–74" },
  { id: "wiliam2011", authors: "Wiliam, D.", year: 2011, title: "Embedded formative assessment", venue: "Solution Tree Press" },
  { id: "wieman2008", authors: "Wieman, C. E., Adams, W. K., & Perkins, K. K.", year: 2008, title: "PhET: Simulations that enhance learning", venue: "Science, 322(5902), 682–683" },
  { id: "freeman2014", authors: "Freeman, S., Eddy, S. L., McDonough, M., Smith, M. K., Okoroafor, N., Jordt, H., & Wenderoth, M. P.", year: 2014, title: "Active learning increases student performance in science, engineering, and mathematics", venue: "PNAS, 111(23), 8410–8415" },
  { id: "vanlehn2011", authors: "VanLehn, K.", year: 2011, title: "The relative effectiveness of human tutoring, intelligent tutoring systems, and other tutoring systems", venue: "Educational Psychologist, 46(4), 197–221" },
  { id: "kulik2016", authors: "Kulik, J. A., & Fletcher, J. D.", year: 2016, title: "Effectiveness of intelligent tutoring systems: A meta-analytic review", venue: "Review of Educational Research, 86(1), 42–78" },
  { id: "chi2014", authors: "Chi, M. T. H., & Wylie, R.", year: 2014, title: "The ICAP framework: Linking cognitive engagement to active learning outcomes", venue: "Educational Psychologist, 49(4), 219–243" },
  { id: "plass2015", authors: "Plass, J. L., Homer, B. D., & Kinzer, C. K.", year: 2015, title: "Foundations of game-based learning", venue: "Educational Psychologist, 50(4), 258–283" },
  { id: "sailer2020", authors: "Sailer, M., & Homner, L.", year: 2020, title: "The gamification of learning: A meta-analysis", venue: "Educational Psychology Review, 32(1), 77–112" },
  { id: "cast2018", authors: "CAST", year: 2018, title: "Universal Design for Learning Guidelines version 2.2", venue: "CAST" },
  { id: "wcag22", authors: "W3C", year: 2023, title: "Web Content Accessibility Guidelines (WCAG) 2.2", venue: "W3C Recommendation" },
  { id: "sweller1988", authors: "Sweller, J.", year: 1988, title: "Cognitive load during problem solving: Effects on learning", venue: "Cognitive Science, 12(2), 257–285" },
  { id: "kirschner2006", authors: "Kirschner, P. A., Sweller, J., & Clark, R. E.", year: 2006, title: "Why minimal guidance during instruction does not work", venue: "Educational Psychologist, 41(2), 75–86" },
  { id: "papert1980", authors: "Papert, S.", year: 1980, title: "Mindstorms: Children, computers, and powerful ideas", venue: "Basic Books" },
  { id: "salton1975", authors: "Salton, G., Wong, A., & Yang, C. S.", year: 1975, title: "A vector space model for automatic indexing", venue: "Communications of the ACM, 18(11), 613–620" },
  { id: "mishra2006", authors: "Mishra, P., & Koehler, M. J.", year: 2006, title: "Technological pedagogical content knowledge: A framework for teacher knowledge", venue: "Teachers College Record, 108(6), 1017–1054" },
  { id: "escueta2020", authors: "Escueta, M., Nickow, A. J., Oreopoulos, P., & Quan, V.", year: 2020, title: "Upgrading education with technology: Insights from experimental research", venue: "Journal of Economic Literature, 58(4), 897–996" },
  { id: "eef2019", authors: "Education Endowment Foundation", year: 2019, title: "Using digital technology to improve learning: Guidance report", venue: "EEF" },
  { id: "ico2020", authors: "Information Commissioner’s Office", year: 2020, title: "Age appropriate design: A code of practice for online services", venue: "ICO" },
  { id: "unesco2023", authors: "UNESCO", year: 2023, title: "Guidance for generative AI in education and research", venue: "UNESCO" },
  { id: "kasneci2023", authors: "Kasneci, E., et al.", year: 2023, title: "ChatGPT for good? On opportunities and challenges of large language models for education", venue: "Learning and Individual Differences, 103, 102274" },
];

export const REFERENCES: Record<string, Reference> = Object.fromEntries(
  list.map((r) => [r.id, r]),
);

export const REFERENCE_COUNT = list.length;

/** Groups shown in the citations panel, in reading order. */
export const METHOD_REFS = ["salton1975", "mishra2006", "escueta2020", "eef2019"];
export const GATE_REFS = ["ico2020", "unesco2023", "kasneci2023"];

export function shortCite(id: string): string {
  const r = REFERENCES[id];
  if (!r) return id;
  const surnames = [...r.authors.matchAll(/([A-Z][\p{L}’'-]+), (?:[A-Z]\.\s?)+/gu)].map(
    (m) => m[1],
  );
  let who = r.authors;
  if (r.authors.includes("et al") || surnames.length > 2) who = `${surnames[0]} et al.`;
  else if (surnames.length === 2) who = `${surnames[0]} & ${surnames[1]}`;
  else if (surnames.length === 1) who = surnames[0];
  return `${who} ${r.year}`;
}
