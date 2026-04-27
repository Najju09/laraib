import { Resend } from "resend";

/**
 * Email sender.
 *
 * Production: set RESEND_API_KEY (and optionally EMAIL_FROM, APP_URL).
 * Preview / local: if RESEND_API_KEY is unset, emails are logged to the
 *   console instead of actually being sent. This is useful so you can
 *   copy verification links during local testing without configuring
 *   any external service.
 */

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const EMAIL_FROM =
  process.env.EMAIL_FROM || "LaRaib <noreply@cashclip.net>";
const APP_URL =
  process.env.APP_URL ||
  (process.env.PORT
    ? `http://localhost:${process.env.PORT}`
    : "http://localhost:5000");

const resendClient = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

function logEmailFallback(subject: string, to: string, body: string) {
  console.log("\n" + "═".repeat(70));
  console.log(`📧 [PREVIEW EMAIL] (RESEND_API_KEY not set, not sending)`);
  console.log(`   To:      ${to}`);
  console.log(`   Subject: ${subject}`);
  console.log("─".repeat(70));
  console.log(body);
  console.log("═".repeat(70) + "\n");
}

export async function sendVerificationEmail(
  to: string,
  token: string,
  firstName: string
) {
  const verifyUrl = `${APP_URL}/api/auth/verify-email?token=${token}`;

  if (!resendClient) {
    logEmailFallback(
      "Verify your email - LaRaib",
      to,
      `Hi ${firstName},\n\nClick to verify your email:\n  ${verifyUrl}\n\n(This link is also visible above so you can paste it in your browser.)`
    );
    return;
  }

  await resendClient.emails.send({
    from: EMAIL_FROM,
    to,
    subject: "Verify your email - LaRaib",
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
        <div style="text-align: center; margin-bottom: 32px;">
          <div style="display: inline-block; width: 48px; height: 48px; background-color: #3b82f6; border-radius: 8px; line-height: 48px; color: white; font-weight: bold; font-size: 20px;">L</div>
          <h1 style="margin: 12px 0 0 0; font-size: 24px; color: #111827;">LaRaib</h1>
        </div>
        <h2 style="font-size: 20px; color: #111827; margin-bottom: 16px;">Welcome, ${firstName}!</h2>
        <p style="font-size: 16px; color: #4b5563; line-height: 1.6; margin-bottom: 24px;">
          Thank you for signing up. Please verify your email address to get started building your portfolio.
        </p>
        <div style="text-align: center; margin-bottom: 24px;">
          <a href="${verifyUrl}" style="display: inline-block; background-color: #3b82f6; color: white; padding: 12px 32px; border-radius: 6px; text-decoration: none; font-weight: 600; font-size: 16px;">Verify Email</a>
        </div>
        <p style="font-size: 14px; color: #6b7280; line-height: 1.6;">
          If the button doesn't work, copy and paste this link into your browser:<br/>
          <a href="${verifyUrl}" style="color: #3b82f6; word-break: break-all;">${verifyUrl}</a>
        </p>
        <p style="font-size: 14px; color: #9ca3af; margin-top: 32px;">This link expires in 24 hours.</p>
      </div>
    `,
  });
}
