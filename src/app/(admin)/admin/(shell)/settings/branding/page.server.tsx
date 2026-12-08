import type { Metadata } from "next";

import { BrandingSettingsForm } from "@/components/admin/settings/BrandingSettingsForm";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
import { readBrandingSettings } from "@/server/settings/branding";
import { SOURCE_MAX_BYTES } from "@/server/services/media";

export const instant = false;

export const metadata: Metadata = { title: "Branding" };

/**
 * `/admin/settings/branding` — docs/09 section 9.
 *
 * Gated on `settings:view` to open; the save action re-checks
 * `settings:manage` and contrast-checks both colours
 * (`src/actions/settings-branding.ts`).
 */
export default async function BrandingSettingsPage() {
  const user = await requireScreen("settings:view");

  const settings = await readBrandingSettings();

  return (
    <>
      <PageHeader
        title="Branding"
        description="Logo, favicon, app icon and the two brand colours used across the public site."
      />

      <BrandingSettingsForm
        values={{
          logoMediaId: settings.logoMediaId ?? null,
          faviconMediaId: settings.faviconMediaId ?? null,
          appIconMediaId: settings.appIconMediaId ?? null,
          logoScale: settings.logoScale,
          primaryColor: settings.primaryColor ?? "",
          accentColor: settings.accentColor ?? "",
        }}
        canUpload={can(user, "media:upload")}
        maxSourceBytes={SOURCE_MAX_BYTES}
      />
    </>
  );
}
