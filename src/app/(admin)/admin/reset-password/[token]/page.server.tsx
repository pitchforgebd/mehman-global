import type { Metadata } from "next";

import { AuthSheet } from "@/components/admin/AuthSheet";
import { SetPasswordForm } from "@/components/admin/PasswordForms";
import { TextLink } from "@/components/ui/Link";

export const metadata: Metadata = { title: "Set a new password" };

/**
 * The token is not checked here, only on submit.
 *
 * Checking it on load would spend it: `consumeToken` is single-use by design,
 * so a link opened twice — a preview fetch, a mail client prefetching, a second
 * tab — would burn the one use before the password was typed.
 */
export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  return (
    <AuthSheet
      title="Set a new password"
      intro="Choose a new password. Every device that is signed in will be signed out."
      reference="Step 2 of 2 · New password"
      footer={<TextLink href="/admin/login">Back to sign in</TextLink>}
    >
      <SetPasswordForm token={token} mode="reset" />
    </AuthSheet>
  );
}
