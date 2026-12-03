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
    label: "Content",
    items: [
      { href: "/admin/pages", label: "Pages", icon: "demandLetter", permission: "pages:view" },
      { href: "/admin/services", label: "Services", icon: "suitcase", permission: "pages:view" },
      { href: "/admin/posts", label: "Posts", icon: "edit", permission: "posts:view" },
      { href: "/admin/menus", label: "Menus", icon: "menu", permission: "menus:manage" },
    ],
  },
  {
    label: "Library",
    items: [{ href: "/admin/media", label: "Media", icon: "media", permission: "media:view" }],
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
    label: "Settings",
    items: [
      {
        href: "/admin/settings/email",
        label: "Email settings",
        icon: "settings",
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
