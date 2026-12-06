// Serves LMS course materials (PDF / PPT / PPTX) from /content/materials.
//
//   GET /api/materials/<course-slug>/<file-name>           -> inline (view)
//   GET /api/materials/<course-slug>/<file-name>?download=1 -> attachment
//
// Files live OUTSIDE /public on purpose, so they're only reachable through this
// route — which validates the path (no traversal) and only exposes supported
// file types. The Office Online viewer (for PPTs) needs a publicly reachable
// URL, which this route provides.

import { promises as fs } from "fs";
import { resolveMaterialPath, contentTypeFor } from "@/lib/materials";

export const runtime = "nodejs";

export async function GET(request, { params }) {
  const { path: parts } = await params; // catch-all -> string[]
  const filePath = resolveMaterialPath(parts);

  if (!filePath) {
    return new Response("Not found", { status: 404 });
  }

  let data;
  try {
    data = await fs.readFile(filePath);
  } catch (err) {
    if (err.code === "ENOENT") return new Response("Not found", { status: 404 });
    throw err;
  }

  const fileName = parts[parts.length - 1];
  const url = new URL(request.url);
  const forceDownload = url.searchParams.get("download") === "1";
  const disposition = forceDownload ? "attachment" : "inline";

  // Encode the filename for the header; keep a simple ASCII fallback too.
  const asciiName = fileName.replace(/[^\x20-\x7E]/g, "_").replace(/"/g, "");

  return new Response(data, {
    status: 200,
    headers: {
      "Content-Type": contentTypeFor(fileName),
      "Content-Length": String(data.length),
      "Content-Disposition": `${disposition}; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(
        fileName
      )}`,
      // Materials are static assets — allow caching.
      "Cache-Control": "public, max-age=3600, must-revalidate",
    },
  });
}
