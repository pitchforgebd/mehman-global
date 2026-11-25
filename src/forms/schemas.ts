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
  .regex(/^[+\d][\d\s().-]*$/, "Use digits, spaces, brackets, + or -");

const consent = z.boolean().refine((value) => value, "Please agree before sending this");

/**
 * Anti-spam fields every form carries — docs/10 section 3.
 *
 * The honeypot must stay empty and the timestamp is issued when the form
 * renders. Both are checked on the server in Phase 8; they are declared here
 * so the browser sends them and the shape is settled now.
 */
const antiSpam = {
  website: z.string().max(0, "This field must be left empty").optional(),
  issuedAt: z.string().optional(),
};

export const contactSchema = z.object({
  name,
  email,
  phone: phone.optional().or(z.literal("")),
  subject: z.string().trim().min(2, "Enter a subject").max(200),
  message: z.string().trim().min(10, "Tell us a little more").max(5000),
  consent,
  ...antiSpam,
});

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

export const quickCvSchema = z.object({
  name,
  phone,
  email,
  position: z.enum(POSITIONS, { message: "Choose a position" }),
  message: z.string().trim().max(2000).optional().or(z.literal("")),
  consent,
  ...antiSpam,
});

export const COUNTRIES = [
  "Bangladesh",
  "Saudi Arabia",
  "United Arab Emirates",
  "Qatar",
  "Kuwait",
  "Oman",
  "Bahrain",
  "Malaysia",
  "Other",
] as const;

export const candidateCvSchema = z.object({
  name,
  phone,
  email,
  position: z.enum(POSITIONS, { message: "Choose a position" }),
  country: z.enum(COUNTRIES, { message: "Choose where you are now" }),
  experience: z.enum(EXPERIENCE, { message: "Choose your experience" }),
  message: z.string().trim().max(2000).optional().or(z.literal("")),
  consent,
  ...antiSpam,
});

/* ── Job order, the long one — docs/10 section 2 ──────────────────────────── */

export const DEPLOYMENT_COUNTRIES = [
  "Saudi Arabia",
  "United Arab Emirates",
  "Qatar",
  "Kuwait",
  "Oman",
  "Bahrain",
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

export const jobOrderStep1Schema = z.object({
  company: z.string().trim().min(2, "Enter the company name").max(160),
  reference: z.string().trim().max(60).optional().or(z.literal("")),
  date: z.string().min(1, "Choose a date"),
  country: z.enum(DEPLOYMENT_COUNTRIES, { message: "Choose a country" }),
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
  category: z.enum(CATEGORIES, { message: "Choose a category" }),
  profession: z.string().trim().min(2, "Enter the profession").max(120),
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
  salary: z.string().trim().min(1, "State the salary and allowances").max(200),
  age: optionalChoice(AGE_RANGES),
  visaProfession: z.string().trim().max(120).optional().or(z.literal("")),
  experience: optionalChoice(EXPERIENCE),
  visaArrangement: optionalChoice(VISA_ARRANGEMENTS),
  deploymentPeriod: optionalChoice(DEPLOYMENT_PERIODS),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const jobOrderStep2Schema = z.object({
  rows: z.array(manpowerRowSchema).min(1, "Add at least one profession").max(30),
});

export const jobOrderStep3Schema = z.object({
  contractPeriod: z.string().trim().max(120).optional().or(z.literal("")),
  workingHours: z.string().trim().max(120).optional().or(z.literal("")),
  food: z.string().trim().max(120).optional().or(z.literal("")),
  transport: z.string().trim().max(120).optional().or(z.literal("")),
  accommodation: z.string().trim().max(120).optional().or(z.literal("")),
  insurance: z.string().trim().max(120).optional().or(z.literal("")),
  joiningTicket: z.string().trim().max(120).optional().or(z.literal("")),
  returnTicket: z.string().trim().max(120).optional().or(z.literal("")),
  serviceCharges: z.string().trim().max(200).optional().or(z.literal("")),
  benefits: z.string().trim().max(500).optional().or(z.literal("")),
  recruitmentMode: z.string().trim().max(120).optional().or(z.literal("")),
  sponsor: z.string().trim().max(200).optional().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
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
export type QuickCvValues = z.infer<typeof quickCvSchema>;
export type CandidateCvValues = z.infer<typeof candidateCvSchema>;
export type JobOrderValues = z.infer<typeof jobOrderSchema>;
export type ManpowerRow = z.infer<typeof manpowerRowSchema>;

/** Total headcount, computed the same way on both sides — docs/10 section 2. */
export function totalQuantity(rows: { quantity: number }[]): number {
  return rows.reduce((sum, row) => sum + (Number(row.quantity) || 0), 0);
}
