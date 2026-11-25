import { Suspense } from "react";
import type { Metadata } from "next";

import { BlogHeader, CategoryChips, PostCard, PostGrid } from "@/components/site/blog";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Container } from "@/components/ui/Container";
import { JsonLd } from "@/components/site/JsonLd";
import { Pagination } from "@/components/ui/Pagination";
import { Reveal } from "@/components/motion/Reveal";
import { content, readOptions } from "@/content";
import { env } from "@/env";
import { graph, organizationSchema, websiteSchema } from "@/server/seo/schema";

/**
 * Blog index — docs/03 section 3.8.
 *
 * The newest post is featured and the rest are a grid, which is the shape a
 * reader expects and also the honest one: with four posts, three rows of equal
 * cards would pretend there is more here than there is.
 */
export const metadata: Metadata = {
  title: "Insights and news",
  description:
    "Notes on overseas recruitment from the desk that does it: demand letters, trade testing, documentation routes and the corridors we serve.",
  alternates: { canonical: "/blog" },
};

const PER_PAGE = 9;

export default async function BlogIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const opts = await readOptions();
  const [settings, categories] = await Promise.all([
    content.getSettings(opts),
    content.listCategories(opts),
  ]);

  return (
    <>
      <JsonLd
        data={graph([
          organizationSchema(settings, env.APP_URL),
          websiteSchema(settings, env.APP_URL),
        ])}
      />

      <Container className="pt-6">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Blog" }]} />
      </Container>

      <BlogHeader
        eyebrow="Insights and news"
        title="Notes from the desk that does the work"
        intro="What we have learned filling demands, testing trades and moving files through attestation."
      >
        <CategoryChips categories={categories} />
      </BlogHeader>

      {/* The page number comes from the query string, which is runtime data:
          Cache Components will not prerender a component that reads it, so the
          list streams into a static shell rather than making the whole route
          dynamic. */}
      <Suspense fallback={<PostListSkeleton />}>
        <PostList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function PostList({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page: rawPage } = await searchParams;
  const page = Math.max(1, Number(rawPage ?? 1) || 1);

  const opts = await readOptions();
  const paginated = await content.listPosts({ page, perPage: PER_PAGE }, opts);

  // The featured post only leads the first page; on page two a second
  // "featured" post would just be the next one in the list, set bigger.
  const featured = page === 1 ? paginated.items[0] : undefined;
  const rest = featured ? paginated.items.slice(1) : paginated.items;

  return (
    <Container className="flex flex-col gap-10 pb-24">
      {featured ? (
        <Reveal>
          <PostCard post={featured} featured />
        </Reveal>
      ) : null}

      {rest.length > 0 ? <PostGrid posts={rest} /> : null}

      {paginated.items.length === 0 ? <p className="text-ink-2">No posts yet.</p> : null}

      <Pagination
        page={paginated.page}
        totalPages={paginated.totalPages}
        hrefFor={(n) => (n === 1 ? "/blog" : `/blog?page=${n}`)}
      />
    </Container>
  );
}

/** Holds the height the list will take, so nothing jumps when it arrives. */
function PostListSkeleton() {
  return (
    <Container className="pb-24">
      <div className="h-64 animate-pulse rounded-lg border border-rule bg-paper-2" />
    </Container>
  );
}
