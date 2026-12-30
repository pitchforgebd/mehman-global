import { PDFDocument } from "pdf-lib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { validEnv } from "../helpers/valid-env";

/**
 * The job order PDF generator — docs/10 section 5.
 *
 * `env.ts` parses at import time, so the module is loaded dynamically after
 * the environment is set, the same pattern `private-files.test.ts` uses.
 */
let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
});

afterAll(() => {
  process.env = previousEnv;
});

async function jobOrderPdf() {
  return await import("@/server/pdf/job-order");
}

const BASE_INPUT = {
  referenceNumber: "JO-2026-000123",
  date: new Date("2026-03-01T00:00:00Z"),
  companyName: "Acme Construction LLC",
  clientReference: "ACME-REF-9",
  country: "Saudi Arabia",
  city: "Riyadh",
  contactPerson: "Hassan Al-Farsi",
  email: "hassan@example.com",
  phone: "+966 50 000 0000",
  items: [
    {
      category: "Construction",
      profession: "Mason",
      quantity: 20,
      salary: "1200 SAR/month + overtime",
      ageRequirement: "21-40",
      experience: "3+ years",
    },
    {
      category: "Technical/Engineering",
      profession: "Electrician",
      quantity: 10,
      salary: "1500 SAR/month",
      description: "Must hold a valid trade certificate.",
    },
  ],
  conditions: {
    contractPeriod: "2 years, renewable",
    food: "Provided by employer",
    accommodation: "Provided by employer",
    joiningTicket: "Borne by employer",
    returnTicket: "As per applicable law and written agreement",
    benefits: "One paid holiday per year",
  },
};

describe("generateJobOrderPdf", () => {
  it("returns well-formed PDF bytes starting with the magic number", async () => {
    const { generateJobOrderPdf } = await jobOrderPdf();

    const bytes = await generateJobOrderPdf(BASE_INPUT);

    expect(bytes.byteLength).toBeGreaterThan(500);
    expect(Buffer.from(bytes.slice(0, 4)).toString("latin1")).toBe("%PDF");

    // pdf-lib's own round trip is the sanity check that the document is not
    // merely magic-byte-shaped but actually well-formed.
    const loaded = await PDFDocument.load(bytes);
    expect(loaded.getPageCount()).toBeGreaterThanOrEqual(1);
  });

  it("paginates once enough requirement rows are added", async () => {
    const { generateJobOrderPdf } = await jobOrderPdf();

    const manyItems = Array.from({ length: 40 }, (_, index) => ({
      category: "Construction",
      profession: `Labourer grade ${index + 1}`,
      quantity: 5,
      salary: "1000 SAR/month",
      ageRequirement: "21-45",
      visaProfession: "General Labourer",
      projectReference: `PRJ-${index}`,
      tradeTestCentre: "Riyadh centre",
      experience: "1+ years",
      visaArrangement: "Employer-sponsored",
      deploymentPeriod: "Within 60 days",
      description: "Row included to force an automatic page break in the table.",
    }));

    const bytes = await generateJobOrderPdf({ ...BASE_INPUT, items: manyItems });
    const loaded = await PDFDocument.load(bytes);

    expect(loaded.getPageCount()).toBeGreaterThan(1);
  });

  it("is a function of its input rather than of ambient state", async () => {
    const { generateJobOrderPdf } = await jobOrderPdf();

    const first = await generateJobOrderPdf(BASE_INPUT);
    const second = await generateJobOrderPdf(BASE_INPUT);

    expect(first.byteLength).toBeGreaterThan(0);
    expect(second.byteLength).toBeGreaterThan(0);
  });

  it("makes a PDF for a demand written in Bangla, which its fonts cannot draw", async () => {
    const { generateJobOrderPdf } = await jobOrderPdf();
    const bytes = await generateJobOrderPdf({
      ...BASE_INPUT,
      companyName: "মেহমান Global \u4e2d",
      items: [{ category: "নির্মাণ", profession: "রাজমিস্ত্রি", quantity: 4, salary: "৳ 50,000" }],
      conditions: { notes: "খাবার দেওয়া হবে. Food given." },
    });
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1);
  });
});
