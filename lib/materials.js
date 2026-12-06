// -----------------------------------------------------------------------------
// LMS materials layer (server-only).
//
// Reads course materials straight from the filesystem under /content/materials.
// Drop a PDF/PPT/PPTX into content/materials/<course-slug>/ and it shows up as a
// lesson automatically — no JSON editing required per file.
//
//   content/materials/
//     courses.json        <- optional per-course metadata (title/description/image/order)
//     dotnet/             <- folder name == course slug
//       01-intro.pdf
//       02-csharp-basics.pptx
//
// Public API:
//   getCourses()                 -> [{ slug, title, description, image, order, fileCount }]
//   getCourse(slug)              -> { ...course, materials: [...] } | null
//   resolveMaterialPath(parts)   -> absolute, traversal-safe path | null
//   contentTypeFor(fileName)     -> MIME string
//   isViewableFile(fileName)     -> boolean
// -----------------------------------------------------------------------------

import { promises as fs } from "fs";
import path from "path";

const MATERIALS_DIR = path.join(process.cwd(), "content", "materials");

// Supported material types and how we render them.
//   "pdf" -> inline iframe; "ppt" -> Office Online embed (needs public URL)
const EXT_KIND = {
  ".pdf": "pdf",
  ".ppt": "ppt",
  ".pptx": "ppt",
};

const EXT_CONTENT_TYPE = {
  ".pdf": "application/pdf",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx":
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

// --- Low-level, safe IO -----------------------------------------------------

// A course slug (folder name) is controlled by us, so keep it strict.
function isSafeSlug(seg) {
  return typeof seg === "string" && /^[A-Za-z0-9._-]+$/.test(seg) && seg !== ".." && seg !== ".";
}

// A file name may contain spaces, commas, parentheses, etc. (real decks are
// named like "Adobe Scan Nov 27, 2025.pdf"). We only need to block anything
// that could escape the folder: path separators and "..".
function isSafeFileName(name) {
  return (
    typeof name === "string" &&
    name.length > 0 &&
    !name.includes("/") &&
    !name.includes("\\") &&
    !name.includes("\0") &&
    name !== ".." &&
    name !== "." &&
    !name.includes("..")
  );
}

// A module (sub-folder inside a course) uses the same strict rule as a slug.
function isSafeModule(name) {
  return isSafeSlug(name);
}

async function readDirSafe(dir) {
  try {
    return await fs.readdir(dir, { withFileTypes: true });
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

async function readCoursesManifest() {
  const file = path.join(MATERIALS_DIR, "courses.json");
  try {
    const raw = await fs.readFile(file, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    // Missing/invalid manifest is fine — folders still work with defaults.
    return [];
  }
}

// --- Title / order derivation from a file name ------------------------------

// "02-csharp-basics.pptx" -> { order: 2, title: "Csharp Basics" }
// "intro.pdf"             -> { order: BIG, title: "Intro" }
function deriveLessonMeta(fileName) {
  const ext = path.extname(fileName);
  const base = fileName.slice(0, fileName.length - ext.length);

  // Leading number like "02-", "2.", "2 " sets the display order.
  const match = base.match(/^\s*(\d+)\s*[-._)]?\s*(.*)$/);
  let order = Number.MAX_SAFE_INTEGER;
  let rest = base;
  if (match && match[1]) {
    order = parseInt(match[1], 10);
    rest = match[2] || base;
  }

  const title = rest
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return { order, title: title || base };
}

// Pretty-print a course slug when there's no manifest entry: "react-node" -> "React Node".
function titleFromSlug(slug) {
  return slug
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function kindFor(fileName) {
  return EXT_KIND[path.extname(fileName).toLowerCase()] ?? null;
}

export function contentTypeFor(fileName) {
  return (
    EXT_CONTENT_TYPE[path.extname(fileName).toLowerCase()] ??
    "application/octet-stream"
  );
}

export function isViewableFile(fileName) {
  return kindFor(fileName) !== null;
}

// --- Public queries ---------------------------------------------------------

// Build a material entry from a file name. `segments` are the URL path parts
// before the file (e.g. [courseSlug] or [courseSlug, moduleName]).
function makeMaterial(fileName, segments) {
  const { order, title } = deriveLessonMeta(fileName);
  const encodedPath = [...segments, fileName].map(encodeURIComponent).join("/");
  return {
    file: fileName,
    title,
    order,
    kind: kindFor(fileName),
    ext: path.extname(fileName).replace(".", "").toUpperCase(),
    // URL served by our API route (encoded, traversal-safe).
    href: `/api/materials/${encodedPath}`,
  };
}

function sortMaterials(a, b) {
  return (a.order - b.order) || a.title.localeCompare(b.title);
}

// Read the viewable files directly inside a directory, as material entries.
async function readMaterialsIn(dir, segments) {
  const entries = await readDirSafe(dir);
  return entries
    .filter((e) => e.isFile() && isSafeFileName(e.name) && isViewableFile(e.name))
    .map((e) => makeMaterial(e.name, segments))
    .sort(sortMaterials);
}

// List a course's content. A course folder may hold files directly (flat, like
// "dotnet") and/or sub-folders that act as modules (like "GenAI/PromptEng").
// Returns { materials, modules } where:
//   materials : loose files sitting at the course root
//   modules   : [{ name, title, order, materials }] for each sub-folder
async function listCourseContent(slug) {
  if (!isSafeSlug(slug)) return { materials: [], modules: [] };
  const dir = path.join(MATERIALS_DIR, slug);
  const entries = await readDirSafe(dir);

  // Loose files at the course root.
  const materials = entries
    .filter((e) => e.isFile() && isSafeFileName(e.name) && isViewableFile(e.name))
    .map((e) => makeMaterial(e.name, [slug]))
    .sort(sortMaterials);

  // One level of sub-folders -> modules.
  const moduleDirs = entries.filter((e) => e.isDirectory() && isSafeModule(e.name));
  const modules = (
    await Promise.all(
      moduleDirs.map(async (e) => {
        const mats = await readMaterialsIn(path.join(dir, e.name), [slug, e.name]);
        if (mats.length === 0) return null;
        const { order, title } = deriveLessonMeta(e.name);
        return { name: e.name, title, order, materials: mats };
      })
    )
  )
    .filter(Boolean)
    .sort((a, b) => (a.order - b.order) || a.title.localeCompare(b.title));

  return { materials, modules };
}

// Flat list of every material in a course (loose files + all module files).
// Used for counts.
async function listAllMaterials(slug) {
  const { materials, modules } = await listCourseContent(slug);
  return [...materials, ...modules.flatMap((m) => m.materials)];
}

// Every course: manifest entries + any folders not listed in the manifest.
export async function getCourses() {
  const manifest = await readCoursesManifest();
  const bySlug = new Map(manifest.map((c) => [c.slug, c]));

  // Discover folders on disk so a brand-new folder shows up without a manifest edit.
  const entries = await readDirSafe(MATERIALS_DIR);
  const folderSlugs = entries
    .filter((e) => e.isDirectory() && isSafeSlug(e.name))
    .map((e) => e.name);

  // Union of manifest slugs and folder slugs.
  const allSlugs = Array.from(new Set([...bySlug.keys(), ...folderSlugs])).filter(
    isSafeSlug
  );

  const courses = await Promise.all(
    allSlugs.map(async (slug) => {
      const meta = bySlug.get(slug) ?? {};
      const allMaterials = await listAllMaterials(slug);
      return {
        slug,
        title: meta.title || titleFromSlug(slug),
        description: meta.description || "",
        image: meta.image || null,
        order: Number.isFinite(meta.order) ? meta.order : Number.MAX_SAFE_INTEGER,
        fileCount: allMaterials.length,
      };
    })
  );

  return courses.sort(
    (a, b) => (a.order - b.order) || a.title.localeCompare(b.title)
  );
}

// A single course with its materials, or null if the folder doesn't exist and
// it isn't declared in the manifest.
export async function getCourse(slug) {
  if (!isSafeSlug(slug)) return null;

  const manifest = await readCoursesManifest();
  const meta = manifest.find((c) => c.slug === slug) ?? null;

  const dir = path.join(MATERIALS_DIR, slug);
  let folderExists = false;
  try {
    const stat = await fs.stat(dir);
    folderExists = stat.isDirectory();
  } catch {
    folderExists = false;
  }

  if (!folderExists && !meta) return null;

  const { materials, modules } = await listCourseContent(slug);
  return {
    slug,
    title: meta?.title || titleFromSlug(slug),
    description: meta?.description || "",
    image: meta?.image || null,
    materials, // loose files at course root
    modules, // [{ name, title, materials }]
    // Flat list of everything, for simple counts / "all lessons" cases.
    allMaterials: [...materials, ...modules.flatMap((m) => m.materials)],
  };
}

// A single module (sub-folder) within a course, with its materials. Returns
// null if the course or module doesn't exist / has no viewable files.
export async function getModule(courseSlug, moduleName) {
  if (!isSafeSlug(courseSlug) || !isSafeModule(moduleName)) return null;

  const course = await getCourse(courseSlug);
  if (!course) return null;

  const found = course.modules.find((m) => m.name === moduleName);
  if (!found) return null;

  return {
    course: {
      slug: course.slug,
      title: course.title,
      image: course.image,
    },
    name: found.name,
    title: found.title,
    materials: found.materials,
  };
}

// Resolve a requested [slug, fileName] to a safe absolute path inside
// MATERIALS_DIR. Returns null on any traversal attempt or unsupported type.
export function resolveMaterialPath(parts) {
  // Accept /<slug>/<file> or /<slug>/<module>/<file>.
  if (!Array.isArray(parts) || (parts.length !== 2 && parts.length !== 3)) {
    return null;
  }

  const decoded = parts.map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      return p;
    }
  });

  const fileName = decoded[decoded.length - 1];
  const dirSegments = decoded.slice(0, -1); // [slug] or [slug, module]

  // First segment is a course slug; any middle segment is a module (same rule).
  if (!dirSegments.every(isSafeSlug)) return null;
  if (!isSafeFileName(fileName)) return null;
  if (!isViewableFile(fileName)) return null;

  const resolved = path.resolve(MATERIALS_DIR, ...dirSegments, fileName);
  // Must stay strictly inside the materials directory.
  const root = path.resolve(MATERIALS_DIR) + path.sep;
  if (!resolved.startsWith(root)) return null;

  return resolved;
}
