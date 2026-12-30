import { resolveLink, resolveOrNull, type LinkIndex } from "@/sections/link";
import type { IconName } from "@/icons/registry";
import type { MenuItem, PublicMenus } from "@/content/contract";

/**
 * Navigation, resolved for the chrome components.
 *
 * The menus themselves are content (docs/03 section 2) and come from the
 * content source; the header and the drawer are client components and cannot
 * resolve a `LinkValue` themselves, because resolving needs the link index.
 *
 * So the layout resolves once on the server and hands down this flat shape.
 * `href: null` survives the trip: a parent that opens a panel rather than
 * navigating is a real case, and keeping it null is what stops it becoming the
 * `href="#"` the reference site uses.
 */
export type NavItem = {
  label: string;
  href: string | null;
  description?: string;
  icon?: IconName;
  /** Thumbnail for the services mega panel. */
  thumb?: string;
  /** Set when the link opens a dialog; the href stays as the fallback page. */
  popup?: string;
  children?: NavItem[];
};

export type ResolvedCta = {
  label: string;
  href: string;
  popup?: string;
};

export type SiteNav = {
  header: NavItem[];
  footerColumns: { title: string; items: NavItem[] }[];
  legal: NavItem[];
  ctas: { primary: ResolvedCta; secondary: ResolvedCta };
};

/**
 * Without the items whose page, post or file is gone or offline. A parent that
 * still has something under it stays, as a label that opens its panel.
 */
function toNavItems(items: readonly MenuItem[], index: LinkIndex): NavItem[] {
  return items.flatMap((item) => {
    const nav = toNavItem(item, index);
    return item.link && nav.href === null && !nav.children?.length ? [] : [nav];
  });
}

function toNavItem(item: MenuItem, index: LinkIndex): NavItem {
  const resolved = item.link ? resolveOrNull(item.link, index) : null;
  // Menus are on every page and the anchors they name are on Home, so a bare
  // `#categories` would go nowhere from anywhere else.
  const href = resolved?.href.startsWith("#") ? `/${resolved.href}` : resolved?.href;

  return {
    label: item.label,
    href: href ?? null,
    ...(item.description ? { description: item.description } : {}),
    ...(item.icon ? { icon: item.icon as IconName } : {}),
    ...(item.thumb ? { thumb: item.thumb } : {}),
    ...(resolved?.popup ? { popup: resolved.popup } : {}),
    ...(item.children?.length ? { children: toNavItems(item.children, index) } : {}),
  };
}

export function resolveNav(
  menus: PublicMenus,
  ctas: {
    primary: Parameters<typeof resolveLink>[0];
    secondary: Parameters<typeof resolveLink>[0];
  },
  index: LinkIndex,
): SiteNav {
  // The header always has its two buttons: one whose page is gone opens the
  // form it is there for instead.
  const cta = (link: Parameters<typeof resolveLink>[0], popup: "job-order" | "cv"): ResolvedCta => {
    const resolved =
      resolveOrNull(link, index) ??
      resolveLink({ kind: "popup", popup, label: link.label, style: link.style }, index);
    return {
      label: resolved.label,
      href: resolved.href,
      ...(resolved.popup ? { popup: resolved.popup } : {}),
    };
  };

  return {
    header: toNavItems(menus.header, index),
    footerColumns: menus.footer.map((column) => ({
      title: column.title,
      items: toNavItems(column.items, index),
    })),
    legal: toNavItems(menus.legal, index),
    ctas: { primary: cta(ctas.primary, "job-order"), secondary: cta(ctas.secondary, "cv") },
  };
}
