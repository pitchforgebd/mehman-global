"use server";

import { z } from "zod";

import { officeSchema } from "@/content/contract";
import { ok, type Result } from "@/lib/result";
import { publishContent } from "@/server/cache/publish";
import { createAction } from "@/server/actions/create-action";
import { writeContactSettings } from "@/server/settings/contact";

/**
 * The Contact & offices settings screen's action — docs/14 Phase 9a.
 *
 * `offices` arrives as a parsed array rather than individual form fields:
 * the admin screen keeps it in local state so rows can be added and removed,
 * and serialises it into one hidden `officesJson` field for the native POST
 * (the `FormAction` dispatcher below parses it back out before calling this).
 */
const contactFormSchema = z
  .strictObject({
    phone: z.string().trim().min(1).max(32),
    whatsapp: z.union([z.string().trim().max(32), z.literal("")]).optional(),
    email: z.email(),
    hours: z.string().trim().min(1).max(80),
    offices: z.array(officeSchema).min(1).max(12),
  })
  .superRefine((value, ctx) => {
    const headOffices = value.offices.filter((office) => office.isHeadOffice).length;
    if (headOffices !== 1) {
      ctx.addIssue({
        code: "custom",
        path: ["offices"],
        message: "Exactly one office must be marked as the head office.",
      });
    }
  });

export type SavedContactSettings = { readonly officeCount: number };

export const saveContactSettings = createAction<typeof contactFormSchema, SavedContactSettings>({
  access: "settings:manage",
  schema: contactFormSchema,
  audit: ({ data }) => ({
    action: "settings.contact_updated",
    entityType: "site_setting",
    entityId: "contact",
    summary: `${data.officeCount} office(s)`,
  }),
  handler: async ({ input, user }): Promise<Result<SavedContactSettings>> => {
    await writeContactSettings(
      {
        phone: input.phone,
        ...(input.whatsapp ? { whatsapp: input.whatsapp } : {}),
        email: input.email,
        hours: input.hours,
        offices: input.offices,
      },
      user?.id ?? null,
    );
    await publishContent(["settings"]);
    return ok({ officeCount: input.offices.length });
  },
});

/* ── form action ───────────────────────────────────────────────────────── */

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

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** A new row from the client has no id yet — derived from the city here,
    before the schema's `min(1)` ever sees it. */
function withIds(offices: unknown[]): unknown[] {
  return offices.map((office) => {
    const row = office as { id?: unknown; city?: unknown };
    if (typeof row.id === "string" && row.id.trim().length > 0) return office;
    return { ...row, id: slugify(typeof row.city === "string" ? row.city : "") || "office" };
  });
}

export async function saveContactSettingsFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  let offices: unknown;
  try {
    const parsed: unknown = JSON.parse(text(form, "officesJson") || "[]");
    offices = Array.isArray(parsed) ? withIds(parsed) : parsed;
  } catch {
    return { error: "The office list could not be read. Reload the page and try again." };
  }

  const whatsapp = text(form, "whatsapp").trim();
  const result = await saveContactSettings({
    phone: text(form, "phone"),
    email: text(form, "email"),
    hours: text(form, "hours"),
    offices,
    ...(whatsapp ? { whatsapp } : {}),
  });
  return result.ok ? { notice: "Contact settings saved." } : stateFrom(result);
}
