import { redirect } from "next/navigation";

import { AdminNav } from "@/components/admin/AdminNav";
import { DiscourageIndexingBanner } from "@/components/admin/Shell";
import { UserMenu } from "@/components/admin/UserMenu";
import { Logo } from "@/components/site/Logo";
import { NAV, type NavGroup } from "@/components/admin/nav";
import { ToastProvider } from "@/components/ui/Toast";
import { content, readOptions } from "@/content";
import { can } from "@/server/rbac/roles";
import { requireFullSession } from "@/server/auth/guards";

/**
 * The admin shell — docs/06 sections 1 and 4, docs/09 section 10.
 *
 * A route group rather than the `(admin)` layout itself, and that is the whole
 * reason it exists: the sign-in, reset and invite screens are under `/admin`
 * too, and a signed-out visitor must not be shown a sidebar they cannot use.
 * `(shell)` wraps only the screens that need one, and changes no URL.
 *
 * `instant = false` here as well as on the parent layout (D-101): the parent's
 * copy covers the parent's own data access, not this one's, and this layout
 * reads the session.
 *
 * **The sidebar is filtered by permission, and that is not the authorisation.**
 * Every screen below calls `requirePermission` and every action declares its
 * own `access`. Filtering here decides what is worth showing, and a reader who
 * mistakes it for a boundary will eventually add a page that anyone can reach
 * by typing the URL.
 */
export const instant = false;

export default async function ShellLayout({ children }: { children: React.ReactNode }) {
  const session = await requireFullSession("/admin");

  // The password the installer printed has been on a terminal, so it is
  // treated as compromised until it is replaced — and nothing else in the
  // admin opens until then (docs/13 line 74). Checked here rather than on the
  // dashboard alone, so no deep link gets around it.
  if (session.user.passwordChangedAt.getTime() === session.user.createdAt.getTime()) {
    redirect("/admin/password");
  }

  const groups: NavGroup[] = NAV.map((group) => ({
    label: group.label,
    items: group.items.filter((item) => can(session.user, item.permission)),
  })).filter((group) => group.items.length > 0);

  const opts = await readOptions();
  const settings = await content.getSettings(opts);

  return (
    <ToastProvider>
      <div className="min-h-dvh bg-paper-2">
        <div className="mx-auto flex min-h-dvh w-full max-w-[112rem]">
          {/* The sidebar is hidden below `md` rather than collapsed into a
              drawer: docs/06 section 4 asks for tablet and up, and a drawer
              nobody has designed yet is worse than the top bar's own links. */}
          <aside className="hidden w-60 shrink-0 flex-col gap-8 border-e border-rule bg-paper px-3 py-5 md:flex">
            <div className="px-3">
              <Logo showWordmark />
            </div>
            <AdminNav groups={groups} />
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b border-rule bg-paper px-4 sm:px-6">
              {/* On a phone the sidebar is gone, so the logo has to be here to
                  get back to the dashboard. */}
              <div className="md:hidden">
                <Logo href="/admin" showWordmark={false} />
              </div>
              <div className="hidden md:block" />

              <UserMenu
                name={session.user.name}
                email={session.user.email}
                role={session.user.role.name}
              />
            </header>

            {settings.crawl.discourageIndexing ? <DiscourageIndexingBanner /> : null}

            <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8">
              {children}
            </main>
          </div>
        </div>
      </div>
    </ToastProvider>
  );
}
