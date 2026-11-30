import type { Metadata } from "next";

import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { DataLabel } from "@/components/ui/DataLabel";
import { TextLink } from "@/components/ui/Link";
import { logout } from "@/actions/auth";
import { permissionsOf } from "@/server/rbac/roles";
import { requireFullSession } from "@/server/auth/guards";

/**
 * `instant = false` on the page as well as on the layout.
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

export const metadata: Metadata = { title: "Dashboard" };

/**
 * What is behind the sign-in, in Phase 5.
 *
 * Phase 6 builds the shell — the sidebar, the dashboard home, the command
 * palette. This page exists because a login has to land somewhere, and because
 * the thing worth showing now is the thing Phase 5 actually built: who you are,
 * what your role grants, and that signing out works.
 *
 * Deliberately not a mock dashboard with invented figures. Charts of numbers
 * nobody has measured would be the one thing on this screen that is not true.
 */
export default async function AdminHomePage() {
  const session = await requireFullSession("/admin");
  const granted = permissionsOf(session.user.role.permissions);

  if (session.user.passwordChangedAt.getTime() === session.user.createdAt.getTime()) {
    const { redirect } = await import("next/navigation");
    redirect("/admin/password");
  }

  return (
    <main id="main" className="min-h-dvh bg-paper-2 py-12">
      <Container className="flex max-w-3xl flex-col gap-8">
        <div className="flex flex-col gap-3">
          <DataLabel>Signed in</DataLabel>
          <h1 className="text-display-sm text-ink">{session.user.name}</h1>
          <p className="text-body-lg text-ink-2">
            {session.user.email} · {session.user.role.name}
          </p>
        </div>

        <div className="flex flex-col gap-4 rounded-md border border-rule bg-paper p-6 shadow-(--shadow-card)">
          <h2 className="text-lg text-ink">What this role may do</h2>
          <ul className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
            {granted.map((permission) => (
              <li key={permission} className="font-mono text-xs text-ink-2">
                {permission}
              </li>
            ))}
          </ul>
          <p className="text-sm text-ink-3">
            {granted.length} of 36 permissions. The screens these open arrive in Phase 6.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <form
            action={async () => {
              "use server";
              await logout();
              const { redirect } = await import("next/navigation");
              redirect("/admin/login");
            }}
          >
            <Button type="submit" variant="secondary">
              Sign out
            </Button>
          </form>
          <TextLink href="/admin/password">Change your password</TextLink>
          <TextLink href="/">View the site</TextLink>
        </div>
      </Container>
    </main>
  );
}
