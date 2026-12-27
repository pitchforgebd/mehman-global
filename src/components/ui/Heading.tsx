import { cx } from "@/lib/cx";

/**
 * The shared section heading block — docs/04 section 2.
 *
 * The eyebrow is one line of green type above the title, yellow on petrol
 * (D-166, replacing the pill of D-078).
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
        "flex max-w-[44rem] flex-col gap-3",
        align === "center" && "mx-auto items-center text-center",
        className,
      )}
    >
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      {title ? (
        <Tag id={id} className={cx(sizeClass, "text-balance")}>
          {title}
        </Tag>
      ) : null}
      {subtitle ? (
        <p
          className={cx(
            "measure text-body-lg text-ink-2",
            "mt-1 [[data-theme='inverse']_&]:text-paper/80",
            align === "center" && "mx-auto",
          )}
        >
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

export function Eyebrow({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string | undefined;
}) {
  return (
    <p
      className={cx(
        "text-base font-semibold text-brand-deep",
        "[[data-theme='inverse']_&]:text-brand-on-band",
        className,
      )}
    >
      {children}
    </p>
  );
}
