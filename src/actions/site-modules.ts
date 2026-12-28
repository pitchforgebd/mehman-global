"use server";

import { z } from "zod";

import type { Result } from "@/lib/result";
import { richDocSchema } from "@/lib/rich-doc";
import { sanitizeUrl } from "@/lib/url";
import { linkValueSchema } from "@/sections/link";
import { createAction } from "@/server/actions/create-action";
import {
  deleteCountry,
  deleteHeroSlide,
  deleteOffering,
  deleteWelcomePopup,
  reorderCountries,
  reorderHeroSlides,
  reorderOfferings,
  reorderWelcomePopups,
  saveCountry,
  saveHeroSlide,
  saveOffering,
  saveWelcomePopup,
} from "@/server/services/site-modules";

/**
 * The actions of the five D-168 screens. Every one is `site_content:manage`.
 * A null `id` creates; anything else updates that row.
 */
type Saved = { id: string };
type Deleted = { id: string; name: string };
type Reordered = { count: number };

const id = z.string().trim().min(1).max(30);
const idSchema = z.strictObject({ id });
const orderSchema = z.strictObject({ ids: z.array(id).max(500) });
const required = (max: number, what: string) =>
  z.string().trim().min(1, `Enter ${what}`).max(max, `Keep this to ${max} characters`);
/** Optional text; blank is stored as nothing. */
const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this to ${max} characters`)
    .nullable()
    .transform((value) => (value ? value : null));

/** Blank asks for one made from the name. */
const slugField = z
  .string()
  .trim()
  .toLowerCase()
  .max(120)
  .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, "Small letters, numbers and single hyphens only");

/* ── hero slides ─────────────────────────────────────────────────────────── */

const heroSlideSchema = z.strictObject({
  id: id.nullable(),
  imageMediaId: z.string({ message: "Choose a picture" }).trim().min(1, "Choose a picture").max(30),
  imageAlt: required(200, "a description of the picture"),
  title: required(90, "a title"),
  text: required(260, "the text"),
  buttons: z.array(linkValueSchema).max(2, "Two buttons at most"),
  isVisible: z.boolean(),
});
const heroSlideSave = createAction<typeof heroSlideSchema, Saved>({
  access: "site_content:manage",
  schema: heroSlideSchema,
  audit: ({ input, data }) => ({
    action: input.id ? "hero_slide.update" : "hero_slide.create",
    entityType: "hero_slide",
    entityId: data.id,
    summary: input.title,
  }),
  handler: async ({ input: { id: rowId, ...input } }) => await saveHeroSlide(rowId, input),
});
export async function saveHeroSlideAction(input: unknown): Promise<Result<Saved>> {
  return await heroSlideSave(input);
}

const heroSlideDelete = createAction<typeof idSchema, Deleted>({
  access: "site_content:manage",
  schema: idSchema,
  audit: ({ data }) => ({
    action: "hero_slide.delete",
    entityType: "hero_slide",
    entityId: data.id,
    summary: data.name,
  }),
  handler: async ({ input }) => await deleteHeroSlide(input.id),
});
export async function deleteHeroSlideAction(input: unknown): Promise<Result<Deleted>> {
  return await heroSlideDelete(input);
}

const heroSlideReorder = createAction<typeof orderSchema, Reordered>({
  access: "site_content:manage",
  schema: orderSchema,
  audit: () => ({ action: "hero_slide.reorder", entityType: "hero_slide" }),
  handler: async ({ input }) => await reorderHeroSlides(input.ids),
});
export async function reorderHeroSlidesAction(input: unknown): Promise<Result<Reordered>> {
  return await heroSlideReorder(input);
}

/* ── welcome popup ───────────────────────────────────────────────────────── */

const moment = z.iso
  .datetime({ message: "Choose a date and time" })
  .nullable()
  .transform((value) => (value ? new Date(value) : null));

const popupSchema = z
  .strictObject({
    id: id.nullable(),
    name: required(120, "a name"),
    desktopMediaId: z
      .string({ message: "Choose a picture" })
      .trim()
      .min(1, "Choose a picture")
      .max(30),
    mobileMediaId: id.nullable(),
    imageAlt: required(300, "what the picture says"),
    link: optional(255).refine(
      (value) => value === null || sanitizeUrl(value) !== null,
      "Use an address on this site such as /candidate-cv-form, or a full https:// address",
    ),
    startsAt: moment,
    endsAt: moment,
    isVisible: z.boolean(),
  })
  .refine((value) => !value.startsAt || !value.endsAt || value.startsAt < value.endsAt, {
    path: ["endsAt"],
    message: "The end must be after the start",
  });
const popupSave = createAction<typeof popupSchema, Saved>({
  access: "site_content:manage",
  schema: popupSchema,
  audit: ({ input, data }) => ({
    action: input.id ? "welcome_popup.update" : "welcome_popup.create",
    entityType: "welcome_popup",
    entityId: data.id,
    summary: input.name,
  }),
  handler: async ({ input: { id: rowId, ...input } }) => await saveWelcomePopup(rowId, input),
});
export async function saveWelcomePopupAction(input: unknown): Promise<Result<Saved>> {
  return await popupSave(input);
}

const popupDelete = createAction<typeof idSchema, Deleted>({
  access: "site_content:manage",
  schema: idSchema,
  audit: ({ data }) => ({
    action: "welcome_popup.delete",
    entityType: "welcome_popup",
    entityId: data.id,
    summary: data.name,
  }),
  handler: async ({ input }) => await deleteWelcomePopup(input.id),
});
export async function deleteWelcomePopupAction(input: unknown): Promise<Result<Deleted>> {
  return await popupDelete(input);
}

const popupReorder = createAction<typeof orderSchema, Reordered>({
  access: "site_content:manage",
  schema: orderSchema,
  audit: () => ({ action: "welcome_popup.reorder", entityType: "welcome_popup" }),
  handler: async ({ input }) => await reorderWelcomePopups(input.ids),
});
export async function reorderWelcomePopupsAction(input: unknown): Promise<Result<Reordered>> {
  return await popupReorder(input);
}

/* ── job seeker categories and employer solutions ────────────────────────── */

const kind = z.enum(["JOB_CATEGORY", "EMPLOYER_SOLUTION"]);
const AUDIT_NAME = {
  JOB_CATEGORY: "job_category",
  EMPLOYER_SOLUTION: "employer_solution",
} as const;

const offeringSchema = z.strictObject({
  kind,
  id: id.nullable(),
  title: required(80, "a title"),
  slug: slugField,
  imageMediaId: id.nullable(),
  imageAlt: optional(200),
  shortDescription: required(300, "a short description"),
  longDescription: richDocSchema,
  showOnHome: z.boolean(),
  seoTitle: optional(120),
  seoDescription: optional(200),
  isVisible: z.boolean(),
});
const offeringSave = createAction<typeof offeringSchema, Saved>({
  access: "site_content:manage",
  schema: offeringSchema,
  audit: ({ input, data }) => ({
    action: `${AUDIT_NAME[input.kind]}.${input.id ? "update" : "create"}`,
    entityType: AUDIT_NAME[input.kind],
    entityId: data.id,
    summary: input.title,
  }),
  handler: async ({ input: { id: rowId, kind: rowKind, ...input } }) =>
    await saveOffering(rowKind, rowId, input),
});
export async function saveOfferingAction(input: unknown): Promise<Result<Saved>> {
  return await offeringSave(input);
}

const offeringIdSchema = z.strictObject({ kind, id });
const offeringDelete = createAction<typeof offeringIdSchema, Deleted>({
  access: "site_content:manage",
  schema: offeringIdSchema,
  audit: ({ input, data }) => ({
    action: `${AUDIT_NAME[input.kind]}.delete`,
    entityType: AUDIT_NAME[input.kind],
    entityId: data.id,
    summary: data.name,
  }),
  handler: async ({ input }) => await deleteOffering(input.kind, input.id),
});
export async function deleteOfferingAction(input: unknown): Promise<Result<Deleted>> {
  return await offeringDelete(input);
}

const offeringOrderSchema = z.strictObject({ kind, ids: z.array(id).max(500) });
const offeringReorder = createAction<typeof offeringOrderSchema, Reordered>({
  access: "site_content:manage",
  schema: offeringOrderSchema,
  audit: ({ input }) => ({
    action: `${AUDIT_NAME[input.kind]}.reorder`,
    entityType: AUDIT_NAME[input.kind],
  }),
  handler: async ({ input }) => await reorderOfferings(input.kind, input.ids),
});
export async function reorderOfferingsAction(input: unknown): Promise<Result<Reordered>> {
  return await offeringReorder(input);
}

/* ── countries ───────────────────────────────────────────────────────────── */

const countrySchema = z.strictObject({
  id: id.nullable(),
  name: required(60, "the country's name"),
  isoCode: optional(2)
    .refine((value) => value === null || /^[a-z]{2}$/i.test(value), "Two letters, such as SA")
    .transform((value) => value?.toLowerCase() ?? null),
  flagMediaId: id.nullable(),
  group: z.enum(["ACTIVE", "MORE"]),
  cities: optional(200),
  work: optional(200),
  slug: slugField,
  imageMediaId: id.nullable(),
  imageAlt: optional(200),
  shortDescription: optional(300),
  longDescription: richDocSchema,
  seoTitle: optional(120),
  seoDescription: optional(200),
  isVisible: z.boolean(),
});
const countrySave = createAction<typeof countrySchema, Saved>({
  access: "site_content:manage",
  schema: countrySchema,
  audit: ({ input, data }) => ({
    action: input.id ? "country.update" : "country.create",
    entityType: "country",
    entityId: data.id,
    summary: input.name,
  }),
  handler: async ({ input: { id: rowId, ...input } }) => await saveCountry(rowId, input),
});
export async function saveCountryAction(input: unknown): Promise<Result<Saved>> {
  return await countrySave(input);
}

const countryDelete = createAction<typeof idSchema, Deleted>({
  access: "site_content:manage",
  schema: idSchema,
  audit: ({ data }) => ({
    action: "country.delete",
    entityType: "country",
    entityId: data.id,
    summary: data.name,
  }),
  handler: async ({ input }) => await deleteCountry(input.id),
});
export async function deleteCountryAction(input: unknown): Promise<Result<Deleted>> {
  return await countryDelete(input);
}

const countryReorder = createAction<typeof orderSchema, Reordered>({
  access: "site_content:manage",
  schema: orderSchema,
  audit: () => ({ action: "country.reorder", entityType: "country" }),
  handler: async ({ input }) => await reorderCountries(input.ids),
});
export async function reorderCountriesAction(input: unknown): Promise<Result<Reordered>> {
  return await countryReorder(input);
}
