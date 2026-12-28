import { z } from "zod";

/**
 * Deployment corridors — docs/03 section 3.1 item 8.
 *
 * A corridor is a live employer relationship with its own documentation
 * route, so each carries the trades it actually serves rather than a flag.
 */
export const corridorSchema = z.object({
  country: z.string().min(1).max(60),
  code: z.string().length(3).optional(),
  cities: z.array(z.string().min(1).max(40)).max(5).default([]),
  trades: z.string().max(120).default(""),
  since: z.string().max(8).optional(),
  image: z.string().min(1).optional(),
  note: z.string().max(120).optional(),
});

export const routeNetworkSchema = z.object({
  origin: z.object({ code: z.string().length(3), city: z.string().min(1).max(40) }),
  corridors: z.array(corridorSchema).min(1).max(12),
});

export type RouteNetworkData = z.infer<typeof routeNetworkSchema>;
