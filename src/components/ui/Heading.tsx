import { cx } from "@/lib/cx";

/**
 * The shared section heading block — docs/04 section 2.
 *
 * The eyebrow is a pill (D-078): a rounded chip in the brand colour above the
 * title, which is how every section in the owner's reference design announces
 * itself. It replaced a plain mono label, which was quiet to the point of
 * being missed.
 *
 * Every section can carry an eyebrow, title and subtitle with one consistent
 * typographic treatment. `level` keeps the document outline correct
 * (docs/08 section A1: one h1, sections use h2, cards h3) while `size` controls
 * how it looks, so the two never have to be traded off against each other.
 */
export function Heading({
  eyebrow,
  title,
  subtitle,
  align = "start",
  level = 2,
  size = "h2",
  id,
  className,
}: {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  align?: "start" | "center";
  level?: 1 | 2 | 3;
  size?: "display-xl" | "display-lg" | "h2" | "h3";
  id?: string;
  className?: string;
}) {
  if (!eyebrow && !title && !subtitle) return null;

  const Tag = `h${level}` as const;
  const sizeClass = {
    "display-xl": "text-display-xl",
    "display-lg": "text-display-lg",
    h2: "text-h2",
    h3: "text-h3",
  }[size];

  return (
    <div
      className={cx(
        "flex flex-col gap-3",
        align === "center" && "items-center text-center",
        className,
      )}
    >
      {eyebrow ? <PillEyebrow>{eyebrow}</PillEyebrow> : null}
      {title ? (
        <Tag id={id} className={cx(sizeClass, "text-balance")}>
          {title}
        </Tag>
      ) : null}
      {subtitle ? (
        <p
          className={cx(
            "measure text-body-lg text-ink-2",
            // On ink, ink-2 is 2.03:1. paper/70 blends to 8.16:1.
            "[[data-theme='inverse']_&]:text-paper/70",
            align === "center" && "mx-auto",
          )}
        >
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

/**
 * The eyebrow chip. **Sentence case** (D-029): the reference design sets these
 * in uppercase with wide tracking, which is a template tell and hurts
 * readability at 13px. The shape is what carries it, not the capitals.
 */
export function PillEyebrow({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string | undefined;
}) {
  return (
    <span
      className={cx(
        "inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-label",
        // A tint is a new surface: brand-deep clears AA on it, plain brand does
        // not by enough of a margin to keep (D-039).
        "bg-brand/10 text-brand-deep",
        "[[data-theme='inverse']_&]:bg-paper/12 [[data-theme='inverse']_&]:text-paper",
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
