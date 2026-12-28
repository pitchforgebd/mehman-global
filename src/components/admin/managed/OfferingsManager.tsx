"use client";

import { useState } from "react";

import {
  deleteOfferingAction,
  reorderOfferingsAction,
  saveOfferingAction,
} from "@/actions/site-modules";
import { ModuleForm, TextRow, useModuleForm } from "@/components/admin/managed/ModuleForm";
import { ModuleList } from "@/components/admin/managed/ModuleList";
import { PageFields, pageFieldsOf } from "@/components/admin/managed/PageFields";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Checkbox } from "@/components/ui/Field";
import type { OfferingRow } from "@/server/repositories/managed-admin";

const KINDS = {
  JOB_CATEGORY: {
    noun: "category",
    base: "/job-categories/",
    empty:
      "No categories yet. The home page shows the cards typed into its own section until then.",
  },
  EMPLOYER_SOLUTION: {
    noun: "solution",
    base: "/for-employers/",
    empty: "No solutions yet. The home page shows the cards typed into its own section until then.",
  },
} as const;

type Kind = keyof typeof KINDS;

/** `/admin/job-categories` and `/admin/employer-solutions`: one table, two screens. */
export function OfferingsManager({
  kind,
  rows,
  canEdit,
  canUpload,
}: {
  kind: Kind;
  rows: readonly OfferingRow[];
  canEdit: boolean;
  canUpload: boolean;
}) {
  const copy = KINDS[kind];
  return (
    <ModuleList
      rows={rows}
      noun={copy.noun}
      empty={copy.empty}
      canEdit={canEdit}
      nameOf={(row) => row.title}
      detailOf={(row) => `${copy.base}${row.slug}`}
      imageOf={(row) => row.imageSrc}
      icon="suitcase"
      badgeOf={(row) => (row.showOnHome ? "On the home page" : null)}
      onReorder={(ids) => reorderOfferingsAction({ kind, ids })}
      onDelete={(id) => deleteOfferingAction({ kind, id })}
      form={(row, done) => <OfferingForm kind={kind} row={row} canUpload={canUpload} done={done} />}
    />
  );
}

function OfferingForm({
  kind,
  row,
  canUpload,
  done,
}: {
  kind: Kind;
  row: OfferingRow | null;
  canUpload: boolean;
  done: () => void;
}) {
  const form = useModuleForm(done);
  const { noun, base } = KINDS[kind];
  const key = row?.id ?? "new";
  const [title, setTitle] = useState(row?.title ?? "");
  const [imageMediaId, setImage] = useState<string | null>(row?.imageMediaId ?? null);
  const [imageAlt, setImageAlt] = useState(row?.imageAlt ?? "");
  const [page, setPage] = useState(() => pageFieldsOf(row));
  const [showOnHome, setShowOnHome] = useState(row?.showOnHome ?? false);
  const [isVisible, setIsVisible] = useState(row?.isVisible ?? true);

  return (
    <ModuleForm
      form={form}
      submitLabel={row ? `Save ${noun}` : `Add ${noun}`}
      onSubmit={() =>
        void form.save(
          () =>
            saveOfferingAction({
              kind,
              id: row?.id ?? null,
              title,
              imageMediaId,
              imageAlt,
              ...page,
              showOnHome,
              isVisible,
            }),
          row ? "Saved." : `Added “${title.trim()}”.`,
        )
      }
    >
      <TextRow
        id={`offering-title-${key}`}
        label="Title"
        required
        max={80}
        value={title}
        onChange={setTitle}
        error={form.errorOf("title")}
      />
      <MediaPicker
        id={`offering-image-${key}`}
        label="Picture"
        help="Landscape, at least 1200 pixels wide."
        value={imageMediaId}
        onChange={setImage}
        canUpload={canUpload}
        folder="listings"
      />
      <TextRow
        id={`offering-alt-${key}`}
        label="Picture description"
        max={200}
        value={imageAlt}
        onChange={setImageAlt}
        help="Describe what the picture shows. Read aloud by screen readers."
        error={form.errorOf("imageAlt")}
      />
      <PageFields
        canUpload={canUpload}
        id={`offering-${key}`}
        base={base}
        isNew={!row}
        shortRequired
        values={page}
        onChange={setPage}
        errorOf={form.errorOf}
      />
      <Checkbox
        id={`offering-home-${key}`}
        label="Show on the home page (the first four are shown)"
        checked={showOnHome}
        onChange={(event) => setShowOnHome(event.target.checked)}
      />
      <Checkbox
        id={`offering-visible-${key}`}
        label={`Show this ${noun} on the website`}
        checked={isVisible}
        onChange={(event) => setIsVisible(event.target.checked)}
      />
    </ModuleForm>
  );
}
