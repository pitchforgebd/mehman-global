import type { Metadata } from "next";

import { WelcomePopupManager } from "@/components/admin/managed/WelcomePopupManager";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
import { listWelcomePopups } from "@/server/repositories/managed-admin";

export const instant = false;

export const metadata: Metadata = { title: "Welcome popup" };

export default async function WelcomePopupPage() {
  const user = await requireScreen("site_content:view");
  const rows = await listWelcomePopups();

  return (
    <>
      <PageHeader
        title="Welcome popup"
        description="A picture shown once when a visitor arrives at the home page. If several are on, the first one is shown."
      />
      <WelcomePopupManager
        rows={rows}
        canEdit={can(user, "site_content:manage")}
        canUpload={can(user, "media:upload")}
      />
    </>
  );
}
