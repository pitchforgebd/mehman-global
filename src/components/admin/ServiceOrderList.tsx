"use client";

import { useState } from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";

import { saveServiceOrder } from "@/actions/pages";
import { SortableList } from "@/components/admin/SortableList";
import { StatusPill } from "@/components/admin/Shell";
import { useToast } from "@/components/ui/Toast";
import { Icon } from "@/icons/Icon";
import { iconNames } from "@/icons/registry";
import type { ServicePageRow } from "@/server/repositories/pages";

/**
 * The services manager's drag order — docs/06 section 1.
 *
 * Reorders optimistically (the list updates the moment the drop happens) and
 * saves in the background: `SortableList` already proved itself on the
 * section list, and a service list is shorter and changes less often, so
 * there is even less reason to make the editor wait on the round trip.
 */
export function ServiceOrderList({ services }: { services: readonly ServicePageRow[] }) {
  const [rows, setRows] = useState(services);
  const router = useRouter();
  const toast = useToast();

  async function handleReorder(ids: string[]) {
    const byId = new Map(rows.map((row) => [row.id, row]));
    const next = ids.map((id) => byId.get(id)).filter((row): row is ServicePageRow => !!row);
    setRows(next);

    const result = await saveServiceOrder({ ids });
    if (result.ok) router.refresh();
    else toast(result.error, "error");
  }

  return (
    <SortableList
      items={rows}
      label="Services, in display order"
      onReorder={(ids) => void handleReorder(ids)}
      renderItem={(row) => (
        <div className="flex items-center justify-between gap-3">
          <NextLink
            href={`/admin/pages/${row.id}?tab=settings`}
            className="flex min-w-0 flex-1 items-center gap-3"
          >
            <Icon
              name={isIconName(row.serviceIcon) ? row.serviceIcon : "suitcase"}
              size="md"
              decorative
              className="shrink-0 text-ink-3"
            />
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-medium text-ink">{row.title}</span>
              <span className="truncate text-xs text-ink-3">
                {row.serviceSummary || "No summary yet"}
              </span>
            </span>
          </NextLink>

          {row.status === "PUBLISHED" ? (
            row.hasUnpublishedChanges ? (
              <StatusPill tone="warning">Changed since publish</StatusPill>
            ) : (
              <StatusPill tone="success">Published</StatusPill>
            )
          ) : (
            <StatusPill tone="neutral">Draft</StatusPill>
          )}
        </div>
      )}
    />
  );
}

function isIconName(value: string | null): value is (typeof iconNames)[number] {
  return !!value && (iconNames as readonly string[]).includes(value);
}
