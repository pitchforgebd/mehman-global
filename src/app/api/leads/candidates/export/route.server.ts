import { NextResponse } from "next/server";

import { CANDIDATE_STATUSES, CANDIDATE_STATUS_LABEL } from "@/lib/candidate-status";
import { toCsv } from "@/lib/csv";
import { requirePermission } from "@/server/auth/guards";
import { ForbiddenError, UnauthorisedError } from "@/server/auth/errors";
import { listCandidates, type CandidateRow } from "@/server/repositories/candidates";

/**
 * CSV export for the Candidates list — docs/10 section 6, Phase 8b. A `GET`
 * route rather than a Server Action, so a browser can navigate straight to
 * a real, filter-respecting download URL; `route.server.ts` so the static
 * export leaves it out (D-084).
 */
export async function GET(request: Request): Promise<Response> {
  try {
    await requirePermission("leads:export");
    await requirePermission("leads.candidate:view");
  } catch (error) {
    if (error instanceof UnauthorisedError) return new NextResponse(null, { status: 401 });
    if (error instanceof ForbiddenError) return new NextResponse(null, { status: 403 });
    throw error;
  }

  const url = new URL(request.url);
  const status = CANDIDATE_STATUSES.find(
    (candidate) => candidate === url.searchParams.get("status"),
  );
  const position = url.searchParams.get("position")?.trim();
  const country = url.searchParams.get("country")?.trim();
  const q = url.searchParams.get("q")?.trim();

  const result = await listCandidates({
    page: 1,
    perPage: 5000,
    ...(status ? { status } : {}),
    ...(position ? { position } : {}),
    ...(country ? { country } : {}),
    ...(q ? { q } : {}),
  });

  // The mark in front tells Excel this is UTF-8; without it Bangla is unreadable.
  const csv = toCsv<CandidateRow>(result.rows, [
    { header: "Name", value: (row) => row.fullName },
    { header: "Email", value: (row) => row.email },
    { header: "Phone", value: (row) => row.phone },
    { header: "Position", value: (row) => row.position },
    { header: "Country", value: (row) => row.country },
    { header: "Preferred country", value: (row) => row.preferredCountry },
    { header: "Status", value: (row) => CANDIDATE_STATUS_LABEL[row.status] },
    { header: "Rating", value: (row) => row.rating },
    { header: "Assigned to", value: (row) => row.assignedTo?.name },
    { header: "Submitted", value: (row) => row.createdAt.toISOString() },
  ]);

  return new NextResponse(`\uFEFF${csv}`, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="candidates.csv"',
    },
  });
}
