export interface SendInvitationEmailParams {
  toEmail: string;
  ngoName: string;
  invitationToken: string;
  inviterName?: string;
}

/**
 * Format and dispatch an official ResourceBridge NGO invitation email.
 */
export async function sendNgoInvitationEmail(
  params: SendInvitationEmailParams,
): Promise<{ success: boolean; inviteUrl: string; emailDelivered: boolean }> {
  const { toEmail, ngoName, invitationToken, inviterName } = params;

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

  const inviteUrl = `${appUrl}/invite/${invitationToken}`;

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Join ${ngoName} on ResourceBridge</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #0f172a; }
    .container { max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px; padding: 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
    .brand { font-size: 18px; font-weight: 700; color: #0f172a; margin-bottom: 24px; display: flex; align-items: center; gap: 8px; }
    .title { font-size: 20px; font-weight: 700; margin-bottom: 12px; color: #0f172a; }
    .body-text { font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 24px; }
    .btn { display: inline-block; background-color: #0066cc; color: #ffffff !important; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-size: 14px; font-weight: 600; text-align: center; }
    .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #f1f5f9; font-size: 12px; color: #94a3b8; line-height: 1.5; }
    .badge { display: inline-block; background: #e0f2fe; color: #0369a1; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; margin-bottom: 16px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="brand">
      <span>ResourceBridge</span>
    </div>
    <span class="badge">NGO Team Invitation</span>
    <h1 class="title">Join ${ngoName} on ResourceBridge</h1>
    <p class="body-text">
      Hello,<br /><br />
      ${inviterName ? `<strong>${inviterName}</strong> has` : "An administrator has"} invited you to join <strong>${ngoName}</strong> as a team member on ResourceBridge.
      <br /><br />
      As an NGO Member, you will be able to manage beneficiaries, record relief distributions, and coordinate humanitarian aid operations.
    </p>
    <div style="text-align: center; margin: 32px 0;">
      <a href="${inviteUrl}" class="btn">Accept Invitation &amp; Join Team</a>
    </div>
    <p class="body-text" style="font-size: 12px; color: #64748b;">
      This invitation link is valid for <strong>7 days</strong>. If you did not expect this invitation, you can safely ignore this email.
    </p>
    <div class="footer">
      ResourceBridge — Centralized NGO Humanitarian Coordination Platform<br />
      If the button above does not work, copy and paste this link into your browser:<br />
      <span style="word-break: break-all; color: #0066cc;">${inviteUrl}</span>
    </div>
  </div>
</body>
</html>
  `.trim();

  let emailDelivered = false;

  if (process.env.RESEND_API_KEY) {
    try {
      const fromEmail =
        process.env.EMAIL_FROM || "ResourceBridge <onboarding@resend.dev>";
      const resendRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          subject: `Join ${ngoName} on ResourceBridge`,
          html: htmlContent,
        }),
      });

      if (resendRes.ok) {
        emailDelivered = true;
        console.log(
          `[Email Service] Successfully sent invitation email to ${toEmail} via Resend.`,
        );
      } else {
        const errorJson = await resendRes.json().catch(() => ({}));
        console.warn(
          `[Email Service] Resend API responded with error:`,
          errorJson,
          `\nInvitation link: ${inviteUrl}`,
        );
      }
    } catch (err) {
      console.warn(
        `[Email Service] Failed to connect to Resend API:`,
        err,
        `\nInvitation link: ${inviteUrl}`,
      );
    }
  } else {
    console.log(
      `[Email Service] Notice: RESEND_API_KEY is not set in environment variables.\n[Email Service] Direct invite link generated for ${toEmail}:\n${inviteUrl}`,
    );
  }

  return {
    success: true,
    emailDelivered,
    inviteUrl,
  };
}
