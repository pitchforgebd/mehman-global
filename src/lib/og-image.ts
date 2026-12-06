/**
 * Builds the `/api/og` fallback URL — docs/08 section A3, docs/14 Phase
 * 9b-2 Stage 2.
 *
 * Pure and `src/content`-only (no `src/server/*`), same reasoning
 * `seo-verification.ts`'s own comment gives: every public `generateMetadata`
 * needs this and none of them may import a server module directly.
 *
 * `v` carries the content version so a branding change (logo, colours)
 * busts any cached copy of the old image — see `/api/og/route.server.tsx`'s
 * own comment for the other half of this.
 */
export type OgImageType = "page" | "article" | "category";

export function ogImageFallbackUrl(params: {
  readonly title: string;
  readonly type: OgImageType;
  readonly version: number;
}): string {
  const search = new URLSearchParams({
    title: params.title,
    type: params.type,
    v: String(params.version),
  });
  return `/api/og?${search.toString()}`;
}
