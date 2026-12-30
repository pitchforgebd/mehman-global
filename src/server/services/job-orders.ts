import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { totalQuantity, type ManpowerRow } from "@/forms/schemas";
import { fail, ok, type Result } from "@/lib/result";
import { jobOrderReference } from "@/lib/reference-number";
import { Prisma, type LeadStatus } from "@/generated/prisma/client";
import { leadReplyEmail } from "@/server/mail/templates/leads";
import { sendLeadReply } from "@/server/services/lead-reply";
import { generateJobOrderPdf, type JobOrderPdfInput } from "@/server/pdf/job-order";
import { db } from "@/server/db";
import { recordLeadActivity } from "@/server/repositories/lead-activity";
import {
  insertJobOrder,
  insertJobOrderItems,
  type NewJobOrderRow,
} from "@/server/repositories/job-orders";
import { datePrefix, deleteStored, writeStored } from "@/server/storage/files";
import type { ReceivedFile } from "@/server/storage/private-files";

/** A trade needs only its name and a headcount (D-169); these two columns always hold text. */
export const NOT_GIVEN = "Not given";

/** The step-3 answers, stored as the `JobOrder.conditions` Json blob verbatim. */
export type JobOrderConditions = {
  readonly contractPeriod: string | null;
  readonly workingHours: string | null;
  readonly food: string | null;
  readonly transport: string | null;
  readonly accommodation: string | null;
  readonly insurance: string | null;
  readonly joiningTicket: string | null;
  readonly returnTicket: string | null;
  readonly serviceCharges: string | null;
  readonly recruitmentMode: string | null;
  readonly benefits: string | null;
  readonly sponsor: string | null;
  readonly description: string | null;
  readonly notes: string | null;
  // Asked since D-169; an older order has none of these.
  readonly overtime?: string | null;
  readonly testCriteria?: string | null;
  readonly stagedDepartures?: string | null;
  readonly neededBy?: string | null;
};

export type CreateJobOrderInput = {
  readonly companyName: string;
  readonly clientReference: string | null;
  readonly orderDate: Date;
  readonly country: string;
  readonly city: string | null;
  readonly contactPerson: string;
  readonly email: string;
  readonly phone: string;
  readonly rows: readonly ManpowerRow[];
  readonly conditions: JobOrderConditions;
  /** Already uploaded — the caller ran `uploadProblem`/`receiveUpload` first. */
  readonly documents: readonly ReceivedFile[];
  readonly ipHash: string | null;
};

export type CreatedJobOrder = {
  readonly id: string;
  readonly referenceNo: string;
  readonly totalQuantity: number;
};

function orNull(value: string | undefined | null): string | null {
  return value ? value : null;
}

/** A unique-constraint error naming `referenceNo` specifically, not some other column. */
function isReferenceCollision(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") {
    return false;
  }
  const target = error.meta?.target;
  const columns = Array.isArray(target) ? target : [target];
  return columns.includes("referenceNo");
}

/** `jobOrderReference` makes a collision rare, not impossible — one retry covers it. */
const MAX_ATTEMPTS = 2;

/**
 * The full job order — docs/10 section 3 step 4.
 *
 * One transaction for the `JobOrder` row, its `JobOrderItem[]` (sorted the
 * same order the form submitted them in) and up to three `PrivateFile` rows
 * for the step-4 documents, plus the `LeadActivity` that records it was
 * created. The total headcount is recomputed here from the rows — never
 * trusted from the client, because there isn't a client-sent total to begin
 * with (docs/10 section 2).
 *
 * The PDF and its own `PrivateFile(purpose:"job_order_pdf")` row are
 * deliberately not part of this transaction: docs/10 section 3 has them
 * happen after this commits, via `attachJobOrderPdf`, so a PDF failure never
 * costs the lead.
 */
export async function createJobOrder(input: CreateJobOrderInput): Promise<Result<CreatedJobOrder>> {
  const total = totalQuantity([...input.rows]);

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const referenceNo = jobOrderReference(input.orderDate);
    const data: NewJobOrderRow = {
      referenceNo,
      clientReference: input.clientReference,
      companyName: input.companyName,
      orderDate: input.orderDate,
      country: input.country,
      city: input.city,
      contactPerson: input.contactPerson,
      email: input.email,
      phone: input.phone,
      conditions: input.conditions,
      totalQuantity: total,
      ipHash: input.ipHash,
    };

    try {
      const created = await db.$transaction(async (tx) => {
        const jobOrder = await insertJobOrder(tx, data);

        await insertJobOrderItems(
          tx,
          jobOrder.id,
          input.rows.map((row, index) => ({
            category: row.category || NOT_GIVEN,
            profession: row.profession,
            quantity: row.quantity,
            salary: row.salary || NOT_GIVEN,
            ageRequirement: orNull(row.age),
            visaProfession: orNull(row.visaProfession),
            projectReference: orNull(row.projectReference),
            tradeTestCentre: orNull(row.testCentre),
            experience: orNull(row.experience),
            visaArrangement: orNull(row.visaArrangement),
            deploymentPeriod: orNull(row.deploymentPeriod),
            description: orNull(row.description),
            sortOrder: index,
          })),
        );

        for (const file of input.documents) {
          await tx.privateFile.create({
            data: {
              path: file.path,
              mime: file.mime,
              sizeBytes: file.sizeBytes,
              checksum: file.checksum,
              ownerType: "job_order",
              ownerId: jobOrder.id,
              purpose: "attachment",
            },
          });
        }

        await recordLeadActivity(
          { leadType: "job_order", leadId: jobOrder.id, action: "created" },
          tx,
        );

        return { id: jobOrder.id, referenceNo, totalQuantity: total };
      });

      return ok(created);
    } catch (error) {
      if (attempt < MAX_ATTEMPTS && isReferenceCollision(error)) continue;
      throw error;
    }
  }

  // Unreachable — the loop above always either returns or throws — but the
  // function must still type-check as returning on every path.
  return fail("Could not create the job order. Please try again.");
}

/**
 * The PDF, attached after the job order itself is already saved — docs/10
 * section 3 step 5 and section 5. A second small transaction rather than
 * folding this into `createJobOrder`'s: the PDF is built from the just-saved
 * row (it needs `referenceNo`), so it can only happen afterwards, and a
 * failure here must not undo the lead.
 */
export async function attachJobOrderPdf(
  jobOrderId: string,
  file: ReceivedFile,
): Promise<{ id: string }> {
  return await db.$transaction(async (tx) => {
    const pdf = await tx.privateFile.create({
      data: {
        path: file.path,
        mime: file.mime,
        sizeBytes: file.sizeBytes,
        checksum: file.checksum,
        ownerType: "job_order",
        ownerId: jobOrderId,
        purpose: "job_order_pdf",
      },
      select: { id: true },
    });
    await tx.jobOrder.update({ where: { id: jobOrderId }, data: { pdfFileId: pdf.id } });
    return pdf;
  });
}

/* ── Phase 8b: the lead-admin actions ───────────────────────────────────── */

export type UpdatedJobOrder = { readonly id: string; readonly status: LeadStatus };

export async function updateJobOrderStatus(input: {
  readonly id: string;
  readonly status: LeadStatus;
}): Promise<Result<UpdatedJobOrder>> {
  const updated = await db.jobOrder.update({
    where: { id: input.id },
    data: { status: input.status },
    select: { id: true, status: true },
  });
  await recordLeadActivity({
    leadType: "job_order",
    leadId: input.id,
    action: "status_change",
    body: `New status: ${input.status}`,
  });
  return ok(updated);
}

export async function assignJobOrder(input: {
  readonly id: string;
  readonly userId: string | null;
}): Promise<Result<{ id: string }>> {
  await db.jobOrder.update({ where: { id: input.id }, data: { assignedToId: input.userId } });
  await recordLeadActivity({
    leadType: "job_order",
    leadId: input.id,
    userId: input.userId,
    action: "assigned",
  });
  return ok({ id: input.id });
}

export async function addJobOrderNote(input: {
  readonly id: string;
  readonly userId: string | null;
  readonly body: string;
}): Promise<Result<{ id: string }>> {
  await recordLeadActivity({
    leadType: "job_order",
    leadId: input.id,
    userId: input.userId,
    action: "note",
    body: input.body,
  });
  return ok({ id: input.id });
}

export async function markJobOrderSpam(input: {
  readonly id: string;
}): Promise<Result<{ id: string }>> {
  await db.jobOrder.update({ where: { id: input.id }, data: { status: "SPAM" } });
  await recordLeadActivity({
    leadType: "job_order",
    leadId: input.id,
    action: "status_change",
    body: "Marked as spam",
  });
  return ok({ id: input.id });
}

export async function replyToJobOrder(input: {
  readonly id: string;
  readonly userId: string | null;
  readonly repliedBy: string;
  readonly body: string;
}): Promise<Result<{ id: string }>> {
  const jobOrder = await db.jobOrder.findUnique({
    where: { id: input.id },
    select: { email: true, contactPerson: true },
  });
  if (!jobOrder) return fail("This job order no longer exists.");

  const sent = await sendLeadReply(
    leadReplyEmail({
      to: jobOrder.email,
      leadName: jobOrder.contactPerson,
      replyBody: input.body,
      repliedBy: input.repliedBy,
      relatedType: "job_order",
      relatedId: input.id,
    }),
  );
  if (!sent.ok) return sent;

  await recordLeadActivity({
    leadType: "job_order",
    leadId: input.id,
    userId: input.userId,
    action: "email_sent",
    body: input.body,
  });
  return ok({ id: input.id });
}

/**
 * Re-renders the PDF from the job order's current row and items — e.g.
 * after a status or item correction made from the admin rather than
 * resubmitted by the employer. The old `PrivateFile` (and its bytes) is
 * removed first so a regenerate does not leak the file it replaces.
 */
export async function regenerateJobOrderPdf(input: {
  readonly id: string;
}): Promise<Result<{ id: string }>> {
  const jobOrder = await db.jobOrder.findUnique({
    where: { id: input.id },
    include: { items: { orderBy: { sortOrder: "asc" } } },
  });
  if (!jobOrder) return fail("This job order no longer exists.");

  const conditions = (jobOrder.conditions ?? {}) as JobOrderConditions;
  const pdfInput: JobOrderPdfInput = {
    referenceNumber: jobOrder.referenceNo,
    date: jobOrder.orderDate,
    companyName: jobOrder.companyName,
    clientReference: jobOrder.clientReference,
    country: jobOrder.country,
    city: jobOrder.city,
    contactPerson: jobOrder.contactPerson,
    email: jobOrder.email,
    phone: jobOrder.phone,
    items: jobOrder.items.map((item) => ({
      category: item.category,
      profession: item.profession,
      quantity: item.quantity,
      salary: item.salary,
      ageRequirement: item.ageRequirement,
      visaProfession: item.visaProfession,
      projectReference: item.projectReference,
      tradeTestCentre: item.tradeTestCentre,
      experience: item.experience,
      visaArrangement: item.visaArrangement,
      deploymentPeriod: item.deploymentPeriod,
      description: item.description,
    })),
    conditions: {
      contractPeriod: conditions.contractPeriod,
      workingHours: conditions.workingHours,
      food: conditions.food,
      transportation: conditions.transport,
      accommodation: conditions.accommodation,
      insurance: conditions.insurance,
      joiningTicket: conditions.joiningTicket,
      returnTicket: conditions.returnTicket,
      serviceCharges: conditions.serviceCharges,
      recruitmentMode: conditions.recruitmentMode,
      benefits: conditions.benefits,
      sponsorDetails: conditions.sponsor,
      description: conditions.description,
      notes: conditions.notes,
      overtime: conditions.overtime,
      testCriteria: conditions.testCriteria,
      stagedDepartures: conditions.stagedDepartures,
      neededBy: conditions.neededBy,
    },
  };

  const pdfBytes = await generateJobOrderPdf(pdfInput);

  // Written directly, not through `uploadProblem`/`receiveUpload` — those
  // validate an *uploaded* file's extension and magic bytes, which is
  // meaningless for bytes this server just generated (same idiom
  // `public-forms.ts` uses for the original PDF).
  const pdfPath = `${datePrefix()}/${randomBytes(16).toString("hex")}.pdf`;
  await writeStored("private", pdfPath, pdfBytes);

  if (jobOrder.pdfFileId) {
    const oldFile = await db.privateFile.findUnique({
      where: { id: jobOrder.pdfFileId },
      select: { id: true, path: true },
    });
    if (oldFile) {
      await deleteStored("private", oldFile.path);
      await db.privateFile.delete({ where: { id: oldFile.id } });
    }
  }

  await attachJobOrderPdf(input.id, {
    path: pdfPath,
    mime: "application/pdf",
    sizeBytes: pdfBytes.byteLength,
    checksum: createHash("sha256").update(pdfBytes).digest("hex"),
  });

  await recordLeadActivity({
    leadType: "job_order",
    leadId: input.id,
    action: "note",
    body: "PDF regenerated",
  });
  return ok({ id: input.id });
}
