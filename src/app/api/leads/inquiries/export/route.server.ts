import { NextResponse } from "next/server";

import { toCsv } from "@/lib/csv";
import { requirePermission } from "@/server/auth/guards";
import { ForbiddenError, UnauthorisedError } from "@/server/auth/errors";
import { listInquiries, type InquiryRow } from "@/server/repositories/inquiries";
import type { InquiryType, LeadStatus } from "@/generated/prisma/client";

const STATUSES: readonly LeadStatus[] = [
  "NEW",
  "IN_PROGRESS",
  "QUOTED",
  "WON",
  "LOST",
  "SPAM",
  "CLOSED",
];
const TYPES: readonly InquiryType[] = ["CONTACT", "CONSULTATION", "QUICK_JOB_DEMAND"];

/**
 * CSV export for the Inquiries list — docs/10 section 6, Phase 8b. A `GET`
 * route rather than a Server Action, so a browser can navigate straight to
 * a real, filter-respecting download URL; `route.server.ts` so the static
 * export leaves it out (D-084).
 */
export async function GET(request: Request): Promise<Response> {
  try {
    await requirePermission("leads:export");
    await requirePermission("leads.inquiry:view");
  } catch (error) {
    if (error instanceof UnauthorisedError) return new NextResponse(null, { status: 401 });
    if (error instanceof ForbiddenError) return new NextResponse(null, { status: 403 });
    throw error;
  }

  const url = new URL(request.url);
  const status = STATUSES.find((candidate) => candidate === url.searchParams.get("status"));
  const type = TYPES.find((candidate) => candidate === url.searchParams.get("type"));
  const q = url.searchParams.get("q")?.trim();

  const result = await listInquiries({
    page: 1,
    perPage: 5000,
    ...(status ? { status } : {}),
    ...(type ? { type } : {}),
    ...(q ? { q } : {}),
  });

  // The mark in front tells Excel this is UTF-8; without it Bangla is unreadable.
  const csv = toCsv<InquiryRow>(result.rows, [
    { header: "Name", value: (row) => row.name },
    { header: "Email", value: (row) => row.email },
    { header: "Company", value: (row) => row.company },
    { header: "Type", value: (row) => row.type },
    { header: "Subject", value: (row) => row.subject },
    { header: "Status", value: (row) => row.status },
    { header: "Assigned to", value: (row) => row.assignedTo?.name },
    { header: "Submitted", value: (row) => row.createdAt.toISOString() },
  ]);

  return new NextResponse(`\uFEFF${csv}`, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="inquiries.csv"',
    },
  });
}
