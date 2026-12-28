"use client";

import { useState } from "react";

import { FILE_KINDS, fileProblem } from "@/forms/schemas";
import { Icon } from "@/icons/Icon";

/**
 * Files for the job demand's fourth step. The form holds them outside its
 * draft in `sessionStorage`, so going back and forth keeps them and a shared
 * browser does not.
 */
export function DocumentPicker({
  id,
  label,
  help,
  max,
  files,
  onChange,
}: {
  id: string;
  label: string;
  help: string;
  max: number;
  files: readonly File[];
  onChange: (files: File[]) => void;
}) {
  const [error, setError] = useState<string | null>(null);

  function choose(chosen: File[]) {
    const problem =
      chosen.length > max
        ? `Attach up to ${max === 1 ? "one file" : `${max} files`}`
        : (chosen.map((file) => fileProblem(file, "jobOrder")).find(Boolean) ?? null);
    setError(problem);
    onChange(problem ? [] : chosen);
  }

  return (
    <div className="flex flex-col gap-3">
      <label
        htmlFor={id}
        className="flex cursor-pointer flex-col items-start gap-1 rounded-lg border border-dashed border-field bg-paper-2 p-5 transition-colors duration-(--dur-fast) focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand hover:border-brand"
      >
        <Icon name="upload" size="lg" decorative className="text-brand-deep" />
        <span className="font-semibold text-ink">{label}</span>
        <input
          id={id}
          type="file"
          multiple={max > 1}
          accept={FILE_KINDS.jobOrder.extensions.map((extension) => `.${extension}`).join(",")}
          className="sr-only"
          aria-describedby={error ? `${id}-help ${id}-error` : `${id}-help`}
          onChange={(event) => choose(Array.from(event.target.files ?? []))}
        />
      </label>
      <p id={`${id}-help`} className="text-sm text-ink-3">
        {help} {FILE_KINDS.jobOrder.label}, up to 5 MB each.
      </p>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      {files.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {files.map((file) => (
            <li key={file.name} className="flex items-center gap-2 text-sm text-ink-2">
              <Icon name="demandLetter" size="sm" decorative className="text-ink-3" />
              {file.name}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
