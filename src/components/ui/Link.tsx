import NextLink from "next/link";

import { cx } from "@/lib/cx";

/**
 * A text link. Always a real anchor (docs/08 section A1: internal links are
 * never JS-only buttons), and external links always carry rel="noopener
 * noreferrer".
 */
export function TextLink({
  href,
  children,
  className,
  newTab = false,
  ...rest
}: Omit<React.ComponentProps<typeof NextLink>, "href" | "className" | "children"> & {
  href: string;
  children: React.ReactNode;
  className?: string | undefined;
  newTab?: boolean;
}) {
  return (
    <NextLink
      href={href}
      className={cx(
        // brand-deep, not brand: plain brand is 4.46:1 on the muted surface.
        "text-brand-deep underline decoration-brand-deep/35 underline-offset-4",
        "transition-colors duration-(--dur-fast) hover:decoration-brand-deep",
        "[[data-theme='inverse']_&]:text-brand-bright [[data-theme='inverse']_&]:decoration-brand-bright/40",
        className,
      )}
      {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...rest}
    >
      {children}
    </NextLink>
  );
}
