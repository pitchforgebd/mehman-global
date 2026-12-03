import type { Metadata } from "next";

import { PopupsSettingsForm } from "@/components/admin/settings/PopupsSettingsForm";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { readPopupsSettings } from "@/server/settings/popups";

export const instant = false;

export const metadata: Metadata = { title: "Popups" };

/**
 * `/admin/settings/popups` — docs/06 section 1.
 *
 * Text only — the job-demand and CV popups' title and description, read
 * everywhere by `PopupHost.tsx`'s own hardcoded `COPY` object today.
 */
export default async function PopupsSettingsPage() {
  await requireScreen("settings:view");

  const settings = await readPopupsSettings();

  return (
    <>
      <PageHeader
        title="Popups"
        description="The title and description shown in the job-demand and CV popups."
      />

      <PopupsSettingsForm
        values={{
          jobOrderTitle: settings.jobOrder.title,
          jobOrderDescription: settings.jobOrder.description,
          cvTitle: settings.cv.title,
          cvDescription: settings.cv.description,
        }}
      />
    </>
  );
}
