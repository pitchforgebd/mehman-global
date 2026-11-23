import { z } from "zod";

import { envelopeSchema, linkSchema } from "@/sections/types";

/**
 * Schemas for the seven section types the home page uses.
 *
 * docs/04 gives each type its own folder with schema / fields / defaults /
 * render. The schemas are collected here while the set is small; they split out
 * per type in Phase 2 when all 27 exist and the CMS field descriptors land
 * beside them. The shapes are the contract and do not change when they move.
 */

/** A figure in the manifest strip. `unconfirmed` marks data the client owes us. */
export const statSchema = z.object({
  value: z.number().nonnegative(),
  display: z.string().min(1).max(16),
  label: z.string().min(1).max(40),
  note: z.string().max(60).optional(),
  unconfirmed: z.boolean().default(false),
});

export const heroSchema = z.object({
  eyebrowFrom: z.string().length(3),
  eyebrowTo: z.string().length(3),
  title: z.string().min(1).max(120),
  intro: z.string().min(1).max(320),
  ctas: z.array(linkSchema).min(1).max(2),
  badges: z.array(z.object({ label: z.string().max(24), value: z.string().max(24) })).max(3),
});

export const statsSchema = z.object({
  items: z.array(statSchema).min(2).max(6),
  footnote: z.string().max(120).optional(),
});

export const serviceCardSchema = z.object({
  icon: z.string().min(1),
  title: z.string().min(1).max(60),
  text: z.string().min(1).max(200),
  href: z
    .string()
    .min(1)
    .refine((v) => v !== "#", "A link must have a real destination"),
});

export const cardGridSchema = z.object({
  columns: z.union([z.literal(2), z.literal(3)]).default(3),
  cards: z.array(serviceCardSchema).min(2).max(8),
});

export const processStepSchema = z.object({
  title: z.string().min(1).max(48),
  text: z.string().min(1).max(180),
});

export const processStepsSchema = z.object({
  steps: z.array(processStepSchema).min(3).max(8),
});

export const corridorSchema = z.object({
  country: z.string().min(1).max(40),
  code: z.string().length(3),
  cities: z.array(z.string().max(40)).min(1).max(4),
  trades: z.string().min(1).max(80),
  since: z.string().max(8).optional(),
});

export const routeNetworkSchema = z.object({
  origin: z.object({ code: z.string().length(3), city: z.string().max(40) }),
  corridors: z.array(corridorSchema).min(2).max(10),
});

export const featureSchema = z.object({
  icon: z.string().min(1),
  title: z.string().min(1).max(60),
  text: z.string().min(1).max(220),
});

export const featureListSchema = z.object({
  items: z.array(featureSchema).min(2).max(8),
});

export const ctaBandSchema = z.object({
  title: z.string().min(1).max(120),
  text: z.string().max(240).optional(),
  ctas: z.array(linkSchema).min(1).max(2),
});

/** The discriminated union every section instance belongs to. */
export const sectionSchema = z.discriminatedUnion("type", [
  z.object({ id: z.string(), type: z.literal("hero"), envelope: envelopeSchema, data: heroSchema }),
  z.object({
    id: z.string(),
    type: z.literal("stats"),
    envelope: envelopeSchema,
    data: statsSchema,
  }),
  z.object({
    id: z.string(),
    type: z.literal("card-grid"),
    envelope: envelopeSchema,
    data: cardGridSchema,
  }),
  z.object({
    id: z.string(),
    type: z.literal("process-steps"),
    envelope: envelopeSchema,
    data: processStepsSchema,
  }),
  z.object({
    id: z.string(),
    type: z.literal("route-network"),
    envelope: envelopeSchema,
    data: routeNetworkSchema,
  }),
  z.object({
    id: z.string(),
    type: z.literal("feature-list"),
    envelope: envelopeSchema,
    data: featureListSchema,
  }),
  z.object({
    id: z.string(),
    type: z.literal("cta-band"),
    envelope: envelopeSchema,
    data: ctaBandSchema,
  }),
]);

export type Section = z.infer<typeof sectionSchema>;
export type SectionType = Section["type"];
export type StatData = z.infer<typeof statSchema>;
export type CorridorData = z.infer<typeof corridorSchema>;
export type ServiceCardData = z.infer<typeof serviceCardSchema>;
export type FeatureData = z.infer<typeof featureSchema>;
export type ProcessStepData = z.infer<typeof processStepSchema>;
