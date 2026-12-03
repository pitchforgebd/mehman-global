"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { updateSeoFormAction, type FormState } from "@/actions/page-publish";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/Field";
import { cx } from "@/lib/cx";
import type { SeoRow } from "@/server/repositories/pages";

/**
 * The SEO tab — docs/04 section 5, docs/08 (fields only; the audit/preview
 * panel docs/08 describes for the site-wide SEO module is Phase 9's, not this
 * per-page tab's).
 *
 * Live, not staged behind Publish: `updatePageSeo`'s own comment explains why
 * (the public read already takes `SeoMeta` off the live join, gated only by
 * `Page.status`, same as the Settings tab's columns).
 *
 * Gated by `canEdit` (`pages:edit`), the same permission the Content and
 * Settings tabs use — not `seo:manage`, which is the site-wide module's own
 * key with no per-page screen yet.
 */
export function SeoTab({
  seo,
  pageId,
  canEdit,
}: {
  seo: SeoRow | null;
  pageId: string;
  canEdit: boolean;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    updateSeoFormAction,
    null,
  );
  const router = useRouter();

  const [metaTitle, setMetaTitle] = useState(seo?.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(seo?.metaDescription ?? "");
  const [ogImageId, setOgImageId] = useState<string | null>(seo?.ogImageId ?? null);

  const seen = useRef<FormState>(null);
  useEffect(() => {
    if (!state || state === seen.current) return;
    seen.current = state;
    if (state.notice) router.refresh();
  }, [state, router]);

  return (
    <form action={formAction} className="flex max-w-2xl flex-col gap-6 py-6">
      <input type="hidden" name="pageId" value={pageId} />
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
          <span>
            Shown as the link&rsquo;s headline in search results. Falls back to the page&rsquo;s own
            title when left blank.
          </span>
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
        help="The phrase this page is written to rank for."
      >
        {(props) => (
          <Input
            {...props}
            name="focusKeyword"
            defaultValue={seo?.focusKeyword ?? ""}
            maxLength={80}
            disabled={!canEdit}
          />
        )}
      </Field>

      <Field
        id="canonicalUrl"
        label="Canonical URL override"
        help="Leave blank unless this page's content is duplicated elsewhere."
        {...(state?.fieldErrors?.canonicalUrl?.[0]
          ? { error: state.fieldErrors.canonicalUrl[0] }
          : {})}
      >
        {(props) => (
          <Input
            {...props}
            name="canonicalUrl"
            defaultValue={seo?.canonicalUrl ?? ""}
            maxLength={255}
            disabled={!canEdit}
            placeholder="https://"
          />
        )}
      </Field>

      <fieldset className="flex flex-col gap-3 rounded-md border border-rule p-4">
        <Checkbox
          id="robotsIndex"
          name="robotsIndex"
          defaultChecked={seo?.robotsIndex ?? true}
          disabled={!canEdit}
          label="Allow search engines to index this page"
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
              defaultValue={seo?.ogTitle ?? ""}
              maxLength={95}
              disabled={!canEdit}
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
              defaultValue={seo?.ogDescription ?? ""}
              maxLength={200}
              rows={2}
              disabled={!canEdit}
            />
          )}
        </Field>

        <MediaPicker
          id="ogImage"
          label="Social share image"
          help="Shown when the page is shared on social media."
          value={ogImageId}
          onChange={setOgImageId}
          canEdit={canEdit}
        />
      </fieldset>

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
