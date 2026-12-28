/**
 * Permission keys and the default roles — docs/07 section 4.
 *
 * Plain data with no imports, so the seed can read it from a Node script and
 * the guards can read it from the server at runtime. It is the one list: a
 * permission that is not here cannot be granted, and `Permission` is a union
 * of literals, so `requirePermission("pages:edti")` is a type error rather
 * than a check that silently never passes.
 *
 * Roles are rows, not code — an admin edits them in Phase 6. These are only
 * what the database starts with, and Super Admin is marked `isSystem` so it
 * cannot be edited or deleted (docs/06 section 3).
 */

export const PERMISSIONS = [
  "dashboard:view",

  "pages:view",
  "pages:create",
  "pages:edit",
  "pages:publish",
  "pages:delete",

  "posts:view",
  "posts:create",
  "posts:edit",
  "posts:publish",
  "posts:delete",

  "taxonomy:manage",
  "menus:manage",

  "media:view",
  "media:upload",
  "media:upload_svg",
  "media:delete",

  "gallery:view",
  "gallery:manage",
  "videos:view",
  "videos:manage",
  "clients:view",
  "clients:manage",
  "company_documents:view",
  "company_documents:manage",
  // Hero slides, the welcome popup, job categories, employer solutions, countries.
  "site_content:view",
  "site_content:manage",

  "leads.inquiry:view",
  "leads.inquiry:manage",
  "leads.job_order:view",
  "leads.job_order:manage",
  "leads.candidate:view",
  "leads.candidate:manage",
  "leads:export",

  "seo:manage",
  "redirects:manage",

  "settings:view",
  "settings:manage",
  "settings.email:manage",
  "settings.integrations:manage",
  "settings.security:manage",

  "users:view",
  "users:manage",
  "roles:manage",

  "audit:view",
  "system:maintenance",

  // Office spreadsheets (CSV/XLSX). Internal only: never on a public page.
  "documents:view",
  "documents:manage",
  "documents:delete",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/**
 * Every `*:view` key, for the Viewer role.
 *
 * Not `users`, the audit log, or `documents`: the office's own spreadsheets
 * (staff lists, payroll sheets) are the one thing a read-only role must not
 * see by default. Whoever needs them gets a role that names `documents:*`.
 */
const VIEW_ONLY = PERMISSIONS.filter(
  (key) =>
    key.endsWith(":view") &&
    !key.startsWith("users") &&
    !key.startsWith("documents") &&
    key !== "audit:view",
);

export type RoleSeed = {
  name: string;
  description: string;
  permissions: Permission[];
  isSystem: boolean;
};

export const DEFAULT_ROLES: RoleSeed[] = [
  {
    name: "Super Admin",
    description: "Everything, including roles and security settings. Cannot be edited or deleted.",
    permissions: [...PERMISSIONS],
    isSystem: true,
  },
  {
    name: "Admin",
    description: "Everything except roles, security settings and maintenance mode.",
    permissions: PERMISSIONS.filter(
      (key) =>
        key !== "roles:manage" &&
        key !== "settings.security:manage" &&
        key !== "system:maintenance",
    ),
    isSystem: false,
  },
  {
    name: "Editor",
    description: "Writes and publishes content. No settings, no users, no deletions.",
    permissions: [
      "dashboard:view",
      "pages:view",
      "pages:create",
      "pages:edit",
      "pages:publish",
      "posts:view",
      "posts:create",
      "posts:edit",
      "posts:publish",
      "taxonomy:manage",
      "menus:manage",
      "media:view",
      "media:upload",
      "gallery:view",
      "gallery:manage",
      "videos:view",
      "videos:manage",
      "clients:view",
      "clients:manage",
      "company_documents:view",
      "company_documents:manage",
      "site_content:view",
      "site_content:manage",
    ],
    isSystem: false,
  },
  {
    name: "SEO Manager",
    description: "Metadata, redirects and the 404 monitor. Reads content, does not change it.",
    permissions: [
      "dashboard:view",
      "pages:view",
      "posts:view",
      "seo:manage",
      "redirects:manage",
      "media:view",
    ],
    isSystem: false,
  },
  {
    name: "Recruiter",
    description: "Works the leads: inquiries, job orders and candidate applications.",
    permissions: [
      "dashboard:view",
      "leads.inquiry:view",
      "leads.inquiry:manage",
      "leads.job_order:view",
      "leads.job_order:manage",
      "leads.candidate:view",
      "leads.candidate:manage",
      "leads:export",
      "media:view",
    ],
    isSystem: false,
  },
  {
    name: "Documents Manager",
    description:
      "Office staff (HR, manager, moderator). Adds, edits and marks CSV/XLSX sheets under Documents, and can delete them. Sees nothing else.",
    permissions: ["dashboard:view", "documents:view", "documents:manage", "documents:delete"],
    isSystem: false,
  },
  {
    name: "Viewer",
    description: "Reads everything except users and the audit log. Changes nothing.",
    permissions: ["dashboard:view", ...VIEW_ONLY],
    isSystem: false,
  },
];
