import { Suspense } from "react";
import type { Metadata } from "next";

import { BlogHeader, CategoryChips, PostCard, PostGrid } from "@/components/site/blog";
import { Container } from "@/components/ui/Container";
import { Pagination } from "@/components/ui/Pagination";
import { Reveal } from "@/components/motion/Reveal";
import { content, readOptions } from "@/content";
import { listingMetadata } from "@/lib/listing-metadata";
import { ListingSchema } from "../listing-schema";

/**
 * Blog index — docs/03 section 3.8.
 *
 * The newest post is featured and the rest are a grid, which is the shape a
 * reader expects and also the honest one: with four posts, three rows of equal
 * cards would pretend there is more here than there is.
 */
export async function generateMetadata(): Promise<Metadata> {
  const opts = await readOptions();
  return listingMetadata({
    path: "/blog",
    title: "Insights and news",
    description:
      "Notes on overseas recruitment from the desk that does it: demand letters, trade testing, documentation routes and the corridors we serve.",
    settings: await content.getSettings(opts),
    version: opts.version,
  });
}

const CRUMBS = [{ label: "Home", href: "/" }, { label: "Blog" }];

const PER_PAGE = 9;

/**
 * A static export has no query string to read (D-084). `?page=2` is runtime
 * data and `output: "export"` refuses a page that awaits it, so the exported
 * build renders the first page directly and the pager links still work as
 * ordinary URLs — they just resolve to the same page. With four posts and nine
 * to a page there is no second page to reach either way; when there is, the
 * static zip is the build that loses it, and the server builds do not.
 */
const STATIC_EXPORT = process.env.STATIC_EXPORT === "1";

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
      <ListingSchema settings={settings} crumbs={CRUMBS} />

      <BlogHeader
        crumbs={CRUMBS}
        eyebrow="Insights and news"
        title="Notes from the desk that does the work"
        intro="What we have learned filling demands, testing trades and moving files through attestation."
      />
      <Container className="pt-[clamp(2.5rem,5vw,4rem)] pb-[1.875rem]">
        <CategoryChips categories={categories} />
      </Container>

      {/* The page number comes from the query string, which is runtime data:
          Cache Components will not prerender a component that reads it, so the
          list streams into a static shell rather than making the whole route
          dynamic. The export has no query string at all, so it skips straight
          to the first page and never touches `searchParams`. */}
      {STATIC_EXPORT ? (
        <PostList page={1} />
      ) : (
        <Suspense fallback={<PostListSkeleton />}>
          <PostListFromQuery searchParams={searchParams} />
        </Suspense>
      )}
    </>
  );
}

async function PostListFromQuery({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page: rawPage } = await searchParams;
  return <PostList page={Math.max(1, Number(rawPage ?? 1) || 1)} />;
}

async function PostList({ page }: { page: number }) {
  const opts = await readOptions();
  const paginated = await content.listPosts({ page, perPage: PER_PAGE }, opts);

  // The featured post only leads the first page; on page two a second
  // "featured" post would just be the next one in the list, set bigger.
  const featured = page === 1 ? paginated.items[0] : undefined;
  const rest = featured ? paginated.items.slice(1) : paginated.items;

  return (
    <Container className="flex flex-col gap-7 pb-[clamp(3.5rem,7.5vw,6.5rem)]">
      {featured ? (
        <Reveal>
          <PostCard post={featured} featured level={2} />
        </Reveal>
      ) : null}

      {rest.length > 0 ? <PostGrid posts={rest} level={2} /> : null}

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
      {/* At least a screen tall, so the footer never shows here first and is
          pushed down when the posts arrive (a 0.11 layout shift on a phone
          with the old 16rem block, D-162). */}
      <div className="flex min-h-svh flex-col gap-10">
        <div className="aspect-video animate-pulse rounded-sm bg-paper-2 md:aspect-[21/9]" />
        <div className="h-64 animate-pulse rounded-sm bg-paper-2" />
      </div>
    </Container>
  );
}
