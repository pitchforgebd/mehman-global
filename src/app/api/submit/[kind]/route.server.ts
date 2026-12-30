import { NextResponse } from "next/server";

import { uploadDocumentMedia, uploadImageMedia, uploadSvgMedia } from "@/actions/media";
import {
  submitCandidateCv,
  submitJobOrder,
  submitQuickJobDemand,
  type UploadedFile,
} from "@/actions/public-forms";
import { fail, type Result } from "@/lib/result";
import { isSameOrigin } from "@/server/security/same-origin";

/**
 * Everything that arrives with a file: a CV, the papers with a job demand, and
 * the dashboard's own uploads (D-176).
 *
 * A route because a Server Action's body stops at 1 MB (D-155), where the forms
 * promise 5 MB a file: a larger CV answered 500, the visitor was told nothing
 * and nobody ever saw the application. The functions called are the same ones,
 * so spam check, rate limit, permission, validation and audit are unchanged;
 * what a Server Action adds by itself, the check on where it came from, is here.
 *
 * `route.server.ts` so the static export leaves it out (D-084).
 */
type Submission = { readonly data: Record<string, unknown>; readonly files: UploadedFile[] };

const MB = 1024 * 1024;
/** Three 5 MB papers and the words around them; the actions check each file. */
const MAX_BYTES = 17 * MB;

const HANDLERS: Record<string, (from: Submission) => Promise<Result<unknown>>> = {
  "candidate-cv": async ({ data, files }) => {
    const cv = files[0];
    return cv
      ? await submitCandidateCv(data, cv)
      : fail("Attach your CV.", { cv: ["Attach your CV"] });
  },
  "job-order": async ({ data, files }) => await submitJobOrder(data, files),
  "quick-demand": async ({ data, files }) => await submitQuickJobDemand(data, files[0] ?? null),
  "media-image": async ({ data, files }) => {
    const variants = Array.isArray(data.variants) ? (data.variants as object[]) : [];
    return await uploadImageMedia({
      ...data,
      variants: variants.map((variant, index) => ({ ...variant, body: files[index]?.blob })),
    });
  },
  "media-svg": async ({ data, files }) => await uploadSvgMedia({ ...data, body: files[0]?.blob }),
  "media-document": async ({ data, files }) =>
    await uploadDocumentMedia({ ...data, body: files[0]?.blob }),
};

export async function POST(
  request: Request,
  { params }: { params: Promise<{ kind: string }> },
): Promise<Response> {
  if (!(await isSameOrigin())) return new NextResponse(null, { status: 403 });
  const { kind } = await params;
  const handler = Object.hasOwn(HANDLERS, kind) ? HANDLERS[kind] : undefined;
  if (!handler) return new NextResponse(null, { status: 404 });

  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) {
    return answer(fail("Those files are too large together. Send smaller ones."), 413);
  }

  let submission: Submission;
  try {
    submission = read(await request.formData());
  } catch {
    return answer(fail("That request was not understood."), 400);
  }
  return answer(await handler(submission));
}

function read(form: FormData): Submission {
  const sent = form.get("data");
  const data: unknown = JSON.parse(typeof sent === "string" ? sent : "");
  if (typeof data !== "object" || data === null || Array.isArray(data)) throw new Error("no data");
  return {
    data: data as Record<string, unknown>,
    files: form
      .getAll("file")
      .filter((entry): entry is File => entry instanceof File)
      .map((file) => ({ name: file.name, blob: file })),
  };
}

/** 200 for a refusal as well: the form reads `ok`, as it does from an action. */
function answer(result: Result<unknown>, status = 200): NextResponse {
  return NextResponse.json(result, { status, headers: { "Cache-Control": "no-store" } });
}
