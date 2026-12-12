import nodemailer from "nodemailer";
import {
  appendSandboxEmails,
  isSandboxMode,
  type EmailNotificationKind,
} from "@/lib/sandbox/store";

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

interface OutgoingEmail {
  kind: EmailNotificationKind;
  groupId: string;
  toEmail: string;
  subject: string;
  html: string;
  text: string;
  roomUrl: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildFestiveEmailHtml(input: {
  title: string;
  bodyHtml: string;
  buttonLabel: string;
  buttonUrl: string;
  footerText: string;
}): string {
  return `
    <div style="font-family: system-ui, -apple-system, sans-serif; background:#091e16; color:#fcf9f2; padding:24px; border-radius:16px; max-width:520px; margin:0 auto;">
      <h1 style="color:#fcd34d; font-size:22px; margin:0 0 12px;">${escapeHtml(input.title)}</h1>
      ${input.bodyHtml}
      <p style="margin:0 0 20px;">
        <a href="${input.buttonUrl}" style="display:inline-block; background:#b91c1c; color:#ffffff; text-decoration:none; font-weight:700; padding:12px 20px; border-radius:10px;">
          ${escapeHtml(input.buttonLabel)}
        </a>
      </p>
      <p style="font-size:12px; color:#fde68a; opacity:0.8; margin:0;">
        ${escapeHtml(input.footerText)}
      </p>
    </div>
  `;
}

async function dispatchEmailBatch(
  messages: OutgoingEmail[]
): Promise<EmailNotificationSummary> {
  if (messages.length === 0) {
    return { configured: true, sent: 0, failed: 0, skipped: 0 };
  }

  if (isSandboxMode()) {
    appendSandboxEmails(
      messages.map((m) => ({
        kind: m.kind,
        groupId: m.groupId,
        toEmail: m.toEmail,
        subject: m.subject,
        text: m.text,
        roomUrl: m.roomUrl,
      }))
    );
    return {
      configured: true,
      sent: messages.length,
      failed: 0,
      skipped: 0,
    };
  }

  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "").trim();

  if (gmailUser && gmailPass) {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      pool: true,
      maxConnections: 1,
      maxMessages: 100,
      auth: {
        user: gmailUser,
        pass: gmailPass,
      },
    });

    const fromHeader =
      process.env.GMAIL_FROM_NAME?.trim()
        ? `"${process.env.GMAIL_FROM_NAME.trim()}" <${gmailUser}>`
        : `"Secret Giftie" <${gmailUser}>`;

    let sent = 0;
    let failed = 0;

    try {
      for (const message of messages) {
        try {
          await transporter.sendMail({
            from: fromHeader,
            to: message.toEmail,
            subject: message.subject,
            html: message.html,
            text: message.text,
          });
          sent++;
        } catch (err) {
          failed++;
          console.error(
            `Failed to send Secret Giftie Gmail (${message.kind}) to ${message.toEmail}:`,
            err
          );
        }
      }
    } finally {
      transporter.close();
    }

    return {
      configured: true,
      sent,
      failed,
      skipped: 0,
    };
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      configured: false,
      sent: 0,
      failed: 0,
      skipped: messages.length,
    };
  }

  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Secret Giftie <onboarding@resend.dev>";

  const results = await Promise.allSettled(
    messages.map(async (message) => {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [message.toEmail],
          subject: message.subject,
          html: message.html,
          text: message.text,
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
      console.error("Failed to send Secret Giftie email:", res.reason);
    }
  }

  return {
    configured: true,
    sent,
    failed,
    skipped: 0,
  };
}

export async function notifyRoomCreated(input: {
  groupId: string;
  groupName: string;
  inviteCode: string;
  appOrigin: string;
  hostEmail: string;
  hostName: string;
}): Promise<EmailNotificationSummary> {
  if (!input.hostEmail?.trim()) {
    return { configured: false, sent: 0, failed: 0, skipped: 1 };
  }

  const cleanOrigin = input.appOrigin.replace(/\/+$/, "");
  const roomUrl = `${cleanOrigin}/groups/${input.groupId}`;
  const safeName = escapeHtml(input.hostName || "Friend");
  const safeGroupName = escapeHtml(input.groupName);
  const safeCode = escapeHtml(input.inviteCode);

  return dispatchEmailBatch([
    {
      kind: "room_created",
      groupId: input.groupId,
      toEmail: input.hostEmail,
      subject: `Your Secret Santa room "${input.groupName}" is ready!`,
      roomUrl,
      html: buildFestiveEmailHtml({
        title: "Secret Santa Room Created!",
        bodyHtml: `
          <p style="line-height:1.6; margin:0 0 12px;">Hi ${safeName},</p>
          <p style="line-height:1.6; margin:0 0 18px;">
            Your Secret Santa room <strong>${safeGroupName}</strong> (invite code <strong>${safeCode}</strong>) is ready on Secret Giftie. Share the invite link with your friends and view your Secret Santa match on the website once you start the draw.
          </p>
        `,
        buttonLabel: "Open Room on Secret Giftie",
        buttonUrl: roomUrl,
        footerText:
          "Sign in with the same Google account to manage your room and view your Secret Santa.",
      }),
      text: `Hi ${input.hostName || "Friend"},\n\nYour Secret Santa room "${input.groupName}" (invite code: ${input.inviteCode}) has been created on Secret Giftie. You can manage your room and view your Secret Santa on the website:\n${roomUrl}\n`,
    },
  ]);
}

export async function notifyRoomUpdated(input: {
  groupId: string;
  groupName: string;
  appOrigin: string;
  budget: string;
  exchangeDate: string | null;
  wishlistDeadline?: string | null;
  budgetChanged: boolean;
  dateChanged: boolean;
  deadlineChanged?: boolean;
  recipients: EmailRecipient[];
}): Promise<EmailNotificationSummary> {
  const validRecipients = input.recipients.filter((r) => Boolean(r.email?.trim()));
  const cleanOrigin = input.appOrigin.replace(/\/+$/, "");
  const roomUrl = `${cleanOrigin}/groups/${input.groupId}`;
  const safeGroupName = escapeHtml(input.groupName);

  const changes: string[] = [];
  if (input.budgetChanged) {
    changes.push(
      input.budget
        ? `Gift budget updated to ${input.budget}`
        : "Gift budget was cleared"
    );
  }
  if (input.dateChanged) {
    changes.push(
      input.exchangeDate
        ? `Exchange date updated to ${input.exchangeDate}`
        : "Exchange date was cleared"
    );
  }
  if (input.deadlineChanged) {
    changes.push(
      input.wishlistDeadline
        ? `Wishlist deadline updated to ${input.wishlistDeadline}`
        : "Custom wishlist deadline was cleared"
    );
  }
  const changeSummary = changes.join(" · ");

  const messages: OutgoingEmail[] = validRecipients.map((recipient) => {
    const safeName = escapeHtml(recipient.displayName || "Friend");
    return {
      kind: "room_updated",
      groupId: input.groupId,
      toEmail: recipient.email,
      subject: `Room details updated for ${input.groupName}`,
      roomUrl,
      html: buildFestiveEmailHtml({
        title: "Secret Santa Details Updated",
        bodyHtml: `
          <p style="line-height:1.6; margin:0 0 12px;">Hi ${safeName},</p>
          <p style="line-height:1.6; margin:0 0 12px;">
            The host updated the details for <strong>${safeGroupName}</strong>:
          </p>
          <p style="line-height:1.6; margin:0 0 18px; color:#fcd34d; font-weight:600;">
            ${escapeHtml(changeSummary)}
          </p>
        `,
        buttonLabel: "View Room on Secret Giftie",
        buttonUrl: roomUrl,
        footerText:
          "Open the website to check your Secret Santa room and wishlist.",
      }),
      text: `Hi ${recipient.displayName || "Friend"},\n\nThe host updated "${input.groupName}": ${changeSummary}.\n\nOpen the room on Secret Giftie:\n${roomUrl}\n`,
    };
  });

  return dispatchEmailBatch(messages);
}

export async function notifyRoomDeleted(input: {
  groupId: string;
  groupName: string;
  appOrigin: string;
  recipients: EmailRecipient[];
}): Promise<EmailNotificationSummary> {
  const validRecipients = input.recipients.filter((r) => Boolean(r.email?.trim()));
  const cleanOrigin = input.appOrigin.replace(/\/+$/, "");
  const homeUrl = `${cleanOrigin}/`;
  const safeGroupName = escapeHtml(input.groupName);

  const messages: OutgoingEmail[] = validRecipients.map((recipient) => {
    const safeName = escapeHtml(recipient.displayName || "Friend");
    return {
      kind: "room_deleted",
      groupId: input.groupId,
      toEmail: recipient.email,
      subject: `Secret Santa room "${input.groupName}" was deleted`,
      roomUrl: homeUrl,
      html: buildFestiveEmailHtml({
        title: "Secret Santa Room Deleted",
        bodyHtml: `
          <p style="line-height:1.6; margin:0 0 12px;">Hi ${safeName},</p>
          <p style="line-height:1.6; margin:0 0 18px;">
            The host has deleted the Secret Santa room <strong>${safeGroupName}</strong>. All member details and pairings for this room have been removed.
          </p>
        `,
        buttonLabel: "Go to Secret Giftie",
        buttonUrl: homeUrl,
        footerText:
          "You can join another room or create your own Secret Santa group anytime.",
      }),
      text: `Hi ${recipient.displayName || "Friend"},\n\nThe host has deleted the Secret Santa room "${input.groupName}". All room records have been removed.\n\nVisit Secret Giftie:\n${homeUrl}\n`,
    };
  });

  return dispatchEmailBatch(messages);
}

export async function notifyGameStarted(input: {
  groupId: string;
  groupName: string;
  appOrigin: string;
  recipients: EmailRecipient[];
}): Promise<EmailNotificationSummary> {
  const validRecipients = input.recipients.filter((r) => Boolean(r.email?.trim()));
  const cleanOrigin = input.appOrigin.replace(/\/+$/, "");
  const roomUrl = `${cleanOrigin}/groups/${input.groupId}`;
  const safeGroupName = escapeHtml(input.groupName);

  const messages: OutgoingEmail[] = validRecipients.map((recipient) => {
    const safeName = escapeHtml(recipient.displayName || "Friend");
    return {
      kind: "game_started",
      groupId: input.groupId,
      toEmail: recipient.email,
      subject: `Secret Santa has started for ${input.groupName}!`,
      roomUrl,
      html: buildFestiveEmailHtml({
        title: "Secret Santa Has Started!",
        bodyHtml: `
          <p style="line-height:1.6; margin:0 0 12px;">Hi ${safeName},</p>
          <p style="line-height:1.6; margin:0 0 18px;">
            The host has started the Secret Santa draw for <strong>${safeGroupName}</strong>.
            Your assigned recipient is ready on the website.
          </p>
        `,
        buttonLabel: "Open Secret Giftie & Unwrap Match",
        buttonUrl: roomUrl,
        footerText:
          "Sign in with the same Google account you used to join the room.",
      }),
      text: `Hi ${recipient.displayName || "Friend"},\n\nThe host has started Secret Santa for "${input.groupName}". Kindly check the website and sign in with your Google account to view your match:\n${roomUrl}\n`,
    };
  });

  return dispatchEmailBatch(messages);
}

export async function notifyWishlistUpdated(input: {
  groupId: string;
  groupName: string;
  appOrigin: string;
  santaEmail: string;
}): Promise<EmailNotificationSummary> {
  if (!input.santaEmail?.trim()) {
    return { configured: false, sent: 0, failed: 0, skipped: 1 };
  }

  const cleanOrigin = input.appOrigin.replace(/\/+$/, "");
  const roomUrl = `${cleanOrigin}/groups/${input.groupId}`;
  const safeGroupName = escapeHtml(input.groupName);

  return dispatchEmailBatch([
    {
      kind: "wishlist_updated",
      groupId: input.groupId,
      toEmail: input.santaEmail,
      subject: `Wishlist updated in ${input.groupName}`,
      roomUrl,
      html: buildFestiveEmailHtml({
        title: "Wishlist Updated!",
        bodyHtml: `
          <p style="line-height:1.6; margin:0 0 18px;">
            Your Secret Santa person in <strong>${safeGroupName}</strong> has changed their wishlist. Go check it out on Secret Giftie!
          </p>
        `,
        buttonLabel: "Check Updated Wishlist on Secret Giftie",
        buttonUrl: roomUrl,
        footerText:
          "Open the link above and click Show My Match to view their updated gift hint.",
      }),
      text: `Your Secret Santa person in "${input.groupName}" has changed their wishlist, go check it out on Secret Giftie:\n${roomUrl}\n`,
    },
  ]);
}
