import { cx } from "@/lib/cx";
import { variants } from "@/lib/variants";

/**
 * docs/09 section 5 — bordered, square-ish, hover moves the border to brand.
 * No floating cards with large soft shadows: the system uses rules, not depth.
 */
const card = variants({
  base: "border-rule relative flex flex-col border transition-[color,background-color,border-color,box-shadow,transform] duration-(--dur-fast) ease-(--ease-out-soft) [[data-theme='inverse']_&]:border-paper/20",
  variants: {
    tone: {
      paper: "bg-paper",
      muted: "bg-paper-2",
      transparent: "bg-transparent",
    },
    interactive: {
      // A shadow step and a border that moves to brand. No lift: a card that
      // jumps under the cursor is what unslop bans, and with the reference
      // design's cards on nearly every section it was happening five times a
      // page (D-078).
      true: "shadow-(--shadow-card) hover:border-brand hover:shadow-(--shadow-card-hover) [[data-theme='inverse']_&]:hover:border-brand-bright",
      false: "",
    },
    padding: {
      none: "",
      sm: "p-4",
      md: "p-5 md:p-6",
      lg: "p-6 md:p-8",
    },
    radius: { sm: "rounded-sm", md: "rounded-md", lg: "rounded-lg", none: "rounded-none" },
  },
  defaults: { tone: "paper", interactive: false, padding: "md", radius: "md" },
});

export function Card({
  children,
  className,
  tone,
  interactive,
  padding,
  radius,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string | undefined;
  tone?: "paper" | "muted" | "transparent";
  interactive?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
  radius?: "sm" | "md" | "lg" | "none";
  as?: "div" | "article" | "li";
}) {
  return (
    <Tag className={cx(card({ tone, interactive, padding, radius }), className)}>{children}</Tag>
  );
}

/**
 * A document shown as paper on a desk — the only place the system allows a
 * shadow (docs/09 section 5). Used by the legal-documents and demand-letter
 * galleries in Phase 2.
 */
export function PaperCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string | undefined;
}) {
  return (
    <div
      className={cx(
        "rounded-xs border border-rule bg-white p-3 shadow-(--shadow-paper)",
        className,
      )}
    >
      {children}
    </div>
  );
}
