"use client";

import { useState } from "react";

import { TextRow } from "@/components/admin/managed/ModuleForm";
import { RichTextField, type RichTextDoc } from "@/components/admin/pages/RichTextField";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Checkbox } from "@/components/ui/Field";

/**
 * The one form behind Services, Job categories, Investors & employers,
 * Countries and Clients (D-170): the same fields, in the same order, with the
 * same names. What a screen has and the others do not goes in `extra`, next to
 * the title, or in `moreExtra`, with the settings hardly anyone changes.
 */
export type EntryValues = {
  readonly title: string;
  readonly category: string;
  readonly subtitle: string;
  readonly imageMediaId: string | null;
  readonly imageAlt: string;
  readonly shortDescription: string;
  readonly longDescription: unknown;
  readonly slug: string;
  readonly seoTitle: string;
  readonly seoDescription: string;
  readonly showOnHome: boolean;
  readonly isVisible: boolean;
};

/** A stored row, or null for a new entry, as the form holds it. */
export function useEntry(
  row: { readonly [Key in keyof EntryValues]?: EntryValues[Key] | null } | null,
  defaults: Partial<EntryValues> = {},
) {
  const [values, setValues] = useState<EntryValues>(() => ({
    title: row?.title ?? "",
    category: row?.category ?? "",
    subtitle: row?.subtitle ?? "",
    imageMediaId: row?.imageMediaId ?? null,
    imageAlt: row?.imageAlt ?? "",
    shortDescription: row?.shortDescription ?? "",
    longDescription: row?.longDescription ?? null,
    slug: row?.slug ?? "",
    seoTitle: row?.seoTitle ?? "",
    seoDescription: row?.seoDescription ?? "",
    showOnHome: row?.showOnHome ?? defaults.showOnHome ?? false,
    isVisible: row?.isVisible ?? defaults.isVisible ?? true,
  }));
  return {
    values,
    set: (part: Partial<EntryValues>) => setValues((current) => ({ ...current, ...part })),
  };
}

export function EntryFields({
  id,
  noun,
  base,
  isNew,
  entry: { values, set },
  errorOf,
  canUpload,
  titleMax = 80,
  titleField = "title",
  titleLabel = "Title",
  withSubtitle = false,
  image = {},
  shortRequired = false,
  homeLabel,
  seoMax = { title: 120, description: 200 },
  extra,
  moreExtra,
}: {
  id: string;
  noun: string;
  /** The address before the slug, such as `/job-categories/`. */
  base: string;
  isNew: boolean;
  entry: ReturnType<typeof useEntry>;
  errorOf: (name: string) => string | undefined;
  canUpload: boolean;
  titleMax?: number;
  /** What the server calls the title: a country and a client have a `name`. */
  titleField?: "title" | "name";
  titleLabel?: string;
  /** Services also have a category and a subtitle. */
  withSubtitle?: boolean;
  image?: {
    label?: string;
    help?: string;
    folder?: string;
    allowSvg?: boolean;
    described?: boolean;
  };
  shortRequired?: boolean;
  /** Left out on a screen whose every entry is on the home page. */
  homeLabel?: string;
  seoMax?: { title: number; description: number };
  extra?: React.ReactNode;
  moreExtra?: React.ReactNode;
}) {
  const text = (name: keyof EntryValues) => ({
    value: values[name] as string,
    onChange: (value: string) => set({ [name]: value }),
    error: errorOf(name),
  });
  const moreHasError = ["slug", "seoTitle", "seoDescription", "isoCode", "flagMediaId"].some(
    (name) => errorOf(name),
  );

  return (
    <>
      <TextRow
        id={`${id}-title`}
        label={titleLabel}
        required
        max={titleMax}
        {...text("title")}
        error={errorOf(titleField)}
      />
      {withSubtitle ? (
        <div className="grid gap-6 md:grid-cols-2">
          <TextRow
            id={`${id}-category`}
            label="Category"
            max={80}
            help="The small line above the title."
            {...text("category")}
          />
          <TextRow
            id={`${id}-subtitle`}
            label="Subtitle"
            max={160}
            help="The line under the title."
            {...text("subtitle")}
          />
        </div>
      ) : null}
      {extra}

      <MediaPicker
        id={`${id}-image`}
        label={image.label ?? "Feature image"}
        help={image.help ?? "Landscape, at least 1200 pixels wide."}
        value={values.imageMediaId}
        onChange={(imageMediaId) => set({ imageMediaId })}
        canUpload={canUpload}
        folder={image.folder ?? "listings"}
        allowSvg={image.allowSvg ?? false}
      />
      {values.imageMediaId && image.described !== false ? (
        <TextRow
          id={`${id}-alt`}
          label="Picture description"
          max={200}
          help="What the picture shows, for people who cannot see it."
          {...text("imageAlt")}
        />
      ) : null}

      <TextRow
        id={`${id}-short`}
        label="Short description"
        required={shortRequired}
        max={300}
        rows={3}
        help="Shown on the card and at the top of the page."
        {...text("shortDescription")}
      />
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-ink">Long description</p>
        <RichTextField
          id={`${id}-long`}
          label="Long description"
          value={values.longDescription}
          media={{ canUpload }}
          onChange={(longDescription: RichTextDoc) => set({ longDescription })}
        />
        {errorOf("longDescription") ? (
          <p role="alert" className="text-sm text-danger">
            {errorOf("longDescription")}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-3">
        {homeLabel ? (
          <Checkbox
            id={`${id}-home`}
            label={homeLabel}
            checked={values.showOnHome}
            onChange={(event) => set({ showOnHome: event.target.checked })}
          />
        ) : null}
        <Checkbox
          id={`${id}-visible`}
          label={`Show this ${noun} on the website`}
          checked={values.isVisible}
          onChange={(event) => set({ isVisible: event.target.checked })}
        />
      </div>

      <details
        className="rounded-sm border border-rule"
        // Opened by an error inside it, which would otherwise be out of sight.
        {...(moreHasError ? { open: true } : {})}
      >
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-ink">
          More options
        </summary>
        <div className="flex flex-col gap-6 border-t border-rule p-4">
          <TextRow
            id={`${id}-slug`}
            label="Address"
            max={120}
            help={
              isNew
                ? `The page opens at ${base}… Leave empty to make it from the name.`
                : `The page is at ${base}${values.slug}. Changing it breaks links people have already shared.`
            }
            {...text("slug")}
          />
          <TextRow
            id={`${id}-seo-title`}
            label="Google title"
            max={seoMax.title}
            help="Optional. The name is used without one."
            {...text("seoTitle")}
          />
          <TextRow
            id={`${id}-seo-description`}
            label="Google description"
            max={seoMax.description}
            rows={2}
            help="Optional. The short description is used without one."
            {...text("seoDescription")}
          />
          {moreExtra}
        </div>
      </details>
    </>
  );
}
