import type { SeoRow } from "@/server/repositories/pages";

/**
 * The SEO tab — placeholder. docs/08's field list (meta title/description
 * with counters, focus keyword, canonical, robots, OG, the slug-change
 * warning) is Phase 7a Stage 2's own piece of work; this is a read-out of
 * what is already stored, through the real repository, so the shell does
 * not have to change shape once that work lands.
 */
export function SeoTab({ seo }: { seo: SeoRow | null }) {
  return (
    <div className="flex max-w-2xl flex-col gap-3 py-6 text-sm">
      <p className="text-ink-2">
        <span className="text-ink-3">Meta title: </span>
        {seo?.metaTitle ?? "not set"}
      </p>
      <p className="text-ink-2">
        <span className="text-ink-3">Meta description: </span>
        {seo?.metaDescription ?? "not set"}
      </p>
      <p className="text-ink-3">The full SEO tab is coming in the next step.</p>
    </div>
  );
}
