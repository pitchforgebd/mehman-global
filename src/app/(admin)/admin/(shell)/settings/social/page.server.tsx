import type { Metadata } from "next";

import { SocialSettingsForm } from "@/components/admin/settings/SocialSettingsForm";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { readSocialSettings } from "@/server/settings/social";

export const instant = false;

export const metadata: Metadata = { title: "Social links" };

export default async function SocialSettingsPage() {
  await requireScreen("settings:view");

  const settings = await readSocialSettings();

  return (
    <>
      <PageHeader
        title="Social links"
        description="The profiles the footer links to. Leave empty to hide the row entirely."
      />
      <SocialSettingsForm values={settings} />
    </>
  );
}
