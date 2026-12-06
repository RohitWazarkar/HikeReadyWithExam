// GET /api/admin/exam/template — download the sample .xlsx question template.
import { getAdminUser } from "@/lib/auth";
import { buildTemplateBuffer } from "@/lib/exam/xlsx";

export const runtime = "nodejs";

export async function GET() {
  const admin = await getAdminUser();
  if (!admin) return new Response("Forbidden", { status: 403 });

  const buf = buildTemplateBuffer();
  return new Response(buf, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="exam-questions-template.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
