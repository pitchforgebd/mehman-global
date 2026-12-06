import type { Metadata } from "next";

import type { PublicSettings } from "@/content/contract";

/**
 * Google/Bing site-verification meta tags — docs/08 section A8, Phase 9b-1.
 *
 * Pure and `src/content`-only (no `src/server/*`), so every public
 * `generateMetadata` can call it without crossing CLAUDE.md's
 * "UI never imports Prisma or `src/server/*` directly" line. Both codes are
 * public by design (`integrationsPublicSchema`'s own comment in
 * `src/content/contract.ts`), so there is nothing here to keep private.
 */
export function verificationOf(settings: PublicSettings): Pick<Metadata, "verification"> {
  const { searchConsoleVerification, bingVerification } = settings.integrations;
  if (!searchConsoleVerification && !bingVerification) return {};

  return {
    verification: {
      ...(searchConsoleVerification ? { google: searchConsoleVerification } : {}),
      ...(bingVerification ? { other: { "msvalidate.01": bingVerification } } : {}),
    },
  };
}
