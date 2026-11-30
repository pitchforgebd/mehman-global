import type { Metadata } from "next";

import { AuthSheet } from "@/components/admin/AuthSheet";
import { TotpSetupForm } from "@/components/admin/TwoFactorForms";
import { requireUser } from "@/server/auth/guards";
import { newTotpSecret, totpQrDataUrl, totpUri } from "@/server/auth/totp";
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

export const metadata: Metadata = { title: "Two-factor authentication" };

/**
 * Setting up the second factor — docs/07 section 2.
 *
 * A page of its own rather than part of a profile screen, because the profile
 * screen is Phase 6 and this is reachable from the sign-in when a role requires
 * 2FA and the account has none yet.
 *
 * A fresh secret on every load, which is correct: nothing is stored until a
 * code verifies against it, so an abandoned setup leaves no trace. Re-opening
 * the page simply starts again — and an authenticator that scanned the previous
 * square would not have worked anyway, since that secret was never saved.
 */
export default async function TwoFactorSetupPage() {
  const user = await requireUser("/admin/profile/2fa");

  const secret = newTotpSecret();
  const uri = totpUri(secret, user.email);

  return (
    <AuthSheet
      title="Two-factor authentication"
      intro={
        user.totpEnabled
          ? "A code from your phone, as well as your password."
          : (await twoFactorRequiredFor(user.role.name))
            ? `Your role (${user.role.name}) requires a second factor. Set it up to go on.`
            : "An optional second step: a code from your phone as well as your password."
      }
      reference={user.totpEnabled ? "Account · Second factor" : "Step 1 of 1 · Set up"}
    >
      <TotpSetupForm
        secret={secret}
        qrDataUrl={await totpQrDataUrl(uri)}
        enabled={user.totpEnabled}
      />
    </AuthSheet>
  );
}
