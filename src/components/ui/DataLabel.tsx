import { cx } from "@/lib/cx";

/**
 * The signature — docs/09 section 1.
 *
 * Mono, uppercase, positive tracking. Carries route codes (DAC to DOH), the
 * licence number RL-2337, deployment counts and section eyebrows. It is the one
 * detail that is unmistakably this company, so it appears consistently and
 * nowhere decorative.
 */
export function DataLabel({
  children,
  className,
  as: Tag = "span",
  tone = "muted",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "span" | "p" | "div" | "dt";
  tone?: "muted" | "accent" | "inherit";
}) {
  return (
    <Tag
      className={cx(
        "text-label",
        tone === "muted" && "text-ink-3 [[data-theme='inverse']_&]:text-paper/70",
        tone === "accent" && "text-accent [[data-theme='inverse']_&]:text-accent-bright",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

/**
 * A route code pair, e.g. DAC to DOH. Rendered as one unit so it never wraps
 * mid-route, with the arrow hidden from screen readers and the real words
 * supplied instead.
 */
export function RouteCode({
  from,
  to,
  className,
}: {
  from: string;
  to: string;
  className?: string;
}) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 text-label text-ink-3", className)}>
      <span>{from}</span>
      <span aria-hidden="true">&rarr;</span>
      <span className="sr-only">to</span>
      <span>{to}</span>
    </span>
  );
}
