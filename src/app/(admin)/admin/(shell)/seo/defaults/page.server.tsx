import type { Metadata } from "next";

import { SeoDefaultsForm } from "@/components/admin/settings/SeoDefaultsForm";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { readSeoSettings } from "@/server/settings/seo";

export const instant = false;

export const metadata: Metadata = { title: "SEO defaults" };

/**
 * `/admin/seo/defaults` — docs/08 section B3, docs/14 Phase 9b-2 Stage 2.
 *
 * Gated on `seo:manage` alone, to open and to save — same shape as
 * `/admin/seo/robots-sitemap`. Only the `seo` settings group's own fields:
 * `settingsSchema.general`'s `legalName`/`licenceNumber` (Phase 9a) already
 * have their own screen (`/admin/settings/general`), and showing them again
 * here read-only would be a second place to look for the same two fields
 * rather than a second fact about the site — left out rather than
 * duplicated.
 */
export default async function SeoDefaultsPage() {
  await requireScreen("seo:manage");

  const settings = await readSeoSettings();

  return (
    <>
      <PageHeader
        title="SEO defaults"
        description="Fallbacks used when a page or post has none of its own, and the organisation schema's own fields."
      />

      <SeoDefaultsForm
        values={{
          titleTemplate: settings.titleTemplate,
          defaultDescription: settings.defaultDescription,
          ogImage: settings.ogImage ?? "",
          twitterHandle: settings.twitterHandle ?? "",
          foundingDate: settings.foundingDate ?? "",
          sameAs: settings.sameAs.join(", "),
          defaultLocale: settings.defaultLocale,
        }}
      />
    </>
  );
}
