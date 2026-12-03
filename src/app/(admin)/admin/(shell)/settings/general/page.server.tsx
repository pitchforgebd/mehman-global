import type { Metadata } from "next";

import { GeneralSettingsForm } from "@/components/admin/settings/GeneralSettingsForm";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { readGeneralSettings } from "@/server/settings/general";

export const instant = false;

export const metadata: Metadata = { title: "General settings" };

/**
 * `/admin/settings/general` — docs/06 section 1.
 *
 * Gated on `settings:view` to open; the save action re-checks
 * `settings:manage` itself (`src/actions/settings-general.ts`).
 */
export default async function GeneralSettingsPage() {
  await requireScreen("settings:view");

  const settings = await readGeneralSettings();

  return (
    <>
      <PageHeader
        title="General settings"
        description="Site identity, licence and the tagline used across the public site."
      />

      <GeneralSettingsForm
        values={{
          siteName: settings.siteName,
          legalName: settings.legalName,
          licenceNumber: settings.licenceNumber,
          associations: settings.associations.join(", "),
          tagline: settings.tagline,
        }}
      />
    </>
  );
}
