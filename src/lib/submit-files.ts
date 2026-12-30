import { fail, type Result } from "@/lib/result";

export type SubmitKind =
  "candidate-cv" | "job-order" | "quick-demand" | "media-image" | "media-svg" | "media-document";

/**
 * Sends a form with files to `/api/submit/<kind>` and answers with the same
 * `Result` a Server Action would, whatever goes wrong on the way: a form must
 * always have something to tell the person who pressed Send (D-176).
 */
export async function submitFiles<T>(
  kind: SubmitKind,
  data: object,
  files: readonly { readonly name: string; readonly blob: Blob }[],
): Promise<Result<T>> {
  const body = new FormData();
  body.set("data", JSON.stringify(data));
  for (const file of files) body.append("file", file.blob, file.name);

  try {
    const response = await fetch(`/api/submit/${kind}`, { method: "POST", body });
    const result = (await response.json().catch(() => null)) as Result<T> | null;
    if (result && typeof result.ok === "boolean") return result;
    return fail(
      response.status === 413
        ? "Those files are too large. Send smaller ones."
        : "That could not be sent. Nothing was saved. Try again in a moment.",
    );
  } catch {
    return fail("That did not reach us. Check your connection and try again.");
  }
}
