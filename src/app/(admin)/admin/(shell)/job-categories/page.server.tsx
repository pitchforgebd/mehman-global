import type { Metadata } from "next";

import { OfferingsManager } from "@/components/admin/managed/OfferingsManager";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
import { listOfferings } from "@/server/repositories/managed-admin";

export const instant = false;

export const metadata: Metadata = { title: "Job seeker categories" };

export default async function JobCategoriesPage() {
  const user = await requireScreen("site_content:view");
  const rows = await listOfferings("JOB_CATEGORY");

  return (
    <>
      <PageHeader
        title="Job seeker categories"
        description="Each category is a card and a page of its own. Drag to change the order."
      />
      <OfferingsManager
        kind="JOB_CATEGORY"
        rows={rows}
        canEdit={can(user, "site_content:manage")}
        canUpload={can(user, "media:upload")}
      />
    </>
  );
}
