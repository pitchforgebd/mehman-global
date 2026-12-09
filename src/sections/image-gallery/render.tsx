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
export function ImageGallerySection({ section, headingId }: SectionProps<"image-gallery">) {
  const { data, variant } = section;

  const items = data.images.map((image, index) => (
    <Reveal
      key={image.src + index}
      delay={revealDelay(index)}
      distance={10}
      className={cx(variant === "masonry" && "mb-4 break-inside-avoid")}
    >
      <figure className="overflow-hidden rounded-lg border border-rule">
        {/* eslint-disable-next-line @next/next/no-img-element -- plain file
            until the media library lands in Phase 4. */}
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

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      {data.lightbox ? (
        <Lightbox images={data.images} className="mt-10">
          {items}
        </Lightbox>
      ) : (
        <div
          className={cx(
            "mt-10",
            variant === "masonry"
              ? "columns-1 gap-4 sm:columns-2 lg:columns-3"
              : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
          )}
        >
          {items}
        </div>
      )}
    </Section>
  );
}
