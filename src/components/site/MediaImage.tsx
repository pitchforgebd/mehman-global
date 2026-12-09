import NextImage from "next/image";

import { cx } from "@/lib/cx";
import { mediaImgProps } from "@/lib/media-url";

/**
 * An image from the media library — docs/11 sections 2 and 4.
 *
 * Phase 4 stores a `Media` row per upload: fixed-width WebP variants produced
 * in the admin's browser, the intrinsic dimensions, and a 24px blur
 * placeholder. Given one of those, this renders `next/image` with the custom
 * loader, passing only the widths that actually exist, plus width and height
 * so nothing shifts while it loads.
 *
 * Until that exists, fixtures carry a plain file path, and a plain path gets a
 * plain `<img>`: the loader would ask for `/img/hero-480.webp`, which is not a
 * file anyone has made. Handling both here is what lets the fixtures become
 * media records in Phase 4 without touching a section.
 */
export type MediaRecord = {
  /** Base path with no width suffix, e.g. `/media/2026/11/abc-hero`. */
  src: string;
  width: number;
  height: number;
  /** Widths that were actually produced for this file. */
  variants: number[];
  blurDataUrl?: string;
};

export type MediaSource = string | MediaRecord;

export function MediaImage({
  media,
  alt,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  priority = false,
  className,
}: {
  media: MediaSource;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  if (typeof media === "string") {
    return (
      /* A plain path has no variants to choose between, so next/image's
         loader has nothing to do; the media library lands in Phase 4. */
      // eslint-disable-next-line @next/next/no-img-element
      <img
        {...mediaImgProps(media)}
        sizes={sizes}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        {...(priority ? { fetchPriority: "high" as const } : {})}
        className={cx("h-full w-full object-cover", className)}
      />
    );
  }

  return (
    <NextImage
      src={media.src}
      alt={alt}
      width={media.width}
      height={media.height}
      sizes={sizes}
      priority={priority}
      {...(media.blurDataUrl
        ? { placeholder: "blur" as const, blurDataURL: media.blurDataUrl }
        : {})}
      className={cx("h-full w-full object-cover", className)}
    />
  );
}
