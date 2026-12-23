"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import { mediaImgProps } from "@/lib/media-url";

/**
 * Opens a gallery image full size — docs/03 section 3.3.
 *
 * A native `<dialog>` with `showModal()`, which brings the focus trap, the
 * backdrop and Escape with it rather than reimplementing all three. The grid
 * itself is server-rendered and passed in as `children`: without JavaScript
 * the images are all still there at full width, just not zoomable.
 *
 * Arrow keys move between images, and the alt text travels with them, because
 * a lightbox that drops the description is worse than no lightbox.
 */
export function Lightbox({
  images,
  children,
  className,
}: {
  images: { src: string; alt: string; caption?: string | undefined }[];
  children: React.ReactNode;
  className?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState<number | null>(null);

  const open = useCallback((next: number) => {
    setIndex(next);
    dialogRef.current?.showModal();
  }, []);

  const close = useCallback(() => {
    dialogRef.current?.close();
    setIndex(null);
  }, []);

  const move = useCallback(
    (delta: number) =>
      setIndex((current) =>
        current === null ? null : (current + delta + images.length) % images.length,
      ),
    [images.length],
  );

  // The grid is server-rendered, so the click handler is attached here rather
  // than on each figure: that keeps the images out of the client bundle.
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const all = Array.from(grid.querySelectorAll("img"));
    // Reachable by keyboard too: each picture becomes a focusable control once
    // the script has loaded (without it they are plain full-width images, so
    // nothing promises an action that cannot happen). The alt text stays the
    // accessible name.
    for (const img of all) {
      img.tabIndex = 0;
      img.setAttribute("role", "button");
      img.setAttribute("aria-haspopup", "dialog");
    }

    const openFrom = (target: EventTarget | null) => {
      const img = (target as HTMLElement | null)?.closest("img");
      const position = img ? all.indexOf(img) : -1;
      if (position >= 0) open(position);
      return position >= 0;
    };
    const onClick = (event: MouseEvent) => {
      openFrom(event.target);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.key === "Enter" || event.key === " ") && openFrom(event.target)) {
        event.preventDefault();
      }
    };

    grid.addEventListener("click", onClick);
    grid.addEventListener("keydown", onKeyDown);
    return () => {
      grid.removeEventListener("click", onClick);
      grid.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const current = index === null ? null : images[index];

  return (
    <>
      <div
        ref={gridRef}
        className={cx(
          "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 [&_img]:cursor-zoom-in [&_img]:focus-visible:outline-2 [&_img]:focus-visible:outline-offset-2 [&_img]:focus-visible:outline-brand",
          className,
        )}
      >
        {children}
      </div>

      <dialog
        ref={dialogRef}
        onClose={() => setIndex(null)}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") move(1);
          if (event.key === "ArrowLeft") move(-1);
        }}
        className="m-auto max-h-[90dvh] w-[min(92vw,70rem)] rounded-lg bg-paper p-0 backdrop:bg-ink/80"
      >
        {current ? (
          <figure className="flex flex-col">
            {/* eslint-disable-next-line @next/next/no-img-element -- plain file
                until the media library lands in Phase 4. */}
            <img
              {...mediaImgProps(current.src)}
              sizes="min(92vw, 70rem)"
              alt={current.alt}
              className="max-h-[70dvh] w-full bg-ink object-contain"
            />
            <figcaption className="flex items-center justify-between gap-4 p-4">
              <span className="text-sm text-ink-2">{current.caption ?? current.alt}</span>
              <span className="tabular shrink-0 text-code text-ink-3">
                {(index ?? 0) + 1} / {images.length}
              </span>
            </figcaption>
          </figure>
        ) : null}

        <div className="absolute top-3 right-3 flex items-center gap-1">
          {images.length > 1 ? (
            <>
              <Control onClick={() => move(-1)} icon="caretLeft" label="Previous image" />
              <Control onClick={() => move(1)} icon="caretRight" label="Next image" />
            </>
          ) : null}
          <Control onClick={close} icon="close" label="Close" />
        </div>
      </dialog>
    </>
  );
}

function Control({
  onClick,
  icon,
  label,
}: {
  onClick: () => void;
  icon: "caretLeft" | "caretRight" | "close";
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-sm bg-paper/90 p-2 text-ink transition-colors duration-(--dur-fast) hover:bg-paper-2"
    >
      <Icon name={icon} size="sm" label={label} />
    </button>
  );
}
