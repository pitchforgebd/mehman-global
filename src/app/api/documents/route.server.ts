import { NextResponse } from "next/server";

import { MAX_REQUEST_BYTES, createSheetDocument } from "@/server/documents-actions";
import { isSameOrigin } from "@/server/security/same-origin";

/**
 * Adds an office spreadsheet. A route, not a Server Action, for the body size
 * (see `documents-actions.ts`). `route.server.ts` so the static export leaves
 * it out (D-084). The action does the auth, validation and audit.
 */
export async function POST(request: Request): Promise<Response> {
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
  const result = await createSheetDocument(body);
  return NextResponse.json(result, { status: result.ok ? 201 : 400 });
}
