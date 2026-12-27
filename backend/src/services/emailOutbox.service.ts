import { pool } from "../config/db.js";
import { env } from "../config/env.js";
import { isEmailConfigured, sendEmail } from "./email.service.js";

const MAX_ATTEMPTS = 5;
const BATCH_SIZE = 20;

export type NotificationEmail = {
  /** Same key = same event. A second email with this key is never created. */
  dedupeKey: string;
  to: string;
  recipientName: string;
  subject: string;
  lines: string[];
  action: { label: string; path: string };
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderEmail(email: NotificationEmail): { text: string; html: string } {
  const link = `${env.CLIENT_URL}${email.action.path}`;
  const greeting = `Hello ${email.recipientName},`;
  const text = [greeting, ...email.lines, `${email.action.label}: ${link}`, "Beit"].join("\n\n");
  const paragraphs = [greeting, ...email.lines]
    .map(
      (line) =>
        `<p style="margin:0 0 14px;line-height:1.55">${escapeHtml(line).replace(/\n/g, "<br>")}</p>`
    )
    .join("");
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#0f172a;max-width:560px;margin:0 auto;padding:24px"><p style="margin:0 0 20px;font-size:20px;font-weight:bold;color:#0a1f44">Beit</p>${paragraphs}<p style="margin:22px 0 0"><a href="${escapeHtml(link)}" style="display:inline-block;background:#0a1f44;color:#ffffff;text-decoration:none;padding:11px 18px;border-radius:8px;font-weight:bold">${escapeHtml(email.action.label)}</a></p></div>`;
  return { text, html };
}

/** Saves an email for sending. Returns false when this event was already emailed. */
export async function enqueueEmail(email: NotificationEmail): Promise<boolean> {
  const canSend = isEmailConfigured && env.EMAIL_NOTIFICATIONS;
  const { text, html } = renderEmail(email);
  const result = await pool.query(
    `INSERT INTO email_outbox (dedupe_key, to_email, subject, text_body, html_body, status)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (dedupe_key) DO NOTHING
     RETURNING id`,
    [
      email.dedupeKey,
      email.to,
      // Titles come from users, so keep line breaks out of the subject header.
      email.subject.replace(/\s+/g, " ").slice(0, 200),
      text,
      html,
      // Emails skipped while SMTP is off are not sent later in one burst.
      canSend ? "pending" : "skipped",
    ]
  );
  const created = result.rows.length > 0;
  if (created && !canSend) {
    console.log(`[email] Not sent (email is off or SMTP is not set): ${email.dedupeKey}`);
  }
  return created;
}

/** Sends everything that is due. Safe to run from several servers at once. */
export async function dispatchDueEmails(): Promise<void> {
  if (!isEmailConfigured || !env.EMAIL_NOTIFICATIONS) return;

  for (;;) {
    // `next_attempt_at` also acts as a lease: a row left in `sending` by a crash is retried.
    const claimed = await pool.query<{
      id: string;
      to_email: string;
      subject: string;
      text_body: string;
      html_body: string;
      attempts: number;
    }>(
      `UPDATE email_outbox
       SET status = 'sending',
           attempts = attempts + 1,
           next_attempt_at = NOW() + INTERVAL '10 minutes'
       WHERE id IN (
         SELECT id FROM email_outbox
         WHERE status IN ('pending', 'sending') AND next_attempt_at <= NOW()
         ORDER BY created_at
         LIMIT $1
         FOR UPDATE SKIP LOCKED
       )
       RETURNING id, to_email, subject, text_body, html_body, attempts`,
      [BATCH_SIZE]
    );
    if (claimed.rows.length === 0) return;

    for (const row of claimed.rows) {
      try {
        await sendEmail({
          to: row.to_email,
          subject: row.subject,
          text: row.text_body,
          html: row.html_body,
        });
        await pool.query(
          "UPDATE email_outbox SET status = 'sent', sent_at = NOW(), last_error = NULL WHERE id = $1",
          [row.id]
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`[email] Send failed (attempt ${row.attempts}): ${message}`);
        await pool.query(
          `UPDATE email_outbox
           SET status = $2, last_error = $3,
               next_attempt_at = NOW() + ($4 * INTERVAL '1 minute')
           WHERE id = $1`,
          [
            row.id,
            row.attempts >= MAX_ATTEMPTS ? "failed" : "pending",
            message.slice(0, 500),
            2 ** row.attempts,
          ]
        );
      }
    }
  }
}
