import { menusSchema, type MenuItem, type PublicMenus } from "@/content/contract";
import { services } from "@/content/fixtures/services";

/**
 * Header, footer and legal menus — docs/03 section 2.
 *
 * Every destination is a `LinkValue` holding a **page id**, so a slug can be
 * renamed in the CMS without editing a menu. The Services parent carries
 * `link: null`: it opens a panel rather than navigating, and modelling that as
 * null is what stops it becoming the `href="#"` the reference site uses.
 *
 * Phase 7's Menu Manager edits exactly this shape.
 */
const page = (pageId: string, label: string): MenuItem["link"] => ({
  kind: "page",
  pageId,
  label,
  style: "link",
});

/** A list page the dashboard fills: an address of its own, but no Page record. */
const list = (href: string, label: string): MenuItem["link"] => ({
  kind: "url",
  href,
  label,
  style: "link",
  newTab: false,
});

const raw = {
  header: [
    {
      label: "About Us",
      link: page("about-us", "About Us"),
      children: [
        { label: "Legal Documents", link: page("legal-documents", "Legal Documents") },
        { label: "Success Records", link: page("success-records", "Success Records") },
        {
          label: "Letter Of Appreciation",
          link: page("letter-of-appreciation", "Letter Of Appreciation"),
        },
      ],
    },
    {
      // No link by design: this opens the services panel (docs/03 section 2).
      label: "Services",
      link: null,
      children: services.map((service) => ({
        label: service.title,
        link: page(service.pageId, service.title),
        description: service.summary,
        icon: service.icon,
        ...(service.image ? { thumb: service.image } : {}),
      })),
    },
    // Top level rather than inside About Us, at the owner's request. It stays
    // a child of About Us in `routes`, so the breadcrumb on /gallery still
    // reads Home > About Us > Gallery — the menu and the page tree are
    // different things and only the menu changed.
    { label: "Gallery", link: page("gallery", "Gallery") },
    { label: "Blog", link: page("blog", "Blog") },
    { label: "Contact Us", link: page("contact-us", "Contact Us") },
  ],

  footer: [
    {
      title: "Services",
      items: services
        .slice(0, 4)
        .map((service) => ({ label: service.title, link: page(service.pageId, service.title) })),
    },
    {
      title: "Company",
      items: [
        { label: "About Us", link: page("about-us", "About Us") },
        { label: "Legal Documents", link: page("legal-documents", "Legal Documents") },
        { label: "Success Records", link: page("success-records", "Success Records") },
        { label: "Blog", link: page("blog", "Blog") },
        { label: "Where we deploy", link: list("/countries", "Where we deploy") },
      ],
    },
    {
      title: "For employers",
      items: [
        { label: "Crews and solutions", link: list("/for-employers", "Crews and solutions") },
        {
          label: "Submit a job demand",
          link: { kind: "popup", popup: "job-order", label: "Submit a job demand", style: "link" },
        },
        { label: "Bulk requirement", link: page("bulk-requirement", "Bulk Requirement") },
        { label: "Contact Us", link: page("contact-us", "Contact Us") },
      ],
    },
    {
      title: "For job seekers",
      items: [
        {
          label: "Submit your CV",
          link: { kind: "popup", popup: "cv", label: "Submit your CV", style: "link" },
        },
        { label: "Open categories", link: list("/job-categories", "Open categories") },
        { label: "Gallery", link: page("gallery", "Gallery") },
      ],
    },
  ],

  legal: [
    { label: "Privacy Policy", link: page("privacy-policy", "Privacy Policy") },
    { label: "Terms & Conditions", link: page("terms-and-conditions", "Terms & Conditions") },
  ],
} satisfies Parameters<typeof menusSchema.parse>[0];

export const menus: PublicMenus = menusSchema.parse(raw);

/**
 * The two header CTAs. Settings rather than menu (docs/03 section 2), because
 * they are the site's two conversion actions and not navigation.
 */
export const headerCtaLinks = {
  primary: {
    kind: "popup" as const,
    popup: "job-order" as const,
    label: "Submit Job Demand",
    style: "primary" as const,
  },
  secondary: {
    kind: "popup" as const,
    popup: "cv" as const,
    label: "Submit CV",
    style: "secondary" as const,
  },
};
