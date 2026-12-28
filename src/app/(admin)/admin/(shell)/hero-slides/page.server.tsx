import type { Metadata } from "next";

import { HeroSlidesManager } from "@/components/admin/managed/HeroSlidesManager";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
import { listHeroSlides } from "@/server/repositories/managed-admin";

export const instant = false;

export const metadata: Metadata = { title: "Hero slides" };

export default async function HeroSlidesPage() {
  const user = await requireScreen("site_content:view");
  const rows = await listHeroSlides();

  return (
    <>
      <PageHeader
        title="Hero slides"
        description="The large pictures at the top of the home page. Drag to change the order."
      />
      <HeroSlidesManager
        rows={rows}
        canEdit={can(user, "site_content:manage")}
        canUpload={can(user, "media:upload")}
      />
    </>
  );
}
