"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { getMediaByIdAction, updateSeoFormAction, type FormState } from "@/actions/page-publish";
import { searchMediaForLink } from "@/actions/link-search";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/Field";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import type { MediaRow } from "@/server/repositories/media";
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

        <OgImagePicker id="ogImage" value={ogImageId} onChange={setOgImageId} canEdit={canEdit} />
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

/**
 * The OG image field — the same search-and-pick shape `LinkValuePicker`'s
 * `ReferenceField` uses for a page, a post or a file, built again here rather
 * than imported: that component is private to `LinkValuePicker.tsx` and this
 * field needs no kind switch, only the one search.
 */
function OgImagePicker({
  id,
  value,
  onChange,
  canEdit,
}: {
  id: string;
  value: string | null;
  onChange: (id: string | null) => void;
  canEdit: boolean;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<MediaRow[]>([]);
  const [chosen, setChosen] = useState<MediaRow | null>(null);

  // The field starts with only an id; this looks up its name once so the
  // input shows something better than "Chosen (id: …)" from the first paint.
  // `value` only ever becomes null through the "Clear" button below, which
  // sets `chosen` to null itself in the same click — so there is nothing for
  // this effect to do when it is already empty.
  useEffect(() => {
    if (!value) return;
    let active = true;
    void getMediaByIdAction({ id: value }).then((result) => {
      if (active && result.ok && result.data) setChosen(result.data);
    });
    return () => {
      active = false;
    };
  }, [value]);

  useEffect(() => {
    const handle = setTimeout(() => {
      void searchMediaForLink({ q: q.trim() || undefined }).then((result) => {
        if (result.ok && result.data) setResults(result.data);
      });
    }, 250);
    return () => clearTimeout(handle);
  }, [q]);

  return (
    <div className="relative flex flex-col gap-2">
      <Field
        id={id}
        label="Social share image"
        help="Shown when the page is shared on social media."
      >
        {(props) => (
          <Input
            {...props}
            value={open ? q : (chosen?.originalName ?? q)}
            placeholder="Search media by name…"
            disabled={!canEdit}
            onFocus={() => {
              setOpen(true);
              setQ("");
            }}
            onChange={(event) => setQ(event.target.value)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
          />
        )}
      </Field>

      {value && !open ? (
        <div className="flex items-center gap-3">
          <p className="text-xs text-ink-3">
            {chosen ? chosen.originalName : `Chosen (id: ${value})`} — type to search for a
            different image.
          </p>
          {canEdit ? (
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setChosen(null);
              }}
              className="shrink-0 text-xs text-brand underline underline-offset-2 hover:no-underline"
            >
              Clear
            </button>
          ) : null}
        </div>
      ) : null}

      {open && results.length > 0 ? (
        <ul className="absolute top-full z-10 mt-1 w-full rounded-md border border-rule bg-paper p-1 shadow-(--shadow-paper)">
          {results.map((option) => (
            <li key={option.id}>
              <button
                type="button"
                onClick={() => {
                  onChange(option.id);
                  setChosen(option);
                  setOpen(false);
                }}
                className={cx(
                  "flex w-full items-center gap-2 rounded-sm px-3 py-2 text-start text-sm text-ink-2",
                  "transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink",
                  option.id === value && "bg-paper-2 text-ink",
                )}
              >
                {option.id === value ? <Icon name="check" size="sm" decorative /> : null}
                {option.originalName}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
