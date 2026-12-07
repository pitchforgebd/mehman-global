import type { Metadata } from "next";

import { Button, ButtonLink } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { PageHeader, RelativeTime, StatusPill } from "@/components/admin/Shell";
import { InviteUserForm } from "@/components/admin/users/InviteUserForm";
import { UserRowActions } from "@/components/admin/users/UserRowActions";
import { Field, Input, Select } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { can, removalProblem } from "@/server/rbac/roles";
import { requireScreen } from "@/server/auth/guards";
import {
  listPendingInvites,
  listRoles,
  listUsers,
  superAdminContext,
  type UserRow,
  type UserStatus,
} from "@/server/repositories/users";
import { assignableRolesFor } from "@/server/services/users";

/**
 * `instant = false` on the page as well as on the layout (D-101).
 *
 * The layout's copy covers the layout's own data access and not this one's,
 * and this page reads a session and three tables.
 */
export const instant = false;

export const metadata: Metadata = { title: "Users" };

/**
 * Who can get in, and what can be done about it — docs/06 section 3.
 *
 * Two permissions on one screen. `users:view` opens it; `users:manage` is what
 * puts the invite button and the row menus on it. A Recruiter with the first
 * and not the second sees the list and no buttons, which is the honest version
 * of a read-only screen — and the actions re-check regardless, because hiding
 * a button is not authorisation (docs/06 section 1).
 *
 * The filters are a plain GET form and the paging is links, like the audit log:
 * the URL carries the state, a filtered list can be sent to somebody, and none
 * of it needs JavaScript. There is no column sorting, and that is a choice
 * rather than an omission — this list is read to find one person, which the
 * search box does directly, and `DataTable`'s sort links would need a second
 * `orderBy` in the repository to serve a question nobody has asked yet.
 *
 * There is no delete. The reason is in `UserRowActions`: deleting an account
 * nulls its audit rows, so the log would stop saying who did what. Suspension
 * is the reversible equivalent and it ends every session.
 */
const PER_PAGE = 25;

type Search = {
  page?: string;
  q?: string;
  role?: string;
  status?: string;
};

const STATUSES: readonly UserStatus[] = ["ACTIVE", "SUSPENDED", "INVITED"];

export default async function UsersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const actor = await requireScreen("users:view");
  const params = await searchParams;

  const canManage = can(actor, "users:manage");
  const page = Number.parseInt(params.page ?? "1", 10);
  const status = STATUSES.find((candidate) => candidate === params.status);
  const q = params.q?.trim();

  const [result, roles, invites, context] = await Promise.all([
    listUsers({
      page: Number.isNaN(page) ? 1 : page,
      perPage: PER_PAGE,
      ...(q ? { q } : {}),
      ...(params.role ? { roleId: params.role } : {}),
      ...(status ? { status } : {}),
    }),
    listRoles(),
    listPendingInvites(),
    superAdminContext(),
  ]);
  // Pure and synchronous — `assignableRolesFor` filters the roles this
  // request already fetched rather than querying a second time.
  const assignable = canManage ? assignableRolesFor(actor, roles) : [];

  const columns: Column<UserRow>[] = [
    {
      id: "person",
      header: "Name",
      cell: (row) => (
        <div className="flex flex-col py-1">
          <span className="font-medium text-ink">
            {row.name}
            {row.id === actor.id ? <span className="ms-2 text-label text-ink-3">you</span> : null}
          </span>
          <span className="text-xs text-ink-3">{row.email}</span>
        </div>
      ),
    },
    {
      id: "role",
      header: "Role",
      width: "10rem",
      cell: (row) => row.role.name,
    },
    {
      id: "status",
      header: "Status",
      width: "9rem",
      cell: (row) => <StatusCell row={row} />,
    },
    {
      id: "lastLoginAt",
      header: "Last sign-in",
      width: "10rem",
      cell: (row) =>
        row.lastLoginAt ? (
          <RelativeTime value={row.lastLoginAt} className="text-ink-2" />
        ) : (
          <span className="text-ink-3">never</span>
        ),
    },
    {
      id: "totp",
      header: "2FA",
      width: "5rem",
      secondary: true,
      cell: (row) =>
        row.totpEnabled ? (
          <StatusPill tone="success">On</StatusPill>
        ) : (
          <span className="text-ink-3">Off</span>
        ),
    },
    {
      id: "sessions",
      header: "Sessions",
      width: "6rem",
      align: "end",
      secondary: true,
      cell: (row) =>
        row.sessionCount > 0 ? row.sessionCount : <span className="text-ink-3">0</span>,
    },
  ];

  if (canManage) {
    columns.push({
      id: "actions",
      header: "",
      width: "3rem",
      align: "end",
      cell: (row) => (
        <UserRowActions
          user={{
            id: row.id,
            name: row.name,
            email: row.email,
            status: row.status,
            totpEnabled: row.totpEnabled,
            sessionCount: row.sessionCount,
          }}
          roles={assignable.filter((role) => role.id !== row.role.id)}
          blocks={{
            // `removalProblem`'s own sentence, so a greyed item says what the
            // action would have said. Worked out here because only the server
            // knows how many Super Admins there are.
            removal: removalProblem(actor, { id: row.id, roleId: row.role.id }, context),
            isSelf: row.id === actor.id,
          }}
        />
      ),
    });
  }

  const query = (next: Record<string, string | undefined>) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...params, ...next })) {
      if (value) search.set(key, value);
    }
    const text = search.toString();
    return text ? `/admin/users?${text}` : "/admin/users";
  };

  return (
    <>
      <PageHeader
        title="Users"
        description={`${result.total.toLocaleString("en-GB")} ${result.total === 1 ? "account" : "accounts"}. Suspending an account ends its sessions; nothing here deletes one, because the audit log names the people in it.`}
        {...(canManage ? { actions: <InviteUserForm roles={assignable} /> } : {})}
      />

      <form method="get" className="mb-6 flex flex-wrap items-end gap-4">
        <Field id="q" label="Search" className="w-60">
          {(props) => (
            <Input
              {...props}
              name="q"
              type="search"
              placeholder="Name or email"
              defaultValue={params.q ?? ""}
            />
          )}
        </Field>

        <Field id="role" label="Role" className="w-44">
          {(props) => (
            <Select {...props} name="role" defaultValue={params.role ?? ""}>
              <option value="">Every role</option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name} ({role.userCount})
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field id="status" label="Status" className="w-40">
          {(props) => (
            <Select {...props} name="status" defaultValue={params.status ?? ""}>
              <option value="">Any status</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="INVITED">Invited</option>
            </Select>
          )}
        </Field>

        <Button type="submit" variant="secondary" icon="filter">
          Filter
        </Button>
      </form>

      <DataTable
        columns={columns}
        rows={result.rows}
        rowKey={(row) => row.id}
        caption="Admin accounts, by name"
        empty={{
          title: "No account matches that",
          description:
            "Everybody who can sign in to this dashboard is listed here. Clear the filters, or invite somebody.",
          action: (
            <ButtonLink href="/admin/users" variant="secondary">
              Clear filters
            </ButtonLink>
          ),
        }}
      />

      {result.totalPages > 1 ? (
        <div className="mt-6">
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            hrefFor={(next) => query({ page: String(next) })}
          />
        </div>
      ) : null}

      {/* Invitations are tokens, not rows in the table above: the account is
          created when the password is chosen. Listed so that an invitation
          nobody acted on is visible rather than invisible. */}
      {invites.length > 0 ? (
        <section className="mt-10 flex flex-col gap-3">
          <h2 className="text-label text-ink-3">Invitations not yet accepted</h2>
          <ul className="flex flex-col divide-y divide-rule rounded-md border border-rule bg-paper">
            {invites.map((invite) => (
              <li
                key={`${invite.email}-${invite.createdAt.toISOString()}`}
                className="flex flex-wrap items-baseline justify-between gap-2 px-3 py-2 text-sm"
              >
                <span className="text-ink">{invite.email}</span>
                <span className="text-ink-3">
                  {invite.roleName ?? "role since deleted"} · sent{" "}
                  <RelativeTime value={invite.createdAt} /> · expires {clockOf(invite.expiresAt)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

/**
 * Status, plus the lockout if there is one.
 *
 * A locked account is `ACTIVE` in the column and cannot sign in, which is the
 * one state on this screen that would otherwise be invisible — and it is the
 * state somebody is asking about when they say the password is not working.
 */
function StatusCell({ row }: { row: UserRow }) {
  if (row.status === "SUSPENDED") return <StatusPill tone="danger">Suspended</StatusPill>;
  if (row.status === "INVITED") return <StatusPill tone="warning">Invited</StatusPill>;

  // No comparison against the clock here. The repository already dropped a
  // lock that has expired, which is both the right place for it — a stale
  // `lockedUntil` is not a lockout — and the only way to do it at all, since
  // React's purity rule refuses `Date.now()` inside a component.
  const lockedUntil = row.lockedUntil;
  if (lockedUntil) {
    return (
      <span className="flex flex-col gap-0.5">
        <StatusPill tone="warning">Locked</StatusPill>
        <span className="text-xs text-ink-3">until {clockOf(lockedUntil)}</span>
      </span>
    );
  }

  return <StatusPill tone="success">Active</StatusPill>;
}

/**
 * A fixed instant, written out.
 *
 * `RelativeTime` is for the past: it answers "just now" for anything ahead of
 * the clock, so a lock that lifts in nine minutes and an invitation that
 * expires in two days would both read "just now". UTC and said so, for the
 * same reason as `RelativeTime` — there is no site timezone to use until
 * Phase 9's settings screen.
 */
function clockOf(value: Date): string {
  return `${value.toISOString().replace("T", " ").slice(0, 16)} UTC`;
}
