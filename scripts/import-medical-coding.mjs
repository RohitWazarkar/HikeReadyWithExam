// One-off importer: Medical Coding interview notes (markdown) -> HikeReady data.
//
// Reads the source .md, builds a "Medical Coding" category under the existing
// Interview-section domain `dom_medical_coding`, one topic per documented
// section, and one Published question per numbered Q&A item (plus a lesson-style
// "Overview" question carrying each section's concept notes).
//
// Idempotent: re-running removes any previously imported Medical Coding records
// (by the stable id prefixes below) before re-inserting, so edits to the source
// can be re-imported cleanly without duplicates.
//
// Usage:  node scripts/import-medical-coding.mjs [path-to-md]

import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";

const DATA_DIR = path.join(process.cwd(), "data");
const DEFAULT_SRC =
  "C:/Users/2006997/Desktop/ChatGpt/StudyMaterial/Medical_Coding_Interview_Notes.md";

const DOMAIN_ID = "dom_medical_coding";
const SECTION_ID = "sec_interview";
const CATEGORY_ID = "cat_medcoding";
// Distinct from the domain slug ("medical-coding") to avoid confusion, since
// categories (/category/<slug>) and domains (/interview/<slug>) share no route
// but reading the data is clearer with distinct slugs.
const CATEGORY_SLUG = "medical-coding-prep";

// Stable id prefixes so we can find & replace prior imports.
const TOPIC_PREFIX = "top_mc_";
const Q_PREFIX = "q_mc_";

// --- helpers ----------------------------------------------------------------

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const shortHash = (s) => crypto.createHash("md5").update(s).digest("hex").slice(0, 8);

async function readJson(file) {
  try {
    const raw = await fs.readFile(path.join(DATA_DIR, file), "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

async function writeJson(file, items) {
  await fs.writeFile(
    path.join(DATA_DIR, file),
    JSON.stringify(items, null, 2) + "\n",
    "utf8"
  );
}

// Strip bold "**N. ...**" markers used for the question label; keep inner text.
const cleanQuestion = (q) => q.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
const cleanInline = (s) => s.replace(/\s+/g, " ").trim();

// --- section definitions (which doc headings become topics) -----------------
// Each entry: the H2 heading text (without the leading "## "), the topic name,
// and an order. Q&A found under the heading become questions; the prose before
// the first "### Q&A" (or before the first numbered item) becomes an Overview.
const SECTIONS = [
  { heading: "1. Introduction to Medical Coding", name: "Introduction to Medical Coding", order: 1 },
  { heading: "2. Human Anatomy and Physiology", name: "Human Anatomy & Physiology", order: 2 },
  { heading: "3. Medical Terminology", name: "Medical Terminology", order: 3 },
  { heading: "4. ICD-10-CM", name: "ICD-10-CM", order: 4 },
  { heading: "4A. ICD-10-CM Official Guidelines (Frequently Asked)", name: "ICD-10-CM Official Guidelines", order: 5 },
  { heading: "5. CPT Coding", name: "CPT Coding", order: 6 },
  { heading: "6. HCPCS Coding", name: "HCPCS Coding", order: 7 },
  { heading: "7. Practical Coding Scenarios", name: "Practical Coding Scenarios", order: 8 },
  { heading: "8. Medical Coding Quality and Compliance", name: "Quality & Compliance", order: 9 },
  { heading: "9. Medical Records and Healthcare Abbreviations", name: "Medical Records & Abbreviations", order: 10 },
  { heading: "10. HR Interview Questions for Freshers", name: "HR Interview Questions", order: 11 },
  { heading: "11. Important Differences (Comparison Tables)", name: "Key Differences (Tables)", order: 12 },
  { heading: "13. Quick Revision Notes", name: "Quick Revision Notes", order: 13 },
];

// Split the document into { heading -> body } for H2 (## ) headings.
function splitByH2(md) {
  const lines = md.split(/\r?\n/);
  const blocks = {};
  let current = null;
  let buf = [];
  const flush = () => {
    if (current !== null) blocks[current] = buf.join("\n").trim();
  };
  for (const line of lines) {
    const m = line.match(/^##\s+(.*)$/);
    if (m) {
      flush();
      current = m[1].trim();
      buf = [];
    } else if (current !== null) {
      buf.push(line);
    }
  }
  flush();
  return blocks;
}

// Extract numbered Q&A items from a section body.
// Supports both:
//   "**12. Question?** Answer on same line"
//   "**12. Question?**\n Answer on following lines (until next **N.** or blank-sep)"
// Also supports the HR style with italic answers, and the "N. **Question**" HR
// variant. Returns [{ number, question, answer }].
function extractQA(body) {
  const items = [];
  // Match a bold-leading item like **12. ....**  OR  **G1. ...?**
  // Capture the label text and everything until the next such item.
  const re = /\*\*\s*([A-Za-z]?\d+)\.\s*([^*]+?)\*\*\s*([\s\S]*?)(?=\n\*\*\s*[A-Za-z]?\d+\.|\n##|\n---|\Z)/g;
  let m;
  while ((m = re.exec(body)) !== null) {
    const number = m[1].trim();
    const question = cleanQuestion(m[2]);
    let answer = (m[3] || "").trim();
    // Drop surrounding italics/quotes that the HR section uses.
    answer = answer
      .replace(/^_?["“]/, "")
      .replace(/["”]_?$/, "")
      .replace(/^_+|_+$/g, "")
      .trim();
    if (question) items.push({ number, question: question.replace(/\?+$/, "?"), answer });
  }
  return items;
}

// Extract "**Scenario N — Title.**" blocks (used by the Practical Scenarios
// section). The question is the scenario title; the answer is the Situation/
// Reasoning/Next-step detail that follows.
function extractScenarios(body) {
  const items = [];
  const re = /\*\*\s*Scenario\s+(\d+)\s*[—-]\s*([^*]+?)\*\*\s*([\s\S]*?)(?=\n\*\*\s*Scenario\s+\d+|\n##|\n---|\Z)/g;
  let m;
  while ((m = re.exec(body)) !== null) {
    const number = m[1].trim();
    const title = cleanInline(m[2]).replace(/\.$/, "");
    const answer = (m[3] || "").trim();
    if (title) items.push({ number: `S${number}`, question: title, answer });
  }
  return items;
}

// Build the "Overview" lesson body: everything before the first "### Q&A"
// (or before the first numbered item), trimmed. Returns "" if nothing useful.
function extractOverview(body) {
  let intro = body;
  const qaIdx = body.search(/^###\s+Q&A/m);
  if (qaIdx !== -1) intro = body.slice(0, qaIdx);
  // If no explicit Q&A header, cut at the first numbered bold item.
  const firstItem = intro.search(/\n\*\*\s*[A-Za-z]?\d+\./);
  if (qaIdx === -1 && firstItem !== -1) intro = intro.slice(0, firstItem);
  return intro.trim();
}

async function main() {
  const srcPath = process.argv[2] || DEFAULT_SRC;
  const md = await fs.readFile(srcPath, "utf8");
  const blocks = splitByH2(md);

  const now = new Date().toISOString();

  const newTopics = [];
  const newQuestions = [];

  for (const sec of SECTIONS) {
    const body = blocks[sec.heading];
    if (body === undefined) {
      console.warn(`! Section heading not found, skipping: "${sec.heading}"`);
      continue;
    }

    const topicSlug = `mc-${slugify(sec.name)}`;
    const topicId = `${TOPIC_PREFIX}${shortHash(sec.heading)}`;
    newTopics.push({
      id: topicId,
      categoryId: CATEGORY_ID,
      name: sec.name,
      slug: topicSlug,
      createdAt: now,
    });

    let qOrder = 0;

    // Overview lesson (concept notes) as the first question in the topic.
    // For the scenarios section, cut the overview at the first scenario so it
    // doesn't duplicate the per-scenario questions.
    let overview = extractOverview(body);
    if (sec.heading.startsWith("7.")) {
      const cut = overview.search(/\*\*\s*Scenario\s+\d+/);
      if (cut !== -1) overview = overview.slice(0, cut).trim();
    }
    if (overview) {
      qOrder += 1;
      const title = `${sec.name} — Overview`;
      newQuestions.push({
        id: `${Q_PREFIX}${shortHash(topicId + ":overview")}`,
        topicId,
        title: `${String(qOrder).padStart(2, "0")}. ${title}`,
        slug: `${topicSlug}-overview`,
        bodyMd: "",
        answerMd: overview,
        difficulty: "Easy",
        tags: ["medical-coding", "notes"],
        isPremium: false,
        status: "Published",
        views: 0,
        createdAt: now,
        updatedAt: now,
      });
    }

    // Q&A items. Practical Scenarios use a "Scenario N —" format instead.
    const qa = sec.heading.startsWith("7.")
      ? extractScenarios(body)
      : extractQA(body);
    for (const item of qa) {
      qOrder += 1;
      const q = cleanInline(item.question);
      const a = item.answer || "";
      const slug = `${topicSlug}-${item.number.toLowerCase()}-${slugify(q).slice(0, 50)}`;
      newQuestions.push({
        id: `${Q_PREFIX}${shortHash(topicId + ":" + item.number)}`,
        topicId,
        title: `${String(qOrder).padStart(2, "0")}. ${q}`,
        slug,
        bodyMd: "",
        answerMd: a || "_(See the topic overview for context.)_",
        difficulty: "Easy",
        tags: ["medical-coding"],
        isPremium: false,
        status: "Published",
        views: 0,
        createdAt: now,
        updatedAt: now,
      });
    }

    console.log(`  ${sec.name}: 1 overview + ${qa.length} Q&A`);
  }

  // --- merge into data files (idempotent on our prefixes) -------------------
  const categories = await readJson("categories.json");
  const topics = await readJson("topics.json");
  const questions = await readJson("questions.json");

  // Category
  if (!categories.some((c) => c.id === CATEGORY_ID)) {
    categories.push({
      id: CATEGORY_ID,
      name: "Medical Coding",
      slug: CATEGORY_SLUG,
      description:
        "Medical coding interview preparation for freshers — ICD-10-CM, CPT, HCPCS, anatomy, terminology, scenarios, compliance, and HR questions.",
      sectionId: SECTION_ID,
      domainId: DOMAIN_ID,
      createdAt: now,
    });
  }

  // Remove any prior Medical Coding import, then add fresh.
  const topicsKept = topics.filter((t) => !String(t.id).startsWith(TOPIC_PREFIX));
  const questionsKept = questions.filter((q) => !String(q.id).startsWith(Q_PREFIX));

  const mergedTopics = [...topicsKept, ...newTopics];
  const mergedQuestions = [...questionsKept, ...newQuestions];

  await writeJson("categories.json", categories);
  await writeJson("topics.json", mergedTopics);
  await writeJson("questions.json", mergedQuestions);

  console.log(
    `\nDone: ${newTopics.length} topics, ${newQuestions.length} questions imported into Medical Coding.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
