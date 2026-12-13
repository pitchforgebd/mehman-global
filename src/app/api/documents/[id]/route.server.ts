import { NextResponse } from "next/server";

import { MAX_REQUEST_BYTES, saveSheetDocument } from "@/server/documents-actions";
import { isSameOrigin } from "@/server/security/same-origin";

/** Saves an office spreadsheet's grid and marks. Same shape as the POST beside it. */
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  if (!(await isSameOrigin())) return new NextResponse(null, { status: 403 });
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_REQUEST_BYTES) {
    return NextResponse.json({ ok: false, error: "That file is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "That request was not understood." },
      { status: 400 },
    );
  }
  // The id in the path is the one that counts; a body that names another is refused by the schema.
  const { id } = await context.params;
  const result = await saveSheetDocument(
    typeof body === "object" && body !== null ? { ...body, id } : body,
  );
  if (result.ok) return NextResponse.json(result);
  const conflict = result.fieldErrors?._conflict !== undefined;
  const gone = result.fieldErrors?._gone !== undefined;
  return NextResponse.json(result, { status: conflict ? 409 : gone ? 404 : 400 });
}
