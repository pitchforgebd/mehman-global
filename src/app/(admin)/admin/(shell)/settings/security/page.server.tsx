import type { Metadata } from "next";

import { SecuritySettingsForm } from "@/components/admin/settings/SecuritySettingsForm";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { listRoles } from "@/server/repositories/users";
import { readSecuritySettings } from "@/server/settings/security";

export const instant = false;

export const metadata: Metadata = { title: "Security" };

/**
 * Gated on `settings:view` to open; the save action re-checks
 * `settings.security:manage`, which — unlike every other group's write
 * permission — is deliberately excluded from the Admin role's default
 * grant (D-096): only Super Admin decides who else needs a second factor.
 */
export default async function SecuritySettingsPage() {
  await requireScreen("settings:view");

  const [settings, roles] = await Promise.all([readSecuritySettings(), listRoles()]);

  return (
    <>
      <PageHeader
        title="Security"
        description="Which roles must complete a second factor to sign in."
      />
      <SecuritySettingsForm
        roles={roles.map((role) => ({ name: role.name, isSystem: role.isSystem }))}
        requiredRoles={settings.twoFactorRequiredRoles}
      />
    </>
  );
}
