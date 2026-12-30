/**
 * First address segments the application answers itself, so no page or service
 * may take one: the page would save and then never be reachable. Plain data, so
 * every place that hands out an address reads the same list.
 */
export const RESERVED_SLUGS = [
  "admin",
  "api",
  "blog",
  "clients",
  "countries",
  "for-employers",
  "img",
  "job-categories",
  "media",
  "team",
] as const;

const RESERVED: ReadonlySet<string> = new Set(RESERVED_SLUGS);

export function isReservedSlug(slug: string): boolean {
  return RESERVED.has(slug);
}
