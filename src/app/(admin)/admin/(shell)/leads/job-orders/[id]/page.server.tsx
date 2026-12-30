import type { Metadata } from "next";
import { Fragment } from "react";
import { notFound } from "next/navigation";

import { JobOrderDetailPanel } from "@/components/admin/leads/JobOrderDetailPanel";
import { PageHeader, RelativeTime, StatusPill } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { getJobOrder, type JobOrderDetail } from "@/server/repositories/job-orders";
import { listAssignableUsers } from "@/server/repositories/users";
import { listLeadActivity } from "@/server/repositories/lead-activity";
import type { LeadStatus } from "@/generated/prisma/client";
import { LeadFiles } from "@/components/admin/leads/LeadFiles";
import { listLeadFiles } from "@/server/repositories/lead-files";

export const metadata: Metadata = { title: "Job Order" };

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

type Conditions = {
  readonly contractPeriod?: string | null;
  readonly workingHours?: string | null;
  readonly food?: string | null;
  readonly transport?: string | null;
  readonly accommodation?: string | null;
  readonly insurance?: string | null;
  readonly joiningTicket?: string | null;
  readonly returnTicket?: string | null;
  readonly serviceCharges?: string | null;
  readonly recruitmentMode?: string | null;
  readonly benefits?: string | null;
  readonly sponsor?: string | null;
  readonly description?: string | null;
  readonly notes?: string | null;
  readonly overtime?: string | null;
  readonly testCriteria?: string | null;
  readonly stagedDepartures?: string | null;
  readonly neededBy?: string | null;
};

const CONDITION_LABELS: readonly [keyof Conditions, string][] = [
  ["contractPeriod", "Contract period"],
  ["workingHours", "Working hours"],
  ["overtime", "Overtime basis"],
  ["food", "Food"],
  ["transport", "Transport"],
  ["accommodation", "Accommodation"],
  ["insurance", "Insurance"],
  ["joiningTicket", "Joining ticket"],
  ["returnTicket", "Return ticket"],
  ["serviceCharges", "Service charges"],
  ["recruitmentMode", "Recruitment mode"],
  ["testCriteria", "Test criteria accepted"],
  ["stagedDepartures", "Staged departures"],
  ["neededBy", "Needed on site by"],
  ["benefits", "Holidays / other benefits"],
  ["sponsor", "Visa sponsor details"],
  ["description", "General description"],
  ["notes", "Additional terms"],
];

/** The optional answers about one trade, which were only ever in the PDF. */
function itemDetails(item: JobOrderDetail["items"][number]): string[] {
  const answers: [string, string | null][] = [
    ["Age", item.ageRequirement],
    ["Visa profession", item.visaProfession],
    ["Project", item.projectReference],
    ["Trade test centre", item.tradeTestCentre],
    ["Experience", item.experience],
    ["Visa arrangement", item.visaArrangement],
    ["Deployment", item.deploymentPeriod],
    ["Notes", item.description],
  ];
  return answers.flatMap(([label, value]) => (value ? [`${label}: ${value}`] : []));
}

/**
 * One job order in full — docs/10 section 6, Phase 8b: status, assignee,
 * the manpower requirements table, conditions grid, PDF download/
 * regenerate, the activity timeline, and a reply-by-email form.
 */
export default async function JobOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireScreen("leads.job_order:view");
  const { id } = await params;

  const jobOrder = await getJobOrder(id);
  if (!jobOrder) notFound();

  const [assignable, activity, files] = await Promise.all([
    listAssignableUsers(),
    listLeadActivity("job_order", id),
    listLeadFiles("job_order", id),
  ]);

  const conditions = (jobOrder.conditions ?? {}) as Conditions;

  return (
    <>
      <PageHeader
        title={`${jobOrder.referenceNo} — ${jobOrder.companyName}`}
        description={`${jobOrder.contactPerson} · ${jobOrder.country}${jobOrder.city ? `, ${jobOrder.city}` : ""} · submitted ${jobOrder.createdAt.toISOString().slice(0, 10)}`}
        actions={<StatusPill tone={statusTone(jobOrder.status)}>{jobOrder.status}</StatusPill>}
      />

      <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
        <div className="flex flex-col gap-8">
          <section className="rounded-md border border-rule bg-paper p-4">
            <h2 className="mb-3 text-sm font-medium text-ink">Employer</h2>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <dt className="text-ink-3">Contact person</dt>
              <dd className="text-ink-2">{jobOrder.contactPerson}</dd>
              <dt className="text-ink-3">Email</dt>
              <dd className="text-ink-2">{jobOrder.email}</dd>
              <dt className="text-ink-3">Phone</dt>
              <dd className="text-ink-2">{jobOrder.phone}</dd>
              <dt className="text-ink-3">Client reference</dt>
              <dd className="text-ink-2">{jobOrder.clientReference ?? "—"}</dd>
              <dt className="text-ink-3">Total headcount</dt>
              <dd className="text-ink-2">{jobOrder.totalQuantity}</dd>
              <dt className="text-ink-3">PDF</dt>
              <dd className="text-ink-2">
                {jobOrder.pdfFileId ? (
                  <a
                    href={`/api/private/${jobOrder.pdfFileId}`}
                    className="text-brand underline underline-offset-4 hover:no-underline"
                  >
                    Download PDF
                  </a>
                ) : (
                  "—"
                )}
              </dd>
            </dl>
          </section>

          <section className="rounded-md border border-rule bg-paper p-4">
            <h2 className="mb-3 text-sm font-medium text-ink">Manpower requirements</h2>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-rule text-start text-ink-3">
                    <th className="px-2 py-2 text-start">Profession</th>
                    <th className="px-2 py-2 text-start">Category</th>
                    <th className="px-2 py-2 text-end">Quantity</th>
                    <th className="px-2 py-2 text-start">Salary</th>
                  </tr>
                </thead>
                <tbody>
                  {jobOrder.items.map((item) => (
                    <tr key={item.id} className="border-b border-rule last:border-b-0">
                      <td className="px-2 py-2 text-ink-2">
                        {item.profession}
                        {itemDetails(item).map((line) => (
                          <span key={line} className="block text-xs text-ink-3">
                            {line}
                          </span>
                        ))}
                      </td>
                      <td className="px-2 py-2 text-ink-2">{item.category}</td>
                      <td className="px-2 py-2 text-end text-ink-2">{item.quantity}</td>
                      <td className="px-2 py-2 text-ink-2">{item.salary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-md border border-rule bg-paper p-4">
            <h2 className="mb-3 text-sm font-medium text-ink">Conditions</h2>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              {CONDITION_LABELS.map(([key, label]) => (
                <Fragment key={key}>
                  <dt className="text-ink-3">{label}</dt>
                  <dd className="text-ink-2">{conditions[key] ?? "—"}</dd>
                </Fragment>
              ))}
            </dl>
          </section>

          <LeadFiles files={files} />

          <JobOrderDetailPanel
            jobOrderId={jobOrder.id}
            status={jobOrder.status}
            assignedToId={jobOrder.assignedTo?.id ?? null}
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
