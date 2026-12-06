import type { Metadata } from "next";

import { CrawlSettingsForm } from "@/components/admin/seo/CrawlSettingsForm";
import { SitemapPagesList } from "@/components/admin/seo/SitemapPagesList";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { listSitemapPages } from "@/server/repositories/pages";
import { readCrawlSettings } from "@/server/settings/crawl";

export const instant = false;

export const metadata: Metadata = { title: "Robots & sitemap" };

/**
 * `/admin/seo/robots-sitemap` — docs/08 section B6, docs/14 Phase 9b-1.
 *
 * Gated on `seo:manage` alone, to open and to save: the single-tier
 * permission the "SEO Manager" role already seeds, unlike the Phase 9a
 * settings screens' `settings:view`+finer-permission split.
 */
export default async function RobotsSitemapPage() {
  await requireScreen("seo:manage");

  const [settings, pages] = await Promise.all([readCrawlSettings(), listSitemapPages()]);

  return (
    <>
      <PageHeader
        title="Robots & sitemap"
        description="Crawl rules, llms.txt and which published pages the sitemap lists."
      />

      <CrawlSettingsForm values={settings} />

      <section className="mt-10 flex max-w-2xl flex-col gap-4">
        <h2 className="text-label text-ink-3">Sitemap — published pages</h2>
        <SitemapPagesList pages={pages} />
      </section>
    </>
  );
}
