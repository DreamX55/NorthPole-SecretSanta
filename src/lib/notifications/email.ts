export interface EmailRecipient {
  email: string;
  displayName: string;
}

export interface EmailNotificationSummary {
  configured: boolean;
  sent: number;
  failed: number;
  skipped: number;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function notifyGameStarted(input: {
  groupId: string;
  groupName: string;
  appOrigin: string;
  recipients: EmailRecipient[];
}): Promise<EmailNotificationSummary> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const validRecipients = input.recipients.filter((r) => Boolean(r.email?.trim()));

  if (!apiKey) {
    return {
      configured: false,
      sent: 0,
      failed: 0,
      skipped: validRecipients.length,
    };
  }

  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "NorthPole Santa <onboarding@resend.dev>";

  const cleanOrigin = input.appOrigin.replace(/\/+$/, "");
  const roomUrl = `${cleanOrigin}/groups/${input.groupId}`;
  const safeGroupName = escapeHtml(input.groupName);

  const results = await Promise.allSettled(
    validRecipients.map(async (recipient) => {
      const safeName = escapeHtml(recipient.displayName || "Friend");
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [recipient.email],
          subject: `Secret Santa has started for ${input.groupName}!`,
          html: `
            <div style="font-family: system-ui, -apple-system, sans-serif; background:#091e16; color:#fcf9f2; padding:24px; border-radius:16px; max-width:520px; margin:0 auto;">
              <h1 style="color:#fcd34d; font-size:22px; margin:0 0 12px;">Secret Santa Has Started!</h1>
              <p style="line-height:1.6; margin:0 0 12px;">Hi ${safeName},</p>
              <p style="line-height:1.6; margin:0 0 18px;">
                The host has started the Secret Santa draw for <strong>${safeGroupName}</strong>.
                Your assigned recipient is ready on the website.
              </p>
              <p style="margin:0 0 20px;">
                <a href="${roomUrl}" style="display:inline-block; background:#b91c1c; color:#ffffff; text-decoration:none; font-weight:700; padding:12px 20px; border-radius:10px;">
                  Open NorthPole Santa &amp; Unwrap Match
                </a>
              </p>
              <p style="font-size:12px; color:#fde68a; opacity:0.8; margin:0;">
                Sign in with the same Google account you used to join the room.
              </p>
            </div>
          `,
          text: `Hi ${recipient.displayName || "Friend"},\n\nThe host has started Secret Santa for "${input.groupName}". Kindly check the website and sign in with your Google account to view your match:\n${roomUrl}\n`,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => "");
        throw new Error(`Resend HTTP ${response.status}: ${errBody}`);
      }
    })
  );

  let sent = 0;
  let failed = 0;
  for (const res of results) {
    if (res.status === "fulfilled") {
      sent++;
    } else {
      failed++;
      console.error("Failed to send Secret Santa start email:", res.reason);
    }
  }

  return {
    configured: true,
    sent,
    failed,
    skipped: 0,
  };
}
