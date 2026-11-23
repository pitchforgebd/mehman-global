/**
 * Custom next/image loader — docs/11 section 4.
 *
 * Images are resized in the admin's browser at upload time (docs/11 section 2)
 * and stored as fixed-width WebP variants, so there is no server-side optimiser
 * and no sharp on the host (docs/02 section 6). `src` is the media base path
 * without the width suffix, e.g. `/media/2026/11/abc-hero`.
 */
const VARIANT_WIDTHS = [480, 768, 1280, 1920] as const;

export default function imageLoader({ src, width }: { src: string; width: number }): string {
  const fallback = VARIANT_WIDTHS[VARIANT_WIDTHS.length - 1];
  const match = VARIANT_WIDTHS.find((w) => w >= width) ?? fallback;
  return `${src}-${match}.webp`;
}
