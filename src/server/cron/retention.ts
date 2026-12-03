import "server-only";

import { db } from "@/server/db";
import { recordLeadActivity } from "@/server/repositories/lead-activity";
import { readFormsSettings } from "@/server/settings/forms";
import { deleteStored } from "@/server/storage/files";
import { recordAudit } from "@/server/services/audit";

/** The `retention` cron job — docs/13 section 7, daily at 03:30. Phase 9a
    replaces the constant this carried since Phase 8b with a real read of
    `SiteSetting("forms").cvRetentionMonths`. */

function monthsAgo(months: number, now: Date): Date {
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - months);
  return cutoff;
}

const REDACTED_EMAIL = "redacted@example.invalid";

export type RetentionResult = { readonly anonymised: number };

/**
 * Deletes the CV file for each `CandidateApplication` past retention and
 * anonymises the row rather than deleting it — pipeline history (how many
 * applied for a role, over what period) stays meaningful even once the PII
 * is gone.
 */
export async function runRetentionCron(now: Date = new Date()): Promise<RetentionResult> {
  const { cvRetentionMonths } = await readFormsSettings();
  const cutoff = monthsAgo(cvRetentionMonths, now);

  const rows = await db.candidateApplication.findMany({
    where: { createdAt: { lt: cutoff }, cvFileId: { not: "" } },
    select: { id: true, cvFileId: true },
  });

  let anonymised = 0;
  for (const row of rows) {
    const file = await db.privateFile.findUnique({
      where: { id: row.cvFileId },
      select: { path: true },
    });
    if (file) await deleteStored("private", file.path);
    await db.privateFile.deleteMany({ where: { id: row.cvFileId } });

    await db.candidateApplication.update({
      where: { id: row.id },
      data: {
        fullName: "Redacted",
        email: REDACTED_EMAIL,
        phone: "",
        message: null,
        cvFileId: "",
      },
    });

    await recordLeadActivity({
      leadType: "candidate",
      leadId: row.id,
      action: "note",
      body: "Retention: CV removed and record anonymised",
    });
    anonymised++;
  }

  const result: RetentionResult = { anonymised };
  await recordAudit({
    actorId: null,
    action: "cron.retention",
    summary: `${anonymised} candidate record(s) anonymised`,
  });
  return result;
}
