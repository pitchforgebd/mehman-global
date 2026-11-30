import { redirect } from "next/navigation";
import type { Metadata } from "next";

import { AuthSheet } from "@/components/admin/AuthSheet";
import { TwoFactorForm } from "@/components/admin/TwoFactorForms";
import { getSession } from "@/server/auth/guards";
import { twoFactorRequiredFor } from "@/server/settings/security";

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

export const metadata: Metadata = { title: "Authentication code" };

/**
 * The second step — docs/07 section 2.
 *
 * Reached with a session that exists but has not cleared its second factor.
 * That half-finished state is deliberate: the session is what remembers who is
 * being asked, and `twoFactorOk` is what every guard checks, so nothing else
 * opens until the code is in.
 */
export default async function TwoFactorPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (session.twoFactorOk) redirect("/admin");

  // Nothing to ask for: 2FA is not set up on this account. If the role requires
  // it, the setup page is where they go; otherwise the sign-in is already done.
  if (!session.user.totpEnabled) {
    redirect(
      (await twoFactorRequiredFor(session.user.role.name)) ? "/admin/profile/2fa" : "/admin",
    );
  }

  return (
    <AuthSheet
      title="Authentication code"
      intro="The second step, from the authenticator on your phone."
      reference="Step 2 of 2 · Second factor"
    >
      <TwoFactorForm />
    </AuthSheet>
  );
}
