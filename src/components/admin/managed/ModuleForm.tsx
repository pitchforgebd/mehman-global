"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { FormButtons, FormError, firstError } from "@/components/admin/managed/FormParts";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { settled, type FieldErrors, type Result } from "@/lib/result";

/** Saving, and what went wrong, for the forms on the D-168 screens. */
export function useModuleForm(done: () => void) {
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors | undefined>(undefined);

  async function save(run: () => Promise<Result<unknown>>, message: string) {
    setPending(true);
    setError(null);
    setFieldErrors(undefined);
    const result = await settled(run);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      setFieldErrors(result.fieldErrors);
      return;
    }
    toast(message);
    done();
    router.refresh();
  }

  return { pending, error, errorOf: (name: string) => firstError(fieldErrors, name), save };
}

export function ModuleForm({
  form,
  onSubmit,
  submitLabel,
  children,
}: {
  form: ReturnType<typeof useModuleForm>;
  onSubmit: () => void;
  submitLabel: string;
  children: React.ReactNode;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="flex flex-col gap-6"
    >
      {children}
      {/* Kept in view at the foot of the dialog: these forms are taller than it,
          and Save and what went wrong should not have to be looked for. */}
      <div className="sticky -bottom-5 z-10 -mx-5 -mb-5 flex flex-col gap-3 border-t border-rule bg-paper px-5 py-4 md:-bottom-6 md:-mx-6 md:-mb-6 md:px-6">
        <FormError message={form.error} />
        <FormButtons pending={form.pending} submitLabel={submitLabel} />
      </div>
    </form>
  );
}

export function TextRow({
  id,
  label,
  value,
  onChange,
  max,
  help,
  error,
  required = false,
  rows,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  max: number;
  help?: string | undefined;
  error?: string | undefined;
  required?: boolean;
  /** Given for a multi-line box. */
  rows?: number;
  placeholder?: string;
}) {
  return (
    <Field id={id} label={label} required={required} {...(help ? { help } : {})} error={error}>
      {(props) =>
        rows ? (
          <Textarea
            {...props}
            rows={rows}
            value={value}
            maxLength={max}
            onChange={(event) => onChange(event.target.value)}
          />
        ) : (
          <Input
            {...props}
            value={value}
            maxLength={max}
            autoComplete="off"
            {...(placeholder ? { placeholder } : {})}
            onChange={(event) => onChange(event.target.value)}
          />
        )
      }
    </Field>
  );
}

/** Under a picture picker, which has no error line of its own. */
export function PickerError({ message }: { message: string | undefined }) {
  return message ? (
    <p role="alert" className="-mt-4 text-sm text-danger">
      {message}
    </p>
  ) : null;
}
