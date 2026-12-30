import { z } from "zod";

/**
 * The form contracts — docs/10 section 2.
 *
 * Written once and used twice: the browser validates with them now, and
 * Phase 8's Server Actions validate with the same objects. That matters
 * because client validation is a convenience and server validation is the
 * real one — if they are two separate definitions, they drift, and the drift
 * is always in the direction of the server accepting something the form said
 * was fine.
 *
 * Strings are trimmed and bounded. Every form carries a consent checkbox,
 * because every one of them collects personal data.
 */
const name = z.string().trim().min(2, "Enter your full name").max(120);
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));

/** Loose on purpose: international numbers are written a dozen ways. */
const phone = z
  .string()
  .trim()
  .min(6, "Enter a phone number")
  .max(20)
  .regex(/^[+(\d][\d\s().-]*$/, "Use digits, spaces, brackets, + or -");

const consent = z.boolean().refine((value) => value, "Please agree before sending this");

/**
 * Anti-spam fields every form carries — docs/10 section 3.
 *
 * `website` is the honeypot and must stay empty. `formToken` is the signed
 * value `issueFormTokenAction` hands the form on mount — it carries both the
 * time-trap and the expected captcha answer (`@/server/security/anti-spam`)
 * and is opaque to the browser, which only ever echoes it back.
 * `captchaAnswer` is what the visitor typed for the question that came with
 * it.
 */
const antiSpam = {
  website: z.string().max(0, "This field must be left empty").optional(),
  formToken: z.string().min(1, "Reload the page and try again"),
  captchaAnswer: z.string().trim().min(1, "Answer the question above").max(10),
};

/**
 * Attachments — docs/10 section 2.
 *
 * Size and extension are checked in the browser so a mistake is caught before
 * anyone waits on an upload. Neither is proof of what a file is: Phase 8
 * re-checks both on the server and reads the magic bytes.
 */
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export const FILE_KINDS = {
  cv: {
    extensions: ["pdf", "doc", "docx", "jpg", "jpeg", "png"],
    label: "PDF, DOC, DOCX, JPG or PNG",
  },
  pdf: { extensions: ["pdf"], label: "PDF" },
  jobOrder: {
    extensions: ["pdf", "doc", "docx", "jpg", "jpeg", "png"],
    label: "PDF, DOC, DOCX, JPG or PNG",
  },
} as const;

export type FileKind = keyof typeof FILE_KINDS;
export type FileMeta = { name: string; size: number };

/** Why a file is not acceptable, or null when it is. */
export function fileProblem(file: FileMeta, kind: FileKind): string | null {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const { extensions, label } = FILE_KINDS[kind];

  if (!(extensions as readonly string[]).includes(extension)) {
    return `${file.name} is not a ${label} file`;
  }
  if (file.size === 0) return `${file.name} is empty`;
  if (file.size > MAX_FILE_BYTES) return `${file.name} is larger than 5 MB`;
  return null;
}

function attachment(kind: FileKind) {
  return z.object({ name: z.string(), size: z.number() }).superRefine((file, ctx) => {
    const problem = fileProblem(file, kind);
    if (problem) ctx.addIssue({ code: "custom", message: problem });
  });
}

const requiredCv = z
  .array(attachment("cv"), { message: "Attach your CV" })
  .min(1, "Attach your CV")
  .max(1, "Attach one file");

export const contactSchema = z.object({
  name,
  email,
  phone: phone.optional().or(z.literal("")),
  subject: z.string().trim().min(2, "Enter a subject").max(200),
  message: z.string().trim().min(10, "Tell us a little more").max(5000),
  consent,
  ...antiSpam,
});

// Deliberately not admin-editable (Phase 9a). These arrays are both the
// dropdown options and the `z.enum(...)` the client and server validate
// against — making them dynamic would make form validation itself dynamic,
// which is a materially bigger and riskier change than anything else in that
// phase. Phase 9a's popup *text* (titles/descriptions) is settings-driven;
// these lists are not, and that is a scope decision, not an oversight.
export const SERVICE_TYPES = [
  "Overseas recruitment",
  "Local recruitment",
  "Construction manpower solutions",
  "Hospitality and facility management",
  "Assessment and testing",
  "Executive search",
  "Other",
] as const;

export const consultationSchema = z.object({
  name,
  company: z.string().trim().max(120).optional().or(z.literal("")),
  email,
  phone,
  service: z.enum(SERVICE_TYPES, { message: "Choose a service" }),
  message: z.string().trim().min(10, "Tell us the trades and headcount").max(5000),
  consent,
  ...antiSpam,
});

export const quickJobDemandSchema = z.object({
  name,
  phone,
  email,
  company: z.string().trim().max(120).optional().or(z.literal("")),
  service: z.enum(SERVICE_TYPES, { message: "Choose a service" }),
  message: z.string().trim().min(10, "Tell us what you need").max(5000),
  attachment: z.array(attachment("pdf")).max(1, "Attach one file").optional(),
  consent,
  ...antiSpam,
});

export const POSITIONS = [
  "Construction and civil",
  "Welding and fabrication",
  "Electrical and MEP",
  "HVAC and refrigeration",
  "Plumbing",
  "Scaffolding",
  "Steel fixing, masonry, carpentry",
  "Facility management and cleaning",
  "Hospitality and catering",
  "Security services",
  "Driver, logistics, warehouse",
  "IT and computer",
  "Healthcare",
  "Other",
] as const;

export const EXPERIENCE = [
  "No experience",
  "Less than 1 year",
  "1 to 3 years",
  "3 to 5 years",
  "5 to 10 years",
  "More than 10 years",
] as const;

/**
 * The CV form, the same one on its page and in the popup (D-169).
 *
 * `position` and `preferredCountry` are plain strings because their lists come
 * from the dashboard; the Server Action checks both against those lists.
 */
export const candidateCvSchema = z.object({
  name,
  phone,
  email,
  position: z.string().trim().min(1, "Choose your trade").max(80),
  years: z
    .string()
    .trim()
    .regex(/^([0-5]?\d|60)?$/, "Enter whole years, up to 60")
    .optional(),
  preferredCountry: z.string().trim().max(60).optional().or(z.literal("")),
  message: z.string().trim().max(2000).optional().or(z.literal("")),
  cv: requiredCv,
  /** Where it was opened, for the dashboard. */
  source: z.enum(["cv-form", "cv-popup"]).optional(),
  consent,
  ...antiSpam,
});

/** How the years are stored: "1 year", "7 years", or nothing. */
export function experienceText(years: string | undefined): string | null {
  if (!years) return null;
  const count = Number(years);
  return `${count} ${count === 1 ? "year" : "years"}`;
}

/* ── Job order, the long one — docs/10 section 2 ──────────────────────────── */

export const DEPLOYMENT_COUNTRIES = [
  "Saudi Arabia",
  "United Arab Emirates",
  "Qatar",
  "Kuwait",
  "Oman",
  "Bahrain",
  "Malaysia",
  "Other",
] as const;

export const CATEGORIES = [
  "Construction",
  "Technical and engineering",
  "Oil and gas",
  "Facility management and cleaning",
  "Hospitality and catering",
  "Logistics and warehouse",
  "Security services",
  "Healthcare",
  "IT and computer",
  "Other",
] as const;

export const AGE_RANGES = ["18 to 25", "25 to 35", "35 to 45", "45 and above", "Any"] as const;

export const VISA_ARRANGEMENTS = [
  "Employer provides the visa",
  "Visa already available",
  "Work permit in process",
  "To be discussed",
] as const;

export const DEPLOYMENT_PERIODS = [
  "Within 1 month",
  "1 to 3 months",
  "3 to 6 months",
  "To be confirmed",
] as const;

export const STAGED_DEPARTURES = ["Acceptable", "One departure only", "To discuss"] as const;

export const jobOrderStep1Schema = z.object({
  company: z.string().trim().min(2, "Enter the company name").max(160),
  reference: z.string().trim().max(60).optional().or(z.literal("")),
  date: z.string().min(1, "Choose a date"),
  /** From the Countries screen; the Server Action checks it against that list. */
  country: z.string().trim().min(1, "Choose a country").max(60),
  city: z.string().trim().max(120).optional().or(z.literal("")),
  contactPerson: name,
  email,
  phone,
});

/**
 * A dropdown that may be left blank. An untouched `<select>` submits `""`, not
 * `undefined`, so `.optional()` alone rejects exactly the person who skipped it.
 */
function optionalChoice<const T extends readonly [string, ...string[]]>(values: T) {
  return z.union([z.enum(values), z.literal("")]).optional();
}

export const manpowerRowSchema = z.object({
  category: optionalChoice(CATEGORIES),
  profession: z.string().trim().min(2, "Enter the trade").max(120),
  /**
   * A plain number, not `z.coerce`: coercion makes the schema's input and
   * output types differ, and `useForm` then cannot agree with its own
   * resolver about which one it holds. The field registers with
   * `valueAsNumber` instead, which is where the string actually arrives.
   */
  quantity: z
    .number({ message: "Enter a number" })
    .int("Whole numbers only")
    .min(1, "At least one")
    .max(5000, "That is more than we can process in one demand"),
  salary: z.string().trim().max(120).optional().or(z.literal("")),
  age: optionalChoice(AGE_RANGES),
  visaProfession: z.string().trim().max(120).optional().or(z.literal("")),
  projectReference: z.string().trim().max(60).optional().or(z.literal("")),
  testCentre: z.string().trim().max(120).optional().or(z.literal("")),
  experience: optionalChoice(EXPERIENCE),
  visaArrangement: optionalChoice(VISA_ARRANGEMENTS),
  deploymentPeriod: optionalChoice(DEPLOYMENT_PERIODS),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const jobOrderStep2Schema = z.object({
  rows: z.array(manpowerRowSchema).min(1, "Add at least one trade").max(30),
  testCriteria: z.string().trim().max(1000).optional().or(z.literal("")),
  stagedDepartures: optionalChoice(STAGED_DEPARTURES),
  neededBy: z.union([z.iso.date("Choose a date"), z.literal("")]).optional(),
});

/**
 * Step three is dropdowns with a way out. The wording for who bears a cost is
 * deliberately careful: an agency form must not offer "the candidate pays" as
 * though that were always allowed.
 */
const OTHER = "Other, see additional terms";
const BY_EMPLOYER = "Provided by employer";
const BY_LAW = "As per applicable law and written agreement";
const BY_CANDIDATE = "Borne by candidate only where lawful";

export const CONDITIONS = {
  contractPeriod: ["1 year", "2 years", "3 years", "Project based", OTHER],
  workingHours: ["8 hours, 6 days a week", "10 hours, 6 days a week", BY_LAW, OTHER],
  food: [BY_EMPLOYER, "Food allowance", BY_CANDIDATE, OTHER],
  transport: [BY_EMPLOYER, "Transport allowance", BY_CANDIDATE, OTHER],
  accommodation: [BY_EMPLOYER, "Accommodation allowance", BY_CANDIDATE, OTHER],
  insurance: [BY_EMPLOYER, BY_LAW, OTHER],
  joiningTicket: [BY_EMPLOYER, BY_CANDIDATE, OTHER],
  returnTicket: [BY_EMPLOYER, BY_LAW, BY_CANDIDATE, OTHER],
  serviceCharges: ["Paid by employer", BY_LAW, BY_CANDIDATE, OTHER],
  recruitmentMode: ["Interview in person", "Online interview", "Trade test", "CV selection", OTHER],
} as const;

export const jobOrderStep3Schema = z.object({
  contractPeriod: optionalChoice(CONDITIONS.contractPeriod),
  workingHours: optionalChoice(CONDITIONS.workingHours),
  overtime: z.string().trim().max(200, "Keep this to 200 characters").optional().or(z.literal("")),
  food: optionalChoice(CONDITIONS.food),
  transport: optionalChoice(CONDITIONS.transport),
  accommodation: optionalChoice(CONDITIONS.accommodation),
  insurance: optionalChoice(CONDITIONS.insurance),
  joiningTicket: optionalChoice(CONDITIONS.joiningTicket),
  returnTicket: optionalChoice(CONDITIONS.returnTicket),
  serviceCharges: optionalChoice(CONDITIONS.serviceCharges),
  recruitmentMode: optionalChoice(CONDITIONS.recruitmentMode),
  benefits: z.string().trim().max(500, "Keep this to 500 characters").optional().or(z.literal("")),
  sponsor: z.string().trim().max(200, "Keep this to 200 characters").optional().or(z.literal("")),
  description: z
    .string()
    .trim()
    .max(2000, "Keep this to 2000 characters")
    .optional()
    .or(z.literal("")),
  notes: z.string().trim().max(2000, "Keep this to 2000 characters").optional().or(z.literal("")),
});

export const jobOrderStep5Schema = z.object({ consent, ...antiSpam });

/** The whole thing, which is what the Server Action will parse in Phase 8. */
export const jobOrderSchema = jobOrderStep1Schema
  .extend(jobOrderStep2Schema.shape)
  .extend(jobOrderStep3Schema.shape)
  .extend(jobOrderStep5Schema.shape);

export type ContactValues = z.infer<typeof contactSchema>;
export type ConsultationValues = z.infer<typeof consultationSchema>;
export type QuickJobDemandValues = z.infer<typeof quickJobDemandSchema>;
export type CandidateCvValues = z.infer<typeof candidateCvSchema>;
export type JobOrderValues = z.infer<typeof jobOrderSchema>;
export type ManpowerRow = z.infer<typeof manpowerRowSchema>;

/** Total headcount, computed the same way on both sides — docs/10 section 2. */
export function totalQuantity(rows: { quantity: number }[]): number {
  return rows.reduce((sum, row) => sum + (Number(row.quantity) || 0), 0);
}
