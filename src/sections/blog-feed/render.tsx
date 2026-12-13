import NextLink from "next/link";

import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";
import { mediaImgProps } from "@/lib/media-url";

/**
 * The latest posts — docs/04 section 3.
 *
 * Posts arrive through the page's context rather than being fetched here, so
 * a section cannot decide for itself how much of the blog to load.
 */
export function BlogFeedSection({ section, ctx, headingId }: SectionProps<"blog-feed">) {
  const { data } = section;
  const posts = (
    data.categoryId ? ctx.posts.filter((post) => post.categoryId === data.categoryId) : ctx.posts
  ).slice(0, data.count);

  if (posts.length === 0) return null;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post, index) => (
          <Reveal as="li" key={post.id} delay={revealDelay(index)}>
            <NextLink
              href={`/blog/${post.slug}`}
              className="group/card flex h-full flex-col overflow-hidden rounded-lg border border-rule bg-paper shadow-(--shadow-card) transition-[border-color,box-shadow] duration-(--dur-fast) hover:border-brand hover:shadow-(--shadow-card-hover)"
            >
              {post.cover ? (
                // eslint-disable-next-line @next/next/no-img-element -- variants are built by the media pipeline, so the loader is bypassed on purpose
                <img
                  {...mediaImgProps(post.cover)}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  className="aspect-16/9 w-full object-cover"
                />
              ) : null}

              <div className="flex flex-1 flex-col gap-2 p-5">
                <span className="text-label text-brand-deep">{post.categoryName}</span>
                <h3 className="text-lg font-medium text-balance text-ink">{post.title}</h3>
                <p className="text-sm text-ink-2">{post.excerpt}</p>
                <span className="mt-auto flex items-center gap-2 pt-4 text-xs text-ink-3">
                  <time dateTime={post.publishedAt}>{post.publishedAt}</time>
                  <span aria-hidden="true">·</span>
                  <span>{post.readingMinutes} min read</span>
                  <Icon
                    name="arrowRight"
                    size="sm"
                    decorative
                    className="ml-auto text-brand-deep transition-transform duration-(--dur-fast) group-hover/card:translate-x-0.5"
                  />
                </span>
              </div>
            </NextLink>
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
