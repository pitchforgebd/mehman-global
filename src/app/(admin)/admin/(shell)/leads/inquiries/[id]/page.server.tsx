import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { InquiryDetailPanel } from "@/components/admin/leads/InquiryDetailPanel";
import { PageHeader, RelativeTime, StatusPill } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { getInquiry } from "@/server/repositories/inquiries";
import { listAssignableUsers } from "@/server/repositories/users";
import { listLeadActivity } from "@/server/repositories/lead-activity";
import type { LeadStatus } from "@/generated/prisma/client";
import { LeadFiles } from "@/components/admin/leads/LeadFiles";
import { listLeadFiles } from "@/server/repositories/lead-files";

export const metadata: Metadata = { title: "Inquiry" };

function statusTone(status: LeadStatus): "neutral" | "success" | "warning" | "danger" {
  switch (status) {
    case "WON":
      return "success";
    case "QUOTED":
    case "IN_PROGRESS":
      return "warning";
    case "LOST":
    case "SPAM":
      return "danger";
    default:
      return "neutral";
  }
}

/**
 * One inquiry in full — docs/10 section 6, Phase 8b: status, assignee, the
 * activity timeline, and a reply-by-email form. Same shape as the Candidate
 * and Job Order detail pages.
 */
export default async function InquiryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireScreen("leads.inquiry:view");
  const { id } = await params;

  const inquiry = await getInquiry(id);
  if (!inquiry) notFound();

  const [assignable, activity, files] = await Promise.all([
    listAssignableUsers(),
    listLeadActivity("inquiry", id),
    listLeadFiles("inquiry", id),
  ]);

  return (
    <>
      <PageHeader
        title={inquiry.name}
        description={`${inquiry.subject ?? "No subject"} · submitted ${inquiry.createdAt.toISOString().slice(0, 10)}`}
        actions={<StatusPill tone={statusTone(inquiry.status)}>{inquiry.status}</StatusPill>}
      />

      <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
        <div className="flex flex-col gap-8">
          <section className="rounded-md border border-rule bg-paper p-4">
            <h2 className="mb-3 text-sm font-medium text-ink">Inquiry</h2>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <dt className="text-ink-3">Email</dt>
              <dd className="text-ink-2">{inquiry.email}</dd>
              <dt className="text-ink-3">Phone</dt>
              <dd className="text-ink-2">{inquiry.phone ?? "—"}</dd>
              <dt className="text-ink-3">Company</dt>
              <dd className="text-ink-2">{inquiry.company ?? "—"}</dd>
              <dt className="text-ink-3">Service</dt>
              <dd className="text-ink-2">{inquiry.service ?? "—"}</dd>
            </dl>
            <p className="mt-4 text-sm whitespace-pre-wrap text-ink-2">{inquiry.message}</p>
          </section>

          <LeadFiles files={files} />

          <InquiryDetailPanel
            inquiryId={inquiry.id}
            status={inquiry.status}
            assignedToId={inquiry.assignedTo?.id ?? null}
            assignable={assignable}
          />
        </div>

        <section className="rounded-md border border-rule bg-paper p-4">
          <h2 className="mb-3 text-sm font-medium text-ink">Activity</h2>
          {activity.length === 0 ? (
            <p className="text-sm text-ink-3">Nothing recorded yet.</p>
          ) : (
            <ol className="flex flex-col gap-4">
              {activity.map((entry) => (
                <li key={entry.id} className="text-sm">
                  <p className="text-ink-2">
                    <span className="font-medium text-ink">{entry.userName ?? "System"}</span>{" "}
                    {entry.action.replace("_", " ")}
                  </p>
                  {entry.body ? (
                    <p className="mt-1 whitespace-pre-wrap text-ink-2">{entry.body}</p>
                  ) : null}
                  <RelativeTime value={entry.createdAt} className="text-ink-3" />
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}
