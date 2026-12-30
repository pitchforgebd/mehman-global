import type { Metadata } from "next";

import { TeamManager } from "@/components/admin/managed/TeamManager";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
import { listTeamMembers, readTeamHeadingRow } from "@/server/repositories/managed-admin";

export const instant = false;

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const user = await requireScreen("site_content:view");
  const [rows, heading] = await Promise.all([listTeamMembers(), readTeamHeadingRow()]);

  return (
    <>
      <PageHeader
        title="Team"
        description="The people shown in the Team section on the home page and on the Team page. Drag to change the order."
      />
      <TeamManager
        rows={rows}
        heading={heading}
        canEdit={can(user, "site_content:manage")}
        canUpload={can(user, "media:upload")}
      />
    </>
  );
}
