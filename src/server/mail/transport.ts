import "server-only";

import { createTransport } from "nodemailer";
import { z } from "zod";

import { db } from "@/server/db";
import { decryptSecret, isEncrypted } from "@/server/security/crypto";

/**
 * Sending email — docs/10 section 5.
 *
 * SMTP settings live in the database, not the environment, because the owner
 * changes them from the Settings screen in Phase 9 and a shared host has no
 * shell to edit `.env` from. The password is encrypted at rest (docs/07
 * section 9), which is the only reason it may be in a row at all.
 *
 * **Until those settings exist, the message goes to stderr.** That is the
 * owner's decision for Phase 5, not an oversight: the reset link works, it just
 * has to be copied out of the Passenger log. The alternative was SMTP
 * credentials in `.env` now and a migration to move them later.
 *
 * Every send writes an `EmailLog` row either way, so Phase 9's log screen has
 * real history and a failed send is visible rather than silent — docs/10
 * section 5 is explicit that the business never loses a lead because SMTP is
 * down.
 */
const smtpSettingsSchema = z.object({
  host: z.string().min(1),
  port: z.coerce.number().int().min(1).max(65535),
  /** True for implicit TLS on 465; false for STARTTLS on 587. */
  secure: z.boolean().default(false),
  user: z.string().min(1),
  /** Stored as `v1:…` — see `crypto.ts`. */
  password: z.string().min(1),
  fromName: z.string().min(1),
  fromEmail: z.email(),
  replyTo: z.email().optional(),
});

export type SmtpSettings = z.infer<typeof smtpSettingsSchema>;

/**
 * The configured transport, or null when there is none.
 *
 * Not cached. The settings change rarely, but a `"use cache"` here would hold a
 * decrypted password in the cache store, and the read is one primary-key lookup
 * on a path that already involves an SMTP round trip.
 */
export async function readSmtpSettings(): Promise<SmtpSettings | null> {
  const row = await db.siteSetting.findUnique({ where: { group: "smtp" } });
  if (!row) return null;

  const parsed = smtpSettingsSchema.safeParse(row.data);
  if (!parsed.success) {
    console.error("[mail] the smtp settings row does not validate; falling back to the log");
    return null;
  }

  const settings = parsed.data;
  return {
    ...settings,
    // A password typed into the form and not yet encrypted would otherwise be
    // sent to the server as `v1:…` literal text.
    password: isEncrypted(settings.password) ? decryptSecret(settings.password) : settings.password,
  };
}

export type OutgoingMail = {
  /** Matches the template module that built it, for the log. */
  readonly template: string;
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly html: string;
  /** Template variables for the log. Never a secret, never a token. */
  readonly payload?: Record<string, unknown>;
  readonly relatedType?: string;
  readonly relatedId?: string;
  /** The job order PDF, a CV, or a job-demand attachment — docs/10 section 4. */
  readonly attachments?: { filename: string; content: Buffer }[];
  /**
   * Overrides the SMTP settings' own static reply-to — docs/10 section 4: "a
   * lead's admin notification replies to the submitter, not to the agency's
   * own inbox," so staff can hit reply and reach the person who asked.
   */
  readonly replyTo?: string;
};

/**
 * The retry schedule docs/10 section 4 specifies: 5 min, 15 min, 1 h, 6 h,
 * then give up. Index 0 is the delay before the *second* attempt — the first
 * attempt already happened inline, in `sendMail` itself.
 */
const RETRY_DELAYS_MS = [5, 15, 60, 6 * 60].map((minutes) => minutes * 60_000);

export type SendOutcome = {
  readonly sent: boolean;
  readonly logId: string;
  readonly error?: string;
};

/**
 * Send one message, and log it whether or not it went.
 *
 * A new transport per send rather than a pooled one: a pool keeps sockets open
 * and a timer running, and CLAUDE.md non-negotiable 3 rules out in-process
 * timers on shared hosting. Email here is a handful of messages a day.
 */
export async function sendMail(mail: OutgoingMail): Promise<SendOutcome> {
  const settings = await readSmtpSettings();

  const log = await db.emailLog.create({
    data: {
      template: mail.template.slice(0, 60),
      toAddress: mail.to.slice(0, 191),
      subject: mail.subject.slice(0, 200),
      status: "QUEUED",
      payload: {
        ...(mail.payload ?? {}),
        // Recorded so the log screen does not report a message as delivered
        // when it was only printed. Phase 9 shows this column.
        transport: settings ? "smtp" : "console",
      },
      ...(mail.relatedType ? { relatedType: mail.relatedType } : {}),
      ...(mail.relatedId ? { relatedId: mail.relatedId } : {}),
    },
    select: { id: true },
  });

  if (!settings) {
    // The whole message, so a reset link can be copied out of it.
    console.warn(
      [
        "",
        "─── email (no SMTP settings; printed instead) ───────────────────────",
        `to:      ${mail.to}`,
        `subject: ${mail.subject}`,
        "",
        mail.text,
        "─────────────────────────────────────────────────────────────────────",
        "",
      ].join("\n"),
    );
    await db.emailLog.update({
      where: { id: log.id },
      data: { status: "SENT", attempts: 1, sentAt: new Date() },
    });
    return { sent: true, logId: log.id };
  }

  const transport = createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    auth: { user: settings.user, pass: settings.password },
    // A hung SMTP server must not hold a Passenger worker open.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });

  try {
    await transport.sendMail({
      from: { name: settings.fromName, address: settings.fromEmail },
      ...(mail.replyTo
        ? { replyTo: mail.replyTo }
        : settings.replyTo
          ? { replyTo: settings.replyTo }
          : {}),
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      ...(mail.attachments?.length ? { attachments: mail.attachments } : {}),
    });

    await db.emailLog.update({
      where: { id: log.id },
      data: { status: "SENT", attempts: 1, sentAt: new Date() },
    });
    return { sent: true, logId: log.id };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[mail] send failed", mail.template, message);
    await recordFailure(log.id, 1, message);
    return { sent: false, logId: log.id, error: message };
  } finally {
    transport.close();
  }
}

/**
 * One attempt failed — decide whether there is another one coming.
 *
 * `attempts` is the number that just failed, 1-based. Staying `QUEUED` with a
 * `nextAttemptAt` is what makes the row visible to the retry cron (docs/13
 * section 7's `emails` job, built in Phase 8b); `GAVE_UP` on the fifth is what
 * stops it polling a message that will never go. `FAILED` is left unused here
 * — nothing in this pipeline can yet tell a transient SMTP error from a
 * permanently bad address, so every failure is treated as retryable until the
 * attempt count says otherwise.
 */
async function recordFailure(logId: string, attempts: number, message: string): Promise<void> {
  const delay = RETRY_DELAYS_MS[attempts - 1];
  await db.emailLog.update({
    where: { id: logId },
    data:
      delay !== undefined
        ? {
            status: "QUEUED",
            attempts,
            lastError: message.slice(0, 500),
            nextAttemptAt: new Date(Date.now() + delay),
          }
        : { status: "GAVE_UP", attempts, lastError: message.slice(0, 500) },
  });
}
