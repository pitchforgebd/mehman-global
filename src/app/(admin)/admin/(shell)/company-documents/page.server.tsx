import type { Metadata } from "next";

import { CompanyDocumentsManager } from "@/components/admin/managed/CompanyDocumentsManager";
import { ShownOn } from "@/components/admin/managed/ShownOn";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
import { listCompanyDocuments, pagesShowing } from "@/server/repositories/managed-admin";

export const instant = false;

export const metadata: Metadata = { title: "Licences & certificates" };

export default async function CompanyDocumentsPage() {
  const user = await requireScreen("company_documents:view");
  const documents = await listCompanyDocuments();
  const shownOn = await pagesShowing("documents");

  return (
    <>
      <PageHeader
        title="Licences & certificates"
        description="Licences, certificates and letters shown publicly on the website, grouped by heading. Scans are public as soon as they are saved."
      />
      <ShownOn pages={shownOn} screen="Licences & certificates" sectionName="Documents" />
      <CompanyDocumentsManager
        documents={documents}
        canEdit={can(user, "company_documents:manage")}
        canUpload={can(user, "media:upload")}
      />
    </>
  );
}
