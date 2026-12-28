import type { Metadata } from "next";

import { ServicesManager } from "@/components/admin/managed/ServicesManager";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
import { listServices } from "@/server/repositories/services";

export const instant = false;

export const metadata: Metadata = { title: "Services" };

/** `/admin/services`: docs/06 section 1, D-170. A save is live, so editing needs publishing too. */
export default async function ServicesPage() {
  const user = await requireScreen("pages:view");
  const rows = await listServices();
  const canEdit = can(user, "pages:edit") && can(user, "pages:publish");

  return (
    <>
      <PageHeader
        title="Services"
        description="Each service is a card and a page of its own. Drag to change the order."
      />
      <ServicesManager
        rows={rows}
        canEdit={canEdit}
        canAdd={canEdit && can(user, "pages:create")}
        canUpload={can(user, "media:upload")}
      />
    </>
  );
}
