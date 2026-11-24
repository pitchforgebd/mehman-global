import type { IconName } from "@/icons/registry";

/**
 * Temporary nav shape for Phase 1.
 *
 * In Phase 2 this comes from the content contract and in Phase 7 from the Menu
 * Manager, so the *types* here are what matters: they match docs/03 section 2
 * (a parent may have no link and open a panel instead) and the LinkValue
 * `kind: "none"` case, so the components do not change when the data source does.
 */
export type NavItem = {
  label: string;
  href: string | null;
  description?: string;
  icon?: IconName;
  /** Thumbnail for the services mega panel. */
  thumb?: string;
  children?: NavItem[];
};

export const headerNav: NavItem[] = [
  { label: "Home", href: "/" },
  {
    label: "About Us",
    href: "/about-us",
    children: [
      { label: "Gallery", href: "/gallery" },
      { label: "Legal Documents", href: "/legal-documents" },
      { label: "Success Records", href: "/success-records" },
      { label: "Letter Of Appreciation", href: "/letter-of-appreciation" },
    ],
  },
  {
    // No link: the parent opens the services panel (docs/03 section 2).
    label: "Services",
    href: null,
    children: [
      {
        label: "Overseas Recruitment",
        thumb: "/img/card-construction.jpg",
        href: "/overseas-recruitment",
        description: "Sourcing, documentation and deployment to Gulf employers",
        icon: "deployment",
      },
      {
        label: "Local Recruitment",
        thumb: "/img/reach-local.jpg",
        href: "/local-recruitment",
        description: "Permanent and contract hiring inside Bangladesh",
        icon: "recruitment",
      },
      {
        label: "Construction Manpower",
        thumb: "/img/card-bulk.jpg",
        href: "/construction-manpower-solutions",
        description: "Trade-tested crews for civil and infrastructure projects",
        icon: "construction",
      },
      {
        label: "Hospitality & Facility",
        thumb: "/img/card-hospitality.jpg",
        href: "/hospitality-facility-management",
        description: "Catering, housekeeping and facility teams",
        icon: "hospitality",
      },
      {
        label: "Executive Search",
        thumb: "/img/card-leadership.jpg",
        href: "/executive-search",
        description: "Confidential headhunting for leadership roles",
        icon: "corporate",
      },
      {
        label: "Assessment & Testing",
        thumb: "/img/card-welding.jpg",
        href: "/assessment-and-testing-services",
        description: "Trade tests and skill verification before travel",
        icon: "assessment",
      },
      {
        label: "Bulk Requirement",
        thumb: "/img/card-logistics.jpg",
        href: "/bulk-requirement",
        description: "High-volume mobilisation with staged departures",
        icon: "logistics",
      },
    ],
  },
  { label: "Blog", href: "/blog" },
  { label: "Contact Us", href: "/contact-us" },
];

export const footerServices: NavItem[] = [
  { label: "Local Recruitment", href: "/local-recruitment" },
  { label: "Overseas Recruitment", href: "/overseas-recruitment" },
  { label: "Construction Manpower Solutions", href: "/construction-manpower-solutions" },
  { label: "Hospitality & Facility Management", href: "/hospitality-facility-management" },
];

export const footerQuickLinks: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about-us" },
  { label: "Blog", href: "/blog" },
  { label: "Contact Us", href: "/contact-us" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms-and-conditions" },
];

/** Header CTAs live in settings, not the menu (docs/03 section 2). */
export const headerCtas = {
  primary: { label: "Submit Job Demand", href: "/job-order-form" },
  secondary: { label: "Submit CV", href: "/candidate-cv-form" },
};
