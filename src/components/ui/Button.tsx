import NextLink from "next/link";

import { Icon } from "@/icons/Icon";
import type { IconName } from "@/icons/registry";
import { cx } from "@/lib/cx";
import { variants } from "@/lib/variants";

/**
 * docs/09 section 5 — primary is the green fill, secondary an outline, link
 * underlines on hover.
 *
 * The surface decides the pair (D-166): yellow and white-outline on petrol and
 * on the green band, petrol and ink-outline on the yellow band. The variants
 * carry the overrides, so there is one component and no "onDark" set.
 */
const button = variants({
  base: [
    "relative inline-flex items-center justify-center gap-2 rounded-sm",
    "font-semibold whitespace-nowrap",
    "transition-colors duration-(--dur-fast) ease-(--ease-out-soft)",
    "disabled:pointer-events-none disabled:opacity-50",
    "group/btn",
  ].join(" "),
  variants: {
    variant: {
      primary: [
        "bg-brand text-brand-ink hover:bg-brand-deep",
        "[[data-theme='inverse']_&]:bg-sun [[data-theme='inverse']_&]:text-ink",
        "[[data-theme='inverse']_&]:hover:bg-sun-hover",
        "[[data-surface='sun']_&]:bg-brand-band [[data-surface='sun']_&]:hover:bg-band-2",
      ].join(" "),
      secondary: [
        "border-brand-band text-brand-band border-2 bg-transparent",
        "hover:bg-brand-band hover:text-paper",
        "[[data-theme='inverse']_&]:border-paper/60 [[data-theme='inverse']_&]:text-paper",
        "[[data-theme='inverse']_&]:hover:border-paper [[data-theme='inverse']_&]:hover:bg-paper",
        "[[data-theme='inverse']_&]:hover:text-brand-band",
      ].join(" "),
      ghost: [
        "text-ink-2 hover:text-ink hover:bg-paper-2",
        "[[data-theme='inverse']_&]:text-paper/80 [[data-theme='inverse']_&]:hover:text-paper",
        "[[data-theme='inverse']_&]:hover:bg-paper/10",
      ].join(" "),
      link: [
        "text-brand-deep h-auto p-0 underline underline-offset-4 hover:no-underline",
        "[[data-theme='inverse']_&]:text-brand-on-band",
      ].join(" "),
    },
    size: {
      sm: "h-9 px-3 text-sm",
      md: "h-11 px-5 text-base",
      lg: "min-h-[3.125rem] px-6 py-2.5 text-base",
    },
    block: { true: "w-full", false: "" },
  },
  defaults: { variant: "primary", size: "md", block: false },
  compound: [{ when: { variant: "link" }, class: "h-auto px-0" }],
});

type Variant = "primary" | "secondary" | "ghost" | "link";
type Size = "sm" | "md" | "lg";

type SharedProps = {
  children: React.ReactNode;
  variant?: Variant;
  size?: Size;
  block?: boolean;
  /** Trailing icon. `arrowRight` nudges on hover — the one motion buttons get. */
  icon?: IconName | undefined;
  iconPosition?: "start" | "end";
  className?: string | undefined;
};

export function Button({
  children,
  variant,
  size,
  block,
  icon,
  iconPosition = "end",
  className,
  type = "button",
  ...rest
}: SharedProps & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={cx(button({ variant, size, block }), className)} {...rest}>
      <ButtonInner icon={icon} iconPosition={iconPosition}>
        {children}
      </ButtonInner>
    </button>
  );
}

export function ButtonLink({
  children,
  href,
  variant,
  size,
  block,
  icon,
  iconPosition = "end",
  className,
  newTab = false,
  ...rest
}: SharedProps &
  Omit<React.ComponentProps<typeof NextLink>, "href" | "className" | "children"> & {
    href: string;
    newTab?: boolean;
  }) {
  return (
    <NextLink
      href={href}
      className={cx(button({ variant, size, block }), className)}
      {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...rest}
    >
      <ButtonInner icon={icon} iconPosition={iconPosition}>
        {children}
      </ButtonInner>
    </NextLink>
  );
}

function ButtonInner({
  children,
  icon,
  iconPosition,
}: {
  children: React.ReactNode;
  icon?: IconName | undefined;
  iconPosition: "start" | "end";
}) {
  if (!icon) return <>{children}</>;

  const glyph = (
    <Icon
      name={icon}
      size="sm"
      decorative
      className={cx(
        "transition-transform duration-(--dur-fast) ease-(--ease-out-soft)",
        icon === "arrowRight" && "group-hover/btn:translate-x-0.5",
        icon === "arrowLeft" && "group-hover/btn:-translate-x-0.5",
      )}
    />
  );

  return iconPosition === "start" ? (
    <>
      {glyph}
      {children}
    </>
  ) : (
    <>
      {children}
      {glyph}
    </>
  );
}
