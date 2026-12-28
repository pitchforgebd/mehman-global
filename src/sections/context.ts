import type {
  Crumb,
  ManagedContent,
  Office,
  PostSummary,
  PublicSettings,
  ServiceLink,
} from "@/content/contract";
import type { LinkIndex } from "@/sections/link";

/**
 * Everything a section may need beyond its own `data`.
 *
 * Sections are server components but they are not data loaders: the page reads
 * the content source once and hands this down. That keeps a section from
 * deciding for itself how many posts to fetch, and it is what lets the
 * styleguide render every type without a database.
 */
export type SectionContext = {
  linkIndex: LinkIndex;
  settings: PublicSettings;
  services: ServiceLink[];
  /** Posts for `blog-feed`, already ordered newest first. */
  posts: PostSummary[];
  /** Gallery, videos, clients and company documents, for sections set to `source: "dashboard"`. */
  managed: ManagedContent;
  /** The page being rendered, so `related-services` can leave it out. */
  currentPageId?: string;
  /** The trail for this page; empty on the home page. */
  breadcrumbs: Crumb[];
};

export function officeById(ctx: SectionContext, id: string): Office | undefined {
  return ctx.settings.offices.find((office) => office.id === id);
}

/** What a form that cannot load shows instead. */
export function contactOf({ settings }: SectionContext): { phone: string; email: string } {
  return { phone: settings.contact.phone, email: settings.contact.email };
}
