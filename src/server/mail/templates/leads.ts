import "server-only";

import { env } from "@/env";
import { wrap } from "@/server/mail/templates/shared";
import type { OutgoingMail } from "@/server/mail/transport";

/**
 * The lead templates — docs/10 section 4's table, minus the two auth ones
 * that already live in `templates/auth.ts`.
 *
 * Same shape as `auth.ts`: text first, the same lines wrapped into HTML
 * second, nothing attached here (a caller that has a PDF or a CV in hand adds
 * it to `OutgoingMail.attachments` itself — these functions only know what
 * their caller tells them). `wrap()` escapes every line it is given, so a
 * lead's own name or message cannot inject markup; nothing in this module
 * is concatenated into HTML any other way.
 *
 * The three "admin" templates take a generic `fields` list rather than a
 * fixed set of named properties, because the fields that are "submitted"
 * differ per inquiry kind (docs/10 section 2) and this module has no
 * dependency on the repositories that know the exact Prisma shape — the
 * caller (the form action / service) decides what is worth showing and in
 * what order.
 */

const AGENCY_NAME = "Mehman Global Services";

function adminLink(path: string): string {
  return `${env.APP_URL}${path}`;
}

/* ── inquiry (contact / consultation / quick job demand) ─────────────────── */

export type InquiryKind = "CONTACT" | "CONSULTATION" | "QUICK_JOB_DEMAND";

function inquiryKindLabel(kind: InquiryKind): string {
  switch (kind) {
    case "CONTACT":
      return "contact message";
    case "CONSULTATION":
      return "free consultation request";
    case "QUICK_JOB_DEMAND":
      return "quick job demand";
  }
}

export type InquiryAdminEmailInput = {
  readonly to: string;
  readonly inquiryId: string;
  readonly kind: InquiryKind;
  readonly submitterName: string;
  readonly submitterEmail: string;
  /** Every submitted field, in display order — e.g. phone, subject, message, company, service type. */
  readonly fields: readonly { readonly label: string; readonly value: string }[];
};

/** To the form's recipient address — all submitted fields plus a link to the admin detail page. */
export function inquiryAdminEmail(input: InquiryAdminEmailInput): OutgoingMail {
  const kindLabel = inquiryKindLabel(input.kind);
  const lines = [
    `A new ${kindLabel} was submitted on the website.`,
    `Name: ${input.submitterName}`,
    `Email: ${input.submitterEmail}`,
    ...input.fields.map((field) => `${field.label}: ${field.value}`),
    `Review and reply from the admin: ${adminLink(`/admin/leads/inquiries/${input.inquiryId}`)}`,
  ];

  return {
    template: "inquiry-admin",
    to: input.to,
    subject: `New ${kindLabel} — ${input.submitterName}`,
    text: lines.join("\n\n"),
    html: wrap(lines),
    payload: { inquiryId: input.inquiryId, kind: input.kind, submitterName: input.submitterName },
    relatedType: "inquiry",
    relatedId: input.inquiryId,
  };
}

export type InquiryAutoReplyEmailInput = {
  readonly to: string;
  readonly submitterName: string;
  readonly kind: InquiryKind;
};

/** To the submitter — a short, generic thanks. No settings-driven contact block exists yet (Phase 9). */
export function inquiryAutoReplyEmail(input: InquiryAutoReplyEmailInput): OutgoingMail {
  const lines = [
    `Hello ${input.submitterName},`,
    `Thank you for reaching out to ${AGENCY_NAME}. We have received your ${inquiryKindLabel(input.kind)}.`,
    "A member of our team will get back to you shortly.",
    `${AGENCY_NAME} · ${env.APP_URL}`,
  ];

  return {
    template: "inquiry-autoreply",
    to: input.to,
    subject: `We received your message — ${AGENCY_NAME}`,
    text: lines.join("\n\n"),
    html: wrap(lines),
    payload: { submitterName: input.submitterName, kind: input.kind },
  };
}

/* ── job order ─────────────────────────────────────────────────────────── */

export type JobOrderAdminEmailInput = {
  readonly to: string;
  readonly jobOrderId: string;
  readonly referenceNumber: string;
  readonly companyName: string;
  readonly contactPerson: string;
  readonly country: string;
  readonly totalQuantity: number;
  readonly itemCount: number;
};

/** To the job-order recipients — summary + "PDF attached" note + admin link. Attach the PDF yourself. */
export function jobOrderAdminEmail(input: JobOrderAdminEmailInput): OutgoingMail {
  const lines = [
    `A new job order was submitted on the website.`,
    `Reference: ${input.referenceNumber}`,
    `Company: ${input.companyName}`,
    `Contact person: ${input.contactPerson}`,
    `Country / deployment sector: ${input.country}`,
    `Professions requested: ${input.itemCount}  ·  Total quantity: ${input.totalQuantity}`,
    "The job order PDF is attached to this message.",
    `Review and reply from the admin: ${adminLink(`/admin/leads/job-orders/${input.jobOrderId}`)}`,
  ];

  return {
    template: "job-order-admin",
    to: input.to,
    subject: `New job order ${input.referenceNumber} — ${input.companyName}`,
    text: lines.join("\n\n"),
    html: wrap(lines),
    payload: {
      jobOrderId: input.jobOrderId,
      referenceNumber: input.referenceNumber,
      companyName: input.companyName,
    },
    relatedType: "job_order",
    relatedId: input.jobOrderId,
  };
}

export type JobOrderClientEmailInput = {
  readonly to: string;
  readonly contactPerson: string;
  readonly companyName: string;
  readonly referenceNumber: string;
};

/** To the employer — reference number + "PDF attached" note. Attach the PDF yourself. */
export function jobOrderClientEmail(input: JobOrderClientEmailInput): OutgoingMail {
  const lines = [
    `Hello ${input.contactPerson},`,
    `Thank you for submitting a job order to ${AGENCY_NAME} on behalf of ${input.companyName}.`,
    `Your reference number is ${input.referenceNumber}. A copy of the job order is attached as a PDF.`,
    "Our team will be in touch to confirm the details.",
    `${AGENCY_NAME} · ${env.APP_URL}`,
  ];

  return {
    template: "job-order-client",
    to: input.to,
    subject: `Your job order ${input.referenceNumber} — ${AGENCY_NAME}`,
    text: lines.join("\n\n"),
    html: wrap(lines),
    payload: { referenceNumber: input.referenceNumber, companyName: input.companyName },
  };
}

/* ── candidate ─────────────────────────────────────────────────────────── */

export type CandidateAdminEmailInput = {
  readonly to: string;
  readonly candidateId: string;
  readonly fullName: string;
  readonly position: string;
  readonly phone: string;
  readonly email: string;
  readonly preferredCountry?: string | null;
  readonly experience?: string | null;
};

/**
 * To HR recipients — candidate summary + admin link. The CV is deliberately
 * **not** attached (docs/10 section 4) — a setting to attach it by default
 * does not exist yet (Phase 9), so this always leaves it off.
 */
export function candidateAdminEmail(input: CandidateAdminEmailInput): OutgoingMail {
  const lines = [
    "A new candidate application was submitted on the website.",
    `Name: ${input.fullName}`,
    `Position: ${input.position}`,
    `Phone: ${input.phone}`,
    `Email: ${input.email}`,
    ...(input.preferredCountry ? [`Preferred country: ${input.preferredCountry}`] : []),
    ...(input.experience ? [`Experience: ${input.experience}`] : []),
    "The CV is stored with the application and is not attached to this email.",
    `Review the application from the admin: ${adminLink(`/admin/leads/candidates/${input.candidateId}`)}`,
  ];

  return {
    template: "candidate-admin",
    to: input.to,
    subject: `New candidate application — ${input.fullName}`,
    text: lines.join("\n\n"),
    html: wrap(lines),
    payload: { candidateId: input.candidateId, fullName: input.fullName, position: input.position },
    relatedType: "candidate",
    relatedId: input.candidateId,
  };
}

export type CandidateConfirmEmailInput = {
  readonly to: string;
  readonly fullName: string;
  readonly position: string;
};

/** To the candidate — confirmation only, no promise of an outcome. */
export function candidateConfirmEmail(input: CandidateConfirmEmailInput): OutgoingMail {
  const lines = [
    `Hello ${input.fullName},`,
    `Thank you for applying to ${AGENCY_NAME} for ${input.position}. We have received your application and CV.`,
    "Our recruitment team reviews every application; we will contact you if there is a suitable opening.",
    `${AGENCY_NAME} · ${env.APP_URL}`,
  ];

  return {
    template: "candidate-confirm",
    to: input.to,
    subject: `We received your application — ${AGENCY_NAME}`,
    text: lines.join("\n\n"),
    html: wrap(lines),
    payload: { fullName: input.fullName, position: input.position },
  };
}

/* ── reply from the lead detail screen (wired up in Phase 8b) ────────────── */

export type LeadReplyEmailInput = {
  readonly to: string;
  readonly leadName: string;
  readonly replyBody: string;
  readonly repliedBy: string;
  readonly relatedType?: string;
  readonly relatedId?: string;
};

/** An admin-written reply, sent from a lead's detail page. */
export function leadReplyEmail(input: LeadReplyEmailInput): OutgoingMail {
  const lines = [
    `Hello ${input.leadName},`,
    input.replyBody,
    `— ${input.repliedBy}, ${AGENCY_NAME}`,
  ];

  return {
    template: "lead-reply",
    to: input.to,
    subject: `A reply from ${AGENCY_NAME}`,
    text: lines.join("\n\n"),
    html: wrap(lines),
    payload: { leadName: input.leadName, repliedBy: input.repliedBy },
    ...(input.relatedType ? { relatedType: input.relatedType } : {}),
    ...(input.relatedId ? { relatedId: input.relatedId } : {}),
  };
}
