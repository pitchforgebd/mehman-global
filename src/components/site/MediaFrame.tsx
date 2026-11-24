import { cx } from "@/lib/cx";

/**
 * An image slot — docs/09 section 7.
 *
 * Until the client supplies photographs, every slot renders a designed frame
 * that names the exact shot required. Two reasons: the page reads as composed
 * rather than empty, and the set of frames doubles as the client's shot list.
 *
 * When `src` arrives the frame renders the real image at the same ratio, so
 * nothing reflows and no layout work is repeated. `alt` is required at the type
 * level (docs/15 section 6) — a content image cannot ship without it.
 */
export type MediaRatio = "16/9" | "4/3" | "3/4" | "1/1" | "21/9";

const RATIO_CLASS: Record<MediaRatio, string> = {
  "16/9": "aspect-video",
  "4/3": "aspect-4/3",
  "3/4": "aspect-3/4",
  "1/1": "aspect-square",
  "21/9": "aspect-21/9",
};

type MediaFrameProps = {
  /** What photograph belongs here. Shown in the placeholder, so write it for the client. */
  brief: string;
  ratio?: MediaRatio;
  className?: string | undefined;
  tone?: "paper" | "ink";
} & ({ src: string; alt: string } | { src?: undefined; alt?: undefined });

export function MediaFrame({
  brief,
  ratio = "4/3",
  className,
  tone = "paper",
  ...media
}: MediaFrameProps) {
  if (media.src) {
    return (
      <div className={cx("overflow-hidden border border-rule", RATIO_CLASS[ratio], className)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- MediaImage with
            the variant loader lands in Phase 4 with the media library; this
            renders a plain file until then. */}
        <img
          src={media.src}
          alt={media.alt}
          className="h-full w-full object-cover saturate-90"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={`Placeholder for a photograph: ${brief}`}
      className={cx(
        "flex flex-col justify-end gap-1 border p-4",
        RATIO_CLASS[ratio],
        tone === "ink"
          ? "border-paper/15 bg-paper/5"
          : "border-rule bg-paper-2 [background-image:repeating-linear-gradient(135deg,transparent,transparent_9px,var(--color-rule)_9px,var(--color-rule)_10px)]",
        className,
      )}
    >
      <span
        className={cx(
          "w-fit rounded-xs px-2 py-1 text-code",
          tone === "ink" ? "bg-ink text-paper/70" : "bg-paper text-ink-3",
        )}
      >
        Photo required
      </span>
      <span
        className={cx(
          "w-fit max-w-full rounded-xs px-2 py-1 text-sm",
          tone === "ink" ? "bg-ink text-paper" : "bg-paper text-ink-2",
        )}
      >
        {brief}
      </span>
    </div>
  );
}

/**
 * A logo slot. Logos sit on their own quiet tile and go grey until hovered
 * (docs/09 section 5), so a wall of mixed-quality client logos still reads as
 * one set.
 */
export function LogoFrame({
  name,
  src,
  className,
}: {
  name: string;
  src?: string | undefined;
  className?: string | undefined;
}) {
  return (
    <div
      className={cx(
        /* A fixed height, not an aspect ratio: `aspect-[5/2]` with a minimum
           height resolves by widening the tile, which pushed the second column
           of the grid 21px past the viewport at 360. */
        "flex h-20 items-center justify-center border border-rule p-4",
        className,
      )}
    >
      {src ? (
        /* `h-full w-full` rather than `max-h-full`: capped by the max, a 200x80
           mark inside a padded tile rendered at 75x30 and read as a smudge.
           These are vectors, so filling the tile costs nothing. */
        // eslint-disable-next-line @next/next/no-img-element -- see MediaFrame
        <img
          src={src}
          alt={name}
          loading="lazy"
          className="h-full w-full object-contain grayscale transition-[filter] duration-(--dur-fast) hover:grayscale-0"
        />
      ) : (
        <span className="text-center text-xs text-ink-3">{name}</span>
      )}
    </div>
  );
}
