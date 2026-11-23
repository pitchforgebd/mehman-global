import { cx } from "@/lib/cx";
import { variants } from "@/lib/variants";

/**
 * Quiet meta, not a glowing pill (unslop). Used for accent tags on cards and
 * for licence/membership badges next to the company name.
 */
const badge = variants({
  base: "text-label inline-flex items-center gap-1.5 rounded-xs px-2 py-1",
  variants: {
    tone: {
      // A tint lightens the surface, so text on one needs the deep shade, not
      // the normal brand/accent colour. On ink the tinted-chip approach cannot
      // reach 4.5:1 with a coloured text, so inverse badges use paper text.
      neutral:
        "bg-paper-2 text-ink-2 [[data-theme='inverse']_&]:bg-paper/10 [[data-theme='inverse']_&]:text-paper",
      brand:
        "bg-brand/10 text-brand-deep [[data-theme='inverse']_&]:bg-paper/10 [[data-theme='inverse']_&]:text-paper",
      accent:
        "bg-accent/10 text-accent-deep [[data-theme='inverse']_&]:bg-paper/10 [[data-theme='inverse']_&]:text-paper",
      outline:
        "border-rule text-ink-2 border [[data-theme='inverse']_&]:border-paper/25 [[data-theme='inverse']_&]:text-paper",
    },
  },
  defaults: { tone: "neutral" },
});

export function Badge({
  children,
  tone,
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "brand" | "accent" | "outline";
  className?: string;
}) {
  return <span className={cx(badge({ tone }), className)}>{children}</span>;
}

/**
 * A label/value pair, like `LICENCE RL-2337`. This is how the company
 * identifies itself throughout the site.
 */
export function DataBadge({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-2 rounded-xs border border-rule px-2.5 py-1.5 text-label",
        "[[data-theme='inverse']_&]:border-paper/25",
        className,
      )}
    >
      <span className="text-ink-3 [[data-theme='inverse']_&]:text-paper/60">{label}</span>
      <span className="tabular text-ink [[data-theme='inverse']_&]:text-paper">{value}</span>
    </span>
  );
}
