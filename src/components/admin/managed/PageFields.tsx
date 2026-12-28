"use client";

import { TextRow } from "@/components/admin/managed/ModuleForm";
import { RichTextField, type RichTextDoc } from "@/components/admin/pages/RichTextField";

/** What a category, a solution and a client all need to have a page of their own. */
export type PageFieldValues = {
  readonly slug: string;
  readonly shortDescription: string;
  readonly longDescription: unknown;
  readonly seoTitle: string;
  readonly seoDescription: string;
};

export function pageFieldsOf(
  row: {
    readonly slug: string;
    readonly shortDescription: string | null;
    readonly longDescription: unknown;
    readonly seoTitle: string | null;
    readonly seoDescription: string | null;
  } | null,
): PageFieldValues {
  return {
    slug: row?.slug ?? "",
    shortDescription: row?.shortDescription ?? "",
    longDescription: row?.longDescription ?? null,
    seoTitle: row?.seoTitle ?? "",
    seoDescription: row?.seoDescription ?? "",
  };
}

export function PageFields({
  id,
  base,
  isNew = false,
  shortRequired = false,
  canUpload,
  values,
  onChange,
  errorOf,
}: {
  id: string;
  /** The address before the slug, such as `/job-categories/`. */
  base: string;
  isNew?: boolean;
  shortRequired?: boolean;
  canUpload: boolean;
  values: PageFieldValues;
  onChange: (next: PageFieldValues) => void;
  errorOf: (name: string) => string | undefined;
}) {
  const set = (part: Partial<PageFieldValues>) => onChange({ ...values, ...part });

  return (
    <>
      <TextRow
        id={`${id}-short`}
        label="Short description"
        required={shortRequired}
        max={300}
        rows={3}
        value={values.shortDescription}
        onChange={(shortDescription) => set({ shortDescription })}
        error={errorOf("shortDescription")}
      />
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-ink">Long description</p>
        <p className="text-sm text-ink-3">The text of its own page.</p>
        <RichTextField
          id={`${id}-long`}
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
      <TextRow
        id={`${id}-slug`}
        label="Address"
        max={120}
        value={values.slug}
        onChange={(slug) => set({ slug })}
        help={
          isNew
            ? `The page opens at ${base}… Leave empty to make it from the name.`
            : `The page is at ${base}${values.slug}. Changing it breaks links people have already shared.`
        }
        error={errorOf("slug")}
      />
      <TextRow
        id={`${id}-seo-title`}
        label="Google title"
        max={120}
        value={values.seoTitle}
        onChange={(seoTitle) => set({ seoTitle })}
        help="Optional. The name is used without one."
        error={errorOf("seoTitle")}
      />
      <TextRow
        id={`${id}-seo-description`}
        label="Google description"
        max={200}
        rows={2}
        value={values.seoDescription}
        onChange={(seoDescription) => set({ seoDescription })}
        help="Optional. The short description is used without one."
        error={errorOf("seoDescription")}
      />
    </>
  );
}
