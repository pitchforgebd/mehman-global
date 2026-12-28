import type { Metadata } from "next";
import NextLink from "next/link";

import { PageHeader } from "@/components/admin/Shell";
import { PermissionMatrix, type PermissionGroup } from "@/components/admin/users/PermissionMatrix";
import { PERMISSIONS, type Permission } from "@/server/auth/permissions";
import { cx } from "@/lib/cx";
import { permissionsOf } from "@/server/rbac/roles";
import { requireScreen } from "@/server/auth/guards";
import { listRoles } from "@/server/repositories/users";

/** `instant = false` per page as well as per layout (D-101). */
export const instant = false;

export const metadata: Metadata = { title: "Roles" };

/**
 * The permission matrix — docs/06 section 3.
 *
 * `roles:manage` and nothing less, for the whole screen. There is no read-only
 * view of this page, and that is deliberate: the matrix is the shape of the
 * authorisation system, and the default Admin role is defined by *not* holding
 * this key. A reader who can see which permissions exist is being shown the
 * map of what is worth attacking, for no benefit — the users list already says
 * what role each person has.
 *
 * Roles are chosen with a link, so the URL names the role being edited and the
 * selection survives a reload. The matrix itself is the one client component
 * on the screen, because "select all in module" and a tri-state checkbox are
 * genuinely interactive; everything around it is server-rendered.
 *
 * Super Admin is read-only (docs/06 section 3) and that is enforced in the
 * service by `isSystem`, not by the `readOnly` prop below — the prop only stops
 * the form offering an edit that would be refused.
 */
type Search = { role?: string };

export default async function RolesPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireScreen("roles:manage");
  const params = await searchParams;

  const roles = await listRoles();
  // The first editable role by default rather than the first row, which is
  // always Super Admin: landing on the one role nobody can change would make
  // the screen look broken.
  const selected =
    roles.find((role) => role.id === params.role) ??
    roles.find((role) => !role.isSystem) ??
    roles[0];

  const groups = groupPermissions();

  return (
    <>
      <PageHeader
        title="Roles"
        description="What each role may do. A role is a row, not code — these are the only names the rest of the dashboard checks against."
      />

      <nav aria-label="Roles" className="mb-8 overflow-x-auto">
        <ul className="flex min-w-0 gap-2">
          {roles.map((role) => {
            const current = role.id === selected?.id;
            return (
              <li key={role.id}>
                <NextLink
                  href={`/admin/roles?role=${role.id}`}
                  aria-current={current ? "page" : undefined}
                  className={cx(
                    "flex flex-col gap-0.5 rounded-md border px-4 py-3 transition-colors duration-(--dur-fast)",
                    current
                      ? "border-brand bg-paper text-ink"
                      : "border-rule bg-paper text-ink-2 hover:border-ink/35 hover:text-ink",
                  )}
                >
                  <span className="text-sm font-medium whitespace-nowrap">{role.name}</span>
                  <span className="text-xs whitespace-nowrap text-ink-3 tabular-nums">
                    {permissionsOf(role.permissions).length} permissions ·{" "}
                    {role.userCount === 1 ? "1 account" : `${role.userCount} accounts`}
                  </span>
                </NextLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {selected ? (
        <section className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg text-ink">{selected.name}</h2>
            {selected.description ? (
              <p className="measure text-sm text-ink-2">{selected.description}</p>
            ) : null}
          </div>

          <PermissionMatrix
            // Keyed by role, so switching roles resets the boxes even if React
            // decides to reuse the component. The component also checks, for
            // the case where it is reused with the key unchanged.
            key={selected.id}
            roleId={selected.id}
            roleName={selected.name}
            granted={permissionsOf(selected.permissions)}
            groups={groups}
            readOnly={selected.isSystem}
            {...(selected.isSystem
              ? {
                  readOnlyReason: `"${selected.name}" holds every permission and cannot be changed. It is what every other rule is measured against, and the last account holding it cannot be suspended or demoted.`,
                }
              : {})}
          />
        </section>
      ) : (
        <p className="text-sm text-ink-2">
          There are no roles in the database. Run <code className="font-mono">pnpm db:seed</code>.
        </p>
      )}
    </>
  );
}

/**
 * Human names for the modules, in the order the matrix shows them.
 *
 * A map rather than a prettifier over the key, because "seo" title-cases to
 * "Seo" and "taxonomy" is not what anybody calls categories and tags. The
 * order is the order of `PERMISSIONS` itself; anything this map does not
 * mention still appears, under its own key, so a module added later is
 * visible before anybody remembers to name it here.
 */
const MODULE_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  pages: "Pages",
  posts: "Blog posts",
  taxonomy: "Categories and tags",
  menus: "Menus",
  media: "Media library",
  gallery: "Gallery",
  site_content: "Slides, popup, categories, solutions & countries",
  videos: "Videos",
  clients: "Clients",
  company_documents: "Licences & certificates",
  documents: "HR documents",
  leads: "Leads",
  seo: "SEO",
  redirects: "Redirects",
  settings: "Settings",
  users: "Users",
  roles: "Roles",
  audit: "Audit log",
  system: "System",
};

/** `leads.inquiry:view` → `leads`. The dotted part is a scope, not a module. */
function moduleOf(key: Permission): string {
  const head = key.split(":")[0] ?? key;
  return head.split(".")[0] ?? head;
}

/**
 * `leads.inquiry:view` → "Inquiries — view", `media:upload_svg` → "Upload SVG".
 *
 * Built from the key rather than from a second dictionary of thirty-six
 * labels: a permission added in a later phase then reads correctly here on the
 * day it is added, and the key itself is shown beside the label anyway, so a
 * clumsy rendering is never ambiguous.
 */
function labelOf(key: Permission): string {
  const [left = "", verb = ""] = key.split(":");
  const scope = left.includes(".") ? left.split(".")[1] : undefined;
  const words = verb.replace(/_/g, " ");
  const action = words === "upload svg" ? "Upload SVG" : sentence(words);
  return scope ? `${sentence(scope)} — ${action.toLowerCase()}` : action;
}

function sentence(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function groupPermissions(): PermissionGroup[] {
  const groups = new Map<string, PermissionGroup & { items: PermissionItemList }>();

  for (const key of PERMISSIONS) {
    // Not named `module`: Next's lint rule reserves that identifier, because
    // assigning to it in a bundled file shadows the CommonJS one.
    const name = moduleOf(key);
    let group = groups.get(name);
    if (!group) {
      group = { key: name, label: MODULE_LABELS[name] ?? sentence(name), items: [] };
      groups.set(name, group);
    }
    group.items.push({ key, label: labelOf(key) });
  }

  return [...groups.values()];
}

type PermissionItemList = { key: string; label: string }[];
