import { cx } from "@/lib/cx";
import { variants } from "@/lib/variants";

/**
 * docs/09 section 5 — a white card on a petrol-tinted shadow; a card that is a
 * link lifts 4px on hover (D-166, replacing the border-only card).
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
      true: "border-transparent shadow-(--shadow-lift) hover:-translate-y-1 hover:shadow-(--shadow-lift-hover)",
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
