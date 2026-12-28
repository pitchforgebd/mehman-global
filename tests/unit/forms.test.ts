import { describe, expect, it } from "vitest";

import { deploymentCountryChoices, preferredCountryChoices, tradeChoices } from "@/forms/choices";
import {
  candidateCvSchema,
  consultationSchema,
  MAX_FILE_BYTES,
  contactSchema,
  fileProblem,
  jobOrderSchema,
  jobOrderStep2Schema,
  experienceText,
  quickJobDemandSchema,
  totalQuantity,
} from "@/forms/schemas";

/**
 * The form contracts — docs/10 section 2.
 *
 * Phase 8's Server Actions will parse with these same objects, so what they
 * accept and reject now is what the server will accept and reject then.
 */
const person = {
  name: "Rafiqul Islam",
  email: "rafiq@example.com",
  phone: "+880 1700 000000",
  formToken: "test-token",
  captchaAnswer: "7",
};

const cv = [{ name: "cv.pdf", size: 120_000 }];

const good = {
  contact: { ...person, subject: "Welders", message: "We need forty welders.", consent: true },
  consultation: {
    ...person,
    service: "Overseas recruitment",
    message: "Forty welders for March.",
    consent: true,
  },
  quickJob: {
    ...person,
    service: "Local recruitment",
    message: "Two electricians needed.",
    consent: true,
  },
  candidate: {
    ...person,
    position: "Plumbing",
    years: "4",
    preferredCountry: "Oman",
    cv,
    consent: true,
  },
  jobOrder: {
    company: "Al Noor Contracting",
    date: "2026-11-26",
    country: "Saudi Arabia",
    contactPerson: person.name,
    email: person.email,
    phone: person.phone,
    rows: [{ category: "Construction", profession: "Welder", quantity: 4, salary: "SAR 1800" }],
    consent: true,
    formToken: person.formToken,
    captchaAnswer: person.captchaAnswer,
  },
};

const cases = [
  ["contact", contactSchema, ["name", "email", "subject", "message", "consent"]],
  ["consultation", consultationSchema, ["name", "email", "phone", "service", "message", "consent"]],
  ["quickJob", quickJobDemandSchema, ["name", "phone", "email", "service", "message", "consent"]],
  ["candidate", candidateCvSchema, ["name", "phone", "email", "position", "cv", "consent"]],
  [
    "jobOrder",
    jobOrderSchema,
    ["company", "date", "country", "contactPerson", "email", "phone", "rows", "consent"],
  ],
] as const;

describe.each(cases)("%s form", (key, schema, required) => {
  it("accepts a complete payload", () => {
    const result = schema.safeParse(good[key]);
    expect(result.success, result.success ? "" : JSON.stringify(result.error.issues)).toBe(true);
  });

  it.each(required)("requires %s", (field) => {
    const payload: Record<string, unknown> = { ...good[key] };
    delete payload[field];
    expect(schema.safeParse(payload).success).toBe(false);
  });
});

describe("shared rules", () => {
  it("rejects an unticked consent box", () => {
    expect(contactSchema.safeParse({ ...good.contact, consent: false }).success).toBe(false);
  });

  it("rejects a filled honeypot", () => {
    expect(contactSchema.safeParse({ ...good.contact, website: "spam.example" }).success).toBe(
      false,
    );
  });

  it("trims and lowercases the email", () => {
    const parsed = contactSchema.parse({ ...good.contact, email: "  Rafiq@Example.COM " });
    expect(parsed.email).toBe("rafiq@example.com");
  });

  it("rejects letters in a phone number", () => {
    expect(consultationSchema.safeParse({ ...good.consultation, phone: "call me" }).success).toBe(
      false,
    );
  });
});

describe("attachments", () => {
  const file = (name: string, size = 1000) => ({ name, size });

  it.each(["cv.pdf", "CV.DOCX", "my.old.cv.doc", "scan.JPG", "cv.png"])(
    "accepts %s as a CV",
    (name) => {
      expect(fileProblem(file(name), "cv")).toBeNull();
    },
  );

  it.each([
    ["cv.exe", 1000],
    ["cv.pdf.html", 1000],
    ["cv", 1000],
    ["cv.pdf", 0],
    ["cv.pdf", MAX_FILE_BYTES + 1],
  ])("rejects %s of %s bytes", (name, size) => {
    expect(fileProblem(file(name, size), "cv")).not.toBeNull();
  });

  it("takes exactly one CV", () => {
    const two = [file("a.pdf"), file("b.pdf")];
    expect(candidateCvSchema.safeParse({ ...good.candidate, cv: two }).success).toBe(false);
    expect(candidateCvSchema.safeParse({ ...good.candidate, cv: [] }).success).toBe(false);
  });

  it("makes the job demand attachment optional but PDF only", () => {
    expect(quickJobDemandSchema.safeParse(good.quickJob).success).toBe(true);
    const photo = { ...good.quickJob, attachment: [file("site.png")] };
    expect(quickJobDemandSchema.safeParse(photo).success).toBe(false);
  });
});

describe("job order rows", () => {
  const row = { category: "Construction", profession: "Mason", salary: "SAR 1500" };

  it("needs at least one and at most thirty", () => {
    expect(jobOrderStep2Schema.safeParse({ rows: [] }).success).toBe(false);
    const many = Array.from({ length: 31 }, () => ({ ...row, quantity: 1 }));
    expect(jobOrderStep2Schema.safeParse({ rows: many }).success).toBe(false);
  });

  it("accepts optional dropdowns left on their blank placeholder", () => {
    // What an untouched <select> actually submits.
    const blank = { age: "", experience: "", visaArrangement: "", deploymentPeriod: "" };
    const result = jobOrderStep2Schema.safeParse({ rows: [{ ...row, quantity: 1, ...blank }] });
    expect(result.success).toBe(true);
  });

  it.each([0, -1, 1.5, 5001, Number.NaN])("rejects a quantity of %s", (quantity) => {
    expect(jobOrderStep2Schema.safeParse({ rows: [{ ...row, quantity }] }).success).toBe(false);
  });

  it("totals the headcount, treating a blank row as zero", () => {
    expect(totalQuantity([{ quantity: 4 }, { quantity: 6 }, { quantity: Number.NaN }])).toBe(10);
  });
});

describe("the CV form's optional answers", () => {
  it("takes an application with neither years nor a country", () => {
    const rest: Record<string, unknown> = { ...good.candidate };
    delete rest["years"];
    delete rest["preferredCountry"];
    expect(candidateCvSchema.safeParse(rest).success).toBe(true);
    expect(candidateCvSchema.safeParse({ ...rest, years: "" }).success).toBe(true);
  });

  it.each(["-1", "61", "2.5", "ten"])("refuses %s years", (years) => {
    expect(candidateCvSchema.safeParse({ ...good.candidate, years }).success).toBe(false);
  });

  it("stores the years as words", () => {
    expect([experienceText("1"), experienceText("07"), experienceText("0")]).toEqual([
      "1 year",
      "7 years",
      "0 years",
    ]);
    expect(experienceText("")).toBeNull();
  });
});

describe("a job demand", () => {
  it("needs only a trade and a headcount in each row", () => {
    const rows = [{ profession: "Welder, 6G", quantity: 40 }];
    expect(jobOrderSchema.safeParse({ ...good.jobOrder, rows }).success).toBe(true);
    expect(
      jobOrderSchema.safeParse({ ...good.jobOrder, rows: [{ profession: "Welder", quantity: 0 }] })
        .success,
    ).toBe(false);
  });

  it("takes the added answers, and an order without them", () => {
    const added = {
      testCriteria: "6G plate",
      stagedDepartures: "Acceptable",
      neededBy: "2027-03-01",
      overtime: "1.5 times",
    };
    expect(jobOrderSchema.safeParse({ ...good.jobOrder, ...added }).success).toBe(true);
    expect(jobOrderSchema.safeParse({ ...good.jobOrder, neededBy: "" }).success).toBe(true);
    expect(jobOrderSchema.safeParse({ ...good.jobOrder, neededBy: "soon" }).success).toBe(false);
  });
});

describe("the lists a form offers", () => {
  it("come from the dashboard, always with a way out", () => {
    expect(tradeChoices(["Welding", "Drivers"])).toEqual(["Welding", "Drivers", "Other"]);
    expect(tradeChoices([])).toContain("Plumbing");
    expect(deploymentCountryChoices(["Oman"])).toEqual(["Oman", "Other"]);
    expect(preferredCountryChoices(["Oman"])).toEqual(["Oman"]);
    expect(preferredCountryChoices([])).toContain("Malaysia");
  });
});
