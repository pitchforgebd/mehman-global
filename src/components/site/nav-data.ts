import { resolveLink, type LinkIndex } from "@/sections/link";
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
 * The attribute `PopupHost` listens for. Every component that renders a
 * resolved link must spread it: the href alone sends the visitor to the full
 * page and the dialog never opens.
 */
export function popupProps(link: { popup?: string | undefined }) {
  return link.popup ? { "data-popup": link.popup } : {};
}

function toNavItem(item: MenuItem, index: LinkIndex): NavItem {
  const resolved = item.link ? resolveLink(item.link, index) : null;

  return {
    label: item.label,
    href: resolved?.href ?? null,
    ...(item.description ? { description: item.description } : {}),
    ...(item.icon ? { icon: item.icon as IconName } : {}),
    ...(item.thumb ? { thumb: item.thumb } : {}),
    ...(resolved?.popup ? { popup: resolved.popup } : {}),
    ...(item.children?.length ? { children: item.children.map((c) => toNavItem(c, index)) } : {}),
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
  const cta = (link: Parameters<typeof resolveLink>[0]): ResolvedCta => {
    const resolved = resolveLink(link, index);
    return {
      label: resolved.label,
      href: resolved.href,
      ...(resolved.popup ? { popup: resolved.popup } : {}),
    };
  };

  return {
    header: menus.header.map((item) => toNavItem(item, index)),
    footerColumns: menus.footer.map((column) => ({
      title: column.title,
      items: column.items.map((item) => toNavItem(item, index)),
    })),
    legal: menus.legal.map((item) => toNavItem(item, index)),
    ctas: { primary: cta(ctas.primary), secondary: cta(ctas.secondary) },
  };
}
