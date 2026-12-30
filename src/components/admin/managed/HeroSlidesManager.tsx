"use client";

import { useState } from "react";

import {
  deleteHeroSlideAction,
  reorderHeroSlidesAction,
  saveHeroSlideAction,
} from "@/actions/site-modules";
import { LinkValuePicker } from "@/components/admin/LinkValuePicker";
import {
  ModuleForm,
  PickerError,
  TextRow,
  useModuleForm,
} from "@/components/admin/managed/ModuleForm";
import { ModuleList } from "@/components/admin/managed/ModuleList";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Field";
import type { LinkValue } from "@/sections/link";
import type { HeroSlideRow } from "@/server/repositories/managed-admin";

/** `/admin/hero-slides`: the pictures at the top of the home page. */
export function HeroSlidesManager({
  rows,
  canEdit,
  canUpload,
}: {
  rows: readonly HeroSlideRow[];
  canEdit: boolean;
  canUpload: boolean;
}) {
  return (
    <ModuleList
      rows={rows}
      noun="slide"
      empty="No slides yet. The home page shows the slides typed into its own hero section until you add one here."
      canEdit={canEdit}
      nameOf={(row) => row.title}
      detailOf={(row) => row.text}
      imageOf={(row) => row.imageSrc}
      icon="media"
      onReorder={(ids) => reorderHeroSlidesAction({ ids })}
      onDelete={(id) => deleteHeroSlideAction({ id })}
      form={(row, done) => <SlideForm row={row} canUpload={canUpload} done={done} />}
    />
  );
}

const NEW_BUTTON: LinkValue = {
  kind: "popup",
  popup: "cv",
  label: "Submit your CV",
  style: "primary",
};

function SlideForm({
  row,
  canUpload,
  done,
}: {
  row: HeroSlideRow | null;
  canUpload: boolean;
  done: () => void;
}) {
  const form = useModuleForm(done);
  const key = row?.id ?? "new";
  const [imageMediaId, setImage] = useState<string | null>(row?.imageMediaId ?? null);
  const [imageAlt, setImageAlt] = useState(row?.imageAlt ?? "");
  const [title, setTitle] = useState(row?.title ?? "");
  const [text, setText] = useState(row?.text ?? "");
  const [buttons, setButtons] = useState<readonly LinkValue[]>(row?.buttons ?? []);
  const [isVisible, setIsVisible] = useState(row?.isVisible ?? true);

  return (
    <ModuleForm
      form={form}
      submitLabel={row ? "Save slide" : "Add slide"}
      onSubmit={() =>
        void form.save(
          () =>
            saveHeroSlideAction({
              id: row?.id ?? null,
              imageMediaId: imageMediaId ?? "",
              imageAlt,
              title,
              text,
              buttons,
              isVisible,
            }),
          row ? "Slide saved." : "Slide added.",
        )
      }
    >
      <MediaPicker
        id={`slide-image-${key}`}
        label="Picture (required)"
        help="Wide, at least 1920 pixels. Keep the subject on the right: the words sit on the left."
        value={imageMediaId}
        onChange={setImage}
        canUpload={canUpload}
        folder="hero"
      />
      <PickerError message={form.errorOf("imageMediaId")} />
      <TextRow
        id={`slide-alt-${key}`}
        label="Picture description"
        required
        max={200}
        value={imageAlt}
        onChange={setImageAlt}
        help="Read aloud by screen readers."
        error={form.errorOf("imageAlt")}
      />
      <TextRow
        id={`slide-title-${key}`}
        label="Title"
        required
        max={90}
        value={title}
        onChange={setTitle}
        error={form.errorOf("title")}
      />
      <TextRow
        id={`slide-text-${key}`}
        label="Text"
        required
        max={260}
        rows={3}
        value={text}
        onChange={setText}
        error={form.errorOf("text")}
      />
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-sm font-medium text-ink">Buttons (up to two)</legend>
        {buttons.map((button, index) => (
          <div key={index} className="flex flex-col gap-2">
            <LinkValuePicker
              id={`slide-button-${key}-${index}`}
              value={button}
              onChange={(next) =>
                setButtons(buttons.map((entry, at) => (at === index ? next : entry)))
              }
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-fit"
              onClick={() => setButtons(buttons.filter((_, at) => at !== index))}
            >
              Remove button {index + 1}
            </Button>
          </div>
        ))}
        <PickerError message={form.errorOf("buttons")} />
        {buttons.length < 2 ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="w-fit"
            onClick={() =>
              setButtons([
                ...buttons,
                { ...NEW_BUTTON, style: buttons.length === 0 ? "primary" : "secondary" },
              ])
            }
          >
            Add a button
          </Button>
        ) : null}
      </fieldset>
      <Checkbox
        id={`slide-visible-${key}`}
        label="Show this slide on the website"
        checked={isVisible}
        onChange={(event) => setIsVisible(event.target.checked)}
      />
    </ModuleForm>
  );
}
