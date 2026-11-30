import type { Metadata } from "next";

import { AuthSheet } from "@/components/admin/AuthSheet";
import { SetPasswordForm } from "@/components/admin/PasswordForms";

export const metadata: Metadata = { title: "Accept your invitation" };

/** Not checked on load, for the same reason as the reset page. */
export default async function AcceptInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  return (
    <AuthSheet
      title="Accept your invitation"
      intro="Set your name and a password, and the account is yours."
      reference="Step 1 of 1 · Accept"
    >
      <SetPasswordForm token={token} mode="invite" />
    </AuthSheet>
  );
}
