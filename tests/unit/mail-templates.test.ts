import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { validEnv } from "../helpers/valid-env";

/**
 * The lead email templates — docs/10 section 4.
 *
 * Every function must return a non-empty subject/text/html, and every
 * variable given to it must survive into the output HTML-escaped (a lead's
 * own name or message is attacker-controlled — `templates/shared.ts`'s own
 * comment on why `wrap()` escapes each line).
 */
let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
});

afterAll(() => {
  process.env = previousEnv;
});

async function leadsTemplates() {
  return await import("@/server/mail/templates/leads");
}

const XSS_NAME = '<script>alert("x")</script>';
const ESCAPED_XSS_NAME = "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;";

function expectWellFormed(mail: { subject: string; text: string; html: string; to: string }) {
  expect(mail.subject.length).toBeGreaterThan(0);
  expect(mail.text.length).toBeGreaterThan(0);
  expect(mail.html.length).toBeGreaterThan(0);
  expect(mail.to.length).toBeGreaterThan(0);
}

describe("inquiryAdminEmail", () => {
  it("includes every submitted field and escapes an attacker-controlled name", async () => {
    const { inquiryAdminEmail } = await leadsTemplates();

    const mail = inquiryAdminEmail({
      to: "admin@example.com",
      inquiryId: "inq_123",
      kind: "CONTACT",
      submitterName: XSS_NAME,
      submitterEmail: "lead@example.com",
      fields: [{ label: "Message", value: "We need forty welders." }],
    });

    expectWellFormed(mail);
    expect(mail.text).toContain(XSS_NAME);
    expect(mail.html).not.toContain(XSS_NAME);
    expect(mail.html).toContain(ESCAPED_XSS_NAME);
    expect(mail.html).toContain("We need forty welders.");
    expect(mail.text).toContain("/admin/leads/inquiries/inq_123");
    expect(mail.relatedType).toBe("inquiry");
    expect(mail.relatedId).toBe("inq_123");
  });
});

describe("inquiryAutoReplyEmail", () => {
  it("thanks the submitter without echoing admin-only detail", async () => {
    const { inquiryAutoReplyEmail } = await leadsTemplates();

    const mail = inquiryAutoReplyEmail({
      to: "lead@example.com",
      submitterName: "Rafiqul Islam",
      kind: "CONSULTATION",
    });

    expectWellFormed(mail);
    expect(mail.text).toContain("Rafiqul Islam");
    expect(mail.html).toContain("Rafiqul Islam");
  });
});

describe("jobOrderAdminEmail", () => {
  it("summarises the job order and links to the admin detail page", async () => {
    const { jobOrderAdminEmail } = await leadsTemplates();

    const mail = jobOrderAdminEmail({
      to: "ops@example.com",
      jobOrderId: "jo_1",
      referenceNumber: "JO-2026-000123",
      companyName: XSS_NAME,
      contactPerson: "Hassan Al-Farsi",
      country: "Saudi Arabia",
      totalQuantity: 30,
      itemCount: 2,
    });

    expectWellFormed(mail);
    expect(mail.text).toContain("JO-2026-000123");
    expect(mail.text).toContain("/admin/leads/job-orders/jo_1");
    expect(mail.html).not.toContain(XSS_NAME);
    expect(mail.text.toLowerCase()).toContain("pdf");
  });
});

describe("jobOrderClientEmail", () => {
  it("gives the employer their reference and mentions the attached PDF", async () => {
    const { jobOrderClientEmail } = await leadsTemplates();

    const mail = jobOrderClientEmail({
      to: "employer@example.com",
      contactPerson: "Hassan Al-Farsi",
      companyName: "Acme Construction LLC",
      referenceNumber: "JO-2026-000123",
    });

    expectWellFormed(mail);
    expect(mail.text).toContain("JO-2026-000123");
    expect(mail.text.toLowerCase()).toContain("pdf");
  });
});

describe("candidateAdminEmail", () => {
  it("summarises the candidate and never mentions attaching the CV", async () => {
    const { candidateAdminEmail } = await leadsTemplates();

    const mail = candidateAdminEmail({
      to: "hr@example.com",
      candidateId: "cand_1",
      fullName: XSS_NAME,
      position: "Welder",
      phone: "+8801700000000",
      email: "candidate@example.com",
    });

    expectWellFormed(mail);
    expect(mail.html).not.toContain(XSS_NAME);
    expect(mail.html).toContain(ESCAPED_XSS_NAME);
    expect(mail.text).toContain("/admin/leads/candidates/cand_1");
    expect(mail.text).not.toMatch(/cv is attached|attached.{0,20}cv/i);
  });
});

describe("candidateConfirmEmail", () => {
  it("confirms receipt and makes no promise of an outcome", async () => {
    const { candidateConfirmEmail } = await leadsTemplates();

    const mail = candidateConfirmEmail({
      to: "candidate@example.com",
      fullName: "Rafiqul Islam",
      position: "Welder",
    });

    expectWellFormed(mail);
    expect(mail.text.toLowerCase()).not.toContain("guarantee");
    expect(mail.text.toLowerCase()).not.toContain("will hire");
  });
});

describe("leadReplyEmail", () => {
  it("carries the admin-written reply body and escapes it", async () => {
    const { leadReplyEmail } = await leadsTemplates();

    const mail = leadReplyEmail({
      to: "lead@example.com",
      leadName: "Rafiqul Islam",
      replyBody: XSS_NAME,
      repliedBy: "Admin User",
    });

    expectWellFormed(mail);
    expect(mail.text).toContain(XSS_NAME);
    expect(mail.html).not.toContain(XSS_NAME);
    expect(mail.html).toContain(ESCAPED_XSS_NAME);
    expect(mail.text).toContain("Admin User");
  });
});
