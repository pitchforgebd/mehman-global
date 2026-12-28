import { Heading } from "@/components/ui/Heading";
import { PostGrid } from "@/components/site/blog";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { envelopeProps, headingProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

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

      <div className="mt-[clamp(1.75rem,4vw,3.25rem)]">
        <PostGrid posts={posts} />
      </div>
    </Section>
  );
}
