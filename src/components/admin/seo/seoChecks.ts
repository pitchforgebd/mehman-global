/**
 * Pure scoring for the SEO tab's live on-page checks — docs/08 section B1.
 *
 * No React and no server read here on purpose: both `pages/SeoTab.tsx` and
 * `posts/SeoTab.tsx` call the same functions against the same shape of
 * input (today's form state, not what was last saved), so the thresholds —
 * and the copy explaining them — can never drift between the two forms.
 */

export type CheckStatus = "pass" | "warn" | "fail";

export type CheckItem = {
  readonly id: string;
  readonly label: string;
  readonly status: CheckStatus;
  readonly detail: string;
};

/**
 * Google's real truncation point is softer than the hard cap the zod schema
 * already enforces (70 for a page/post's `metaTitle`, 170 for
 * `metaDescription`) — this bands against both: "good" sits inside the real
 * truncation point, "long" is still saveable but likely to be cut in results,
 * and the hard cap is the one length this can never actually reach.
 */
function lengthBand(
  length: number,
  { shortBelow, longAbove, hardMax }: { shortBelow: number; longAbove: number; hardMax: number },
): { status: CheckStatus; note: string } {
  if (length === 0) return { status: "fail", note: "missing" };
  if (length > hardMax) return { status: "fail", note: "over the limit" };
  if (length < shortBelow) return { status: "warn", note: "a little short" };
  if (length > longAbove) return { status: "warn", note: "likely to be truncated in results" };
  return { status: "pass", note: "a good length" };
}

export function titleCheck(title: string): CheckItem {
  const { status, note } = lengthBand(title.length, { shortBelow: 30, longAbove: 60, hardMax: 70 });
  return {
    id: "title-length",
    label: "Title length",
    status,
    detail: `${title.length} characters — ${note} (aim for 30–60).`,
  };
}

export function descriptionCheck(description: string): CheckItem {
  const { status, note } = lengthBand(description.length, {
    shortBelow: 70,
    longAbove: 155,
    hardMax: 170,
  });
  return {
    id: "description-length",
    label: "Description length",
    status,
    detail: `${description.length} characters — ${note} (aim for 70–155).`,
  };
}

/** `"Steel fixer jobs"` → `"steel-fixer-jobs"`, the same shape a slug takes. */
function keywordAsSlugFragment(keyword: string): string {
  return keyword.trim().toLowerCase().replace(/\s+/g, "-");
}

export function focusKeywordChecks(
  focusKeyword: string,
  { title, description, slug }: { title: string; description: string; slug: string },
): CheckItem[] {
  const keyword = focusKeyword.trim().toLowerCase();
  if (!keyword) {
    return [
      {
        id: "focus-keyword",
        label: "Focus keyword",
        status: "warn",
        detail: "Not set — add one to check where it appears.",
      },
    ];
  }

  const inTitle = title.toLowerCase().includes(keyword);
  const inDescription = description.toLowerCase().includes(keyword);
  const inSlug = slug.toLowerCase().includes(keywordAsSlugFragment(keyword));

  return [
    {
      id: "keyword-in-title",
      label: "Keyword in title",
      status: inTitle ? "pass" : "warn",
      detail: inTitle
        ? `"${focusKeyword}" appears in the title.`
        : `"${focusKeyword}" is missing from the title.`,
    },
    {
      id: "keyword-in-description",
      label: "Keyword in description",
      status: inDescription ? "pass" : "warn",
      detail: inDescription
        ? `"${focusKeyword}" appears in the description.`
        : `"${focusKeyword}" is missing from the description.`,
    },
    {
      id: "keyword-in-slug",
      label: "Keyword in address",
      status: inSlug ? "pass" : "warn",
      detail: inSlug
        ? `"${focusKeyword}" appears in the address.`
        : `"${focusKeyword}" is missing from the address.`,
    },
  ];
}

export function ogImageCheck(hasOgImage: boolean): CheckItem {
  return {
    id: "og-image",
    label: "Social share image",
    status: hasOgImage ? "pass" : "warn",
    detail: hasOgImage
      ? "An image is set for social shares."
      : "No image set for social shares yet.",
  };
}

export function onPageChecks(input: {
  readonly title: string;
  readonly description: string;
  readonly focusKeyword: string;
  readonly slug: string;
  readonly hasOgImage: boolean;
}): CheckItem[] {
  return [
    titleCheck(input.title),
    descriptionCheck(input.description),
    ...focusKeywordChecks(input.focusKeyword, {
      title: input.title,
      description: input.description,
      slug: input.slug,
    }),
    ogImageCheck(input.hasOgImage),
  ];
}

/** A realistic (not exact-pixel) truncation for the SERP/social previews. */
export function truncateForPreview(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}
