import type { PageTemplate } from "@/content/contract";

/**
 * Every public route, as data — docs/03 section 1.
 *
 * This is the directory that turns a stored page **id** into a path. Menus,
 * breadcrumbs, the sitemap and every `LinkValue` of kind `page` read it, so a
 * slug is written down once. URLs are flat on purpose: menu hierarchy and URL
 * hierarchy are independent, and `parentId` carries the breadcrumb instead.
 *
 * `/blog` is listed here because links point at it, but it is not a section
 * page — the blog index is a template, not a Page record (docs/03 section 1).
 */
export type RouteEntry = {
  id: string;
  path: string;
  title: string;
  template: PageTemplate;
  parentId?: string;
  /** False for routes that are templates rather than editable pages. */
  isPage: boolean;
  showInSitemap: boolean;
};

export const routes: RouteEntry[] = [
  { id: "home", path: "/", title: "Home", template: "home", isPage: true, showInSitemap: true },

  {
    id: "about-us",
    path: "/about-us",
    title: "About Us",
    template: "standard",
    isPage: true,
    showInSitemap: true,
  },
  {
    id: "gallery",
    path: "/gallery",
    title: "Gallery",
    template: "standard",
    parentId: "about-us",
    isPage: true,
    showInSitemap: true,
  },
  {
    id: "legal-documents",
    path: "/legal-documents",
    title: "Legal Documents",
    template: "standard",
    parentId: "about-us",
    isPage: true,
    showInSitemap: true,
  },
  {
    id: "success-records",
    path: "/success-records",
    title: "Success Records",
    template: "standard",
    parentId: "about-us",
    isPage: true,
    showInSitemap: true,
  },
  {
    id: "letter-of-appreciation",
    path: "/letter-of-appreciation",
    title: "Letter Of Appreciation",
    template: "standard",
    parentId: "about-us",
    isPage: true,
    showInSitemap: true,
  },

  {
    id: "overseas-recruitment",
    path: "/overseas-recruitment",
    title: "Overseas Recruitment",
    template: "service",
    isPage: true,
    showInSitemap: true,
  },
  {
    id: "local-recruitment",
    path: "/local-recruitment",
    title: "Local Recruitment",
    template: "service",
    isPage: true,
    showInSitemap: true,
  },
  {
    id: "construction-manpower-solutions",
    path: "/construction-manpower-solutions",
    title: "Construction Manpower Solutions",
    template: "service",
    isPage: true,
    showInSitemap: true,
  },
  {
    id: "hospitality-facility-management",
    path: "/hospitality-facility-management",
    title: "Hospitality & Facility Management",
    template: "service",
    isPage: true,
    showInSitemap: true,
  },
  {
    id: "assessment-and-testing-services",
    path: "/assessment-and-testing-services",
    title: "Assessment & Testing Services",
    template: "service",
    isPage: true,
    showInSitemap: true,
  },
  {
    id: "executive-search",
    path: "/executive-search",
    title: "Executive Search",
    template: "service",
    isPage: true,
    showInSitemap: true,
  },
  {
    id: "bulk-requirement",
    path: "/bulk-requirement",
    title: "Bulk Requirement",
    template: "service",
    isPage: true,
    showInSitemap: true,
  },

  {
    id: "contact-us",
    path: "/contact-us",
    title: "Contact Us",
    template: "standard",
    isPage: true,
    showInSitemap: true,
  },
  {
    id: "job-order-form",
    path: "/job-order-form",
    title: "Job Order Form",
    template: "form",
    isPage: true,
    showInSitemap: true,
  },
  {
    id: "candidate-cv-form",
    path: "/candidate-cv-form",
    title: "Candidate CV Form",
    template: "form",
    isPage: true,
    showInSitemap: true,
  },

  {
    id: "privacy-policy",
    path: "/privacy-policy",
    title: "Privacy Policy",
    template: "standard",
    isPage: true,
    showInSitemap: true,
  },
  {
    id: "terms-and-conditions",
    path: "/terms-and-conditions",
    title: "Terms & Conditions",
    template: "standard",
    isPage: true,
    showInSitemap: true,
  },

  {
    id: "blog",
    path: "/blog",
    title: "Blog",
    template: "blog",
    isPage: false,
    showInSitemap: true,
  },
];

export const routeById = new Map(routes.map((route) => [route.id, route]));
export const routeByPath = new Map(routes.map((route) => [route.path, route]));

/** page id → path, which is what `resolveLink` needs for `kind: "page"`. */
export const pagePathIndex: Record<string, string> = Object.fromEntries(
  routes.map((route) => [route.id, route.path]),
);
