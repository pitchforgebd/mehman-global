import "server-only";

import { totalQuantity, type ManpowerRow } from "@/forms/schemas";
import { fail, ok, type Result } from "@/lib/result";
import { jobOrderReference } from "@/lib/reference-number";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { recordLeadActivity } from "@/server/repositories/lead-activity";
import {
  insertJobOrder,
  insertJobOrderItems,
  type NewJobOrderRow,
} from "@/server/repositories/job-orders";
import type { ReceivedFile } from "@/server/storage/private-files";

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
            category: row.category,
            profession: row.profession,
            quantity: row.quantity,
            salary: row.salary,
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
