import NextLink from "next/link";

import { Container } from "@/components/ui/Container";
import { DataLabel } from "@/components/ui/DataLabel";
import { Icon } from "@/icons/Icon";
import { Reveal } from "@/components/motion/Reveal";
import { PhotoCaption } from "@/components/site/PhotoCaption";
import { PillEyebrow } from "@/components/ui/Heading";
import { cx } from "@/lib/cx";
import { revealDelay } from "@/lib/reveal-delay";
import type { Category, PostSummary } from "@/content/contract";
import type { TocEntry } from "@/lib/rich-text-toc";
import { mediaImgProps } from "@/lib/media-url";

/**
 * The blog's own furniture — docs/03 section 3.8.
 *
 * Kept together because these five pieces only appear on the three blog
 * routes, and splitting them across five files would make the blog harder to
 * read rather than easier.
 */

/** A post card. The whole tile is the link, not a "read more" stub inside it. */
export function PostCard({ post, featured = false }: { post: PostSummary; featured?: boolean }) {
  // The feature card keeps the split layout: it is the one post the index is
  // leading with, and it needs the room. Everything else is the site's photo
  // caption (D-078), so a post card, a corridor and a category are one shape.
  if (!featured) {
    return (
      <PhotoCaption
        brief={post.title}
        ratio="16/9"
        {...(post.cover ? { src: post.cover, alt: post.coverAlt ?? "" } : {})}
        tone="paper"
        eyebrow={post.categoryName}
        title={post.title}
        href={`/blog/${post.slug}`}
      >
        <p className="text-sm text-ink-2">{post.excerpt}</p>
        <PostMeta post={post} className="mt-auto pt-2" />
      </PhotoCaption>
    );
  }

  return (
    <NextLink
      href={`/blog/${post.slug}`}
      className={cx(
        "group/card flex h-full flex-col overflow-hidden rounded-lg border border-rule bg-paper shadow-(--shadow-card)",
        "transition-[border-color,box-shadow] duration-(--dur-fast)",
        "hover:border-brand hover:shadow-(--shadow-card-hover)",
        "md:grid md:grid-cols-2 md:items-stretch",
      )}
    >
      {post.cover ? (
        // eslint-disable-next-line @next/next/no-img-element -- variants are built by the media pipeline, so the loader is bypassed on purpose
        <img
          {...mediaImgProps(post.cover)}
          alt={post.coverAlt ?? ""}
          aria-hidden={post.coverAlt ? undefined : "true"}
          loading="eager"
          className="h-full min-h-64 w-full object-cover"
        />
      ) : null}

      <div className="flex flex-1 flex-col gap-2 p-7 md:p-8">
        <DataLabel className="text-brand-deep">{post.categoryName}</DataLabel>
        <h3 className="text-h2 text-balance text-ink">{post.title}</h3>
        <p className="measure text-ink-2">{post.excerpt}</p>
        <PostMeta post={post} className="mt-auto pt-4" />
      </div>
    </NextLink>
  );
}

export function PostMeta({ post, className }: { post: PostSummary; className?: string }) {
  return (
    <p className={cx("flex flex-wrap items-center gap-2 text-xs text-ink-3", className)}>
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

  const chip = (active: boolean) =>
    cx(
      "inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 text-sm transition-colors duration-(--dur-fast)",
      active
        ? "border-brand bg-brand text-brand-ink"
        : "border-rule bg-paper text-ink-2 hover:border-brand hover:text-ink",
    );

  return (
    <nav aria-label="Post categories">
      <ul className="flex flex-wrap gap-2">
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
              <span className="tabular text-xs opacity-70">{category.count}</span>
            </NextLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function PostGrid({ posts }: { posts: PostSummary[] }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post, index) => (
        <Reveal as="li" key={post.id} delay={revealDelay(index)}>
          <PostCard post={post} />
        </Reveal>
      ))}
    </ul>
  );
}

/** Table of contents, built from the stored document rather than the DOM. */
export function TableOfContents({ entries }: { entries: TocEntry[] }) {
  if (entries.length < 2) return null;

  return (
    <nav aria-label="On this page" className="rounded-lg border border-rule bg-paper-2 p-5">
      <DataLabel className="text-ink-3">On this page</DataLabel>
      <ul className="mt-3 flex flex-col gap-2">
        {entries.map((entry) => (
          <li key={entry.id} className={entry.level === 3 ? "pl-4" : undefined}>
            <a
              href={`#${entry.id}`}
              className="text-sm text-ink-2 underline-offset-4 hover:text-ink hover:underline"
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
      <span className="text-label text-ink-3">Share</span>
      {targets.map((target) => (
        <a
          key={target.label}
          href={target.href}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-sm border border-rule p-2 text-ink-2 transition-colors duration-(--dur-fast) hover:border-brand hover:text-brand-deep"
        >
          <Icon name={target.icon} size="sm" label={target.label} />
        </a>
      ))}
    </div>
  );
}

/** The heading block the three blog routes share. */
export function BlogHeader({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  children?: React.ReactNode;
}) {
  return (
    <Container className="flex flex-col gap-6 pt-10 pb-12">
      <div className="flex flex-col gap-3">
        <PillEyebrow>{eyebrow}</PillEyebrow>
        <h1 className="max-w-[20ch] text-display-lg text-balance">{title}</h1>
        {intro ? <p className="measure text-body-lg text-ink-2">{intro}</p> : null}
      </div>
      {children}
    </Container>
  );
}
