"use server";

import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { fail, ok, type Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import { db } from "@/server/db";
import { encryptSecret } from "@/server/security/crypto";
import { readSmtpSettings, sendMail, type SendOutcome } from "@/server/mail/transport";
import { wrap } from "@/server/mail/templates/shared";

/**
 * The SMTP settings screen's two actions — docs/10 section 4, docs/06
 * section 1 (`/admin/settings/email`).
 *
 * Both are gated on `settings.email:manage`, separate from `settings:view`
 * which only lets the page be opened (docs/07 section 4's split between
 * reading a settings screen and changing it).
 */
const smtpFormSchema = z.strictObject({
  host: z.string().trim().min(1).max(191),
  port: z.coerce.number().int().min(1).max(65535),
  secure: z.boolean(),
  user: z.string().trim().min(1).max(191),
  /** Blank means "keep the password already stored" — see the handler. */
  password: z.string().trim().max(500),
  fromName: z.string().trim().min(1).max(191),
  fromEmail: z.email(),
  /** Empty string from an untouched optional field, normalised below. */
  replyTo: z.union([z.email(), z.literal("")]).optional(),
});

export type SavedSmtpSettings = { readonly host: string; readonly port: number };

export const saveSmtpSettings = createAction<typeof smtpFormSchema, SavedSmtpSettings>({
  access: "settings.email:manage",
  schema: smtpFormSchema,
  audit: ({ data }) => ({
    action: "settings.smtp_updated",
    entityType: "site_setting",
    entityId: "smtp",
    summary: `${data.host}:${data.port}`,
  }),
  handler: async ({ input, user }): Promise<Result<SavedSmtpSettings>> => {
    const existing = await db.siteSetting.findUnique({ where: { group: "smtp" } });
    const existingData = existing?.data as Record<string, unknown> | undefined;
    const existingPassword =
      typeof existingData?.password === "string" ? existingData.password : undefined;

    const typedPassword = input.password.length > 0 ? input.password : undefined;
    const password = typedPassword ? encryptSecret(typedPassword) : existingPassword;
    if (!password) {
      return fail("Enter a password — SMTP has not been configured yet.", {
        password: ["Required the first time SMTP is set up."],
      });
    }

    const data: Record<string, unknown> = {
      host: input.host,
      port: input.port,
      secure: input.secure,
      user: input.user,
      password,
      fromName: input.fromName,
      fromEmail: input.fromEmail,
      ...(input.replyTo ? { replyTo: input.replyTo } : {}),
    };

    await db.siteSetting.upsert({
      where: { group: "smtp" },
      create: {
        group: "smtp",
        data: data as Prisma.InputJsonValue,
        updatedById: user?.id ?? null,
      },
      update: { data: data as Prisma.InputJsonValue, updatedById: user?.id ?? null },
    });

    // No `bumpContentVersion()`/`updateTag()` here: SMTP settings are not part
    // of the public `src/content` contract (CLAUDE.md non-negotiable 2) — the
    // public cache has nothing that reads this row.
    return ok({ host: input.host, port: input.port });
  },
});

const noInputSchema = z.strictObject({});

export type TestEmailResult = { readonly sent: boolean };

export const sendTestEmail = createAction<typeof noInputSchema, TestEmailResult>({
  access: "settings.email:manage",
  schema: noInputSchema,
  audit: ({ data, user }) =>
    data.sent
      ? {
          action: "settings.smtp_test_sent",
          entityType: "site_setting",
          entityId: "smtp",
          summary: user?.email ?? null,
        }
      : null,
  handler: async ({ user }): Promise<Result<TestEmailResult>> => {
    if (!user) return fail("Your session has ended. Sign in again.");

    const settings = await readSmtpSettings();
    if (!settings) return fail("Save SMTP settings before sending a test email.");

    const lines = [
      `Hello ${user.name},`,
      "This is a test message from the Mehman Global Services admin's email settings screen.",
      "If you can read this, the current SMTP settings are working.",
    ];

    const outcome: SendOutcome = await sendMail({
      template: "settings-email-test",
      to: user.email,
      subject: "Mehman Global Services — test email",
      text: lines.join("\n\n"),
      html: wrap(lines),
    });

    if (!outcome.sent) {
      return fail("The test message could not be sent. Check the SMTP settings and try again.");
    }
    return ok({ sent: true });
  },
});

/* ── form actions ──────────────────────────────────────────────────────── */

export type FormState = {
  readonly error?: string;
  readonly fieldErrors?: Record<string, string[]>;
  readonly notice?: string;
} | null;

function stateFrom(result: Result<unknown>): FormState {
  if (result.ok) return null;
  return {
    error: result.error,
    ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
  };
}

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

export async function saveSmtpSettingsFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const replyTo = text(form, "replyTo").trim();
  const result = await saveSmtpSettings({
    host: text(form, "host"),
    port: text(form, "port"),
    secure: form.get("secure") === "on",
    user: text(form, "user"),
    password: text(form, "password"),
    fromName: text(form, "fromName"),
    fromEmail: text(form, "fromEmail"),
    ...(replyTo ? { replyTo } : {}),
  });
  return result.ok ? { notice: "Email settings saved." } : stateFrom(result);
}

export async function sendTestEmailFormAction(_previous: FormState): Promise<FormState> {
  const result = await sendTestEmail({});
  return result.ok ? { notice: "Test email sent — check your inbox." } : stateFrom(result);
}
