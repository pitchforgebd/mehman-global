"use client";

import { useState } from "react";

import {
  deleteWelcomePopupAction,
  reorderWelcomePopupsAction,
  saveWelcomePopupAction,
} from "@/actions/site-modules";
import {
  ModuleForm,
  PickerError,
  TextRow,
  useModuleForm,
} from "@/components/admin/managed/ModuleForm";
import { ModuleList } from "@/components/admin/managed/ModuleList";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Checkbox, Field, Input } from "@/components/ui/Field";
import type { WelcomePopupRow } from "@/server/repositories/managed-admin";

/** `/admin/welcome-popup`: the picture a visitor sees on arriving at the home page. */
export function WelcomePopupManager({
  rows,
  canEdit,
  canUpload,
}: {
  rows: readonly WelcomePopupRow[];
  canEdit: boolean;
  canUpload: boolean;
}) {
  return (
    <ModuleList
      rows={rows}
      noun="popup"
      empty="No popup yet, so visitors see none."
      canEdit={canEdit}
      nameOf={(row) => row.name}
      detailOf={(row) => row.link ?? "No link"}
      imageOf={(row) => row.desktopSrc}
      icon="info"
      badgeOf={(row) => (row.startsAt || row.endsAt ? "Has dates" : null)}
      onReorder={(ids) => reorderWelcomePopupsAction({ ids })}
      onDelete={(id) => deleteWelcomePopupAction({ id })}
      form={(row, done) => <PopupForm row={row} canUpload={canUpload} done={done} />}
    />
  );
}

/** What `datetime-local` holds: this computer's time, with no zone. */
function toLocal(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function toIso(local: string): string | null {
  return local ? new Date(local).toISOString() : null;
}

function PopupForm({
  row,
  canUpload,
  done,
}: {
  row: WelcomePopupRow | null;
  canUpload: boolean;
  done: () => void;
}) {
  const form = useModuleForm(done);
  const key = row?.id ?? "new";
  const [name, setName] = useState(row?.name ?? "");
  const [desktop, setDesktop] = useState<string | null>(row?.desktopMediaId ?? null);
  const [mobile, setMobile] = useState<string | null>(row?.mobileMediaId ?? null);
  const [imageAlt, setImageAlt] = useState(row?.imageAlt ?? "");
  const [link, setLink] = useState(row?.link ?? "");
  const [startsAt, setStartsAt] = useState(toLocal(row?.startsAt ?? null));
  const [endsAt, setEndsAt] = useState(toLocal(row?.endsAt ?? null));
  const [isVisible, setIsVisible] = useState(row?.isVisible ?? true);

  return (
    <ModuleForm
      form={form}
      submitLabel={row ? "Save popup" : "Add popup"}
      onSubmit={() =>
        void form.save(
          () =>
            saveWelcomePopupAction({
              id: row?.id ?? null,
              name,
              desktopMediaId: desktop ?? "",
              mobileMediaId: mobile,
              imageAlt,
              link,
              startsAt: toIso(startsAt),
              endsAt: toIso(endsAt),
              isVisible,
            }),
          row ? "Popup saved." : "Popup added.",
        )
      }
    >
      <TextRow
        id={`popup-name-${key}`}
        label="Name"
        required
        max={120}
        value={name}
        onChange={setName}
        help="Only for this list. Visitors never see it."
        error={form.errorOf("name")}
      />
      <MediaPicker
        id={`popup-desktop-${key}`}
        label="Picture for computers (required)"
        help="1600 x 960 pixels."
        value={desktop}
        onChange={setDesktop}
        canUpload={canUpload}
        folder="popup"
      />
      <PickerError message={form.errorOf("desktopMediaId")} />
      <MediaPicker
        id={`popup-mobile-${key}`}
        label="Picture for phones"
        help="960 x 1200 pixels. Without one, phones show the computer picture."
        value={mobile}
        onChange={setMobile}
        canUpload={canUpload}
        folder="popup"
      />
      <TextRow
        id={`popup-alt-${key}`}
        label="What the picture says"
        required
        max={300}
        rows={2}
        value={imageAlt}
        onChange={setImageAlt}
        help="Write out the words in the picture. Screen readers read this."
        error={form.errorOf("imageAlt")}
      />
      <TextRow
        id={`popup-link-${key}`}
        label="Link"
        max={255}
        value={link}
        onChange={setLink}
        placeholder="/candidate-cv-form"
        help="Where a click on the picture goes. Optional."
        error={form.errorOf("link")}
      />
      <div className="grid gap-6 sm:grid-cols-2">
        <Field
          id={`popup-start-${key}`}
          label="Show from"
          help="Optional. Starts within five minutes of this time."
          error={form.errorOf("startsAt")}
        >
          {(props) => (
            <Input
              {...props}
              type="datetime-local"
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
            />
          )}
        </Field>
        <Field
          id={`popup-end-${key}`}
          label="Show until"
          help="Optional."
          error={form.errorOf("endsAt")}
        >
          {(props) => (
            <Input
              {...props}
              type="datetime-local"
              value={endsAt}
              onChange={(event) => setEndsAt(event.target.value)}
            />
          )}
        </Field>
      </div>
      <Checkbox
        id={`popup-visible-${key}`}
        label="This popup is on"
        checked={isVisible}
        onChange={(event) => setIsVisible(event.target.checked)}
      />
    </ModuleForm>
  );
}
