import { z } from "zod";

import { linkValueSchema } from "@/sections/link";
import { mediaSchema } from "@/sections/media";

/**
 * The workhorse grid — docs/04 section 3.
 *
 * One type, five variants, because they are the same content shown at
 * different weights: `icon` for services, `image` for categories, `numbered`
 * for ordered reasons, `link-tile` for jump links, `compact` for a dense set
 * of sectors. Phase 1 shipped three separate types for this; they were the
 * same card with a different lid (D-055).
 */
export const cardSchema = z.object({
  icon: z.string().max(40).optional(),
  media: mediaSchema.optional(),
  tag: z.string().max(24).optional(),
  title: z.string().min(1).max(60),
  text: z.string().max(220).optional(),
  link: linkValueSchema.optional(),
});

/** Listings kept on a dashboard screen of their own (D-168). */
export const CARD_SOURCES = ["manual", "job-categories", "for-employers", "services"] as const;

export const cardGridSchema = z.object({
  /** Anything but `manual` shows those marked for the home page (four, or six services); the typed cards stand in until that screen has an entry. */
  source: z.enum(CARD_SOURCES).default("manual"),
  columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).default(3),
  cards: z.array(cardSchema).min(2).max(8),
  /** Buttons under the grid, such as "View all". */
  actions: z.array(linkValueSchema).max(2).default([]),
});

export type CardGridData = z.infer<typeof cardGridSchema>;
