import { z } from "zod";

import { linkValueSchema } from "@/sections/link";
import type { LinkIndex, LinkValue } from "@/sections/link";
import type { Section } from "@/sections/section";
import { TEAM_HEADING, type TeamHeading } from "@/content/team";

/**
 * The contract the public UI reads through — docs/01 section 3.
 *
 * Phases 1–3 build the whole site before the database exists. This is what
 * makes that safe: the UI talks to `ContentSource`, fixtures implement it now,
 * Prisma implements it in Phase 4, and no page component changes when the
 * source does. Fixture files are validated by the same schemas the CMS will
 * use, so Phase 4's seed can import them and the database starts life with
 * exactly the content the frontend was built against.
 *
 * Every read takes `{ version }`. On cPanel, Passenger may run more than one
 * Node process, so an in-memory cache invalidated in one of them would stay
 * stale in the others; the version number is what changes the cache key on
 * publish (docs/01 section 4).
 */

/* ── settings ───────────────────────────────────────────────────────────── */

export const officeSchema = z.object({
  id: z.string().min(1),
  city: z.string().min(1).max(60),
  country: z.string().min(1).max(60),
  countryCode: z.string().length(2),
  address: z.string().min(1).max(240),
  phones: z.array(z.string().min(1).max(32)).min(1).max(3),
  email: z.email().optional(),
  /** Passed to the map embed; a place query, not a URL. */
  mapQuery: z.string().min(1).max(160),
  isHeadOffice: z.boolean().default(false),
});

export type Office = z.infer<typeof officeSchema>;

export const socialSchema = z.object({
  network: z.enum(["facebook", "linkedin", "instagram", "youtube", "whatsapp", "x"]),
  url: z.url(),
});

/**
 * Branding, header/footer chrome, popups, maintenance and the public half of
 * integrations — Phase 9a.
 *
 * Each is its own nested sub-schema rather than a flat run of fields on
 * `settingsSchema`, and each is `.extend()`-ed by the write side of its own
 * admin screen (`src/server/settings/<group>.ts`) rather than redeclared —
 * `settingsSchema.parse()` only checks shape, so a renamed field would
 * otherwise just keep serving its `.default()` forever instead of failing to
 * compile. Sharing the object is what turns that into a compile error.
 */
export const brandingSchema = z.object({
  logoMediaId: z.string().min(1).optional(),
  faviconMediaId: z.string().min(1).optional(),
  appIconMediaId: z.string().min(1).optional(),
  /** A percentage of the logo's own built-in size (header 48px, footer
      64px, both scaled together) — the one control an admin needs to fit
      an arbitrary uploaded mark into chrome sized for the circular default,
      without this project maintaining a crop/resize tool of its own. */
  logoScale: z.number().min(50).max(200).default(100),
  /** CSS colour values, validated for WCAG contrast on the write side only
      (`src/lib/contrast.ts`) — the public read trusts what was saved. */
  primaryColor: z.string().min(1).max(20).optional(),
  accentColor: z.string().min(1).max(20).optional(),
});

export type Branding = z.infer<typeof brandingSchema>;

/** Today's `headerCtaLinks` fixture values, kept as the default so making
    this real is behaviour-preserving until someone saves the screen. */
const DEFAULT_PRIMARY_CTA: LinkValue = {
  kind: "popup",
  popup: "job-order",
  label: "Submit Job Demand",
  style: "primary",
};
const DEFAULT_SECONDARY_CTA: LinkValue = {
  kind: "popup",
  popup: "cv",
  label: "Submit CV",
  style: "secondary",
};

export const headerCtasSchema = z.object({
  primary: linkValueSchema.default(DEFAULT_PRIMARY_CTA),
  secondary: linkValueSchema.default(DEFAULT_SECONDARY_CTA),
});

export const footerSchema = z.object({
  ctaTitle: z.string().min(1).max(160).default("Have a requirement to fill?"),
  ctaDescription: z
    .string()
    .min(1)
    .max(300)
    .default("Send the trades and headcount and a coordinator replies within one working day."),
  companyProfileMediaId: z.string().min(1).optional(),
});

export const popupsSchema = z.object({
  jobOrder: z
    .object({
      title: z.string().min(1).max(120).default("Submit a job demand"),
      description: z
        .string()
        .min(1)
        .max(300)
        .default(
          "Tell us the trades, the headcount and the dates. A coordinator replies within one working day.",
        ),
    })
    .default({
      title: "Submit a job demand",
      description:
        "Tell us the trades, the headcount and the dates. A coordinator replies within one working day.",
    }),
  cv: z
    .object({
      title: z.string().min(1).max(120).default("Submit your CV"),
      description: z
        .string()
        .min(1)
        .max(300)
        .default(
          "Send your details once. We match them against live demands and call you when there is a test date.",
        ),
    })
    .default({
      title: "Submit your CV",
      description:
        "Send your details once. We match them against live demands and call you when there is a test date.",
    }),
});

/** `enabled`/`message` only. Read through the same cached `loadSettings()`
    as everything else — `proxy.ts` makes no database call (docs/15 section
    2, D-095), so the gate lives in the site layout, not the proxy. */
export const maintenanceSchema = z.object({
  enabled: z.boolean().default(false),
  message: z.string().max(500).default(""),
});

/**
 * The public half of `integrations` only — IDs and verification codes, never
 * a secret. The Turnstile *secret* and anything else private to that group
 * stay in `src/server/settings/integrations.ts`'s own admin-only schema and
 * must never be parsed into this one.
 *
 * `bingVerification` and `indexNowKey` (Phase 9b-1) belong here, not in an
 * encrypted admin-only schema, because neither is actually a secret: a
 * verification code's whole purpose is to sit in public HTML, and an
 * IndexNow key is published at `/<key>.txt` by design — unlike the Turnstile
 * secret, nothing here needs `encryptSecret`/"blank keeps the stored value".
 */
export const integrationsPublicSchema = z.object({
  ga4Id: z.string().max(40).optional(),
  gtmId: z.string().max(40).optional(),
  metaPixelId: z.string().max(40).optional(),
  searchConsoleVerification: z.string().max(200).optional(),
  turnstileSiteKey: z.string().max(200).optional(),
  bingVerification: z.string().max(200).optional(),
  indexNowKey: z.string().max(200).optional(),
});

/**
 * Crawl control — Phase 9b-1. Kept separate from the existing `seo` group
 * below (titleTemplate/defaultDescription/ogImage, Phase 9's own per-site
 * SEO defaults) rather than folded into it: the two groups are written by
 * different screens and this keeps them from ever sharing a `SiteSetting`
 * row or a write action.
 */
export const crawlSchema = z.object({
  /** Appended to `robots.ts`'s own default rule set — validated for shape
      on the write side only, same split as branding's contrast check. */
  robotsExtraRules: z.string().max(2000).default(""),
  /** The staging "discourage search engines" switch (docs/08 B6) — forces
      `Disallow: /` in robots.ts and `noindex, nofollow` on every page. */
  discourageIndexing: z.boolean().default(false),
  llmsTxtEnabled: z.boolean().default(false),
  llmsTxtIntro: z.string().max(500).default(""),
});

export const settingsSchema = z.object({
  siteName: z.string().min(1).max(80),
  legalName: z.string().min(1).max(120),
  /** The recruiting licence. It appears in the header, the hero and the footer. */
  licenceNumber: z.string().min(1).max(32),
  associations: z.array(z.string().max(40)).max(4).default([]),
  tagline: z.string().max(160),
  contact: z.object({
    phone: z.string().min(1).max(32),
    whatsapp: z.string().max(32).optional(),
    email: z.email(),
    hours: z.string().max(80),
  }),
  offices: z.array(officeSchema).min(1),
  social: z.array(socialSchema).max(6).default([]),
  seo: z.object({
    titleTemplate: z.string().min(1).max(60).default("%s | Mehman Global Services"),
    defaultDescription: z
      .string()
      .min(1)
      .max(200)
      .default(
        "Mehman Global Services recruits, trade-tests and documents workers in Dhaka and mobilises them to employers across the Gulf and Malaysia. Government licence RL-2337.",
      ),
    ogImage: z.string().min(1).optional(),
    /** `@handle`, used as `twitter:site` — Phase 9b-2, docs/08 B3. */
    twitterHandle: z.string().max(40).optional(),
    /** ISO date, feeds `Organization.foundingDate` in `schema.ts`. */
    foundingDate: z.string().max(20).optional(),
    /** Profile URLs for `Organization.sameAs` — distinct from `settings.social`,
          which drives the header/footer icons, not JSON-LD. */
    sameAs: z.array(z.string().max(300)).max(10).default([]),
    defaultLocale: z.string().max(10).default("en_US"),
  }),
  // A complete default object, not `{}` — `logoScale` is required-with-its-
  // own-default, and `{}` does not satisfy that type. `crawl`'s own default
  // below already uses this exact shape; `{}` only ever worked here because
  // no field was required yet (the landmine D-137 found in the `seo` group).
  // Needed for more than `database.ts`'s own "group missing" case — the
  // fixtures source's own settings object has no `branding` key at all and
  // relies on this default entirely.
  branding: brandingSchema.default({ logoScale: 100 }),
  headerCtas: headerCtasSchema.default({
    primary: DEFAULT_PRIMARY_CTA,
    secondary: DEFAULT_SECONDARY_CTA,
  }),
  footer: footerSchema.default({
    ctaTitle: "Have a requirement to fill?",
    ctaDescription:
      "Send the trades and headcount and a coordinator replies within one working day.",
  }),
  popups: popupsSchema.default({
    jobOrder: {
      title: "Submit a job demand",
      description:
        "Tell us the trades, the headcount and the dates. A coordinator replies within one working day.",
    },
    cv: {
      title: "Submit your CV",
      description:
        "Send your details once. We match them against live demands and call you when there is a test date.",
    },
  }),
  maintenance: maintenanceSchema.default({ enabled: false, message: "" }),
  integrations: integrationsPublicSchema.default({}),
  crawl: crawlSchema.default({
    robotsExtraRules: "",
    discourageIndexing: false,
    llmsTxtEnabled: false,
    llmsTxtIntro: "",
  }),
});

export type PublicSettings = z.infer<typeof settingsSchema>;

/* ── menus ──────────────────────────────────────────────────────────────── */

/**
 * A menu entry. `link` may be null: a parent that opens a panel rather than
 * navigating is a real case in the header (docs/03 section 2), and modelling it
 * as `null` is what stops it becoming an `href="#"`.
 */
export type MenuItem = {
  label: string;
  link: z.infer<typeof linkValueSchema> | null;
  // `| undefined` spelled out because `exactOptionalPropertyTypes` is on and
  // zod infers an optional field as exactly that.
  description?: string | undefined;
  icon?: string | undefined;
  thumb?: string | undefined;
  children?: MenuItem[] | undefined;
};

/** What the header and footer have room for. The dashboard refuses more (D-175). */
export const MENU_LIMITS = {
  label: 60,
  description: 120,
  children: 10,
  header: 8,
  footer: 10,
  legal: 5,
} as const;

export const menuItemSchema: z.ZodType<MenuItem> = z.lazy(() =>
  z.object({
    label: z.string().min(1).max(MENU_LIMITS.label),
    link: linkValueSchema.nullable(),
    description: z.string().max(MENU_LIMITS.description).optional(),
    icon: z.string().max(40).optional(),
    thumb: z.string().max(200).optional(),
    children: z.array(menuItemSchema).max(MENU_LIMITS.children).optional(),
  }),
);

export const menusSchema = z.object({
  header: z.array(menuItemSchema).max(MENU_LIMITS.header),
  footer: z
    .array(
      z.object({
        title: z.string().min(1).max(40),
        items: z.array(menuItemSchema).max(MENU_LIMITS.footer),
      }),
    )
    .max(4),
  legal: z.array(menuItemSchema).max(MENU_LIMITS.legal),
});

export type PublicMenus = z.infer<typeof menusSchema>;

/* ── pages ──────────────────────────────────────────────────────────────── */

export const seoSchema = z.object({
  title: z.string().min(1).max(70),
  description: z.string().min(1).max(200),
  ogImage: z.string().min(1).optional(),
  noIndex: z.boolean().default(false),
});

export type Seo = z.infer<typeof seoSchema>;

export const PAGE_TEMPLATES = ["home", "standard", "service", "form", "blog"] as const;
export type PageTemplate = (typeof PAGE_TEMPLATES)[number];

export type PublicPage = {
  id: string;
  path: string;
  title: string;
  template: PageTemplate;
  /** For breadcrumbs. An id, never a path, for the same reason links are ids. */
  parentId?: string;
  sections: Section[];
  seo: Seo;
  updatedAt: string;
  showInSitemap: boolean;
  /** Set on a service kept as the simple form (D-170); drawn in place of `sections`. */
  service?: ServiceDetail;
};

/** A service as filled in under Services: a few fields and one long text. */
export type ServiceDetail = {
  readonly category?: string;
  readonly subtitle?: string;
  readonly shortDescription?: string;
  /** Tiptap JSON, rendered through the whitelist renderer. */
  readonly longDescription?: unknown;
  readonly image?: string;
  readonly imageAlt?: string;
};

/* ── posts ──────────────────────────────────────────────────────────────── */

export type PostSummary = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  categoryId: string;
  categoryName: string;
  cover?: string;
  coverAlt?: string;
  publishedAt: string;
  readingMinutes: number;
};

export type PublicPost = PostSummary & {
  /** Tiptap JSON, rendered through the whitelist renderer — never raw HTML. */
  body: unknown;
  author?: { name: string; role?: string };
  seo: Seo;
};

export type Category = {
  id: string;
  slug: string;
  name: string;
  /** How many published posts carry it, for the filter chips. */
  count: number;
};

export type PostQuery = {
  page?: number;
  perPage?: number;
  categoryId?: string;
};

export type Paginated<T> = {
  items: T[];
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
};

/* ── services and sitemap ───────────────────────────────────────────────── */

/** A breadcrumb trail, nearest ancestor first, ending at the page itself. */
export type Crumb = { label: string; href?: string };

export type ServiceLink = {
  id: string;
  pageId: string;
  title: string;
  summary: string;
  icon: string;
  image?: string;
  imageAlt?: string;
  category?: string;
  /** Left out of the home page's cards when false. */
  showOnHome?: boolean;
};

export type SitemapEntry = {
  path: string;
  updatedAt: string;
  changeFrequency?: "daily" | "weekly" | "monthly" | "yearly";
  priority?: number;
  /** Relative media paths (e.g. a post's cover image) — docs/08 section A5.
      `src/app/sitemap.ts` resolves each to an absolute URL. */
  images?: string[];
};

/* ── the source ─────────────────────────────────────────────────────────── */

export type ReadOptions = {
  /** Changes on publish, so cached reads are keyed to the content they hold. */
  version: number;
  /**
   * The current five-minute epoch bucket — docs/04 section 7, Phase 7b.
   *
   * A scheduled post becomes visible once its `publishedAt` has passed, which
   * is a change nothing writes and no publish bumps `version` for. This is
   * the one piece of "now" a cached loader may use: computed once per request
   * (`readOptions()`, never inside a `"use cache"` function — reading the
   * clock there is an unstable value Cache Components rejects), and coarse
   * enough that it is a cheap addition to the cache key rather than a fresh
   * query on every request. The bucket boundary is also the cutoff the
   * `SCHEDULED` query condition compares `publishedAt` against, so the two
   * stay in agreement by construction.
   */
  scheduleBucket: number;
  preview?: boolean;
};

/* ── dashboard-managed content ───────────────────────────────────────────── */

/**
 * Gallery, videos, client logos and company documents, as the admin screens
 * keep them — read by the `source: "dashboard"` sections through
 * `content.getManaged()`. Plain data: every media reference is already turned
 * into a `/media/…` path, so no section needs to know how files are stored.
 */
export type ManagedGalleryImage = {
  readonly id: string;
  readonly src: string;
  readonly alt: string;
  readonly caption?: string;
  readonly size?: "normal" | "wide" | "large";
  readonly showOnHome?: boolean;
};

export type ManagedAlbum = {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly images: readonly ManagedGalleryImage[];
};

export type ManagedVideo = {
  readonly id: string;
  readonly title: string;
  readonly youtubeId: string;
  readonly poster?: string;
  readonly duration?: string;
};

export type ManagedClient = {
  readonly id: string;
  readonly name: string;
  readonly src?: string;
  readonly websiteUrl?: string;
  /** Every client has a page, `/clients/<slug>`. */
  readonly slug?: string;
  readonly shortDescription?: string;
  readonly longDescription?: unknown;
  readonly seoTitle?: string;
  readonly seoDescription?: string;
};

/** A hero slide, as kept under Hero slides. */
export type ManagedHeroSlide = {
  readonly id: string;
  readonly image: string;
  readonly imageAlt: string;
  readonly title: string;
  readonly text: string;
  readonly buttons: readonly LinkValue[];
};

/** A job seeker category or an employer solution. */
export type ManagedOffering = {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly image?: string;
  readonly imageAlt?: string;
  readonly shortDescription: string;
  readonly longDescription?: unknown;
  readonly showOnHome: boolean;
  readonly seoTitle?: string;
  readonly seoDescription?: string;
  readonly updatedAt: string;
};

export type ManagedCountry = {
  readonly id: string;
  readonly name: string;
  readonly isoCode?: string;
  /** An uploaded flag, used in place of the built-in one. */
  readonly flag?: string;
  /** `active` is shown on the home page; both are on `/countries`. */
  readonly group: "active" | "more";
  readonly cities?: string;
  readonly work?: string;
  /** Every country has a page, `/countries/<slug>`. */
  readonly slug: string;
  readonly image?: string;
  readonly imageAlt?: string;
  readonly shortDescription?: string;
  readonly longDescription?: unknown;
  readonly seoTitle?: string;
  readonly seoDescription?: string;
};

export type WelcomePopupContent = {
  readonly id: string;
  readonly desktop: string;
  readonly mobile?: string;
  readonly alt: string;
  readonly link?: string;
  readonly endsAt?: string;
};

export type ManagedDocument = {
  readonly id: string;
  readonly groupName: string;
  readonly title: string;
  readonly issuer?: string;
  readonly number?: string;
  readonly year?: string;
  readonly note?: string;
  readonly pages: readonly { readonly src: string; readonly alt: string }[];
  readonly pdf?: string;
};

/** A person on the Team screen, shown on Home and on `/team` (D-173). */
export type ManagedTeamMember = {
  readonly id: string;
  readonly name: string;
  readonly designation: string;
  readonly photo?: string;
  /** The typed description, or the name. */
  readonly photoAlt: string;
  readonly showOnHome: boolean;
};

export type ManagedContent = {
  readonly albums: readonly ManagedAlbum[];
  readonly videos: readonly ManagedVideo[];
  readonly clients: readonly ManagedClient[];
  readonly documents: readonly ManagedDocument[];
  readonly heroSlides: readonly ManagedHeroSlide[];
  readonly jobCategories: readonly ManagedOffering[];
  readonly employerSolutions: readonly ManagedOffering[];
  /** Active corridors first, then the rest. */
  readonly countries: readonly ManagedCountry[];
  /** Visible members, in admin order. */
  readonly team: readonly ManagedTeamMember[];
  /**
   * Lists that hold entries, all of them hidden. Somebody chose to show none,
   * so the words typed into the section must not come back in their place.
   */
  readonly allHidden?: readonly ("job-categories" | "for-employers" | "countries")[];
  readonly teamHeading: TeamHeading;
};

export const EMPTY_MANAGED: ManagedContent = {
  albums: [],
  videos: [],
  clients: [],
  documents: [],
  heroSlides: [],
  jobCategories: [],
  employerSolutions: [],
  countries: [],
  team: [],
  teamHeading: TEAM_HEADING,
};

export interface ContentSource {
  /** Visible gallery albums, videos, clients and company documents, in admin order. */
  getManaged(opts: ReadOptions): Promise<ManagedContent>;
  /** The popup to show on the home page now, if one is on and inside its dates. */
  getWelcomePopup(opts: ReadOptions): Promise<WelcomePopupContent | null>;
  getSettings(opts: ReadOptions): Promise<PublicSettings>;
  getMenus(opts: ReadOptions): Promise<PublicMenus>;
  getPageByPath(path: string, opts: ReadOptions): Promise<PublicPage | null>;
  listPosts(query: PostQuery, opts: ReadOptions): Promise<Paginated<PostSummary>>;
  getPostBySlug(slug: string, opts: ReadOptions): Promise<PublicPost | null>;
  listServices(opts: ReadOptions): Promise<ServiceLink[]>;
  /** Categories with at least one published post — docs/08 section A5. */
  listCategories(opts: ReadOptions): Promise<Category[]>;
  listSitemapEntries(opts: ReadOptions): Promise<SitemapEntry[]>;
  /**
   * The trail for a page, walked through `parentId`.
   *
   * It belongs on the source rather than in the UI: the ancestors are rows the
   * database can fetch in one query, and a component that walked them itself
   * would have to know how pages are stored.
   */
  getBreadcrumbs(pageId: string, opts: ReadOptions): Promise<Crumb[]>;
  /** Everything needed to turn stored link ids into paths at render time. */
  getLinkIndex(opts: ReadOptions): Promise<LinkIndex>;
}
