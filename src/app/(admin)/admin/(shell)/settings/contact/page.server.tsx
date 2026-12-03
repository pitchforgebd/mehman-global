import type { Metadata } from "next";

import { ContactSettingsForm } from "@/components/admin/settings/ContactSettingsForm";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { readContactSettings } from "@/server/settings/contact";

export const instant = false;

export const metadata: Metadata = { title: "Contact & offices" };

/**
 * `/admin/settings/contact` — docs/06 section 1, docs/14 Phase 9a.
 *
 * Gated on `settings:view` to open; the save action re-checks
 * `settings:manage` itself, same split every other settings screen uses.
 */
export default async function ContactSettingsPage() {
  await requireScreen("settings:view");

  const settings = await readContactSettings();

  return (
    <>
      <PageHeader
        title="Contact & offices"
        description="The phone, email and office list the public site and the footer read."
      />
      <ContactSettingsForm values={settings} />
    </>
  );
}
