// Email sending via Resend, with a dev fallback.
//
// On the corporate network Resend is blocked, and there's no key in dev — so if
// sending fails or there's no key, we return { sent:false, devCode } so the UI
// can still complete the flow locally (the code is shown/logged for testing).
// In production (Vercel) with RESEND_API_KEY set, real emails send.

import { Resend } from "resend";

const FROM = "HikeReady <onboarding@resend.dev>";

export async function sendOtpEmail(email, code, purpose = "login") {
  const apiKey = process.env.RESEND_API_KEY;
  const action = purpose === "register" ? "verify your email" : "sign in";

  if (!apiKey) {
    console.log(`[email] (dev, no RESEND_API_KEY) OTP for ${email}: ${code}`);
    return { sent: false, devCode: code };
  }

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from: FROM,
      to: [email],
      subject: `Your HikeReady code: ${code}`,
      html: `
        <div style="font-family:system-ui,Arial,sans-serif;max-width:440px;margin:auto">
          <h2 style="color:#059669;margin:0 0 8px">HikeReady</h2>
          <p style="font-size:14px;color:#3f3f46">Use this code to ${action}:</p>
          <p style="font-size:32px;font-weight:800;letter-spacing:8px;background:#f4f4f5;padding:16px;border-radius:12px;text-align:center;color:#18181b">${code}</p>
          <p style="font-size:12px;color:#a1a1aa">This code expires in 10 minutes. If you didn't request it, ignore this email.</p>
        </div>
      `,
      text: `Your HikeReady code to ${action}: ${code} (expires in 10 minutes)`,
    });
    if (error) {
      console.error("[email] Resend error:", error.message || error);
      // Fall back so dev/local (blocked network) can still proceed.
      return { sent: false, devCode: code };
    }
    return { sent: true };
  } catch (err) {
    console.error("[email] send failed:", err?.message || err);
    return { sent: false, devCode: code };
  }
}
