"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import NextLink from "next/link";

import { Icon } from "@/icons/Icon";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { Logo } from "@/components/site/Logo";
import { MobileNav } from "@/components/site/MobileNav";
import type { NavItem, SiteNav } from "@/components/site/nav-data";
import type { PublicSettings } from "@/content/contract";
import { popupProps } from "@/lib/popup-props";
import { cx } from "@/lib/cx";
import { telHref } from "@/lib/url";

/**
 * docs/09 section 5, D-166 — a petrol strip with the licence and direct
 * contact, then a white bar: logo and name left, menu, the two actions right.
 *
 * The bar sticks and the strip scrolls away. The full menu needs 1280px; below
 * that the drawer takes over, so the name never fights the menu for room.
 *
 * Dropdown parents that have no page are <button>, never href="#" — that is
 * both docs/08 section A1 and one of the reference-site defects docs/00
 * section 6 tells us not to reproduce.
 */
export function Header({
  nav,
  settings,
  logoSrc,
}: {
  nav: SiteNav;
  settings: PublicSettings;
  logoSrc?: string | undefined;
}) {
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<number | null>(null);

  // Any route change closes everything. Adjusted during render rather than in
  // an effect: this is state derived from a prop changing, so an effect would
  // render once with the menu still open and then again to close it.
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpenMenu(null);
    setMobileOpen(false);
  }

  // Esc closes the open dropdown, and a click outside does the same.
  useEffect(() => {
    if (!openMenu) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // The link in focus is about to go: hand focus back to the button that
      // opened the menu, or the next Tab starts again at the top of the page.
      if (navRef.current?.contains(document.activeElement)) {
        navRef.current.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus();
      }
      setOpenMenu(null);
    };
    const onPointer = (event: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) setOpenMenu(null);
    };

    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [openMenu]);

  function scheduleClose() {
    closeTimer.current = window.setTimeout(() => setOpenMenu(null), 120);
  }
  function cancelClose() {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }

  return (
    <>
      <div className="bg-brand-band text-paper/80" data-theme="inverse">
        <Container className="flex min-h-[2.625rem] items-center justify-between gap-5 text-[0.9rem]">
          <span className="hidden md:block">
            Govt. licence <b className="font-[650] text-paper">{settings.licenceNumber}</b>
            {settings.associations.length ? (
              <> &middot; {settings.associations.join(", ")} member</>
            ) : null}
          </span>
          <div className="flex w-full justify-between gap-3 md:w-auto md:gap-6">
            <a
              href={telHref(settings.contact.phone)}
              className="flex min-h-[2.625rem] shrink-0 items-center gap-2 whitespace-nowrap transition-colors duration-(--dur-fast) hover:text-paper"
            >
              <Icon name="phone" size="sm" decorative />
              {settings.contact.phone}
            </a>
            <a
              href={`mailto:${settings.contact.email}`}
              className="flex min-h-[2.625rem] min-w-0 items-center gap-2 transition-colors duration-(--dur-fast) hover:text-paper"
            >
              <Icon name="email" size="sm" decorative />
              <span className="truncate">{settings.contact.email}</span>
            </a>
          </div>
        </Container>
      </div>

      <header
        data-site-header
        data-header-bar
        className="sticky top-0 z-40 bg-paper shadow-[0_1px_0_var(--color-rule)]"
      >
        <Container className="flex min-h-[4.5rem] items-center gap-6 py-1.5 md:min-h-[5.25rem]">
          <Logo
            className="mr-auto min-w-0"
            // Five menu items leave room for the name at 1280px. A sixth one
            // takes it until 1440px, a longer menu until 1536px.
            wordmarkClassName={
              nav.header.length > 6
                ? "xl:sr-only 2xl:not-sr-only"
                : nav.header.length > 5
                  ? "xl:sr-only min-[90rem]:not-sr-only"
                  : undefined
            }
            logoSrc={logoSrc}
            scale={settings.branding.logoScale}
            siteName={settings.siteName}
            licenceNumber={settings.licenceNumber}
          />

          <nav
            ref={navRef}
            aria-label="Primary"
            className="hidden items-center gap-1 xl:flex"
            onMouseLeave={scheduleClose}
            onMouseEnter={cancelClose}
          >
            {nav.header.map((item) => (
              <NavEntry
                key={item.label}
                item={item}
                pathname={pathname}
                isOpen={openMenu === item.label}
                onOpen={() => {
                  cancelClose();
                  setOpenMenu(item.label);
                }}
                onClose={() => setOpenMenu(null)}
              />
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <ButtonLink
              href={nav.ctas.secondary.href}
              variant="secondary"
              className="h-[2.875rem] px-4 text-[0.96rem]"
              {...popupProps(nav.ctas.secondary)}
            >
              {nav.ctas.secondary.label}
            </ButtonLink>
            <ButtonLink
              href={nav.ctas.primary.href}
              icon="arrowRight"
              className="h-[2.875rem] px-4 text-[0.96rem]"
              {...popupProps(nav.ctas.primary)}
            >
              {nav.ctas.primary.label}
            </ButtonLink>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-expanded={mobileOpen}
            className="grid size-12 shrink-0 place-items-center rounded-sm bg-paper-2 text-brand-band xl:hidden"
          >
            <Icon name="menu" size="lg" label="Open menu" />
          </button>
        </Container>

        <MobileNav nav={nav} open={mobileOpen} onClose={() => setMobileOpen(false)} />
      </header>
    </>
  );
}

function NavEntry({
  item,
  pathname,
  isOpen,
  onOpen,
  onClose,
}: {
  item: NavItem;
  pathname: string;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const active =
    item.href === pathname || (item.href !== "/" && item.href && pathname.startsWith(item.href));
  const hasChildren = Boolean(item.children?.length);

  const triggerClasses = cx(
    "flex min-h-[2.875rem] items-center gap-1.5 px-2.5 text-base leading-none font-[550] whitespace-nowrap",
    "transition-colors duration-(--dur-fast)",
    active
      ? "text-brand-deep shadow-[inset_0_-3px_0_var(--color-sun)]"
      : "rounded-sm text-ink hover:text-brand-deep",
  );

  if (!hasChildren) {
    return (
      <NextLink
        href={item.href ?? "/"}
        className={triggerClasses}
        aria-current={active ? "page" : undefined}
      >
        {item.label}
      </NextLink>
    );
  }

  return (
    <div className="relative" onMouseEnter={onOpen}>
      {item.href ? (
        // The parent is a real page, so it stays a link; the caret is a
        // separate control so keyboard users can reach both.
        <span className="flex items-center">
          <NextLink
            href={item.href}
            className={triggerClasses}
            aria-current={active ? "page" : undefined}
          >
            {item.label}
          </NextLink>
          <button
            type="button"
            onClick={() => (isOpen ? onClose() : onOpen())}
            aria-expanded={isOpen}
            className="-ml-2 grid min-h-[2.875rem] w-7 place-items-center rounded-sm text-ink-2 hover:text-brand-deep"
          >
            <Icon
              name="caretDown"
              size="sm"
              label={`${isOpen ? "Hide" : "Show"} ${item.label} submenu`}
              className={cx("transition-transform duration-(--dur-fast)", isOpen && "rotate-180")}
            />
          </button>
        </span>
      ) : (
        <button
          type="button"
          onClick={() => (isOpen ? onClose() : onOpen())}
          aria-expanded={isOpen}
          className={triggerClasses}
        >
          {item.label}
          <Icon
            name="caretDown"
            size="sm"
            decorative
            className={cx("transition-transform duration-(--dur-fast)", isOpen && "rotate-180")}
          />
        </button>
      )}

      {isOpen ? (
        <ul
          data-menu-panel
          className="absolute top-full left-0 z-50 w-[19.5rem] border-t-[3px] border-sun bg-paper p-2.5 shadow-(--shadow-lift-hover)"
        >
          {item.children?.map((child) => (
            <li key={child.label}>
              <NextLink
                href={child.href ?? "/"}
                onClick={onClose}
                aria-current={child.href === pathname ? "page" : undefined}
                className="block rounded-xs px-3.5 py-[0.6875rem] text-base leading-[1.3] text-ink transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-brand-deep aria-[current=page]:bg-paper-2 aria-[current=page]:text-brand-deep"
              >
                {child.label}
              </NextLink>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
