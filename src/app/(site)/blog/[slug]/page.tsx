import { notFound } from "next/navigation";
import type { Metadata } from "next";

import {
  PostGrid,
  PostMeta,
  ShareLinks,
  TableOfContents,
  formatDate,
} from "@/components/site/blog";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { DataLabel } from "@/components/ui/DataLabel";
import { JsonLd } from "@/components/site/JsonLd";
import { RichText } from "@/components/site/RichText";
import { Section } from "@/components/ui/Section";
import { content, readOptions } from "@/content";
import { env } from "@/env";
import { mediaFileUrl, mediaImgProps } from "@/lib/media-url";
import { ogImageFallbackUrl } from "@/lib/og-image";
import { headingsOf } from "@/lib/rich-text-toc";
import { verificationOf } from "@/lib/seo-verification";
import { posts } from "@/content/fixtures/posts";
import {
  blogPostingSchema,
  breadcrumbSchema,
  graph,
  organizationSchema,
  websiteSchema,
} from "@/server/seo/schema";

/** A post — docs/03 section 3.8. */
type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const opts = await readOptions();
  const [post, settings] = await Promise.all([
    content.getPostBySlug(slug, opts),
    content.getSettings(opts),
  ]);
  if (!post) return {};

  // Same fallback chain the page template uses (docs/08 section A3): an
  // explicit OG override, then the post's own cover, then the site-wide
  // default, then a branded generated card.
  const ogImage =
    post.seo.ogImage ??
    post.cover ??
    settings.seo.ogImage ??
    ogImageFallbackUrl({ title: post.seo.title, type: "article", version: opts.version });
  const ogImageUrl = mediaFileUrl(ogImage);

  return {
    title: post.seo.title,
    description: post.seo.description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.seo.title,
      description: post.seo.description,
      publishedTime: post.publishedAt,
      images: [ogImageUrl],
    },
    ...(post.seo.noIndex || settings.crawl.discourageIndexing
      ? { robots: { index: false, follow: false } }
      : {}),
    ...verificationOf(settings),
  };
}

export default async function PostPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const opts = await readOptions();

  const [post, settings, related] = await Promise.all([
    content.getPostBySlug(slug, opts),
    content.getSettings(opts),
    content.listPosts({ perPage: 12 }, opts),
  ]);

  if (!post) notFound();

  const toc = headingsOf(post.body);
  const url = `${env.APP_URL}/blog/${post.slug}`;

  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Blog", href: "/blog" },
    { label: post.title },
  ];

  const others = related.items
    .filter((item) => item.id !== post.id && item.categoryId === post.categoryId)
    .slice(0, 3);

  return (
    <>
      <JsonLd
        data={graph([
          organizationSchema(settings, env.APP_URL),
          websiteSchema(settings, env.APP_URL),
          breadcrumbSchema(crumbs, env.APP_URL),
          blogPostingSchema(post, settings, env.APP_URL),
        ])}
      />

      <Container className="pt-6">
        <Breadcrumbs items={crumbs} />
      </Container>

      <article>
        <Container className="flex flex-col gap-6 pt-10">
          <div className="flex flex-col gap-3">
            <DataLabel className="text-brand-deep">{post.categoryName}</DataLabel>
            <h1 className="max-w-[22ch] text-display-lg text-balance">{post.title}</h1>
            <p className="measure text-body-lg text-ink-2">{post.excerpt}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-y border-rule py-4">
            <div className="flex flex-col gap-1">
              {post.author ? (
                <span className="text-sm font-medium text-ink">{post.author.name}</span>
              ) : null}
              <PostMeta post={post} />
            </div>
            <ShareLinks url={url} title={post.title} />
          </div>
        </Container>

        {post.cover ? (
          <Container className="pt-8">
            {/* eslint-disable-next-line @next/next/no-img-element -- plain file
                until the media library lands in Phase 4. */}
            <img
              {...mediaImgProps(post.cover)}
              sizes="(min-width: 1024px) 64rem, 100vw"
              alt={post.coverAlt ?? ""}
              aria-hidden={post.coverAlt ? undefined : "true"}
              fetchPriority="high"
              className="aspect-16/9 w-full rounded-lg border border-rule object-cover"
            />
          </Container>
        ) : null}

        <Container className="grid gap-10 pt-10 pb-16 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-16">
          <div className="order-2 lg:order-1">
            <RichText doc={post.body} />
          </div>

          {toc.length > 1 ? (
            <aside className="order-1 lg:sticky lg:top-28 lg:order-2 lg:self-start">
              <TableOfContents entries={toc} />
            </aside>
          ) : null}
        </Container>
      </article>

      {others.length > 0 ? (
        <Section theme="muted" spacing="default" labelledBy="related-posts">
          <h2 id="related-posts" className="text-h2">
            More on {post.categoryName.toLowerCase()}
          </h2>
          <div className="mt-10">
            <PostGrid posts={others} />
          </div>
        </Section>
      ) : null}

      <Section theme="inverse" spacing="default" labelledBy="post-cta">
        <span data-closing-cta hidden />
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-3">
            <h2 id="post-cta" className="max-w-[20ch] text-h2 text-balance">
              Hiring from Bangladesh, or looking for work abroad?
            </h2>
            <p className="max-w-[52ch] text-paper/70">
              Send a requirement or a CV and a coordinator replies within one working day.
            </p>
          </div>
          <div className="flex flex-shrink-0 flex-wrap gap-3">
            <ButtonLink href="/job-order-form" size="lg" icon="arrowRight" data-popup="job-order">
              Submit a job demand
            </ButtonLink>
            <ButtonLink href="/candidate-cv-form" variant="secondary" size="lg" data-popup="cv">
              Submit your CV
            </ButtonLink>
          </div>
        </div>
      </Section>
    </>
  );
}

export { formatDate };
