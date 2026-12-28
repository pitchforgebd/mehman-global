"use client";

import * as m from "motion/react-m";

import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

/**
 * The control row both sliders use — docs/09 section 5.
 *
 * There are two sliders on the site and they work differently: the hero
 * crossfades one slide at a time, the testimonials track scrolls three cards at
 * a time. What they must not have is two sets of pause, keyboard and focus
 * bugs, so the part a visitor actually operates is one component (D-072).
 *
 * `tone` is the same idea as D-053: paper controls on the band, ink controls on
 * a light section. The buttons are circular (D-078), which is the shape the
 * owner's reference design uses for every "go" control.
 */
export type SliderTone = "inverse" | "default";

export function SliderButton({
  onClick,
  icon,
  label,
  tone,
  disabled = false,
}: {
  onClick: () => void;
  icon: "caretLeft" | "caretRight" | "play" | "minus";
  label: string;
  tone: SliderTone;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cx(
        "flex size-[2.875rem] items-center justify-center rounded-full border-2 transition-colors duration-(--dur-fast)",
        "disabled:cursor-default disabled:opacity-40",
        tone === "inverse"
          ? "border-paper/40 text-paper enabled:hover:border-paper enabled:hover:bg-paper enabled:hover:text-brand-band"
          : "border-rule text-ink-2 enabled:hover:border-ink enabled:hover:text-ink",
      )}
    >
      <Icon name={icon} size="sm" label={label} />
    </button>
  );
}

/**
 * Index, progress line, and the buttons. A progress line and `01 / 03` rather
 * than dots, with a real pause control, because a carousel that cannot be
 * paused fails WCAG 2.2.
 */
export function SliderRail({
  position,
  count,
  progress,
  tone,
  onPrev,
  onNext,
  prevLabel,
  nextLabel,
  pause,
  atStart = false,
  atEnd = false,
  className,
}: {
  /** 1-based, shown on the left. */
  position: number;
  count: number;
  /** 0 to 1, the width of the filled part of the line. */
  progress: number;
  tone: SliderTone;
  onPrev: () => void;
  onNext: () => void;
  prevLabel: string;
  nextLabel: string;
  /** Omitted when there is nothing to pause — a static track, or reduced motion. */
  pause?: { paused: boolean; toggle: () => void } | undefined;
  atStart?: boolean;
  atEnd?: boolean;
  className?: string | undefined;
}) {
  return (
    <div className={cx("flex items-center gap-4", className)}>
      <span className={cx("tabular text-label", tone === "inverse" ? "text-paper" : "text-ink-3")}>
        {String(position).padStart(2, "0")} / {String(count).padStart(2, "0")}
      </span>

      <div
        data-carousel-track
        className={cx("relative h-px flex-1", tone === "inverse" ? "bg-paper/35" : "bg-rule")}
      >
        <m.span
          className={cx(
            "absolute inset-y-0 left-0 block origin-left",
            tone === "inverse" ? "bg-paper" : "bg-brand",
          )}
          animate={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%` }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>

      <div className="flex items-center gap-2">
        <SliderButton
          onClick={onPrev}
          icon="caretLeft"
          label={prevLabel}
          tone={tone}
          disabled={atStart}
        />
        {pause ? (
          <SliderButton
            onClick={pause.toggle}
            icon={pause.paused ? "play" : "minus"}
            label={pause.paused ? "Resume slideshow" : "Pause slideshow"}
            tone={tone}
          />
        ) : null}
        <SliderButton
          onClick={onNext}
          icon="caretRight"
          label={nextLabel}
          tone={tone}
          disabled={atEnd}
        />
      </div>
    </div>
  );
}
