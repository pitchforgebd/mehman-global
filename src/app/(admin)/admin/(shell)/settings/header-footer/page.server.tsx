import type { Metadata } from "next";

import { HeaderFooterSettingsForm } from "@/components/admin/settings/HeaderFooterSettingsForm";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
import { readHeaderFooterSettings } from "@/server/settings/header-footer";

export const instant = false;

export const metadata: Metadata = { title: "Header & footer" };

/**
 * `/admin/settings/header-footer` — docs/06 section 1.
 *
 * One screen, two tabs: the header's two conversion CTAs (today hardcoded
 * in the `headerCtaLinks` fixture, imported unconditionally even in the
 * database build — this screen is what makes them real) and the footer's
 * CTA band copy plus its optional company-profile document.
 */
export default async function HeaderFooterSettingsPage() {
  const user = await requireScreen("settings:view");

  const settings = await readHeaderFooterSettings();

  return (
    <>
      <PageHeader
        title="Header & footer"
        description="The header's two conversion buttons and the footer's call-to-action band."
      />

      <HeaderFooterSettingsForm
        values={{
          primary: settings.headerCtas.primary,
          secondary: settings.headerCtas.secondary,
          ctaTitle: settings.footer.ctaTitle,
          ctaDescription: settings.footer.ctaDescription,
          companyProfileMediaId: settings.footer.companyProfileMediaId ?? null,
        }}
        canUpload={can(user, "media:upload")}
      />
    </>
  );
}
