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

/**
 * Run an action from the browser, and turn "the request never came back" into
 * a failure the form can show. A lost connection rejects the promise instead of
 * returning a result, which used to leave the button on "Saving…" for good.
 */
export async function settled<T>(run: () => Promise<Result<T>>): Promise<Result<T>> {
  try {
    return await run();
  } catch (error) {
    // Next's own signals (a redirect to the sign-in page) are not failures.
    const digest = (error as { digest?: unknown } | null)?.digest;
    if (typeof digest === "string" && digest.startsWith("NEXT_")) throw error;
    return fail("That did not reach the server. Check your connection and try again.");
  }
}
