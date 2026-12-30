import { z } from "zod";

import { isExternal, sanitizeUrl, telHref } from "@/lib/url";

/**
 * A link, stored by intent rather than as a bare href — docs/04 section 3.
 *
 * Internal destinations are held as **IDs** and resolved to a path at render
 * time, so renaming a page's slug can never leave a dead link behind. That is
 * the whole reason this type exists; a string href would be simpler and would
 * rot the first time an editor renames something.
 *
 * `href: "#"` is rejected at parse time. The reference site is full of them
 * (docs/00 section 6) and a link that goes nowhere is worse than no link.
 */
const linkBase = {
  label: z.string().min(1).max(60),
  style: z.enum(["primary", "secondary", "link"]).default("primary"),
};

export const POPUP_KINDS = ["job-order", "cv", "consultation"] as const;
export type PopupKind = (typeof POPUP_KINDS)[number];

/**
 * Where a popup link goes when JavaScript has not run.
 *
 * Every popup has a real page behind it, so the link works before hydration,
 * in a new tab, and for anyone who never gets the script. Phase 3 intercepts
 * the click and opens the dialog instead.
 */
export const POPUP_FALLBACK: Record<PopupKind, string> = {
  "job-order": "/job-order-form",
  cv: "/candidate-cv-form",
  consultation: "/contact-us#consultation",
};

export const linkValueSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("page"), pageId: z.string().min(1), ...linkBase }),
  z.object({ kind: z.literal("post"), postId: z.string().min(1), ...linkBase }),
  z.object({
    kind: z.literal("url"),
    href: z
      .string()
      .min(1)
      .refine((v) => v !== "#", "A link must have a real destination, never '#'")
      .refine((v) => sanitizeUrl(v) !== null, "Unsupported or unsafe URL"),
    newTab: z.boolean().default(false),
    ...linkBase,
  }),
  z.object({
    kind: z.literal("anchor"),
    anchor: z
      .string()
      .min(1)
      .regex(/^[a-z0-9][a-z0-9-]*$/, "An anchor is a slug, without the '#'"),
    ...linkBase,
  }),
  z.object({ kind: z.literal("popup"), popup: z.enum(POPUP_KINDS), ...linkBase }),
  z.object({ kind: z.literal("file"), mediaId: z.string().min(1), ...linkBase }),
]);

export type LinkValue = z.infer<typeof linkValueSchema>;
export type LinkInput = z.input<typeof linkValueSchema>;

/**
 * What the renderer needs to look an internal destination up.
 *
 * Phase 2 fills this from fixtures; Phase 4 fills it from the database. The
 * shape is deliberately a plain map so resolving stays synchronous inside a
 * server component.
 */
export type LinkIndex = {
  /** page id → path, e.g. `about-us` → `/about-us` */
  pages: Readonly<Record<string, string>>;
  /** post id → path */
  posts: Readonly<Record<string, string>>;
  /** media id → file url */
  files: Readonly<Record<string, string>>;
  /** The office phone from settings, for links that hold `OFFICE_PHONE_HREF`. */
  phone?: string;
};

/**
 * The stand-in number the first content was written with. It is stored in page
 * sections already published, so it is read as "the office phone" and replaced
 * by the one in settings, instead of being edited row by row (D-171).
 */
export const OFFICE_PHONE_HREF = "tel:+8801700000000";

export const EMPTY_LINK_INDEX: LinkIndex = { pages: {}, posts: {}, files: {} };

export type ResolvedLink = {
  label: string;
  href: string;
  style: "primary" | "secondary" | "link";
  /** Present only for popup links, so the client can intercept the click. */
  popup?: PopupKind;
  target?: "_blank";
  rel?: string;
};

export class UnresolvedLinkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnresolvedLinkError";
  }
}

/**
 * Turn a stored link into something `<a>` can use.
 *
 * Throws rather than returning a placeholder when an ID is unknown. Fixtures
 * are parsed at module load and pages are prerendered, so this surfaces at
 * build time — which is where a broken link should be found, not in front of a
 * visitor as a link to nowhere.
 */
export function resolveLink(link: LinkValue, index: LinkIndex = EMPTY_LINK_INDEX): ResolvedLink {
  const base = { label: link.label, style: link.style };

  switch (link.kind) {
    case "page": {
      const href = index.pages[link.pageId];
      if (!href) {
        throw new UnresolvedLinkError(
          `Link "${link.label}" points at page id "${link.pageId}", which does not exist`,
        );
      }
      return { ...base, href };
    }

    case "post": {
      const href = index.posts[link.postId];
      if (!href) {
        throw new UnresolvedLinkError(
          `Link "${link.label}" points at post id "${link.postId}", which does not exist`,
        );
      }
      return { ...base, href };
    }

    case "file": {
      const href = index.files[link.mediaId];
      if (!href) {
        throw new UnresolvedLinkError(
          `Link "${link.label}" points at media id "${link.mediaId}", which does not exist`,
        );
      }
      return { ...base, href, target: "_blank", rel: "noopener noreferrer" };
    }

    case "anchor":
      return { ...base, href: `#${link.anchor}` };

    case "popup":
      return { ...base, href: POPUP_FALLBACK[link.popup], popup: link.popup };

    case "url": {
      const stored =
        link.href === OFFICE_PHONE_HREF && index.phone ? telHref(index.phone) : link.href;
      const href = sanitizeUrl(stored);
      if (!href) {
        throw new UnresolvedLinkError(`Link "${link.label}" has an unsafe href: ${link.href}`);
      }
      const external = isExternal(href);
      const newTab = link.newTab || external;
      return {
        ...base,
        href,
        ...(newTab ? { target: "_blank" as const, rel: "noopener noreferrer" } : {}),
      };
    }
  }
}

/**
 * The same, or null for a link to a page, post or file that has since been
 * deleted or taken offline. Everything drawn for a visitor asks this one: a
 * link that leads nowhere is left out, where a throw would take down the page
 * it is on, and from a menu every page there is.
 */
export function resolveOrNull(link: LinkValue, index: LinkIndex): ResolvedLink | null {
  try {
    return resolveLink(link, index);
  } catch {
    return null;
  }
}

/** False for a link `resolveOrNull` would leave out. */
export function canResolve(link: LinkValue, index: LinkIndex): boolean {
  return resolveOrNull(link, index) !== null;
}
