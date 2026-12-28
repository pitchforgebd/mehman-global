"use client";

import {
  deleteOfferingAction,
  reorderOfferingsAction,
  saveOfferingAction,
} from "@/actions/site-modules";
import { EntryFields, useEntry } from "@/components/admin/managed/EntryFields";
import { ModuleForm, useModuleForm } from "@/components/admin/managed/ModuleForm";
import { ModuleList } from "@/components/admin/managed/ModuleList";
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
  const entry = useEntry(row);
  const { noun, base } = KINDS[kind];

  return (
    <ModuleForm
      form={form}
      submitLabel={row ? `Save ${noun}` : `Add ${noun}`}
      onSubmit={() => {
        const { category: _category, subtitle: _subtitle, ...values } = entry.values;
        void form.save(
          () => saveOfferingAction({ kind, id: row?.id ?? null, ...values }),
          row ? "Saved." : `Added “${values.title.trim()}”.`,
        );
      }}
    >
      <EntryFields
        id={`offering-${row?.id ?? "new"}`}
        noun={noun}
        base={base}
        isNew={!row}
        entry={entry}
        errorOf={form.errorOf}
        canUpload={canUpload}
        shortRequired
        homeLabel="Show on the home page (the first four are shown)"
      />
    </ModuleForm>
  );
}
