import { cx } from "@/lib/cx";

/**
 * The logo wall marquee — docs/12 section 3 requires CSS keyframes, not JS.
 *
 * A server component: there is no state and no event handler, so none of this
 * ships as JavaScript. It pauses on hover and focus-within, and the global
 * reduced-motion rule in globals.css stops the animation entirely.
 */
export function Marquee({
  children,
  className,
  speedSeconds = 40,
}: {
  children: React.ReactNode;
  className?: string | undefined;
  speedSeconds?: number;
}) {
  return (
    <div
      className={cx("group/marquee relative overflow-hidden", className)}
      style={{ "--marquee-duration": `${speedSeconds}s` } as React.CSSProperties}
    >
      <div className="flex w-max animate-marquee items-center gap-12 group-focus-within/marquee:[animation-play-state:paused] group-hover/marquee:[animation-play-state:paused]">
        {children}
        {/* The duplicate makes the loop seamless; it is hidden from assistive
            tech so the logos are not announced twice. */}
        <div aria-hidden="true" className="flex items-center gap-12">
          {children}
        </div>
      </div>
    </div>
  );
}
