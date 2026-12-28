import type { Metadata } from "next";

import { CountriesManager } from "@/components/admin/managed/CountriesManager";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
import { listCountries } from "@/server/repositories/managed-admin";

export const instant = false;

export const metadata: Metadata = { title: "Countries" };

export default async function CountriesPage() {
  const user = await requireScreen("site_content:view");
  const rows = await listCountries();

  return (
    <>
      <PageHeader
        title="Countries"
        description="Each country is a flag under “Where we deploy” and a page of its own. Candidates choose from the same list in the CV form."
      />
      <CountriesManager
        rows={rows}
        canEdit={can(user, "site_content:manage")}
        canUpload={can(user, "media:upload")}
        canUploadSvg={can(user, "media:upload_svg")}
      />
    </>
  );
}
