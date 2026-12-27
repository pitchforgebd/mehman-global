"use client";

import NextLink from "next/link";

import { Drawer } from "@/components/ui/Drawer";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/icons/Icon";
import type { SiteNav } from "@/components/site/nav-data";
import { popupProps } from "@/lib/popup-props";

/**
 * docs/03 section 2 — full-height drawer, accordion sub-menus, both CTAs pinned
 * at the bottom.
 *
 * Sub-menus are native <details>, so they work before hydration and need no
 * state. The drawer itself is a native <dialog>, so the focus trap is the
 * browser's (D-022).
 */
export function MobileNav({
  open,
  onClose,
  nav,
}: {
  open: boolean;
  onClose: () => void;
  nav: SiteNav;
}) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Menu"
      footer={
        <div className="flex flex-col gap-2">
          <ButtonLink
            href={nav.ctas.primary.href}
            block
            size="lg"
            icon="arrowRight"
            onClick={onClose}
            {...popupProps(nav.ctas.primary)}
          >
            {nav.ctas.primary.label}
          </ButtonLink>
          <ButtonLink
            href={nav.ctas.secondary.href}
            variant="secondary"
            size="lg"
            block
            onClick={onClose}
            {...popupProps(nav.ctas.secondary)}
          >
            {nav.ctas.secondary.label}
          </ButtonLink>
        </div>
      }
    >
      <nav aria-label="Mobile">
        <ul className="flex flex-col divide-y divide-rule">
          {nav.header.map((item) => (
            <li key={item.label}>
              {item.children?.length ? (
                <details className="group/m">
                  <summary className="flex min-h-[3.25rem] cursor-pointer list-none items-center justify-between py-3.5 text-[1.1rem] font-[550] text-ink [&::-webkit-details-marker]:hidden">
                    {item.label}
                    <Icon
                      name="caretDown"
                      size="md"
                      decorative
                      className="text-ink-3 transition-transform duration-(--dur-fast) group-open/m:rotate-180"
                    />
                  </summary>
                  <ul className="flex flex-col gap-1 pb-3 pl-3">
                    {item.href ? (
                      <li>
                        <NextLink
                          href={item.href}
                          onClick={onClose}
                          className="block py-2.5 text-base text-ink-2 hover:text-brand-deep"
                        >
                          {item.label} overview
                        </NextLink>
                      </li>
                    ) : null}
                    {item.children.map((child) => (
                      <li key={child.label}>
                        <NextLink
                          href={child.href ?? "/"}
                          onClick={onClose}
                          className="block py-2.5 text-base text-ink-2 hover:text-brand-deep"
                        >
                          {child.label}
                        </NextLink>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : (
                <NextLink
                  href={item.href ?? "/"}
                  onClick={onClose}
                  className="block min-h-[3.25rem] py-3.5 text-[1.1rem] font-[550] text-ink hover:text-brand-deep"
                >
                  {item.label}
                </NextLink>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </Drawer>
  );
}
