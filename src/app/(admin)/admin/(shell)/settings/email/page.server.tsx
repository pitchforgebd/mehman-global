import type { Metadata } from "next";

import { EmailSettingsForm } from "@/components/admin/settings/EmailSettingsForm";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { readSmtpSettings } from "@/server/mail/transport";

export const instant = false;

export const metadata: Metadata = { title: "Email settings" };

/**
 * `/admin/settings/email` — docs/06 section 1, docs/10 section 4.
 *
 * A single standalone screen rather than a group inside a shared settings
 * shell: Phase 9 builds that shell and may restructure this page into it, so
 * this stays self-contained on purpose.
 *
 * Gated on `settings:view` to open — the save and test actions re-check
 * `settings.email:manage` themselves (`src/actions/settings-email.ts`), so a
 * viewer can see the screen but not change or test anything on it.
 *
 * The decrypted password never reaches the client: only whether SMTP has
 * been configured at all is passed down, so the password field can render
 * "blank means keep the current one" without the current one ever leaving
 * the server.
 */
export default async function EmailSettingsPage() {
  await requireScreen("settings:view");

  const settings = await readSmtpSettings();

  return (
    <>
      <PageHeader
        title="Email settings"
        description="SMTP connection used for lead notifications, auto-replies and admin account emails."
      />

      <EmailSettingsForm
        configured={settings !== null}
        values={
          settings
            ? {
                host: settings.host,
                port: settings.port,
                secure: settings.secure,
                user: settings.user,
                fromName: settings.fromName,
                fromEmail: settings.fromEmail,
                replyTo: settings.replyTo ?? "",
              }
            : null
        }
      />
    </>
  );
}
