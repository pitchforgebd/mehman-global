"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { FormButtons, FormError, firstError } from "@/components/admin/managed/FormParts";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field, FileInput, Input } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import type { FieldErrors, Result } from "@/lib/result";
import { readSheetFile, type ReadResult } from "@/lib/sheet-file";

/**
 * "Add document": a title, the document's date, and a CSV or XLSX.
 *
 * The file is read in this browser; what goes to the server is the grid as
 * JSON, validated again there. The date is the document's own (the month a
 * payroll sheet is for), not today's, so it starts as today and can be moved.
 */
const today = (): string => new Date().toLocaleDateString("en-CA");

export function AddDocumentButton() {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [docDate, setDocDate] = useState("");
  const [fileName, setFileName] = useState("");
  const [parsed, setParsed] = useState<Extract<ReadResult, { ok: true }> | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors | undefined>(undefined);

  function openDialog() {
    setTitle("");
    setDocDate(today());
    setFileName("");
    setParsed(null);
    setFileError(null);
    setError(null);
    setFieldErrors(undefined);
    setOpen(true);
  }

  async function choose(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setParsed(null);
    setFileError(null);
    if (!file) return;
    setReading(true);
    const result = await readSheetFile(file);
    setReading(false);
    if (!result.ok) {
      setFileError(result.error);
      event.target.value = "";
      return;
    }
    setParsed(result);
    setFileName(file.name);
    if (!title.trim()) setTitle(file.name.replace(/\.(csv|xlsx)$/i, "").replace(/[_-]+/g, " "));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!parsed) {
      setFileError("Choose a CSV or XLSX file.");
      return;
    }
    setPending(true);
    setError(null);
    setFieldErrors(undefined);
    try {
      const response = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          docDate,
          sourceFormat: parsed.format,
          originalName: fileName,
          sheets: parsed.sheets,
        }),
      });
      const result = (await response.json()) as Result<{ id: string }>;
      if (!result.ok) {
        setError(result.error);
        setFieldErrors(result.fieldErrors);
        return;
      }
      toast("Document added.");
      setOpen(false);
      router.push(`/admin/documents/${result.data.id}`);
    } catch {
      setError("The upload did not reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  const rows = parsed?.sheets.reduce((total, sheet) => total + sheet.rows.length, 0) ?? 0;

  return (
    <>
      <Button type="button" icon="plus" iconPosition="start" onClick={openDialog}>
        Add document
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Add document"
        description="Choose a CSV or XLSX file. It opens as a table that you and other office staff can edit and mark."
      >
        <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-5" noValidate>
          <FormError message={error} />
          <Field id="doc-title" label="Title" required error={firstError(fieldErrors, "title")}>
            {(props) => (
              <Input
                {...props}
                value={title}
                maxLength={160}
                onChange={(e) => setTitle(e.target.value)}
              />
            )}
          </Field>
          <Field
            id="doc-date"
            label="Document date"
            required
            help="The date the document is about, such as the month of a payroll sheet."
            error={firstError(fieldErrors, "docDate")}
          >
            {(props) => (
              <Input
                {...props}
                type="date"
                value={docDate}
                onChange={(e) => setDocDate(e.target.value)}
              />
            )}
          </Field>
          <Field id="doc-file" label="File" required error={fileError ?? undefined}>
            {(props) => (
              <FileInput
                {...props}
                accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                hint={
                  reading
                    ? "Reading the file…"
                    : parsed
                      ? `${parsed.sheets.length} sheet${parsed.sheets.length === 1 ? "" : "s"}, ${rows.toLocaleString("en")} rows. Formulas keep their last calculated value.`
                      : "CSV or XLSX, up to 2 MB. Only the values are kept."
                }
                onChange={(event) => void choose(event)}
              />
            )}
          </Field>
          <FormButtons
            pending={pending || reading}
            submitLabel="Add document"
            onCancel={() => setOpen(false)}
          />
        </form>
      </Dialog>
    </>
  );
}
