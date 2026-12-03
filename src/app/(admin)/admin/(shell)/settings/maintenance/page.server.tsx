import type { Metadata } from "next";

import { MaintenanceSettingsForm } from "@/components/admin/settings/MaintenanceSettingsForm";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { readMaintenanceSettings } from "@/server/settings/maintenance";

export const instant = false;

export const metadata: Metadata = { title: "Maintenance mode" };

/**
 * `/admin/settings/maintenance` — docs/06 section 1.
 *
 * Opens on `settings:view` like every other group; the save action is
 * gated on `system:maintenance` specifically
 * (`src/actions/settings-maintenance.ts`), not `settings:manage`.
 */
export default async function MaintenanceSettingsPage() {
  await requireScreen("settings:view");

  const settings = await readMaintenanceSettings();

  return (
    <>
      <PageHeader
        title="Maintenance mode"
        description="Take the public site offline for everyone except a signed-in admin."
      />

      <MaintenanceSettingsForm values={{ enabled: settings.enabled, message: settings.message }} />
    </>
  );
}
