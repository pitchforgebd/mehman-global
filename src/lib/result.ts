/**
 * The shape every Server Action returns — docs/15 section 4.
 *
 * A result, not a thrown error. An action's return value crosses the server /
 * client boundary, and a thrown error crosses it as a generic "An error
 * occurred in the Server Components render" with the message stripped in
 * production. So failure has to be data: the form needs the message to show and
 * the field errors to attach, and neither survives being thrown.
 */
export type FieldErrors = Record<string, string[]>;

export type Result<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: string; readonly fieldErrors?: FieldErrors };

export function ok<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function fail<T = never>(error: string, fieldErrors?: FieldErrors): Result<T> {
  return fieldErrors ? { ok: false, error, fieldErrors } : { ok: false, error };
}
