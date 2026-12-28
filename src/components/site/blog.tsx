import NextLink from "next/link";

import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Icon } from "@/icons/Icon";
import { Reveal } from "@/components/motion/Reveal";
import { CARD, CARD_LINK } from "@/components/site/PhotoCard";
import { MediaImage } from "@/components/site/MediaImage";
import { chip } from "@/components/site/chip";
import { Eyebrow } from "@/components/ui/Heading";
import { cx } from "@/lib/cx";
import { revealDelay } from "@/lib/reveal-delay";
import type { Category, PostSummary } from "@/content/contract";
import type { TocEntry } from "@/lib/rich-text-toc";

type BreadcrumbItems = React.ComponentProps<typeof Breadcrumbs>["items"];

/**
 * The blog's own furniture — docs/03 section 3.8.
 *
 * Kept together because these five pieces only appear on the three blog
 * routes, and splitting them across five files would make the blog harder to
 * read rather than easier.
 */

/**
 * A post card. The whole tile is the link, not a "read more" stub inside it.
 *
 * The one the index leads with runs the full width, photograph beside words.
 * Titles are h2 on the index, where the page's own heading is the h1, and h3
 * under a section heading.
 */
export function PostCard({
  post,
  featured = false,
  level = 3,
}: {
  post: PostSummary;
  featured?: boolean;
  level?: 2 | 3;
}) {
  const Title = `h${level}` as const;
  return (
    <NextLink
      href={`/blog/${post.slug}`}
      className={cx(CARD, CARD_LINK, featured && "md:grid md:grid-cols-2")}
    >
      {post.cover ? (
        <div
          className={cx(
            "relative aspect-3/2 shrink-0 overflow-hidden",
            featured && "md:aspect-auto md:min-h-80",
          )}
        >
          <MediaImage
            media={post.cover}
            alt={post.coverAlt ?? ""}
            priority={featured}
            className="absolute inset-0"
            sizes={
              featured ? "(min-width: 768px) 40rem, 100vw" : "(min-width: 1024px) 25rem, 100vw"
            }
          />
        </div>
      ) : null}

      <div
        className={cx(
          "flex flex-1 flex-col items-start gap-2 px-[1.375rem] pt-5 pb-6",
          featured && "md:justify-center md:p-[clamp(1.5rem,4vw,3rem)]",
        )}
      >
        <span className="rounded-xs bg-sun px-2.5 py-0.5 text-[0.88rem] font-semibold text-ink">
          {post.categoryName}
        </span>
        <Title
          className={cx(
            "text-ink",
            featured
              ? "text-[clamp(1.5rem,2.6vw,2.1rem)] leading-tight font-[650] [font-stretch:108%]"
              : "text-h3",
          )}
        >
          {post.title}
        </Title>
        <p className="text-base text-ink-2">{post.excerpt}</p>
        <PostMeta post={post} className="text-ink-2" />
        <span
          className={cx(
            "inline-flex items-center gap-2 pt-2 font-semibold text-brand-deep",
            !featured && "mt-auto",
          )}
        >
          Read
          <Icon
            name="arrowRight"
            size="sm"
            decorative
            className="transition-transform duration-(--dur-fast) group-hover/card:translate-x-1"
          />
        </span>
      </div>
    </NextLink>
  );
}

export function PostMeta({ post, className }: { post: PostSummary; className?: string }) {
  return (
    <p className={cx("flex flex-wrap items-center gap-2 text-[0.95rem]", className)}>
      <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
      <span aria-hidden="true">·</span>
      <span>{post.readingMinutes} min read</span>
    </p>
  );
}

export function formatDate(iso: string): string {
  // en-GB and a fixed timezone: the server and the browser must agree, or
  // hydration will complain about the one date on the page.
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}

/** Category filter chips. Links, not buttons: each one is a real URL. */
export function CategoryChips({
  categories,
  activeSlug,
}: {
  categories: Category[];
  activeSlug?: string;
}) {
  if (categories.length === 0) return null;

  return (
    <nav aria-label="Post categories">
      <ul className="flex flex-wrap gap-2.5">
        <li>
          <NextLink
            href="/blog"
            className={chip(!activeSlug)}
            {...(!activeSlug ? { "aria-current": "page" as const } : {})}
          >
            All posts
          </NextLink>
        </li>
        {categories.map((category) => (
          <li key={category.id}>
            <NextLink
              href={`/blog/category/${category.slug}`}
              className={chip(activeSlug === category.slug)}
              {...(activeSlug === category.slug ? { "aria-current": "page" as const } : {})}
            >
              {category.name}
              <span className="tabular font-normal">({category.count})</span>
            </NextLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function PostGrid({ posts, level = 3 }: { posts: PostSummary[]; level?: 2 | 3 }) {
  return (
    <ul className="grid gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post, index) => (
        <Reveal as="li" key={post.id} delay={revealDelay(index)}>
          <PostCard post={post} level={level} />
        </Reveal>
      ))}
    </ul>
  );
}

const ASIDE = "rounded-sm border-t-[5px] border-sun bg-paper-2 p-[1.625rem]";

/** Other posts to read next, beside the article. */
export function MorePosts({ posts }: { posts: PostSummary[] }) {
  if (posts.length === 0) return null;
  return (
    <nav aria-label="More from the desk" className={ASIDE}>
      <p className="font-bold">More from the desk</p>
      <ul className="mt-2 divide-y divide-rule">
        {posts.map((post) => (
          <li key={post.id}>
            <NextLink
              href={`/blog/${post.slug}`}
              className="block py-3 leading-[1.35] font-semibold hover:text-brand-deep"
            >
              {post.title}
            </NextLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Table of contents, built from the stored document rather than the DOM. */
export function TableOfContents({ entries }: { entries: TocEntry[] }) {
  if (entries.length < 2) return null;

  return (
    <nav aria-label="On this page" className={ASIDE}>
      <p className="font-bold">On this page</p>
      <ul className="mt-2">
        {entries.map((entry) => (
          <li key={entry.id} className={entry.level === 3 ? "pl-4" : undefined}>
            <a
              href={`#${entry.id}`}
              className="block py-1.5 text-base leading-[1.35] text-ink-2 hover:text-brand-deep"
            >
              {entry.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * Share links as plain URLs — no SDKs, no iframes, no tracking.
 *
 * Every social button that loads a vendor script costs more than the share is
 * worth; these are ordinary links that happen to open a compose window.
 */
export function ShareLinks({ url, title }: { url: string; title: string }) {
  const encoded = encodeURIComponent(url);
  const text = encodeURIComponent(title);

  const targets = [
    {
      label: "Share on LinkedIn",
      icon: "linkedin",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`,
    },
    {
      label: "Share on X",
      icon: "x",
      href: `https://x.com/intent/post?url=${encoded}&text=${text}`,
    },
    {
      label: "Share on Facebook",
      icon: "facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encoded}`,
    },
    {
      label: "Share on WhatsApp",
      icon: "whatsapp",
      href: `https://wa.me/?text=${text}%20${encoded}`,
    },
    { label: "Share by email", icon: "email", href: `mailto:?subject=${text}&body=${encoded}` },
  ] as const;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-base text-ink-2">Share</span>
      {targets.map((target) => (
        <a
          key={target.label}
          href={target.href}
          target="_blank"
          rel="noopener noreferrer"
          className="grid size-11 place-items-center rounded-sm border border-rule text-ink-2 transition-colors duration-(--dur-fast) hover:border-brand hover:text-brand-deep"
        >
          <Icon name={target.icon} size="md" label={target.label} />
        </a>
      ))}
    </div>
  );
}

/**
 * The petrol opening of a blog route: the same block as `page-hero`, for pages
 * that are not built from sections. With a cover the photograph fills the
 * right half; without one the route map stands behind the words.
 */
export function BlogHeader({
  crumbs,
  eyebrow,
  title,
  intro,
  cover,
  children,
}: {
  crumbs: BreadcrumbItems;
  eyebrow?: string;
  title: string;
  intro?: string;
  cover?: { src: string; alt: string } | undefined;
  children?: React.ReactNode;
}) {
  return (
    <section
      data-theme="inverse"
      className={cx(
        "relative isolate overflow-hidden bg-brand-band text-paper",
        cover && "grid lg:min-h-[28.75rem] lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]",
      )}
    >
      {cover ? null : (
        <span
          aria-hidden="true"
          className="absolute -top-[10%] -right-[6%] -z-1 aspect-[1140/560] w-[150%] bg-[url(/img/hero-map.svg)] [mask-image:linear-gradient(90deg,transparent_8%,black_60%)] bg-contain bg-no-repeat lg:w-[78%]"
        />
      )}
      <div className="flex flex-col items-start pt-[2.125rem] pr-[clamp(1.25rem,4vw,4rem)] pb-[clamp(2.75rem,5vw,4.25rem)] pl-(--container-inset)">
        <Breadcrumbs items={crumbs} className="mb-[clamp(1.75rem,4vw,3.375rem)]" />
        {eyebrow ? <Eyebrow className="mb-3">{eyebrow}</Eyebrow> : null}
        <h1
          className={cx(
            "text-balance",
            cover
              ? "max-w-[24ch] text-[clamp(1.9rem,3.6vw,2.9rem)] leading-[1.1] font-bold [font-stretch:108%]"
              : "max-w-[22ch] text-display-lg",
          )}
        >
          {title}
        </h1>
        {intro ? <p className="mt-5 max-w-[37rem] text-[1.18rem] text-paper/85">{intro}</p> : null}
        {children}
      </div>
      {cover ? (
        <div className="relative h-[16.875rem] lg:h-auto">
          <div className="absolute inset-0">
            <MediaImage media={cover.src} alt={cover.alt} priority />
          </div>
        </div>
      ) : null}
    </section>
  );
}
