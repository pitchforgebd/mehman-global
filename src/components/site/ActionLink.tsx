import NextLink from "next/link";

import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import { resolveOrNull, type LinkIndex, type LinkValue } from "@/sections/link";

/**
 * Renders a stored `LinkValue` — docs/04 section 3.
 *
 * One component so that resolving an id, choosing between a button and a text
 * link, and setting `rel`/`target` happen the same way everywhere. A popup
 * link carries `data-popup`: the href is the real page, so the link works
 * before hydration and in a new tab, and Phase 3 intercepts the click.
 */
export function ActionLink({
  link,
  index,
  icon,
  size = "md",
  className,
}: {
  link: LinkValue;
  index: LinkIndex;
  icon?: "arrowRight";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const resolved = resolveOrNull(link, index);
  if (!resolved) return null;
  const rest = {
    ...(resolved.target ? { target: resolved.target } : {}),
    ...(resolved.rel ? { rel: resolved.rel } : {}),
    ...(resolved.popup ? { "data-popup": resolved.popup } : {}),
  };

  if (resolved.style === "link") {
    return (
      <NextLink
        href={resolved.href}
        {...rest}
        className={cx(
          "inline-flex items-center gap-1.5 text-sm font-medium text-brand-deep",
          "[[data-theme='inverse']_&]:text-brand-on-band",
          "underline-offset-4 hover:underline",
          className,
        )}
      >
        {resolved.label}
        {icon ? <Icon name={icon} size="sm" decorative /> : null}
      </NextLink>
    );
  }

  return (
    <ButtonLink
      href={resolved.href}
      variant={resolved.style}
      size={size}
      {...(icon ? { icon } : {})}
      {...rest}
      {...(className ? { className } : {})}
    >
      {resolved.label}
    </ButtonLink>
  );
}
