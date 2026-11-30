import type { Metadata } from "next";

import { Button, ButtonLink } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { PageHeader, RelativeTime, StatusPill } from "@/components/admin/Shell";
import { Field, Input, Select } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import {
  auditActionGroups,
  auditActors,
  listAudit,
  type AuditRow,
} from "@/server/repositories/audit";
import { requirePermission } from "@/server/auth/guards";

export const instant = false;

export const metadata: Metadata = { title: "Audit log" };

/**
 * Who did what, and when — docs/06 section 3.
 *
 * Read-only with no delete, deliberately and permanently: a log an
 * administrator can edit is a log that proves nothing. Retention is the daily
 * cron's job in Phase 9, not a button here.
 *
 * The filters are a plain GET form, so the URL carries them and a filtered
 * view can be sent to somebody (docs/06 section 4). No JavaScript is involved
 * in filtering, sorting or paging anywhere in this screen.
 */
const PER_PAGE = 50;

type Search = {
  page?: string;
  action?: string;
  actor?: string;
  from?: string;
  to?: string;
};

export default async function AuditLogPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requirePermission("audit:view");
  const params = await searchParams;

  const [groups, actors] = await Promise.all([auditActionGroups(), auditActors()]);

  const page = Number.parseInt(params.page ?? "1", 10);
  const from = parseDay(params.from);
  const to = parseDay(params.to);
  const result = await listAudit({
    page: Number.isNaN(page) ? 1 : page,
    perPage: PER_PAGE,
    ...(params.action ? { action: params.action } : {}),
    ...(params.actor ? { actorId: params.actor } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  });

  const columns: Column<AuditRow>[] = [
    {
      id: "createdAt",
      header: "When",
      width: "9rem",
      cell: (row) => <RelativeTime value={row.createdAt} className="text-ink-2" />,
    },
    {
      id: "actor",
      header: "Who",
      width: "12rem",
      cell: (row) => row.actor?.name ?? <span className="text-ink-3">System</span>,
    },
    {
      id: "action",
      header: "Action",
      width: "14rem",
      cell: (row) => (
        <StatusPill tone={toneFor(row.action)}>
          <span className="font-mono">{row.action}</span>
        </StatusPill>
      ),
    },
    {
      id: "summary",
      header: "Detail",
      cell: (row) => row.summary ?? <span className="text-ink-3">—</span>,
    },
    {
      id: "entity",
      header: "Entity",
      secondary: true,
      width: "10rem",
      cell: (row) =>
        row.entityType ? (
          <span className="font-mono text-xs text-ink-3">
            {row.entityType}
            {row.entityId ? ` · ${row.entityId.slice(0, 8)}` : ""}
          </span>
        ) : (
          <span className="text-ink-3">—</span>
        ),
    },
  ];

  const query = (next: Record<string, string | undefined>) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...params, ...next })) {
      if (value) search.set(key, value);
    }
    const text = search.toString();
    return text ? `/admin/audit-log?${text}` : "/admin/audit-log";
  };

  return (
    <>
      <PageHeader
        title="Audit log"
        description={`${result.total.toLocaleString("en-GB")} events. Nothing here can be edited or deleted — a log an administrator can change proves nothing.`}
      />

      <form method="get" className="mb-6 flex flex-wrap items-end gap-4">
        <Field id="action" label="Action" className="w-44">
          {(props) => (
            <Select {...props} name="action" defaultValue={params.action ?? ""}>
              <option value="">All actions</option>
              {groups.map((group) => (
                <option key={group} value={`${group}.`}>
                  {group}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field id="actor" label="Who" className="w-52">
          {(props) => (
            <Select {...props} name="actor" defaultValue={params.actor ?? ""}>
              <option value="">Everyone</option>
              {actors.map((actor) => (
                <option key={actor.id} value={actor.id}>
                  {actor.name}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field id="from" label="From" className="w-40">
          {(props) => <Input {...props} name="from" type="date" defaultValue={params.from ?? ""} />}
        </Field>

        <Field id="to" label="To" className="w-40">
          {(props) => <Input {...props} name="to" type="date" defaultValue={params.to ?? ""} />}
        </Field>

        <Button type="submit" variant="secondary" icon="filter">
          Filter
        </Button>
      </form>

      <DataTable
        columns={columns}
        rows={result.rows}
        rowKey={(row) => row.id}
        caption="Audit events, newest first"
        empty={{
          title: "Nothing matches those filters",
          description:
            "The log records sign-ins, content changes and user changes. Widen the dates or clear the filters.",
          action: (
            <ButtonLink href="/admin/audit-log" variant="secondary">
              Clear filters
            </ButtonLink>
          ),
        }}
      />

      {result.totalPages > 1 ? (
        <div className="mt-6">
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            hrefFor={(next) => query({ page: String(next) })}
          />
        </div>
      ) : null}
    </>
  );
}

/** `2026-12-01` from a date input, or undefined. */
function parseDay(value: string | undefined): Date | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

/** Failures stand out; everything else is quiet. */
function toneFor(action: string): "neutral" | "success" | "warning" | "danger" {
  if (action.includes("failed") || action.includes("locked")) return "danger";
  if (action.includes("rate_limited") || action.includes("suspended")) return "warning";
  return "neutral";
}
