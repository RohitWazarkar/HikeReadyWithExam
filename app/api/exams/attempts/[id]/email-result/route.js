// POST /api/exams/attempts/[id]/email-result
// Emails a clean HTML exam summary to the student ("self") or any provided
// address ("other"). The summary is built from the AUTHORITATIVE server result
// (getStudentResult) — never from client-supplied numbers.
//
// Body: { target: "self" | "other", email?: string }
import { Resend } from "resend";
import { getCurrentUser } from "@/lib/auth";
import { getStudentResult } from "@/lib/exam/db";

const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s || "");

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

// Build a lightweight, email-client-safe HTML summary (all inline styles,
// table-free layout kept simple; works in Gmail/Outlook/Apple Mail).
function buildHtml({ result, recipientName }) {
  const passed = result.passed;
  const accent = passed ? "#059669" : "#d97706"; // emerald / amber
  const accentSoft = passed ? "#ecfdf5" : "#fffbeb";
  const statusLabel = passed === null ? "Submitted" : passed ? "Passed" : "Not passed";
  const submitted = result.submittedAt
    ? new Date(result.submittedAt).toLocaleString()
    : "";

  const stat = (label, value, color) => `
    <td align="center" style="padding:10px 6px;">
      <div style="font-size:22px;font-weight:700;color:${color};line-height:1;">${value}</div>
      <div style="font-size:11px;color:#71717a;margin-top:4px;text-transform:uppercase;letter-spacing:.04em;">${label}</div>
    </td>`;

  return `
  <div style="margin:0;padding:24px 12px;background:#f4f4f5;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e4e4e7;border-radius:16px;overflow:hidden;">
      <!-- Header -->
      <div style="background:${accent};padding:22px 24px;">
        <div style="color:#ffffff;font-size:13px;font-weight:600;opacity:.9;letter-spacing:.03em;">HIKEREADY · EXAM RESULT</div>
        <div style="color:#ffffff;font-size:20px;font-weight:700;margin-top:4px;">${esc(result.title)}</div>
      </div>

      <!-- Score -->
      <div style="padding:24px;text-align:center;">
        ${recipientName ? `<p style="margin:0 0 14px;color:#52525b;font-size:14px;">Hi ${esc(recipientName)}, here's your exam summary:</p>` : ""}
        <div style="display:inline-block;padding:4px 14px;border-radius:999px;background:${accentSoft};color:${accent};font-size:13px;font-weight:700;">${statusLabel}</div>
        <div style="font-size:40px;font-weight:800;color:#18181b;margin:14px 0 2px;line-height:1;">
          ${result.score}<span style="font-size:22px;color:#a1a1aa;">/${result.totalMarks}</span>
        </div>
        <div style="font-size:16px;font-weight:600;color:#3f3f46;">${result.percentage}%</div>
        ${
          passed !== null
            ? `<div style="font-size:12px;color:#71717a;margin-top:6px;">Passing marks: ${result.passingMarks}</div>`
            : ""
        }
      </div>

      <!-- Stats row -->
      <div style="padding:0 16px 8px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#fafafa;border:1px solid #f0f0f0;border-radius:12px;">
          <tr>
            ${stat("Correct", result.correctCount ?? 0, "#059669")}
            ${stat("Incorrect", result.incorrectCount ?? 0, "#dc2626")}
            ${stat("Unanswered", result.unansweredCount ?? 0, "#71717a")}
          </tr>
        </table>
      </div>

      <!-- Footer -->
      <div style="padding:16px 24px 22px;border-top:1px solid #f0f0f0;">
        ${submitted ? `<p style="margin:0;color:#a1a1aa;font-size:12px;">Submitted: ${esc(submitted)}</p>` : ""}
        <p style="margin:8px 0 0;color:#a1a1aa;font-size:12px;">Sent from HikeReady. This is an automated exam summary.</p>
      </div>
    </div>
  </div>`;
}

function buildText({ result }) {
  const status = result.passed === null ? "Submitted" : result.passed ? "Passed" : "Not passed";
  return [
    `HikeReady — Exam Result`,
    result.title,
    ``,
    `Status: ${status}`,
    `Score: ${result.score}/${result.totalMarks} (${result.percentage}%)`,
    result.passed !== null ? `Passing marks: ${result.passingMarks}` : ``,
    `Correct: ${result.correctCount ?? 0} | Incorrect: ${result.incorrectCount ?? 0} | Unanswered: ${result.unansweredCount ?? 0}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function POST(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Not logged in" }, { status: 401 });

  const { id } = await params;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  // Authoritative result (ownership-checked inside getStudentResult).
  const data = await getStudentResult(id, user.id);
  if (!data) return Response.json({ error: "Result not found." }, { status: 404 });
  if (!data.released || !data.result || data.result.score == null) {
    return Response.json({ error: "Result isn't available to email yet." }, { status: 400 });
  }

  // Resolve recipient.
  const target = body?.target === "other" ? "other" : "self";
  let to;
  if (target === "self") {
    to = user.email;
    if (!isEmail(to)) return Response.json({ error: "Your account has no valid email." }, { status: 400 });
  } else {
    to = (body?.email || "").toString().trim();
    if (!isEmail(to)) return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "Email isn't configured on the server (RESEND_API_KEY missing)." },
      { status: 503 }
    );
  }

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from: "HikeReady Results <onboarding@resend.dev>",
      to: [to],
      subject: `Your result — ${data.result.title}`,
      html: buildHtml({ result: data.result, recipientName: target === "self" ? user.name : null }),
      text: buildText({ result: data.result }),
    });
    if (error) {
      console.error("[email-result] Resend error:", error.message || error);
      return Response.json({ error: "Couldn't send the email. Try again." }, { status: 502 });
    }
    return Response.json({ ok: true, sentTo: to });
  } catch (err) {
    console.error("[email-result] send failed:", err?.message || err);
    return Response.json({ error: "Couldn't send the email. Try again." }, { status: 502 });
  }
}
