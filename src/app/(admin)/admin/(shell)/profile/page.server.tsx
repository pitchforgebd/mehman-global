import type { Metadata } from "next";

import { ButtonLink } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/admin/DataTable";
import {
  NameForm,
  SignOutOthersForm,
  SignOutSessionForm,
} from "@/components/admin/profile/ProfileForms";
import { PageHeader, RelativeTime, StatusPill } from "@/components/admin/Shell";
import { ownSessions, type OwnSession } from "./sessions";
import { requireFullSession } from "@/server/auth/guards";

/**
 * `instant = false` on the page as well as on the layout (D-101).
 *
 * The layout's copy covers the layout's own data access; it does **not** cover
 * the page's. Without this, `pnpm dev` logged on every load of this route:
 *
 *   Route "…": Next.js encountered uncached data during prerendering or a
 *   navigation. `connection()` accessed outside of <Suspense>
 *
 * Production never showed it, which is the worst place for a difference to
 * live: a console error on every admin page in development is how a real one
 * gets missed.
 */
export const instant = false;

export const metadata: Metadata = { title: "Your profile" };

/**
 * Your own account — docs/06 section 1.
 *
 * `requireFullSession` again, although the shell layout has already called it:
 * this screen needs the session's **id** to mark which row is the device being
 * used, and the session is where that lives. It costs nothing to ask twice —
 * `getSession` is wrapped in React's `cache()`, so a layout and a page asking
 * the same question make one query (docs/07 section 4).
 *
 * The second factor is not set up here. `/admin/profile/2fa` already does it in
 * full, including the one showing of the recovery codes, and it is reachable
 * from the sign-in when a role requires 2FA on an account that has none. A
 * second copy of that form would be a second place for the recovery codes to be
 * generated, which is the one thing on it that must happen exactly once.
 */
export default async function ProfilePage() {
  const session = await requireFullSession("/admin/profile");
  const { user } = session;

  const sessions = await ownSessions(user.id, session.id);
  const others = sessions.filter((row) => !row.current).length;

  return (
    <>
      <PageHeader
        title="Your profile"
        description="Your name, how you sign in, and every device that is signed in as you."
      />

      <div className="flex max-w-3xl flex-col gap-10">
        <section aria-labelledby="details" className="flex flex-col gap-4">
          <h2 id="details" className="text-label text-ink-3">
            Your details
          </h2>

          <NameForm name={user.name} />

          <div className="flex flex-col gap-1 border-t border-rule pt-4">
            <span className="text-sm font-medium text-ink">Email</span>
            <span className="text-sm text-ink-2">{user.email}</span>
            {/* Read-only in this phase, and not an oversight. The address is
                the sign-in identity, so changing it has to be confirmed from
                the new address before the old one stops working: otherwise a
                typo locks the account out of a site with no console to recover
                from, and a borrowed session could quietly move the account to
                an address the owner does not hold. That round trip belongs with
                Phase 9's email settings, where the SMTP screen lives. */}
            <span className="text-sm text-ink-3">
              Changing this moves where your sign-in and reset emails go, so it needs confirming
              from the new address. An administrator can do it until that is built.
            </span>
          </div>
        </section>

        <section aria-labelledby="signing-in" className="flex flex-col gap-4">
          <h2 id="signing-in" className="text-label text-ink-3">
            Signing in
          </h2>

          <div className="flex flex-col divide-y divide-rule rounded-md border border-rule bg-paper">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-ink">Password</span>
                <span className="text-sm text-ink-3">
                  Last changed <RelativeTime value={user.passwordChangedAt} />. Changing it signs
                  every other device out.
                </span>
              </div>
              <ButtonLink href="/admin/password" variant="secondary" size="sm">
                Change password
              </ButtonLink>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="flex flex-col items-start gap-1">
                <span className="text-sm font-medium text-ink">Two-factor authentication</span>
                <StatusPill tone={user.totpEnabled ? "success" : "neutral"}>
                  {user.totpEnabled ? "On" : "Off"}
                </StatusPill>
              </div>
              <ButtonLink href="/admin/profile/2fa" variant="secondary" size="sm">
                {user.totpEnabled ? "Turn off or replace" : "Set up"}
              </ButtonLink>
            </div>
          </div>
        </section>

        <section aria-labelledby="sessions" className="flex flex-col gap-4">
          <h2 id="sessions" className="text-label text-ink-3">
            Active sessions
          </h2>

          <p className="measure text-sm text-ink-2">
            {sessions.length === 1
              ? "This is the only device signed in as you."
              : `${sessions.length} devices are signed in as you.`}{" "}
            Addresses are stored only as a hash, so this can say whether one was recorded and never
            what it was (docs/07 section 3).
          </p>

          <DataTable
            columns={SESSION_COLUMNS}
            rows={sessions}
            rowKey={(row) => row.id}
            caption="Sessions signed in as you, this device first"
            empty={{
              title: "No active sessions",
              description:
                "This cannot happen while you are reading it — the session showing you this page would be in the list.",
            }}
          />

          {others > 0 ? <SignOutOthersForm others={others} /> : null}
        </section>
      </div>
    </>
  );
}

const SESSION_COLUMNS: Column<OwnSession>[] = [
  {
    id: "device",
    header: "Device",
    cell: (row) => (
      <span className="flex flex-wrap items-center gap-2">
        <span className="text-ink">{row.device}</span>
        {row.current ? <StatusPill tone="success">This device</StatusPill> : null}
      </span>
    ),
  },
  {
    id: "lastSeenAt",
    header: "Last seen",
    width: "9rem",
    cell: (row) => <RelativeTime value={row.lastSeenAt} />,
  },
  {
    id: "createdAt",
    header: "Signed in",
    width: "9rem",
    secondary: true,
    cell: (row) => <RelativeTime value={row.createdAt} />,
  },
  {
    id: "address",
    header: "Address",
    width: "9rem",
    secondary: true,
    cell: (row) => (
      <span className="text-ink-3">
        {row.addressRecorded ? "Recorded, hashed" : "Not recorded"}
      </span>
    ),
  },
  {
    id: "actions",
    header: "",
    width: "8rem",
    align: "end",
    // Nothing to offer on your own row: ending this session from here would
    // leave the reader on a page whose next request fails, with no explanation.
    // The account menu's Sign out is the way off this device.
    cell: (row) => (row.current ? null : <SignOutSessionForm sessionId={row.id} />),
  },
];
