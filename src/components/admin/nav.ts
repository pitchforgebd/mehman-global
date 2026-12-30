import type { IconName } from "@/icons/registry";
import type { Permission } from "@/server/auth/permissions";

/**
 * What the sidebar offers, and what each item needs — docs/06 section 1.
 *
 * Plain data in its own module so the shell can render it and a test can read
 * it. Each item names the permission that opens it, and the shell drops the
 * ones the signed-in user does not hold.
 *
 * **Hiding a link is not authorisation.** Every screen behind these calls
 * `requirePermission` and every action declares its own `access`; this list
 * only decides what is worth showing. A sidebar is a convenience, and treating
 * it as a boundary is how a dashboard ends up with a page anyone can reach by
 * typing the URL.
 *
 * Grouped by what somebody comes to do (D-170): the everyday screens first, and
 * what most people never open under Advanced and below it.
 *
 * Items for phases that have not happened yet are deliberately absent rather
 * than greyed out. A disabled link is a promise with a date on it.
 */
export type NavItem = {
  readonly href: string;
  readonly label: string;
  readonly icon: IconName;
  readonly permission: Permission;
  /** Matched as a prefix, so `/admin/users/new` still highlights Users. */
  readonly exact?: boolean;
};

export type NavGroup = {
  readonly label: string;
  readonly items: readonly NavItem[];
};

export const NAV: readonly NavGroup[] = [
  {
    label: "Overview",
    items: [
      {
        href: "/admin",
        label: "Dashboard",
        icon: "metrics",
        permission: "dashboard:view",
        exact: true,
      },
    ],
  },
  {
    label: "Home page",
    items: [
      {
        href: "/admin/hero-slides",
        label: "Hero slides",
        icon: "media",
        permission: "site_content:view",
      },
      {
        href: "/admin/welcome-popup",
        label: "Welcome popup",
        icon: "info",
        permission: "site_content:view",
      },
      { href: "/admin/gallery", label: "Gallery", icon: "media", permission: "gallery:view" },
      { href: "/admin/videos", label: "Videos", icon: "youtube", permission: "videos:view" },
    ],
  },
  {
    label: "What we offer",
    items: [
      { href: "/admin/services", label: "Services", icon: "suitcase", permission: "pages:view" },
      {
        href: "/admin/job-categories",
        label: "Job categories",
        icon: "candidate",
        permission: "site_content:view",
      },
      {
        href: "/admin/employer-solutions",
        label: "Investors & employers",
        icon: "corporate",
        permission: "site_content:view",
      },
      {
        href: "/admin/countries",
        label: "Countries",
        icon: "globe",
        permission: "site_content:view",
      },
      { href: "/admin/clients", label: "Clients", icon: "partnership", permission: "clients:view" },
    ],
  },
  {
    label: "Leads",
    items: [
      {
        href: "/admin/leads/inquiries",
        label: "Inquiries",
        icon: "email",
        permission: "leads.inquiry:view",
      },
      {
        href: "/admin/leads/job-orders",
        label: "Job Orders",
        icon: "jobOrder",
        permission: "leads.job_order:view",
      },
      {
        href: "/admin/leads/candidates",
        label: "Candidates",
        icon: "candidate",
        permission: "leads.candidate:view",
      },
    ],
  },
  {
    label: "Blog",
    items: [{ href: "/admin/posts", label: "Posts", icon: "edit", permission: "posts:view" }],
  },
  {
    label: "Company",
    items: [
      { href: "/admin/team", label: "Team", icon: "users", permission: "site_content:view" },
      {
        href: "/admin/company-documents",
        label: "Licences & certificates",
        icon: "certificate",
        permission: "company_documents:view",
      },
      {
        href: "/admin/documents",
        label: "Documents",
        icon: "jobOrder",
        permission: "documents:view",
      },
    ],
  },
  {
    label: "Advanced",
    items: [
      { href: "/admin/pages", label: "Pages", icon: "demandLetter", permission: "pages:view" },
      { href: "/admin/menus", label: "Menus", icon: "menu", permission: "menus:manage" },
      { href: "/admin/media", label: "Media", icon: "media", permission: "media:view" },
    ],
  },
  {
    label: "SEO",
    items: [
      {
        href: "/admin/seo/overview",
        label: "Overview",
        icon: "metrics",
        permission: "seo:manage",
      },
      {
        href: "/admin/seo/defaults",
        label: "Defaults",
        icon: "settings",
        permission: "seo:manage",
      },
      {
        href: "/admin/seo/redirects",
        label: "Redirects",
        icon: "link",
        permission: "redirects:manage",
      },
      {
        href: "/admin/seo/not-found",
        label: "404 Monitor",
        icon: "warning",
        permission: "redirects:manage",
      },
      {
        href: "/admin/seo/robots-sitemap",
        label: "Robots & Sitemap",
        icon: "globe",
        permission: "seo:manage",
      },
    ],
  },
  {
    label: "Settings",
    items: [
      {
        href: "/admin/settings/general",
        label: "General",
        icon: "settings",
        permission: "settings:view",
      },
      {
        href: "/admin/settings/branding",
        label: "Branding",
        icon: "media",
        permission: "settings:view",
      },
      {
        href: "/admin/settings/header-footer",
        label: "Header & footer",
        icon: "menu",
        permission: "settings:view",
      },
      {
        href: "/admin/settings/popups",
        label: "Popups",
        icon: "info",
        permission: "settings:view",
      },
      {
        href: "/admin/settings/maintenance",
        label: "Maintenance mode",
        icon: "warning",
        permission: "settings:view",
      },
      {
        href: "/admin/settings/contact",
        label: "Contact & offices",
        icon: "phone",
        permission: "settings:view",
      },
      {
        href: "/admin/settings/social",
        label: "Social links",
        icon: "globe",
        permission: "settings:view",
      },
      {
        href: "/admin/settings/forms",
        label: "Forms & anti-spam",
        icon: "demandLetter",
        permission: "settings:view",
      },
      {
        href: "/admin/settings/email",
        label: "Email settings",
        icon: "email",
        permission: "settings:view",
      },
      {
        href: "/admin/settings/integrations",
        label: "Integrations",
        icon: "link",
        permission: "settings:view",
      },
      {
        href: "/admin/settings/security",
        label: "Security",
        icon: "security",
        permission: "settings:view",
      },
    ],
  },
  {
    label: "People",
    items: [
      { href: "/admin/users", label: "Users", icon: "users", permission: "users:view" },
      { href: "/admin/roles", label: "Roles", icon: "security", permission: "roles:manage" },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/admin/audit-log", label: "Audit log", icon: "history", permission: "audit:view" },
    ],
  },
];

/** Whether `pathname` is inside `item`. */
export function isCurrent(item: NavItem, pathname: string): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
