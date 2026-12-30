"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";

import {
  addCompanyDocument,
  removeCompanyDocument,
  saveCompanyDocument,
  saveCompanyDocumentOrder,
} from "@/actions/company-documents";
import { BulkImageUpload } from "@/components/admin/managed/BulkImageUpload";
import {
  FormButtons,
  FormError,
  HiddenPill,
  Thumb,
  firstError,
} from "@/components/admin/managed/FormParts";
import { ManagedRows } from "@/components/admin/managed/ManagedRows";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Checkbox, Field, Input } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { Icon } from "@/icons/Icon";
import { settled, type FieldErrors } from "@/lib/result";
import type { CompanyDocumentRow } from "@/server/repositories/managed-admin";

/**
 * `/admin/company-documents` — licences, certificates and letters shown on the
 * public documents pages, grouped by the heading each is filed under.
 *
 * The scans are public the moment they are saved. The field says so, because
 * the editor is the only one who can check that personal data is covered.
 */
type PageDraft = { mediaId: string; src: string; alt: string };

export function CompanyDocumentsManager({
  documents,
  canEdit,
  canUpload,
}: {
  documents: readonly CompanyDocumentRow[];
  canEdit: boolean;
  canUpload: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const groups = [...new Set(documents.map((doc) => doc.groupName))];

  return (
    <div className="flex flex-col gap-4">
      {canEdit ? (
        <div>
          <Button type="button" icon="plus" iconPosition="start" onClick={() => setAdding(true)}>
            Add document
          </Button>
        </div>
      ) : null}

      {documents.length === 0 ? (
        <p className="text-sm text-ink-2">No documents yet.</p>
      ) : (
        <ManagedRows
          rows={documents}
          label="Documents, in display order"
          canEdit={canEdit}
          nameOf={(row) => row.title}
          editTitle="Edit document"
          onReorder={(ids) => saveCompanyDocumentOrder({ ids })}
          onDelete={(id) => removeCompanyDocument({ id })}
          summary={(row) => (
            <div className="flex min-w-0 items-center gap-3">
              <Thumb src={row.pages[0]?.src ?? null} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium text-ink">{row.title}</span>
                <span className="truncate text-xs text-ink-3">
                  {row.groupName} · {row.pages.length} {row.pages.length === 1 ? "page" : "pages"}
                  {row.pdfMediaId ? " · PDF" : ""}
                  {row.number ? ` · ${row.number}` : ""}
                </span>
              </span>
              {row.isVisible ? null : <HiddenPill />}
            </div>
          )}
          editor={(row, done) => (
            <DocumentForm row={row} groups={groups} canUpload={canUpload} done={done} />
          )}
        />
      )}

      <Dialog open={adding} onClose={() => setAdding(false)} title="Add document" size="lg">
        {adding ? (
          <DocumentForm
            row={null}
            groups={groups}
            canUpload={canUpload}
            done={() => setAdding(false)}
          />
        ) : null}
      </Dialog>
    </div>
  );
}

function DocumentForm({
  row,
  groups,
  canUpload,
  done,
}: {
  row: CompanyDocumentRow | null;
  groups: readonly string[];
  canUpload: boolean;
  done: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const key = row?.id ?? "new";
  const listId = useId();
  const [groupName, setGroupName] = useState(row?.groupName ?? groups[0] ?? "");
  const [title, setTitle] = useState(row?.title ?? "");
  const [issuer, setIssuer] = useState(row?.issuer ?? "");
  const [number, setNumber] = useState(row?.number ?? "");
  const [year, setYear] = useState(row?.year ?? "");
  const [note, setNote] = useState(row?.note ?? "");
  const [pdfMediaId, setPdfMediaId] = useState<string | null>(row?.pdfMediaId ?? null);
  const [isVisible, setIsVisible] = useState(row?.isVisible ?? true);
  const [pages, setPages] = useState<PageDraft[]>(
    row ? row.pages.map((page) => ({ ...page })) : [],
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors | undefined>(undefined);

  const blank = (value: string) => (value.trim() ? value : null);

  function move(index: number, by: -1 | 1) {
    setPages((current) => {
      const target = index + by;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      const [item] = next.splice(index, 1);
      if (item) next.splice(target, 0, item);
      return next;
    });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const payload = {
      groupName,
      title,
      issuer: blank(issuer),
      number: blank(number),
      year: blank(year),
      note: blank(note),
      pdfMediaId,
      isVisible,
      pages: pages.map((page) => ({ mediaId: page.mediaId, alt: page.alt })),
    };
    const result = await settled(() =>
      row ? saveCompanyDocument({ id: row.id, ...payload }) : addCompanyDocument(payload),
    );
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      setFieldErrors(result.fieldErrors);
      return;
    }
    toast(row ? "Document saved." : "Document added.");
    done();
    router.refresh();
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-6">
      <FormError message={error} />

      <div className="grid gap-6 sm:grid-cols-2">
        <Field
          id={`doc-group-${key}`}
          label="Heading it is filed under"
          required
          help="For example Company licence or ISO certificates. Shown in small print above the title when the two differ."
          error={firstError(fieldErrors, "groupName")}
        >
          {(props) => (
            <>
              <Input
                {...props}
                list={listId}
                value={groupName}
                onChange={(event) => setGroupName(event.target.value)}
                maxLength={80}
              />
              <datalist id={listId}>
                {groups.map((group) => (
                  <option key={group} value={group} />
                ))}
              </datalist>
            </>
          )}
        </Field>

        <Field
          id={`doc-title-${key}`}
          label="Title"
          required
          error={firstError(fieldErrors, "title")}
        >
          {(props) => (
            <Input
              {...props}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={120}
            />
          )}
        </Field>

        <Field id={`doc-issuer-${key}`} label="Issued by" error={firstError(fieldErrors, "issuer")}>
          {(props) => (
            <Input
              {...props}
              value={issuer}
              onChange={(event) => setIssuer(event.target.value)}
              maxLength={80}
            />
          )}
        </Field>

        <Field
          id={`doc-number-${key}`}
          label="Reference number"
          error={firstError(fieldErrors, "number")}
        >
          {(props) => (
            <Input
              {...props}
              value={number}
              onChange={(event) => setNumber(event.target.value)}
              maxLength={40}
            />
          )}
        </Field>

        <Field id={`doc-year-${key}`} label="Year" error={firstError(fieldErrors, "year")}>
          {(props) => (
            <Input
              {...props}
              value={year}
              onChange={(event) => setYear(event.target.value)}
              maxLength={8}
            />
          )}
        </Field>

        <Field id={`doc-note-${key}`} label="Note" error={firstError(fieldErrors, "note")}>
          {(props) => (
            <Input
              {...props}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={160}
            />
          )}
        </Field>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-medium text-ink">
          Page scans
          <span aria-hidden="true" className="ml-0.5 text-danger">
            *
          </span>
          <span className="sr-only"> (required)</span>
        </legend>
        <p className="text-sm text-ink-3">
          Public as soon as this is saved. Redact personal data first: names, passport numbers and
          salaries must not be legible.
        </p>

        {pages.length > 0 ? (
          <ol className="flex flex-col gap-2">
            {pages.map((page, index) => (
              <li
                key={page.mediaId}
                className="flex items-center gap-2 rounded-sm border border-rule p-2"
              >
                <Thumb src={page.src} />
                <div className="min-w-0 flex-1">
                  <label htmlFor={`doc-alt-${key}-${index}`} className="sr-only">
                    Alt text for page {index + 1}
                  </label>
                  <Input
                    id={`doc-alt-${key}-${index}`}
                    value={page.alt}
                    maxLength={200}
                    placeholder={`Describe page ${index + 1}`}
                    onChange={(event) =>
                      setPages((current) =>
                        current.map((item, i) =>
                          i === index ? { ...item, alt: event.target.value } : item,
                        ),
                      )
                    }
                  />
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Move page ${index + 1} up`}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    <Icon name="caretUp" size="sm" decorative />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Move page ${index + 1} down`}
                    disabled={index === pages.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <Icon name="caretDown" size="sm" decorative />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove page ${index + 1}`}
                    className="hover:text-danger"
                    onClick={() => setPages((current) => current.filter((_, i) => i !== index))}
                  >
                    <Icon name="trash" size="sm" decorative />
                  </Button>
                </div>
              </li>
            ))}
          </ol>
        ) : null}

        {firstError(fieldErrors, "pages") ? (
          <p role="alert" className="text-sm text-danger">
            {firstError(fieldErrors, "pages")}
          </p>
        ) : null}

        {canUpload ? (
          <BulkImageUpload
            folder="documents"
            max={Math.max(1, 12 - pages.length)}
            disabled={pages.length >= 12}
            title={pages.length > 0 ? "Add more pages" : "Add page scans"}
            onUploaded={(items) =>
              setPages((current) =>
                [
                  ...current,
                  ...items.map((item) => ({
                    mediaId: item.mediaId,
                    src: item.src,
                    alt: item.label,
                  })),
                ].slice(0, 12),
              )
            }
          />
        ) : (
          <p className="text-sm text-ink-3">Your account cannot upload files.</p>
        )}
      </fieldset>

      <MediaPicker
        id={`doc-pdf-${key}`}
        label="PDF"
        help="Optional. Offered as a download next to the scans."
        value={pdfMediaId}
        onChange={setPdfMediaId}
        canUpload={canUpload}
        uploadKind="pdf"
        folder="documents"
      />

      <Checkbox
        id={`doc-visible-${key}`}
        label="Show this document on the website"
        checked={isVisible}
        onChange={(event) => setIsVisible(event.target.checked)}
      />

      <FormButtons pending={pending} submitLabel={row ? "Save document" : "Add document"} />
    </form>
  );
}
