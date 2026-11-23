"use client";

import { useCallback, useRef } from "react";

import { useModalDialog } from "@/components/ui/use-modal-dialog";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

export type LightboxItem = { src: string; alt: string; caption?: string };

/**
 * Gallery and document lightbox — docs/03 section 3.3 requires keyboard and
 * swipe, and that closing returns focus to the tile that opened it.
 *
 * Same native <dialog> foundation as Dialog (D-022): the browser supplies the
 * focus trap and Esc. Arrow keys move between items; a horizontal swipe does
 * the same on touch.
 */
export function Lightbox({
  items,
  index,
  onClose,
  onIndexChange,
}: {
  items: LightboxItem[];
  /** null closes the lightbox. */
  index: number | null;
  onClose: () => void;
  onIndexChange: (index: number) => void;
}) {
  const touchStartX = useRef<number | null>(null);
  const open = index !== null;
  const { ref, dismissProps } = useModalDialog({ open, onClose });

  const move = useCallback(
    (delta: number) => {
      if (index === null) return;
      onIndexChange((index + delta + items.length) % items.length);
    },
    [index, items.length, onIndexChange],
  );

  const current = index === null ? undefined : items[index];
  if (index === null || !current) {
    return <dialog ref={ref} className="hidden" />;
  }

  return (
    <dialog
      ref={ref}
      aria-label="Image viewer"
      {...dismissProps}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          move(1);
        }
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          move(-1);
        }
      }}
      onTouchStart={(event) => {
        touchStartX.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        const start = touchStartX.current;
        const end = event.changedTouches[0]?.clientX;
        if (start === null || end === undefined) return;
        if (Math.abs(end - start) > 48) move(end < start ? 1 : -1);
        touchStartX.current = null;
      }}
      className="m-0 h-dvh max-h-dvh w-dvw max-w-dvw bg-ink/95 p-0 backdrop:bg-ink/95 open:flex open:flex-col"
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3">
        <span className="tabular text-label text-paper/70">
          {index + 1} / {items.length}
        </span>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          className="rounded-xs p-2 text-paper/70 transition-colors duration-(--dur-fast) hover:text-paper"
        >
          <Icon name="close" size="lg" label="Close viewer" />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4">
        {items.length > 1 ? <LightboxArrow direction="left" onClick={() => move(-1)} /> : null}

        {/* eslint-disable-next-line @next/next/no-img-element -- lightbox shows
            the full-size original, which the variant-based MediaImage loader
            (docs/11 section 4) deliberately does not produce. */}
        <img src={current.src} alt={current.alt} className="max-h-full max-w-full object-contain" />

        {items.length > 1 ? <LightboxArrow direction="right" onClick={() => move(1)} /> : null}
      </div>

      {current.caption ? (
        <p className="mx-auto max-w-2xl px-4 py-4 text-center text-sm text-paper/80">
          {current.caption}
        </p>
      ) : null}
    </dialog>
  );
}

function LightboxArrow({
  direction,
  onClick,
}: {
  direction: "left" | "right";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "absolute top-1/2 -translate-y-1/2 rounded-sm p-3 text-paper/70 transition-colors duration-(--dur-fast) hover:bg-paper/10 hover:text-paper",
        direction === "left" ? "left-2" : "right-2",
      )}
    >
      <Icon
        name={direction === "left" ? "caretLeft" : "caretRight"}
        size="lg"
        label={direction === "left" ? "Previous image" : "Next image"}
      />
    </button>
  );
}
