import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/admin/Shell";

/**
 * What a signed-in person sees when they open a screen their role does not
 * include — docs/07 section 4, D-105.
 *
 * Reached by `forbidden()` from `requireScreen`, which carries a real 403. The
 * alternative was a redirect to the sign-in page, and it is worse than it
 * looks: the person is already signed in, so a login form tells them nothing
 * and invites them to type a password that was never the problem.
 *
 * It names no permission key. "You need `audit:view`" is a sentence for whoever
 * built the system, not for whoever hit the page, and it tells an attacker the
 * shape of the permission model for free.
 *
 * Not `*.server.tsx`: `forbidden.tsx` is a reserved filename like
 * `not-found.tsx`, matched by name rather than through `pageExtensions`, so
 * the suffix would stop it being the boundary at all. The static export never
 * reaches it because nothing under `(admin)` compiles there.
 */
export default function Forbidden() {
  return (
    <EmptyState
      icon="security"
      title="This section is not part of your role"
      description="Your account is signed in, but it does not include this screen. An administrator can change what your role may open."
      action={<ButtonLink href="/admin">Back to the dashboard</ButtonLink>}
    />
  );
}
