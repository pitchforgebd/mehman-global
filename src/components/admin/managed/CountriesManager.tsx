"use client";

import { useState } from "react";

import {
  deleteCountryAction,
  reorderCountriesAction,
  saveCountryAction,
} from "@/actions/site-modules";
import { ModuleForm, TextRow, useModuleForm } from "@/components/admin/managed/ModuleForm";
import { ModuleList } from "@/components/admin/managed/ModuleList";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Checkbox, Field, Select } from "@/components/ui/Field";
import type { CountryRow } from "@/server/repositories/managed-admin";

/** `/admin/countries`: the flags under "Where we deploy". */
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
      detailOf={(row) => [row.cities, row.work].filter(Boolean).join(" · ") || "No details"}
      imageOf={(row) => row.flagSrc}
      icon="globe"
      badgeOf={(row) => (row.group === "ACTIVE" ? "Active" : "Under “View all”")}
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
  const key = row?.id ?? "new";
  const [name, setName] = useState(row?.name ?? "");
  const [isoCode, setIsoCode] = useState(row?.isoCode ?? "");
  const [flagMediaId, setFlag] = useState<string | null>(row?.flagMediaId ?? null);
  const [group, setGroup] = useState<CountryRow["group"]>(row?.group ?? "ACTIVE");
  const [cities, setCities] = useState(row?.cities ?? "");
  const [work, setWork] = useState(row?.work ?? "");
  const [isVisible, setIsVisible] = useState(row?.isVisible ?? true);

  return (
    <ModuleForm
      form={form}
      submitLabel={row ? "Save country" : "Add country"}
      onSubmit={() =>
        void form.save(
          () =>
            saveCountryAction({
              id: row?.id ?? null,
              name,
              isoCode,
              flagMediaId,
              group,
              cities,
              work,
              isVisible,
            }),
          row ? "Country saved." : "Country added.",
        )
      }
    >
      <TextRow
        id={`country-name-${key}`}
        label="Country"
        required
        max={60}
        value={name}
        onChange={setName}
        error={form.errorOf("name")}
      />
      <TextRow
        id={`country-iso-${key}`}
        label="Two-letter code"
        max={2}
        value={isoCode}
        onChange={setIsoCode}
        placeholder="SA"
        help="Optional. Picks the flag, for example SA for Saudi Arabia. Common countries are recognised by name."
        error={form.errorOf("isoCode")}
      />
      <MediaPicker
        id={`country-flag-${key}`}
        label="Flag picture"
        help="Only needed when the website has no flag of its own for this country."
        value={flagMediaId}
        onChange={setFlag}
        canUpload={canUpload}
        allowSvg={canUploadSvg}
        folder="flags"
      />
      <Field id={`country-group-${key}`} label="Where it appears" error={form.errorOf("group")}>
        {(props) => (
          <Select
            {...props}
            value={group}
            onChange={(event) => setGroup(event.target.value as CountryRow["group"])}
          >
            <option value="ACTIVE">Active: always shown</option>
            <option value="MORE">More: shown after “View all countries”</option>
          </Select>
        )}
      </Field>
      <TextRow
        id={`country-cities-${key}`}
        label="Cities"
        max={200}
        value={cities}
        onChange={setCities}
        placeholder="Riyadh, Dammam, Jeddah"
        help="Optional. Shown in the popup when a visitor chooses this country."
        error={form.errorOf("cities")}
      />
      <TextRow
        id={`country-work-${key}`}
        label="Type of work"
        max={200}
        value={work}
        onChange={setWork}
        help="Optional. Shown in the popup."
        error={form.errorOf("work")}
      />
      <Checkbox
        id={`country-visible-${key}`}
        label="Show this country on the website"
        checked={isVisible}
        onChange={(event) => setIsVisible(event.target.checked)}
      />
    </ModuleForm>
  );
}
