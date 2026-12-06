// POST /api/admin/query — admin-only READ query runner over the data layer.
//
// Accepts either:
//   { "q": "users where role=Admin limit 20" }    (simple syntax)
//   { "collection": "users", "where": { "role": "Admin" }, "limit": 20 }
//
// It only READS (findMany). No create/update/delete from the console, so the
// admin can safely poke around. Returns { rows, columns, collections }.
import { db, models } from "@/lib/db";
import { getAdminUser } from "@/lib/auth";

const COLLECTIONS = Object.keys(models);
const MAX_LIMIT = 500;
const DEFAULT_LIMIT = 100;

// Strip sensitive fields from any row before returning.
function sanitize(row) {
  if (!row || typeof row !== "object") return row;
  const { passwordHash, codeHash, ...rest } = row;
  void passwordHash;
  void codeHash;
  return rest;
}

// Coerce a string filter value to a sensible type (bool / number / string).
function coerce(v) {
  if (v === "true") return true;
  if (v === "false") return false;
  if (v !== "" && !Number.isNaN(Number(v))) return Number(v);
  return v;
}

// Parse the simple one-line syntax:
//   <collection> [where k=v[, k2=v2 ...]] [limit N]
function parseSimple(q) {
  const text = q.trim();
  // collection = first word
  const m = text.match(/^(\w+)(.*)$/);
  if (!m) return null;
  const collection = m[1];
  let rest = m[2].trim();

  let limit = DEFAULT_LIMIT;
  const limitMatch = rest.match(/\blimit\s+(\d+)\b/i);
  if (limitMatch) {
    limit = parseInt(limitMatch[1], 10);
    rest = rest.replace(limitMatch[0], "").trim();
  }

  const where = {};
  const whereMatch = rest.match(/\bwhere\s+(.+)$/i);
  if (whereMatch) {
    const clauses = whereMatch[1].split(",");
    for (const c of clauses) {
      const eq = c.split("=");
      if (eq.length === 2) {
        const key = eq[0].trim();
        const val = coerce(eq[1].trim().replace(/^["']|["']$/g, ""));
        if (key) where[key] = val;
      }
    }
  }

  return { collection, where: Object.keys(where).length ? where : undefined, limit };
}

export async function POST(request) {
  const admin = await getAdminUser();
  if (!admin) return Response.json({ error: "Forbidden" }, { status: 403 });

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  // Resolve the query from either form.
  let collection, where, limit;
  if (typeof body?.q === "string" && body.q.trim()) {
    const parsed = parseSimple(body.q);
    if (!parsed) return Response.json({ error: "Couldn't parse the query." }, { status: 400 });
    ({ collection, where, limit } = parsed);
  } else {
    collection = body?.collection;
    where = body?.where && typeof body.where === "object" ? body.where : undefined;
    limit = Number.isInteger(body?.limit) ? body.limit : DEFAULT_LIMIT;
  }

  if (!collection || !COLLECTIONS.includes(collection)) {
    return Response.json(
      { error: `Unknown table "${collection ?? ""}". Pick one of: ${COLLECTIONS.join(", ")}` },
      { status: 400 }
    );
  }

  limit = Math.min(Math.max(1, limit || DEFAULT_LIMIT), MAX_LIMIT);

  try {
    const all = await db[collection].findMany(where ? { where } : {});
    const rows = all.slice(0, limit).map(sanitize);

    // Columns = union of keys across the returned rows (stable order: first seen).
    const columns = [];
    const seen = new Set();
    for (const r of rows) {
      for (const k of Object.keys(r)) {
        if (!seen.has(k)) {
          seen.add(k);
          columns.push(k);
        }
      }
    }

    return Response.json({
      ok: true,
      collection,
      total: all.length,
      count: rows.length,
      columns,
      rows,
      collections: COLLECTIONS,
    });
  } catch (err) {
    return Response.json(
      { error: err?.message || "Query failed." },
      { status: 400 }
    );
  }
}

// GET -> just the list of tables/collections (for the sidebar on first load).
export async function GET() {
  const admin = await getAdminUser();
  if (!admin) return Response.json({ error: "Forbidden" }, { status: 403 });
  return Response.json({ collections: COLLECTIONS });
}
