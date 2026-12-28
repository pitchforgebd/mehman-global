import type { Metadata } from "next";

import { OfferingsManager } from "@/components/admin/managed/OfferingsManager";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
import { listOfferings } from "@/server/repositories/managed-admin";

export const instant = false;

export const metadata: Metadata = { title: "Investors & employers" };

export default async function EmployerSolutionsPage() {
  const user = await requireScreen("site_content:view");
  const rows = await listOfferings("EMPLOYER_SOLUTION");

  return (
    <>
      <PageHeader
        title="Investors & employers"
        description="Each solution is a card and a page of its own. Drag to change the order."
      />
      <OfferingsManager
        kind="EMPLOYER_SOLUTION"
        rows={rows}
        canEdit={can(user, "site_content:manage")}
        canUpload={can(user, "media:upload")}
      />
    </>
  );
}
