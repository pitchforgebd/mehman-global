import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CandidateDetailPanel } from "@/components/admin/leads/CandidateDetailPanel";
import { PageHeader, RelativeTime, StatusPill } from "@/components/admin/Shell";
import { CANDIDATE_STATUS_LABEL } from "@/lib/candidate-status";
import { requireScreen } from "@/server/auth/guards";
import { getCandidate } from "@/server/repositories/candidates";
import { listAssignableUsers } from "@/server/repositories/users";
import { listLeadActivity } from "@/server/repositories/lead-activity";
import type { CandidateStatus } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "Candidate" };

function statusTone(status: CandidateStatus): "neutral" | "success" | "warning" | "danger" {
  switch (status) {
    case "SELECTED":
    case "DEPLOYED":
      return "success";
    case "SHORTLISTED":
    case "INTERVIEW":
      return "warning";
    case "REJECTED":
    case "SPAM":
      return "danger";
    default:
      return "neutral";
  }
}

/**
 * One candidate application in full — docs/10 section 6, Phase 8b: status,
 * assignee, rating, the activity timeline, a reply-by-email form, and a CV
 * preview served through the permission-checked `/api/private/[id]` route
 * rather than anything path-guessable.
 */
export default async function CandidateDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireScreen("leads.candidate:view");
  const { id } = await params;

  const candidate = await getCandidate(id);
  if (!candidate) notFound();

  const [assignable, activity] = await Promise.all([
    listAssignableUsers(),
    listLeadActivity("candidate", id),
  ]);

  const isPdf = candidate.cvMime === "application/pdf";

  return (
    <>
      <PageHeader
        title={candidate.fullName}
        description={`${candidate.position} · submitted ${candidate.createdAt.toISOString().slice(0, 10)}`}
        actions={
          <StatusPill tone={statusTone(candidate.status)}>
            {CANDIDATE_STATUS_LABEL[candidate.status]}
          </StatusPill>
        }
      />

      <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
        <div className="flex flex-col gap-8">
          <section className="rounded-md border border-rule bg-paper p-4">
            <h2 className="mb-3 text-sm font-medium text-ink">Application</h2>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <dt className="text-ink-3">Email</dt>
              <dd className="text-ink-2">{candidate.email}</dd>
              <dt className="text-ink-3">Phone</dt>
              <dd className="text-ink-2">{candidate.phone}</dd>
              {/* Asked until D-169; older applications still have it. */}
              {candidate.country ? (
                <>
                  <dt className="text-ink-3">Country now</dt>
                  <dd className="text-ink-2">{candidate.country}</dd>
                </>
              ) : null}
              <dt className="text-ink-3">Wants to work in</dt>
              <dd className="text-ink-2">{candidate.preferredCountry ?? "—"}</dd>
              <dt className="text-ink-3">Experience</dt>
              <dd className="text-ink-2">{candidate.experience ?? "—"}</dd>
              <dt className="text-ink-3">Source</dt>
              <dd className="text-ink-2">{candidate.source}</dd>
            </dl>
            {candidate.message ? (
              <p className="mt-4 text-sm whitespace-pre-wrap text-ink-2">{candidate.message}</p>
            ) : null}
          </section>

          <section className="rounded-md border border-rule bg-paper p-4">
            <h2 className="mb-3 text-sm font-medium text-ink">CV</h2>
            {!candidate.cvFileId ? (
              <p className="text-sm text-ink-3">
                Removed by the retention cron (docs/13 section 7); the record above was anonymised
                at the same time.
              </p>
            ) : isPdf ? (
              <div className="flex flex-col gap-3">
                {/* Always there: a phone and some browsers show no PDF inside a page. */}
                <a
                  href={`/api/private/${candidate.cvFileId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-fit text-brand underline underline-offset-4 hover:no-underline"
                >
                  Open the CV in a new tab
                </a>
                <iframe
                  src={`/api/private/${candidate.cvFileId}`}
                  title={`${candidate.fullName}'s CV`}
                  className="h-[600px] w-full rounded-sm border border-rule"
                />
              </div>
            ) : (
              <a
                href={`/api/private/${candidate.cvFileId}`}
                className="text-brand underline underline-offset-4 hover:no-underline"
              >
                View CV
              </a>
            )}
          </section>

          <CandidateDetailPanel
            candidateId={candidate.id}
            status={candidate.status}
            assignedToId={candidate.assignedTo?.id ?? null}
            rating={candidate.rating}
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
