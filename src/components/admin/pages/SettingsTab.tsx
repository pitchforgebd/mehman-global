"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { pageSettingsFormAction, type FormState } from "@/actions/pages";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { keepValues } from "@/lib/keep-values";
import { isProtectedPage } from "@/lib/protected-pages";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input, Select } from "@/components/ui/Field";
import { iconNames } from "@/icons/registry";
import type { PageDetail, PageOption } from "@/server/repositories/pages";

const TEMPLATES = [
  { value: "HOME", label: "Home" },
  { value: "STANDARD", label: "Standard page" },
  { value: "SERVICE", label: "Service" },
  { value: "FORM", label: "Form" },
  { value: "LEGAL", label: "Legal" },
] as const;

/**
 * The Settings tab — docs/04 section 5: title, slug, template, parent for
 * breadcrumbs, show in sitemap, and the service flags docs/06 section 1's
 * services manager reads from.
 *
 * A save here is immediate, not staged behind Publish (`updatePageSettings`'s
 * own comment explains why): there is no draft column for a title, so
 * "saved" is the only state it has.
 */
export function SettingsTab({
  page,
  parentOptions,
  canEdit,
}: {
  page: PageDetail;
  parentOptions: readonly PageOption[];
  canEdit: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    pageSettingsFormAction,
    null,
  );
  const router = useRouter();

  const seen = useRef<FormState>(null);
  useEffect(() => {
    if (!state || state === seen.current) return;
    seen.current = state;
    // A saved slug changes the URL this very screen would otherwise keep
    // pointing at, so the data this page loaded with is refreshed rather than
    // left to look right until the next navigation.
    if (state.notice) router.refresh();
  }, [state, router]);

  const protectedSlug = isProtectedPage(page.slug);
  const [slug, setSlug] = useState(page.slug);

  // Purely informational — no server call, no blocking confirm, just an
  // honest heads-up before Save: `updatePageSettings`'s own comment is what
  // actually creates the `Redirect` row, keyed on the same two conditions.
  const slugChanged = slug.trim() !== page.slug;
  const showRedirectNotice = slugChanged && page.status === "PUBLISHED";

  return (
    <form onSubmit={keepValues(action)} className="flex max-w-2xl flex-col gap-6 py-6">
      <input type="hidden" name="id" value={page.id} />

      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}
      {state?.notice ? <AuthNotice tone="info">{state.notice}</AuthNotice> : null}

      <Field
        id="title"
        label="Title"
        required
        {...(state?.fieldErrors?.title?.[0] ? { error: state.fieldErrors.title[0] } : {})}
      >
        {(props) => (
          <Input
            {...props}
            name="title"
            defaultValue={page.title}
            maxLength={160}
            disabled={!canEdit}
          />
        )}
      </Field>

      <Field
        id="slug"
        label="Address"
        required={!protectedSlug}
        help={
          protectedSlug
            ? "This page's address is fixed — links and popups across the site depend on it."
            : "Lower-case letters, numbers and hyphens. Changing it on a published page leaves a redirect behind."
        }
        {...(state?.fieldErrors?.slug?.[0] ? { error: state.fieldErrors.slug[0] } : {})}
      >
        {(props) => (
          <Input
            {...props}
            name="slug"
            value={slug}
            maxLength={191}
            disabled={!canEdit || protectedSlug}
            onChange={(event) => setSlug(event.target.value)}
          />
        )}
      </Field>

      {showRedirectNotice ? (
        <AuthNotice tone="info">
          Saving will redirect /{page.slug} → /{slug.trim()} — visitors and search engines who still
          use the old address will land on the new one.
        </AuthNotice>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="template" label="Template">
          {(props) => (
            <Select {...props} name="template" defaultValue={page.template} disabled={!canEdit}>
              {TEMPLATES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field id="parentId" label="Parent (for breadcrumbs)">
          {(props) => (
            <Select
              {...props}
              name="parentId"
              defaultValue={page.parentId ?? ""}
              disabled={!canEdit}
            >
              <option value="">No parent</option>
              {parentOptions
                .filter((option) => option.id !== page.id)
                .map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.title}
                  </option>
                ))}
            </Select>
          )}
        </Field>
      </div>

      <Checkbox
        id="includeInSitemap"
        name="includeInSitemap"
        defaultChecked={page.includeInSitemap}
        disabled={!canEdit}
        label="Include in the sitemap"
      />

      <fieldset className="flex flex-col gap-4 rounded-md border border-rule p-4">
        <Checkbox
          id="isServicePage"
          name="isServicePage"
          defaultChecked={page.isServicePage}
          disabled={!canEdit}
          label="List this page in the services manager"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="serviceIcon" label="Service icon" help="Shown on the service card.">
            {(props) => (
              <Select
                {...props}
                name="serviceIcon"
                defaultValue={page.serviceIcon ?? ""}
                disabled={!canEdit}
              >
                <option value="">No icon</option>
                {iconNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          <Field id="serviceOrder" label="Order on the services list">
            {(props) => (
              <Input
                {...props}
                name="serviceOrder"
                type="number"
                min={0}
                max={999}
                defaultValue={page.serviceOrder}
                disabled={!canEdit}
              />
            )}
          </Field>
        </div>

        <Field
          id="serviceSummary"
          label="Service summary"
          help="One line, shown on the service card."
        >
          {(props) => (
            <Input
              {...props}
              name="serviceSummary"
              defaultValue={page.serviceSummary ?? ""}
              maxLength={200}
              disabled={!canEdit}
            />
          )}
        </Field>
      </fieldset>

      {canEdit ? (
        <Button type="submit" disabled={pending} className="self-start">
          {pending ? "Saving…" : "Save settings"}
        </Button>
      ) : null}
    </form>
  );
}
