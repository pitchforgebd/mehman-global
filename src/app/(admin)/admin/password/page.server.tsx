import type { Metadata } from "next";

import { AuthSheet } from "@/components/admin/AuthSheet";
import { ChangePasswordForm } from "@/components/admin/PasswordForms";
import { requireUser } from "@/server/auth/guards";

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

export const metadata: Metadata = { title: "Change your password" };

/**
 * Changing your own password, and the forced first change.
 *
 * `passwordChangedAt === createdAt` means the password has never been changed
 * since the account was made, which is true of exactly one account: the one the
 * seed created and printed a password for (docs/13 line 74). That printed
 * password has been on a terminal and possibly in a scrollback buffer, so it is
 * treated as compromised from the start and the dashboard is closed until it is
 * replaced.
 *
 * A column would be clearer than comparing two timestamps, and it was weighed:
 * it is one more migration for a fact the existing columns already state.
 */
export default async function PasswordPage() {
  const user = await requireUser("/admin/password");
  const first = user.passwordChangedAt.getTime() === user.createdAt.getTime();

  return (
    <AuthSheet
      title={first ? "Choose your password" : "Change your password"}
      intro={
        first
          ? "This account still has the password the installer printed. Replace it before going on."
          : "Changing it signs out every other device."
      }
      reference={first ? "Step 1 of 1 · First sign-in" : "Account · Password"}
    >
      <ChangePasswordForm redirectTo="/admin" email={user.email} />
    </AuthSheet>
  );
}
