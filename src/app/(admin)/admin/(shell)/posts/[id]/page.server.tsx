import type { Metadata } from "next";
import { notFound } from "next/navigation";
import NextLink from "next/link";

import { PostEditorForm } from "@/components/admin/posts/PostEditorForm";
import { RevisionsPanel } from "@/components/admin/posts/RevisionsPanel";
import { SeoTab } from "@/components/admin/posts/SeoTab";
import { PageHeader, StatusPill } from "@/components/admin/Shell";
import { env } from "@/env";
import { cx } from "@/lib/cx";
import { can } from "@/server/rbac/roles";
import { requireScreen } from "@/server/auth/guards";
import {
  getPostDetail,
  listAuthorOptions,
  listPostCategories,
  listPostTags,
} from "@/server/repositories/posts";

export const instant = false;

/**
 * The post editor shell — Phase 7b Stage 1, the blog's own version of
 * `pages/[id]/page.server.tsx`: the guard, the one data load, the top bar,
 * and two tabs. There is no third "Settings" tab the way pages has one: a
 * post has no draft columns separate from its live row, so title/slug/cover/
 * body/taxonomy/author/byline/status are all one Content tab, saved together
 * by `PostEditorForm`'s one action.
 */
const TABS = [
  { id: "content", label: "Content" },
  { id: "seo", label: "SEO" },
] as const;
type TabId = (typeof TABS)[number]["id"];

type Search = { tab?: string };

export const metadata: Metadata = { title: "Post editor" };

export default async function PostEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
}) {
  const actor = await requireScreen("posts:view");
  const { id } = await params;
  const { tab: tabParam } = await searchParams;

  const post = await getPostDetail(id);
  if (!post) notFound();

  const tab: TabId = TABS.find((candidate) => candidate.id === tabParam)?.id ?? "content";
  const canEdit = can(actor, "posts:edit");
  const canUploadMedia = can(actor, "media:upload");

  const [categories, tags, authors] = await Promise.all([
    listPostCategories(),
    listPostTags(),
    listAuthorOptions(),
  ]);

  const statusLabel =
    post.status === "PUBLISHED"
      ? "Published"
      : post.status === "SCHEDULED"
        ? "Scheduled"
        : post.status === "ARCHIVED"
          ? "Archived"
          : "Draft";
  const statusTone =
    post.status === "PUBLISHED" ? "success" : post.status === "SCHEDULED" ? "warning" : "neutral";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={post.title}
        description={`/blog/${post.slug}`}
        actions={
          <div className="flex items-center gap-3">
            <StatusPill tone={statusTone}>{statusLabel}</StatusPill>
            <RevisionsPanel
              revisionCount={post.revisionCount}
              isPublished={post.status === "PUBLISHED"}
            />
          </div>
        }
      />

      <nav aria-label="Post sections" className="flex gap-1 border-b border-rule">
        {TABS.map((candidate) => (
          <NextLink
            key={candidate.id}
            href={`/admin/posts/${post.id}?tab=${candidate.id}`}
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
        <PostEditorForm
          post={post}
          categories={categories}
          tags={tags}
          authors={authors}
          canEdit={canEdit}
          canUpload={canUploadMedia}
        />
      ) : null}
      {tab === "seo" ? (
        <SeoTab
          seo={post.seo}
          postId={post.id}
          postTitle={post.title}
          postPath={`/blog/${post.slug}`}
          siteUrl={env.APP_URL}
          canEdit={canEdit}
          canUpload={canUploadMedia}
        />
      ) : null}
    </div>
  );
}
