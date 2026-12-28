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
        description="The flags under “Where we deploy”, and the countries a candidate can choose in the CV form."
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
