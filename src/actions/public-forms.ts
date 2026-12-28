"use server";

import { createHash, randomBytes } from "node:crypto";

import {
  candidateCvSchema,
  contactSchema,
  consultationSchema,
  jobOrderSchema,
  quickCvSchema,
  quickJobDemandSchema,
  type FileKind,
} from "@/forms/schemas";
import { fail, ok, type Result } from "@/lib/result";
import { db } from "@/server/db";
import { createAction } from "@/server/actions/create-action";
import { createCandidateApplication } from "@/server/services/candidates";
import { createInquiry } from "@/server/services/inquiries";
import {
  attachJobOrderPdf,
  createJobOrder,
  type JobOrderConditions,
} from "@/server/services/job-orders";
import {
  candidateAdminEmail,
  candidateConfirmEmail,
  inquiryAdminEmail,
  inquiryAutoReplyEmail,
  jobOrderAdminEmail,
  jobOrderClientEmail,
  type InquiryKind,
} from "@/server/mail/templates/leads";
import { readSmtpSettings, sendMail } from "@/server/mail/transport";
import { generateJobOrderPdf, type JobOrderPdfManpowerItem } from "@/server/pdf/job-order";
import { verifySpamCheck } from "@/server/security/anti-spam";
import { readFormsSettings } from "@/server/settings/forms";
import { readIntegrationsSettings } from "@/server/settings/integrations";
import { consume, type RateLimitName } from "@/server/security/rate-limit";
import { clientIp, clientIpHash, clientUserAgent } from "@/server/security/request";
import { datePrefix, writeStored } from "@/server/storage/files";
import { receiveUpload, uploadProblem, type ReceivedFile } from "@/server/storage/private-files";

/**
 * The six public form submissions — docs/10 section 3.
 *
 * The mail templates (`@/server/mail/templates/leads`) and the PDF generator
 * (`@/server/pdf/job-order`) are Agent B's files, written in parallel with
 * this one; the calls below are against their real exports, read after both
 * landed — `generateJobOrderPdf`, not an assumed `buildJobOrderPdf`, and the
 * admin templates take an opaque `fields`/id list rather than the full lead
 * record, so each admin link is built by the template itself from the id
 * (`/admin/leads/<kind>/<id>`), not assembled here. `conditions.transport`
 * and `.sponsor` (this file's own `JobOrderConditions`, matching the
 * `jobOrderSchema` field names) are renamed to `.transportation` and
 * `.sponsorDetails` only at the `generateJobOrderPdf` call site, which is
 * the one place that needs Agent B's own field names for that type.
 *
 * **A real `File`/`Blob` is never put through one of the six zod schemas
 * imported from `@/forms/schemas`.** Those schemas validate a file field as
 * `{ name, size }` (the shape the browser's own pre-check already uses) and,
 * being plain `z.object()`s, zod's own parsing reconstructs a fresh plain
 * object from that shape — so even a real `File` surviving the trip from the
 * browser would have its actual bytes stripped the moment `createAction`
 * validates it. That is why every action that accepts a file takes it as a
 * **separate function parameter** (a `Blob`, with its filename passed
 * alongside rather than trusted off the `Blob` itself — the same split
 * `media.ts`'s `originalName`/`body` already uses) instead of asking the
 * caller to smuggle the real file inside the validated object. This was not
 * spelled out in the brief and is the one call this file had to make.
 */

const GENERIC_SPAM_FAIL = "That did not go through. Reload the page and try again.";

/** Defence in depth: the schema already enforces `max(0)`, but a bot that trips the
 * honeypot should get the same generic message as a failed captcha, not a field
 * error naming "website" — so this is checked before the schema ever sees it. */
function honeypotTripped(input: unknown): boolean {
  const value = (input as { website?: unknown } | null)?.website;
  return typeof value === "string" && value.length > 0;
}

async function ipOrUnknown(): Promise<string> {
  return (await clientIp()) ?? "unknown";
}

/** `null` when allowed, or the message to fail with. */
async function withinRateLimit(name: RateLimitName, ip: string): Promise<string | null> {
  const limit = await consume(name, ip, { isIp: true });
  if (limit.allowed) return null;
  return `Too many attempts from this network. Try again in ${Math.ceil(limit.retryAfter / 60)} minutes.`;
}

/** docs/10 section 3 step 8, closed by Phase 9a's `forms` settings group:
 * every admin notification uses `notificationEmail` when one is set, and
 * falls back to the SMTP "from" address otherwise — still a single address
 * for every form, not a per-form-type map, since nothing has asked for one
 * yet. `null` when neither is configured — the admin email is then simply
 * not sent; the lead itself is already saved by the time this runs. */
async function adminEmailAddress(): Promise<string | null> {
  const [forms, smtp] = await Promise.all([readFormsSettings(), readSmtpSettings()]);
  return forms.notificationEmail ?? smtp?.fromEmail ?? null;
}

/** The provider-aware spam check (docs/10 section 3, D-112), wired into all
 * six forms from one place rather than six — `captchaProvider` and the
 * Turnstile secret both live in the database now, so every call site reads
 * them the same way `adminEmailAddress` above reads its own two settings. */
async function spamCheckOk(data: {
  readonly formToken: string;
  readonly captchaAnswer: string;
}): Promise<boolean> {
  const [forms, integrations] = await Promise.all([
    readFormsSettings(),
    readIntegrationsSettings(),
  ]);
  return verifySpamCheck(
    data.formToken,
    data.captchaAnswer,
    forms.captchaProvider,
    integrations.turnstileSecret,
  );
}

export type UploadedFile = { readonly name: string; readonly blob: Blob };

async function uploadBlob(file: UploadedFile, kind: FileKind): Promise<ReceivedFile | string> {
  const bytes = new Uint8Array(await file.blob.arrayBuffer());
  return (
    uploadProblem({ name: file.name, type: file.blob.type, bytes }, kind) ??
    (await receiveUpload({ name: file.name, type: file.blob.type, bytes }))
  );
}

function isReceivedFile(value: ReceivedFile | string): value is ReceivedFile {
  return typeof value !== "string";
}

/* ── contact ────────────────────────────────────────────────────────────── */

const contactSchemaStrict = contactSchema.strict();

const contactAction = createAction<typeof contactSchemaStrict, null>({
  access: "public",
  schema: contactSchemaStrict,
  handler: async ({ input: data }) => {
    if (!(await spamCheckOk(data))) return fail(GENERIC_SPAM_FAIL);

    const limited = await withinRateLimit("form:contact:ip", await ipOrUnknown());
    if (limited) return fail(limited);

    const created = await createInquiry({
      type: "CONTACT",
      name: data.name,
      email: data.email,
      phone: data.phone || null,
      company: null,
      subject: data.subject,
      service: null,
      message: data.message,
      sourcePath: null,
      ipHash: await clientIpHash(),
      userAgent: await clientUserAgent(),
      attachment: null,
    });
    if (!created.ok) return created;

    await notifyInquiry({
      id: created.data.id,
      type: "CONTACT",
      name: data.name,
      email: data.email,
      phone: data.phone || null,
      company: null,
      subject: data.subject,
      service: null,
      message: data.message,
    });

    return ok(null);
  },
});

export async function submitContact(input: unknown): Promise<Result<null>> {
  if (honeypotTripped(input)) return fail(GENERIC_SPAM_FAIL);
  return contactAction(input);
}

/* ── consultation ──────────────────────────────────────────────────────── */

const consultationSchemaStrict = consultationSchema.strict();

const consultationAction = createAction<typeof consultationSchemaStrict, null>({
  access: "public",
  schema: consultationSchemaStrict,
  handler: async ({ input: data }) => {
    if (!(await spamCheckOk(data))) return fail(GENERIC_SPAM_FAIL);

    const limited = await withinRateLimit("form:consultation:ip", await ipOrUnknown());
    if (limited) return fail(limited);

    const created = await createInquiry({
      type: "CONSULTATION",
      name: data.name,
      email: data.email,
      phone: data.phone,
      company: data.company || null,
      subject: null,
      service: data.service,
      message: data.message,
      sourcePath: null,
      ipHash: await clientIpHash(),
      userAgent: await clientUserAgent(),
      attachment: null,
    });
    if (!created.ok) return created;

    await notifyInquiry({
      id: created.data.id,
      type: "CONSULTATION",
      name: data.name,
      email: data.email,
      phone: data.phone,
      company: data.company || null,
      subject: null,
      service: data.service,
      message: data.message,
    });

    return ok(null);
  },
});

export async function submitConsultation(input: unknown): Promise<Result<null>> {
  if (honeypotTripped(input)) return fail(GENERIC_SPAM_FAIL);
  return consultationAction(input);
}

/* ── quick job demand ──────────────────────────────────────────────────── */

const quickJobDemandSchemaStrict = quickJobDemandSchema.strict();

export async function submitQuickJobDemand(
  input: unknown,
  attachment: UploadedFile | null,
): Promise<Result<null>> {
  if (honeypotTripped(input)) return fail(GENERIC_SPAM_FAIL);

  // Built per call, closing over `attachment` — the one piece of this
  // submission that cannot travel through the zod-validated object (see the
  // module comment above).
  const action = createAction<typeof quickJobDemandSchemaStrict, null>({
    access: "public",
    schema: quickJobDemandSchemaStrict,
    handler: async ({ input: data }) => {
      if (!(await spamCheckOk(data))) return fail(GENERIC_SPAM_FAIL);

      const limited = await withinRateLimit("form:job_order:ip", await ipOrUnknown());
      if (limited) return fail(limited);

      let uploaded: ReceivedFile | null = null;
      if (attachment) {
        const result = await uploadBlob(attachment, "pdf");
        if (!isReceivedFile(result)) return fail(result, { attachment: [result] });
        uploaded = result;
      }

      const created = await createInquiry({
        type: "QUICK_JOB_DEMAND",
        name: data.name,
        email: data.email,
        phone: data.phone,
        company: data.company || null,
        subject: null,
        service: data.service,
        message: data.message,
        sourcePath: null,
        ipHash: await clientIpHash(),
        userAgent: await clientUserAgent(),
        attachment: uploaded,
      });
      if (!created.ok) return created;

      await notifyInquiry({
        id: created.data.id,
        type: "QUICK_JOB_DEMAND",
        name: data.name,
        email: data.email,
        phone: data.phone,
        company: data.company || null,
        subject: null,
        service: data.service,
        message: data.message,
      });

      return ok(null);
    },
  });

  return action(input);
}

/** The fields an `Inquiry` carries, in the order worth showing them —
 * `inquiryAdminEmail` takes a generic list rather than named properties
 * because that list differs per `InquiryType` (docs/10 section 2). */
function inquiryFields(lead: {
  readonly phone: string | null;
  readonly company: string | null;
  readonly subject: string | null;
  readonly service: string | null;
  readonly message: string;
}): { label: string; value: string }[] {
  const fields: { label: string; value: string }[] = [];
  if (lead.phone) fields.push({ label: "Phone", value: lead.phone });
  if (lead.company) fields.push({ label: "Company", value: lead.company });
  if (lead.subject) fields.push({ label: "Subject", value: lead.subject });
  if (lead.service) fields.push({ label: "Service", value: lead.service });
  fields.push({ label: "Message", value: lead.message });
  return fields;
}

/** Shared by all three `Inquiry` forms — the admin notification (if an
 * address is configured) and the submitter's auto-reply. */
async function notifyInquiry(lead: {
  readonly id: string;
  readonly type: InquiryKind;
  readonly name: string;
  readonly email: string;
  readonly phone: string | null;
  readonly company: string | null;
  readonly subject: string | null;
  readonly service: string | null;
  readonly message: string;
}): Promise<void> {
  const adminTo = await adminEmailAddress();
  if (adminTo) {
    await sendMail({
      ...inquiryAdminEmail({
        to: adminTo,
        inquiryId: lead.id,
        kind: lead.type,
        submitterName: lead.name,
        submitterEmail: lead.email,
        fields: inquiryFields(lead),
      }),
      // So staff can hit reply and reach the person who asked, not the
      // agency's own inbox (docs/10 section 4).
      replyTo: lead.email,
    });
  }
  await sendMail(
    inquiryAutoReplyEmail({ to: lead.email, submitterName: lead.name, kind: lead.type }),
  );
}

/* ── quick cv (popup) ──────────────────────────────────────────────────── */

const quickCvSchemaStrict = quickCvSchema.strict();

/**
 * A country the site offers. Until the Countries screen has an entry the flags
 * are the ones typed into the page, which this has no list of, so any passes.
 */
async function isOfferedCountry(name: string): Promise<boolean> {
  const rows = await db.country.findMany({ where: { isVisible: true }, select: { name: true } });
  return rows.length === 0 || rows.some((row) => row.name === name);
}

export async function submitQuickCv(input: unknown, cv: UploadedFile): Promise<Result<null>> {
  if (honeypotTripped(input)) return fail(GENERIC_SPAM_FAIL);

  const action = createAction<typeof quickCvSchemaStrict, null>({
    access: "public",
    schema: quickCvSchemaStrict,
    handler: async ({ input: data }) => {
      if (!(await spamCheckOk(data))) return fail(GENERIC_SPAM_FAIL);

      const limited = await withinRateLimit("form:candidate:ip", await ipOrUnknown());
      if (limited) return fail(limited);

      const preferredCountry = data.preferredCountry || null;
      if (preferredCountry && !(await isOfferedCountry(preferredCountry))) {
        const message = "Choose a country from the list";
        return fail(message, { preferredCountry: [message] });
      }

      const uploaded = await uploadBlob(cv, "cv");
      if (!isReceivedFile(uploaded)) return fail(uploaded, { cv: [uploaded] });

      const created = await createCandidateApplication({
        fullName: data.name,
        phone: data.phone,
        email: data.email,
        position: data.position,
        country: null,
        preferredCountry,
        experience: null,
        message: data.message || null,
        cv: uploaded,
        ipHash: await clientIpHash(),
        source: "cv-popup",
      });
      if (!created.ok) return created;

      await notifyCandidate({
        id: created.data.id,
        fullName: data.name,
        phone: data.phone,
        email: data.email,
        position: data.position,
        country: null,
        experience: null,
      });

      return ok(null);
    },
  });

  return action(input);
}

/* ── candidate cv (full form) ──────────────────────────────────────────── */

const candidateCvSchemaStrict = candidateCvSchema.strict();

export async function submitCandidateCv(input: unknown, cv: UploadedFile): Promise<Result<null>> {
  if (honeypotTripped(input)) return fail(GENERIC_SPAM_FAIL);

  const action = createAction<typeof candidateCvSchemaStrict, null>({
    access: "public",
    schema: candidateCvSchemaStrict,
    handler: async ({ input: data }) => {
      if (!(await spamCheckOk(data))) return fail(GENERIC_SPAM_FAIL);

      const limited = await withinRateLimit("form:candidate:ip", await ipOrUnknown());
      if (limited) return fail(limited);

      const uploaded = await uploadBlob(cv, "cv");
      if (!isReceivedFile(uploaded)) return fail(uploaded, { cv: [uploaded] });

      const created = await createCandidateApplication({
        fullName: data.name,
        phone: data.phone,
        email: data.email,
        position: data.position,
        country: data.country,
        experience: data.experience,
        message: data.message || null,
        cv: uploaded,
        ipHash: await clientIpHash(),
        source: "cv-form",
      });
      if (!created.ok) return created;

      await notifyCandidate({
        id: created.data.id,
        fullName: data.name,
        phone: data.phone,
        email: data.email,
        position: data.position,
        country: data.country,
        experience: data.experience,
      });

      return ok(null);
    },
  });

  return action(input);
}

async function notifyCandidate(lead: {
  readonly id: string;
  readonly fullName: string;
  readonly phone: string;
  readonly email: string;
  readonly position: string;
  readonly country: string | null;
  readonly experience: string | null;
}): Promise<void> {
  const adminTo = await adminEmailAddress();
  if (adminTo) {
    await sendMail({
      ...candidateAdminEmail({
        to: adminTo,
        candidateId: lead.id,
        fullName: lead.fullName,
        phone: lead.phone,
        email: lead.email,
        position: lead.position,
        currentCountry: lead.country,
        experience: lead.experience,
      }),
      replyTo: lead.email,
    });
  }
  await sendMail(
    candidateConfirmEmail({ to: lead.email, fullName: lead.fullName, position: lead.position }),
  );
}

/* ── job order (full form) ─────────────────────────────────────────────── */

const jobOrderSchemaStrict = jobOrderSchema.strict();

const MAX_JOB_ORDER_DOCUMENTS = 3;

export async function submitJobOrder(
  input: unknown,
  documents: readonly UploadedFile[],
): Promise<Result<{ reference: string }>> {
  if (honeypotTripped(input)) return fail(GENERIC_SPAM_FAIL);
  if (documents.length > MAX_JOB_ORDER_DOCUMENTS) return fail("Attach up to three files.");

  const action = createAction<typeof jobOrderSchemaStrict, { reference: string }>({
    access: "public",
    schema: jobOrderSchemaStrict,
    handler: async ({ input: data }) => {
      if (!(await spamCheckOk(data))) return fail(GENERIC_SPAM_FAIL);

      const limited = await withinRateLimit("form:job_order:ip", await ipOrUnknown());
      if (limited) return fail(limited);

      const uploadedDocuments: ReceivedFile[] = [];
      for (const document of documents) {
        const result = await uploadBlob(document, "jobOrder");
        if (!isReceivedFile(result)) return fail(result);
        uploadedDocuments.push(result);
      }

      const conditions: JobOrderConditions = {
        contractPeriod: data.contractPeriod || null,
        workingHours: data.workingHours || null,
        food: data.food || null,
        transport: data.transport || null,
        accommodation: data.accommodation || null,
        insurance: data.insurance || null,
        joiningTicket: data.joiningTicket || null,
        returnTicket: data.returnTicket || null,
        serviceCharges: data.serviceCharges || null,
        recruitmentMode: data.recruitmentMode || null,
        benefits: data.benefits || null,
        sponsor: data.sponsor || null,
        description: data.description || null,
        notes: data.notes || null,
      };

      const orderDate = new Date(data.date);

      const created = await createJobOrder({
        companyName: data.company,
        clientReference: data.reference || null,
        orderDate,
        country: data.country,
        city: data.city || null,
        contactPerson: data.contactPerson,
        email: data.email,
        phone: data.phone,
        rows: data.rows,
        conditions,
        documents: uploadedDocuments,
        ipHash: await clientIpHash(),
      });
      if (!created.ok) return created;

      // Step 5 — the PDF, generated only after the lead itself is already
      // saved. A failure past this point must never cost the lead or be
      // reported back to the submitter as their problem (docs/10 section 3).
      try {
        const pdfItems: JobOrderPdfManpowerItem[] = data.rows.map((row) => ({
          category: row.category,
          profession: row.profession,
          quantity: row.quantity,
          salary: row.salary,
          ageRequirement: row.age || null,
          visaProfession: row.visaProfession || null,
          projectReference: row.projectReference || null,
          tradeTestCentre: row.testCentre || null,
          experience: row.experience || null,
          visaArrangement: row.visaArrangement || null,
          deploymentPeriod: row.deploymentPeriod || null,
          description: row.description || null,
        }));

        const pdfBytes = await generateJobOrderPdf({
          referenceNumber: created.data.referenceNo,
          date: orderDate,
          companyName: data.company,
          clientReference: data.reference || null,
          country: data.country,
          city: data.city || null,
          contactPerson: data.contactPerson,
          email: data.email,
          phone: data.phone,
          items: pdfItems,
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
          },
        });

        // Written directly, not through `uploadProblem`/`receiveUpload` —
        // those validate an *uploaded* file's extension and magic bytes,
        // which is meaningless for bytes this server just generated.
        const pdfPath = `${datePrefix()}/${randomBytes(16).toString("hex")}.pdf`;
        await writeStored("private", pdfPath, pdfBytes);
        await attachJobOrderPdf(created.data.id, {
          path: pdfPath,
          mime: "application/pdf",
          sizeBytes: pdfBytes.byteLength,
          checksum: createHash("sha256").update(pdfBytes).digest("hex"),
        });

        const pdfAttachment = [
          {
            filename: `JobOrder-${created.data.referenceNo}.pdf`,
            content: Buffer.from(pdfBytes),
          },
        ];

        const adminTo = await adminEmailAddress();
        if (adminTo) {
          await sendMail({
            ...jobOrderAdminEmail({
              to: adminTo,
              jobOrderId: created.data.id,
              referenceNumber: created.data.referenceNo,
              companyName: data.company,
              contactPerson: data.contactPerson,
              country: data.country,
              totalQuantity: created.data.totalQuantity,
              itemCount: data.rows.length,
            }),
            attachments: pdfAttachment,
            replyTo: data.email,
          });
        }

        await sendMail({
          ...jobOrderClientEmail({
            to: data.email,
            contactPerson: data.contactPerson,
            companyName: data.company,
            referenceNumber: created.data.referenceNo,
          }),
          attachments: pdfAttachment,
        });
      } catch (error) {
        console.error("[job-order] pdf/email step failed for", created.data.id, error);
      }

      return ok({ reference: created.data.referenceNo });
    },
  });

  return action(input);
}
