import type { Metadata } from "next";

import { FormsSettingsForm } from "@/components/admin/settings/FormsSettingsForm";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { readFormsSettings } from "@/server/settings/forms";

export const instant = false;

export const metadata: Metadata = { title: "Forms & anti-spam" };

export default async function FormsSettingsPage() {
  await requireScreen("settings:view");

  const settings = await readFormsSettings();

  return (
    <>
      <PageHeader
        title="Forms & anti-spam"
        description="The captcha provider, CV retention period and admin notification address."
      />
      <FormsSettingsForm values={settings} />
    </>
  );
}
