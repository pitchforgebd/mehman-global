"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { issueFormTokenAction } from "@/actions/form-token";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/icons/Icon";
import { TextLink } from "@/components/ui/Link";
import { FILE_KINDS, type FileKind } from "@/forms/schemas";
import type { FieldError, UseFormRegisterReturn } from "react-hook-form";

/**
 * The parts every form on this site shares — docs/10 sections 2 and 3.
 *
 * The real submission pipeline (honeypot checked, time-trap, captcha, rate
 * limit, storage, email) is Phase 8a, in `src/actions/public-forms.ts`. Every
 * form calls `useFormToken()` once on mount for its time-trap/captcha token,
 * shows the question through `CaptchaField`, and merges the token into its
 * payload at submit time — see the comment on `useFormToken` for why that is
 * not a registered field.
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
          {/* One that may be left out can also be put back to nothing. */}
          <option value="" disabled={required === true}>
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
          className="w-full rounded-sm border-[1.5px] border-dashed border-field bg-paper p-2 text-sm text-ink file:mr-3 file:cursor-pointer file:rounded-xs file:border-0 file:bg-paper-2 file:px-3 file:py-2 file:text-sm file:font-medium file:text-ink aria-invalid:border-danger"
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

/**
 * The time-trap/captcha token every form needs — docs/10 section 3 b and c.
 *
 * Fetched once on mount through `issueFormTokenAction` (a public Server
 * Action — reading the clock inside the page's own render has broken static
 * prerendering twice already in this project, per that action's own
 * comment). Kept in plain `useState`, **not** written into the form via
 * `register`/`setValue`: the token is opaque to the visitor, there is
 * nothing for them to correct if it is missing, and syncing an async value
 * into a field that react-hook-form also validates is exactly the kind of
 * race a late-arriving fetch creates. The schema's `formToken` field is
 * instead given a non-empty placeholder as its default value — enough for
 * `useForm`'s own validation to pass — and every submit handler overwrites
 * it with the real token from here right before calling the Server Action.
 */
export function useFormToken(): {
  readonly token: string | null;
  readonly question: string | null;
  /** The token could not be fetched even after one reload; the form cannot be sent. */
  readonly failed: boolean;
} {
  const [state, setState] = useState<{ token: string; question: string } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    // A tab left open across a deploy still runs the previous build's script,
    // whose Server Action id the new server does not know, so the call is
    // refused (D-160). Reload once to pick up the current build; a second
    // failure in the same tab is reported instead of looping.
    const recover = () => {
      if (!active) return;
      if (window.sessionStorage.getItem(TOKEN_RELOAD_KEY) === null) {
        window.sessionStorage.setItem(TOKEN_RELOAD_KEY, "1");
        window.location.reload();
        return;
      }
      setFailed(true);
    };
    void issueFormTokenAction().then((result) => {
      if (!active) return;
      if (result.ok) {
        window.sessionStorage.removeItem(TOKEN_RELOAD_KEY);
        setState(result.data);
      } else recover();
    }, recover);
    return () => {
      active = false;
    };
  }, []);

  return { token: state?.token ?? null, question: state?.question ?? null, failed };
}

const TOKEN_RELOAD_KEY = "form-token-reload";

/** The placeholder every form's `formToken` default value starts as — see `useFormToken`. */
export const PENDING_FORM_TOKEN = "pending";

/** The question from `useFormToken`, and a text field for the typed answer. */
export function CaptchaField({
  id,
  question,
  failed = false,
  error,
  register,
}: {
  id: string;
  question: string | null;
  failed?: boolean;
  error?: FieldError | undefined;
  register: UseFormRegisterReturn;
}) {
  const message = failed
    ? "This page was updated while it was open. Reload it to send the form."
    : error?.message;
  return (
    <Field
      id={id}
      label={question ? `Quick check: what is ${question}?` : "Loading a quick check…"}
      help="This keeps automated spam out — it is not shared or stored."
      {...(message ? { error: message } : {})}
      required
    >
      {(props) => (
        <Input {...props} type="text" inputMode="numeric" autoComplete="off" {...register} />
      )}
    </Field>
  );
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

/**
 * Why the form was not sent. It sits at the top and the button at the bottom,
 * so on a phone it has to be brought into view or nothing seems to happen.
 */
export function FormAlert({ message }: { message: string | undefined }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message) ref.current?.scrollIntoView({ block: "center" });
  }, [message]);
  if (!message) return null;
  return (
    <p ref={ref} className="text-sm text-danger" role="alert">
      {message}
    </p>
  );
}

/** What a form shows once it has actually been sent — docs/10 section 3. */
export function SubmittedNotice({
  onReset,
  reference,
}: {
  onReset: () => void;
  /** The job order's own reference — the only one of the six forms with a
   * human-meaningful number to show (docs/10 section 5). */
  reference?: string;
}) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-lg border border-rule bg-paper-2 p-6 text-ink">
      <Icon name="checkCircle" size="lg" decorative className="text-brand" />
      <div className="flex flex-col gap-2">
        <p className="font-medium text-ink">Thank you — this has been sent</p>
        {reference ? (
          <p className="text-sm text-ink-2">
            Your reference number is <span className="tabular text-code text-ink">{reference}</span>
            . Keep it for when you write or call. Our team will follow up shortly.
          </p>
        ) : (
          <p className="text-sm text-ink-2">
            We have your details, and our team will follow up shortly.
          </p>
        )}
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
