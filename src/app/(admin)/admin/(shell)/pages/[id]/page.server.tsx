import type { Metadata } from "next";
import { notFound } from "next/navigation";
import NextLink from "next/link";

import { ContentTab } from "@/components/admin/pages/ContentTab";
import { PublishControls } from "@/components/admin/pages/PublishControls";
import { RevisionsPanel } from "@/components/admin/pages/RevisionsPanel";
import { SeoTab } from "@/components/admin/pages/SeoTab";
import { SettingsTab } from "@/components/admin/pages/SettingsTab";
import { PageHeader } from "@/components/admin/Shell";
import { ButtonLink } from "@/components/ui/Button";
import { env } from "@/env";
import { cx } from "@/lib/cx";
import { can } from "@/server/rbac/roles";
import { requireScreen } from "@/server/auth/guards";
import { getPageDetail, searchPages } from "@/server/repositories/pages";

export const instant = false;

/**
 * The page editor shell — docs/04 section 5, docs/06 section 1.
 *
 * Three tabs, a top bar, one data load. The tab bodies for Content and SEO
 * are placeholders Phase 7a Stage 2 replaces; Settings is this stage's own
 * (there is no draft column for a title, so it has nothing to wait on). What
 * this file owns permanently is the guard, the load, and the top bar —
 * neither piece of Stage 2 should have to invent either.
 */
const TABS = [
  { id: "content", label: "Content" },
  { id: "seo", label: "SEO" },
  { id: "settings", label: "Settings" },
] as const;
type TabId = (typeof TABS)[number]["id"];

type Search = { tab?: string };

// Not `generateMetadata`: that ran as a second, separate data load of the
// same page outside the one `instant = false` marks dynamic, which is what
// surfaced as Next flagging a connection-pool timestamp as an "unstable
// value while prerendering" — a real signal, not noise, that the function was
// being treated as prerenderable. A static title costs nothing extra and the
// page's own `<h1>` already names it correctly once the tab loads.
export const metadata: Metadata = { title: "Page editor" };

export default async function PageEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
}) {
  const actor = await requireScreen("pages:view");
  const { id } = await params;
  const { tab: tabParam } = await searchParams;

  const page = await getPageDetail(id);
  if (!page) notFound();

  const tab: TabId = TABS.find((candidate) => candidate.id === tabParam)?.id ?? "content";
  const canEdit = can(actor, "pages:edit");
  const canPublish = can(actor, "pages:publish");
  const canUploadMedia = can(actor, "media:upload");
  const canUploadSvg = can(actor, "media:upload_svg");

  // Every other page, for the Settings tab's breadcrumb-parent select. Capped
  // well above the number of pages this site will ever have; a search box
  // for this field is not worth it at this scale.
  const parentOptions = await searchPages(undefined, 200);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={page.title}
        description={`/${page.slug}`}
        actions={
          <div className="flex items-center gap-3">
            <ButtonLink
              href={`/admin/pages/${page.id}/preview`}
              variant="secondary"
              size="sm"
              icon="preview"
            >
              Preview
            </ButtonLink>
            <RevisionsPanel revisionCount={page.revisionCount} />
            <PublishControls page={page} canPublish={canPublish} />
          </div>
        }
      />

      {page.isSimpleService ? (
        <p className="rounded-sm border-l-2 border-brand bg-paper-2 px-4 py-3 text-sm text-ink">
          The website shows what is written under{" "}
          <NextLink href="/admin/services" className="text-brand-deep underline underline-offset-4">
            Services
          </NextLink>{" "}
          for this page. The content below is the older page, kept as a copy.
        </p>
      ) : null}

      <nav aria-label="Page sections" className="flex gap-1 border-b border-rule">
        {TABS.map((candidate) => (
          <NextLink
            key={candidate.id}
            href={`/admin/pages/${page.id}?tab=${candidate.id}`}
            aria-current={tab === candidate.id ? "page" : undefined}
            className={cx(
              "border-b-2 px-3 py-2 text-sm font-medium transition-colors duration-(--dur-fast)",
              tab === candidate.id
                ? "border-brand text-ink"
                : "border-transparent text-ink-2 hover:text-ink",
            )}
          >
            {candidate.label}
          </NextLink>
        ))}
      </nav>

      {tab === "content" ? (
        <ContentTab
          pageId={page.id}
          initialSections={page.sections}
          canEdit={canEdit}
          canUpload={canUploadMedia}
          canUploadSvg={canUploadSvg}
        />
      ) : null}
      {tab === "seo" ? (
        <SeoTab
          seo={page.seo}
          pageId={page.id}
          pageTitle={page.title}
          pagePath={page.slug === "" ? "/" : `/${page.slug}`}
          siteUrl={env.APP_URL}
          canEdit={canEdit}
          canUpload={canUploadMedia}
        />
      ) : null}
      {tab === "settings" ? (
        <SettingsTab page={page} parentOptions={parentOptions} canEdit={canEdit} />
      ) : null}
    </div>
  );
}
