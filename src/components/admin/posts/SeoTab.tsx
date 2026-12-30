"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { getMediaByIdAction } from "@/actions/page-publish";
import { updatePostSeoFormAction, type FormState } from "@/actions/posts";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { previewOf } from "@/components/admin/media/MediaGrid";
import { OnPageChecks } from "@/components/admin/seo/OnPageChecks";
import { onPageChecks } from "@/components/admin/seo/seoChecks";
import { SerpPreview, SocialPreview } from "@/components/admin/seo/SeoPreview";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/Field";
import { cx } from "@/lib/cx";
import type { PostSeoRow } from "@/server/repositories/posts";
import { keepValues } from "@/lib/keep-values";

const SCHEMA_TYPE_OPTIONS = ["WebPage", "AboutPage", "ContactPage", "Service", "Article"] as const;

/**
 * The post editor's SEO tab — the same field set and the same live-save
 * reasoning as `src/components/admin/pages/SeoTab.tsx`, with `postId` in
 * place of `pageId`. A second small file rather than a shared generalisation
 * of the two, matching how this codebase already prefers a few similar small
 * files over one abstracted one (`PageRowActions`/`UserRowActions` is the
 * same call made the other way) — though the preview and checks panel below
 * are genuinely identical logic between the two forms, which is why those
 * live in `src/components/admin/seo/` instead of being copied twice.
 */
export function SeoTab({
  seo,
  postId,
  postTitle,
  postPath,
  siteUrl,
  canEdit,
  canUpload,
}: {
  seo: PostSeoRow | null;
  postId: string;
  /** The post's own title — the public fallback when `metaTitle` is blank. */
  postTitle: string;
  /** `/blog/<slug>`. */
  postPath: string;
  /** The public site's own base URL, for the SERP preview's address line. */
  siteUrl: string;
  canEdit: boolean;
  /** `media:upload`, checked server-side — `MediaPicker` defaults this to
      false, which had silently left the social-share image search-only. */
  canUpload: boolean;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    updatePostSeoFormAction,
    null,
  );
  const router = useRouter();

  const [metaTitle, setMetaTitle] = useState(seo?.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(seo?.metaDescription ?? "");
  const [focusKeyword, setFocusKeyword] = useState(seo?.focusKeyword ?? "");
  const [canonicalUrl, setCanonicalUrl] = useState(seo?.canonicalUrl ?? "");
  const [ogTitle, setOgTitle] = useState(seo?.ogTitle ?? "");
  const [ogDescription, setOgDescription] = useState(seo?.ogDescription ?? "");
  const [ogImageId, setOgImageId] = useState<string | null>(seo?.ogImageId ?? null);
  const [ogImageSrc, setOgImageSrc] = useState<string | null>(null);

  const seen = useRef<FormState>(null);
  useEffect(() => {
    if (!state || state === seen.current) return;
    seen.current = state;
    if (state.notice) router.refresh();
  }, [state, router]);

  // Same lookup `pages/SeoTab.tsx` does, for the same reason — the preview
  // needs the file's own URL, not just the id the form submits. `previewOf`,
  // not `.src`: see that file's own comment on the bare loader path.
  useEffect(() => {
    if (!ogImageId) return;
    let active = true;
    void getMediaByIdAction({ id: ogImageId }).then((result) => {
      if (active && result.ok && result.data) setOgImageSrc(previewOf(result.data));
    });
    return () => {
      active = false;
    };
  }, [ogImageId]);

  // The same fallback chain the public read applies (`seoOf` in
  // `src/content/sources/database.ts`) — see that file's own comment on
  // `pages/SeoTab.tsx` for why the description has no further fallback today.
  const effectiveTitle = metaTitle.trim() || postTitle;
  const effectiveDescription = metaDescription.trim();
  const ogEffectiveTitle = ogTitle.trim() || effectiveTitle;
  const ogEffectiveDescription = ogDescription.trim() || effectiveDescription;

  const domain = hostOf(siteUrl);
  const displayUrl = canonicalUrl.trim() || `${domain}${postPath}`;
  const slug = postPath.replace(/^\/blog\//, "");

  const checks = onPageChecks({
    title: effectiveTitle,
    description: effectiveDescription,
    focusKeyword,
    slug,
    hasOgImage: Boolean(ogImageId),
  });

  return (
    <form onSubmit={keepValues(formAction)} className="flex max-w-2xl flex-col gap-6 py-6">
      <input type="hidden" name="postId" value={postId} />
      <input type="hidden" name="ogImageId" value={ogImageId ?? ""} />

      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}
      {state?.notice ? <AuthNotice tone="info">{state.notice}</AuthNotice> : null}

      <div className="flex flex-col gap-2">
        <Field
          id="metaTitle"
          label="Meta title"
          {...(state?.fieldErrors?.metaTitle?.[0] ? { error: state.fieldErrors.metaTitle[0] } : {})}
        >
          {(props) => (
            <Input
              {...props}
              name="metaTitle"
              value={metaTitle}
              maxLength={70}
              disabled={!canEdit}
              onChange={(event) => setMetaTitle(event.target.value)}
            />
          )}
        </Field>
        <div className="flex items-center justify-between gap-4 text-xs text-ink-3">
          <span>Falls back to the post&rsquo;s own title when left blank.</span>
          <Counter value={metaTitle} max={70} />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Field
          id="metaDescription"
          label="Meta description"
          {...(state?.fieldErrors?.metaDescription?.[0]
            ? { error: state.fieldErrors.metaDescription[0] }
            : {})}
        >
          {(props) => (
            <Textarea
              {...props}
              name="metaDescription"
              value={metaDescription}
              maxLength={170}
              rows={3}
              disabled={!canEdit}
              onChange={(event) => setMetaDescription(event.target.value)}
            />
          )}
        </Field>
        <div className="flex items-center justify-between gap-4 text-xs text-ink-3">
          <span>Shown under the title in search results.</span>
          <Counter value={metaDescription} max={170} />
        </div>
      </div>

      <Field
        id="focusKeyword"
        label="Focus keyword"
        help="The phrase this post is written to rank for."
      >
        {(props) => (
          <Input
            {...props}
            name="focusKeyword"
            value={focusKeyword}
            maxLength={80}
            disabled={!canEdit}
            onChange={(event) => setFocusKeyword(event.target.value)}
          />
        )}
      </Field>

      <Field
        id="canonicalUrl"
        label="Canonical URL override"
        help="Leave blank unless this post's content is duplicated elsewhere."
        {...(state?.fieldErrors?.canonicalUrl?.[0]
          ? { error: state.fieldErrors.canonicalUrl[0] }
          : {})}
      >
        {(props) => (
          <Input
            {...props}
            name="canonicalUrl"
            value={canonicalUrl}
            maxLength={255}
            disabled={!canEdit}
            placeholder="https://"
            onChange={(event) => setCanonicalUrl(event.target.value)}
          />
        )}
      </Field>

      <fieldset className="flex flex-col gap-3 rounded-md border border-rule p-4">
        <Checkbox
          id="robotsIndex"
          name="robotsIndex"
          defaultChecked={seo?.robotsIndex ?? true}
          disabled={!canEdit}
          label="Allow search engines to index this post"
        />
        <Checkbox
          id="robotsFollow"
          name="robotsFollow"
          defaultChecked={seo?.robotsFollow ?? true}
          disabled={!canEdit}
          label="Allow search engines to follow its links"
        />
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-md border border-rule p-4">
        <p className="text-sm font-medium text-ink">Social sharing (Open Graph)</p>

        <Field id="ogTitle" label="OG title" help="Falls back to the meta title when left blank.">
          {(props) => (
            <Input
              {...props}
              name="ogTitle"
              value={ogTitle}
              maxLength={95}
              disabled={!canEdit}
              onChange={(event) => setOgTitle(event.target.value)}
            />
          )}
        </Field>

        <Field
          id="ogDescription"
          label="OG description"
          help="Falls back to the meta description when left blank."
        >
          {(props) => (
            <Textarea
              {...props}
              name="ogDescription"
              value={ogDescription}
              maxLength={200}
              rows={2}
              disabled={!canEdit}
              onChange={(event) => setOgDescription(event.target.value)}
            />
          )}
        </Field>

        <MediaPicker
          id="ogImage"
          label="Social share image"
          help="Shown when the post is shared on social media."
          value={ogImageId}
          onChange={(id) => {
            setOgImageId(id);
            if (!id) setOgImageSrc(null);
          }}
          canEdit={canEdit}
          canUpload={canUpload}
        />

        <Field id="twitterCard" label="Twitter card type">
          {(props) => (
            <Select
              {...props}
              name="twitterCard"
              defaultValue={seo?.twitterCard ?? "summary_large_image"}
              disabled={!canEdit}
            >
              <option value="summary">Summary</option>
              <option value="summary_large_image">Summary with large image</option>
            </Select>
          )}
        </Field>
      </fieldset>

      <Field
        id="schemaType"
        label="Schema type"
        help="Leave blank to keep this post's automatic type. Common values are suggested, but any schema.org type can be entered."
      >
        {(props) => (
          <Input
            {...props}
            name="schemaType"
            list="schemaType-options"
            defaultValue={seo?.schemaType ?? ""}
            maxLength={40}
            disabled={!canEdit}
            placeholder="Automatic"
          />
        )}
      </Field>
      <datalist id="schemaType-options">
        {SCHEMA_TYPE_OPTIONS.map((option) => (
          <option key={option} value={option} />
        ))}
      </datalist>

      <div className="grid gap-4 sm:grid-cols-2">
        <SerpPreview title={effectiveTitle} description={effectiveDescription} url={displayUrl} />
        <SocialPreview
          title={ogEffectiveTitle}
          description={ogEffectiveDescription}
          domain={domain}
          imageSrc={ogImageSrc}
          imageAlt={ogEffectiveTitle}
        />
      </div>

      <OnPageChecks items={checks} />

      {canEdit ? (
        <Button type="submit" disabled={pending} className="self-start">
          {pending ? "Saving…" : "Save SEO"}
        </Button>
      ) : null}
    </form>
  );
}

function Counter({ value, max }: { value: string; max: number }) {
  const over = value.length > max;
  return (
    <p className={cx("shrink-0 text-xs", over ? "text-danger" : "text-ink-3")}>
      {value.length}/{max}
    </p>
  );
}

/** `https://example.com` → `example.com` — for the preview's address line. */
function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}
