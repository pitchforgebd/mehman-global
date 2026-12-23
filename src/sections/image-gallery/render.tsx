import { albumFilter } from "@/sections/image-gallery/albums";
import { Heading } from "@/components/ui/Heading";
import { Lightbox } from "@/sections/image-gallery/Lightbox";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { mediaImgProps } from "@/lib/media-url";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";

/**
 * A set of photographs — docs/03 section 3.3.
 *
 * Alt text is required by the schema, not optional: this section exists to
 * show pictures, and a gallery of unlabelled images is unusable with a screen
 * reader.
 *
 * `masonry` uses CSS columns, so the images keep their own proportions instead
 * of being cropped to a grid; `grid` crops to a consistent ratio where the set
 * is mixed and tidiness matters more.
 */
type GalleryImage = { src: string; alt: string; caption?: string | undefined };
type ImageSet = { key: string; title?: string; images: GalleryImage[] };

export function ImageGallerySection({ section, ctx, headingId }: SectionProps<"image-gallery">) {
  const { data, variant } = section;

  // `dashboard` reads the Gallery screen: every visible album, each under its
  // own title, or only the ticked ones. `manual` is the images typed into the
  // section, exactly as before.
  const wanted = albumFilter(data.albums, data.album);
  const sets: ImageSet[] =
    data.source === "dashboard"
      ? ctx.managed.albums
          .filter((album) => wanted(album))
          .map((album) => ({
            key: album.id,
            title: album.title,
            images: album.images.map((image) => ({
              src: image.src,
              alt: image.alt,
              ...(image.caption ? { caption: image.caption } : {}),
            })),
          }))
      : [{ key: "manual", images: data.images }];

  if (sets.every((set) => set.images.length === 0)) return null;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <div className="mt-10 flex flex-col gap-12">
        {sets.map((set) => (
          <div key={set.key} className="flex flex-col gap-5">
            {set.title && sets.length > 1 ? (
              <h3 className="text-h3 text-ink">{set.title}</h3>
            ) : null}
            <ImageSetGrid images={set.images} variant={variant} lightbox={data.lightbox} />
          </div>
        ))}
      </div>
    </Section>
  );
}

function ImageSetGrid({
  images,
  variant,
  lightbox,
}: {
  images: GalleryImage[];
  variant: "grid" | "masonry";
  lightbox: boolean;
}) {
  const items = images.map((image, index) => (
    <Reveal
      key={image.src + index}
      delay={revealDelay(index)}
      distance={10}
      className={cx(variant === "masonry" && "mb-4 break-inside-avoid")}
    >
      <figure className="overflow-hidden rounded-lg border border-rule">
        {/* eslint-disable-next-line @next/next/no-img-element -- variants are built by the media pipeline, so the loader is bypassed on purpose */}
        <img
          {...mediaImgProps(image.src)}
          alt={image.alt}
          loading="lazy"
          className={cx("w-full", variant === "grid" ? "aspect-4/3 object-cover" : "h-auto")}
        />
        {image.caption ? (
          <figcaption className="bg-paper px-4 py-3 text-sm text-ink-2">{image.caption}</figcaption>
        ) : null}
      </figure>
    </Reveal>
  ));

  return lightbox ? (
    <Lightbox images={images}>{items}</Lightbox>
  ) : (
    <div
      className={cx(
        variant === "masonry"
          ? "columns-1 gap-4 sm:columns-2 lg:columns-3"
          : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
      )}
    >
      {items}
    </div>
  );
}
