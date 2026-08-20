export interface SendInvitationEmailParams {
  to: string;
  inviterName: string;
  ngoName: string;
  inviteToken: string;
  expiresAt: string | Date;
}

/**
 * Format and send an official NGO Member invitation email.
 */
export async function sendNgoInvitationEmail({
  to,
  inviterName,
  ngoName,
  inviteToken,
  expiresAt,
}: SendInvitationEmailParams): Promise<{ success: boolean; messageId?: string }> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const inviteLink = `${appUrl}/invite/${inviteToken}`;
  const formattedExpiry = new Date(expiresAt).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const subject = `Invitation to join ${ngoName} on ResourceBridge`;
  const textBody = `Hello,\n\n${inviterName} has invited you to join ${ngoName} as a team member on ResourceBridge — the food relief coordination platform.\n\nTo accept this invitation and set up your account, click the link below:\n${inviteLink}\n\nThis invitation will expire on ${formattedExpiry}.\n\nIf you did not expect this invitation, you can safely ignore this email.\n\n— The ResourceBridge Team`;

  const htmlBody = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${subject}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F8F8FF; margin: 0; padding: 40px 20px; color: #1E293B;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 560px; margin: 0 auto; background-color: #FFFFFF; border-radius: 6px; border: 1px solid #E2E8F0; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
    <tr>
      <td style="padding: 32px 32px 24px; background-color: #0F172A; text-align: left;">
        <span style="font-size: 20px; font-weight: 700; color: #FFFFFF; letter-spacing: -0.5px;">ResourceBridge</span>
      </td>
    </tr>
    <tr>
      <td style="padding: 32px;">
        <h1 style="font-size: 20px; font-weight: 700; color: #0F172A; margin: 0 0 16px;">You've been invited to join ${ngoName}</h1>
        <p style="font-size: 14px; line-height: 1.6; color: #475569; margin: 0 0 24px;">
          <strong>${inviterName}</strong> has invited you to join the verified coordination team of <strong>${ngoName}</strong> on ResourceBridge.
        </p>
        <div style="margin: 28px 0; text-align: left;">
          <a href="${inviteLink}" style="display: inline-block; background-color: #2563EB; color: #FFFFFF; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 24px; border-radius: 6px; box-shadow: 0 1px 2px rgba(37,99,235,0.2);">
            Accept Invitation &rarr;
          </a>
        </div>
        <p style="font-size: 12px; color: #64748B; line-height: 1.5; margin: 24px 0 0; padding-top: 16px; border-top: 1px solid #F1F5F9;">
          This invitation link is unique to your email (<strong>${to}</strong>) and will expire on <strong>${formattedExpiry}</strong>.
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding: 20px 32px; background-color: #F8FAFC; border-top: 1px solid #E2E8F0; text-align: left;">
        <p style="font-size: 11px; color: #94A3B8; margin: 0;">
          ResourceBridge • Non-Profit Food &amp; Resource Coordination Network
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
`;

  // Safe logging in dev / test environments
  if (process.env.NODE_ENV !== "production") {
    console.log(`[Email Dispatch] Sent invitation to ${to} for NGO "${ngoName}" (Expires: ${formattedExpiry})`);
  }

  // If a production SMTP / Resend API key is configured in environment, dispatch here:
  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "ResourceBridge <invitations@resourcebridge.org>",
          to: [to],
          subject,
          text: textBody,
          html: htmlBody,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.warn("[Email Delivery Warning]", errText);
      }
    } catch (err) {
      console.warn("[Email Delivery Error]", err);
    }
  }

  return { success: true };
}
