"use client";

import { useState } from "react";

import {
  deleteTeamMemberAction,
  reorderTeamMembersAction,
  saveTeamHeadingAction,
  saveTeamMemberAction,
} from "@/actions/team";
import { FormButtons, FormError } from "@/components/admin/managed/FormParts";
import {
  ModuleForm,
  PickerError,
  TextRow,
  useModuleForm,
} from "@/components/admin/managed/ModuleForm";
import { ModuleList } from "@/components/admin/managed/ModuleList";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Checkbox } from "@/components/ui/Field";
import type { TeamHeading } from "@/content/team";
import type { TeamMemberRow } from "@/server/repositories/managed-admin";

/** `/admin/team`: the section's heading, then the people in it (D-173). */
export function TeamManager({
  rows,
  heading,
  canEdit,
  canUpload,
}: {
  rows: readonly TeamMemberRow[];
  heading: TeamHeading;
  canEdit: boolean;
  canUpload: boolean;
}) {
  return (
    <div className="flex flex-col gap-10">
      <HeadingForm heading={heading} canEdit={canEdit} />
      <section aria-labelledby="team-members-title" className="flex flex-col gap-4">
        <h2 id="team-members-title" className="text-lg font-medium text-ink">
          People
        </h2>
        <ModuleList
          rows={rows}
          noun="person"
          empty="No one added yet. The Team section stays off the website until you add the first person."
          canEdit={canEdit}
          nameOf={(row) => row.name}
          detailOf={(row) => row.designation}
          imageOf={(row) => row.photoSrc}
          badgeOf={(row) => (row.showOnHome ? "On the home page" : null)}
          icon="users"
          onReorder={(ids) => reorderTeamMembersAction({ ids })}
          onDelete={(id) => deleteTeamMemberAction({ id })}
          form={(row, done) => <MemberForm row={row} canUpload={canUpload} done={done} />}
        />
      </section>
    </div>
  );
}

/** One heading for the Home section and the `/team` page, so one edit renames both. */
function HeadingForm({ heading, canEdit }: { heading: TeamHeading; canEdit: boolean }) {
  const form = useModuleForm(() => {});
  const [eyebrow, setEyebrow] = useState(heading.eyebrow);
  const [title, setTitle] = useState(heading.title);
  const [intro, setIntro] = useState(heading.intro);

  return (
    <section
      aria-labelledby="team-heading-title"
      className="flex flex-col gap-5 rounded-md border border-rule bg-paper p-5 md:p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id="team-heading-title" className="text-lg font-medium text-ink">
          Section heading
        </h2>
        <p className="text-sm text-ink-2">
          Shown above the team cards on the home page and at the top of the Team page.
        </p>
      </div>
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          void form.save(
            () => saveTeamHeadingAction({ eyebrow, title, intro }),
            "Section heading saved.",
          );
        }}
      >
        <fieldset disabled={!canEdit} className="flex flex-col gap-5">
          <TextRow
            id="team-eyebrow"
            label="Small label"
            max={40}
            value={eyebrow}
            onChange={setEyebrow}
            help="The short line above the title. Leave it blank to show none."
            error={form.errorOf("eyebrow")}
          />
          <TextRow
            id="team-title"
            label="Title"
            required
            max={80}
            value={title}
            onChange={setTitle}
            error={form.errorOf("title")}
          />
          <TextRow
            id="team-intro"
            label="Text under the title"
            max={220}
            rows={2}
            value={intro}
            onChange={setIntro}
            error={form.errorOf("intro")}
          />
        </fieldset>
        {canEdit ? (
          <div className="flex flex-col gap-3">
            <FormError message={form.error} />
            <FormButtons pending={form.pending} submitLabel="Save heading" />
          </div>
        ) : null}
      </form>
    </section>
  );
}

function MemberForm({
  row,
  canUpload,
  done,
}: {
  row: TeamMemberRow | null;
  canUpload: boolean;
  done: () => void;
}) {
  const form = useModuleForm(done);
  const key = row?.id ?? "new";
  const [photoMediaId, setPhoto] = useState<string | null>(row?.photoMediaId ?? null);
  const [name, setName] = useState(row?.name ?? "");
  const [designation, setDesignation] = useState(row?.designation ?? "");
  const [photoAlt, setPhotoAlt] = useState(row?.photoAlt ?? "");
  const [showOnHome, setShowOnHome] = useState(row?.showOnHome ?? true);
  const [isVisible, setIsVisible] = useState(row?.isVisible ?? true);

  return (
    <ModuleForm
      form={form}
      submitLabel={row ? "Save person" : "Add person"}
      onSubmit={() =>
        void form.save(
          () =>
            saveTeamMemberAction({
              id: row?.id ?? null,
              name,
              designation,
              photoMediaId,
              photoAlt: photoAlt || null,
              showOnHome,
              isVisible,
            }),
          row ? "Saved." : "Added to the team.",
        )
      }
    >
      <MediaPicker
        id={`team-photo-${key}`}
        label="Photo"
        help="Upright, at least 800 pixels tall, face in the upper half. The card shows it 4 wide by 5 tall."
        value={photoMediaId}
        onChange={setPhoto}
        canUpload={canUpload}
        folder="team"
      />
      <PickerError message={form.errorOf("photoMediaId")} />
      <TextRow
        id={`team-name-${key}`}
        label="Name"
        required
        max={80}
        value={name}
        onChange={setName}
        error={form.errorOf("name")}
      />
      <TextRow
        id={`team-designation-${key}`}
        label="Designation"
        required
        max={80}
        value={designation}
        onChange={setDesignation}
        placeholder="Recruitment Coordinator"
        error={form.errorOf("designation")}
      />
      <TextRow
        id={`team-alt-${key}`}
        label="Photo description"
        max={200}
        value={photoAlt}
        onChange={setPhotoAlt}
        help="Read aloud by screen readers. Leave blank to use the name."
        error={form.errorOf("photoAlt")}
      />
      <Checkbox
        id={`team-home-${key}`}
        label="Show on the home page"
        checked={showOnHome}
        onChange={(event) => setShowOnHome(event.target.checked)}
      />
      <Checkbox
        id={`team-visible-${key}`}
        label="Show on the website"
        checked={isVisible}
        onChange={(event) => setIsVisible(event.target.checked)}
      />
    </ModuleForm>
  );
}
