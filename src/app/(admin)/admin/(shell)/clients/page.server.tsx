import type { Metadata } from "next";

import { ClientsManager } from "@/components/admin/managed/ClientsManager";
import { ShownOn } from "@/components/admin/managed/ShownOn";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
import { listClients, pagesShowing } from "@/server/repositories/managed-admin";

export const instant = false;

export const metadata: Metadata = { title: "Clients" };

export default async function ClientsPage() {
  const user = await requireScreen("clients:view");
  const clients = await listClients();
  const shownOn = await pagesShowing("clients");

  return (
    <>
      <PageHeader
        title="Clients"
        description="The client logos on the website. Drop several logos at once, then name them and arrange the order."
      />
      <ShownOn pages={shownOn} screen="Clients" sectionName="Logo wall" />
      <ClientsManager
        clients={clients}
        canEdit={can(user, "clients:manage")}
        canUpload={can(user, "media:upload")}
        canUploadSvg={can(user, "media:upload_svg")}
      />
    </>
  );
}
