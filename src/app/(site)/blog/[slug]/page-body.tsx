import { notFound } from "next/navigation";
import type { Metadata } from "next";

import {
  BlogHeader,
  MorePosts,
  PostMeta,
  ShareLinks,
  TableOfContents,
  formatDate,
} from "@/components/site/blog";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { JsonLd } from "@/components/site/JsonLd";
import { RichText } from "@/components/site/RichText";
import { Section } from "@/components/ui/Section";
import { content, readOptions } from "@/content";
import { env } from "@/env";
import { mediaFileUrl } from "@/lib/media-url";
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
    .filter((item) => item.id !== post.id)
    // The same category first; the sort is stable, so newest first within it.
    .sort(
      (a, b) => Number(b.categoryId === post.categoryId) - Number(a.categoryId === post.categoryId),
    )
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

      <article>
        <BlogHeader
          crumbs={crumbs}
          eyebrow={post.categoryName}
          title={post.title}
          intro={post.excerpt}
          {...(post.cover ? { cover: { src: post.cover, alt: post.coverAlt ?? "" } } : {})}
        >
          <div className="mt-6 flex flex-col gap-1 text-paper/85">
            {post.author ? <span className="font-semibold">{post.author.name}</span> : null}
            <PostMeta post={post} />
          </div>
        </BlogHeader>

        <Container className="grid gap-[clamp(2rem,5vw,5rem)] py-[clamp(3rem,6vw,5rem)] lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
          <div className="max-w-[42rem]">
            <RichText doc={post.body} className="text-[1.12rem] [--size-h2:1.65rem]" />
            <div className="mt-10 border-t border-rule pt-6">
              <ShareLinks url={url} title={post.title} />
            </div>
          </div>
          <aside className="flex flex-col gap-6 lg:sticky lg:top-28 lg:self-start">
            <TableOfContents entries={toc} />
            <MorePosts posts={others} />
          </aside>
        </Container>
      </article>

      <Section surface="sun" spacing="compact" labelledBy="post-cta">
        <span data-closing-cta hidden />
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6">
          <div className="flex max-w-[44rem] flex-col gap-2.5">
            <h2 id="post-cta" className="text-h2 text-balance">
              Hiring from Bangladesh, or looking for work abroad?
            </h2>
            <p className="text-[1.08rem]">
              Send a requirement or a CV and a coordinator replies within one working day.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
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
