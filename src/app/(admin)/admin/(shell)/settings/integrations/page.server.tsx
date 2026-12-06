import type { Metadata } from "next";

import { IntegrationsSettingsForm } from "@/components/admin/settings/IntegrationsSettingsForm";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { readIntegrationsSettings } from "@/server/settings/integrations";

export const instant = false;

export const metadata: Metadata = { title: "Integrations" };

/**
 * Gated on `settings:view` to open; the save action re-checks
 * `settings.integrations:manage`. The decrypted Turnstile secret never
 * reaches the client — only whether one is configured does, the same
 * pattern `/admin/settings/email` uses for the SMTP password.
 */
export default async function IntegrationsSettingsPage() {
  await requireScreen("settings:view");

  const settings = await readIntegrationsSettings();

  return (
    <>
      <PageHeader
        title="Integrations"
        description="Analytics IDs, search console verification and the Turnstile keys."
      />
      <IntegrationsSettingsForm
        configured={Boolean(settings.turnstileSecret)}
        values={{
          ga4Id: settings.ga4Id ?? "",
          gtmId: settings.gtmId ?? "",
          metaPixelId: settings.metaPixelId ?? "",
          searchConsoleVerification: settings.searchConsoleVerification ?? "",
          turnstileSiteKey: settings.turnstileSiteKey ?? "",
          bingVerification: settings.bingVerification ?? "",
          indexNowKey: settings.indexNowKey ?? "",
        }}
      />
    </>
  );
}
