"use client";

import { useState } from "react";

import {
  deleteCountryAction,
  reorderCountriesAction,
  saveCountryAction,
} from "@/actions/site-modules";
import { EntryFields, useEntry } from "@/components/admin/managed/EntryFields";
import { ModuleForm, TextRow, useModuleForm } from "@/components/admin/managed/ModuleForm";
import { ModuleList } from "@/components/admin/managed/ModuleList";
import { MediaPicker } from "@/components/admin/MediaPicker";
import type { CountryRow } from "@/server/repositories/managed-admin";

/** `/admin/countries`: the flags under "Where we deploy" and the page behind each. */
export function CountriesManager({
  rows,
  canEdit,
  canUpload,
  canUploadSvg,
}: {
  rows: readonly CountryRow[];
  canEdit: boolean;
  canUpload: boolean;
  canUploadSvg: boolean;
}) {
  return (
    <ModuleList
      rows={rows}
      noun="country"
      empty="No countries yet. The website shows the ones typed into its own section until then."
      canEdit={canEdit}
      nameOf={(row) => row.name}
      detailOf={(row) => `/countries/${row.slug}`}
      imageOf={(row) => row.flagSrc}
      icon="globe"
      badgeOf={(row) => (row.group === "ACTIVE" ? "First on the home page" : null)}
      onReorder={(ids) => reorderCountriesAction({ ids })}
      onDelete={(id) => deleteCountryAction({ id })}
      form={(row, done) => (
        <CountryForm row={row} canUpload={canUpload} canUploadSvg={canUploadSvg} done={done} />
      )}
    />
  );
}

function CountryForm({
  row,
  canUpload,
  canUploadSvg,
  done,
}: {
  row: CountryRow | null;
  canUpload: boolean;
  canUploadSvg: boolean;
  done: () => void;
}) {
  const form = useModuleForm(done);
  const entry = useEntry(row && { ...row, title: row.name, showOnHome: row.group === "ACTIVE" });
  const key = `country-${row?.id ?? "new"}`;
  const [isoCode, setIsoCode] = useState(row?.isoCode ?? "");
  const [flagMediaId, setFlag] = useState<string | null>(row?.flagMediaId ?? null);
  const [cities, setCities] = useState(row?.cities ?? "");
  const [work, setWork] = useState(row?.work ?? "");

  return (
    <ModuleForm
      form={form}
      submitLabel={row ? "Save country" : "Add country"}
      onSubmit={() => {
        const {
          title,
          showOnHome,
          category: _category,
          subtitle: _subtitle,
          ...values
        } = entry.values;
        void form.save(
          () =>
            saveCountryAction({
              id: row?.id ?? null,
              name: title,
              group: showOnHome ? "ACTIVE" : "MORE",
              isoCode,
              flagMediaId,
              cities,
              work,
              ...values,
            }),
          row ? "Country saved." : "Country added.",
        );
      }}
    >
      <EntryFields
        id={key}
        noun="country"
        base="/countries/"
        isNew={!row}
        entry={entry}
        errorOf={form.errorOf}
        canUpload={canUpload}
        titleLabel="Country"
        titleField="name"
        titleMax={60}
        image={{ help: "Optional. A picture for the country's own page." }}
        homeLabel="Show on the home page first (every country is shown there)"
        extra={
          <div className="grid gap-6 md:grid-cols-2">
            <TextRow
              id={`${key}-cities`}
              label="Cities"
              max={200}
              value={cities}
              onChange={setCities}
              placeholder="Riyadh, Dammam, Jeddah"
              error={form.errorOf("cities")}
            />
            <TextRow
              id={`${key}-work`}
              label="Type of work"
              max={200}
              value={work}
              onChange={setWork}
              error={form.errorOf("work")}
            />
          </div>
        }
        moreExtra={
          <>
            <TextRow
              id={`${key}-iso`}
              label="Two-letter code"
              max={2}
              value={isoCode}
              onChange={setIsoCode}
              placeholder="SA"
              help="Picks the flag, for example SA for Saudi Arabia. Common countries are recognised by name."
              error={form.errorOf("isoCode")}
            />
            <MediaPicker
              id={`${key}-flag`}
              label="Flag picture"
              help="Only needed when the website has no flag of its own for this country."
              value={flagMediaId}
              onChange={setFlag}
              canUpload={canUpload}
              allowSvg={canUploadSvg}
              folder="flags"
            />
          </>
        }
      />
    </ModuleForm>
  );
}
