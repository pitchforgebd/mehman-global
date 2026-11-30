import { redirect } from "next/navigation";
import type { Metadata } from "next";

import { AuthSheet } from "@/components/admin/AuthSheet";
import { TwoFactorForm } from "@/components/admin/TwoFactorForms";
import { getSession } from "@/server/auth/guards";
import { twoFactorRequiredFor } from "@/server/settings/security";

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
