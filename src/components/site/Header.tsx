"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import NextLink from "next/link";

import { Icon } from "@/icons/Icon";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { Logo } from "@/components/site/Logo";
import { MobileNav } from "@/components/site/MobileNav";
import { ServicesPanel } from "@/components/site/ServicesPanel";
import type { NavItem, SiteNav } from "@/components/site/nav-data";
import type { PublicSettings } from "@/content/contract";
import { popupProps } from "@/lib/popup-props";
import { cx } from "@/lib/cx";

/**
 * docs/09 section 5 — logo left, menu centre-left, CTAs right.
 *
 * **On a page with a hero it floats over the photograph** (D-079): the green
 * utility strip stays at the very top, opaque, and the nav itself becomes a
 * rounded paper bar sitting on the picture, going solid and full width once
 * the page is scrolled past the hero. This is the pass D-045's correction said
 * a transparent header would need.
 *
 * Which pages those are is decided in CSS, not here, by asking the document
 * whether `main` contains a hero (`globals.css`, `body:has(main [data-hero])`).
 * The header is in the layout and cannot be told what page it is under, and a
 * component that guesses from the pathname breaks the first time a hero is put
 * on a second page. Where `:has()` is unsupported the header simply stays
 * solid and the hero starts below it, which is what it did before.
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
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<number | null>(null);

  useEffect(() => {
    // Solid once past the hero rather than at the first pixel: the header sits
    // on a dark photograph until then, so switching too early looks twitchy.
    const onScroll = () => setScrolled(window.scrollY > 120);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
      if (event.key === "Escape") setOpenMenu(null);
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
    <header
      data-site-header
      {...(scrolled ? { "data-scrolled": "" } : {})}
      className="sticky top-0 z-40"
    >
      {/* Utility strip: licence and direct contact, above the nav. It is where
          an employer looks first and it keeps the nav itself uncluttered. */}
      <div className="hidden bg-brand-band lg:block" data-theme="inverse">
        <Container className="flex h-9 items-center justify-between gap-6">
          <span className="text-xs text-paper/70">
            Govt. licence <span className="text-code text-paper">{settings.licenceNumber}</span>
            {settings.associations.length ? (
              <> &middot; {settings.associations.join(", ")} member</>
            ) : null}
          </span>
          <div className="flex items-center gap-5">
            <a
              href={`tel:${settings.contact.phone.replace(/[^+\d]/g, "")}`}
              className="flex items-center gap-1.5 text-xs text-paper/70 transition-colors duration-(--dur-fast) hover:text-paper"
            >
              <Icon name="phone" size="sm" decorative />
              {settings.contact.phone}
            </a>
            <a
              href={`mailto:${settings.contact.email}`}
              className="flex items-center gap-1.5 text-xs text-paper/70 transition-colors duration-(--dur-fast) hover:text-paper"
            >
              <Icon name="email" size="sm" decorative />
              {settings.contact.email}
            </a>
          </div>
        </Container>
      </div>

      <div
        data-header-bar
        className={cx(
          // Opaque, not `paper/95`. At 95% the hero's display-size headline
          // showed through the bar as it scrolled under it — a grey smear of
          // letters that reads as a rendering fault, which is the "glitch" the
          // owner reported on the slider. Five percent of translucency was
          // buying nothing.
          "bg-paper transition-[background-color,border-color] duration-(--dur-base) ease-(--ease-out-soft)",
          scrolled && "border-b border-rule",
        )}
      >
        {/* The container's own element rather than <Container>, because the
            floating bar in globals.css is addressed by `data-header-inner` and
            a component drops an attribute it does not declare — TypeScript
            does not catch a hyphenated one, so this failed silently once. */}
        <div
          data-header-inner
          // `margin` is in the transition list because the floating bar sits
          // 12px down and the solid one does not: without it the bar jumps the
          // moment the scroll threshold is crossed.
          // Always `bg-paper`, floating or not. Only the outer bar changes
          // colour, so the two are never both part-way through a fade at once
          // — which showed the photograph through the middle of the header for
          // a frame. `margin` is in the transition list because the floating
          // bar sits 12px down and the solid one does not.
          className="mx-auto flex h-18 w-full max-w-(--container-site) items-center justify-between gap-6 bg-paper px-4 transition-[margin,border-radius,box-shadow] duration-(--dur-slow) ease-(--ease-out-soft) md:px-6"
        >
          <Logo
            showWordmark={false}
            logoSrc={logoSrc}
            scale={settings.branding.logoScale}
            siteName={settings.siteName}
            licenceNumber={settings.licenceNumber}
          />

          <nav
            ref={navRef}
            aria-label="Primary"
            className="hidden items-center gap-1 lg:flex"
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

          <div className="hidden items-center gap-2 lg:flex">
            <ButtonLink
              href={nav.ctas.secondary.href}
              variant="secondary"
              size="sm"
              {...popupProps(nav.ctas.secondary)}
            >
              {nav.ctas.secondary.label}
            </ButtonLink>
            <ButtonLink
              href={nav.ctas.primary.href}
              size="sm"
              icon="arrowRight"
              {...popupProps(nav.ctas.primary)}
            >
              {nav.ctas.primary.label}
            </ButtonLink>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-expanded={mobileOpen}
            className="-mr-2 rounded-sm p-2 text-ink lg:hidden"
          >
            <Icon name="menu" size="lg" label="Open menu" />
          </button>
        </div>
      </div>

      <MobileNav nav={nav} open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </header>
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
    "flex h-10 items-center gap-1 rounded-sm px-3 text-sm font-medium",
    "transition-colors duration-(--dur-fast)",
    active
      ? "text-brand [[data-theme='inverse']_&]:text-brand-on-band"
      : "text-ink-2 hover:text-ink [[data-theme='inverse']_&]:text-paper/80 [[data-theme='inverse']_&]:hover:text-paper",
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

  const isServicesPanel = item.href === null;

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
            className="-ml-2 rounded-sm p-1.5 text-ink-3 hover:text-ink"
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
        isServicesPanel ? (
          <ServicesPanel items={item.children ?? []} onNavigate={onClose} />
        ) : (
          <ul className="absolute top-full left-0 z-50 mt-1 min-w-56 rounded-sm border border-rule bg-paper py-2 shadow-(--shadow-paper)">
            {item.children?.map((child) => (
              <li key={child.label}>
                <NextLink
                  href={child.href ?? "/"}
                  onClick={onClose}
                  className="block px-4 py-2 text-sm text-ink-2 transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink"
                >
                  {child.label}
                </NextLink>
              </li>
            ))}
          </ul>
        )
      ) : null}
    </div>
  );
}
