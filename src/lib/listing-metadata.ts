import type { Metadata } from "next";

import type { PublicSettings } from "@/content/contract";
import { mediaFileUrl } from "@/lib/media-url";
import { ogImageFallbackUrl } from "@/lib/og-image";
import { verificationOf } from "@/lib/seo-verification";

/** Metadata for a listing page, with the image fallbacks every page has (docs/08 section A3). */
export function listingMetadata({
  path,
  title,
  description,
  image,
  settings,
  version,
}: {
  path: string;
  title: string;
  description: string;
  image?: string | undefined;
  settings: PublicSettings;
  version: number;
}): Metadata {
  const ogImage =
    image ?? settings.seo.ogImage ?? ogImageFallbackUrl({ title, type: "page", version });
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      url: path,
      title,
      description,
      images: [mediaFileUrl(ogImage)],
    },
    ...(settings.crawl.discourageIndexing ? { robots: { index: false, follow: false } } : {}),
    ...verificationOf(settings),
  };
}
