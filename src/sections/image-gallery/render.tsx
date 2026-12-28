import { ActionLink } from "@/components/site/ActionLink";
import { albumFilter } from "@/sections/image-gallery/albums";
import { Heading } from "@/components/ui/Heading";
import { Lightbox } from "@/sections/image-gallery/Lightbox";
import { MediaImage } from "@/components/site/MediaImage";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * A set of photographs — docs/03 section 3.3, D-167.
 *
 * Alt text is required by the schema, not optional: this section exists to
 * show pictures, and a gallery of unlabelled images is unusable with a screen
 * reader.
 *
 * `masonry` is the mosaic: one large tile and some wide ones among the rest.
 * `grid` gives every photograph the same frame.
 */
type TileSize = "large" | "wide" | "normal";
type GalleryImage = {
  src: string;
  alt: string;
  caption?: string | undefined;
  size?: TileSize | undefined;
};
type ImageSet = { key: string; title?: string; images: GalleryImage[] };

export function ImageGallerySection({ section, ctx, headingId }: SectionProps<"image-gallery">) {
  const { data, variant } = section;

  // `dashboard` reads the Gallery screen: every visible album, each under its
  // own title, or only the ticked ones. `manual` is the images typed into the
  // section, exactly as before.
  const wanted = albumFilter(data.albums, data.album);
  const albums = ctx.managed.albums.filter((album) => wanted(album));
  const home = albums.flatMap((album) => album.images).filter((image) => image.showOnHome);
  const sets: ImageSet[] =
    data.source !== "dashboard"
      ? [{ key: "manual", images: data.images }]
      : !data.homeOnly
        ? albums.map((album) => ({
            key: album.id,
            title: album.title,
            images: [...album.images],
          }))
        : home.length > 0
          ? [{ key: "home", images: home }]
          : // Nothing marked yet: the typed photographs stand in.
            [{ key: "manual", images: data.images }];

  if (sets.every((set) => set.images.length === 0)) return null;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <Heading id={headingId} {...headingProps(section.heading)} />
        {data.cta ? <ActionLink link={data.cta} index={ctx.linkIndex} size="lg" /> : null}
      </div>

      <div className="mt-[clamp(1.75rem,4vw,3.25rem)] flex flex-col gap-12">
        {sets.map((set) =>
          set.images.length > 0 ? (
            <div key={set.key} className="flex flex-col gap-5">
              {set.title && sets.length > 1 ? <h3 className="text-h3">{set.title}</h3> : null}
              <ImageSetGrid images={set.images} variant={variant} lightbox={data.lightbox} />
            </div>
          ) : null,
        )}
      </div>
    </Section>
  );
}

/**
 * Tile sizes that fill a four-column mosaic without a hole, by how many
 * photographs there are left to place. Seven make one full pattern: a large
 * tile with two small ones and a wide one beside it, then two small and a wide.
 */
const PATTERN: readonly ("large" | "wide" | "normal")[] = [
  "large",
  "normal",
  "normal",
  "wide",
  "normal",
  "normal",
  "wide",
];

export function tileSize(index: number, count: number): "large" | "wide" | "normal" {
  const whole = Math.floor(count / PATTERN.length) * PATTERN.length;
  if (index < whole) return PATTERN[index % PATTERN.length] ?? "normal";
  // What is left over: a last row of one to four plus, for more, the opening
  // block of the pattern (a large tile and what stands beside it).
  const rest = count - whole;
  const at = index - whole;
  switch (rest) {
    case 1:
      return "wide";
    case 2:
      return "wide";
    case 3:
      return at === 0 ? "wide" : "normal";
    case 5:
      return at === 0 ? "large" : "normal";
    case 6:
      return at < 2 ? "wide" : "normal";
    default:
      return "normal";
  }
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
  const mosaic = variant === "masonry";
  const className = mosaic
    ? "grid grid-flow-dense grid-cols-2 auto-rows-[10rem] gap-3 lg:grid-cols-4 lg:auto-rows-[13.125rem]"
    : "grid gap-3 sm:grid-cols-2 lg:grid-cols-3";

  // Sizes chosen in the dashboard are followed. With none chosen, the pattern
  // below arranges the photographs so that the rows close.
  const chosen = images.some((image) => image.size && image.size !== "normal");
  const items = images.map((image, index) => {
    const size = !mosaic
      ? "normal"
      : chosen
        ? (image.size ?? "normal")
        : tileSize(index, images.length);
    return (
      <figure
        key={image.src + index}
        className={cx(
          "group/card relative overflow-hidden rounded-sm bg-brand-band",
          !mosaic && "aspect-4/3",
          size === "large" && "col-span-2 row-span-2",
          size === "wide" && "col-span-2",
        )}
      >
        <MediaImage
          media={image.src}
          alt={image.alt}
          sizes={
            size === "normal"
              ? "(min-width: 1024px) 20rem, 50vw"
              : "(min-width: 1024px) 40rem, 100vw"
          }
        />
        {image.caption ? (
          <figcaption
            className={cx(
              "pointer-events-none absolute inset-x-0 bottom-0 photo-caption px-4 pt-11 pb-3.5 leading-[1.3] font-semibold text-paper",
              size === "large" ? "text-[1.1rem] lg:text-[1.25rem]" : "text-[0.95rem] lg:text-base",
            )}
          >
            {image.caption}
          </figcaption>
        ) : null}
      </figure>
    );
  });

  return lightbox ? (
    <Lightbox images={images} className={className}>
      {items}
    </Lightbox>
  ) : (
    <div className={className}>{items}</div>
  );
}
