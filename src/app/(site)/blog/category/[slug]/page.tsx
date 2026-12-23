import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { BlogHeader, CategoryChips, PostGrid } from "@/components/site/blog";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Container } from "@/components/ui/Container";
import { JsonLd } from "@/components/site/JsonLd";
import { Pagination } from "@/components/ui/Pagination";
import { categories } from "@/content/fixtures/posts";
import { content, readOptions } from "@/content";
import { env } from "@/env";
import { mediaFileUrl } from "@/lib/media-url";
import { ogImageFallbackUrl } from "@/lib/og-image";
import { verificationOf } from "@/lib/seo-verification";
import { breadcrumbSchema, graph, organizationSchema, websiteSchema } from "@/server/seo/schema";

/** A filtered blog index — docs/03 section 3.8. */
type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const category = categories.find((entry) => entry.slug === slug);
  if (!category) return {};

  const opts = await readOptions();
  const settings = await content.getSettings(opts);
  const title = `${category.name} — insights and news`;
  const ogImage =
    settings.seo.ogImage ?? ogImageFallbackUrl({ title, type: "category", version: opts.version });

  return {
    title,
    description: `Posts about ${category.name.toLowerCase()} from Mehman Global Services.`,
    alternates: { canonical: `/blog/category/${category.slug}` },
    openGraph: {
      type: "website",
      title,
      description: `Posts about ${category.name.toLowerCase()} from Mehman Global Services.`,
      images: [mediaFileUrl(ogImage)],
    },
    ...(settings.crawl.discourageIndexing ? { robots: { index: false, follow: false } } : {}),
    ...verificationOf(settings),
  };
}

const PER_PAGE = 9;

/** See the blog index: an export has no query string to page through (D-084). */
const STATIC_EXPORT = process.env.STATIC_EXPORT === "1";

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const opts = await readOptions();
  const [settings, allCategories] = await Promise.all([
    content.getSettings(opts),
    content.listCategories(opts),
  ]);

  const category = allCategories.find((entry) => entry.slug === slug);
  if (!category) notFound();

  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Blog", href: "/blog" },
    { label: category.name },
  ];

  return (
    <>
      <JsonLd
        data={graph([
          organizationSchema(settings, env.APP_URL),
          websiteSchema(settings, env.APP_URL),
          breadcrumbSchema(crumbs, env.APP_URL),
        ])}
      />

      <Container className="pt-6">
        <Breadcrumbs items={crumbs} />
      </Container>

      <BlogHeader
        eyebrow="Category"
        title={category.name}
        intro={`${category.count} ${category.count === 1 ? "post" : "posts"} on ${category.name.toLowerCase()}.`}
      >
        <CategoryChips categories={allCategories} activeSlug={category.slug} />
      </BlogHeader>

      {/* Same reason as the blog index: the page number is runtime data, so
          the list streams into a static shell. */}
      {STATIC_EXPORT ? (
        <CategoryPosts categoryId={category.id} slug={category.slug} page={1} />
      ) : (
        <Suspense fallback={<ListSkeleton />}>
          <CategoryPostsFromQuery
            categoryId={category.id}
            slug={category.slug}
            searchParams={searchParams}
          />
        </Suspense>
      )}
    </>
  );
}

async function CategoryPostsFromQuery({
  categoryId,
  slug,
  searchParams,
}: {
  categoryId: string;
  slug: string;
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: rawPage } = await searchParams;
  return (
    <CategoryPosts
      categoryId={categoryId}
      slug={slug}
      page={Math.max(1, Number(rawPage ?? 1) || 1)}
    />
  );
}

async function CategoryPosts({
  categoryId,
  slug,
  page,
}: {
  categoryId: string;
  slug: string;
  page: number;
}) {
  const opts = await readOptions();
  const paginated = await content.listPosts({ page, perPage: PER_PAGE, categoryId }, opts);

  return (
    <Container className="flex flex-col gap-10 pb-24">
      <PostGrid posts={paginated.items} />
      <Pagination
        page={paginated.page}
        totalPages={paginated.totalPages}
        hrefFor={(n) => (n === 1 ? `/blog/category/${slug}` : `/blog/category/${slug}?page=${n}`)}
      />
    </Container>
  );
}

function ListSkeleton() {
  return (
    <Container className="pb-24">
      {/* At least a screen tall, so the footer never shows here first and is
          pushed down when the posts arrive (a 0.11 layout shift on a phone
          with the old 16rem block, D-162). */}
      <div className="flex min-h-svh flex-col gap-10">
        <div className="aspect-video animate-pulse rounded-lg border border-rule bg-paper-2 md:aspect-[21/9]" />
        <div className="h-64 animate-pulse rounded-lg border border-rule bg-paper-2" />
      </div>
    </Container>
  );
}
