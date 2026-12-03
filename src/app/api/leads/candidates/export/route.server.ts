import { NextResponse } from "next/server";

import { toCsv } from "@/lib/csv";
import { requirePermission } from "@/server/auth/guards";
import { ForbiddenError, UnauthorisedError } from "@/server/auth/errors";
import { listCandidates, type CandidateRow } from "@/server/repositories/candidates";
import type { CandidateStatus } from "@/generated/prisma/client";

const STATUSES: readonly CandidateStatus[] = [
  "NEW",
  "SCREENING",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "DEPLOYED",
  "REJECTED",
  "ON_HOLD",
  "SPAM",
];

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
  const status = STATUSES.find((candidate) => candidate === url.searchParams.get("status"));
  const position = url.searchParams.get("position")?.trim();
  const q = url.searchParams.get("q")?.trim();

  const result = await listCandidates({
    page: 1,
    perPage: 5000,
    ...(status ? { status } : {}),
    ...(position ? { position } : {}),
    ...(q ? { q } : {}),
  });

  const csv = toCsv<CandidateRow>(result.rows, [
    { header: "Name", value: (row) => row.fullName },
    { header: "Email", value: (row) => row.email },
    { header: "Phone", value: (row) => row.phone },
    { header: "Position", value: (row) => row.position },
    { header: "Country", value: (row) => row.country },
    { header: "Status", value: (row) => row.status },
    { header: "Rating", value: (row) => row.rating },
    { header: "Assigned to", value: (row) => row.assignedTo?.name },
    { header: "Submitted", value: (row) => row.createdAt.toISOString() },
  ]);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="candidates.csv"',
    },
  });
}
