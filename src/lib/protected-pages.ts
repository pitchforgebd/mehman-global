/**
 * The pages nothing may delete, and whose address nothing may change —
 * docs/06 section 1: "Home page and system pages (contact, forms, blog
 * index) cannot be deleted, only edited." The blog index is not a `Page` row
 * at all — `src/content/sources/database.ts`'s `loadLinkIndex` resolves it as
 * a fixed `/blog` path — so only these four need naming here: the home page
 * (slug `""`) and the two form pages the popups fall back to
 * (`src/sections/link.ts`'s `POPUP_FALLBACK`).
 *
 * Plain data with no `server-only` import, so both the service that enforces
 * it and the client form that greys out the slug field read the same list
 * rather than keeping two in step.
 */
const PROTECTED_SLUGS = new Set(["", "contact-us", "job-order-form", "candidate-cv-form"]);

export function isProtectedPage(slug: string): boolean {
  return PROTECTED_SLUGS.has(slug);
}
