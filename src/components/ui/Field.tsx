import { cx } from "@/lib/cx";
import { Icon } from "@/icons/Icon";

/**
 * docs/09 section 5 — labels above fields, 50px controls, error text below the
 * field, required marked with *, helper text muted.
 *
 * Field owns the label/help/error wiring so no form can ship an input without
 * an accessible name or with an error that is not announced: help and error ids
 * are passed down through `aria-describedby` and `aria-invalid`.
 */
export function Field({
  id,
  label,
  help,
  error,
  required = false,
  children,
  className,
}: {
  id: string;
  label: string;
  help?: string | undefined;
  error?: string | undefined;
  required?: boolean;
  children: (props: {
    id: string;
    "aria-describedby": string | undefined;
    "aria-invalid": boolean | undefined;
    required: boolean;
  }) => React.ReactNode;
  className?: string | undefined;
}) {
  const helpId = help ? `${id}-help` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [helpId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cx("flex flex-col gap-2", className)}>
      <label
        htmlFor={id}
        className="text-[length:var(--size-label,0.875rem)] font-semibold text-ink"
      >
        {label}
        {required ? (
          <>
            <span aria-hidden="true" className="ml-0.5 text-danger">
              *
            </span>
            <span className="sr-only"> (required)</span>
          </>
        ) : null}
      </label>

      {children({
        id,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        required,
      })}

      {help ? (
        <p id={helpId} className="text-sm text-ink-3">
          {help}
        </p>
      ) : null}

      {error ? (
        <p id={errorId} className="flex items-start gap-1.5 text-sm text-danger">
          <Icon name="warning" size="sm" decorative className="mt-0.5" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

const controlClasses = [
  "w-full rounded-sm border-[1.5px] bg-paper px-3.5 text-base text-ink",
  "border-field placeholder:text-ink-3",
  "transition-colors duration-(--dur-fast)",
  "hover:border-ink-3 focus:border-brand focus:outline-3 focus:outline-offset-0 focus:outline-brand/25",
  "aria-invalid:border-danger",
  "disabled:cursor-not-allowed disabled:opacity-60",
].join(" ");

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(controlClasses, "h-[3.125rem]", className)} {...props} />;
}

export function Textarea({
  className,
  rows = 5,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={rows} className={cx(controlClasses, "py-3", className)} {...props} />;
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        className={cx(controlClasses, "h-[3.125rem] appearance-none pr-10", className)}
        {...props}
      >
        {children}
      </select>
      <Icon
        name="caretDown"
        size="sm"
        decorative
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-3"
      />
    </div>
  );
}

export function Checkbox({
  label,
  id,
  className,
  ...props
}: { label: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={cx("flex items-start gap-3", className)}>
      <input
        id={id}
        type="checkbox"
        className={cx(
          "mt-0.5 size-5 shrink-0 rounded-xs border border-field text-brand accent-brand",
          "cursor-pointer focus-visible:outline-brand",
        )}
        {...props}
      />
      <label
        htmlFor={id}
        className="cursor-pointer text-[length:var(--size-label,0.875rem)] leading-relaxed text-ink-2"
      >
        {label}
      </label>
    </div>
  );
}

export function FileInput({
  className,
  accept,
  hint,
  ...props
}: { hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="flex flex-col gap-2">
      <input
        type="file"
        accept={accept}
        className={cx(
          "rounded-sm border-[1.5px] border-dashed border-field px-3 py-3 text-sm text-ink-2",
          "file:mr-3 file:rounded-xs file:border-0 file:bg-paper-2 file:text-ink",
          "file:px-3 file:py-1.5 file:text-sm file:font-medium",
          "cursor-pointer transition-colors duration-(--dur-fast) hover:border-ink-3",
          className,
        )}
        {...props}
      />
      {hint ? <p className="text-sm text-ink-3">{hint}</p> : null}
    </div>
  );
}

/**
 * docs/09 section 9 — forms show an error summary on submit. Each entry links
 * to the field so keyboard and screen-reader users can jump straight to it.
 */
export function ErrorSummary({
  errors,
  className,
}: {
  errors: Array<{ id: string; message: string }>;
  className?: string | undefined;
}) {
  if (errors.length === 0) return null;

  return (
    <div
      role="alert"
      tabIndex={-1}
      className={cx("rounded-sm border border-danger/40 bg-danger/5 p-4", className)}
    >
      <p className="flex items-center gap-2 text-sm font-medium text-danger">
        <Icon name="warning" size="sm" decorative />
        {errors.length === 1
          ? "There is 1 problem with this form"
          : `There are ${errors.length} problems with this form`}
      </p>
      <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
        {errors.map((error) => (
          <li key={error.id}>
            <a href={`#${error.id}`} className="text-sm text-danger underline underline-offset-2">
              {error.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
