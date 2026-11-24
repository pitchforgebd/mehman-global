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

export const heroSlideSchema = z.object({
  routeFrom: z.string().length(3),
  routeTo: z.string().length(3),
  title: z.string().min(1).max(90),
  intro: z.string().min(1).max(260),
  /** Full-bleed background photograph, changing with the slide. */
  image: z.string().min(1),
  ctas: z.array(linkSchema).min(1).max(2),
  badges: z
    .array(z.object({ label: z.string().max(24), value: z.string().max(24) }))
    .max(3)
    .default([]),
});

export const heroSliderSchema = z.object({
  slides: z.array(heroSlideSchema).min(1).max(5),
  autoplaySeconds: z.number().int().min(4).max(15).default(8),
});

export const statsSchema = z.object({
  items: z.array(statSchema).min(2).max(6),
  /** Closes the band with who is making the claim, e.g. LICENCE RL-2337. */
  credentials: z
    .array(z.object({ label: z.string().max(24), value: z.string().max(32) }))
    .max(3)
    .default([]),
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
  image: z.string().min(1),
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

export const mediaSchema = z.object({
  /** What photograph belongs here. Written for the client, shown in placeholders. */
  brief: z.string().min(1).max(120),
  ratio: z.enum(["16/9", "4/3", "3/4", "1/1", "21/9"]).default("4/3"),
  src: z.string().optional(),
  alt: z.string().max(200).optional(),
  /** A strip across the foot of the photograph, e.g. a test reference. */
  caption: z.string().max(80).optional(),
});

export const featureListSchema = z.object({
  items: z.array(featureSchema).min(2).max(8),
  /** Optional photograph beside the list. */
  media: mediaSchema.optional(),
});

export const ctaBandSchema = z.object({
  title: z.string().min(1).max(120),
  text: z.string().max(240).optional(),
  ctas: z.array(linkSchema).min(1).max(2),
});

/* ── Sections added to match the reference inventory (docs/03 section 3.1) ── */

export const richSplitSchema = z.object({
  media: mediaSchema,
  mediaSide: z.enum(["left", "right"]).default("right"),
  body: z.array(z.string().min(1).max(600)).min(1).max(4),
  bullets: z.array(z.string().min(1).max(120)).max(6).default([]),
  badges: z
    .array(z.object({ label: z.string().max(24), value: z.string().max(32) }))
    .max(3)
    .default([]),
  cta: linkSchema.optional(),
});

export const imageCardSchema = z.object({
  media: mediaSchema,
  tag: z.string().max(24).optional(),
  title: z.string().min(1).max(60),
  text: z.string().min(1).max(220),
  href: z
    .string()
    .min(1)
    .refine((v) => v !== "#", "A link must have a real destination"),
});

export const imageCardGridSchema = z.object({
  columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).default(3),
  cards: z.array(imageCardSchema).min(2).max(8),
});

export const industrySchema = z.object({
  icon: z.string().min(1),
  name: z.string().min(1).max(48),
  text: z.string().max(120).optional(),
  image: z.string().optional(),
});

export const industryGridSchema = z.object({
  items: z.array(industrySchema).min(4).max(12),
});

export const logoWallSchema = z.object({
  variant: z.enum(["marquee", "grid", "single"]).default("grid"),
  logos: z
    .array(
      z.object({
        name: z.string().min(1).max(60),
        src: z.string().optional(),
        href: z.string().optional(),
      }),
    )
    .min(1)
    .max(120),
  note: z.string().max(160).optional(),
});

export const testimonialSchema = z.object({
  quote: z.string().min(1).max(420),
  name: z.string().min(1).max(60),
  role: z.string().max(80).optional(),
  company: z.string().max(80).optional(),
});

export const testimonialsSchema = z.object({
  items: z.array(testimonialSchema).min(1).max(6),
  autoplaySeconds: z.number().int().min(4).max(20).default(6),
});

export const videoGallerySchema = z.object({
  videos: z
    .array(
      z.object({
        youtubeId: z.string().min(5).max(20),
        title: z.string().min(1).max(120),
        poster: z.string().min(1),
        duration: z.string().max(8).optional(),
        /** No real clips yet, so the player is withheld rather than faked. */
        available: z.boolean().default(false),
      }),
    )
    .min(1)
    .max(6),
});

export const mapEmbedSchema = z.object({
  query: z.string().min(1).max(200),
  address: z.string().min(1).max(200),
  height: z.number().int().min(240).max(640).default(420),
});

export const contactPanelSchema = z.object({
  form: z.enum(["consultation", "contact", "job-demand-quick"]).default("consultation"),
  phone: z.string().max(40).optional(),
  email: z.string().max(120).optional(),
  hours: z.string().max(80).optional(),
});

/** The discriminated union every section instance belongs to. */
export const sectionSchema = z.discriminatedUnion("type", [
  z.object({ id: z.string(), type: z.literal("hero"), envelope: envelopeSchema, data: heroSchema }),
  z.object({
    id: z.string(),
    type: z.literal("hero-slider"),
    envelope: envelopeSchema,
    data: heroSliderSchema,
  }),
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
  z.object({
    id: z.string(),
    type: z.literal("rich-split"),
    envelope: envelopeSchema,
    data: richSplitSchema,
  }),
  z.object({
    id: z.string(),
    type: z.literal("image-card-grid"),
    envelope: envelopeSchema,
    data: imageCardGridSchema,
  }),
  z.object({
    id: z.string(),
    type: z.literal("industry-grid"),
    envelope: envelopeSchema,
    data: industryGridSchema,
  }),
  z.object({
    id: z.string(),
    type: z.literal("logo-wall"),
    envelope: envelopeSchema,
    data: logoWallSchema,
  }),
  z.object({
    id: z.string(),
    type: z.literal("testimonials"),
    envelope: envelopeSchema,
    data: testimonialsSchema,
  }),
  z.object({
    id: z.string(),
    type: z.literal("video-gallery"),
    envelope: envelopeSchema,
    data: videoGallerySchema,
  }),
  z.object({
    id: z.string(),
    type: z.literal("map-embed"),
    envelope: envelopeSchema,
    data: mapEmbedSchema,
  }),
  z.object({
    id: z.string(),
    type: z.literal("contact-panel"),
    envelope: envelopeSchema,
    data: contactPanelSchema,
  }),
]);

export type Section = z.infer<typeof sectionSchema>;
export type SectionType = Section["type"];
export type StatData = z.infer<typeof statSchema>;
export type CorridorData = z.infer<typeof corridorSchema>;
export type ServiceCardData = z.infer<typeof serviceCardSchema>;
export type FeatureData = z.infer<typeof featureSchema>;
export type ProcessStepData = z.infer<typeof processStepSchema>;
export type MediaData = z.infer<typeof mediaSchema>;
export type ImageCardData = z.infer<typeof imageCardSchema>;
export type IndustryData = z.infer<typeof industrySchema>;
export type TestimonialData = z.infer<typeof testimonialSchema>;
