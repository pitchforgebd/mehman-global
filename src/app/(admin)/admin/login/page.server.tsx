import { redirect } from "next/navigation";
import type { Metadata } from "next";

import { AuthSheet } from "@/components/admin/AuthSheet";
import { LoginForm } from "@/components/admin/LoginForm";
import { getSession } from "@/server/auth/guards";
import { safeNextPath } from "@/lib/url";

/**
 * Sign in — docs/07 section 2.
 *
 * `instant` is not set: this route reads a cookie, so it cannot be prerendered
 * and Cache Components knows it — the admin tree is dynamic by nature, which is
 * exactly what docs/01 section 4 says about it.
 */
export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const target = safeNextPath(next);

  // Already signed in: there is nothing to do here, and showing the form would
  // invite a second session for no reason.
  if (await getSession()) redirect(target ?? "/admin");

  return (
    <AuthSheet
      title="Sign in"
      intro="The dashboard for the public site, the leads and the people who work them."
      reference="Step 1 of 1 · Credentials"
    >
      <LoginForm next={target ?? undefined} />
    </AuthSheet>
  );
}
