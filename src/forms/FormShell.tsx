"use client";

import { useSyncExternalStore } from "react";

import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/icons/Icon";
import { TextLink } from "@/components/ui/Link";
import { cx } from "@/lib/cx";
import { FILE_KINDS, type FileKind } from "@/forms/schemas";
import type { FieldError, UseFormRegisterReturn } from "react-hook-form";

/**
 * The parts every form on this site shares — docs/10 sections 2 and 3.
 *
 * Submission is a stub in Phase 3 and says so on screen. The real pipeline
 * (honeypot checked, time-trap, captcha, rate limit, storage, email) is
 * Phase 8. A form that looks like it sent and did not is worse than one that
 * admits it, especially on a site where the thing being sent is someone's
 * job application.
 */
/**
 * The forms are paper cards, even on the dark band. `TextLink` and `Button`
 * restyle themselves for any inverse ancestor, which on a white card means
 * bright green text at 3.12:1 and a white-on-white secondary button, so those
 * two are pinned back to the paper colours here.
 */
const LINK_ON_PAPER =
  "[[data-theme='inverse']_&]:text-brand-deep [[data-theme='inverse']_&]:decoration-brand-deep/40";
const SECONDARY_ON_PAPER =
  "[[data-theme='inverse']_&]:border-ink/25 [[data-theme='inverse']_&]:text-ink [[data-theme='inverse']_&]:hover:border-brand [[data-theme='inverse']_&]:hover:text-brand-deep";

const noSubscription = () => () => {};

/**
 * False in the server HTML and until React has attached its handlers.
 *
 * The forms are server-rendered, so there is a window where a click on the
 * submit button is a native form submission: a GET that writes the visitor's
 * name, email and phone into the address bar and the server log. Every submit
 * button stays disabled until this is true.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
}

export function Honeypot({ register }: { register: UseFormRegisterReturn }) {
  return (
    // Hidden from everyone: off-screen, not focusable, and announced to
    // nobody. A bot filling every input is what this catches.
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label htmlFor="website">Leave this field empty</label>
      <input id="website" type="text" tabIndex={-1} autoComplete="off" {...register} />
    </div>
  );
}

export function TextField({
  id,
  label,
  help,
  error,
  required,
  type = "text",
  placeholder,
  autoComplete,
  register,
}: {
  id: string;
  label: string;
  help?: string;
  error?: FieldError | undefined;
  required?: boolean;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  register: UseFormRegisterReturn;
}) {
  return (
    <Field
      id={id}
      label={label}
      {...(help ? { help } : {})}
      {...(error?.message ? { error: error.message } : {})}
      {...(required ? { required } : {})}
    >
      {(props) => (
        <Input
          {...props}
          type={type}
          {...(placeholder ? { placeholder } : {})}
          {...(autoComplete ? { autoComplete } : {})}
          {...register}
        />
      )}
    </Field>
  );
}

export function TextareaField({
  id,
  label,
  help,
  error,
  required,
  rows,
  placeholder,
  register,
}: {
  id: string;
  label: string;
  help?: string;
  error?: FieldError | undefined;
  required?: boolean;
  rows?: number;
  placeholder?: string;
  register: UseFormRegisterReturn;
}) {
  return (
    <Field
      id={id}
      label={label}
      {...(help ? { help } : {})}
      {...(error?.message ? { error: error.message } : {})}
      {...(required ? { required } : {})}
    >
      {(props) => (
        <Textarea
          {...props}
          {...(rows ? { rows } : {})}
          {...(placeholder ? { placeholder } : {})}
          {...register}
        />
      )}
    </Field>
  );
}

export function SelectField({
  id,
  label,
  help,
  error,
  required,
  options,
  placeholder = "Select one",
  register,
}: {
  id: string;
  label: string;
  help?: string;
  error?: FieldError | undefined;
  required?: boolean;
  options: readonly string[];
  placeholder?: string;
  register: UseFormRegisterReturn;
}) {
  return (
    <Field
      id={id}
      label={label}
      {...(help ? { help } : {})}
      {...(error?.message ? { error: error.message } : {})}
      {...(required ? { required } : {})}
    >
      {(props) => (
        <Select {...props} defaultValue="" {...register}>
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}

/**
 * A file picker that reports `File[]`.
 *
 * Used through react-hook-form's `Controller`: a registered file input yields a
 * `FileList`, which does not exist during the server render.
 */
export function FileField({
  id,
  label,
  kind,
  help,
  error,
  required,
  onChange,
  inputRef,
}: {
  id: string;
  label: string;
  kind: FileKind;
  help?: string;
  error?: string | undefined;
  required?: boolean;
  onChange: (files: File[]) => void;
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  const accept = FILE_KINDS[kind].extensions.map((extension) => `.${extension}`).join(",");

  return (
    <Field
      id={id}
      label={label}
      help={`${FILE_KINDS[kind].label}, up to 5 MB.${help ? ` ${help}` : ""}`}
      {...(error ? { error } : {})}
      {...(required ? { required } : {})}
    >
      {(props) => (
        <input
          {...props}
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={(event) => onChange(Array.from(event.target.files ?? []))}
          className="w-full rounded-sm border border-ink/20 bg-paper p-2 text-sm text-ink file:mr-3 file:cursor-pointer file:rounded-xs file:border-0 file:bg-paper-2 file:px-3 file:py-2 file:text-sm file:font-medium file:text-ink aria-invalid:border-danger"
        />
      )}
    </Field>
  );
}

/** The message for an attachment field, whether on the list or on a file in it. */
export function fileError(error: unknown): string | undefined {
  const value = error as { message?: string; [index: number]: { message?: string } } | undefined;
  return value?.message ?? value?.[0]?.message;
}

export function ConsentField({
  error,
  register,
  id = "consent",
}: {
  error?: FieldError | undefined;
  register: UseFormRegisterReturn;
  id?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Checkbox
        id={id}
        label={
          <>
            I agree to Mehman Global Services storing these details to answer my enquiry, as set out
            in the{" "}
            <TextLink href="/privacy-policy" className={LINK_ON_PAPER}>
              privacy policy
            </TextLink>
            .
          </>
        }
        {...register}
      />
      {error?.message ? (
        <p className="text-sm text-danger" role="alert">
          {error.message}
        </p>
      ) : null}
    </div>
  );
}

/** The banner every form carries until Phase 8 wires the pipeline. */
export function StubNotice({ className }: { className?: string }) {
  return (
    <p
      className={cx(
        "flex items-start gap-2 rounded-sm border border-warning/40 bg-warning/5 px-3 py-2 text-sm text-ink-2",
        className,
      )}
    >
      <Icon name="info" size="sm" decorative className="mt-0.5 shrink-0 text-warning" />
      <span>
        This form is not connected yet. Validation works; sending starts in the next phase. Use the
        phone number or email on this page in the meantime.
      </span>
    </p>
  );
}

/** What a form shows once it has "sent" — honest about what happened. */
export function SubmittedNotice({
  onReset,
  reference,
}: {
  onReset: () => void;
  reference?: string;
}) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-lg border border-rule bg-paper-2 p-6 text-ink">
      <Icon name="checkCircle" size="lg" decorative className="text-brand" />
      <div className="flex flex-col gap-2">
        <p className="font-medium text-ink">Everything you entered was valid</p>
        {reference ? (
          <p className="text-sm text-ink-2">
            A real submission would be filed as{" "}
            <span className="tabular text-code text-ink">{reference}</span> and a PDF sent to your
            email.
          </p>
        ) : null}
        <p className="measure text-sm text-ink-2">
          Nothing has been sent: the submission pipeline is built in Phase 8. Please call or email
          us with the details in the meantime.
        </p>
      </div>
      <Button variant="secondary" onClick={onReset} className={SECONDARY_ON_PAPER}>
        Start again
      </Button>
    </div>
  );
}

/** A field name to a stable DOM id, so labels and errors line up. */
export function fieldId(form: string, name: string): string {
  return `${form}-${name}`;
}
