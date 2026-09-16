// -----------------------------------------------------------------------------
// Import "SQL Practice Queries — Solved" (CDAC ACTS Salespeople/Customers/Orders)
// into the existing DBMS category of HikeReady.
//
// The markdown is organised as:
//   # GROUP N — Title            <- becomes a TOPIC (ordered simple -> complex)
//   ### Q#. <question title>     <- becomes a QUESTION
//   ...sql + explanation...      <- becomes answerMd (kept verbatim)
//
// We prepend the shared table schema (parsed from the top of the file) to each
// question's answer so every solved query is self-contained.
//
// Difficulty is derived from the group (early groups Easy, mid Medium, late Hard).
//
// Idempotent: skips any question whose slug already exists. Slug prefix "sql-".
//
// Usage:  node scripts/import-dbms-sql-practice.mjs ["C:\\path\\to\\file.md"]
// -----------------------------------------------------------------------------

import { promises as fs } from "fs";
import { jsonDb as db } from "../lib/jsonDb.js";

const MD_PATH =
  process.argv[2] ||
  "C:\\Users\\2006997\\Desktop\\ChatGpt\\StudyMaterial\\SQL_Practice_Queries_Solved.md";

const CATEGORY_SLUG = "dbms";

// Difficulty per group number (1-based). Early = Easy, middle = Medium, late = Hard.
const GROUP_DIFFICULTY = {
  1: "Easy", // SELECT / WHERE / ORDER BY
  2: "Easy", // LIKE / BETWEEN on text
  3: "Easy", // basic aggregates
  4: "Medium", // GROUP BY / HAVING
  5: "Medium", // JOINs
  6: "Medium", // self-joins
  7: "Medium", // subqueries
  8: "Hard", // ANY / ALL / EXISTS
  9: "Hard", // correlated subqueries
  10: "Hard", // query analysis / output reasoning
  11: "Hard", // analytical / business questions
};

const slugify = (s) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[`*_>#|"'().,/]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

function tagsForGroup(title) {
  const base = ["sql", "dbms", "queries"];
  const t = title.toLowerCase();
  if (t.includes("join") && t.includes("self")) return [...base, "self-join"];
  if (t.includes("join")) return [...base, "joins"];
  if (t.includes("aggregate")) return [...base, "aggregates"];
  if (t.includes("group by")) return [...base, "group-by", "having"];
  if (t.includes("subquer")) return [...base, "subquery"];
  if (t.includes("any") || t.includes("all") || t.includes("exists"))
    return [...base, "any-all-exists"];
  if (t.includes("correlated")) return [...base, "correlated-subquery"];
  if (t.includes("pattern")) return [...base, "like", "pattern-matching"];
  if (t.includes("analysis") || t.includes("output"))
    return [...base, "analysis"];
  if (t.includes("business") || t.includes("analytical"))
    return [...base, "analytical"];
  return [...base, "select"];
}

async function main() {
  const md = await fs.readFile(MD_PATH, "utf8");
  const lines = md.split(/\r?\n/);

  // --- 1) Grab the shared schema block (everything before the first "# GROUP")
  //        starting at "## The Tables (Schema)"), so each answer is self-contained.
  const schemaStart = lines.findIndex((l) => /^##\s+The Tables/.test(l));
  const firstGroupIdx = lines.findIndex((l) => /^#\s+GROUP\s+\d+/.test(l));
  let schemaMd = "";
  if (schemaStart !== -1 && firstGroupIdx !== -1) {
    schemaMd = lines
      .slice(schemaStart, firstGroupIdx)
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/^-{3,}\s*$/gm, "")
      .trim();
  }

  // --- 2) Walk the file, tracking current GROUP (topic) and Q blocks.
  const parsed = []; // { groupNum, groupTitle, qLabel, title, bodyLines[] }
  let curGroupNum = null;
  let curGroupTitle = null;
  let cur = null;

  const flush = () => {
    if (cur) {
      parsed.push({
        groupNum: cur.groupNum,
        groupTitle: cur.groupTitle,
        qLabel: cur.qLabel,
        title: cur.title,
        answerMd: cur.bodyLines.join("\n").trim(),
      });
      cur = null;
    }
  };

  for (const line of lines) {
    const groupMatch = line.match(/^#\s+GROUP\s+(\d+)\s*[—-]\s*(.+)$/);
    if (groupMatch) {
      flush();
      curGroupNum = parseInt(groupMatch[1], 10);
      curGroupTitle = groupMatch[2].trim();
      continue;
    }

    // Question heading: "### Q1. Title..." or "### Q5 / Q82. Title..."
    const qMatch = line.match(/^###\s+(Q[0-9]+(?:\s*\/\s*Q[0-9]+)*)\.?\s*(.*)$/);
    if (qMatch && curGroupNum !== null) {
      flush();
      cur = {
        groupNum: curGroupNum,
        groupTitle: curGroupTitle,
        qLabel: qMatch[1].replace(/\s+/g, ""),
        title: qMatch[2].trim(),
        bodyLines: [],
      };
      continue;
    }

    // Stop collecting once we hit trailing sections after the last group.
    if (/^##\s+Cheat-Sheet/.test(line) || /^##\s+Portability/.test(line)) {
      flush();
      curGroupNum = null; // ignore the rest
      continue;
    }

    if (cur) cur.bodyLines.push(line);
  }
  flush();

  console.log(`Parsed ${parsed.length} solved queries across groups.`);

  // --- 3) Ensure the DBMS category exists.
  const category = await db.categories.findUnique({ slug: CATEGORY_SLUG });
  if (!category) throw new Error(`DBMS category (slug="${CATEGORY_SLUG}") not found.`);
  console.log(`Category: ${category.name} (${category.id})`);

  // --- 4) Topic per group. Named "SQL: <group title>" so they read as a
  //        beginner -> advanced progression within DBMS.
  const topicCache = new Map();
  async function getTopic(groupNum, groupTitle) {
    const key = groupNum;
    if (topicCache.has(key)) return topicCache.get(key);
    const name = `SQL ${groupNum}. ${groupTitle}`;
    const slug = `dbms-sql-g${groupNum}-${slugify(groupTitle)}`;
    let topic = await db.topics.findUnique({ slug });
    if (!topic) {
      topic = await db.topics.create({
        categoryId: category.id,
        name,
        slug,
      });
      console.log(`  + topic: ${name} (${slug})`);
    }
    topicCache.set(key, topic);
    return topic;
  }

  let created = 0;
  let skipped = 0;

  for (const q of parsed) {
    const titleText = q.title || q.qLabel;
    // Slug uses the primary Q label to stay unique & stable.
    const primaryLabel = q.qLabel.split("/")[0].toLowerCase(); // e.g. "q5"
    const slug = `sql-${primaryLabel}-${slugify(titleText)}`.slice(0, 90);
    const existing = await db.questions.findUnique({ slug });
    if (existing) {
      skipped++;
      continue;
    }

    const topic = await getTopic(q.groupNum, q.groupTitle);

    const bodyMd =
      `**${q.qLabel}.** ${titleText}` +
      (schemaMd ? `\n\n<details>\n<summary>Reference tables (Salespeople / Customers / Orders)</summary>\n\n${schemaMd}\n\n</details>` : "");

    const answerMd = q.answerMd || "_See the query above._";

    await db.questions.create({
      topicId: topic.id,
      title: titleText,
      slug,
      bodyMd,
      answerMd,
      difficulty: GROUP_DIFFICULTY[q.groupNum] || "Medium",
      tags: tagsForGroup(q.groupTitle || ""),
      isPremium: false,
      status: "Published",
    });
    created++;
  }

  console.log(
    `\nImport complete: ${created} created, ${skipped} skipped, ${topicCache.size} topics.`
  );
}

main().catch((err) => {
  console.error("Import failed:", err);
  process.exit(1);
});
