import imageLoader from "@/lib/image-loader";

const VARIANT_WIDTHS = [480, 768, 1280, 1920] as const;
const HAS_EXTENSION = /\.[a-z0-9]{2,5}$/i;

/**
 * `<img>` attributes for a stored path.
 *
 * An uploaded raster image is stored as a bare base path with no extension
 * (`/media/2026/11/abc-hero`); the files themselves are
 * `<base>-480|768|1280|1920.webp`. A plain `<img src>` on the bare path 404s,
 * so those go through the same loader `next/image` uses. Anything that already
 * ends in an extension (a fixture's `/img/x.jpg`, an SVG, a PDF) is a real file
 * and is returned as it is.
 */
export function mediaImgProps(src: string): { src: string; srcSet?: string; sizes?: string } {
  if (HAS_EXTENSION.test(src)) return { src };
  return {
    src: imageLoader({ src, width: 1280 }),
    srcSet: VARIANT_WIDTHS.map((width) => `${imageLoader({ src, width })} ${width}w`).join(", "),
    sizes: "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
  };
}

/**
 * A URL that can be fetched directly, for the places that cannot take an
 * `<img srcset>`: a CSS `background-image`, an Open Graph tag, a sitemap entry.
 *
 * A stored raster is `/media/<base>` with no extension and `/media/<base>` on
 * its own is a 404, so it gets one real width. Anything else (an SVG, a PDF, an
 * absolute URL, `/api/og?...`) is returned untouched.
 */
export function mediaFileUrl(src: string, width: number = 1280): string {
  if (!src.startsWith("/media/") || HAS_EXTENSION.test(src)) return src;
  return imageLoader({ src, width });
}

/** A small variant for an admin thumbnail; a path that already names a file is used as is. */
export function thumbSrc(src: string): string {
  return HAS_EXTENSION.test(src) ? src : imageLoader({ src, width: 480 });
}
