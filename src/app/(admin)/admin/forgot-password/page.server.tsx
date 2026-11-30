import type { Metadata } from "next";

import { AuthSheet } from "@/components/admin/AuthSheet";
import { ForgotPasswordForm } from "@/components/admin/PasswordForms";
import { TextLink } from "@/components/ui/Link";

export const metadata: Metadata = { title: "Forgot your password" };

export default function ForgotPasswordPage() {
  return (
    <AuthSheet
      title="Forgot your password"
      intro="A reset link, sent to the address on the account."
      reference="Step 1 of 2 · Request"
      footer={<TextLink href="/admin/login">Back to sign in</TextLink>}
    >
      <ForgotPasswordForm />
    </AuthSheet>
  );
}
